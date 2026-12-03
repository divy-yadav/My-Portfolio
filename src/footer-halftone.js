// HalftoneWordmarkFooter interaction adapted to the site's SVG lettering.
const canvas = document.querySelector(".footer-halftone");
const ctx = canvas.getContext("2d");
if (ctx) initialize();

function initialize() {
  const mark = canvas.parentElement;
  const svg = mark.querySelector("svg");
  const text = svg.querySelector("text");
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  const hoverRadius = 105;
  let dots = [], pointer = null, ripple = null;
  let visible = false, frame = 0, previousTime = 0;

  function rebuild() {
    const { width, height } = svg.getBoundingClientRect();
    if (!width || !height) return;
    const ratio = Math.min(devicePixelRatio, 2);
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);

    const mask = document.createElement("canvas");
    mask.width = Math.ceil(width);
    mask.height = Math.ceil(height);
    const ink = mask.getContext("2d");
    const scale = width / svg.viewBox.baseVal.width;
    const style = getComputedStyle(text);
    ink.scale(scale, height / svg.viewBox.baseVal.height);
    ink.font = `${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
    ink.letterSpacing = style.letterSpacing;
    ink.fillText(text.textContent, text.x.baseVal[0].value, text.y.baseVal[0].value);
    const pixels = ink.getImageData(0, 0, mask.width, mask.height).data;
    const gap = Math.max(2, Math.min(7, 6 * scale));
    dots = [];
    for (let y = gap / 2; y < height; y += gap) {
      for (let x = gap / 2; x < width; x += gap) {
        let coverage = 0;
        for (const dy of [-.25, .25]) {
          for (const dx of [-.25, .25]) {
            const row = Math.min(mask.height - 1, Math.floor(y + dy * gap));
            const col = Math.min(mask.width - 1, Math.floor(x + dx * gap));
            coverage += pixels[4 * (row * mask.width + col) + 3] / 1020;
          }
        }
        if (coverage > .05) dots.push({ x, y, dx: 0, dy: 0, vx: 0, vy: 0, radius: gap * .52 * Math.sqrt(coverage) });
      }
    }
    pointer = ripple = null;
    draw(performance.now());
    mark.classList.toggle("has-halftone", dots.length > 0);
  }

  function draw(now) {
    const step = Math.min(1.5, Math.max(.1, (now - previousTime) / (1000 / 60)));
    previousTime = now;
    // The backing bitmap is measured in device pixels, even when Chrome is zoomed out.
    ctx.save();
    ctx.resetTransform();
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.restore();
    let moving = false;
    if (ripple && now - ripple.time > 900) ripple = null;
    for (const dot of dots) {
      let fx = 0, fy = 0;
      if (pointer) {
        const x = dot.x + dot.dx - pointer.x, y = dot.y + dot.dy - pointer.y;
        const dist = Math.hypot(x, y);
        const push = 2.6 * Math.max(0, 1 - dist / hoverRadius) / (dist || 1);
        fx += x * push;
        fy += y * push;
      }
      if (ripple) {
        const age = now - ripple.time;
        const x = dot.x - ripple.x, y = dot.y - ripple.y, dist = Math.hypot(x, y);
        const band = Math.max(0, 1 - Math.abs(dist - age * .9) / 26);
        const push = 3.2 * band * (1 - age / 900) / (dist || 1);
        fx += x * push;
        fy += y * push;
      }
      dot.vx = (dot.vx + (fx - .05 * dot.dx) * step) * (.84 ** step);
      dot.vy = (dot.vy + (fy - .05 * dot.dy) * step) * (.84 ** step);
      dot.dx += dot.vx * step;
      dot.dy += dot.vy * step;
      moving ||= Math.abs(dot.vx) + Math.abs(dot.vy) > .01;
      const warmth = Math.min(1, Math.hypot(dot.dx, dot.dy) / 28);
      ctx.fillStyle = warmth < .01 ? "#fff" : `rgb(255 ${255 - 95 * warmth} ${255 - 85 * warmth})`;
      ctx.beginPath();
      ctx.arc(dot.x + dot.dx, dot.y + dot.dy, dot.radius, 0, Math.PI * 2);
      ctx.fill();
    }
    return moving || ripple;
  }

  function wake() {
    if (!visible || frame || motion.matches) return;
    frame = requestAnimationFrame(now => {
      frame = 0;
      if (draw(now)) wake();
    });
  }
  function local(event) {
    const rect = canvas.getBoundingClientRect();
    return { x: event.clientX - rect.left, y: event.clientY - rect.top };
  }
  canvas.addEventListener("pointermove", event => {
    if (motion.matches || event.pointerType === "touch") return;
    pointer = local(event);
    wake();
  });
  canvas.addEventListener("pointerleave", () => { pointer = null; wake(); });
  canvas.addEventListener("pointerdown", event => {
    if (motion.matches) return;
    ripple = { ...local(event), time: performance.now() };
    wake();
  });
  motion.addEventListener("change", rebuild);
  new ResizeObserver(rebuild).observe(svg);
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    if (visible) wake();
    else pointer = ripple = null;
  }).observe(canvas);
  document.fonts.ready.then(rebuild);
}
