# Demo Auth Starter Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build the `demo-auth` starter repository with an Express MVC + MySQL2 User CRUD backend (with DB init & seed scripts) and a UI-only React (Vite + Tailwind CSS) frontend with `/login`, `/register`, and `/users` routes split cleanly into `src/components/`.

**Architecture:** Two independent workspaces (`backend/` and `frontend/`) using plain ES Modules (`"type": "module"`). The backend follows classic Express MVC (`config/`, `database/`, `models/`, `controllers/`, `routes/`, `middlewares/`) with dependency-injectable `createApp({ userModel })` for deterministic unit testing; the frontend uses Vite + React + Tailwind CSS v4 + `react-router-dom` with thin pages in `src/pages/` composing purely static UI components from `src/components/`.

**Tech Stack:** Node.js (ESM, `node:test`), Express, `mysql2/promise`, `dotenv`, `cors`, React, Vite, Tailwind CSS v4 (`@tailwindcss/vite`), `react-router-dom`.

**Spec:** `docs/superpowers/specs/2026-12-14-demo-auth-starter-design.md`

## Global Constraints

- Both `backend/package.json` and `frontend/package.json` MUST set `"type": "module"` (plain JavaScript ESM, no TypeScript).
- Backend runtime dependencies are limited to `express`, `mysql2`, `dotenv`, `cors`; tests use built-in `node:test` and `node:assert/strict`.
- Backend responses MUST use `{ success: true, data: ... }` (or `{ success: true, message: ... }`) and `{ success: false, message: "..." }`.
- Backend read/create/update endpoints and `UserModel` read queries MUST NEVER return the `password` column.
- Database passwords in `seed.js` and CRUD are stored as plain text (no `bcrypt` or auth endpoints yet).
- Frontend MUST be strictly UI-only: no `fetch`/`axios`, no authentication logic, no CRUD state mutations, and no business form submission handlers.
- Frontend routes MUST include `/login`, `/register`, `/users`, plus `/` and `*` redirecting to `/login`.

## Review Focus

- Partially numeric or non-positive `:id` values (`/api/users/1abc`, `/api/users/0`, `/api/users/-3`, `/api/users/1.5`) must return `400` rather than being coerced by `parseInt` — pinned in Task 2.
- Whitespace-only required fields (`name`, `email`, `password`) or missing `@` in `email` must return `400` rather than saving blank/invalid records — pinned in Task 2.
- Malformed JSON payloads sent with `Content-Type: application/json` must return `400` JSON (`{ success: false, message: "Invalid JSON payload" }`) rather than `500` — pinned in Task 2.
- Unsafe `DB_NAME` values (containing spaces, quotes, or semicolons) in `init.js` must be rejected by `/^[a-zA-Z0-9_]+$/` before any SQL runs — pinned in Task 1.
- Visiting `/` or an unknown path like `/unknown` in the frontend must redirect to `/login`, and no frontend component may invoke `fetch` or `axios` — pinned in Task 4.

---

### Task 1: Backend Scaffold, MySQL2 Config & Database Init/Seed Scripts

**Files:**
- Create: `backend/package.json`
- Create: `backend/.env.example`
- Create: `backend/.gitignore`
- Create: `backend/src/config/db.js`
- Create: `backend/src/database/init.js`
- Create: `backend/src/database/seed.js`
- Test: `backend/tests/database.test.js`

**Interfaces:**
- Consumes: Environment variables `PORT`, `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME`.
- Produces:
  - `backend/src/config/db.js`:
    - `export function getDbConfig(env = process.env)` → `{ host, port, user, password, database }`
    - `export const pool` (`mysql2/promise` pool created from `getDbConfig()`)
    - `export default pool`
  - `backend/src/database/init.js`:
    - `export function validateDbName(dbName)` → returns `dbName` if matching `/^[a-zA-Z0-9_]+$/`, else throws `Error`
    - `export const CREATE_USERS_TABLE_SQL` (string)
    - `export async function initDatabase(config = getDbConfig())` → creates DB + `users` table and closes connection
  - `backend/src/database/seed.js`:
    - `export const SEED_USERS` (array of 5 objects `{ name, email, password, role }`: 1 `admin`, 4 `user`)
    - `export async function seedUsers(dbPool = pool)` → inserts `SEED_USERS` with `INSERT IGNORE INTO users (name, email, password, role) VALUES ?`

- [ ] **Step 1: Initialize `backend/package.json`, `.env.example`, `.gitignore`, and install dependencies**

Create `backend/package.json` with `"type": "module"`, scripts (`dev`, `start`, `db:init`, `db:seed`, `db:setup`, `test`), and dependencies `express`, `mysql2`, `dotenv`, `cors`. Create `backend/.env.example` matching spec Section 2.3 and `backend/.gitignore` ignoring `node_modules/` and `.env`.

Run: `cd /Users/cuongtran/Desktop/demo-auth/backend && npm install`
Expected: `node_modules/` and `package-lock.json` created with exit code 0.

- [ ] **Step 2: Write the failing test in `backend/tests/database.test.js`**

```js
import test from 'node:test';
import assert from 'node:assert/strict';
import { getDbConfig } from '../src/config/db.js';
import { validateDbName, CREATE_USERS_TABLE_SQL } from '../src/database/init.js';
import { SEED_USERS, seedUsers } from '../src/database/seed.js';

test('getDbConfig returns defaults and parses DB_PORT as number', () => {
  const cfg = getDbConfig({});
  assert.deepEqual(cfg, {
    host: 'localhost',
    port: 3306,
    user: 'root',
    password: '',
    database: 'demo_auth',
  });
  const custom = getDbConfig({ DB_HOST: '127.0.0.1', DB_PORT: '3307', DB_USER: 'dev', DB_PASSWORD: 'secret', DB_NAME: 'auth_db' });
  assert.equal(custom.port, 3307);
  assert.equal(custom.database, 'auth_db');
});

test('validateDbName accepts safe identifiers and rejects injection attempts', () => {
  assert.equal(validateDbName('demo_auth_1'), 'demo_auth_1');
  assert.throws(() => validateDbName('demo; DROP TABLE users;'), /Invalid DB_NAME/);
  assert.throws(() => validateDbName(''), /Invalid DB_NAME/);
});

test('CREATE_USERS_TABLE_SQL defines required users columns', () => {
  for (const col of ['id', 'name', 'email', 'password', 'role', 'created_at', 'updated_at']) {
    assert.match(CREATE_USERS_TABLE_SQL, new RegExp(`\\b${col}\\b`));
  }
  assert.match(CREATE_USERS_TABLE_SQL, /ENUM\('admin',\s*'user'\)/i);
  assert.match(CREATE_USERS_TABLE_SQL, /UNIQUE/i);
});

test('SEED_USERS has 5 users (1 admin, 4 user) and seedUsers uses INSERT IGNORE', async () => {
  assert.equal(SEED_USERS.length, 5);
  assert.equal(SEED_USERS.filter((u) => u.role === 'admin').length, 1);
  assert.equal(SEED_USERS.filter((u) => u.role === 'user').length, 4);

  const calls = [];
  const fakePool = {
    async query(sql, params) {
      calls.push({ sql, params });
      return [{ affectedRows: 5 }];
    },
  };
  const inserted = await seedUsers(fakePool);
  assert.equal(inserted, 5);
  assert.equal(calls.length, 1);
  assert.match(calls[0].sql, /INSERT IGNORE INTO users/i);
  assert.equal(calls[0].params[0].length, 5);
});
```

- [ ] **Step 3: Run test to verify it fails**

Run: `cd /Users/cuongtran/Desktop/demo-auth/backend && node --test tests/database.test.js`
Expected: FAIL with module-not-found error for `../src/config/db.js`.

- [ ] **Step 4: Implement `backend/src/config/db.js`, `backend/src/database/init.js`, and `backend/src/database/seed.js`**

- `backend/src/config/db.js`: Implement `getDbConfig(env = process.env)` and create `pool` via `mysql.createPool({ ...getDbConfig(), waitForConnections: true, connectionLimit: 10, queueLimit: 0 })`. Do not call `dotenv/config` inside `getDbConfig` so pure tests stay deterministic (load `import 'dotenv/config'` at top of `db.js`, `init.js`, `seed.js`, `server.js`).
- `backend/src/database/init.js`: Implement `validateDbName(dbName)`, `CREATE_USERS_TABLE_SQL` matching spec Section 2.5, and `initDatabase(config = getDbConfig())` using `mysql.createConnection` (without `database`), `CREATE DATABASE IF NOT EXISTS`, `USE`, and `CREATE_USERS_TABLE_SQL` with `try/finally { await connection.end(); }`. Guard CLI execution with `if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1]))` so importing in tests does not trigger a DB connection.
- `backend/src/database/seed.js`: Define `SEED_USERS` (5 sample users with plain-text password `'123456'`: 1 `admin` and 4 `user`) and `seedUsers(dbPool = pool)` executing `INSERT IGNORE INTO users (name, email, password, role) VALUES ?`. Guard CLI execution the same way and call `pool.end()` in `finally` when run as CLI.

- [ ] **Step 5: Run test to verify it passes**

Run: `cd /Users/cuongtran/Desktop/demo-auth/backend && node --test tests/database.test.js`
Expected: All 4 tests PASS.

- [ ] **Step 6: Commit**

```bash
git add backend/package.json backend/package-lock.json backend/.env.example backend/.gitignore backend/src/config/db.js backend/src/database/init.js backend/src/database/seed.js backend/tests/database.test.js
git commit -m "feat(backend): scaffold express project, mysql2 pool, and db init/seed scripts"
```

---

### Task 2: Backend MVC User CRUD API (`Model`, `Controller`, `Routes`, `Middlewares`, `App`, `Server`)

**Files:**
- Create: `backend/src/models/user.model.js`
- Create: `backend/src/controllers/user.controller.js`
- Create: `backend/src/routes/user.routes.js`
- Create: `backend/src/middlewares/errorHandler.js`
- Create: `backend/src/app.js`
- Create: `backend/src/server.js`
- Test: `backend/tests/user.model.test.js`
- Test: `backend/tests/user.api.test.js`

**Interfaces:**
- Consumes: `pool` from `backend/src/config/db.js`.
- Produces:
  - `backend/src/models/user.model.js`:
    - `export function createUserModel(dbPool = pool)` → `{ findAll(), findById(id), create({ name, email, password, role }), update(id, { name, email, password, role }), remove(id) }`
    - `export const UserModel = createUserModel(pool)`
  - `backend/src/controllers/user.controller.js`:
    - `export function createUserController(userModel = UserModel)` → `{ getAllUsers, getUserById, createUser, updateUser, deleteUser }`
  - `backend/src/routes/user.routes.js`:
    - `export function createUserRouter(userModel = UserModel)` → Express `Router`
  - `backend/src/middlewares/errorHandler.js`:
    - `export function notFoundHandler(req, res)`
    - `export function errorHandler(err, req, res, next)`
  - `backend/src/app.js`:
    - `export function createApp({ userModel = UserModel } = {})` → Express app

- [ ] **Step 1: Write failing tests in `backend/tests/user.model.test.js` and `backend/tests/user.api.test.js`**

`backend/tests/user.model.test.js` assertions:
- `findAll()` queries `SELECT id, name, email, role, created_at, updated_at FROM users ORDER BY id DESC` (SQL does NOT contain `password`).
- `findById(id)` queries with `[id]`, returns row or `null`, SQL does NOT contain `password`.
- `create({ name, email, password, role })` inserts with default role `'user'` and returns `findById(insertId)`.
- `update(id, { name, email })` omits `password` column from `SET` clause when `password` is undefined/empty; `update(id, { name, email, password: 'new', role: 'admin' })` includes `password` and `role`; returns `null` when `affectedRows === 0`.
- `remove(id)` returns `true` when `affectedRows > 0`, `false` when `0`.

`backend/tests/user.api.test.js` assertions (spinning up ephemeral server from `createApp({ userModel: mockModel })` on port `0` with `fetch`):
- `GET /api/health` → `200`, `{ success: true, message: 'OK' }`.
- `GET /api/users` → `200`, `{ success: true, data: [...] }` and no item has `password` key.
- `GET /api/users/1` → `200`, `{ success: true, data: { id: 1, ... } }`.
- `GET /api/users/999` → `404`, `{ success: false, message: 'User not found' }`.
- `GET /api/users/1abc`, `/api/users/0`, `/api/users/-3`, `/api/users/1.5` → `400`, `{ success: false, message: 'Invalid user id' }`.
- `POST /api/users` valid payload → `201`, `{ success: true, data: ... }` (without `password`).
- `POST /api/users` missing/whitespace-only `name`, `email`, or `password`, invalid email (no `@`), or invalid `role: 'superadmin'` → `400`, `{ success: false, message: ... }`.
- `POST /api/users` when `userModel.create` rejects with `{ code: 'ER_DUP_ENTRY' }` → `409`, `{ success: false, message: 'Email already exists' }`.
- `POST /api/users` with malformed JSON body (`'{bad'`) and `Content-Type: application/json` → `400`, `{ success: false, message: 'Invalid JSON payload' }`.
- `PUT /api/users/1` valid payload → `200`, `{ success: true, data: ... }`.
- `PUT /api/users/999` → `404`, `{ success: false, message: 'User not found' }`.
- `PUT /api/users/1` missing `name`/`email` or invalid `role` → `400`.
- `PUT /api/users/1` duplicate email (`ER_DUP_ENTRY`) → `409`.
- `DELETE /api/users/1` → `200`, `{ success: true, message: 'User deleted successfully' }`.
- `DELETE /api/users/999` → `404`, `{ success: false, message: 'User not found' }`.
- `GET /api/non-existent` → `404`, `{ success: false, message: 'Route not found' }`.

- [ ] **Step 2: Run tests to verify they fail**

Run: `cd /Users/cuongtran/Desktop/demo-auth/backend && node --test tests/user.model.test.js tests/user.api.test.js`
Expected: FAIL with module-not-found errors.

- [ ] **Step 3: Implement `user.model.js`, `user.controller.js`, `user.routes.js`, `errorHandler.js`, `app.js`, `server.js`**

- `backend/src/models/user.model.js`: Constant `PUBLIC_COLUMNS = 'id, name, email, role, created_at, updated_at'`. Implement `createUserModel(dbPool = pool)` using parameterized queries (`?`).
- `backend/src/controllers/user.controller.js`: Strict positive-integer parser `/^[1-9]\d*$/` for `:id`; trim & validate `name`, `email` (must contain `@` and non-empty), `password` (required on create, optional non-empty on update), `role` (`'admin'` or `'user'`); forward unexpected errors via `next(err)`.
- `backend/src/routes/user.routes.js`: Bind `GET /`, `GET /:id`, `POST /`, `PUT /:id`, `DELETE /:id` to controller methods.
- `backend/src/middlewares/errorHandler.js`: Handle `notFoundHandler` (`404`), `err.type === 'entity.parse.failed'` or `SyntaxError` with `err.status === 400` (`400` `"Invalid JSON payload"`), `err.code === 'ER_DUP_ENTRY'` (`409` `"Email already exists"`), and fallback `500` `"Internal server error"`.
- `backend/src/app.js`: `createApp({ userModel = UserModel } = {})` registers `cors()`, `express.json()`, `GET /api/health`, `app.use('/api/users', createUserRouter(userModel))`, `notFoundHandler`, `errorHandler`.
- `backend/src/server.js`: Loads `dotenv/config`, creates app via `createApp()`, listens on `Number(process.env.PORT) || 5000`.

- [ ] **Step 4: Run full backend test suite**

Run: `cd /Users/cuongtran/Desktop/demo-auth/backend && npm test`
Expected: All tests in `database.test.js`, `user.model.test.js`, and `user.api.test.js` PASS.

- [ ] **Step 5: Commit**

```bash
git add backend/src/models backend/src/controllers backend/src/routes backend/src/middlewares backend/src/app.js backend/src/server.js backend/tests/user.model.test.js backend/tests/user.api.test.js
git commit -m "feat(backend): implement express MVC user CRUD API with error handling and tests"
```

---

### Task 3: Frontend Scaffold, Common UI & Layout Components

**Files:**
- Create: `frontend/package.json`
- Create: `frontend/.gitignore`
- Create: `frontend/index.html`
- Create: `frontend/vite.config.js`
- Create: `frontend/src/index.css`
- Create: `frontend/src/components/common/FormInput.jsx`
- Create: `frontend/src/components/common/Button.jsx`
- Create: `frontend/src/components/layout/Navbar.jsx`
- Create: `frontend/src/components/layout/MainLayout.jsx`
- Create: `frontend/src/components/layout/AuthLayout.jsx`

**Interfaces:**
- Produces:
  - `FormInput({ id, label, type = 'text', name, placeholder = '', defaultValue })` (default export)
  - `Button({ variant = 'primary', type = 'button', className = '', children })` (default export; supports `'primary' | 'secondary' | 'danger'`)
  - `Navbar()` (default export; `<NavLink>` to `/users`, `/login`, `/register`)
  - `MainLayout({ children })` (default export; wraps `Navbar` + centered `<main>`)
  - `AuthLayout({ title, subtitle, children })` (default export; wraps `Navbar` + centered card)

- [ ] **Step 1: Scaffold Vite + React + Tailwind v4 project files in `frontend/` and install dependencies**

Create:
- `frontend/package.json` with `"type": "module"`, scripts (`dev`: `vite`, `build`: `vite build`, `preview`: `vite preview`), dependencies (`react`, `react-dom`, `react-router-dom`), devDependencies (`vite`, `@vitejs/plugin-react`, `tailwindcss`, `@tailwindcss/vite`).
- `frontend/.gitignore` ignoring `node_modules/`, `dist/`, `.env`.
- `frontend/index.html` with `<div id="root"></div>` and `<script type="module" src="/src/main.jsx"></script>`, Vietnamese title `"Demo Auth"`.
- `frontend/vite.config.js` configuring `react()` and `tailwindcss()`.
- `frontend/src/index.css` with `@import "tailwindcss";`.

Run: `cd /Users/cuongtran/Desktop/demo-auth/frontend && npm install`
Expected: Dependencies install cleanly with exit code 0.

- [ ] **Step 2: Create common UI components (`FormInput.jsx`, `Button.jsx`)**

Create `frontend/src/components/common/FormInput.jsx` and `frontend/src/components/common/Button.jsx` with clean Tailwind styling, strictly stateless UI props (no API calls or business logic).

- [ ] **Step 3: Create layout components (`Navbar.jsx`, `MainLayout.jsx`, `AuthLayout.jsx`)**

- `Navbar.jsx`: Renders brand title `"Demo Auth"` and `<NavLink>` items pointing to `/users` ("Quản lý người dùng"), `/login` ("Đăng nhập"), and `/register` ("Đăng ký") with distinct active styling.
- `MainLayout.jsx`: Renders `<Navbar />` and `<main className="mx-auto max-w-6xl px-4 py-8">{children}</main>`.
- `AuthLayout.jsx`: Renders `<Navbar />` and a centered card (`max-w-md`) displaying `title`, optional `subtitle`, and `{children}`.

- [ ] **Step 4: Commit**

```bash
git add frontend/package.json frontend/package-lock.json frontend/.gitignore frontend/index.html frontend/vite.config.js frontend/src/index.css frontend/src/components/common frontend/src/components/layout
git commit -m "feat(frontend): scaffold vite react tailwind app with common and layout components"
```

---

### Task 4: Frontend Auth & Users UI Components, Pages & Routing

**Files:**
- Create: `frontend/src/components/auth/LoginForm.jsx`
- Create: `frontend/src/components/auth/RegisterForm.jsx`
- Create: `frontend/src/components/users/UserToolbar.jsx`
- Create: `frontend/src/components/users/UserFormCard.jsx`
- Create: `frontend/src/components/users/UserTable.jsx`
- Create: `frontend/src/pages/LoginPage.jsx`
- Create: `frontend/src/pages/RegisterPage.jsx`
- Create: `frontend/src/pages/UsersPage.jsx`
- Create: `frontend/src/App.jsx`
- Create: `frontend/src/main.jsx`

**Interfaces:**
- Consumes: `FormInput`, `Button`, `MainLayout`, `AuthLayout` from Task 3.
- Produces:
  - Routes in `App.jsx`: `/` → `<Navigate to="/login" replace />`, `/login` → `<LoginPage />`, `/register` → `<RegisterPage />`, `/users` → `<UsersPage />`, `*` → `<Navigate to="/login" replace />`.

- [ ] **Step 1: Create auth UI components (`LoginForm.jsx`, `RegisterForm.jsx`)**

- `LoginForm.jsx`: Static `<form>` using `FormInput` (Email, Mật khẩu), `Button` ("Đăng nhập", `type="button"` or non-submitting static UI), and `<Link to="/register">` ("Chưa có tài khoản? Đăng ký ngay").
- `RegisterForm.jsx`: Static `<form>` using `FormInput` (Họ tên, Email, Mật khẩu, Xác nhận mật khẩu), `Button` ("Đăng ký"), and `<Link to="/login">` ("Đã có tài khoản? Đăng nhập").

- [ ] **Step 2: Create user management UI components (`UserToolbar.jsx`, `UserFormCard.jsx`, `UserTable.jsx`)**

- `UserToolbar.jsx`: Header ("Quản lý người dùng"), static search input, and static `Button` ("+ Thêm người dùng").
- `UserFormCard.jsx`: Static card ("Thông tin người dùng") with `FormInput` fields (Họ tên, Email, Mật khẩu), `<select>` for Vai trò (`user`, `admin`), and static `Button`s ("Lưu" `primary`, "Hủy" `secondary`).
- `UserTable.jsx`: Static responsive table with hardcoded sample rows (`SAMPLE_USERS`) showing columns `ID`, `Họ tên`, `Email`, `Vai trò` (role badge), `Ngày tạo`, and `Thao tác` (static "Sửa" and "Xóa" buttons).

- [ ] **Step 3: Create thin pages (`LoginPage.jsx`, `RegisterPage.jsx`, `UsersPage.jsx`), `App.jsx`, and `main.jsx`**

- `LoginPage.jsx` composes `AuthLayout` + `LoginForm`.
- `RegisterPage.jsx` composes `AuthLayout` + `RegisterForm`.
- `UsersPage.jsx` composes `MainLayout` + `UserToolbar` + `UserFormCard` + `UserTable`.
- `App.jsx` defines `<Routes>` for `/`, `/login`, `/register`, `/users`, `*`.
- `main.jsx` mounts `<StrictMode><BrowserRouter><App /></BrowserRouter></StrictMode>` and imports `./index.css`.

- [ ] **Step 4: Verify production build and UI-only / routing constraints**

Run:
```bash
cd /Users/cuongtran/Desktop/demo-auth/frontend && npm run build
```
Expected: Vite production build succeeds (`dist/` generated) with zero errors.

Also run static check confirming no `fetch(` or `axios` exists in `frontend/src/`, and all required routes (`/login`, `/register`, `/users`) and fallback redirects exist in `frontend/src/App.jsx`.

- [ ] **Step 5: Commit**

```bash
git add frontend/src/components/auth frontend/src/components/users frontend/src/pages frontend/src/App.jsx frontend/src/main.jsx
git commit -m "feat(frontend): add static auth and user CRUD UI components, pages, and routes"
```

---

### Task 5: Root README & End-to-End Verification

**Files:**
- Create: `README.md`

**Interfaces:**
- Documents both `backend/` and `frontend/` setup, environment variables, `npm run db:setup`, CRUD endpoints, and frontend routes.

- [ ] **Step 1: Create root `README.md`**

Document concise Vietnamese/English setup steps:
- Project layout (`backend/`, `frontend/`)
- Backend setup (`cp .env.example .env`, `npm install`, `npm run db:setup`, `npm run dev`, `npm test`) and CRUD endpoint table
- Frontend setup (`npm install`, `npm run dev`) and route table (`/login`, `/register`, `/users`)

- [ ] **Step 2: Run full verification across both workspaces**

Run:
```bash
cd /Users/cuongtran/Desktop/demo-auth/backend && npm test && cd /Users/cuongtran/Desktop/demo-auth/frontend && npm run build
```
Expected: All backend tests PASS and frontend production build succeeds cleanly.

- [ ] **Step 3: Commit**

```bash
git add README.md
git commit -m "docs: add root README with backend and frontend setup instructions"
```
