import '../styles/main.css';
import { initExploreComparison } from './components/explore-comparison.js';
import { initGallery } from './components/gallery.js';
import { initVideoPlayer } from './components/video-player.js';
import { initVideoSlider } from './components/video-slider.js';

document.documentElement.classList.add('js');

initExploreComparison();
initGallery();

const videoPlayer = initVideoPlayer();
initVideoSlider({ player: videoPlayer });
