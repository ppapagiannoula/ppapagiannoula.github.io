// Standalone pages share the same opt-in preference as Angular.
window.playPortfolioEffect = (name) => {
  try {
    if (localStorage.getItem('portfolio-sound') !== 'on') return;
    const audio = new Audio('/assets/sounds/' + name + '.mp3');
    audio.volume = 0.35;
    void audio.play().catch(() => { /* Autoplay may be blocked. */ });
  } catch { /* Sound is optional. */ }
};
