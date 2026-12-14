import Button from '../common/Button.jsx';

export default function UserToolbar() {
  return (
    <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Quản lý người dùng</h1>
        <p className="text-sm text-slate-500">
          Danh sách tài khoản và thao tác thêm, sửa, xóa người dùng.
        </p>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <input
          type="search"
          aria-label="Tìm kiếm người dùng"
          placeholder="Tìm theo tên hoặc email..."
          className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none sm:w-64"
        />
        <Button variant="primary">+ Thêm người dùng</Button>
      </div>
    </div>
  );
}
