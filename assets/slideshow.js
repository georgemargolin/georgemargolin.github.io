// Inline photo slideshow with autoplay, thumbnails and full screen.
// Without JavaScript the thumbnails simply open the photos.
const SECONDS = 4;

const shows = [...document.querySelectorAll('.slideshow')].map((root) => {
  const stage = root.querySelector('.stage');
  const strip = root.querySelector('.strip');
  const links = [...strip.querySelectorAll('a')];
  const img = stage.querySelector('img');
  const playButton = stage.querySelector('[data-play]');
  const fullButton = stage.querySelector('[data-full]');
  let current = 0;
  let playing = false;
  let timer;

  const wrap = (i) => (i + links.length) % links.length;

  function schedule() {
    clearTimeout(timer);
    if (playing) timer = setTimeout(() => (document.hidden ? schedule() : show(current + 1)), SECONDS * 1000);
  }

  function show(i) {
    links[current].removeAttribute('aria-current');
    current = wrap(i);
    const link = links[current];
    link.setAttribute('aria-current', 'true');
    clearTimeout(timer);
    img.src = link.href;
    img.alt = link.dataset.caption || `Photo ${current + 1}`;
    stage.querySelector('[data-text]').textContent = link.dataset.caption;
    stage.querySelector('[data-count]').textContent = `${current + 1} / ${links.length}`;
    // Scroll only the strip, never the page.
    strip.scrollLeft = link.offsetLeft - strip.clientWidth / 2 + link.offsetWidth / 2;
    new Image().src = links[wrap(current + 1)].href;
  }
  // Wait for each photo to arrive before counting down to the next one.
  img.addEventListener('load', schedule);
  img.addEventListener('error', schedule);

  function play(on) {
    if (on) for (const other of shows) if (other.root !== root) other.play(false);
    playing = on;
    playButton.textContent = on ? 'Pause' : 'Play';
    if (on) show(current + 1); else clearTimeout(timer);
  }

  function fullScreen(on) {
    stage.close();
    if (on) stage.showModal(); else stage.setAttribute('open', '');
    document.documentElement.style.overflow = on ? 'hidden' : '';
    fullButton.textContent = on ? 'Close' : 'Full screen';
    fullButton.focus({ preventScroll: true });
  }

  links.forEach((link, i) => link.addEventListener('click', (e) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey) return;
    e.preventDefault();
    show(i);
  }));
  stage.addEventListener('click', (e) => { if (e.target.dataset.go) show(current + Number(e.target.dataset.go)); });
  playButton.addEventListener('click', () => play(!playing));
  fullButton.addEventListener('click', () => fullScreen(!stage.matches(':modal')));
  stage.addEventListener('cancel', (e) => { e.preventDefault(); fullScreen(false); });
  let startX = null;
  stage.addEventListener('touchstart', (e) => { startX = e.touches.length === 1 ? e.touches[0].clientX : null; }, { passive: true });
  stage.addEventListener('touchend', (e) => {
    if (startX === null || (window.visualViewport && visualViewport.scale > 1)) return;
    const dx = e.changedTouches[0].clientX - startX;
    if (Math.abs(dx) > 50) show(current + (dx < 0 ? 1 : -1));
  });

  return { root, stage, play, step: (by) => show(current + by) };
});

// The arrow keys move the full screen slideshow, or the one in the middle of the window.
document.addEventListener('keydown', (e) => {
  if (e.metaKey || e.ctrlKey || e.altKey || !['ArrowLeft', 'ArrowRight'].includes(e.key)) return;
  const middle = innerHeight / 2;
  const inMiddle = ({ root }) => root.getBoundingClientRect().top <= middle && root.getBoundingClientRect().bottom >= middle;
  const active = shows.find((s) => s.stage.matches(':modal')) || shows.find(inMiddle) || (shows.length === 1 && shows[0]);
  if (active) active.step(e.key === 'ArrowLeft' ? -1 : 1);
});
