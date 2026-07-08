document.addEventListener('DOMContentLoaded', () => {
  CB.seedIfEmpty();
  renderNav();

  const params = new URLSearchParams(window.location.search);
  const projectId = params.get('id');
  const container = document.getElementById('project-container');
  const project = projectId && CB.getProjectById(projectId);

  if (!project) {
    container.innerHTML = '<p class="empty-state">That project could not be found. <a href="index.html">Back to all projects</a></p>';
    return;
  }

  document.title = `${project.title} - CommunityBuyout`;

  const FIXED_AMOUNTS = [10, 25, 50, 100];
  let selectedAmount = null;

  function money(n) {
    return Number(n).toLocaleString('en-GB', { style: 'currency', currency: 'GBP', maximumFractionDigits: 2 });
  }

  function renderGallery() {
    if (!project.images || project.images.length === 0) {
      return '<div class="hero-gallery--empty">No photos yet</div>';
    }
    return `<div class="hero-gallery">${project.images
      .map((src) => `<img src="${src}" alt="${project.title}" />`)
      .join('')}</div>`;
  }

  function renderTeam() {
    return `
      <div class="team-grid">
        ${project.team
          .map(
            (member) => `
          <div class="team-member">
            <div class="team-member__name">${member.name}</div>
            <div class="team-member__role">${member.role}</div>
            ${member.bio ? `<div class="team-member__bio">${member.bio}</div>` : ''}
          </div>`
          )
          .join('')}
      </div>
    `;
  }

  function renderPledgeSection() {
    const session = CB.getSession();
    if (project.status !== 'active') {
      return `<p class="notice-banner">This project is ${project.status} and is no longer accepting pledges.</p>`;
    }

    if (!session) {
      return `
        <p>You need to be logged in to pledge.</p>
        <a class="btn btn-primary btn-block" href="account.html?redirect=${encodeURIComponent(`project.html?id=${project.id}`)}">Log in / Register to pledge</a>
      `;
    }

    return `
      <form id="pledge-form">
        <div class="amount-options">
          ${FIXED_AMOUNTS.map((amt) => `<button type="button" class="amount-option" data-amount="${amt}">${money(amt)}</button>`).join('')}
        </div>
        <label for="custom-amount">Or enter a custom amount (£)</label>
        <input type="number" id="custom-amount" class="custom-amount" min="1" step="1" placeholder="e.g. 75" />

        <div class="deposit-note">
          A small refundable deposit of <strong>${money(project.depositAmount)}</strong> secures your pledge now.
          The remaining balance is only collected if the project reaches its target. If the target isn't reached,
          or the purchase falls through, your deposit and pledge are refunded in full.
        </div>

        <div id="pledge-error"></div>
        <button type="submit" class="btn btn-primary btn-block">Pledge &amp; pay ${money(project.depositAmount)} deposit</button>
      </form>
    `;
  }

  function draw() {
    const raised = CB.getRaisedAmount(project.id);
    const supporters = CB.getSupporterCount(project.id);
    const statusClass =
      project.status === 'funded' ? 'status-pill--funded' : project.status === 'closed' ? 'status-pill--closed' : '';

    container.innerHTML = `
      <p><a href="index.html">&larr; All projects</a></p>
      <span class="status-pill ${statusClass}">${project.status}</span>
      <h1 class="page-title">${project.title}</h1>
      <p class="page-subtitle">${project.summary || ''}</p>

      ${renderGallery()}

      ${renderThermometer({ raised, target: project.targetAmount, supporters }, 'large')}

      <section class="block">
        <h2>The plan</h2>
        <p>${project.intendedUse}</p>
      </section>

      <section class="block" id="pledge-section">
        <h2>Make a pledge</h2>
        ${renderPledgeSection()}
      </section>

      <section class="block">
        <h2>Project team</h2>
        ${renderTeam()}
      </section>

      <section class="block">
        <h2>Constitution</h2>
        <div class="constitution">${project.constitution}</div>
      </section>
    `;

    const form = document.getElementById('pledge-form');
    if (form) attachPledgeForm(form);
  }

  function attachPledgeForm(form) {
    const buttons = form.querySelectorAll('.amount-option');
    const customInput = form.querySelector('#custom-amount');

    buttons.forEach((btn) => {
      btn.addEventListener('click', () => {
        buttons.forEach((b) => b.classList.remove('selected'));
        btn.classList.add('selected');
        selectedAmount = Number(btn.dataset.amount);
        customInput.value = '';
      });
    });

    customInput.addEventListener('input', () => {
      buttons.forEach((b) => b.classList.remove('selected'));
      selectedAmount = customInput.value ? Number(customInput.value) : null;
    });

    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const errorEl = document.getElementById('pledge-error');
      errorEl.innerHTML = '';

      if (!selectedAmount || selectedAmount <= 0) {
        errorEl.innerHTML = '<p class="alert alert-error">Choose an amount, or enter a custom amount above £0.</p>';
        return;
      }

      const session = CB.getSession();
      const pledgedAmount = selectedAmount;
      CB.addPledge({
        projectId: project.id,
        userId: session.id,
        amount: pledgedAmount,
        depositAmount: project.depositAmount,
      });

      selectedAmount = null;
      draw();
      const pledgeSection = document.getElementById('pledge-section');
      pledgeSection.insertAdjacentHTML(
        'afterbegin',
        `<p class="alert alert-success">Thanks! Your pledge of ${money(pledgedAmount)} was recorded and your deposit was taken. You can manage it any time from <a href="account.html">My account</a>.</p>`
      );
    });
  }

  draw();
});
