import '../styles/main.css';
import { initExploreComparison } from './components/explore-comparison.js';
import { initGallery } from './components/gallery.js';
import { initTickets } from './components/tickets.js';
import { initVideoPlayer } from './components/video-player.js';
import { initVideoSlider } from './components/video-slider.js';

document.documentElement.classList.add('js');

initExploreComparison();
initGallery();
initTickets();

const videoPlayer = initVideoPlayer();
initVideoSlider({ player: videoPlayer });
