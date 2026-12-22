const toggle = document.querySelector('.menu-toggle');
const navigation = document.querySelector('#navigation');
const openLabel = toggle.getAttribute('aria-label');
toggle.addEventListener('click', () => {
  const open = toggle.getAttribute('aria-expanded') !== 'true';
  toggle.setAttribute('aria-expanded', String(open));
  toggle.setAttribute('aria-label', open ? toggle.dataset.close : openLabel);
  navigation.classList.toggle('open', open);
  if (open) navigation.querySelector('a').focus({ preventScroll: true });
});
document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && toggle.getAttribute('aria-expanded') === 'true') {
    toggle.click();
    toggle.focus();
  }
});

const player = document.querySelector('.player');
if (player) {
  const film = player.querySelector('video');
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const previews = new Map();

  function sync(video) {
    const state = previews.get(video);
    const active = state.visible && !document.hidden && !player.open;
    if (active && (state.manual ?? !reducedMotion.matches)) {
      video.play().catch(() => { /* The play button remains available. */ });
    } else {
      video.pause();
    }
  }
  const syncAll = () => previews.forEach((_, video) => sync(video));
  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      previews.get(entry.target).visible = entry.intersectionRatio >= 0.25;
      sync(entry.target);
    }
  }, { threshold: 0.25 });

  document.querySelectorAll('.film-preview').forEach(box => {
    const video = box.querySelector('video');
    const togglePreview = box.querySelector('button');
    const state = { visible: false, manual: null };
    previews.set(video, state);
    function updateButton() {
      const label = video.paused ? togglePreview.dataset.play : togglePreview.dataset.pause;
      togglePreview.setAttribute('aria-label', label);
      togglePreview.title = label;
      togglePreview.classList.toggle('playing', !video.paused);
    }
    togglePreview.hidden = false;
    updateButton();
    video.addEventListener('play', updateButton);
    video.addEventListener('pause', updateButton);
    togglePreview.addEventListener('click', () => {
      state.manual = video.paused;
      sync(video);
    });
    observer.observe(video);
  });
  document.addEventListener('visibilitychange', syncAll);
  reducedMotion.addEventListener('change', syncAll);

  document.querySelectorAll('.watch').forEach(link => {
    link.addEventListener('click', event => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || !player.showModal) return;
      event.preventDefault();
      const card = link.closest('.film');
      player.querySelector('h2').textContent = card.querySelector('h2').textContent;
      film.poster = card.querySelector('video').poster;
      film.src = link.href;
      player.showModal();
      syncAll();
      film.play().catch(() => { /* Native controls allow manual playback. */ });
    });
  });
  player.addEventListener('close', () => {
    film.pause();
    film.removeAttribute('src');
    film.load();
    syncAll();
  });
}
