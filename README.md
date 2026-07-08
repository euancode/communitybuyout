# CommunityBuyout

A mobile-first prototype for community groups pledging to buy out or repair
local buildings and land. Admins list an asset with a target price, a plan,
a constitution, and a project team; supporters pledge a fixed or custom
amount, securing it with a small refundable deposit, and can log back in
later to review or withdraw their pledge.

## Running it

This is a static site with **no build step and no backend** — everything is
stored in the browser's `localStorage`. Serve the folder with any static
file server and open `index.html`, e.g.:

```
python3 -m http.server 8000
```

Then visit `http://localhost:8000/index.html`.

## Pages

- `index.html` — browse all listed projects, each with a thermometer showing
  progress toward its target.
- `project.html?id=...` — project detail: photo gallery, thermometer, the
  plan, the pledge form (fixed amounts or custom amount + refundable
  deposit), the project team, and the constitution.
- `account.html` — register / log in, and view or withdraw your own pledges.
- `admin.html` — admin-only: create/edit/delete listings, upload photos,
  write the constitution, manage the project team (minimum 3 people
  enforced), and mark a project active / funded / closed.

## Demo logins

```
admin: admin@communitybuyout.local / admin123
user:  demo@communitybuyout.local / demo1234
```

A demo project ("The Old Reading Rooms") is seeded automatically the first
time the site loads.

## Data model (all in localStorage)

- `cb_users` — name, email, password hash, admin flag.
- `cb_projects` — title, summary, images (base64 data URLs), target amount,
  deposit amount, intended use, constitution, team members, status.
- `cb_pledges` — project id, user id, pledged amount, deposit amount,
  status (active/refunded).
- `cb_session` — the currently logged-in user id.

## Important limitations — this is a prototype

- **No real backend.** Data lives only in one browser, on one device. Clear
  site data (or use a different browser/device) and it's gone. There is no
  sync between users.
- **No real payments.** "Taking a deposit" and "pledging" just write a
  record to localStorage. A production version needs a real payment
  provider (e.g. Stripe, GoCashless/GoCardless) to actually take and refund
  money, plus a server to hold pledge/trust data safely.
- **Not secure authentication.** Passwords are hashed with a trivial
  non-cryptographic hash purely so they aren't stored as plain text in this
  demo. Don't reuse real passwords, and don't treat this as production-grade
  auth — a real deployment needs proper server-side auth (e.g. bcrypt/argon2
  + HTTPS + a real backend).
- **No image hosting.** Uploaded photos are embedded as base64 data URLs
  directly in localStorage, which is fine for a handful of small demo images
  but won't scale — a real version needs proper file storage.

## Suggested next steps for a real deployment

1. Move `cb_*` storage to a real database behind an API (still keep the same
   shape — it maps cleanly to tables: users, projects, pledges).
2. Integrate a payment provider for deposits and for collecting the full
   pledge if/when a project hits its target.
3. Add email verification and password reset.
4. Add an audit trail / published accounts view per project, matching what
   the constitution promises supporters.
5. Add pagination/search once there are more than a handful of projects.
