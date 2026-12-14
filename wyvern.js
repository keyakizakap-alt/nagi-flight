(() => {
  const sheet = new Image();
  sheet.src = 'wyvern.png';
  const layer = document.getElementById('wyvern');
  const ctx = layer.getContext('2d');
  const controls = window.flightControls;
  const resize = () => {
    const density = Math.min(2, window.devicePixelRatio);
    layer.width = Math.round(innerWidth * density);
    layer.height = Math.round(innerHeight * density);
  };
  resize();
  window.addEventListener('resize', resize);
  // The joints are at the two inner claws, level with the shoulder blades.
  function wing(side, phase, strength) {
    const stroke = Math.sin(phase) * strength;
    const flex = Math.sin(phase - 0.65) * strength;
    ctx.save();
    ctx.translate(side * 62, 0);
    ctx.rotate(side * (0.18 - stroke * 0.36));
    ctx.scale(1 - 0.06 * stroke * stroke, 0.51 + flex * 0.055);
    const sourceX = side < 0 ? 0 : 928;
    ctx.drawImage(sheet, sourceX, 0, 608, 760, side < 0 ? -558 : -50, -374, 608, 760);
    ctx.restore();
  }
  controls.paint = function (seconds, flying, bank, pitch) {
    if (!sheet.naturalWidth) return false;
    const w = layer.width;
    const h = layer.height;
    const size = Math.min(w * 0.81, h * 1.05) / 1240;
    const phase = seconds * 5.4;
    const strength = flying ? 1 : 0.15;
    ctx.clearRect(0, 0, w, h);
    ctx.save();
    ctx.translate(w / 2, h * (w < h ? 0.57 : 0.62) + size * strength * Math.cos(phase) * 14);
    ctx.rotate(-bank * 0.82);
    ctx.scale(size, size);
    wing(-1, phase, strength);
    wing(1, phase, strength);
    ctx.scale(0.8, 0.52 + pitch * 0.18);
    ctx.drawImage(sheet, 608, 0, 320, 1024, -160, -374, 320, 1024);
    ctx.restore();
    return true;
  };
})();
