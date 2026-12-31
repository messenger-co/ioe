// Every export here is stringified and run inside the page, so none may use outside names.

export function whereAmI() {
  return {
    host: location.hostname,
    // Signed-in ioe.vn pages that are not the student area do not ask the api for anything useful.
    elsewhere: location.hostname === 'ioe.vn' && !location.pathname.startsWith('/hoc-sinh'),
  };
}

// The edu.go.vn sign-in form, as built on 2026-12-28.
export function loginState() {
  const visible = (el) => el.getClientRects().length > 0;
  const close = [...document.querySelectorAll('button')].find((b) => b.innerText.trim() === 'Đóng' && visible(b));
  let box = close?.parentElement;
  for (let up = 0; up < 6 && box && !box.innerText.includes('Thất bại'); up += 1) box = box.parentElement;
  const popup = box?.innerText.includes('Thất bại')
    ? box.innerText.replace('Thất bại', '').replace(/Đóng\s*$/, '').trim()
    : '';
  const fields = [...document.querySelectorAll('form span.text-red-500')].map((el) => el.innerText.trim());
  return {
    host: location.hostname,
    hasForm: Boolean(document.querySelector('[data-testid="password-input"]')),
    error: popup || fields.filter(Boolean).join('. '),
  };
}

export function submitLogin() {
  const remember = document.querySelector('[data-testid="remember-login-checkbox"]');
  if (remember && !remember.checked) remember.click();
  const button = document.querySelector('[data-testid="login-button"]');
  button?.click();
  return Boolean(button);
}

export async function ioeCall(path, body, headers = {}) {
  const res = await fetch(`https://api-edu.go.vn/${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...headers },
    body: JSON.stringify(body),
  });
  const json = await res.json().catch(() => ({}));
  return {
    status: res.status,
    code: json.code,
    message: json.message ?? '',
    expired: json.token_expired === true,
    data: json.data ?? null,
  };
}
