const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const LIMITS = {
  nameMin: 2,
  nameMax: 100,
  emailMax: 150,
  passwordMin: 8,
  passwordMax: 255,
};

export function validateRegisterPayload(body) {
  const errors = {};

  const name = typeof body?.name === 'string' ? body.name.trim() : '';
  const rawEmail = typeof body?.email === 'string' ? body.email.trim() : '';
  const email = rawEmail.toLowerCase();
  const password = typeof body?.password === 'string' ? body.password : '';
  const hasConfirmPassword = body?.confirmPassword !== undefined;
  const confirmPassword =
    typeof body?.confirmPassword === 'string' ? body.confirmPassword : '';

  if (!name) {
    errors.name = 'Vui lòng nhập họ tên';
  } else if (name.length < LIMITS.nameMin) {
    errors.name = `Họ tên phải có ít nhất ${LIMITS.nameMin} ký tự`;
  } else if (name.length > LIMITS.nameMax) {
    errors.name = `Họ tên không được vượt quá ${LIMITS.nameMax} ký tự`;
  }

  if (!email) {
    errors.email = 'Vui lòng nhập email';
  } else if (email.length > LIMITS.emailMax) {
    errors.email = `Email không được vượt quá ${LIMITS.emailMax} ký tự`;
  } else if (!EMAIL_REGEX.test(email)) {
    errors.email = 'Email không đúng định dạng';
  }

  if (!password.trim()) {
    errors.password = 'Vui lòng nhập mật khẩu';
  } else if (password.length < LIMITS.passwordMin) {
    errors.password = `Mật khẩu phải có ít nhất ${LIMITS.passwordMin} ký tự`;
  } else if (password.length > LIMITS.passwordMax) {
    errors.password = `Mật khẩu không được vượt quá ${LIMITS.passwordMax} ký tự`;
  } else if (!/[A-Z]/.test(password) || !/[a-z]/.test(password) || !/\d/.test(password)) {
    errors.password = 'Mật khẩu phải gồm ít nhất 1 chữ hoa, 1 chữ thường và 1 chữ số';
  }

  if (hasConfirmPassword) {
    if (!confirmPassword) {
      errors.confirmPassword = 'Vui lòng xác nhận mật khẩu';
    } else if (confirmPassword !== password) {
      errors.confirmPassword = 'Mật khẩu xác nhận không khớp';
    }
  }

  const firstError = Object.values(errors)[0];
  if (firstError) {
    return {
      error: firstError,
      errors,
    };
  }

  return {
    errors: {},
    data: {
      name,
      email,
      password,
    },
  };
}
