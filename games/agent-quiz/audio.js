(() => {
  if (window.agentQuizAudio) return;
  try {
    // The homepage owns playback while the same-origin quiz is embedded.
    if (window.parent !== window && window.parent.agentQuizAudio) {
      window.agentQuizAudio = window.parent.agentQuizAudio;
      return;
    }
  } catch { /* A standalone quiz can also be embedded on a different site. */ }
  if (typeof Audio !== 'function') return;

  const base = new URL('.', document.currentScript.src);
  const preferenceKey = 'ai-agent-quiz:sound-v1';
  let enabled = true;
  try {
    enabled = window.sessionStorage.getItem(preferenceKey) !== 'muted';
  } catch { /* Keep the in-memory preference when storage is unavailable. */ }

  let music;
  let click;
  let started = false;
  function makeAudio(file, volume, loop = false) {
    const media = new Audio(new URL(file, base).href);
    media.volume = volume;
    media.loop = loop;
    return media;
  }

  function tryPlay(media) {
    // A later gesture can retry if the browser blocked this play request.
    try { media.play()?.catch(() => {}); } catch { /* Ignore playback errors. */ }
  }

  function playMusic() {
    if (!enabled || !started || document.hidden) return;
    music ??= makeAudio('music.mp3?v=2', .22, true);
    if (music.paused) tryPlay(music);
  }

  function pauseSound() {
    music?.pause();
    click?.pause();
  }

  function tap() {
    started = true;
    if (!enabled || document.hidden) return;
    playMusic();
    click ??= makeAudio('click.mp3', .36);
    try { click.currentTime = 0; } catch { /* The first click can still play while loading. */ }
    tryPlay(click);
  }

  function setEnabled(value) {
    enabled = Boolean(value);
    try {
      window.sessionStorage.setItem(preferenceKey, enabled ? 'on' : 'muted');
    } catch { /* The control still applies to the current page. */ }
    if (enabled) tap();
    else pauseSound();
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) pauseSound();
    else playMusic();
  });
  window.addEventListener('pagehide', pauseSound);
  window.addEventListener('pageshow', playMusic);

  window.agentQuizAudio = { get enabled() { return enabled; }, setEnabled, tap };
})();
