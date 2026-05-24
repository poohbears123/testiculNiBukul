const express = require('express');
const bcrypt = require('bcrypt');
const { query } = require('../db');
const { requireAuth, requireRole } = require('../middleware/auth');

const router = express.Router();

function isValidUsername(username) {
  return typeof username === 'string' && /^[a-zA-Z0-9_]{3,50}$/.test(username);
}

function isValidFullname(fullname) {
  return typeof fullname === 'string' && fullname.trim().length >= 3 && fullname.trim().length <= 100;
}

function isValidRole(role) {
  return role === 'Admin' || role === 'User';
}

function safeTrim(v) {
  return typeof v === 'string' ? v.trim() : '';
}

// List users
router.get('/', requireAuth, requireRole('Admin'), async (req, res) => {
  const users = await query(
    'SELECT id, fullname, username, role, created_at FROM users ORDER BY id DESC',
    []
  );
  res.render('users/index', { users, currentUser: req.session.user });
});

// New user form
router.get('/new', requireAuth, requireRole('Admin'), (req, res) => {
  res.render('users/form', {
    mode: 'create',
    user: { fullname: '', username: '', role: 'User' },
    currentUser: req.session.user,
    error: null,
  });
});

// Create user
router.post('/', requireAuth, requireRole('Admin'), async (req, res) => {
  try {
    const fullname = safeTrim(req.body.fullname);
    const username = safeTrim(req.body.username);
    const role = req.body.role;
    const password = req.body.password;

    if (!isValidFullname(fullname)) return res.status(400).render('users/form', {
      mode: 'create',
      user: { fullname, username, role: isValidRole(role) ? role : 'User' },
      currentUser: req.session.user,
      error: 'Invalid fullname',
    });

    if (!isValidUsername(username)) return res.status(400).render('users/form', {
      mode: 'create',
      user: { fullname, username, role: isValidRole(role) ? role : 'User' },
      currentUser: req.session.user,
      error: 'Invalid username',
    });

    if (!isValidRole(role)) return res.status(400).render('users/form', {
      mode: 'create',
      user: { fullname, username, role: 'User' },
      currentUser: req.session.user,
      error: 'Invalid role',
    });

    if (typeof password !== 'string' || password.length < 8) return res.status(400).render('users/form', {
      mode: 'create',
      user: { fullname, username, role },
      currentUser: req.session.user,
      error: 'Password must be at least 8 characters',
    });

    const passwordHash = await bcrypt.hash(password, 12);

    await query(
      'INSERT INTO users (fullname, username, password, role) VALUES (?, ?, ?, ?)',
      [fullname, username, passwordHash, role]
    );

    await query('INSERT INTO logs (user_id, activity) VALUES (?, ?)', [req.session.user.id, 'Admin created a user']);

    return res.redirect('/users');
  } catch (err) {
    const msg = String(err && err.code ? err.code : err).includes('ER_DUP_ENTRY')
      ? 'Username already exists'
      : 'Failed to create user';

    return res.status(500).render('users/form', {
      mode: 'create',
      user: {
        fullname: safeTrim(req.body.fullname),
        username: safeTrim(req.body.username),
        role: isValidRole(req.body.role) ? req.body.role : 'User',
      },
      currentUser: req.session.user,
      error: msg,
    });
  }
});

// Edit user form
router.get('/:id/edit', requireAuth, requireRole('Admin'), async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) return res.status(400).send('Bad Request');

  const rows = await query('SELECT id, fullname, username, role FROM users WHERE id = ?', [id]);
  const user = rows[0];
  if (!user) return res.status(404).send('Not found');

  res.render('users/form', {
    mode: 'edit',
    user,
    currentUser: req.session.user,
    error: null,
  });
});

// Update user
router.post('/:id', requireAuth, requireRole('Admin'), async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) return res.status(400).send('Bad Request');

  try {
    const fullname = safeTrim(req.body.fullname);
    const role = req.body.role;
    const password = req.body.password; // optional

    if (!isValidFullname(fullname)) return res.status(400).send('Invalid fullname');
    if (!isValidRole(role)) return res.status(400).send('Invalid role');

    let passwordHash;
    const shouldUpdatePassword = typeof password === 'string' && password.trim().length > 0;
    if (shouldUpdatePassword) {
      if (password.length < 8) return res.status(400).send('Password must be at least 8 characters');
      passwordHash = await bcrypt.hash(password, 12);
    }

    if (shouldUpdatePassword) {
      await query(
        'UPDATE users SET fullname = ?, role = ?, password = ? WHERE id = ?',
        [fullname, role, passwordHash, id]
      );
    } else {
      await query(
        'UPDATE users SET fullname = ?, role = ? WHERE id = ?',
        [fullname, role, id]
      );
    }

    await query('INSERT INTO logs (user_id, activity) VALUES (?, ?)', [req.session.user.id, 'Admin updated a user']);

    res.redirect('/users');
  } catch {
    res.status(500).send('Failed to update user');
  }
});

// Delete user
router.post('/:id/delete', requireAuth, requireRole('Admin'), async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) return res.status(400).send('Bad Request');

  try {
    await query('DELETE FROM users WHERE id = ?', [id]);
    await query('INSERT INTO logs (user_id, activity) VALUES (?, ?)', [req.session.user.id, 'Admin deleted a user']);
    res.redirect('/users');
  } catch {
    res.status(500).send('Failed to delete user');
  }
});

module.exports = router;

