const STORAGE_KEY = 'museum-ticket-selection-v1';
const COUNT_MIN = 0;
const COUNT_MAX = 20;

export const TICKET_TYPES = Object.freeze({
  permanent: Object.freeze({ label: 'Permanent exhibition', basic: 20, senior: 10 }),
  temporary: Object.freeze({ label: 'Temporary exhibition', basic: 25, senior: 12.5 }),
  combined: Object.freeze({ label: 'Combined Admission', basic: 40, senior: 20 }),
});

const defaultState = Object.freeze({
  type: 'permanent',
  basic: 1,
  senior: 1,
});

function clampCount(value) {
  const parsed = Number.parseInt(value, 10);
  return Number.isFinite(parsed) ? Math.min(COUNT_MAX, Math.max(COUNT_MIN, parsed)) : 0;
}

function normalizeState(candidate = {}) {
  return {
    type: Object.hasOwn(TICKET_TYPES, candidate.type) ? candidate.type : defaultState.type,
    basic: clampCount(candidate.basic ?? defaultState.basic),
    senior: clampCount(candidate.senior ?? defaultState.senior),
  };
}

function readStoredState() {
  try {
    return normalizeState(JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '{}'));
  } catch {
    return { ...defaultState };
  }
}

function persistState(state) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // The calculator remains functional when storage is unavailable.
  }
}

function withTotal(state) {
  const prices = TICKET_TYPES[state.type];
  return Object.freeze({
    ...state,
    total: state.basic * prices.basic + state.senior * prices.senior,
    prices,
  });
}

export function createTicketStore() {
  let state = readStoredState();
  const listeners = new Set();

  const notify = () => {
    const snapshot = withTotal(state);
    listeners.forEach((listener) => listener(snapshot));
  };

  return Object.freeze({
    getState() {
      return withTotal(state);
    },
    setState(patch) {
      state = normalizeState({ ...state, ...patch });
      persistState(state);
      notify();
    },
    subscribe(listener) {
      listeners.add(listener);
      listener(withTotal(state));
      return () => listeners.delete(listener);
    },
  });
}

export const ticketStore = createTicketStore();
