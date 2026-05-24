const express = require('express');
const bcrypt = require('bcrypt');
const { query } = require('../db');

const router = express.Router();

router.get('/login', (req, res) => {
  // Ensure we always render the login page for GET /login
  res.render('index', { loggedIn: Boolean(req.session && req.session.user) });
});



const LOGIN_ATTEMPT_MAX_FAILED = Number(process.env.LOGIN_ATTEMPT_MAX_FAILED || 5);
const LOGIN_ATTEMPT_LOCK_MINUTES = Number(process.env.LOGIN_ATTEMPT_LOCK_MINUTES || 15);

function isValidUsername(username) {
  return typeof username === 'string' && /^[a-zA-Z0-9_]{3,50}$/.test(username);
}

function safeTrim(v) {
  return typeof v === 'string' ? v.trim() : '';
}

function getClientIp(req) {
  const xf = req.headers['x-forwarded-for'];
  if (typeof xf === 'string' && xf.length) return xf.split(',')[0].trim();
  return req.ip || 'unknown';
}

function newCaptchaAnswer() {
  // Simple math challenge: A + B (A,B in [1..9])
  const a = 1 + Math.floor(Math.random() * 9);
  const b = 1 + Math.floor(Math.random() * 9);
  return { a, b, answer: String(a + b) };
}

router.get('/captcha', (req, res) => {
  const { a, b, answer } = newCaptchaAnswer();
  req.session.captcha = {
    a,
    b,
    answer,
    createdAt: Date.now(),
  };
  res.json({ question: `${a} + ${b}` });
});

router.post('/login', async (req, res) => {
  const username = safeTrim(req.body.username);
  const password = req.body.password;
  const ip = getClientIp(req);

  if (!isValidUsername(username) || typeof password !== 'string' || password.length < 1) {
    return res.status(401).render('index', { loggedIn: false, error: 'Invalid credentials' });
  }


  // lockout check (IP + username)
  const attemptRows = await query(
    'SELECT failed_count, locked_until FROM login_attempts WHERE ip = ? AND username = ? LIMIT 1',
    [ip, username]
  );
  const attempt = attemptRows && attemptRows[0];
  if (attempt && attempt.locked_until) {
    const lockedUntil = new Date(attempt.locked_until).getTime();
    if (!Number.isNaN(lockedUntil) && Date.now() < lockedUntil) {
      return res
        .status(429)
        .render('index', { loggedIn: false, error: 'Too many failed attempts. Try again later.' });
    }
  }

  const rows = await query(
    'SELECT id, username, password, role FROM users WHERE username = ? LIMIT 1',
    [username]
  );

  const user = rows[0];
  if (!user) {
    await query(
      `INSERT INTO login_attempts (ip, username, failed_count, locked_until)
       VALUES (?, ?, 1, NULL)
       ON DUPLICATE KEY UPDATE
         failed_count = failed_count + 1,
         locked_until = CASE
           WHEN failed_count + 1 >= ? THEN DATE_ADD(NOW(), INTERVAL ? MINUTE)
           ELSE locked_until
         END`,
      [ip, username, LOGIN_ATTEMPT_MAX_FAILED, LOGIN_ATTEMPT_LOCK_MINUTES]
    );

    await query('INSERT INTO logs (user_id, activity) VALUES (?, ?)', [null, 'Login failed (unknown user)']);
    return res.status(401).render('index', { loggedIn: false, error: 'Invalid credentials' });
  }

  const ok = await bcrypt.compare(password, user.password);
  if (!ok) {
    await query(
      `INSERT INTO login_attempts (ip, username, failed_count, locked_until)
       VALUES (?, ?, 1, NULL)
       ON DUPLICATE KEY UPDATE
         failed_count = failed_count + 1,
         locked_until = CASE
           WHEN failed_count + 1 >= ? THEN DATE_ADD(NOW(), INTERVAL ? MINUTE)
           ELSE locked_until
         END`,
      [ip, username, LOGIN_ATTEMPT_MAX_FAILED, LOGIN_ATTEMPT_LOCK_MINUTES]
    );

    await query('INSERT INTO logs (user_id, activity) VALUES (?, ?)', [user.id, 'Login failed (bad password)']);
    return res.status(401).render('index', { loggedIn: false, error: 'Invalid credentials' });
  }

  // success: clear lockout
  await query(
    'UPDATE login_attempts SET failed_count = 0, locked_until = NULL, updated_at = CURRENT_TIMESTAMP WHERE ip = ? AND username = ?',
    [ip, username]
  );

  req.session.regenerate((err) => {
    if (err) return res.status(500).send('Session error');

    req.session.user = { id: user.id, username: user.username, role: user.role };
    req.session.captcha = null;

    query('INSERT INTO logs (user_id, activity) VALUES (?, ?)', [user.id, 'Login success'])
      .catch(() => {});

    return res.redirect('/dashboard');
  });
});

router.post('/logout', async (req, res) => {
  const user = req.session.user;

  try {
    if (user && user.id) {
      await query('INSERT INTO logs (user_id, activity) VALUES (?, ?)', [user.id, 'Logout']);
    }
  } catch {
    // ignore logging failures
  }

  req.session.destroy(() => {
    res.redirect('/');
  });
});

module.exports = router;


