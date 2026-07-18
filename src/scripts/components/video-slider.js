
import poster0 from '../../assets/video/poster0.jpg?url';
import poster1 from '../../assets/video/poster1.jpg?url';
import poster2 from '../../assets/video/poster2.jpg?url';
import poster3 from '../../assets/video/poster3.jpg?url';
import poster4 from '../../assets/video/poster4.jpg?url';
import video0 from '../../assets/video/video0.mp4?url';
import video1 from '../../assets/video/video1.mp4?url';
import video2 from '../../assets/video/video2.mp4?url';
import video3 from '../../assets/video/video3.mp4?url';
import video4 from '../../assets/video/video4.mp4?url';

const VIDEO_ITEMS = [
  {
    source: video0,
    poster: poster0,
    youtubeId: 'zp1BXPX8jcU',
    title: 'Welcome to the Louvre',
  },
  {
    source: video1,
    poster: poster1,
    youtubeId: 'Vi5D6FKhRmo',
    title: 'Au Louvre ! La Vénus de Milo',
  },
  {
    source: video2,
    poster: poster2,
    youtubeId: 'NOhDysLnTvY',
    title: 'Promenade dans les collections mésopotamiennes',
  },
  {
    source: video3,
    poster: poster3,
    youtubeId: 'aWmJ5DgyWPI',
    title: "Exposition - Le Corps et l'Âme. De Donatello à Michel-Ange",
  },
  {
    source: video4,
    poster: poster4,
    youtubeId: '2OR0OCr6uRE',
    title: "The Louvre's masterpieces",
  },
];

const REFERENCE_CARD_ORDER = [0, 1, 2, 3, 4];
const DESKTOP_VISIBLE_COUNT = 3;
const COMPACT_VISIBLE_COUNT = 2;
const ANIMATION_DURATION = 400;

function wrapIndex(index, length) {
  return ((index % length) + length) % length;
}

export function initVideoSlider({ player, selector = '.video-slider' } = {}) {
  const root = document.querySelector(selector);
  if (!root || !player) return null;
  if (root.videoSliderController) return root.videoSliderController;

  const track = root.querySelector('.video-slider__track');
  const cards = [...root.querySelectorAll('.video-slide')];
  const bullets = [...root.querySelectorAll('[data-video-bullet]')];
  const previousButton = root.querySelector('[data-video-slide="previous"]');
  const nextButton = root.querySelector('[data-video-slide="next"]');
  const cardByIndex = new Map(cards.map((card) => [Number(card.dataset.videoIndex), card]));

  cards.forEach((card) => {
    card.querySelector('.video-slide__button')?.setAttribute('aria-pressed', 'false');
  });

  let activeIndex = 0;
  let requestedIndex = 0;
  let animationTimer = 0;
  let destroyed = false;

  const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const visibleCount = () => window.matchMedia('(max-width: 768px)').matches
    ? COMPACT_VISIBLE_COUNT
    : DESKTOP_VISIBLE_COUNT;

  const getVisibleIndexes = (windowIndex) => {
    const count = visibleCount();
    return Array.from({ length: count }, (_, offset) => (
      REFERENCE_CARD_ORDER[wrapIndex(windowIndex + offset, REFERENCE_CARD_ORDER.length)]
    ));
  };

  const renderSequence = (indexes) => {
    const indexSet = new Set(indexes);
    cards.forEach((card) => {
      card.hidden = !indexSet.has(Number(card.dataset.videoIndex));
      card.classList.remove('is-active');
    });
    indexes.forEach((index) => track.append(cardByIndex.get(index)));
  };

  const updateActiveState = () => {
    const visible = getVisibleIndexes(activeIndex);
    renderSequence(visible);
    cardByIndex.get(visible[0])?.classList.add('is-active');

    bullets.forEach((bullet, index) => {
      const selected = index === activeIndex;
      bullet.classList.toggle('is-active', selected);
      if (selected) bullet.setAttribute('aria-current', 'true');
      else bullet.removeAttribute('aria-current');
    });

    root.dataset.activeIndex = String(activeIndex);
    root.dataset.sliderState = 'idle';
    syncThumbnailPlayback();
    track.style.transition = 'none';
    track.style.transform = 'translateX(0px)';
  };

  const updateMainVideo = (index) => {
    player.setSource({ ...VIDEO_ITEMS[index], index });
  };

  const syncThumbnailPlayback = () => {
    const playing = !player.video.paused && !player.video.ended;
    cards.forEach((card) => {
      const index = Number(card.dataset.videoIndex);
      const button = card.querySelector('.video-slide__button');
      if (!button) return;
      const selected = index === activeIndex && playing;
      button.setAttribute('aria-pressed', String(selected));
      button.setAttribute('aria-label', `${selected ? 'Pause' : 'Play'} ${VIDEO_ITEMS[index].title}`);
    });
  };

  const finishTransition = (target) => {
    window.clearTimeout(animationTimer);
    activeIndex = target;
    updateActiveState();

    if (requestedIndex !== activeIndex) {
      const nextTarget = requestedIndex;
      const direction = wrapIndex(nextTarget - activeIndex, VIDEO_ITEMS.length) <= 2 ? 1 : -1;
      window.requestAnimationFrame(() => startTransition(nextTarget, direction));
    }
  };

  const startTransition = (target, direction) => {
    if (destroyed || target === activeIndex) {
      updateActiveState();
      return;
    }

    updateMainVideo(target);
    const oldVisible = getVisibleIndexes(activeIndex);
    const newVisible = getVisibleIndexes(target);

    if (reducedMotion()) {
      finishTransition(target);
      return;
    }

    const sequence = direction > 0
      ? [...oldVisible, newVisible.at(-1)]
      : [newVisible[0], ...oldVisible];
    const uniqueSequence = sequence.filter((index, position) => sequence.indexOf(index) === position);
    renderSequence(uniqueSequence);

    const firstCard = cardByIndex.get(uniqueSequence[0]);
    const styles = getComputedStyle(track);
    const gap = Number.parseFloat(styles.columnGap || styles.gap) || 0;
    const step = (firstCard?.getBoundingClientRect().width || 0) + gap;

    root.dataset.sliderState = 'animating';
    track.style.transition = 'none';
    track.style.transform = direction > 0 ? 'translateX(0px)' : `translateX(${-step}px)`;
    track.getBoundingClientRect();
    track.style.transition = `transform ${ANIMATION_DURATION}ms ease`;

    window.requestAnimationFrame(() => {
      track.style.transform = direction > 0 ? `translateX(${-step}px)` : 'translateX(0px)';
    });

    animationTimer = window.setTimeout(() => finishTransition(target), ANIMATION_DURATION + 40);
  };

  const requestTransition = (target, direction) => {
    requestedIndex = wrapIndex(target, VIDEO_ITEMS.length);
    if (root.dataset.sliderState === 'animating') return;
    startTransition(requestedIndex, direction);
  };

  const move = (delta) => {
    const baseIndex = root.dataset.sliderState === 'animating' ? requestedIndex : activeIndex;
    requestTransition(baseIndex + delta, delta);
  };

  const onBulletClick = (event) => {
    const bullet = event.target.closest('[data-video-bullet]');
    if (!bullet) return;
    const target = Number(bullet.dataset.videoBullet);
    if (!Number.isInteger(target) || target === requestedIndex) return;
    const forwardDistance = wrapIndex(target - requestedIndex, VIDEO_ITEMS.length);
    requestTransition(target, forwardDistance <= 2 ? 1 : -1);
  };

  const onCardClick = (event) => {
    const button = event.target.closest('.video-slide__button');
    if (!button) return;
    const slide = button.closest('.video-slide');
    const index = Number(slide.dataset.videoIndex);
    if (!VIDEO_ITEMS[index]) return;

    if (index === requestedIndex) {
      void player.togglePlay();
      return;
    }

    const forwardDistance = wrapIndex(index - requestedIndex, VIDEO_ITEMS.length);
    requestTransition(index, forwardDistance <= 2 ? 1 : -1);
  };


  const onResize = () => {
    if (root.dataset.sliderState === 'animating') {
      window.clearTimeout(animationTimer);
      activeIndex = requestedIndex;
    }
    updateActiveState();
  };

  previousButton?.addEventListener('click', () => move(-1));
  nextButton?.addEventListener('click', () => move(1));
  root.querySelector('.video-slider__bullets')?.addEventListener('click', onBulletClick);
  track.addEventListener('click', onCardClick);
  player.video.addEventListener('play', syncThumbnailPlayback);
  player.video.addEventListener('pause', syncThumbnailPlayback);
  player.video.addEventListener('ended', syncThumbnailPlayback);

  window.addEventListener('resize', onResize);

  updateActiveState();

  const controller = {
    root,
    move,
    goTo(index) {
      const target = wrapIndex(index, VIDEO_ITEMS.length);
      requestTransition(target, 1);
    },

    destroy() {
      destroyed = true;
      window.clearTimeout(animationTimer);

      player.video.removeEventListener('play', syncThumbnailPlayback);
      player.video.removeEventListener('pause', syncThumbnailPlayback);
      player.video.removeEventListener('ended', syncThumbnailPlayback);

      window.removeEventListener('resize', onResize);
      delete root.videoSliderController;
    },
    get activeIndex() {
      return activeIndex;
    },

  };

  root.videoSliderController = controller;
  return controller;
}
