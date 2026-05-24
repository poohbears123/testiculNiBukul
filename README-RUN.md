## How to Run the FCU Bell System Code (after cloning from GitHub)

### 1) Prerequisites
- **Node.js** (includes npm)
- **MySQL** (or MariaDB) running locally

### 2) Get the code
1. Clone/copy the repository into your web folder (example path):
   - `e:/xampp/htdocs/fcu-bell-system`
2. Open the folder in VSCode.

### 3) Install dependencies
From the project folder:
```bat
npm install
```

### 4) Create the database in MySQL
Create a database named:
- `fcu_bell`

The app will create the required tables automatically on startup using `db/schema.sql`.

### 5) Configure database connection (environment variables)
The app reads these variables (defaults are shown):
- `DB_HOST` (default: `localhost`)
- `DB_USER` (default: `root`)
- `DB_PASS` (default: empty string)
- `DB_NAME` (default: `fcu_bell`)
- `DB_PORT` (default: `3306`)

You can set them before running (Windows Command Prompt example):
```bat
set DB_HOST=localhost
set DB_USER=root
set DB_PASS=YOUR_MYSQL_PASSWORD
set DB_NAME=fcu_bell
set PORT=3000

set SESSION_SECRET=any-long-random-string
set ADMIN_FULLNAME=Administrator
set ADMIN_USERNAME=admin
set ADMIN_PASSWORD=admin
```

If you do not set admin env vars, the app will seed a default admin:
- **username:** `admin`
- **password:** `admin`

### 6) Run the server
From the project folder:
```bat
npm start
```
(or)
```bat
node server.js
```

Expected output (example):
- `FCU Bell System running at http://localhost:3000`

### 7) Open the app
In your browser:
- `http://localhost:3000/`

After logging in, `/dashboard` is protected (requires authentication).

---

## Important: How DB initialization + admin seeding works
On startup, `server.js`:
1. Tries to load and apply `db/schema.sql` (best-effort).
2. Seeds an initial admin user **only if** the `users` table is empty.

So normally you only need to ensure MySQL is running and that the app can connect to the configured database.

## Important: if data base error occurs insert code into XAMPP
```bat
CREATE TABLE IF NOT EXISTS users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  fullname VARCHAR(100) NOT NULL,
  username VARCHAR(50) NOT NULL UNIQUE,
  password VARCHAR(255) NOT NULL,
  role ENUM('Admin','User') NOT NULL DEFAULT 'User',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS logs (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NULL,
  activity VARCHAR(255) NOT NULL,
  timestamp TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_logs_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL
);

-- Track login attempts for lockout by IP+username
CREATE TABLE IF NOT EXISTS login_attempts (
  ip VARCHAR(45) NOT NULL,
  username VARCHAR(50) NOT NULL,
  failed_count INT NOT NULL DEFAULT 0,
  locked_until DATETIME NULL,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (ip, username),
  INDEX idx_login_attempts_locked_until (locked_until)
);

-- Helpful index
CREATE INDEX IF NOT EXISTS idx_logs_timestamp ON logs(timestamp);
```
