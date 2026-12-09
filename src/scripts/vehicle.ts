
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const isDesktop = () => matchMedia('(min-width: 1024px)').matches;
const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const smooth = (x: number) => x * x * (3 - 2 * x);
const frameCache: HTMLImageElement[] = [];

function init(sec: HTMLElement) {
  const mode = sec.dataset.mode || 'v1';
  const track = sec.querySelector<HTMLElement>('.veh-track')!;
  const stage = sec.querySelector<HTMLElement>('.veh-stage')!;
  const cam = sec.querySelector<HTMLElement>('.veh-cam')!;

  // ---------- 360° turntable ----------
  const cv = sec.querySelector<HTMLCanvasElement>('.veh-tt')!;
  const N = +cv.dataset.frames!, src = cv.dataset.src!, ctx = cv.getContext('2d')!;
  const imgs = frameCache;
  let cur = 0, target = 0, drag = false, lx = 0, resumeAt = 0, visible = false;
  let sx0 = 0, sy0 = 0, moved = 0;
  // V1: the stage you are looking at stays lit, the rest of the rocket dims (fractions of the rocket image, top = 0)
  const BANDS: Record<number, [number, number]> = { 1: [.66, .97], 2: [.44, .66], 3: [.17, .44], 4: [.03, .17] };
  let hlK = 0, hlA = .5, hlB = .5;
  const applyHL = (c: HTMLCanvasElement, x: CanvasRenderingContext2D) => {
    if (hlK < .005) return;
    const H = c.height, st = (v: number) => clamp(v / H), a = hlA * H, b = hlB * H, sft = H * .05, dim = `rgba(0,0,0,${(.6 * hlK).toFixed(3)})`, lit = `rgba(255,255,255,${(.08 * hlK).toFixed(3)})`;
    x.save(); x.globalCompositeOperation = 'source-atop';
    const g = x.createLinearGradient(0, 0, 0, H); // one fill: dim above / below the stage, the stage itself gets a faint neutral white lift (no colour cast)
    g.addColorStop(0, dim); g.addColorStop(st(a - sft), dim); g.addColorStop(st(a + sft), lit); g.addColorStop(st(b - sft), lit); g.addColorStop(st(b + sft), dim); g.addColorStop(1, dim);
    x.fillStyle = g; x.fillRect(0, 0, c.width, H);
    x.restore();
  };
  sec.dataset.hint = '1'; const dismissHint = () => { if (sec.dataset.hint === '1') sec.dataset.hint = '0'; };
  cv.width = 400; cv.height = 3000;
  const ok = (im?: HTMLImageElement) => !!im && im.complete && im.naturalWidth > 0;
  const wrapI = (v: number) => ((v % N) + N) % N;
  const draw = (pos: number) => {
    const i = Math.floor(pos), f = pos - i, A = imgs[i % N], B = imgs[(i + 1) % N];
    if (!ok(A)) return;
    ctx.clearRect(0, 0, cv.width, cv.height); ctx.globalAlpha = 1; ctx.drawImage(A, 0, 0, cv.width, cv.height);
    if (f > .001 && ok(B)) { ctx.globalAlpha = f; ctx.drawImage(B, 0, 0, cv.width, cv.height); ctx.globalAlpha = 1; }
    applyHL(cv, ctx);
  };
  if (!imgs.length) for (let i = 0; i < N; i++) { const im = new Image(); im.src = `${src}${String(i).padStart(4, '0')}.png`; imgs.push(im); }
  imgs[0].addEventListener('load', () => draw(0)); draw(0);
  stage.addEventListener('pointerdown', e => { if ((e.target as HTMLElement).closest('.hot,.bp-meta')) return; drag = true; dismissHint(); sx0 = e.clientX; sy0 = e.clientY; moved = 0; lx = e.clientX; stage.setPointerCapture(e.pointerId); stage.style.cursor = 'grabbing'; });
  stage.addEventListener('pointermove', e => { if (!drag) return; moved = Math.max(moved, Math.hypot(e.clientX - sx0, e.clientY - sy0)); target -= (e.clientX - lx) * .4; lx = e.clientX; });
  const up = (e: Event) => { const was = drag; drag = false; stage.style.cursor = 'grab'; resumeAt = performance.now() + 1500; if (was && e.type === 'pointerup' && moved < 6 && active > 0) goStep(0); }; // a plain tap on the empty stage closes the open stage card
  stage.addEventListener('pointerup', up); stage.addEventListener('pointercancel', up);
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; }).observe(sec);

  // ---------- camera: climb the rocket (keyframes bottom -> top) ----------
  // f = focus point along the rocket image (0 top … 1 bottom), s = zoom
  const KF = [{ f: .5, s: 1 }, { f: .84, s: 2.6 }, { f: .55, s: 2.3 }, { f: .31, s: 2.5 }, { f: .08, s: 2.8 }, { f: .5, s: 1 }]; // last = exit: glide back to the full view before the section un-pins
  const SEG = 5;
  let camT = 0, tgtT = 0, active = -1;
  let jumpUntil = 0, hand = 0, clearCache = 0, frameN = 0, lastT = 0, calmUntil = 0;
  let jumpTo = -1, cf = .5, cs = 1; // jumpTo: entering a stage or leaving to Overview blends the camera straight to the target, never through the stages in between
  const mapScroll = () => {
    const r = track.getBoundingClientRect(), max = track.offsetHeight - innerHeight;
    const t = clamp(-r.top / max) * SEG, i = Math.min(SEG - 1, Math.floor(t)), fr = t - i;
    return i + smooth(clamp((fr - .22) / .56)); // hold at every stage, glide between
  };

  // ---------- panels, tabs, scramble ----------
  const panels = [...sec.querySelectorAll<HTMLElement>('.veh-panel, .veh-card')];
  const sticky = sec.querySelector<HTMLElement>('.veh-sticky')!;
  const hots = [...sec.querySelectorAll<HTMLElement>('.hot')];
  const k: number[] = panels.map(() => 0);
  const rightCol = sec.querySelector<HTMLElement>('.veh-right')!;
  const poi = sec.querySelector<HTMLElement>('.veh-poi'), glow = sec.querySelector<HTMLElement>('.veh-glow');
  const linkPath = sec.querySelector<SVGPathElement>('.veh-link path');
  const linkDot = sec.querySelector<SVGRectElement>('.veh-link rect');
  const frameEl = sec.querySelector<HTMLElement>('.veh-frame'); let best2 = -1, bestK2 = 0;
  const bA = sec.querySelector<SVGPathElement>('.vb-a'), bB = sec.querySelector<SVGPathElement>('.vb-b');
  const setActive = (n: number) => {
    if (n === active) return; active = n;
    panels.forEach(p => p.classList.toggle('on', +p.dataset.step! === n));
    hots.forEach(h => h.classList.toggle('is-active', +h.dataset.goto! === n));
    syncSeg();
    sec.querySelectorAll<HTMLButtonElement>('[data-step-nav]').forEach(b => { const t = n + +b.dataset.stepNav!; b.disabled = t < 1 || t > 4; });
    sec.dataset.open = n > 0 ? '1' : '';
    if (n > 0) dismissHint();
  };
  sec.querySelectorAll<HTMLElement>('[data-step-nav]').forEach(b => b.addEventListener('click', e => { e.stopPropagation(); const t = active + +b.dataset.stepNav!; if (t >= 1 && t <= 4) goStep(t); }));
  addEventListener('resize', () => sec.querySelectorAll<HTMLElement>('.veh-photo').forEach(p => { p.style.height = ''; p.style.aspectRatio = ''; }));
  const goStep = (k: number) => {
    jumpTo = k; jumpUntil = performance.now() + 3800; hand = 0;
    const lenis = (window as any).__lenis;
    const max = track.offsetHeight - innerHeight, top = track.getBoundingClientRect().top + scrollY;
    const y = top + (k / SEG) * max;
    lenis ? lenis.scrollTo(y, { duration: 1.6 }) : scrollTo({ top: y, behavior: 'smooth' });
  };
  // mobile: swipe the bottom sheet left/right to jump between stages
  panels.forEach(p => {
    if (+p.dataset.step! === 0) return;
    let sx = 0;
    p.addEventListener('touchstart', e => { sx = e.touches[0].clientX; }, { passive: true });
    p.addEventListener('touchend', e => {
      if (isDesktop()) return;
      const dx = e.changedTouches[0].clientX - sx; if (Math.abs(dx) < 50) return;
      const n = active + (dx < 0 ? 1 : -1); if (n >= 1 && n <= 4) goStep(n);
    });
  });
  // Overview / Exterior / Cutaway: one segmented control (Overview = zoomed-out data view, Exterior = explore stages, Cutaway = blueprint overlay)
  let viewMode = 'Exterior';
  const segBtns = [...sec.querySelectorAll<HTMLElement>('[data-view]')];
  function syncSeg() {
    const cur = viewMode === 'Cutaway' ? 'Cutaway' : (active > 0 ? 'Exterior' : 'Overview');
    segBtns.forEach(b => b.setAttribute('aria-pressed', String(b.dataset.view === cur)));
  }
  segBtns.forEach(b => b.addEventListener('click', () => {
    const v = b.dataset.view!;
    if (v === 'Overview') { viewMode = 'Exterior'; goStep(0); }
    else if (v === 'Exterior') { viewMode = 'Exterior'; if (active <= 0) goStep(1); }
    else viewMode = 'Cutaway';
    sec.setAttribute('data-view-mode', viewMode); syncSeg();
  }));
  sec.querySelectorAll<HTMLElement>('[data-goto]').forEach(b => b.addEventListener('click', () => { const n = +b.dataset.goto!; if (n > 0 && viewMode === 'Cutaway') { viewMode = 'Exterior'; sec.setAttribute('data-view-mode', viewMode); syncSeg(); } goStep(b.classList.contains('hot') && n === active ? 0 : n); }));

  // ---------- starfield: calm, layered, parallax tied to the climb (no streaks) ----------
  const sc = sec.querySelector<HTMLCanvasElement>('.veh-stars')!, sx = sc.getContext('2d')!;
  const horizon = sec.querySelector<HTMLElement>('.veh-horizon');
  // three depth layers (far / mid / near); `h` = altitude threshold: higher up, more stars appear
  type Star = { x: number; y: number; z: number; p: number; r: number; a: number; par: number; tw: boolean; g: boolean; h: number };
  const layer = (n: number, z: number, r: number, a: number, par: number, tw: number, g: number): Star[] =>
    Array.from({ length: n }, () => ({ x: Math.random(), y: Math.random(), z, p: Math.random() * 6.28, r, a, par, tw: Math.random() < tw, g: Math.random() < g, h: Math.random() }));
  const stars: Star[] = [...layer(140, .2, 1, .26, .08, 0, 0), ...layer(52, .55, 1, .55, .2, .12, 0), ...layer(16, .9, 2, .9, .38, .5, .18)];
  const streaksOn = new URLSearchParams(location.search).get('streaks') !== '0'; // test: ?streaks=0 turns the speed streaks off
  let vel = 0;
  let W = 0, H = 0, dpr = 1, mx = 0, smx = 0;
  const resize = () => { dpr = Math.min(2, devicePixelRatio || 1); const r = sc.getBoundingClientRect(); W = r.width; H = r.height; sc.width = W * dpr; sc.height = H * dpr; };
  new ResizeObserver(resize).observe(sc); resize();
  addEventListener('pointermove', e => { mx = e.clientX / innerWidth - .5; }, { passive: true });
  const drawStars = (t: number, climb: number, v = 0) => {
    smx += (mx - smx) * .04;
    sx.setTransform(dpr, 0, 0, dpr, 0, 0); sx.clearRect(0, 0, W, H);
    const alt = Math.min(1, climb / 4); // 0 on the ground → 1 in orbit
    for (const s of stars) {
      // altitude fade-in: low down only the brightest few, in orbit the full field
      const vis = Math.max(0, Math.min(1, (alt * 1.3 + .3 - s.h) * 3.5)); if (vis <= 0) continue;
      const yy = s.y * H + climb * H * s.par + (reduce ? 0 : t * .003 * s.z);
      const y = ((yy % H) + H) % H, x = s.x * W + smx * 24 * s.z;
      const tw = s.tw && !reduce ? .78 + .22 * Math.sin(t * .0004 + s.p) : 1; // gentle, slow breathing
      sx.globalAlpha = s.a * tw * vis;
      sx.fillStyle = s.g ? '#D0DF00' : '#fff';
      const len = streaksOn && !reduce ? Math.min(16, v * 1.2) * s.z : 0; // trail above the star while scrolling fast
      const rad = s.z < .3 ? .55 : s.z < .7 ? .75 : 1.15;
      sx.beginPath(); sx.arc(x, y, rad, 0, 6.2832); sx.fill(); // sub-pixel, anti-aliased: no pixel snapping, no jitter
      if (len > 1) sx.fillRect(x - rad, y - len, rad * 2, len);
    }
    sx.globalAlpha = 1;
  };

  // ---------- main loop ----------
  addEventListener('wheel', () => { jumpTo = -1; }, { passive: true }); addEventListener('touchstart', () => { jumpTo = -1; }, { passive: true });
  addEventListener('keydown', e => { if (e.key === 'Escape' && viewMode === 'Cutaway' && visible) { sec.querySelector<HTMLElement>('[data-view="Overview"]')?.click(); return; } if (e.key === 'Escape' && active > 0 && visible && !document.querySelector('.mega:not(.hidden)')) goStep(0); }); // Esc closes the open stage card
  // X on the dimensions card leaves Cutaway and returns to Overview
  sec.querySelectorAll<HTMLElement>('[data-bp-close]').forEach(b => b.addEventListener('click', e => { e.stopPropagation(); sec.querySelector<HTMLElement>('[data-view="Overview"]')?.click(); }));
  const bpMeta = sec.querySelector<HTMLElement>('.bp-meta');
  const altEl = sec.querySelector<HTMLElement>('.veh-altv')!;
  let lastY = scrollY;
  const loop = (t: number) => {
    requestAnimationFrame(loop);
    const dtm = Math.min(120, lastT ? t - lastT : 16.7); lastT = t; // ms since the previous frame: all easing below is time-based, so a slow frame never slows or jolts the camera
    if (!visible) return;
    // rotation: auto-spin + scroll adds a bit, drag takes over
    // the scroll that goStep() triggers is only a camera move: it must not spin the rocket or streak the stars (that was the little "pulse" after leaving / switching a stage)
    const progScroll = jumpTo >= 0 || performance.now() < calmUntil, dy = progScroll ? 0 : scrollY - lastY; lastY = scrollY;
    if (!drag) { if (!reduce && performance.now() > resumeAt) target += .2; target += dy * .05; }
    { // scroll-driven: strength and band follow the camera continuously (no stage-to-stage jumps), then a little inertia on top
      const ct = clamp(camT, 1, 4), i0 = Math.min(3, Math.floor(ct)), fr = smooth(ct - i0), b0 = BANDS[i0], b1 = BANDS[i0 + 1];
      let tA = b0[0] + (b1[0] - b0[0]) * fr, tB = b0[1] + (b1[1] - b0[1]) * fr, tK = smooth(clamp(camT)) * smooth(clamp((4.6 - camT) / .6));
      if (jumpTo > 0) { tA = BANDS[jumpTo][0]; tB = BANDS[jumpTo][1]; tK = 1; } else if (jumpTo === 0) { tA = hlA; tB = hlB; tK = 0; } // jumping: go straight to the target band / fade out in place
      if (!(mode === 'v1' && viewMode !== 'Cutaway')) tK = 0;
      const q = reduce ? 1 : 1 - Math.exp(-dtm / 230); hlA += (tA - hlA) * q; hlB += (tB - hlB) * q; hlK += (tK - hlK) * q; if (tK === 0 && hlK < .004) hlK = 0; }
    cur += (target - cur) * .08; draw(wrapI(cur));
    // camera
    tgtT = viewMode === 'Cutaway' ? 0 : mapScroll(); // Cutaway always shows the whole vehicle, zoomed out
    camT += (tgtT - camT) * (reduce ? 1 : 1 - Math.exp(-dtm / 190));
    const i = Math.min(SEG - 1, Math.floor(camT)), fr = camT - i;
    const a = KF[i], b = KF[i + 1]; let f = a.f + (b.f - a.f) * fr, s = a.s + (b.s - a.s) * fr;
    if (jumpTo >= 0) { const kf = KF[jumpTo], kk = reduce ? 1 : 1 - Math.exp(-dtm / 170); cf += (kf.f - cf) * kk; cs += (kf.s - cs) * kk; f = cf; s = cs; if (reduce || performance.now() > jumpUntil || (Math.abs(camT - jumpTo) < .03 && Math.abs(cf - kf.f) < .01 && Math.abs(cs - kf.s) < .03)) { jumpTo = -1; hand = reduce ? 0 : 1; calmUntil = performance.now() + 700; } } else { if (hand > .01) { f += (cf - f) * hand; s += (cs - s) * hand; hand *= Math.pow(.88, dtm / 16.7); } else hand = 0; cf = f; cs = s; } // hand-off: the small leftover between blend and scroll camera fades out instead of snapping
    const Hh = stage.clientHeight, ty = -(f - .5) * Hh * s;
    cam.style.transform = `translate3d(0,${ty.toFixed(1)}px,0) scale(${s.toFixed(3)})`;
    cam.style.setProperty('--s', s.toFixed(3));
    if (poi) { const w = stage.clientWidth * s; poi.style.width = (w * 1.3).toFixed(0) + 'px'; poi.style.height = (w * .95).toFixed(0) + 'px'; }
    if (glow) glow.style.transform = `translate3d(${(smx * 40).toFixed(1)}px,0,0)`;
    stage.style.setProperty('--s', s.toFixed(3));
    setActive(jumpTo >= 0 ? jumpTo : camT > 4.5 ? 0 : Math.round(camT));
    if (isDesktop()) {
      let best = -1, bestK = 0;
      best2 = -1; bestK2 = 0;
      panels.forEach((p, i) => {
        const n = +p.dataset.step!; if (n === 0) return;
        const tg = n === active ? 1 : 0; k[i] += (tg - k[i]) * (reduce ? 1 : mode === 'v2' ? .07 : .14); if (Math.abs(tg - k[i]) < .003) k[i] = tg;
        if (k[i] <= 0) { if (p.style.visibility !== 'hidden') { p.style.visibility = 'hidden'; p.style.opacity = '0'; p.style.clipPath = ''; } return; }
        const h = hots.find(x => +x.dataset.goto! === n)!, hr = h.getBoundingClientRect(), cr = sticky.getBoundingClientRect();
        const e = mode === 'v2' ? smooth(k[i]) : 1 - Math.pow(1 - k[i], 3), c = 1 - e;
        if (k[i] > bestK) { bestK = k[i]; best = i; best2 = i; bestK2 = k[i]; }
        if (mode === 'v2') {
          // V2: the stage caption rises into a bar along the bottom of the scene (like a film caption) - the rocket stays fully visible
          p.style.visibility = 'visible'; p.style.opacity = String(clamp(e / .5)); p.style.setProperty('--rise', ((1 - e) * 28).toFixed(1) + 'px');
        } else {
          // V1: card in the right column unfolds from the "+" point; a pointer line links them
          const pr = p.getBoundingClientRect(), px = hr.left + hr.width / 2, py = hr.top + hr.height / 2;
          p.style.visibility = 'visible'; p.style.opacity = String(Math.min(1, k[i] * 2.5));
          { // unfold from the "+" point as a rectangle with the bottom-right corner cut
            const x0 = (px - pr.left) * c, x1 = pr.width - (pr.right - px) * c, y0 = (py - pr.top) * c, y1 = pr.height - (pr.bottom - py) * c, cc = Math.min(24, (x1 - x0) / 2, (y1 - y0) / 2);
            p.style.clipPath = `polygon(${x0.toFixed(1)}px ${y0.toFixed(1)}px,${x1.toFixed(1)}px ${y0.toFixed(1)}px,${x1.toFixed(1)}px ${(y1 - cc).toFixed(1)}px,${(x1 - cc).toFixed(1)}px ${y1.toFixed(1)}px,${x0.toFixed(1)}px ${y1.toFixed(1)}px)`;
          }
        }
      });
      // V1 pointer: 1px line (+ square dot) from the "+" to the card edge, drawn as the card opens
      if (mode === 'v1' && linkPath && linkDot) {
        if (best < 0) { linkPath.style.opacity = '0'; linkDot.style.opacity = '0'; bA?.style.setProperty('stroke-dasharray', '0 2'); bB?.style.setProperty('stroke-dasharray', '0 2'); }
        else {
          const p = panels[best], n = +p.dataset.step!, h = hots.find(x => +x.dataset.goto! === n)!;
          const hr = h.getBoundingClientRect(), pr = p.getBoundingClientRect(), cr = sticky.getBoundingClientRect();
          const x0 = hr.right - cr.left + 2, y0 = hr.top + hr.height / 2 - cr.top, x2 = pr.left - cr.left, y2 = pr.top - cr.top + 26;
          // vertical leg must clear every hotspot label (never cross text)
          if (frameN++ % 4 === 0) { let cx = 0; hots.forEach(hh => [hh, ...Array.from(hh.querySelectorAll<HTMLElement>('*'))].forEach(el => { const r = el.getBoundingClientRect(); if (r.width && r.right - cr.left + 18 > cx) cx = r.right - cr.left + 18; })); clearCache = cx; }
          const clear = Math.max(x0 + 24, clearCache);
          const x1 = Math.min(Math.max(clear, x0 + (x2 - x0) * .18), x2 - 14);
          linkPath.setAttribute('d', `M${x0.toFixed(1)} ${y0.toFixed(1)}H${x1.toFixed(1)}V${y2.toFixed(1)}H${(x2 - 4).toFixed(1)}`);
          const e = 1 - Math.pow(1 - bestK, 3);
          linkPath.style.opacity = '1'; linkPath.style.strokeDashoffset = String((1 - clamp(e * 1.15)).toFixed(3));
          linkDot.setAttribute('x', (x2 - 6).toFixed(1)); linkDot.setAttribute('y', (y2 - 3).toFixed(1));
          linkDot.style.opacity = String(clamp((e - .8) / .2));
          // card border: grows from the pointer point and wraps both ways round the card, meeting on the far side
          if (bA && bB) {
            const L = pr.left - cr.left, R = pr.right - cr.left, T = pr.top - cr.top, B = pr.bottom - cr.top, prox = smooth(clamp(1 - Math.abs(camT - n) / .5)), f = (.5 * prox).toFixed(4); // scroll-driven: 0 as the stage enters, 1 once the camera has landed on it
            const ch = 24; bA.setAttribute('d', `M${L} ${y2}V${T}H${R}V${B - ch}L${R - ch} ${B}H${L}V${y2}`); bB.setAttribute('d', `M${L} ${y2}V${B}H${R - ch}L${R} ${B - ch}V${T}H${L}V${y2}`);
            bA.style.strokeDasharray = bB.style.strokeDasharray = `${f} 2`;
            const t = smooth(clamp((prox - .88) / .12)), col = `rgb(${(208 + 47 * t).toFixed(0)} ${(223 + 32 * t).toFixed(0)} ${(255 * t).toFixed(0)} / ${(1 - .78 * t).toFixed(2)})`; // accent while drawing → settles to the grey stroke when the ends meet
            bA.style.stroke = bB.style.stroke = col;
          }
        }
      }
    }
    if (frameEl && isDesktop()) {
      if (best2 < 0) frameEl.style.opacity = '0';
      else { const r = panels[best2].getBoundingClientRect(), cr = sticky.getBoundingClientRect(), q = smooth(clamp((smooth(bestK2) - .35) / .65)), O = 18 + 18 * q; // corners start tight on the card and fly outwards
        frameEl.style.left = (r.left - cr.left - O).toFixed(1) + 'px'; frameEl.style.top = (r.top - cr.top - O).toFixed(1) + 'px'; frameEl.style.width = (r.width + O * 2).toFixed(1) + 'px'; frameEl.style.height = (r.height + O * 2).toFixed(1) + 'px';
        frameEl.style.opacity = String(clamp(q * 2.2));
        frameEl.style.setProperty('--arm', (4 + 12 * q).toFixed(1) + 'px'); // arms grow out of each corner
        const t = smooth(clamp((q - .6) / .4)); frameEl.style.setProperty('--fc', `rgb(${(208 + 47 * t).toFixed(0)} ${(223 + 32 * t).toFixed(0)} ${(255 * t).toFixed(0)} / ${(1 - .4 * t).toFixed(2)})`); } // accent flash → settles to white
    }
    if (bpMeta) { // Cutaway: the dimensions card takes the place of the right data column (no overlap with any values)
      if (isDesktop() && viewMode === 'Cutaway') { const sr = stage.getBoundingClientRect(), cr = sticky.getBoundingClientRect(); bpMeta.style.left = Math.min(sr.right - cr.left + 132, cr.width - bpMeta.offsetWidth - 24).toFixed(1) + 'px'; bpMeta.style.top = (sr.top - cr.top + sr.height / 2 - bpMeta.offsetHeight / 2).toFixed(1) + 'px'; }
      else { bpMeta.style.left = ''; bpMeta.style.top = ''; }
    }
    altEl.textContent = String(Math.round(300 * Math.min(camT, 4) / 4)).padStart(3, '0');
    // atmosphere glow at the bottom fades out as we gain altitude
    if (horizon) horizon.style.opacity = String(Math.max(0, 1 - camT / 2.2).toFixed(3));
    vel += (Math.max(0, Math.abs(dy) - 2) - vel) * .12; // ignore the slow drift, react to real scrolling
    drawStars(t, camT, vel);
  };
  setActive(0);
  if (reduce) { drawStars(0, 0); }
  requestAnimationFrame(loop);
}

document.querySelectorAll<HTMLElement>('[data-vehicle]').forEach(init);
