// Full-screen photo viewer. Without JavaScript the links simply open the photo.
const links = [...document.querySelectorAll('.gallery a')];
const viewer = document.querySelector('.viewer');
const img = viewer.querySelector('img');
let current = 0;

function show(i) {
  current = (i + links.length) % links.length;
  const link = links[current];
  img.src = link.href;
  img.alt = link.querySelector('img').alt;
  viewer.querySelector('[data-text]').textContent = link.dataset.caption;
  viewer.querySelector('[data-count]').textContent = `${current + 1} / ${links.length}`;
  new Image().src = links[(current + 1) % links.length].href;
}

links.forEach((link, i) => link.addEventListener('click', (e) => {
  if (e.metaKey || e.ctrlKey || e.shiftKey) return;
  e.preventDefault();
  show(i);
  viewer.showModal();
  document.documentElement.style.overflow = 'hidden';
}));

viewer.addEventListener('click', (e) => {
  if (e.target.dataset.go) show(current + Number(e.target.dataset.go));
  if ('close' in e.target.dataset) viewer.close();
});
viewer.addEventListener('close', () => {
  document.documentElement.style.overflow = '';
  links[current].focus();
});
viewer.addEventListener('keydown', (e) => {
  if (e.key === 'ArrowLeft') show(current - 1);
  if (e.key === 'ArrowRight') show(current + 1);
});

let startX = null;
viewer.addEventListener('touchstart', (e) => { startX = e.touches.length === 1 ? e.touches[0].clientX : null; }, { passive: true });
viewer.addEventListener('touchend', (e) => {
  if (startX === null || (window.visualViewport && visualViewport.scale > 1)) return;
  const dx = e.changedTouches[0].clientX - startX;
  if (Math.abs(dx) > 50) show(current + (dx < 0 ? 1 : -1));
});
