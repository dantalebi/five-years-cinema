function controls() {
  const root = document.documentElement;
  const lamp = document.querySelector('.lamp');
  const plates = [...document.querySelectorAll('.plate')];
  const dialog = document.querySelector('#programme dialog');
  const screen = dialog.querySelector('img');
  function palette(dark) {
    root.dataset.palette = dark ? 'dark' : 'light';
    lamp.setAttribute('aria-pressed', String(dark));
  }
  palette(matchMedia('(prefers-color-scheme: dark)').matches);
  lamp.onclick = () => palette(root.dataset.palette !== 'dark');

  let current = 0;
  function show(index) {
    current = (index + plates.length) % plates.length;
    const plate = plates[current];
    const original = plate.querySelector('img');
    screen.alt = original.alt;
    screen.src = original.src;
    dialog.querySelector('.strip span').textContent = plate.querySelector('.credit').textContent;
    if (!dialog.open) dialog.showModal();
  }
  plates.forEach((plate, i) => {
    plate.querySelector('.expand').onclick = () => show(i);
  });
  dialog.querySelectorAll('.strip button').forEach((button, i) => {
    button.onclick = () => show(current + (i ? 1 : -1));
  });
  dialog.onkeydown = e => {
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
      e.preventDefault();
      show(current + (e.key === 'ArrowRight' ? 1 : -1));
    }
  };
}
module.exports = controls;
