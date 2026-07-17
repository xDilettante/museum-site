import {
  clamp,
  formatMediaTime,
  getFiniteDuration,
  isTextEntryTarget,
  safePlay,
  setRangeProgress,
} from '../utilities/media.js';

const RATE_STEP = 0.25;
const MIN_RATE = 0.25;
const MAX_RATE = 2;
const SPEED_OVERLAY_DURATION = 850;

export function initVideoPlayer(selector = '.video-player') {
  const root = document.querySelector(selector);
  if (!root) return null;
  if (root.videoController) return root.videoController;

  const video = root.querySelector('.video-player__media');
  const progress = root.querySelector('.video-range--progress');
  const volume = root.querySelector('.video-range--volume');
  const playButton = root.querySelector('.video-control--play');
  const centralPlay = root.querySelector('.video-player__central-play');
  const muteButton = root.querySelector('.video-control--mute');
  const fullscreenButton = root.querySelector('.video-control--fullscreen');
  const speedOverlay = root.querySelector('.video-player__speed');
  const status = root.querySelector('.video-player__status');

  if (!video || !progress || !volume) return null;

  let seeking = false;
  let speedTimer = 0;
  let lastNonZeroVolume = Number(volume.value) || 0.4;

  const setStatus = (message) => {
    if (status) status.textContent = message;
  };

  const syncPlaybackState = () => {
    const state = video.ended ? 'ended' : video.paused ? 'paused' : 'playing';
    root.dataset.playerState = state;
    const playing = state === 'playing';

    playButton?.setAttribute('aria-label', playing ? 'Pause video' : 'Play video');
    playButton?.setAttribute('aria-pressed', String(playing));
    centralPlay?.setAttribute('aria-label', video.ended ? 'Replay video' : 'Play video');
    setStatus(video.ended ? 'Video ended' : playing ? 'Video playing' : 'Video paused');
  };

  const syncProgress = () => {
    if (seeking) return;
    const duration = getFiniteDuration(video);
    const percentage = duration > 0 ? (video.currentTime / duration) * 100 : 0;
    const safePercentage = Number.isFinite(percentage) ? clamp(percentage, 0, 100) : 0;
    progress.value = String(safePercentage);
    progress.setAttribute(
      'aria-valuetext',
      `${formatMediaTime(video.currentTime)} of ${formatMediaTime(duration)}`,
    );
    setRangeProgress(progress, safePercentage);
  };

  const syncVolume = () => {
    const muted = video.muted || video.volume === 0;
    const displayedVolume = muted ? 0 : video.volume;

    if (video.volume > 0) lastNonZeroVolume = video.volume;
    root.classList.toggle('is-muted', muted);
    muteButton?.setAttribute('aria-pressed', String(muted));
    muteButton?.setAttribute('aria-label', muted ? 'Unmute video' : 'Mute video');
    volume.value = String(displayedVolume);
    volume.setAttribute('aria-valuetext', muted ? 'Muted' : `${Math.round(video.volume * 100)} percent`);
    setRangeProgress(volume, displayedVolume * 100);
  };

  const syncFullscreen = () => {
    const fullscreen = document.fullscreenElement === root;
    root.classList.toggle('is-fullscreen', fullscreen);
    fullscreenButton?.setAttribute('aria-pressed', String(fullscreen));
    fullscreenButton?.setAttribute('aria-label', fullscreen ? 'Exit fullscreen' : 'Enter fullscreen');
  };

  const togglePlay = async () => {
    if (!video.paused && !video.ended) {
      video.pause();
      return false;
    }

    if (video.ended) video.currentTime = 0;
    return safePlay(video);
  };

  const toggleMute = () => {
    if (video.muted || video.volume === 0) {
      if (video.volume === 0) video.volume = clamp(lastNonZeroVolume || 0.4, 0.01, 1);
      video.muted = false;
    } else {
      lastNonZeroVolume = video.volume;
      video.muted = true;
    }
  };

  const toggleFullscreen = async () => {
    try {
      if (document.fullscreenElement === root) {
        await document.exitFullscreen?.();
      } else if (root.requestFullscreen) {
        await root.requestFullscreen();
      } else {
        setStatus('Fullscreen is not supported');
      }
    } catch {
      setStatus('Fullscreen request was declined');
    }
  };

  const seekFromRange = () => {
    const duration = getFiniteDuration(video);
    const percentage = clamp(Number(progress.value) || 0, 0, 100);
    setRangeProgress(progress, percentage);

    if (duration === 0) {
      progress.setAttribute('aria-valuetext', 'Video metadata is loading');
      return;
    }

    video.currentTime = (percentage / 100) * duration;
    progress.setAttribute(
      'aria-valuetext',
      `${formatMediaTime(video.currentTime)} of ${formatMediaTime(duration)}`,
    );

    if (percentage >= 100) video.pause();
  };

  const showPlaybackRate = () => {
    if (!speedOverlay) return;
    const formattedRate = Number.isInteger(video.playbackRate)
      ? video.playbackRate.toFixed(0)
      : video.playbackRate.toFixed(2).replace(/0$/, '');
    speedOverlay.value = `${formattedRate}×`;
    speedOverlay.classList.add('is-visible');
    window.clearTimeout(speedTimer);
    speedTimer = window.setTimeout(() => {
      speedOverlay.classList.remove('is-visible');
    }, SPEED_OVERLAY_DURATION);
  };

  const changePlaybackRate = (direction) => {
    video.playbackRate = clamp(
      Number((video.playbackRate + (direction * RATE_STEP)).toFixed(2)),
      MIN_RATE,
      MAX_RATE,
    );
  };

  const pauseAndReset = () => {
    video.pause();
    try {
      video.currentTime = 0;
    } catch {
      // currentTime can be unavailable before metadata; load() below restores zero.
    }
    progress.value = '0';
    setRangeProgress(progress, 0);
    syncPlaybackState();
    syncProgress();
  };

  const setSource = ({ source, poster, index }) => {
    pauseAndReset();
    video.src = source;
    video.poster = poster;
    video.dataset.videoIndex = String(index);
    video.load();
    progress.value = '0';
    setRangeProgress(progress, 0);
    syncPlaybackState();
  };

  const onControlsClick = (event) => {
    const action = event.target.closest('[data-video-action]')?.dataset.videoAction;
    if (action === 'toggle-play') void togglePlay();
    if (action === 'toggle-mute') toggleMute();
    if (action === 'toggle-fullscreen') void toggleFullscreen();
  };

  const onKeyboard = (event) => {
    if (isTextEntryTarget(event.target)) return;

    if (event.code === 'Space') {
      event.preventDefault();
      void togglePlay();
      return;
    }

    if (event.code === 'KeyM') {
      toggleMute();
      return;
    }

    if (event.code === 'KeyF') {
      void toggleFullscreen();
      return;
    }

    if (event.shiftKey && event.code === 'Comma') {
      event.preventDefault();
      changePlaybackRate(1);
      return;
    }

    if (event.shiftKey && event.code === 'Period') {
      event.preventDefault();
      changePlaybackRate(-1);
    }
  };

  root.addEventListener('click', onControlsClick);
  video.addEventListener('click', () => void togglePlay());
  video.addEventListener('loadedmetadata', syncProgress);
  video.addEventListener('play', () => {
    syncPlaybackState();
    document.dispatchEvent(new CustomEvent('museum:local-video-play'));
  });
  video.addEventListener('pause', syncPlaybackState);
  video.addEventListener('timeupdate', syncProgress);
  video.addEventListener('volumechange', syncVolume);
  video.addEventListener('ended', () => {
    syncPlaybackState();
    syncProgress();
  });
  video.addEventListener('ratechange', showPlaybackRate);
  document.addEventListener('fullscreenchange', syncFullscreen);
  document.addEventListener('keydown', onKeyboard);

  progress.addEventListener('pointerdown', () => {
    seeking = true;
    root.dataset.playerState = 'seeking';
  });
  progress.addEventListener('input', seekFromRange);
  progress.addEventListener('change', () => {
    seeking = false;
    seekFromRange();
    syncPlaybackState();
  });
  progress.addEventListener('pointerup', () => {
    seeking = false;
    syncProgress();
    syncPlaybackState();
  });

  volume.addEventListener('input', () => {
    const nextVolume = clamp(Number(volume.value) || 0, 0, 1);
    video.volume = nextVolume;
    video.muted = nextVolume === 0;
    if (nextVolume > 0) lastNonZeroVolume = nextVolume;
  });

  video.volume = clamp(Number(volume.value) || 0.4, 0, 1);
  syncPlaybackState();
  syncProgress();
  syncVolume();
  syncFullscreen();

  const controller = {
    root,
    video,
    togglePlay,
    toggleMute,
    toggleFullscreen,
    pauseAndReset,
    setSource,
    get state() {
      return root.dataset.playerState;
    },
  };

  root.videoController = controller;
  return controller;
}
