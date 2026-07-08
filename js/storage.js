/*
 * CommunityBuyout data layer.
 *
 * Everything lives in localStorage - there is no server. This is a
 * prototype: it demonstrates the product flow (list an asset, take
 * pledges + a refundable deposit, let people log back in to manage
 * their pledge) without needing any backend infrastructure. A real
 * deployment would replace this file with API calls and would never
 * store passwords or take real payments client-side.
 */

const CB = (() => {
  const KEYS = {
    users: 'cb_users',
    session: 'cb_session',
    projects: 'cb_projects',
    pledges: 'cb_pledges',
  };

  function read(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (e) {
      console.error('Failed to read', key, e);
      return fallback;
    }
  }

  function write(key, value) {
    localStorage.setItem(key, JSON.stringify(value));
  }

  function uid(prefix) {
    return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
  }

  // Not a cryptographic hash - just enough to avoid plaintext passwords
  // sitting in localStorage for this client-only prototype.
  function hashPassword(password) {
    let hash = 0;
    for (let i = 0; i < password.length; i++) {
      hash = (Math.imul(31, hash) + password.charCodeAt(i)) | 0;
    }
    return `h${hash}`;
  }

  // ---------- Users ----------
  function getUsers() {
    return read(KEYS.users, []);
  }

  function saveUsers(users) {
    write(KEYS.users, users);
  }

  function findUserByEmail(email) {
    return getUsers().find((u) => u.email.toLowerCase() === email.toLowerCase());
  }

  function findUserById(id) {
    return getUsers().find((u) => u.id === id);
  }

  function registerUser({ name, email, password, isAdmin = false }) {
    if (findUserByEmail(email)) {
      throw new Error('An account with that email already exists.');
    }
    const user = {
      id: uid('user'),
      name,
      email,
      passwordHash: hashPassword(password),
      isAdmin,
      createdAt: new Date().toISOString(),
    };
    const users = getUsers();
    users.push(user);
    saveUsers(users);
    return user;
  }

  function verifyLogin(email, password) {
    const user = findUserByEmail(email);
    if (!user) return null;
    return user.passwordHash === hashPassword(password) ? user : null;
  }

  // ---------- Session ----------
  function getSession() {
    const session = read(KEYS.session, null);
    if (!session) return null;
    const user = findUserById(session.userId);
    return user || null;
  }

  function setSession(userId) {
    write(KEYS.session, { userId });
  }

  function clearSession() {
    localStorage.removeItem(KEYS.session);
  }

  // ---------- Projects ----------
  function getProjects() {
    return read(KEYS.projects, []);
  }

  function saveProjects(projects) {
    write(KEYS.projects, projects);
  }

  function getProjectById(id) {
    return getProjects().find((p) => p.id === id);
  }

  function addProject(project) {
    const projects = getProjects();
    const record = {
      id: uid('proj'),
      status: 'active',
      createdAt: new Date().toISOString(),
      ...project,
    };
    projects.push(record);
    saveProjects(projects);
    return record;
  }

  function updateProject(id, changes) {
    const projects = getProjects();
    const idx = projects.findIndex((p) => p.id === id);
    if (idx === -1) throw new Error('Project not found');
    projects[idx] = { ...projects[idx], ...changes };
    saveProjects(projects);
    return projects[idx];
  }

  function deleteProject(id) {
    saveProjects(getProjects().filter((p) => p.id !== id));
    savePledges(getPledges().filter((pl) => pl.projectId !== id));
  }

  // ---------- Pledges ----------
  function getPledges() {
    return read(KEYS.pledges, []);
  }

  function savePledges(pledges) {
    write(KEYS.pledges, pledges);
  }

  function getPledgesForProject(projectId) {
    return getPledges().filter((p) => p.projectId === projectId);
  }

  function getPledgesForUser(userId) {
    return getPledges().filter((p) => p.userId === userId);
  }

  function getRaisedAmount(projectId) {
    return getPledgesForProject(projectId)
      .filter((p) => p.status === 'active')
      .reduce((sum, p) => sum + p.amount, 0);
  }

  function getSupporterCount(projectId) {
    return new Set(
      getPledgesForProject(projectId)
        .filter((p) => p.status === 'active')
        .map((p) => p.userId)
    ).size;
  }

  function addPledge({ projectId, userId, amount, depositAmount }) {
    const pledges = getPledges();
    const record = {
      id: uid('pledge'),
      projectId,
      userId,
      amount,
      depositAmount,
      status: 'active',
      createdAt: new Date().toISOString(),
    };
    pledges.push(record);
    savePledges(pledges);
    return record;
  }

  function refundPledge(pledgeId) {
    const pledges = getPledges();
    const idx = pledges.findIndex((p) => p.id === pledgeId);
    if (idx === -1) throw new Error('Pledge not found');
    pledges[idx] = {
      ...pledges[idx],
      status: 'refunded',
      refundedAt: new Date().toISOString(),
    };
    savePledges(pledges);
    return pledges[idx];
  }

  // ---------- Demo seed data ----------
  function seedIfEmpty() {
    if (!findUserByEmail('admin@communitybuyout.local')) {
      registerUser({
        name: 'Site Admin',
        email: 'admin@communitybuyout.local',
        password: 'admin123',
        isAdmin: true,
      });
    }

    if (!findUserByEmail('demo@communitybuyout.local')) {
      registerUser({
        name: 'Demo User',
        email: 'demo@communitybuyout.local',
        password: 'demo1234',
        isAdmin: false,
      });
    }

    if (getProjects().length === 0) {
      const admin = findUserByEmail('admin@communitybuyout.local');
      const project = addProject({
        title: 'The Old Reading Rooms',
        summary: 'Derelict Victorian hall - buyout and restoration for community use.',
        images: [],
        targetAmount: 45000,
        depositAmount: 10,
        intendedUse:
          'Buy the freehold from the current owner and convert the building into a ' +
          'community hub with a hall for hire, a small café run by volunteers, and ' +
          'two rooms for local youth and elderly groups.',
        constitution:
          'Funds raised are held by the CommunityBuyout Trust and released in stages: ' +
          '60% on exchange of contracts for the freehold, 30% on completion of essential ' +
          'repairs (roof, damp, electrics), and 10% held back for a 12-month defects period. ' +
          'If the target is not reached within the pledge window, or the purchase falls ' +
          'through, all pledges and deposits are refunded in full within 14 days. ' +
          'The project team below is accountable to a steering committee that meets monthly ' +
          'and publishes accounts to all supporters twice a year.',
        team: [
          { name: 'Alex Morgan', role: 'Project Lead', bio: 'Local resident, 12 years on the parish council.' },
          { name: 'Priya Shah', role: 'Treasurer', bio: 'Chartered accountant, manages the trust account.' },
          { name: 'Tom O’Neill', role: 'Secretary', bio: 'Handles legal correspondence and minutes.' },
        ],
      });
      addPledge({ projectId: project.id, userId: admin.id, amount: 250, depositAmount: 10 });
    }
  }

  return {
    hashPassword,
    registerUser,
    verifyLogin,
    findUserByEmail,
    findUserById,
    getUsers,
    getSession,
    setSession,
    clearSession,
    getProjects,
    getProjectById,
    addProject,
    updateProject,
    deleteProject,
    getPledges,
    getPledgesForProject,
    getPledgesForUser,
    getRaisedAmount,
    getSupporterCount,
    addPledge,
    refundPledge,
    seedIfEmpty,
    uid,
  };
})();
