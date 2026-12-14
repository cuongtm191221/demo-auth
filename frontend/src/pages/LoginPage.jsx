import AuthLayout from '../components/layout/AuthLayout.jsx';
import LoginForm from '../components/auth/LoginForm.jsx';

export default function LoginPage() {
  return (
    <AuthLayout
      title="Đăng nhập"
      subtitle="Nhập thông tin tài khoản của bạn để tiếp tục"
    >
      <LoginForm />
    </AuthLayout>
  );
}
