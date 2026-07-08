document.addEventListener('DOMContentLoaded', () => {
  CB.seedIfEmpty();
  renderNav('account');

  const container = document.getElementById('account-container');
  const params = new URLSearchParams(window.location.search);
  const redirectTo = params.get('redirect');

  function money(n) {
    return Number(n).toLocaleString('en-GB', { style: 'currency', currency: 'GBP', maximumFractionDigits: 2 });
  }

  function renderLoggedOut() {
    container.innerHTML = `
      <h1 class="page-title">My account</h1>
      <p class="page-subtitle">Log in to make pledges and manage your existing ones.</p>

      <div class="card">
        <h2>Log in</h2>
        <form id="login-form">
          <div id="login-error"></div>
          <label for="login-email">Email</label>
          <input type="email" id="login-email" required />
          <label for="login-password">Password</label>
          <input type="password" id="login-password" required />
          <div class="form-actions">
            <button type="submit" class="btn btn-primary">Log in</button>
          </div>
        </form>
      </div>

      <div class="card">
        <h2>Create an account</h2>
        <form id="register-form">
          <div id="register-error"></div>
          <label for="reg-name">Full name</label>
          <input type="text" id="reg-name" required />
          <label for="reg-email">Email</label>
          <input type="email" id="reg-email" required />
          <label for="reg-password">Password</label>
          <input type="password" id="reg-password" minlength="4" required />
          <div class="form-actions">
            <button type="submit" class="btn btn-secondary">Register</button>
          </div>
        </form>
      </div>

      <p class="field-hint">Demo admin login: admin@communitybuyout.local / admin123</p>
    `;

    document.getElementById('login-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const email = document.getElementById('login-email').value.trim();
      const password = document.getElementById('login-password').value;
      const user = CB.verifyLogin(email, password);
      if (!user) {
        document.getElementById('login-error').innerHTML =
          '<p class="alert alert-error">Incorrect email or password.</p>';
        return;
      }
      CB.setSession(user.id);
      afterAuth();
    });

    document.getElementById('register-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const name = document.getElementById('reg-name').value.trim();
      const email = document.getElementById('reg-email').value.trim();
      const password = document.getElementById('reg-password').value;
      try {
        const user = CB.registerUser({ name, email, password });
        CB.setSession(user.id);
        afterAuth();
      } catch (err) {
        document.getElementById('register-error').innerHTML = `<p class="alert alert-error">${err.message}</p>`;
      }
    });
  }

  function afterAuth() {
    if (redirectTo) {
      window.location.href = redirectTo;
    } else {
      renderLoggedIn();
    }
  }

  function renderLoggedIn() {
    const session = CB.getSession();
    const pledges = CB.getPledgesForUser(session.id).slice().sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

    container.innerHTML = `
      <h1 class="page-title">Hi ${session.name}</h1>
      <p class="page-subtitle">${session.email}${session.isAdmin ? ' &middot; Admin' : ''}</p>

      <h2>My pledges</h2>
      <div id="pledges-list"></div>

      <button id="logout-btn" class="btn btn-secondary">Log out</button>
    `;

    const list = document.getElementById('pledges-list');
    if (pledges.length === 0) {
      list.innerHTML = '<p class="empty-state">You haven\'t pledged to any projects yet. <a href="index.html">Browse projects</a></p>';
    } else {
      list.innerHTML = pledges
        .map((pledge) => {
          const project = CB.getProjectById(pledge.projectId);
          return `
            <div class="pledge-row">
              <div class="pledge-row__meta">
                <span>${project ? project.title : 'Unknown project'}</span>
                <span class="status-pill ${pledge.status === 'refunded' ? 'status-pill--closed' : ''}">${pledge.status}</span>
              </div>
              <div class="pledge-row__amount">${money(pledge.amount)}</div>
              <div class="field-hint">Deposit paid: ${money(pledge.depositAmount)} &middot; ${new Date(pledge.createdAt).toLocaleDateString('en-GB')}</div>
              ${pledge.status === 'active' ? `<button class="btn btn-danger btn-small refund-btn" data-id="${pledge.id}">Withdraw pledge &amp; refund deposit</button>` : ''}
            </div>
          `;
        })
        .join('');

      list.querySelectorAll('.refund-btn').forEach((btn) => {
        btn.addEventListener('click', () => {
          if (confirm('Withdraw this pledge? Your deposit will be refunded.')) {
            CB.refundPledge(btn.dataset.id);
            renderLoggedIn();
          }
        });
      });
    }

    document.getElementById('logout-btn').addEventListener('click', () => {
      CB.clearSession();
      renderNav('account');
      renderLoggedOut();
    });
  }

  if (CB.getSession()) {
    if (redirectTo) {
      window.location.href = redirectTo;
    } else {
      renderLoggedIn();
    }
  } else {
    renderLoggedOut();
  }
});
