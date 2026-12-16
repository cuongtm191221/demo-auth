import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import FormInput from '../common/FormInput.jsx';
import Button from '../common/Button.jsx';
import Modal from '../common/Modal.jsx';
import {
  validateRegisterField,
  validateRegisterForm,
} from '../../utils/registerValidation.js';
import { registerUser } from '../../services/authApi.js';

const INITIAL_VALUES = {
  name: '',
  email: '',
  password: '',
  confirmPassword: '',
};

const CLOSED_MODAL = {
  isOpen: false,
  variant: 'success',
  title: '',
  description: '',
  confirmText: 'Đóng',
};

export default function RegisterForm() {
  const navigate = useNavigate();
  const [values, setValues] = useState(INITIAL_VALUES);
  const [errors, setErrors] = useState({});
  const [touched, setTouched] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [modalState, setModalState] = useState(CLOSED_MODAL);

  const handleChange = (event) => {
    const { name, value } = event.target;
    const nextValues = { ...values, [name]: value };
    setValues(nextValues);

    setErrors((prev) => {
      const nextErrors = { ...prev };

      if (touched[name] || prev[name]) {
        const fieldError = validateRegisterField(name, nextValues);
        if (fieldError) {
          nextErrors[name] = fieldError;
        } else {
          delete nextErrors[name];
        }
      }

      if (name === 'password' && (touched.confirmPassword || prev.confirmPassword)) {
        const confirmError = validateRegisterField('confirmPassword', nextValues);
        if (confirmError) {
          nextErrors.confirmPassword = confirmError;
        } else {
          delete nextErrors.confirmPassword;
        }
      }

      return nextErrors;
    });
  };

  const handleBlur = (event) => {
    const { name } = event.target;
    setTouched((prev) => ({ ...prev, [name]: true }));

    const fieldError = validateRegisterField(name, values);
    setErrors((prev) => {
      const nextErrors = { ...prev };
      if (fieldError) {
        nextErrors[name] = fieldError;
      } else {
        delete nextErrors[name];
      }
      return nextErrors;
    });
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (isSubmitting) {
      return;
    }

    setTouched({
      name: true,
      email: true,
      password: true,
      confirmPassword: true,
    });

    const { errors: validationErrors, isValid } = validateRegisterForm(values);
    setErrors(validationErrors);

    if (!isValid) {
      return;
    }

    setIsSubmitting(true);
    try {
      const result = await registerUser(values);

      if (result.ok) {
        setModalState({
          isOpen: true,
          variant: 'success',
          title: 'Đăng ký thành công',
          description:
            'Tài khoản của bạn đã được tạo thành công. Vui lòng đăng nhập để tiếp tục sử dụng hệ thống.',
          confirmText: 'Đi tới đăng nhập',
        });
        return;
      }

      if (result.errors && Object.keys(result.errors).length > 0) {
        setErrors((prev) => ({ ...prev, ...result.errors }));
      }

      setModalState({
        isOpen: true,
        variant: 'error',
        title: 'Đăng ký thất bại',
        description: result.message || 'Không thể hoàn tất đăng ký. Vui lòng thử lại.',
        confirmText: 'Đóng',
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleModalConfirm = () => {
    const shouldRedirect = modalState.variant === 'success';
    setModalState(CLOSED_MODAL);

    if (shouldRedirect) {
      navigate('/login');
    }
  };

  return (
    <>
      <form className="space-y-4" onSubmit={handleSubmit} noValidate>
        <FormInput
          id="register-name"
          name="name"
          type="text"
          label="Họ tên"
          placeholder="Nguyễn Văn A"
          value={values.name}
          onChange={handleChange}
          onBlur={handleBlur}
          error={errors.name}
        />
        <FormInput
          id="register-email"
          name="email"
          type="email"
          label="Email"
          placeholder="name@example.com"
          value={values.email}
          onChange={handleChange}
          onBlur={handleBlur}
          error={errors.email}
        />
        <FormInput
          id="register-password"
          name="password"
          type="password"
          label="Mật khẩu"
          placeholder="Nhập mật khẩu"
          value={values.password}
          onChange={handleChange}
          onBlur={handleBlur}
          error={errors.password}
        />
        <FormInput
          id="register-confirm-password"
          name="confirmPassword"
          type="password"
          label="Xác nhận mật khẩu"
          placeholder="Nhập lại mật khẩu"
          value={values.confirmPassword}
          onChange={handleChange}
          onBlur={handleBlur}
          error={errors.confirmPassword}
        />

        <Button
          type="submit"
          variant="primary"
          className="w-full py-2.5"
          disabled={isSubmitting}
        >
          {isSubmitting ? 'Đang đăng ký...' : 'Đăng ký'}
        </Button>

        <p className="text-center text-sm text-slate-600">
          Đã có tài khoản?{' '}
          <Link to="/login" className="font-medium text-indigo-600 hover:text-indigo-500">
            Đăng nhập
          </Link>
        </p>
      </form>

      <Modal
        isOpen={modalState.isOpen}
        variant={modalState.variant}
        title={modalState.title}
        description={modalState.description}
        confirmText={modalState.confirmText}
        onConfirm={handleModalConfirm}
      />
    </>
  );
}
