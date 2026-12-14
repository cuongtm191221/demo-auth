import { Link } from 'react-router-dom';
import FormInput from '../common/FormInput.jsx';
import Button from '../common/Button.jsx';

export default function LoginForm() {
  return (
    <form className="space-y-4">
      <FormInput
        id="login-email"
        name="email"
        type="email"
        label="Email"
        placeholder="name@example.com"
      />
      <FormInput
        id="login-password"
        name="password"
        type="password"
        label="Mật khẩu"
        placeholder="Nhập mật khẩu"
      />

      <Button variant="primary" className="w-full py-2.5">
        Đăng nhập
      </Button>

      <p className="text-center text-sm text-slate-600">
        Chưa có tài khoản?{' '}
        <Link to="/register" className="font-medium text-indigo-600 hover:text-indigo-500">
          Đăng ký ngay
        </Link>
      </p>
    </form>
  );
}
