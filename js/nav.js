/* Renders the shared header/nav and highlights the active page. */
function renderNav(activePage) {
  const session = CB.getSession();
  const el = document.getElementById('site-header');
  if (!el) return;

  const link = (href, label, key) =>
    `<a href="${href}" class="${activePage === key ? 'active' : ''}">${label}</a>`;

  el.innerHTML = `
    <div class="container">
      <a href="index.html" class="brand"><span class="brand__mark">🏘️</span> CommunityBuyout</a>
      <nav class="site-nav">
        ${link('index.html', 'Projects', 'home')}
        ${session && session.isAdmin ? link('admin.html', 'Admin', 'admin') : ''}
        ${session
          ? link('account.html', session.name.split(' ')[0], 'account')
          : link('account.html', 'Log in', 'account')}
      </nav>
    </div>
  `;
}

document.addEventListener('DOMContentLoaded', () => {
  CB.seedIfEmpty();
});
