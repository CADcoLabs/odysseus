// Proton particles that give the same picture for any second t (the window.film rule: every frame from t alone).
// Proton (vendor/proton/proton.web.min.js, MIT) moves particles by the wall clock and Math.random; this wrapper runs it on a
// fixed step with a seeded random, and replays from 0 whenever a frame is asked out of order, so render, preview and a cold
// seek all draw the same frame. Use:
//   <script src="proton.web.min.js"></script><script src="particles.js"></script>
//   const sparks = Particles((proton, Proton, canvas) => {
//     const e = new Proton.Emitter(); e.rate = new Proton.Rate(new Proton.Span(4, 8), 0.05);
//     e.addInitialize(new Proton.Radius(2, 5)); e.addInitialize(new Proton.Life(0.6, 1.2));
//     e.addInitialize(new Proton.Velocity(new Proton.Span(2, 4), new Proton.Span(0, 40, true), 'polar'));
//     e.addBehaviour(new Proton.Color('#ffd27a', '#ff4a1c')); e.addBehaviour(new Proton.Alpha(1, 0));
//     e.p.x = canvas.width / 2; e.p.y = canvas.height * 0.7; e.emit(); proton.addEmitter(e);
//     proton.addRenderer(new Proton.CanvasRenderer(canvas));
//   }, { width: 1920, height: 1080, seed: 7, fps: 60 });
//   draw(t) { ...the frame...; ctx.drawImage(sparks.at(t), 0, 0); }
// The particles draw on their own canvas (Proton's renderer clears the whole canvas each step), laid over the frame.
// Emitters that should start or stop at a time do so from t inside build: read sparks.time (seconds since 0) in a behaviour,
// or make one Particles per burst and call it only while its burst is on screen.
(function () {
  function rng(seed) { let a = seed >>> 0; return function () { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  window.Particles = function (build, o) {
    o = o || {};
    const step = 1 / (o.fps || 60), seed = o.seed == null ? 1 : o.seed;
    const canvas = document.createElement('canvas'); canvas.width = o.width || 1920; canvas.height = o.height || 1080;
    let proton = null, done = -1, rand = null;
    const api = { canvas, time: 0, get proton() { return proton; }, at };
    function seeded(fn) { const m = Math.random; Math.random = rand; try { return fn(); } finally { Math.random = m; } }
    function reset() {
      if (proton) { try { proton.destroy(); } catch (e) {} }
      rand = rng(seed); proton = new window.Proton(); canvas.getContext('2d').clearRect(0, 0, canvas.width, canvas.height);
      api.time = 0; seeded(() => build(proton, window.Proton, canvas)); done = 0;
    }
    function tick() { api.time = (done + 1) * step; proton.dispatchEvent(window.Proton.PROTON_UPDATE); proton.emittersUpdate(step); proton.dispatchEvent(window.Proton.PROTON_UPDATE_AFTER); done++; }
    // the picture at t: replay from 0 unless t is ahead of the last frame drawn, then step to it; the last step draws
    function at(t) {
      const n = Math.max(0, Math.round(t / step));
      if (!proton || n < done) reset(); // the same step asked again (blur sub-samples) is drawn as it is
      seeded(() => { while (done < n) tick(); });
      return canvas;
    }
    return api;
  };
})();
