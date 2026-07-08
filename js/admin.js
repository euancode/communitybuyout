document.addEventListener('DOMContentLoaded', () => {
  CB.seedIfEmpty();
  renderNav('admin');

  const container = document.getElementById('admin-container');
  const session = CB.getSession();

  if (!session) {
    container.innerHTML = `
      <h1 class="page-title">Admin</h1>
      <p>You need to log in as an admin to manage projects.</p>
      <a class="btn btn-primary" href="account.html?redirect=admin.html">Log in</a>
    `;
    return;
  }

  if (!session.isAdmin) {
    container.innerHTML = `
      <h1 class="page-title">Admin</h1>
      <p class="alert alert-error">Your account does not have admin access.</p>
    `;
    return;
  }

  const MIN_TEAM_SIZE = 3;
  const CONSTITUTION_TEMPLATE =
    'Funds raised are held on trust and released in stages as the project reaches agreed ' +
    'milestones (e.g. exchange of contracts, completion of works, defects period). \n\n' +
    'If the target is not reached by the pledge deadline, or the purchase/repair falls through, ' +
    'all pledges and deposits are refunded in full within 14 days. \n\n' +
    'The project team below is accountable to a steering committee that meets regularly and ' +
    'publishes accounts to all supporters.';

  let editingId = null;
  let images = [];
  let teamRows = 0;

  container.innerHTML = `
    <h1 class="page-title">Admin</h1>
    <p class="page-subtitle">List a property or plot of land for the community to fund.</p>

    <div class="card">
      <h2 id="form-heading">List a new asset</h2>
      <form id="project-form">
        <div id="form-error"></div>

        <label for="title">Title</label>
        <input type="text" id="title" required />

        <label for="summary">One-line summary</label>
        <input type="text" id="summary" maxlength="140" required />

        <label for="images">Photos</label>
        <input type="file" id="images" accept="image/*" multiple />
        <div class="image-thumbs" id="image-thumbs"></div>
        <p class="field-hint">Photos are stored in your browser only (this is a prototype, not a real image host).</p>

        <label for="target">Target price (£)</label>
        <input type="number" id="target" min="1" required />

        <label for="deposit">Refundable deposit per pledge (£)</label>
        <input type="number" id="deposit" min="1" value="10" required />

        <label for="intended-use">Intended use / project</label>
        <textarea id="intended-use" required placeholder="What will this become, and why does the community need it?"></textarea>

        <label for="constitution">Constitution</label>
        <button type="button" class="btn btn-secondary btn-small" id="fill-template">Use template</button>
        <textarea id="constitution" required placeholder="How will the money be used, and refunded if the goal isn't met? How will the committee manage the project?" style="margin-top:8px"></textarea>

        <fieldset>
          <legend>Project team (minimum ${MIN_TEAM_SIZE} people)</legend>
          <div id="team-rows"></div>
          <button type="button" class="btn btn-secondary btn-small" id="add-team-row">+ Add team member</button>
        </fieldset>

        <div class="form-actions">
          <button type="submit" class="btn btn-primary">Save project</button>
          <button type="button" class="btn btn-secondary" id="cancel-edit" style="display:none">Cancel edit</button>
        </div>
      </form>
    </div>

    <h2>Existing projects</h2>
    <div id="projects-admin-list"></div>
  `;

  const imagesInput = document.getElementById('images');
  const thumbsEl = document.getElementById('image-thumbs');
  const teamRowsEl = document.getElementById('team-rows');

  function renderThumbs() {
    thumbsEl.innerHTML = images
      .map(
        (src, i) => `
      <div style="position:relative">
        <img src="${src}" alt="photo ${i + 1}" />
        <button type="button" class="remove-thumb" data-i="${i}">remove</button>
      </div>`
      )
      .join('');
    thumbsEl.querySelectorAll('.remove-thumb').forEach((btn) => {
      btn.addEventListener('click', () => {
        images.splice(Number(btn.dataset.i), 1);
        renderThumbs();
      });
    });
  }

  imagesInput.addEventListener('change', () => {
    const files = Array.from(imagesInput.files);
    let remaining = files.length;
    if (remaining === 0) return;
    files.forEach((file) => {
      const reader = new FileReader();
      reader.onload = () => {
        images.push(reader.result);
        remaining -= 1;
        if (remaining === 0) {
          renderThumbs();
          imagesInput.value = '';
        }
      };
      reader.readAsDataURL(file);
    });
  });

  function addTeamRow(member = { name: '', role: '', bio: '' }) {
    teamRows += 1;
    const row = document.createElement('div');
    row.className = 'team-member-row';
    row.dataset.row = teamRows;
    row.innerHTML = `
      <label>Name</label>
      <input type="text" class="team-name" value="${member.name}" />
      <label>Role</label>
      <input type="text" class="team-role" value="${member.role}" placeholder="e.g. Treasurer" />
      <label>Short bio (optional)</label>
      <input type="text" class="team-bio" value="${member.bio || ''}" />
      <button type="button" class="btn btn-danger btn-small remove-team-row">Remove</button>
    `;
    row.querySelector('.remove-team-row').addEventListener('click', () => {
      if (teamRowsEl.children.length <= MIN_TEAM_SIZE) {
        alert(`The project team must have at least ${MIN_TEAM_SIZE} people.`);
        return;
      }
      row.remove();
    });
    teamRowsEl.appendChild(row);
  }

  document.getElementById('add-team-row').addEventListener('click', () => addTeamRow());
  document.getElementById('fill-template').addEventListener('click', () => {
    document.getElementById('constitution').value = CONSTITUTION_TEMPLATE;
  });

  function resetForm() {
    editingId = null;
    images = [];
    document.getElementById('project-form').reset();
    renderThumbs();
    teamRowsEl.innerHTML = '';
    teamRows = 0;
    for (let i = 0; i < MIN_TEAM_SIZE; i++) addTeamRow();
    document.getElementById('form-heading').textContent = 'List a new asset';
    document.getElementById('cancel-edit').style.display = 'none';
    document.getElementById('form-error').innerHTML = '';
  }

  document.getElementById('cancel-edit').addEventListener('click', resetForm);

  document.getElementById('project-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const errorEl = document.getElementById('form-error');
    errorEl.innerHTML = '';

    const team = Array.from(teamRowsEl.querySelectorAll('.team-member-row'))
      .map((row) => ({
        name: row.querySelector('.team-name').value.trim(),
        role: row.querySelector('.team-role').value.trim(),
        bio: row.querySelector('.team-bio').value.trim(),
      }))
      .filter((m) => m.name && m.role);

    if (team.length < MIN_TEAM_SIZE) {
      errorEl.innerHTML = `<p class="alert alert-error">Add at least ${MIN_TEAM_SIZE} project team members (name + role required).</p>`;
      return;
    }

    const payload = {
      title: document.getElementById('title').value.trim(),
      summary: document.getElementById('summary').value.trim(),
      images: images.slice(),
      targetAmount: Number(document.getElementById('target').value),
      depositAmount: Number(document.getElementById('deposit').value),
      intendedUse: document.getElementById('intended-use').value.trim(),
      constitution: document.getElementById('constitution').value.trim(),
      team,
    };

    if (editingId) {
      CB.updateProject(editingId, payload);
    } else {
      CB.addProject(payload);
    }

    resetForm();
    drawProjectsList();
  });

  function loadForEdit(project) {
    editingId = project.id;
    images = (project.images || []).slice();
    document.getElementById('title').value = project.title;
    document.getElementById('summary').value = project.summary || '';
    document.getElementById('target').value = project.targetAmount;
    document.getElementById('deposit').value = project.depositAmount;
    document.getElementById('intended-use').value = project.intendedUse;
    document.getElementById('constitution').value = project.constitution;
    renderThumbs();
    teamRowsEl.innerHTML = '';
    teamRows = 0;
    (project.team.length ? project.team : [{}, {}, {}]).forEach((m) => addTeamRow(m));
    document.getElementById('form-heading').textContent = `Editing: ${project.title}`;
    document.getElementById('cancel-edit').style.display = '';
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function money(n) {
    return Number(n).toLocaleString('en-GB', { style: 'currency', currency: 'GBP', maximumFractionDigits: 0 });
  }

  function drawProjectsList() {
    const listEl = document.getElementById('projects-admin-list');
    const projects = CB.getProjects().slice().sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

    if (projects.length === 0) {
      listEl.innerHTML = '<p class="empty-state">No projects listed yet.</p>';
      return;
    }

    listEl.innerHTML = projects
      .map((project) => {
        const raised = CB.getRaisedAmount(project.id);
        const supporters = CB.getSupporterCount(project.id);
        const depositsTotal = CB.getPledgesForProject(project.id)
          .filter((p) => p.status === 'active')
          .reduce((sum, p) => sum + p.depositAmount, 0);

        return `
          <div class="card">
            <span class="status-pill">${project.status}</span>
            <h3>${project.title}</h3>
            <p class="field-hint">${money(raised)} raised of ${money(project.targetAmount)} &middot; ${supporters} supporters &middot; ${money(depositsTotal)} in deposits held</p>
            <div class="form-actions">
              <button class="btn btn-secondary btn-small edit-btn" data-id="${project.id}">Edit</button>
              <select class="status-select" data-id="${project.id}">
                <option value="active" ${project.status === 'active' ? 'selected' : ''}>Active</option>
                <option value="funded" ${project.status === 'funded' ? 'selected' : ''}>Funded</option>
                <option value="closed" ${project.status === 'closed' ? 'selected' : ''}>Closed</option>
              </select>
              <button class="btn btn-danger btn-small delete-btn" data-id="${project.id}">Delete</button>
              <a class="btn btn-secondary btn-small" href="project.html?id=${project.id}">View</a>
            </div>
          </div>
        `;
      })
      .join('');

    listEl.querySelectorAll('.edit-btn').forEach((btn) => {
      btn.addEventListener('click', () => loadForEdit(CB.getProjectById(btn.dataset.id)));
    });
    listEl.querySelectorAll('.status-select').forEach((sel) => {
      sel.addEventListener('change', () => {
        CB.updateProject(sel.dataset.id, { status: sel.value });
        drawProjectsList();
      });
    });
    listEl.querySelectorAll('.delete-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (confirm('Delete this project and all its pledges? This cannot be undone.')) {
          CB.deleteProject(btn.dataset.id);
          drawProjectsList();
        }
      });
    });
  }

  resetForm();
  drawProjectsList();
});
