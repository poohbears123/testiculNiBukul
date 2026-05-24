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

