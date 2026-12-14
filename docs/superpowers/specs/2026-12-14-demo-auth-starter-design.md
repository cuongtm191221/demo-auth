# Demo Auth Starter — Design Specification

**Date:** 2026-12-14
**Status:** Draft for Review

## 1. Overview & Purpose

This specification defines a clean starter codebase for the `demo-auth` project consisting of two top-level directories:

- `backend/`: A basic Express.js REST API structured around the MVC pattern, connected to MySQL using `mysql2/promise`, including database initialization & seed scripts and full CRUD endpoints for the `users` table.
- `frontend/`: A ReactJS (Vite + Tailwind CSS) UI-only starter application with pre-built routes (`/login`, `/register`, `/users`) and static UI components organized under `src/components/`, without any business logic, API integration, or form submission behavior yet.

**Target audience & goal:** Provide a readable, well-structured foundation for learning or demonstrating authentication and user CRUD features later. Keep abstractions minimal (classic MVC without an extra service layer; UI-only React components without state management libraries).

**Module format & language:** Plain JavaScript using ES Modules (`"type": "module"`) in both `backend/` and `frontend/`.

---

## 2. Backend Design (`backend/`)

### 2.1 Directory Structure

```text
backend/
├── .env.example
├── .gitignore
├── package.json
├── src/
│   ├── server.js
│   ├── app.js
│   ├── config/
│   │   └── db.js
│   ├── database/
│   │   ├── init.js
│   │   └── seed.js
│   ├── models/
│   │   └── user.model.js
│   ├── controllers/
│   │   └── user.controller.js
│   ├── routes/
│   │   └── user.routes.js
│   └── middlewares/
│       └── errorHandler.js
└── tests/
    └── user.api.test.js
```

### 2.2 Dependencies & NPM Scripts

- **Runtime dependencies:** `express`, `mysql2`, `dotenv`, `cors`
- **Scripts:**
  - `dev`: `node --watch src/server.js`
  - `start`: `node src/server.js`
  - `db:init`: `node src/database/init.js`
  - `db:seed`: `node src/database/seed.js`
  - `db:setup`: `node src/database/init.js && node src/database/seed.js`
  - `test`: `node --test`

### 2.3 Environment Configuration (`.env.example`)

```env
PORT=5000
DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=
DB_NAME=demo_auth
```

### 2.4 Database Connection (`src/config/db.js`)

- Exports a `mysql2/promise` connection pool (`createPool`) configured from environment variables (`DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME`) with `waitForConnections: true`, `connectionLimit: 10`, and `queueLimit: 0`.
- Also exports a small helper function `getDbConfig()` so `src/database/init.js` can read the exact same defaults when connecting without a selected database.

### 2.5 Database Schema & Setup Scripts

#### Table: `users`

| Column | Type | Constraints |
|---|---|---|
| `id` | `INT` | `AUTO_INCREMENT PRIMARY KEY` |
| `name` | `VARCHAR(100)` | `NOT NULL` |
| `email` | `VARCHAR(150)` | `NOT NULL UNIQUE` |
| `password` | `VARCHAR(255)` | `NOT NULL` |
| `role` | `ENUM('admin', 'user')` | `NOT NULL DEFAULT 'user'` |
| `created_at` | `TIMESTAMP` | `DEFAULT CURRENT_TIMESTAMP` |
| `updated_at` | `TIMESTAMP` | `DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP` |

#### `src/database/init.js`
- Loads `.env` via `dotenv/config`.
- Opens a `mysql2/promise` connection to the MySQL server without specifying `database`.
- Validates `DB_NAME` matches `/^[a-zA-Z0-9_]+$/` before interpolating it into identifier SQL.
- Executes `CREATE DATABASE IF NOT EXISTS \`<DB_NAME>\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`.
- Switches to `<DB_NAME>` (`CHANGE USER` / `query("USE ...")`) and executes `CREATE TABLE IF NOT EXISTS users (...)`.
- Logs progress and cleanly closes the connection in `finally`.

#### `src/database/seed.js`
- Loads `.env` via `dotenv/config` and uses the pool from `src/config/db.js`.
- Inserts 5 sample users (1 `admin` and 4 `user` accounts) with plain-text passwords (e.g. `123456`) because authentication/hashing is intentionally deferred.
- Uses `INSERT IGNORE INTO users (name, email, password, role) VALUES ...` so re-running `npm run db:seed` or `npm run db:setup` is idempotent and never fails on duplicate emails.
- Logs the number of inserted rows and closes the pool cleanly in `finally`.

### 2.6 Model Layer (`src/models/user.model.js`)

All queries use parameterized placeholders (`?`) to prevent SQL injection. Read methods explicitly select `id, name, email, role, created_at, updated_at` and never select `password`.

Exported object `UserModel` with methods:
- `findAll()` → returns array of all users ordered by `id DESC` (without `password`).
- `findById(id)` → returns single user object or `null` (without `password`).
- `create({ name, email, password, role = 'user' })` → inserts row and returns the newly created user via `findById(result.insertId)`.
- `update(id, { name, email, password, role })` → updates provided fields (`password` updated only when supplied and non-empty; `role` updated when supplied) and returns updated user via `findById(id)`, or `null` if no row matched.
- `remove(id)` → deletes row by `id` and returns `boolean` (`result.affectedRows > 0`).

### 2.7 Controller & Routes (`src/controllers/user.controller.js`, `src/routes/user.routes.js`)

Factory or direct controller functions that accept `UserModel` (allowing clean dependency injection in tests while defaulting to the real `UserModel`).

#### Endpoints

| Method | Path | Success Status | Behavior |
|---|---|---|---|
| `GET` | `/api/health` | `200` | Returns `{ success: true, message: "OK" }` |
| `GET` | `/api/users` | `200` | Returns `{ success: true, data: [...] }` |
| `GET` | `/api/users/:id` | `200` | Validates positive integer `id` (`400`), returns user or `404` |
| `POST` | `/api/users` | `201` | Validates required `name`, `email`, `password` and optional `role` in `['admin', 'user']` (`400`); creates user; returns `{ success: true, data: user }` |
| `PUT` | `/api/users/:id` | `200` | Validates positive integer `id`, required `name`, `email`, optional non-empty `password`, optional `role` in `['admin', 'user']` (`400`); updates user or returns `404` |
| `DELETE` | `/api/users/:id` | `200` | Validates positive integer `id` (`400`); deletes user or returns `404`; returns `{ success: true, message: "User deleted successfully" }` |

#### Validation & Error Handling (`src/middlewares/errorHandler.js`)
- Response format is consistent across all endpoints:
  - Success: `{ success: true, data: ... }` (or `{ success: true, message: ... }`)
  - Error: `{ success: false, message: "..." }`
- Invalid `:id` (non-positive integer) → `400 Bad Request`.
- Missing/invalid required fields or invalid `role` → `400 Bad Request`.
- User not found → `404 Not Found`.
- Unknown route → `404 Not Found` via a dedicated `notFoundHandler` middleware in `app.js`.
- MySQL duplicate entry (`err.code === 'ER_DUP_ENTRY'`) → `409 Conflict` with message `"Email already exists"`.
- Invalid JSON body (`SyntaxError` with `err.status === 400`) → `400 Bad Request`.
- Unhandled errors → `500 Internal Server Error` with a safe error message (logging stack to stderr in non-test environments).

### 2.8 Express App & Server Split (`src/app.js`, `src/server.js`)
- `createApp({ userModel } = {})` in `src/app.js` wires `cors()`, `express.json()`, `/api/health`, `/api/users`, `notFoundHandler`, and `errorHandler`, and returns the Express instance.
- `src/server.js` loads `dotenv/config`, creates the app with default `UserModel`, and calls `app.listen(PORT)`.

### 2.9 Backend Testing (`backend/tests/user.api.test.js`)
- Uses Node's built-in `node:test` and `node:assert/strict` with an ephemeral HTTP server started from `createApp({ userModel: mockModel })` on port `0` and native `fetch`.
- Verifies:
  - `GET /api/health` returns `200`.
  - `GET /api/users` returns user list without `password`.
  - `GET /api/users/:id` returns `200` for valid ID, `400` for non-numeric ID, `404` for missing user.
  - `POST /api/users` returns `201` on valid payload, `400` when required fields are missing or `role` is invalid, `409` on duplicate email (`ER_DUP_ENTRY`).
  - `PUT /api/users/:id` returns `200` on valid update, `400` on invalid input, `404` when missing, `409` on duplicate email.
  - `DELETE /api/users/:id` returns `200` on existing user, `404` when missing.
  - Unknown route returns `404` JSON.

---

## 3. Frontend Design (`frontend/`)

### 3.1 Strict UI-Only Scope
- No API calls (`fetch` / `axios`), no authentication logic, no CRUD state mutations, no form submission handlers that perform business actions.
- Static sample rows are hardcoded inside `UserTable.jsx` solely to render the visual structure of the user management table.
- Navigation between `/login`, `/register`, and `/users` works via `react-router-dom` `<Link>` / `<NavLink>` components.

### 3.2 Directory Structure

```text
frontend/
├── .gitignore
├── index.html
├── package.json
├── vite.config.js
└── src/
    ├── main.jsx
    ├── App.jsx
    ├── index.css
    ├── pages/
    │   ├── LoginPage.jsx
    │   ├── RegisterPage.jsx
    │   └── UsersPage.jsx
    └── components/
        ├── layout/
        │   ├── Navbar.jsx
        │   ├── MainLayout.jsx
        │   └── AuthLayout.jsx
        ├── common/
        │   ├── FormInput.jsx
        │   └── Button.jsx
        ├── auth/
        │   ├── LoginForm.jsx
        │   └── RegisterForm.jsx
        └── users/
            ├── UserToolbar.jsx
            ├── UserFormCard.jsx
            └── UserTable.jsx
```

### 3.3 Dependencies & Build Tooling
- **Runtime:** `react`, `react-dom`, `react-router-dom`
- **Dev:** `vite`, `@vitejs/plugin-react`, `tailwindcss`, `@tailwindcss/vite`
- **Tailwind CSS v4** configured via `@tailwindcss/vite` plugin in `vite.config.js` and `@import "tailwindcss";` in `src/index.css`.

### 3.4 Routing (`src/App.jsx`)
- `/` → `<Navigate to="/login" replace />`
- `/login` → `<LoginPage />`
- `/register` → `<RegisterPage />`
- `/users` → `<UsersPage />`
- `*` → `<Navigate to="/login" replace />`

### 3.5 Component Responsibilities

#### `components/common/`
- **`FormInput.jsx`**: Reusable labeled input (`id`, `label`, `type`, `name`, `placeholder`, `defaultValue`) with consistent Tailwind styling.
- **`Button.jsx`**: Reusable button supporting `variant` (`primary`, `secondary`, `danger`), `type`, `className`, and `children`.

#### `components/layout/`
- **`Navbar.jsx`**: Top navigation bar displaying the app title (`Demo Auth`) and `<NavLink>` items for `/users` (Quản lý người dùng), `/login` (Đăng nhập), and `/register` (Đăng ký) with active link highlight.
- **`MainLayout.jsx`**: Wraps `Navbar` and a centered max-width `<main>` container for application pages (`UsersPage`).
- **`AuthLayout.jsx`**: Renders `Navbar` at the top plus a centered white card (`title`, `subtitle`, `children`) on a subtle gray background for auth pages (`LoginPage`, `RegisterPage`).

#### `components/auth/`
- **`LoginForm.jsx`**: Static form containing Email input, Password input, submit `Button` ("Đăng nhập"), and `<Link to="/register">` ("Chưa có tài khoản? Đăng ký ngay").
- **`RegisterForm.jsx`**: Static form containing Họ tên (Name) input, Email input, Mật khẩu (Password) input, Xác nhận mật khẩu (Confirm Password) input, submit `Button` ("Đăng ký"), and `<Link to="/login">` ("Đã có tài khoản? Đăng nhập").

#### `components/users/`
- **`UserToolbar.jsx`**: Section header ("Quản lý người dùng") with a static search input and a static "+ Thêm người dùng" button.
- **`UserFormCard.jsx`**: Static form card ("Thông tin người dùng") showing fields for Tên, Email, Mật khẩu, Vai trò (`user` / `admin` select), and action buttons ("Lưu", "Hủy") — providing the static UI scaffold for Create/Update user.
- **`UserTable.jsx`**: Responsive static table displaying sample users with columns: `ID`, `Họ tên`, `Email`, `Vai trò` (badge), `Ngày tạo`, and `Thao tác` (static "Sửa" and "Xóa" buttons).

#### `pages/`
- **`LoginPage.jsx`**: Composes `AuthLayout` + `LoginForm`.
- **`RegisterPage.jsx`**: Composes `AuthLayout` + `RegisterForm`.
- **`UsersPage.jsx`**: Composes `MainLayout` + `UserToolbar` + `UserFormCard` + `UserTable`.

### 3.6 Frontend Verification
- `npm run build` succeeds with zero errors/warnings.
- Verify route rendering and navigation links cleanly in build/smoke tests or dev preview.

---

## 4. Out of Scope (Explicitly Deferred)

- Password hashing (`bcrypt`) and JWT / session authentication endpoints (`/api/auth/login`, `/api/auth/register`).
- Auth middleware / route guards on backend or frontend.
- Connecting frontend forms or tables to backend REST endpoints.
- Pagination, sorting, or search filtering on `/api/users`.
