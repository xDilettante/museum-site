const TRANSITION_FALLBACK_MS = 560;

function modulo(value, divisor) {
  return ((value % divisor) + divisor) % divisor;
}

export function initWelcomeSlider(root = document.querySelector('.welcome-slider')) {
  if (!root || root.dataset.initialized === 'true') return null;

  const viewport = root.querySelector('.welcome-slider__viewport');
  const track = root.querySelector('.welcome-slider__track');
  const slides = [...track.querySelectorAll('.welcome-slider__slide')];
  const bullets = [...root.querySelectorAll('.welcome-slider__bullets button')];
  const current = root.querySelector('[data-welcome-current]');
  const previous = root.querySelector('[data-welcome-previous]');
  const next = root.querySelector('[data-welcome-next]');
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');

  if (slides.length < 2 || slides.length !== bullets.length) return null;

  root.dataset.initialized = 'true';
  root.dataset.state = 'idle';

  const firstClone = slides[0].cloneNode(true);
  const lastClone = slides.at(-1).cloneNode(true);
  [[firstClone, slides[0]], [lastClone, slides.at(-1)]].forEach(([clone, source]) => {
    clone.dataset.clone = 'true';
    clone.removeAttribute('data-slide');
    clone.setAttribute('aria-hidden', 'true');
    const cloneImage = clone.querySelector('img');
    const sourceImage = source.querySelector('img');
    cloneImage.src = sourceImage.currentSrc || sourceImage.src;
    cloneImage.removeAttribute('srcset');
    cloneImage.removeAttribute('sizes');
    cloneImage.removeAttribute('fetchpriority');
    cloneImage.loading = 'lazy';
    cloneImage.alt = '';
  });
  track.prepend(lastClone);
  track.append(firstClone);

  let logicalIndex = 0;
  let desiredIndex = 0;
  let visualIndex = 1;
  let transitionTimer = 0;
  let pointerId = null;
  let pointerStart = 0;
  let pointerOffset = 0;

  const setTransform = (offset = 0) => {
    track.style.transform = `translate3d(calc(${-visualIndex * 100}% + ${offset}px), 0, 0)`;
  };

  const renderUi = () => {
    current.textContent = String(logicalIndex + 1).padStart(2, '0');
    bullets.forEach((bullet, index) => {
      const active = index === logicalIndex;
      bullet.classList.toggle('is-active', active);
      if (active) bullet.setAttribute('aria-current', 'true');
      else bullet.removeAttribute('aria-current');
    });
    slides.forEach((slide, index) => {
      slide.setAttribute('aria-hidden', String(index !== logicalIndex));
    });
  };

  const chooseDirection = () => {
    let distance = desiredIndex - logicalIndex;
    if (distance > slides.length / 2) distance -= slides.length;
    if (distance < -slides.length / 2) distance += slides.length;
    return Math.sign(distance);
  };

  const resetAfterLoop = () => {
    if (visualIndex === 0) visualIndex = slides.length;
    if (visualIndex === slides.length + 1) visualIndex = 1;
    track.classList.remove('is-animated');
    setTransform();
  };

  const finishTransition = () => {
    if (root.dataset.state !== 'animating') return;
    window.clearTimeout(transitionTimer);
    resetAfterLoop();
    root.dataset.state = 'idle';
    if (logicalIndex !== desiredIndex) queueMicrotask(startTransition);
  };

  function startTransition() {
    if (root.dataset.state !== 'idle' || logicalIndex === desiredIndex) return;
    const direction = chooseDirection();
    logicalIndex = modulo(logicalIndex + direction, slides.length);
    visualIndex += direction;
    root.dataset.state = 'animating';
    track.classList.add('is-animated');
    renderUi();
    requestAnimationFrame(() => setTransform());
    transitionTimer = window.setTimeout(
      finishTransition,
      reducedMotion.matches ? 30 : TRANSITION_FALLBACK_MS,
    );
  }

  const requestStep = (direction) => {
    desiredIndex = modulo(desiredIndex + direction, slides.length);
    if (root.dataset.state === 'idle') startTransition();
  };

  const requestSlide = (index) => {
    desiredIndex = modulo(index, slides.length);
    if (root.dataset.state === 'idle') startTransition();
  };

  const snapFromPointer = (direction) => {
    root.dataset.state = 'idle';
    pointerId = null;
    pointerOffset = 0;
    if (direction) {
      requestStep(direction);
      return;
    }
    root.dataset.state = 'animating';
    track.classList.add('is-animated');
    requestAnimationFrame(() => setTransform());
    transitionTimer = window.setTimeout(
      finishTransition,
      reducedMotion.matches ? 30 : TRANSITION_FALLBACK_MS,
    );
  };

  const onPointerDown = (event) => {
    if (root.dataset.state !== 'idle' || (event.pointerType === 'mouse' && event.button !== 0)) return;
    pointerId = event.pointerId;
    pointerStart = event.clientX;
    pointerOffset = 0;
    desiredIndex = logicalIndex;
    root.dataset.state = 'dragging';
    track.classList.remove('is-animated');
    try {
      viewport.setPointerCapture(pointerId);
    } catch {
      // Synthetic test events may not create a capturable pointer.
    }
  };

  const onPointerMove = (event) => {
    if (root.dataset.state !== 'dragging' || event.pointerId !== pointerId) return;
    pointerOffset = event.clientX - pointerStart;
    setTransform(pointerOffset);
  };

  const onPointerEnd = (event) => {
    if (root.dataset.state !== 'dragging' || event.pointerId !== pointerId) return;
    const threshold = Math.min(80, viewport.clientWidth * 0.12);
    const direction = Math.abs(pointerOffset) >= threshold ? (pointerOffset < 0 ? 1 : -1) : 0;
    try {
      viewport.releasePointerCapture(pointerId);
    } catch {
      // The pointer may already have been released by the browser.
    }
    snapFromPointer(direction);
  };

  previous.addEventListener('click', () => requestStep(-1));
  next.addEventListener('click', () => requestStep(1));
  bullets.forEach((bullet, index) => {
    bullet.addEventListener('click', () => requestSlide(index));
  });
  viewport.addEventListener('pointerdown', onPointerDown);
  viewport.addEventListener('pointermove', onPointerMove);
  viewport.addEventListener('pointerup', onPointerEnd);
  viewport.addEventListener('pointercancel', (event) => {
    pointerOffset = 0;
    onPointerEnd(event);
  });
  track.addEventListener('transitionend', (event) => {
    if (event.target === track && event.propertyName === 'transform') finishTransition();
  });
  root.addEventListener('keydown', (event) => {
    if (event.code !== 'ArrowLeft' && event.code !== 'ArrowRight') return;
    event.preventDefault();
    requestStep(event.code === 'ArrowLeft' ? -1 : 1);
  });

  setTransform();
  renderUi();

  return Object.freeze({
    next: () => requestStep(1),
    previous: () => requestStep(-1),
    goTo: requestSlide,
    getState: () => ({
      state: root.dataset.state,
      index: logicalIndex,
      desiredIndex,
      visualIndex,
    }),
  });
}
