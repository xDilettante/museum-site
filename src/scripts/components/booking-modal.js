import { ticketStore } from './ticket-store.js';
import {
  getLocalIsoDate,
  renderFieldValidity,
  validateBookingField,
} from '../utilities/booking-validation.js';

const OPEN_STATE_DELAY = 20;
const CLOSE_DURATION = 520;

function populateTimes(select) {
  if (select.options.length > 1) return;
  for (let minutes = 9 * 60; minutes <= 18 * 60; minutes += 30) {
    const hours = String(Math.floor(minutes / 60)).padStart(2, '0');
    const mins = String(minutes % 60).padStart(2, '0');
    const value = `${hours}:${mins}`;
    select.add(new Option(value, value));
  }
}

function formatDate(value) {
  if (!value) return 'Select Date';
  return new Intl.DateTimeFormat('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
  }).format(new Date(`${value}T12:00:00`));
}

function getFocusableElements(dialog) {
  return [...dialog.querySelectorAll(
    'button:not([disabled]), input:not([disabled]), select:not([disabled]), [href], [tabindex]:not([tabindex="-1"])',
  )].filter((element) => element.getClientRects().length > 0);
}

export function initBookingModal(dialog = document.querySelector('.booking')) {
  if (!dialog || dialog.dataset.initialized === 'true') return null;

  dialog.dataset.initialized = 'true';
  const form = dialog.querySelector('.booking__surface');
  const openButton = document.querySelector('[data-booking-open]');
  const closeButton = dialog.querySelector('[data-booking-close]');
  const dateInput = dialog.querySelector('#booking-date');
  const timeSelect = dialog.querySelector('#booking-time');
  const typeSelect = dialog.querySelector('#booking-type');
  const status = dialog.querySelector('.booking__status');
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  let previousFocus = null;
  let transitionTimer = 0;

  populateTimes(timeSelect);
  dateInput.min = getLocalIsoDate();

  const updateOverviewMeta = () => {
    dialog.querySelector('[data-booking-date-summary]').textContent = formatDate(dateInput.value);
    dialog.querySelector('[data-booking-time-summary]').textContent = timeSelect.value || 'Select Time';
  };

  const unsubscribe = ticketStore.subscribe((state) => {
    typeSelect.value = state.type;
    dialog.querySelector('[data-booking-count="basic"]').value = state.basic;
    dialog.querySelector('[data-booking-count="senior"]').value = state.senior;
    dialog.querySelector('[data-booking-type-summary]').textContent = state.prices.label;
    dialog.querySelectorAll('[data-booking-basic-price]').forEach((node) => {
      node.textContent = state.prices.basic;
    });
    dialog.querySelectorAll('[data-booking-senior-price]').forEach((node) => {
      node.textContent = state.prices.senior;
    });
    dialog.querySelector('[data-booking-basic-count]').textContent = state.basic;
    dialog.querySelector('[data-booking-senior-count]').textContent = state.senior;
    dialog.querySelector('[data-booking-basic-total]').textContent = `${state.basic * state.prices.basic} €`;
    dialog.querySelector('[data-booking-senior-total]').textContent = `${state.senior * state.prices.senior} €`;
    dialog.querySelector('[data-booking-total]').textContent = `${state.total} €`;
  });

  const open = () => {
    if (dialog.open) return;
    previousFocus = document.activeElement;
    dateInput.min = getLocalIsoDate();
    status.textContent = '';
    dialog.dataset.state = 'opening';
    dialog.showModal();
    document.body.classList.add('booking-open');
    window.setTimeout(() => {
      if (!dialog.open) return;
      dialog.dataset.state = 'open';
      dateInput.focus({ preventScroll: true });
    }, OPEN_STATE_DELAY);
  };

  const finishClose = () => {
    window.clearTimeout(transitionTimer);
    if (dialog.open) dialog.close();
    dialog.dataset.state = 'closed';
    document.body.classList.remove('booking-open');
    previousFocus?.focus({ preventScroll: true });
    previousFocus = null;
  };

  const close = () => {
    if (!dialog.open || dialog.dataset.state === 'closing') return;
    dialog.dataset.state = 'closing';
    transitionTimer = window.setTimeout(finishClose, reducedMotion.matches ? 0 : CLOSE_DURATION);
  };

  const validateField = (field) => renderFieldValidity(field, validateBookingField(field));

  openButton?.addEventListener('click', open);
  closeButton.addEventListener('click', close);

  dialog.addEventListener('cancel', (event) => {
    event.preventDefault();
    close();
  });

  dialog.addEventListener('pointerdown', (event) => {
    if (event.target === dialog) close();
  });

  dialog.addEventListener('keydown', (event) => {
    if (event.key !== 'Tab') return;
    const focusable = getFocusableElements(dialog);
    const first = focusable[0];
    const last = focusable.at(-1);
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  });

  form.addEventListener('focusout', (event) => {
    if (!event.target.matches('[data-validate]')) return;
    event.target.dataset.touched = 'true';
    validateField(event.target);
  });

  form.addEventListener('input', (event) => {
    if (event.target.matches('[data-validate]') && event.target.dataset.touched === 'true') {
      validateField(event.target);
    }
    if (event.target === dateInput || event.target === timeSelect) updateOverviewMeta();
  });

  form.addEventListener('change', (event) => {
    if (event.target === typeSelect) {
      ticketStore.setState({ type: typeSelect.value });
      return;
    }
    if (event.target.matches('[data-booking-count]')) {
      ticketStore.setState({ [event.target.dataset.bookingCount]: event.target.value });
    }
    if (event.target === dateInput || event.target === timeSelect) updateOverviewMeta();
  });

  form.addEventListener('click', (event) => {
    const button = event.target.closest('[data-booking-step]');
    if (!button) return;
    const field = button.closest('[data-booking-counter]').dataset.bookingCounter;
    ticketStore.setState({
      [field]: ticketStore.getState()[field] + Number(button.dataset.bookingStep),
    });
  });

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    dialog.dataset.state = 'validating';
    const fields = [...form.querySelectorAll('[data-validate]')];
    const validity = fields.map((field) => {
      field.dataset.touched = 'true';
      return validateField(field);
    });
    const firstInvalid = fields[validity.indexOf(false)];
    dialog.dataset.state = 'open';
    if (firstInvalid) {
      status.textContent = '';
      firstInvalid.focus();
      return;
    }
    status.textContent = 'Booking details are valid.';
  });

  updateOverviewMeta();

  return Object.freeze({ open, close, destroy: unsubscribe });
}
