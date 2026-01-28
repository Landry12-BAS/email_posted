export type PasswordPolicyResult =
  | { ok: true }
  | { ok: false; reason: string };

export function validatePasswordStrength(params: {
  password: string;
  email?: string;
}): PasswordPolicyResult {
  const password = params.password ?? '';
  const email = params.email ?? '';

  if (password.length < 10) {
    return { ok: false, reason: 'Password must be at least 10 characters' };
  }

  const hasLower = /[a-z]/.test(password);
  const hasUpper = /[A-Z]/.test(password);
  const hasNumber = /[0-9]/.test(password);
  const hasSymbol = /[^A-Za-z0-9]/.test(password);

  if (!hasLower || !hasUpper || !hasNumber || !hasSymbol) {
    return {
      ok: false,
      reason: 'Password must include uppercase, lowercase, a number, and a symbol',
    };
  }

  if (email) {
    const localPart = email.split('@')[0]?.toLowerCase();
    if (localPart && localPart.length >= 3 && password.toLowerCase().includes(localPart)) {
      return { ok: false, reason: 'Password should not contain your email' };
    }
  }

  return { ok: true };
}

