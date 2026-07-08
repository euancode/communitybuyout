document.addEventListener('DOMContentLoaded', () => {
  CB.seedIfEmpty();
  renderNav('home');

  const list = document.getElementById('projects-list');
  const projects = CB.getProjects().slice().sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

  if (projects.length === 0) {
    list.innerHTML = '<p class="empty-state">No projects listed yet. Check back soon.</p>';
    return;
  }

  list.innerHTML = projects
    .map((project) => {
      const raised = CB.getRaisedAmount(project.id);
      const supporters = CB.getSupporterCount(project.id);
      const statusClass =
        project.status === 'funded' ? 'status-pill--funded' : project.status === 'closed' ? 'status-pill--closed' : '';
      const image = project.images && project.images[0];

      return `
        <a class="card project-card" href="project.html?id=${project.id}">
          <span class="status-pill ${statusClass}">${project.status}</span>
          ${image ? `<img class="project-card__image" src="${image}" alt="${project.title}" />` : '<div class="project-card__image"></div>'}
          <h2 class="project-card__title">${project.title}</h2>
          <p class="project-card__summary">${project.summary || ''}</p>
          ${renderThermometer({ raised, target: project.targetAmount, supporters }, 'small')}
        </a>
      `;
    })
    .join('');
});
