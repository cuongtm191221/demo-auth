function resolveApiBaseUrl(override) {
  if (typeof override === 'string') {
    return override.replace(/\/$/, '');
  }

  const envUrl =
    typeof import.meta !== 'undefined' && import.meta.env?.VITE_API_BASE_URL
      ? import.meta.env.VITE_API_BASE_URL
      : '';

  return envUrl.replace(/\/$/, '');
}

export async function registerUser(
  payload,
  { fetchImpl = fetch, apiBaseUrl } = {}
) {
  const baseUrl = resolveApiBaseUrl(apiBaseUrl);

  try {
    const response = await fetchImpl(`${baseUrl}/api/users/register`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    });

    let body = null;
    try {
      body = await response.json();
    } catch {
      body = null;
    }

    if (response.ok && body?.success !== false) {
      return {
        ok: true,
        status: response.status,
        message: body?.message || 'Đăng ký tài khoản thành công',
        data: body?.data ?? null,
        errors: {},
      };
    }

    return {
      ok: false,
      status: response.status,
      message: body?.message || 'Đăng ký thất bại. Vui lòng thử lại.',
      data: null,
      errors: body?.errors && typeof body.errors === 'object' ? body.errors : {},
    };
  } catch {
    return {
      ok: false,
      status: 0,
      message: 'Không thể kết nối đến máy chủ. Vui lòng kiểm tra backend và thử lại.',
      data: null,
      errors: {},
    };
  }
}
