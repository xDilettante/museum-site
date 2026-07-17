import '../styles/main.css';
import { initExploreComparison } from './components/explore-comparison.js';
import { initGallery } from './components/gallery.js';
import { initTickets } from './components/tickets.js';
import { initBookingModal } from './components/booking-modal.js';
import { initMap } from './components/map.js';
import { initBurgerMenu } from './components/burger-menu.js';
import { initWelcomeSlider } from './components/welcome-slider.js';
import { initVideoPlayer } from './components/video-player.js';
import { initVideoSlider } from './components/video-slider.js';
import { reportSelfAssessment } from './utilities/self-assessment.js';

document.documentElement.classList.add('js');

initExploreComparison();
initGallery();
initTickets();
initBookingModal();
initMap();
initBurgerMenu();
initWelcomeSlider();

const videoPlayer = initVideoPlayer();
initVideoSlider({ player: videoPlayer });
reportSelfAssessment();
