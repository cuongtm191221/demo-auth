import AuthLayout from '../components/layout/AuthLayout.jsx';
import RegisterForm from '../components/auth/RegisterForm.jsx';

export default function RegisterPage() {
  return (
    <AuthLayout
      title="Đăng ký tài khoản"
      subtitle="Tạo tài khoản mới để bắt đầu sử dụng hệ thống"
    >
      <RegisterForm />
    </AuthLayout>
  );
}
