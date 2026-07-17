const YOUTUBE_ORIGIN = 'https://www.youtube-nocookie.com';

function sendCommand(iframe, command) {
  iframe?.contentWindow?.postMessage(
    JSON.stringify({ event: 'command', func: command, args: [] }),
    YOUTUBE_ORIGIN,
  );
}

export function createYouTubeRegistry() {
  const players = new Map();
  let activeIndex = null;

  const setSlidePlaying = (entry, playing) => {
    entry.slide.classList.toggle('is-youtube-playing', playing);
    entry.button.setAttribute('aria-label', playing ? `Pause ${entry.title}` : `Play ${entry.title}`);
    entry.button.setAttribute('aria-pressed', String(playing));
    entry.iframe.hidden = !playing;
    entry.playing = playing;
  };

  const ensurePlayer = ({ index, slide, videoId, title }) => {
    if (players.has(index)) return players.get(index);

    const iframe = document.createElement('iframe');
    iframe.title = `${title} — YouTube video`;
    iframe.allow = 'accelerometer; autoplay; encrypted-media; gyroscope; picture-in-picture';
    iframe.allowFullscreen = true;
    iframe.loading = 'lazy';
    iframe.src = `${YOUTUBE_ORIGIN}/embed/${videoId}?enablejsapi=1&playsinline=1&rel=0&autoplay=1`;
    iframe.hidden = true;
    slide.append(iframe);

    const entry = {
      index,
      slide,
      button: slide.querySelector('.video-slide__button'),
      iframe,
      title,
      playing: false,
    };
    entry.button.setAttribute('aria-pressed', 'false');
    players.set(index, entry);
    return entry;
  };

  const pause = (index) => {
    const entry = players.get(index);
    if (!entry) return;
    sendCommand(entry.iframe, 'pauseVideo');
    setSlidePlaying(entry, false);
    if (activeIndex === index) activeIndex = null;
  };

  const stopAll = (exceptIndex = null) => {
    players.forEach((entry, index) => {
      if (index !== exceptIndex && entry.playing) pause(index);
    });
  };

  const play = (options) => {
    const entry = ensurePlayer(options);
    stopAll(options.index);
    entry.iframe.hidden = false;
    sendCommand(entry.iframe, 'playVideo');
    setSlidePlaying(entry, true);
    activeIndex = options.index;
  };

  const toggle = (options) => {
    const current = players.get(options.index);
    if (current?.playing) {
      pause(options.index);
      return false;
    }
    play(options);
    return true;
  };

  const destroy = () => {
    players.forEach((entry) => entry.iframe.remove());
    players.clear();
    activeIndex = null;
  };

  return {
    toggle,
    pause,
    stopAll,
    destroy,
    get activeIndex() {
      return activeIndex;
    },
    get size() {
      return players.size;
    },
  };
}
