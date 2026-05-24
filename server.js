const path = require('path');
const express = require('express');
const session = require('express-session');
const bcrypt = require('bcrypt');

const fs = require('fs');

const { query, initFromSqlFile } = require('./db');
const { requireAuth } = require('./middleware/auth');
const authRoutes = require('./routes/auth');
const userRoutes = require('./routes/users');
const adminRoutes = require('./routes/admin');

const app = express();

app.use(express.urlencoded({ extended: false }));


app.use(
  session({
    secret: process.env.SESSION_SECRET || 'fcu-bell-secret-change-me',
    resave: false,
    saveUninitialized: false,
    cookie: {
      httpOnly: true,
      sameSite: 'lax',
      // secure: true, // enable when behind HTTPS
    },
  })
);

app.set('views', path.join(__dirname, 'views'));
app.set('view engine', 'ejs');

// Serve static assets (CSS, images)
app.use(express.static(path.join(__dirname, 'public')));

app.use(authRoutes);
app.use('/users', userRoutes);
app.use('/admin', adminRoutes);

app.get('/', (req, res) => {
  res.render('index', { loggedIn: Boolean(req.session.user) });
});

app.get('/dashboard', requireAuth, (req, res) => {
  res.render('dashboard', { user: req.session.user });
});

// Initialize DB schema (if missing) and seed initial admin.
// This prevents crashes like: "Table 'fcu_bell.login_attempts' doesn't exist".
async function initDbAndSeedAdmin() {
  const schemaPath = path.join(__dirname, 'db', 'schema.sql');

  try {
    const schemaSql = fs.readFileSync(schemaPath, 'utf8');
    await initFromSqlFile(schemaSql);
  } catch (err) {
    // Keep server running even if DB init fails.
    console.error('DB schema init skipped:', err.code || err.message || err);
  }

  // Seed initial admin if the table is empty.
  try {
    const users = await query('SELECT id FROM users LIMIT 1', []);
    if (users && users.length) return;

    const fullname = process.env.ADMIN_FULLNAME || 'Administrator';
    const username = process.env.ADMIN_USERNAME || 'admin';
    const passwordPlain = process.env.ADMIN_PASSWORD || 'admin';
    const passwordHash = await bcrypt.hash(passwordPlain, 12);

    await query(
      'INSERT INTO users (fullname, username, password, role) VALUES (?, ?, ?, ?)',
      [fullname, username, passwordHash, 'Admin']
    );
  } catch (err) {
    // Keep server running even if DB isn't set up.
    console.error('Seed skipped (DB not ready yet):', err.code || err.message || err);
  }
}

const port = process.env.PORT || 3000;
initDbAndSeedAdmin().finally(() => {
  app.listen(port, () => {
    console.log(`FCU Bell System running at http://localhost:${port}`);
  });
});




