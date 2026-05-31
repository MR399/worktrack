# WorkTrack

Work-hour tracking and analysis platform for **OCP S.A. — Direction des Systèmes d'Information, Safi**.

Employees log daily work hours against projects and tasks. Managers review and approve entries. Admins manage the full system. Analytics and export features give management a clear picture of team productivity.

---

## Prerequisites

| Tool    | Version |
|---------|---------|
| Node.js | 20 LTS  |
| MySQL   | 8.x     |
| npm     | 9+      |

---

## Quick Start

### 1. Backend setup

```bash
cd backend
npm install
cp .env.example .env
# Edit .env — set DB_USER, DB_PASS, DB_NAME, JWT_SECRET, JWT_REFRESH_SECRET
npx sequelize-cli db:create
npx sequelize-cli db:migrate
npx sequelize-cli db:seed:all
npm run dev        # API starts on http://localhost:5000
```

### 2. Frontend setup

```bash
cd frontend
npm install
cp .env.example .env
# Edit .env — set VITE_API_URL=http://localhost:5000/api/v1
npm run dev        # SPA starts on http://localhost:5173
```

---

## Running Tests

```bash
cd backend
# Ensure worktrack_test database exists:
npx sequelize-cli db:create --env test
npx sequelize-cli db:migrate --env test
# Run the full suite (25+ integration tests):
npm test
```

---

## Production Build

```bash
cd frontend && npm run build   # output: frontend/dist/
cd backend  && NODE_ENV=production node server.js
```

---

## Default Credentials (demo only)

| Role     | Email               | Password   |
|----------|---------------------|------------|
| Admin    | admin@ocp.ma        | Admin1234! |
| Manager  | manager1@ocp.ma     | Test1234!  |
| Employee | employee1@ocp.ma    | Test1234!  |

---

## Architecture

```
worktrack/
├── backend/
│   ├── src/
│   │   ├── config/      DB pool, app factory, env
│   │   ├── controllers/ Thin — delegates 100% to services
│   │   ├── middleware/  JWT auth, RBAC, rate limiter
│   │   ├── models/      Sequelize (User, Project, Task, TimeEntry …)
│   │   ├── routes/      One file per resource
│   │   ├── services/    All business logic
│   │   └── utils/       AppError, auditLogger, pagination
│   ├── migrations/
│   ├── seeders/         90-day realistic dataset
│   └── tests/           Jest + Supertest (25+ tests, TC-01–TC-31)
└── frontend/
    └── src/
        ├── app/         Redux store
        ├── components/  DataTable, Charts, ErrorBoundary, NotificationDropdown …
        ├── features/    RTK Query slices per domain
        ├── guards/      AuthGuard, RoleGuard
        └── pages/       One component per route
```

**Auth flow:** JWT access token (1h) + refresh token (7d) with rotation on every refresh.

---

## Environment Variables

### backend/.env

| Variable               | Description                          | Example                  |
|------------------------|--------------------------------------|--------------------------|
| `NODE_ENV`             | Runtime environment                  | `development`            |
| `PORT`                 | API listen port                      | `5000`                   |
| `DB_HOST`              | MySQL host                           | `127.0.0.1`              |
| `DB_PORT`              | MySQL port                           | `3306`                   |
| `DB_NAME`              | Database name                        | `worktrack_dev`          |
| `DB_USER`              | MySQL user                           | `root`                   |
| `DB_PASS`              | MySQL password                       | *(your password)*        |
| `DB_NAME_TEST`         | Test database name                   | `worktrack_test`         |
| `JWT_SECRET`           | Access token secret                  | *(32+ random chars)*     |
| `JWT_REFRESH_SECRET`   | Refresh token secret                 | *(different 32+ chars)*  |
| `JWT_EXPIRES_IN`       | Access token TTL                     | `1h`                     |
| `JWT_REFRESH_EXPIRES_IN` | Refresh token TTL                  | `7d`                     |
| `BCRYPT_ROUNDS`        | bcrypt cost factor                   | `12`                     |
| `RATE_LIMIT_WINDOW_MS` | Rate limiter window (ms)             | `900000`                 |
| `RATE_LIMIT_MAX`       | Max auth requests per window per IP  | `100`                    |

### frontend/.env

| Variable        | Description            | Example                          |
|-----------------|------------------------|----------------------------------|
| `VITE_API_URL`  | Backend API base URL   | `http://localhost:5000/api/v1`   |

---

## Security Notes

- Passwords stored as bcryptjs hashes (cost 12). Never plain-text in DB or logs.
- `.env` is in `.gitignore`. Use `.env.example` as template — no real values there.
- Auth endpoint rate-limited: 100 requests / 15 min / IP.
- RBAC enforced server-side on every route via `requireRole()` middleware.
