import { Link } from 'react-router-dom';
import FormInput from '../common/FormInput.jsx';
import Button from '../common/Button.jsx';

export default function RegisterForm() {
  return (
    <form className="space-y-4">
      <FormInput
        id="register-name"
        name="name"
        type="text"
        label="Họ tên"
        placeholder="Nguyễn Văn A"
      />
      <FormInput
        id="register-email"
        name="email"
        type="email"
        label="Email"
        placeholder="name@example.com"
      />
      <FormInput
        id="register-password"
        name="password"
        type="password"
        label="Mật khẩu"
        placeholder="Nhập mật khẩu"
      />
      <FormInput
        id="register-confirm-password"
        name="confirmPassword"
        type="password"
        label="Xác nhận mật khẩu"
        placeholder="Nhập lại mật khẩu"
      />

      <Button variant="primary" className="w-full py-2.5">
        Đăng ký
      </Button>

      <p className="text-center text-sm text-slate-600">
        Đã có tài khoản?{' '}
        <Link to="/login" className="font-medium text-indigo-600 hover:text-indigo-500">
          Đăng nhập
        </Link>
      </p>
    </form>
  );
}
