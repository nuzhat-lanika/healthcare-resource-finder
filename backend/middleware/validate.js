// Small validation helpers. Each returns the cleaned value or throws a
// ValidationError that the error handler turns into HTTP 400.
class ValidationError extends Error {}

const INSURANCE_STATUSES = ['Uninsured', 'Underinsured', 'Insured', 'Medicaid', 'Medicare', 'CHIP', 'Private Insurance'];

function str(v, label, { max, required = false } = {}) {
  const s = v === undefined || v === null ? '' : String(v).trim();
  if (!s) {
    if (required) throw new ValidationError(`${label} is required.`);
    return null;
  }
  if (max && s.length > max) throw new ValidationError(`${label} must be at most ${max} characters.`);
  return s;
}
function int(v, label, { required = true, min = 1 } = {}) {
  if (v === undefined || v === null || v === '') {
    if (required) throw new ValidationError(`${label} is required.`);
    return null;
  }
  const n = Number(v);
  if (!Number.isInteger(n) || n < min) throw new ValidationError(`${label} must be a whole number >= ${min}.`);
  return n;
}
function money(v, label) {
  if (v === undefined || v === null || v === '') return null;
  const n = Number(v);
  if (!Number.isFinite(n) || n < 0 || n > 99999999.99) throw new ValidationError(`${label} must be a non-negative amount.`);
  return Math.round(n * 100) / 100;
}
function bool(v, label) {
  if (v === true || v === 1 || v === '1' || v === 'true') return 1;
  if (v === false || v === 0 || v === '0' || v === 'false') return 0;
  throw new ValidationError(`${label} must be Yes or No.`);
}
function email(v) {
  const s = str(v, 'Email', { max: 100, required: true });
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s)) throw new ValidationError('Email is not valid.');
  return s.toLowerCase();
}
function password(v, label = 'Password') {
  if (typeof v !== 'string' || v.length < 8) throw new ValidationError(`${label} must be at least 8 characters.`);
  if (v.length > 72) throw new ValidationError(`${label} must be at most 72 characters.`);
  return v;
}
function state(v) {
  const s = str(v, 'State', { required: true });
  if (!/^[A-Za-z]{2}$/.test(s)) throw new ValidationError('State must be a 2-letter code.');
  return s.toUpperCase();
}
function zip(v, { required = true } = {}) {
  const s = str(v, 'ZIP code', { required });
  if (s !== null && !/^\d{5}(-\d{4})?$/.test(s)) throw new ValidationError('ZIP code must look like 75001 or 75001-1234.');
  return s;
}
function insuranceStatus(v) {
  const s = str(v, 'Insurance status');
  if (s !== null && !INSURANCE_STATUSES.includes(s)) throw new ValidationError('Insurance status is not a valid choice.');
  return s;
}
function website(v) {
  const s = str(v, 'Website', { max: 255 });
  if (s !== null && !/^https?:\/\/\S+$/i.test(s)) throw new ValidationError('Website must start with http:// or https://');
  return s;
}

module.exports = { ValidationError, INSURANCE_STATUSES, str, int, money, bool, email, password, state, zip, insuranceStatus, website };
