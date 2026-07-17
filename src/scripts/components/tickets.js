import { ticketStore } from './ticket-store.js';

export function initTickets(root = document.querySelector('#tickets')) {
  if (!root || root.dataset.initialized === 'true') return null;

  root.dataset.initialized = 'true';
  const form = root.querySelector('.tickets__form');
  const total = root.querySelector('[data-ticket-total]');

  const unsubscribe = ticketStore.subscribe((state) => {
    form.querySelectorAll('[data-ticket-type]').forEach((input) => {
      input.checked = input.value === state.type;
    });
    form.querySelector('[data-ticket-count="basic"]').value = state.basic;
    form.querySelector('[data-ticket-count="senior"]').value = state.senior;
    total.value = String(state.total);
    total.textContent = String(state.total);
  });

  form.addEventListener('change', (event) => {
    const typeInput = event.target.closest('[data-ticket-type]');
    if (typeInput) {
      ticketStore.setState({ type: typeInput.value });
      return;
    }

    const countInput = event.target.closest('[data-ticket-count]');
    if (countInput) ticketStore.setState({ [countInput.dataset.ticketCount]: countInput.value });
  });

  form.addEventListener('click', (event) => {
    const stepButton = event.target.closest('[data-ticket-step]');
    if (!stepButton) return;

    const counter = stepButton.closest('[data-counter]');
    const field = counter.dataset.counter;
    const current = ticketStore.getState()[field];
    ticketStore.setState({ [field]: current + Number(stepButton.dataset.ticketStep) });
  });

  return Object.freeze({ destroy: unsubscribe, store: ticketStore });
}
