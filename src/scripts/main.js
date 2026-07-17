import '../styles/main.css';
import { initExploreComparison } from './components/explore-comparison.js';
import { initVideoPlayer } from './components/video-player.js';
import { initVideoSlider } from './components/video-slider.js';

document.documentElement.classList.add('js');

initExploreComparison();

const videoPlayer = initVideoPlayer();
initVideoSlider({ player: videoPlayer });
