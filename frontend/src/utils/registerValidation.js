const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const REGISTER_FIELDS = ['name', 'email', 'password', 'confirmPassword'];

const LIMITS = {
  nameMin: 2,
  nameMax: 100,
  emailMax: 150,
  passwordMin: 8,
  passwordMax: 255,
};

export function validateRegisterField(field, values = {}) {
  switch (field) {
    case 'name': {
      const name = String(values.name ?? '').trim();
      if (!name) {
        return 'Vui lòng nhập họ tên';
      }
      if (name.length < LIMITS.nameMin) {
        return `Họ tên phải có ít nhất ${LIMITS.nameMin} ký tự`;
      }
      if (name.length > LIMITS.nameMax) {
        return `Họ tên không được vượt quá ${LIMITS.nameMax} ký tự`;
      }
      return '';
    }

    case 'email': {
      const email = String(values.email ?? '').trim();
      if (!email) {
        return 'Vui lòng nhập email';
      }
      if (email.length > LIMITS.emailMax) {
        return `Email không được vượt quá ${LIMITS.emailMax} ký tự`;
      }
      if (!EMAIL_REGEX.test(email)) {
        return 'Email không đúng định dạng';
      }
      return '';
    }

    case 'password': {
      const password = String(values.password ?? '');
      if (!password.trim()) {
        return 'Vui lòng nhập mật khẩu';
      }
      if (password.length < LIMITS.passwordMin) {
        return `Mật khẩu phải có ít nhất ${LIMITS.passwordMin} ký tự`;
      }
      if (password.length > LIMITS.passwordMax) {
        return `Mật khẩu không được vượt quá ${LIMITS.passwordMax} ký tự`;
      }
      if (!/[A-Z]/.test(password) || !/[a-z]/.test(password) || !/\d/.test(password)) {
        return 'Mật khẩu phải gồm ít nhất 1 chữ hoa, 1 chữ thường và 1 chữ số';
      }
      return '';
    }

    case 'confirmPassword': {
      const confirmPassword = String(values.confirmPassword ?? '');
      const password = String(values.password ?? '');
      if (!confirmPassword) {
        return 'Vui lòng xác nhận mật khẩu';
      }
      if (confirmPassword !== password) {
        return 'Mật khẩu xác nhận không khớp';
      }
      return '';
    }

    default:
      return '';
  }
}

export function validateRegisterForm(values = {}) {
  const errors = {};

  for (const field of REGISTER_FIELDS) {
    const error = validateRegisterField(field, values);
    if (error) {
      errors[field] = error;
    }
  }

  return {
    errors,
    isValid: Object.keys(errors).length === 0,
  };
}
