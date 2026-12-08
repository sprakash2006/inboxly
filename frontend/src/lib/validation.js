// Shared "meaningful text" validation — rejects values that are empty or
// contain only emojis/symbols/whitespace by requiring at least one Unicode
// letter. Reused across signup, campaigns, templates, and every automation
// module (workflows, AI agent, smart lists, WhatsApp forms) instead of each
// form re-implementing its own regex.
export function hasAlphaChar(value) {
  return /\p{L}/u.test(String(value || ''));
}

// Same rule as the backend's strongPassword (backend/src/validators/index.js):
// 8–128 characters with at least one letter and one number.
export const PASSWORD_HINT = 'At least 8 characters, with a letter and a number';
export function validatePassword(value, label = 'Password') {
  const v = String(value || '');
  if (!v) return `${label} is required`;
  if (v.length < 8) return `${label} must be at least 8 characters`;
  if (v.length > 128) return `${label} must be at most 128 characters`;
  if (!/\p{L}/u.test(v)) return `${label} must include at least one letter`;
  if (!/[0-9]/.test(v)) return `${label} must include at least one number`;
  return null;
}

// Matches the backend's emailField: a plain address, at most 254 characters.
const EMAIL_RE = /^[^\s@<>()",;:]+@[^\s@<>()",;:]+\.[a-z]{2,}$/i;
export function validateEmail(value, label = 'Email') {
  const v = String(value || '').trim();
  if (!v) return `${label} is required`;
  if (v.length > 254) return `${label} must be at most 254 characters`;
  if (!EMAIL_RE.test(v)) return `Enter a valid ${label.toLowerCase()} address`;
  return null;
}

export function validateMeaningfulText(value, label = 'This field') {
  const trimmed = String(value || '').trim();
  if (!trimmed) return `${label} is required`;
  if (!hasAlphaChar(trimmed)) return `${label} must contain at least one letter`;
  return null;
}
