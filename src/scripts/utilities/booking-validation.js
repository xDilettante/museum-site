const NAME_PATTERN = /^(?=.{3,15}$)[A-Za-zА-Яа-яЁё]+(?: [A-Za-zА-Яа-яЁё]+)*$/;
const EMAIL_PATTERN = /^[A-Za-z0-9_-]{3,15}@[A-Za-z]{4,}\.[A-Za-z]{2,}$/;
const PHONE_PLAIN_PATTERN = /^\d{1,10}$/;
const PHONE_GROUPED_PATTERN = /^\d{2,3}(?:[ -]\d{2,3})+$/;

export function getLocalIsoDate(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function phoneIsValid(value) {
  const digits = value.replace(/\D/g, '');
  if (digits.length === 0 || digits.length > 10) return false;
  return PHONE_PLAIN_PATTERN.test(value) || PHONE_GROUPED_PATTERN.test(value);
}

export function validateBookingField(field, today = getLocalIsoDate()) {
  const value = field.value.trim();

  switch (field.name) {
    case 'date':
      if (!value) return 'Choose a visit date.';
      return value < today ? 'The visit date cannot be in the past.' : '';
    case 'time':
      return value ? '' : 'Choose a visit time from 09:00 to 18:00.';
    case 'name':
      return NAME_PATTERN.test(value)
        ? ''
        : 'Use 3–15 English or Russian letters and single spaces.';
    case 'email':
      return EMAIL_PATTERN.test(value)
        ? ''
        : 'Use an address such as username@example.com.';
    case 'phone':
      return phoneIsValid(value)
        ? ''
        : 'Use up to 10 digits, optionally grouped by spaces or hyphens.';
    default:
      return '';
  }
}

export function renderFieldValidity(field, error) {
  const errorElement = document.getElementById(field.getAttribute('aria-describedby'));
  field.setAttribute('aria-invalid', String(Boolean(error)));
  if (errorElement) errorElement.textContent = error;
  return !error;
}
