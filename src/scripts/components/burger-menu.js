const MOBILE_QUERY = '(max-width: 1024px)';

export function initBurgerMenu(header = document.querySelector('.header')) {
  if (!header || header.dataset.menuInitialized === 'true') return null;

  header.dataset.menuInitialized = 'true';
  const button = header.querySelector('.header__menu-button');
  const navigation = header.querySelector('.header__nav');
  const media = matchMedia(MOBILE_QUERY);
  let isOpen = false;

  const render = () => {
    button.classList.toggle('is-open', isOpen);
    button.setAttribute('aria-expanded', String(isOpen));
    button.setAttribute('aria-label', isOpen ? 'Close navigation menu' : 'Open navigation menu');
    navigation.dataset.state = isOpen ? 'open' : 'closed';
    navigation.setAttribute('aria-hidden', String(media.matches && !isOpen));
  };

  const close = ({ restoreFocus = false } = {}) => {
    if (!isOpen) return;
    isOpen = false;
    render();
    if (restoreFocus) button.focus({ preventScroll: true });
  };

  const open = () => {
    if (isOpen || !media.matches) return;
    isOpen = true;
    render();
    navigation.querySelector('a').focus({ preventScroll: true });
  };

  button.addEventListener('click', () => {
    if (isOpen) close();
    else open();
  });

  navigation.addEventListener('click', (event) => {
    if (event.target.closest('a')) close();
  });

  document.addEventListener('pointerdown', (event) => {
    if (!isOpen || header.contains(event.target)) return;
    close();
  });

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && isOpen) close({ restoreFocus: true });
  });

  media.addEventListener('change', () => {
    isOpen = false;
    render();
  });

  render();
  return Object.freeze({ open, close, get isOpen() { return isOpen; } });
}
