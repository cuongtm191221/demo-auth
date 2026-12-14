# Demo Auth Starter

Bộ khung khởi đầu (starter) gồm:
- `backend/`: Express.js theo mô hình MVC, kết nối MySQL qua `mysql2`, script khởi tạo bảng `users` + seed dữ liệu mẫu, và bộ API CRUD cho `users`.
- `frontend/`: ReactJS (Vite + Tailwind CSS v4 + `react-router-dom`) chỉ chứa giao diện tĩnh được chia vào `src/components/` và tạo sẵn routes `/login`, `/register`, `/users`.

## 1. Backend (`backend/`)

### Cài đặt & Chạy

```bash
cd backend
cp .env.example .env
# Cập nhật DB_HOST, DB_PORT, DB_USER, DB_PASSWORD, DB_NAME trong .env cho khớp MySQL của bạn
npm install
npm run db:setup   # Tạo database (nếu chưa có), tạo bảng users và seed 5 user mẫu
npm run dev        # Chạy server ở http://localhost:5000
```

Các script hỗ trợ:
- `npm run db:init` — chỉ tạo database và bảng `users`
- `npm run db:seed` — chỉ seed 5 user mẫu (idempotent với `INSERT IGNORE`)
- `npm run db:setup` — chạy gộp `db:init` và `db:seed`
- `npm test` — chạy unit & API tests (`node --test`)

### API Endpoints

| Method | Path | Mô tả |
|---|---|---|
| `GET` | `/api/health` | Kiểm tra trạng thái server |
| `GET` | `/api/users` | Lấy danh sách user (không trả về `password`) |
| `GET` | `/api/users/:id` | Lấy chi tiết 1 user theo `id` |
| `POST` | `/api/users` | Tạo user mới (`name`, `email`, `password`, optional `role`: `user` \| `admin`) |
| `PUT` | `/api/users/:id` | Cập nhật user (`name`, `email`, optional `password`, optional `role`) |
| `DELETE` | `/api/users/:id` | Xóa user theo `id` |

## 2. Frontend (`frontend/`)

### Cài đặt & Chạy

```bash
cd frontend
npm install
npm run dev        # Chạy Vite dev server (mặc định http://localhost:5173)
npm run build      # Build production
```

### Routes có sẵn (giao diện tĩnh, chưa gắn tính năng)

| Route | Trang | Mô tả |
|---|---|---|
| `/` | Redirect | Chuyển hướng sang `/login` |
| `/login` | `LoginPage` | Giao diện đăng nhập (`AuthLayout` + `LoginForm`) |
| `/register` | `RegisterPage` | Giao diện đăng ký (`AuthLayout` + `RegisterForm`) |
| `/users` | `UsersPage` | Giao diện quản lý người dùng CRUD (`MainLayout` + `UserToolbar` + `UserFormCard` + `UserTable`) |
| `*` | Redirect | Chuyển hướng về `/login` |
