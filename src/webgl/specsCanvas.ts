// Interactive 3D Rotating Architectural Wireframe & Double-Wall Cross-Section of Material Flask
export function initSpecsCanvas(canvas: HTMLCanvasElement | null): () => void {
  if (!canvas) return () => {};
  const ctx = canvas.getContext('2d');
  if (!ctx) return () => {};

  const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let angle = 0;
  const targetSpeed = 0.008;
  let hoverBoost = 0;
  let rafId = 0;

  const resize = () => {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.floor(canvas.clientWidth * dpr);
    const h = Math.floor(canvas.clientHeight * dpr);
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
  };

  const onEnter = () => {
    hoverBoost = 0.018;
  };
  const onLeave = () => {
    hoverBoost = 0;
  };

  const parent = canvas.parentElement;
  parent?.addEventListener('pointerenter', onEnter);
  parent?.addEventListener('pointerleave', onLeave);
  window.addEventListener('resize', resize, { passive: true });
  resize();

  const draw = () => {
    resize();
    const w = canvas.width;
    const h = canvas.height;
    ctx.clearRect(0, 0, w, h);

    const isDark = document.documentElement.getAttribute('data-theme') !== 'light';
    const strokeMain = isDark
      ? 'rgba(239, 243, 241, 0.28)'
      : 'rgba(17, 22, 20, 0.24)';
    const strokeAccent = isDark
      ? 'rgba(82, 122, 90, 0.85)'
      : 'rgba(61, 87, 64, 0.85)';

    const cx = w * 0.68;
    const cy = h * 0.44;
    const radius = Math.min(w, h) * 0.34;
    const tilt = 0.68;

    if (!prefersReduced) {
      angle += targetSpeed + hoverBoost;
    }

    const lineBase = Math.max(1.2, w / 420);
    ctx.lineWidth = lineBase;

    const wheelRings = [
      { r: 1.0, width: 0.22, accent: false },
      { r: 0.84, width: 0.2, accent: false },
      { r: 0.72, width: 0.16, accent: false },
      { r: 0.46, width: 0.06, accent: true },
      { r: 0.28, width: 0.06, accent: true },
      { r: 0.14, width: 0.18, accent: false },
    ];

    const sinA = Math.sin(angle * 0.55);
    const cosA = Math.cos(angle * 0.55);
    const depthTilt = 0.36 + 0.18 * sinA;

    const project = (x: number, y: number, z: number) => {
      const rx = x * cosA - z * sinA;
      const rz = x * sinA + z * cosA;
      return {
        px: cx + rx * radius,
        py: cy + y * radius * tilt + rz * radius * depthTilt,
      };
    };

    // Draw tire & brake rotor rings
    for (const ring of wheelRings) {
      const segs = 48;
      for (const side of [-ring.width, ring.width]) {
        ctx.beginPath();
        ctx.strokeStyle = ring.accent ? strokeAccent : strokeMain;
        ctx.lineWidth = ring.accent ? lineBase * 1.15 : lineBase;
        for (let s = 0; s <= segs; s++) {
          const theta = (s / segs) * Math.PI * 2;
          const pt = project(
            Math.cos(theta) * ring.r,
            Math.sin(theta) * ring.r,
            side
          );
          if (s === 0) ctx.moveTo(pt.px, pt.py);
          else ctx.lineTo(pt.px, pt.py);
        }
        ctx.stroke();
      }
    }

    // Draw 10 sport Y-spokes rotating with wheel spin
    const spokes = 10;
    for (let i = 0; i < spokes; i++) {
      const spin = angle * 1.4 + (i * Math.PI * 2) / spokes;
      const inner = project(Math.cos(spin) * 0.14, Math.sin(spin) * 0.14, 0);
      const mid = project(Math.cos(spin + 0.08) * 0.48, Math.sin(spin + 0.08) * 0.48, 0);
      const outer = project(Math.cos(spin) * 0.72, Math.sin(spin) * 0.72, 0);

      ctx.beginPath();
      ctx.strokeStyle = i % 2 === 0 ? strokeAccent : strokeMain;
      ctx.moveTo(inner.px, inner.py);
      ctx.lineTo(mid.px, mid.py);
      ctx.lineTo(outer.px, outer.py);
      ctx.stroke();
    }

    // Cross-tire tread ribs
    const treads = 24;
    for (let t = 0; t < treads; t++) {
      const th = angle * 1.4 + (t * Math.PI * 2) / treads;
      const a = project(Math.cos(th) * 1.0, Math.sin(th) * 1.0, -0.22);
      const b = project(Math.cos(th) * 1.0, Math.sin(th) * 1.0, 0.22);
      ctx.beginPath();
      ctx.strokeStyle = strokeMain;
      ctx.moveTo(a.px, a.py);
      ctx.lineTo(b.px, b.py);
      ctx.stroke();
    }

    if (!prefersReduced) {
      rafId = requestAnimationFrame(draw);
    }
  };

  rafId = requestAnimationFrame(draw);

  return () => {
    cancelAnimationFrame(rafId);
    parent?.removeEventListener('pointerenter', onEnter);
    parent?.removeEventListener('pointerleave', onLeave);
    window.removeEventListener('resize', resize);
  };
}
