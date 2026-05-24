# TODO

- [ ] Apply fix for missing DB tables causing connection refusal after login.
- [ ] Add robust DB init on server startup:
  - [ ] Ensure required tables exist (users, logs, login_attempts) by executing db/schema.sql.
  - [ ] Keep server running even if DB init fails, but log clearly.
- [ ] Add error handling in routes/auth.js so missing tables return a user-friendly error page instead of crashing.
- [ ] Run `node server.js` and verify:
  - [ ] GET `/` works
  - [ ] POST `/login` redirects to `/dashboard`
  - [ ] `/dashboard` renders without crash

