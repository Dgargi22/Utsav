// Drives engine.step() from requestAnimationFrame. Replaceable by a Web Worker runner later.
export function createRealtimeRunner(engine) {
  let raf = 0;
  let last = 0;
  const tick = (t) => {
    const dt = Math.min(0.1, (t - last) / 1000);
    last = t;
    engine.step(dt);
    raf = requestAnimationFrame(tick);
  };
  return {
    start() { if (!raf) { last = performance.now(); raf = requestAnimationFrame(tick); } },
    stop() { cancelAnimationFrame(raf); raf = 0; },
  };
}
