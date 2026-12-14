import FormInput from '../common/FormInput.jsx';
import Button from '../common/Button.jsx';

export default function UserFormCard() {
  return (
    <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
      <div className="mb-4">
        <h2 className="text-lg font-semibold text-slate-900">Thông tin người dùng</h2>
        <p className="text-sm text-slate-500">
          Điền thông tin để tạo mới hoặc cập nhật tài khoản người dùng.
        </p>
      </div>

      <form className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <FormInput
          id="user-name"
          name="name"
          type="text"
          label="Họ tên"
          placeholder="Nguyễn Văn A"
        />
        <FormInput
          id="user-email"
          name="email"
          type="email"
          label="Email"
          placeholder="user@example.com"
        />
        <FormInput
          id="user-password"
          name="password"
          type="password"
          label="Mật khẩu"
          placeholder="Nhập mật khẩu"
        />

        <div className="space-y-1.5">
          <label htmlFor="user-role" className="block text-sm font-medium text-slate-700">
            Vai trò
          </label>
          <select
            id="user-role"
            name="role"
            defaultValue="user"
            className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none"
          >
            <option value="user">User</option>
            <option value="admin">Admin</option>
          </select>
        </div>

        <div className="flex items-center justify-end gap-2 pt-2 md:col-span-2">
          <Button variant="secondary">Hủy</Button>
          <Button variant="primary">Lưu</Button>
        </div>
      </form>
    </section>
  );
}
