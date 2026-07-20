import '../styles/main.css';
import { initExploreComparison } from './components/explore-comparison.js';
import { initGallery } from './components/gallery.js';
import { initTickets } from './components/tickets.js';
import { initBookingModal } from './components/booking-modal.js';
import { initBurgerMenu } from './components/burger-menu.js';
import { initWelcomeSlider } from './components/welcome-slider.js';
import { initVideoPlayer } from './components/video-player.js';
import { initVideoSlider } from './components/video-slider.js';
import { reportSelfAssessment } from './utilities/self-assessment.js';

document.documentElement.classList.add('js');

function initDeferredMap() {
  const container = document.querySelector('[data-map]');
  if (!container) return;

  const load = async () => {
    const { initMap } = await import('./components/map.js');
    initMap(container);
  };

  if (!('IntersectionObserver' in window)) {
    void load();
    return;
  }

  const observer = new IntersectionObserver((entries) => {
    if (!entries.some((entry) => entry.isIntersecting)) return;
    observer.disconnect();
    void load();
  }, { rootMargin: '600px 0px' });

  observer.observe(container);
}

initExploreComparison();
initGallery();
initTickets();
initBookingModal();
initDeferredMap();
initBurgerMenu();
initWelcomeSlider();

const videoPlayer = initVideoPlayer();
initVideoSlider({ player: videoPlayer });
reportSelfAssessment();
