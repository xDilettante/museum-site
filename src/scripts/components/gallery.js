export function initGallery(selector = '.gallery') {
  const gallery = document.querySelector(selector);
  if (!gallery || gallery.dataset.galleryInitialized === 'true') return null;

  const items = [...gallery.querySelectorAll('.gallery__item')];
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  gallery.dataset.galleryInitialized = 'true';

  if (reducedMotion.matches || !('IntersectionObserver' in window)) {
    items.forEach((item) => item.classList.add('is-visible'));
    return { gallery, items, observer: null };
  }

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        entry.target.classList.toggle('is-visible', entry.isIntersecting);
      });
    },
    {
      root: null,
      rootMargin: '0px 0px -8% 0px',
      threshold: 0.08,
    },
  );

  items.forEach((item) => observer.observe(item));

  return {
    gallery,
    items,
    observer,
    destroy() {
      observer.disconnect();
      delete gallery.dataset.galleryInitialized;
    },
  };
}
