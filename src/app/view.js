/* Calepin — rendu du plan sur canvas. */
(function () {
  const PL = globalThis.PL, G = PL.geom, App = globalThis.App, S = App.state;
  let cv, ctx, W = 0, H = 0, dpr = 1, raf = 0, C = {};
  App.labelRects = [];

  App.initView = (canvas) => { cv = canvas; ctx = cv.getContext('2d'); resize(); new ResizeObserver(() => { resize(); App.render(); }).observe(cv.parentElement); };
  function resize() { const r = cv.parentElement.getBoundingClientRect(); dpr = Math.min(3, window.devicePixelRatio || 1); W = r.width; H = r.height; cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); cv.style.width = W + 'px'; cv.style.height = H + 'px'; }
  App.viewSize = () => ({ W, H });
  let probe = null;
  const readColors = () => {
    if (!probe) { probe = document.createElement('i'); probe.style.cssText = 'position:absolute;width:0;height:0;visibility:hidden'; document.body.appendChild(probe); }
    const r = (v) => { probe.style.color = 'var(' + v + ')'; return getComputedStyle(probe).color; };
    const nc = { paper: r('--paper'), ink: r('--ink'), red: r('--red'), oak: r('--oak'), ink2: r('--ink-2'), ink3: r('--ink-3'), ink4: r('--ink-4'), ink5: r('--ink-5'), oakCut: r('--oak-cut'), oakReuse: r('--oak-reuse'), oakLine: r('--oak-line') };
    const keep = nc.ink === C.ink && nc.paper === C.paper ? C.hatch : null; C = nc; C.hatch = keep;
  };
  /* tramage des murs : hachures fines à 45° */
  function makeHatch(ink, paper) {
    const k = Math.max(1, Math.round(dpr)), sz = 6 * k; const c = document.createElement('canvas'); c.width = c.height = sz; const x = c.getContext('2d');
    x.fillStyle = paper; x.fillRect(0, 0, sz, sz); x.strokeStyle = ink; x.lineWidth = 0.9 * k; x.lineCap = 'square'; x.beginPath();
    for (const o of [-sz, 0, sz]) { x.moveTo(o, sz); x.lineTo(o + sz, 0); } x.stroke();
    const pat = ctx.createPattern(c, 'repeat'); try { pat.setTransform(new DOMMatrix().scale(1 / k)); } catch (e) { /* ancien navigateur */ }
    return pat;
  }
  App.readColors = readColors;

  /* ---------- transformations ---------- */
  App.w2s = (p) => ({ x: (p.x - S.view.cx) * S.view.z + W / 2, y: H / 2 - (p.y - S.view.cy) * S.view.z });
  App.s2w = (p) => ({ x: (p.x - W / 2) / S.view.z + S.view.cx, y: (H / 2 - p.y) / S.view.z + S.view.cy });
  App.fitBox = (bb, pad = 40) => {
    if (!bb || !isFinite(bb.x0)) return;
    const sh = App.ui ? App.ui.obstruction() : { bottom: 0, right: 0, top: 0 };
    const aw = Math.max(80, W - sh.right - 2 * pad), ah = Math.max(80, H - sh.bottom - sh.top - 2 * pad);
    const z = Math.min(aw / Math.max(bb.w, 500), ah / Math.max(bb.h, 500));
    App.animateView({ cx: (bb.x0 + bb.x1) / 2 + (sh.right / 2) / z, cy: (bb.y0 + bb.y1) / 2 - ((sh.bottom - sh.top) / 2) / z, z });
  };
  App.floorBBox = (fid = S.p.floorId) => {
    const pts = App.shapesOn(fid).flatMap((s) => s.pts).concat(App.pointsOn(fid));
    const bg = S.bgs[fid]; if (!pts.length && bg && bg.bbox) pts.push({ x: bg.bbox.x0, y: bg.bbox.y0 }, { x: bg.bbox.x1, y: bg.bbox.y1 });
    if (!pts.length) return null; const bb = G.bbox(pts); return bb;
  };
  App.fitAll = (instant) => { const bb = App.floorBBox(); if (bb) { if (instant) { App.fitBox(bb); S.view = Object.assign({}, S.viewTarget || S.view); S.viewTarget = null; App.render(); } else App.fitBox(bb); } else { S.view = { cx: 5000, cy: 4000, z: Math.min(W, H) / 14000 }; App.render(); } };
  App.fitShape = (s) => { const bb = G.bbox(s.pts); const pad = Math.max(bb.w, bb.h) * 0.12 + 300; App.fitBox({ x0: bb.x0 - pad, y0: bb.y0 - pad, x1: bb.x1 + pad, y1: bb.y1 + pad, w: bb.w + 2 * pad, h: bb.h + 2 * pad }, 24); };
  let animT = null;
  App.animateView = (to) => {
    const from = Object.assign({}, S.view), t0 = performance.now(), dur = matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 320;
    cancelAnimationFrame(animT);
    const step = (t) => { const k = dur ? Math.min(1, (t - t0) / dur) : 1, e = 1 - Math.pow(1 - k, 3); const lz = Math.log(from.z) + (Math.log(to.z) - Math.log(from.z)) * e; S.view = { cx: from.cx + (to.cx - from.cx) * e, cy: from.cy + (to.cy - from.cy) * e, z: Math.exp(lz) }; draw(); if (k < 1) animT = requestAnimationFrame(step); };
    animT = requestAnimationFrame(step);
  };

  App.render = () => { if (!raf) raf = requestAnimationFrame(() => { raf = 0; draw(); }); };

  /* ---------- helpers ---------- */
  const path = (pts) => { ctx.beginPath(); pts.forEach((p, i) => { const q = App.w2s(p); i ? ctx.lineTo(q.x, q.y) : ctx.moveTo(q.x, q.y); }); ctx.closePath(); };
  const font = (w, px) => `${w} ${px}px "Inter Tight", "Helvetica Neue", Helvetica, Arial, sans-serif`;
  const text = (s, x, y, w = 400, px = 12, col = C.ink, align = 'center', base = 'middle') => { ctx.font = font(w, px); ctx.fillStyle = col; ctx.textAlign = align; ctx.textBaseline = base; ctx.fillText(s, x, y); };
  const upright = (a) => { let r = a; if (r > Math.PI / 2) r -= Math.PI; if (r <= -Math.PI / 2) r += Math.PI; return r; };

  /* ---------- dessin principal ---------- */
  function draw() {
    if (!ctx || !S.p) return; readColors(); if (App.stack) App.stack.sync();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = C.paper; ctx.fillRect(0, 0, W, H);
    App.labelRects = [];
    const fid = S.p.floorId, z = S.view.z;
    drawBackground(fid);
    const shapes = App.shapesOn(fid);
    const rooms = shapes.filter((s) => s.kind === 'piece');
    const showCal = S.mode === 'calepinage' || S.layers.calepinage;
    // murs (tramage) puis pièces
    // tramage des murs : jamais sous les pièces (le fond de plan doit se voir à travers elles)
    ctx.save(); ctx.beginPath(); ctx.rect(0, 0, W, H); for (const r of rooms) r.pts.forEach((w, i) => { const q = App.w2s(w); i ? ctx.lineTo(q.x, q.y) : ctx.moveTo(q.x, q.y); }); ctx.clip('evenodd'); drawPoche(rooms); ctx.restore();
    for (const r of rooms) {
      path(r.pts); ctx.fillStyle = r.parquet === false && showCal ? C.ink5 : C.paper; ctx.globalAlpha = S.layers.fond && S.bgs[fid] && S.bgs[fid].img ? roomVeil() : 1; ctx.fill(); ctx.globalAlpha = 1;
    }
    for (const r of rooms) if (r.parquet === false) tiles(r.pts);
    const plv = App.plinth && App.plinth.active();
    calShown = !!showCal && !plv; if (showCal && !plv) drawCalepinage(fid, rooms);
    for (const z of shapes) if (z.kind === 'plafond') drawZone(z);
    // zones et escaliers
    for (const s of shapes) if (s.kind === 'exclusion' || s.kind === 'escalier' || s.kind === 'poteau') drawObstacle(s);
    // murs (contours)
    for (const r of rooms) { path(r.pts); ctx.strokeStyle = C.ink; ctx.lineWidth = Math.max(1, Math.min(1.8, 40 * z)); ctx.lineJoin = 'miter'; ctx.stroke(); }
    App.opHandles = null; const selOp = App.ops.selected();
    drawOpenings(rooms, selOp);
    if (S.mode === 'deco' && App.deco) App.deco.draw(ctx, rooms, z);
    if (plv) App.plinth.draw(ctx, rooms, z);
    if (S.mode === 'plan' && z > 0.03) for (const r of rooms) drawWallLocks(r);
    // formes libres et mobilier
    for (const s of shapes) if (s.kind === 'forme') drawFree(s);
    if (S.layers.mobilier || S.mode === 'mobilier') { const ZZ = (x) => (App.stack ? App.stack.layer(x) : 0); const ms = shapes.filter((x) => x.kind === 'meuble').map((x, i) => ({ x, i, z: ZZ(x) })).sort((a, b) => a.z - b.z || a.i - b.i); for (const { x } of ms) drawFurniture(x, showCal && S.mode !== 'mobilier'); }
    // faux plafonds : élément en hauteur, contour et étiquette par-dessus le mobilier
    for (const zn of shapes) if (zn.kind === 'plafond' && zn.drop) drawZone(zn, true);
    // étiquettes
    for (const r of rooms) drawRoomLabel(r, showCal);
    if (S.layers.cotes && S.mode !== 'elec' && !showCal) for (const r of rooms) drawDims(r, false);
    if (S.step && showCal && !plv) drawStep();
    const sel = App.selected(); const ctxSel = S.sel && (S.sel.oid || S.sel.wall != null);
    if (sel && sel.pts && sel.kind !== 'piece' && S.layers.cotes) drawDims(sel, true);
    if (sel && sel.kind === 'piece' && !ctxSel && S.mode !== 'deco' && !plv && !(App.resize && App.resize.active(sel))) drawDims(sel, true);
    // mesures
    for (const m of App.measuresOn(fid)) drawMeasure(m, S.sel && S.sel.id === m.id);
    // électricité
    if (S.layers.elec || S.mode === 'elec') for (const p of App.pointsOn(fid)) drawElec(p, S.sel && S.sel.id === p.id);
    // sélection
    // décrochements à simplifier : repères sur le plan, zone et tracé proposé pour celui qui est ouvert
    App.simpMarks = [];
    if (S.mode === 'plan' && !S.sketch && !S.skPlan && !S.pending) { const sps = App.walls.spots(); for (const x of sps) drawSimp(x, S.simpFocus === x.key); }
    App.wallHandle = null; App.tipHandles = [];
    if (S.skPlan && S.skPlan.handle) { const w = App.sketch.tipPoint(); if (w) drawTip(w, S.skPlan.handle, `+ ${App.fmtCm(S.skPlan.len, 0)} cm`); }
    else if (S.pending) drawPending();
    else if (sel && S.sel.wall != null && S.mode !== 'deco') drawWallSel(sel, S.sel.wall);
    else if (sel && !ctxSel && S.mode !== 'deco') drawSelection(sel); // peinture : surlignage propre à l'onglet Déco
    if (S.opInfo) { const q = App.w2s(S.opInfo.p); pill(S.opInfo.txt, q.x, q.y - 30, true); }
    if (S.draft) drawDraft();
    if (S.guides) drawGuides(S.guides, true);
    else if (sel && !ctxSel && ['meuble', 'poteau', 'forme'].includes(sel.kind) && !S.pending && App.guides) drawGuides(App.guides.solve(sel, sel.pts, { x: 0, y: 0 }, false), false);
    if (S.snapMark) drawSnap(S.snapMark);
    if (S.edgeInfo) { const e = S.edgeInfo; const q = App.w2s(e.p); ctx.font = font(700, 12); const t = (e.delta >= 0 ? '+' : '') + App.fmtCm(e.delta) + ' cm'; const tw = ctx.measureText(t).width; ctx.fillStyle = C.red; ctx.fillRect(q.x - tw / 2 - 6, q.y - 30, tw + 12, 20); ctx.fillStyle = C.paper; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(t, q.x, q.y - 20); }
    if (S.skPlan) drawSketchPlan(S.skPlan);
    if (S.sketch && S.sketch.length > 1) { ctx.strokeStyle = C.red; ctx.lineWidth = 3; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.beginPath(); S.sketch.forEach((w, i) => { const q = App.w2s(w); i ? ctx.lineTo(q.x, q.y) : ctx.moveTo(q.x, q.y); }); ctx.stroke(); ctx.lineCap = 'butt'; }
    if (S.cutLine) { const a = App.w2s(S.cutLine.a), b = App.w2s(S.cutLine.b); ctx.setLineDash([6, 4]); ctx.strokeStyle = C.red; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke(); ctx.setLineDash([]); }
    drawScale();
    if (S.loupe) drawLoupe();
    if (App.ctx) App.ctx.placeOpbar();
  }
  /* meubles : murs touchés, axes de centrage, distances libres */
  function drawGuides(g, live) {
    ctx.lineCap = 'butt';
    for (const e of g.contacts) {
      const sp = g.Q.map((q) => G.dot(G.sub(q, e.a), e.d)); const t0 = Math.max(0, Math.min(...sp)), t1 = Math.min(e.el, Math.max(...sp));
      const o = G.mul(e.n, -3 / S.view.z); ctx.strokeStyle = C.red; ctx.lineWidth = 5; segLine(G.add(G.add(e.a, G.mul(e.d, t0)), o), G.add(G.add(e.a, G.mul(e.d, t1)), o));
    }
    for (const l of g.guides) {
      ctx.strokeStyle = C.red; ctx.lineWidth = 1.4; ctx.setLineDash([7, 4]); segLine(l.a, l.b); ctx.setLineDash([]);
      const q = App.w2s(l.at); const a = App.w2s(l.a); ctx.fillStyle = C.red; ctx.beginPath(); ctx.arc(a.x, a.y, 3.5, 0, Math.PI * 2); ctx.fill();
      const v = G.norm(G.sub(q, a)); pill(l.label, q.x + v.x * 14, q.y + v.y * 14, true);
    }
    for (const dm of g.dims) {
      const a = App.w2s(dm.a), b = App.w2s(dm.b); const L = G.dist(a, b); if (L < 18) continue;
      const u = G.norm(G.sub(b, a)), t = { x: -u.y, y: u.x };
      ctx.strokeStyle = live ? C.ink : C.ink2; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y);
      for (const p of [a, b]) { ctx.moveTo(p.x + t.x * 5, p.y + t.y * 5); ctx.lineTo(p.x - t.x * 5, p.y - t.y * 5); }
      ctx.stroke();
      const m = G.lerp(a, b, 0.5); const lbl = App.fmtCm(dm.v); ctx.font = font(700, 11); const tw = ctx.measureText(lbl).width;
      if (L > tw + 14) { ctx.fillStyle = C.paper; ctx.fillRect(m.x - tw / 2 - 4, m.y - 8, tw + 8, 16); text(lbl, m.x, m.y + 0.5, 700, 11, live ? C.ink : C.ink2); }
    }
  }
  /* aperçu d'une retouche à main levée : nouvelle pièce, cloisons ajoutées, pièces redécoupées */
  function drawSketchPlan(p) {
    for (const a of p.add) { if (a.isNew) continue; path(a.pts); ctx.setLineDash([6, 4]); ctx.strokeStyle = C.ink; ctx.lineWidth = 1.6; ctx.stroke(); ctx.setLineDash([]); }
    if (p.zone) { path(p.zone); ctx.fillStyle = C.red; ctx.globalAlpha = 0.1; ctx.fill(); ctx.globalAlpha = 1; ctx.strokeStyle = C.red; ctx.lineWidth = 3; ctx.stroke(); }
    // cloisons créées : la bande, seulement là où une pièce redécoupée perd de la surface
    ctx.save(); if (p.kind !== 'join') { ctx.beginPath(); for (const r of p.remove) { r.pts.forEach((w, i) => { const q = App.w2s(w); i ? ctx.lineTo(q.x, q.y) : ctx.moveTo(q.x, q.y); }); ctx.closePath(); } ctx.clip(); }
    for (const s of p.strips) { path(s); ctx.fillStyle = C.red; ctx.fill(); }
    ctx.restore();
    for (const a of p.add) { if (a.isNew) continue; const c = App.w2s(G.centroid(a.pts)); pill(`${App.fmtM2(Math.abs(G.area(a.pts)))} m²`, c.x, c.y, false); }
    if (p.zone) { const c = App.w2s(G.centroid(p.zone)); pill(App.sketch.summary(), c.x, c.y, true); }
  }
  /* petit cadenas (cote verrouillée) centré en x, y */
  function padlock(x, y, k, col) {
    ctx.save(); ctx.translate(x, y); ctx.scale(k, k); ctx.fillStyle = col; ctx.strokeStyle = col; ctx.lineWidth = 1.4;
    ctx.fillRect(-4, -1, 8, 6.5); ctx.beginPath(); ctx.moveTo(-2.6, -1); ctx.lineTo(-2.6, -3.2); ctx.arc(0, -3.2, 2.6, Math.PI, 0); ctx.lineTo(2.6, -1); ctx.stroke(); ctx.restore();
  }
  function pill(t, x, y, strong) { ctx.font = font(700, 12); const tw = ctx.measureText(t).width; ctx.fillStyle = strong ? C.red : C.paper; ctx.fillRect(x - tw / 2 - 7, y - 10, tw + 14, 20); if (!strong) { ctx.strokeStyle = C.red; ctx.lineWidth = 1; ctx.strokeRect(x - tw / 2 - 7, y - 10, tw + 14, 20); } ctx.fillStyle = strong ? '#fff' : C.red; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(t, x, y + 0.5); }
  const segLine = (a, b) => { const p = App.w2s(a), q = App.w2s(b); ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(q.x, q.y); ctx.stroke(); };

  /* épaisseur des murs : contour de chaque pièce décalé vers l'extérieur, hachuré */
  const POCHE = 170;
  function drawPoche(rooms) {
    if (!rooms.length || !ctx) return; if (!C.hatch) C.hatch = makeHatch(C.ink, C.paper);
    ctx.save(); ctx.beginPath();
    for (const r of rooms) {
      const off = G.offset(r.pts, -POCHE).map((q, i) => { const p = r.pts[i]; const d = G.dist(p, q); return d > 3 * POCHE ? G.add(p, G.mul(G.sub(q, p), (3 * POCHE) / d)) : q; });
      off.forEach((p, i) => { const q = App.w2s(p); i ? ctx.lineTo(q.x, q.y) : ctx.moveTo(q.x, q.y); }); ctx.closePath();
    }
    ctx.fillStyle = C.hatch; ctx.globalAlpha = S.mode === 'calepinage' ? 0.55 : 0.9; ctx.fill('nonzero'); ctx.restore();
  }
  function drawWallLocks(r) {
    for (let i = 0; i < r.pts.length; i++) {
      if (!(r.locks && r.locks[i] && r.locks[i].P)) continue; const a = r.pts[i], b = r.pts[(i + 1) % r.pts.length]; if (G.dist(a, b) * S.view.z < 40) continue;
      const W = App.ops.wall(r, i); const q = App.w2s(G.add(G.lerp(a, b, 0.5), G.mul(W.nin, 12 / S.view.z)));
      ctx.fillStyle = C.ink; ctx.fillRect(q.x - 4, q.y - 1, 8, 6); ctx.strokeStyle = C.ink; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.arc(q.x, q.y - 1, 2.6, Math.PI, 0); ctx.stroke();
    }
  }
  function drawWallSel(r, i) {
    if (i >= r.pts.length) return; const W = App.ops.wall(r, i); const parts = App.walls.partners(r, i); const locked = App.walls.isLocked(r, i);
    ctx.lineCap = 'round';
    const solo = !!S.wallSolo || !!(S.pending && S.pending.solo); // épaisseur : seule cette face bouge, l'autre reste en gris
    for (const p of parts) { const V = App.ops.wall(p.room, p.j); ctx.strokeStyle = solo ? C.ink3 : C.red; ctx.lineWidth = 2.5; if (solo) ctx.setLineDash([4, 4]); segLine(V.a, V.b); ctx.setLineDash([]); }
    // bande de la cloison
    if (parts.length) { const th = Math.min(...parts.map((p) => p.off)); const q = [W.a, W.b, G.add(W.b, G.mul(W.nin, -th)), G.add(W.a, G.mul(W.nin, -th))]; path(q); ctx.fillStyle = C.red; ctx.globalAlpha = solo ? 0.28 : 0.16; ctx.fill(); ctx.globalAlpha = 1; if (solo) { const c = App.w2s(G.add(G.lerp(W.a, W.b, 0.62), G.mul(W.nin, -th / 2))); pill('ép. ' + App.fmtCm(th, 0) + ' cm', c.x, c.y, true); } }
    ctx.strokeStyle = C.red; ctx.lineWidth = 4.5; segLine(W.a, W.b); ctx.lineCap = 'butt';
    const s0 = App.w2s(W.a), s1 = App.w2s(W.b), m = G.lerp(s0, s1, 0.5); const ns = G.norm({ x: W.nin.x, y: -W.nin.y });
    // cote du mur
    const long = G.dist(s0, s1) > 190; const lab = long ? G.lerp(s0, s1, 0.24) : App.w2s(G.add(G.lerp(W.a, W.b, 0.5), G.mul(W.nin, 30 / S.view.z))); pill(App.fmtCm(W.el) + ' cm', lab.x, lab.y, false);
    if (locked) { pill('Verrouillée', m.x, m.y, true); return; }
    for (const h of App.sketch.tips(r, i)) drawTip(h.at, h, null);
    // poignée : double flèche perpendiculaire
    const hpos = G.add(m, G.mul(ns, 0)); ctx.beginPath(); ctx.arc(hpos.x, hpos.y, 14, 0, Math.PI * 2); ctx.fillStyle = C.red; ctx.fill();
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.8; ctx.beginPath(); const a1 = G.add(hpos, G.mul(ns, 8)), a2 = G.add(hpos, G.mul(ns, -8)); const t = { x: -ns.y, y: ns.x };
    ctx.moveTo(a1.x, a1.y); ctx.lineTo(a2.x, a2.y);
    for (const [tip, sg] of [[a1, 1], [a2, -1]]) { const b = G.sub(tip, G.mul(ns, 4 * sg)); ctx.moveTo(b.x + t.x * 4, b.y + t.y * 4); ctx.lineTo(tip.x, tip.y); ctx.lineTo(b.x - t.x * 4, b.y - t.y * 4); }
    ctx.stroke();
    App.wallHandle = { x: hpos.x, y: hpos.y, s0, s1 };
  }
  function drawSimp(x, on) {
    if (on) {
      path([x.A].concat(x.chain, [x.B])); ctx.fillStyle = C.red; ctx.globalAlpha = 0.22; ctx.fill(); ctx.globalAlpha = 1; ctx.strokeStyle = C.red; ctx.lineWidth = 1.4; ctx.stroke();
      ctx.setLineDash([7, 5]); ctx.lineWidth = 3; ctx.strokeStyle = C.red; segLine(x.A, x.B); ctx.setLineDash([]);
    }
    const c = App.w2s(x.center), r = on ? 12 : 10; ctx.beginPath(); ctx.arc(c.x, c.y, r, 0, Math.PI * 2); ctx.fillStyle = on ? C.red : C.paper; ctx.fill(); ctx.strokeStyle = C.red; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = on ? C.paper : C.red; ctx.font = font(800, 13); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('!', c.x, c.y + 0.5);
    App.simpMarks.push({ sp: c, key: x.key });
  }
  /* poignée « prolonger » au bout libre d'une cloison : flèche dans l'axe */
  function drawTip(w, h, label) {
    const c = App.w2s(w), dw = h.fr.from(h.o === 'H' ? { x: h.dir, y: 0 } : { x: 0, y: h.dir }), d0 = App.w2s({ x: 0, y: 0 }), d1 = App.w2s(dw); const d = G.norm(G.sub(d1, d0)), t = { x: -d.y, y: d.x };
    const q = G.add(c, G.mul(d, 20));
    ctx.beginPath(); ctx.arc(q.x, q.y, 13, 0, Math.PI * 2); ctx.fillStyle = C.paper; ctx.fill(); ctx.strokeStyle = C.red; ctx.lineWidth = 2; ctx.stroke();
    const a = G.add(q, G.mul(d, 6)), b = G.sub(q, G.mul(d, 6)); ctx.beginPath(); ctx.moveTo(b.x, b.y); ctx.lineTo(a.x, a.y); ctx.moveTo(a.x - d.x * 5 + t.x * 4.5, a.y - d.y * 5 + t.y * 4.5); ctx.lineTo(a.x, a.y); ctx.lineTo(a.x - d.x * 5 - t.x * 4.5, a.y - d.y * 5 - t.y * 4.5); ctx.stroke();
    if (label) pill(label, q.x + t.x * 30, q.y + t.y * 30, true);
    App.tipHandles.push({ sp: q, h });
  }
  function drawPending() {
    const P = S.pending; ctx.lineCap = 'round';
    ctx.setLineDash([5, 5]); ctx.strokeStyle = C.ink2; ctx.lineWidth = 1.4;
    for (const m of P.moving) { const o = P.orig[m.id] && P.orig[m.id].pts; if (o) segLine(o[m.i], o[(m.i + 1) % o.length]); }
    ctx.setLineDash([7, 5]); ctx.strokeStyle = C.red; ctx.lineWidth = 2.2;
    for (const a of P.affected) { const r = App.byId(a.id); if (r) segLine(r.pts[a.i], r.pts[(a.i + 1) % r.pts.length]); }
    ctx.setLineDash([]); ctx.lineWidth = 4.5; ctx.strokeStyle = C.red;
    for (const m of P.moving) { const r = App.byId(m.id); if (r) segLine(r.pts[m.i], r.pts[(m.i + 1) % r.pts.length]); }
    ctx.lineCap = 'butt';
    for (const a of P.affected) { const r = App.byId(a.id); if (!r) continue; const W = App.ops.wall(r, a.i); if (W.el * S.view.z < 30) continue; const q = App.w2s(G.add(G.lerp(W.a, W.b, 0.5), G.mul(W.nin, 22 / S.view.z))); pill(`${App.fmtCm(a.L0)} → ${App.fmtCm(a.L1)}${a.locked ? ' · verr.' : ''}`, q.x, q.y, false); }
    const m0 = P.moving[0], r0 = App.byId(m0.id); if (r0) { const q = App.w2s(G.lerp(r0.pts[m0.i], r0.pts[(m0.i + 1) % r0.pts.length], 0.5)); pill((P.delta < 0 ? '− ' : '+ ') + App.fmtCm(Math.abs(P.delta)) + ' cm', q.x, q.y, true); }
    const sel = App.selected(); if (sel && S.sel.wall != null) { const W = App.ops.wall(sel, S.sel.wall); const s0 = App.w2s(W.a), s1 = App.w2s(W.b); App.wallHandle = { ...G.lerp(s0, s1, 0.5), s0, s1 }; }
  }

  /* voile des pièces sur le fond : plus le fond est opaque, plus on le voit à travers les pièces */
  const roomVeil = () => { const op = App.bgOpacity ? App.bgOpacity() : 0.42; return op <= 0.42 ? 0.9 : Math.max(0.1, 0.9 - ((op - 0.42) / 0.58) * 0.8); };
  function drawBackground(fid) {
    const bg = S.bgs[fid]; if (!bg || !S.layers.fond) return;
    if (bg.img) {
      const z = S.view.z, k = bg.k / bg.pxPerUnit;
      const e = (bg.ox - S.view.cx) * z + W / 2, f = H / 2 - (bg.oy + bg.hUnits * bg.k - S.view.cy) * z;
      ctx.save(); const op = App.bgOpacity ? App.bgOpacity() : 0.42; ctx.globalAlpha = S.mode === 'calepinage' ? op * 0.43 : op; ctx.setTransform(dpr * k * z, 0, 0, dpr * k * z, dpr * e, dpr * f);
      ctx.imageSmoothingQuality = 'high'; ctx.drawImage(bg.img, 0, 0); ctx.restore();
    } else if (bg.segs) {
      ctx.save(); ctx.globalAlpha = Math.min(1, 0.5 * (App.bgOpacity ? App.bgOpacity() : 0.42) / 0.42); ctx.strokeStyle = C.ink3; ctx.lineWidth = 0.7; ctx.beginPath();
      for (const s of bg.segs) { const a = App.w2s(s.a), b = App.w2s(s.b); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); }
      ctx.stroke(); ctx.restore();
    }
  }

  /* lame sous un point du plan (pour le détail au toucher) */
  App.boardAt = (id, w) => {
    const res = (App.calepinage().results || {})[id]; if (!res) return null; const q = G.rot(w, -res.ang);
    if (!G.pointInPoly(q, res.outer) || (res.holes || []).some((H) => G.pointInPoly(q, H))) return null;
    for (const row of res.rows) { if (q.y < row.ya || q.y > row.yb) continue; for (const ru of row.runs) for (const pc of ru.pieces) if (q.x >= pc.x0 - 1 && q.x <= pc.x1 + 1) return { row, pc, res }; }
    return null;
  };
  App.boardInfo = ({ row, pc }) => {
    const W = App.calepinage().P.W; const parts = [`Lame n° ${pc.n}`, `rang ${row.num}`];
    const lk = pc.link;
    parts.push(pc.kind === 'full' ? 'pleine longueur' : pc.src === 'chute' ? `${Math.round(pc.len)} mm, dans la chute ${lk ? lk.code + ' ' : ''}de la n° ${pc.fromN || '?'}${lk && lk.otherRow ? ' (rang ' + lk.otherRow + ')' : ''}` : `à couper à ${Math.round(pc.len)} mm`);
    if (row.ripMax < W - 0.5) parts.push(`délignée à ${Math.round(row.ripMax)} mm de large`);
    if (pc.rest > 0) parts.push(lk && lk.role === 'source' ? `garder la chute ${lk.code} (${Math.round(pc.rest)} mm) pour la n° ${lk.other}${lk.otherRow ? ' (rang ' + lk.otherRow + ')' : ''}` : `chute de ${Math.round(pc.rest)} mm à garder (pas réemployée dans ce calepinage)`);
    return parts.join(' · ');
  };

  // lames d'une zone (embrasure de porte) redessinées par-dessus la trouée du mur
  let calShown = false;
  function calPatch(region) {
    const cal = App.calepinage(); if (!cal || !cal.P || !cal.P.doorMid) return; const links = S.calLinks !== false, LC = PL.layout.LINK_COLORS, z = S.view.z;
    const rb = G.bbox(region);
    for (const id in cal.results) {
      const res = cal.results[id], polys = (cal.polys && cal.polys[id]) || []; if (!polys.length) continue;
      const ow = res.outer.map((p) => G.rot(p, res.ang)), ob = G.bbox(ow); if (ob.x1 < rb.x0 || ob.x0 > rb.x1 || ob.y1 < rb.y0 || ob.y0 > rb.y1) continue;
      ctx.save(); path(region); ctx.clip(); path(ow); ctx.clip();
      for (const b of polys) { path(b.poly); ctx.fillStyle = b.src === 'chute' ? C.oakReuse : C.oak; ctx.fill(); if (links && b.link) { ctx.globalAlpha = b.link.role === 'use' ? 0.42 : 0.26; ctx.fillStyle = LC[b.link.ci]; ctx.fill(); ctx.globalAlpha = 1; } if (z > 0.012) { ctx.strokeStyle = C.oakLine; ctx.lineWidth = Math.max(0.5, Math.min(1.4, z * 40)); ctx.stroke(); } }
      ctx.restore();
    }
  }

  function drawCalepinage(fid, rooms) {
    const cal = App.calepinage(fid); const z = S.view.z; const P = cal.P; const links = S.calLinks !== false, LC = PL.layout.LINK_COLORS;
    if (!cal.polys) { cal.polys = {}; for (const id in cal.results) cal.polys[id] = PL.layout.boardPolys(cal.results[id]); }
    for (const r of rooms) {
      const res = cal.results[r.id]; if (!res) continue;
      ctx.save();
      ctx.beginPath();
      const ring = (pts) => { pts.forEach((p, i) => { const q = App.w2s(G.rot(p, res.ang)); i ? ctx.lineTo(q.x, q.y) : ctx.moveTo(q.x, q.y); }); ctx.closePath(); };
      ring(res.outer); res.holes.forEach(ring); ctx.clip('evenodd');
      const polys = cal.polys[r.id] || [];
      const lw = Math.max(0.5, Math.min(1.4, z * 40));
      for (const b of polys) {
        path(b.poly);
        ctx.fillStyle = b.src === 'chute' ? C.oakReuse : C.oak; ctx.fill();
        if (links && b.link) { ctx.save(); ctx.globalAlpha = b.link.role === 'use' ? 0.42 : 0.26; ctx.fillStyle = LC[b.link.ci]; ctx.fill(); ctx.restore(); }
        if (z > 0.012) { ctx.strokeStyle = C.oakLine; ctx.lineWidth = lw; ctx.stroke(); }
      }
      if (S.boardSel && S.boardSel.id === r.id && S.sel && S.sel.id === r.id) { const b = polys.find((x) => x.n === S.boardSel.n); if (b) { path(b.poly); ctx.fillStyle = 'rgba(224,64,32,.18)'; ctx.fill(); ctx.strokeStyle = C.red; ctx.lineWidth = 2.5; ctx.stroke(); } }
      // extrémités coupées en rouge
      ctx.strokeStyle = C.red; ctx.lineWidth = Math.max(1.2, Math.min(3, z * 60)); ctx.beginPath();
      for (const b of polys) {
        if (!b.cutA && !b.cutB) continue; const q = b.poly.map(App.w2s);
        if (b.cutA) { ctx.moveTo(q[0].x, q[0].y); ctx.lineTo(q[3].x, q[3].y); }
        if (b.cutB) { ctx.moveTo(q[1].x, q[1].y); ctx.lineTo(q[2].x, q[2].y); }
      }
      ctx.stroke();
      // repères de chutes : pastille pleine sur la chute posée, cerclée sur la lame dont elle vient, près du bout coupé
      if (links && P.W * z >= 9) {
        const rr = Math.max(6, Math.min(10, P.W * z * 0.27));
        for (const b of polys) {
          if (!b.link) continue; const q = b.poly.map(App.w2s), lenPx = G.dist(q[0], q[1]); if (lenPx < rr * 5) continue;
          const ax = G.norm(G.sub(q[1], q[0])), endA = G.mul(G.add(q[0], q[3]), 0.5), endB = G.mul(G.add(q[1], q[2]), 0.5);
          const fromA = b.cutA || (!b.cutB && b.link.role === 'source'), off = Math.min(lenPx * 0.22, rr * 2.4);
          const c = fromA ? G.add(endA, G.mul(ax, off)) : G.sub(endB, G.mul(ax, off)); const col = LC[b.link.ci];
          ctx.beginPath(); ctx.arc(c.x, c.y, rr, 0, Math.PI * 2);
          if (b.link.role === 'use') { ctx.fillStyle = col; ctx.fill(); } else { ctx.fillStyle = C.paper; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = col; ctx.stroke(); }
          const t = b.link.code; text(t, c.x, c.y + 0.5, 700, Math.round(rr * (t.length > 1 ? 0.95 : 1.15)), b.link.role === 'use' ? '#fff' : col);
        }
      }
      ctx.restore();
      // numéros de rangs et délignage
      if (z > 0.05) {
        const dirx = { x: Math.cos(res.ang), y: Math.sin(res.ang) };
        // les numéros se placent sur la partie du rang réellement dans la pièce (pas au milieu de la bande)
        const swo = res.outer ? [res.outer.map((v) => ({ x: v.y, y: v.x }))] : null, swh = (res.holes || []).map((H) => H.map((v) => ({ x: v.y, y: v.x })));
        const coverAt = (row, xv) => {
          let iv = G.intervalsAtY(swo, xv); if (swh.length) iv = G.subtractIntervals(iv, G.mergeIntervals(swh.flatMap((H) => G.intervalsAtY([H], xv))));
          let best = null; iv.forEach((v) => { const a = Math.max(v[0], row.ya), b = Math.min(v[1], row.yb); if (b - a > 0.3 && (!best || b - a > best[1] - best[0])) best = [a, b]; }); return best;
        };
        const labelSpot = (row, x0, x1, xl) => {
          if (!swo) return { x: xl, y: (row.ya + row.yb) / 2, h: row.yb - row.ya };
          let c = coverAt(row, xl), x = xl;
          for (let t = 1; t <= 16 && !c; t++) { x = x1 - ((x1 - x0) * t) / 17; c = coverAt(row, x); }
          return c ? { x, y: (c[0] + c[1]) / 2, h: c[1] - c[0] } : { x: xl, y: (row.ya + row.yb) / 2, h: row.yb - row.ya };
        };
        const showN = P.W * z >= 13 && !S.hideBoardNums; // assez de place : chaque lame porte son numéro de pose
        const fsN = Math.max(9, Math.min(13, Math.round(P.W * z * 0.3)));
        const boardLabel = (row, pc, extra) => {
          const lenPx = (pc.x1 - pc.x0) * z; if (lenPx < 14) return;
          const sp = labelSpot(row, pc.x0, pc.x1, (pc.x0 + pc.x1) / 2); const hPx = sp.h * z;
          const lines = [{ t: String(pc.n), w: 700, px: fsN, col: C.ink }];
          const cut = pc.kind === 'cut' ? { t: Math.round(pc.len) + ' mm', w: 600, px: 9, col: C.red } : null;
          if (cut) lines.push(cut); if (extra) lines.push({ t: extra, w: 600, px: 9, col: C.red });
          const tot = () => lines.reduce((a, l) => a + l.px + 2, 0);
          while (lines.length > 1 && tot() > Math.max(hPx - 2, fsN + 2)) lines.splice(lines.includes(cut) && lines.length > 2 ? lines.indexOf(cut) : lines.length - 1, 1);
          const wid = (l) => { ctx.font = font(l.w, l.px); return ctx.measureText(l.t).width; };
          if (extra && lines.length === 1) {
            // pas la hauteur pour 2 lignes : la largeur de délignage se met à côté du numéro
            const ex = { t: extra, w: 600, px: 9, col: C.red }; const w0 = wid(lines[0]), w1 = wid(ex);
            if (w0 + w1 + 14 <= lenPx) {
              const c = App.w2s(G.rot({ x: sp.x, y: sp.y }, res.ang)); const Hh = fsN + 2; const thin1 = hPx < Hh + 1;
              ctx.save(); ctx.translate(c.x, c.y); ctx.rotate(upright(-res.ang)); const x0 = -(w0 + w1 + 6) / 2;
              if (thin1) { ctx.fillStyle = C.paper; ctx.fillRect(x0 - 3, -Hh / 2, w0 + w1 + 12, Hh); }
              text(lines[0].t, x0, 0.5, lines[0].w, lines[0].px, lines[0].col, 'left'); text(ex.t, x0 + w0 + 6, 0.5, ex.w, ex.px, ex.col, 'left');
              ctx.restore(); return;
            }
          }
          for (let i = lines.length - 1; i > 0; i--) if (wid(lines[i]) + 6 > lenPx) lines.splice(i, 1);
          if (wid(lines[0]) + 4 > lenPx) return;
          const c = App.w2s(G.rot({ x: sp.x, y: sp.y }, res.ang)); const H = tot(); const thin = hPx < H + 1;
          ctx.save(); ctx.translate(c.x, c.y); ctx.rotate(upright(-res.ang));
          if (thin) { const bw = Math.max(...lines.map(wid)) + 6; ctx.fillStyle = C.paper; ctx.fillRect(-bw / 2, -H / 2, bw, H); }
          let y = -H / 2; for (const l of lines) { text(l.t, 0, y + (l.px + 2) / 2 + 0.5, l.w, l.px, l.col); y += l.px + 2; }
          ctx.restore();
        };
        res.rows.forEach((row) => {
          if (!row.runs.length) return;
          const ru = row.runs.reduce((m, r) => (r.x1 > m.x1 ? r : m), row.runs[0]);
          if (showN) {
            // largeur de délignage : sur la 1re lame du rang (côté départ), ou là où le rang est délignée
            let ripPc = null, ripTxt = null;
            if (row.ripMax < P.W - 0.5) { ripPc = ru.pieces.reduce((m, pc) => (pc.x1 > m.x1 ? pc : m), ru.pieces[0]); ripTxt = '↕ ' + Math.round(row.ripMax) + ' mm'; }
            else if (row.ripMin < P.W - 2 && swo) {
              for (const r2 of row.runs) for (const pc of r2.pieces) { if (ripPc) break; for (let t = 1; t < 6; t++) { const c = coverAt(row, pc.x0 + ((pc.x1 - pc.x0) * t) / 6); if (c && c[1] - c[0] < P.W - 2) { ripPc = pc; ripTxt = '↕ ' + Math.round(c[1] - c[0]) + ' mm'; break; } } }
            }
            row.runs.forEach((r2) => r2.pieces.forEach((pc) => boardLabel(row, pc, pc === ripPc ? ripTxt : null)));
            return;
          }
          const sp = labelSpot(row, ru.x0, ru.x1, Math.max(ru.x0 + 1, ru.x1 - 25 / z));
          const thin = sp.h * z < 12; // bande trop fine pour le texte : petite étiquette sur fond papier
          const tag = (str, q, col, align) => { if (thin) { ctx.font = font(600, 9); const tw = ctx.measureText(str).width; const x0 = align === 'right' ? q.x - tw - 2 : align === 'left' ? q.x - 2 : q.x - tw / 2 - 2; ctx.fillStyle = C.paper; ctx.fillRect(x0, q.y - 6, tw + 4, 12); } text(str, q.x, q.y, 600, 9, col, align); };
          const q = App.w2s(G.rot({ x: sp.x, y: sp.y }, res.ang));
          if (row.num === 1 || row.num % 5 === 0) tag('rang ' + row.num, q, C.ink, 'center');
          if (row.ripMax < P.W - 0.5 && z > 0.09) {
            // largeur du délignage juste à côté du numéro, vers l'intérieur de la pièce
            const inward = (ru.x0 + ru.x1) / 2 >= sp.x ? 100 : -100; const u = G.norm(G.sub(App.w2s(G.rot({ x: sp.x + inward, y: sp.y }, res.ang)), q));
            ctx.font = font(600, 9); const lw2 = (row.num === 1 || row.num % 5 === 0) ? ctx.measureText('rang ' + row.num).width / 2 + 6 : 4; const side = Math.abs(u.x) > 0.5; const q2 = side ? { x: q.x + u.x * lw2, y: q.y } : { x: q.x, y: q.y + (u.y > 0 ? 13 : -13) };
            const str = Math.round(row.ripMax) + ' mm'; ctx.font = font(600, 9);
            const room = Math.abs((inward > 0 ? ru.x1 : ru.x0) - sp.x) * z, need = (side ? ctx.measureText(str).width : 10) + 16;
            if (room >= need) tag(str, q2, C.red, side ? (u.x > 0 ? 'left' : 'right') : 'center');
            else if (side) { const q4 = { x: q.x - u.x * lw2, y: q.y }; const a4 = u.x > 0 ? 'right' : 'left'; const tw = ctx.measureText(str).width; ctx.fillStyle = C.paper; ctx.fillRect(a4 === 'right' ? q4.x - tw - 2 : q4.x - 2, q4.y - 6, tw + 4, 12); text(str, q4.x, q4.y, 600, 9, C.red, a4); } // pas la place dans la pièce : de l'autre côté du numéro, sur fond papier
          } else if (row.ripMin < P.W - 2 && z > 0.09 && swo) {
            // rang entier ici mais délignée ailleurs (le long d'un autre mur) : on l'indique là où il est délignée
            let spot = null;
            for (const r2 of row.runs) for (let t = 0; t <= 24 && !spot; t++) { const xv = r2.x1 - 30 / z - ((r2.x1 - r2.x0 - 60 / z) * t) / 24; const c = coverAt(row, xv); if (c && c[1] - c[0] < P.W - 2) spot = { x: xv, y: (c[0] + c[1]) / 2, h: c[1] - c[0] }; }
            if (spot) { const q3 = App.w2s(G.rot(spot, res.ang)); tag(Math.round(spot.h) + ' mm', q3, C.red, 'center'); }
          }
        });
      }
      // départ
      if (res.lead && res.startEdgeIdx != null) {
        const i = res.startEdgeIdx, n = r.pts.length, a = r.pts[i], b = r.pts[(i + 1) % n];
        const la = G.rot(a, -res.ang), lb = G.rot(b, -res.ang); const corner = la.x > lb.x ? a : b; const other = corner === a ? b : a;
        const c = App.w2s(corner), o = App.w2s(other); const d = G.norm(G.sub(o, c)); const nrm = { x: -d.y, y: d.x };
        const inward = G.add(c, G.mul(G.norm(G.sub(App.w2s(G.centroid(r.pts)), c)), 1));
        const side = G.dot(G.sub(inward, c), nrm) > 0 ? 1 : -1;
        const tip = G.add(G.add(c, G.mul(d, 16)), G.mul(nrm, 16 * side));
        ctx.fillStyle = C.red; ctx.beginPath(); ctx.moveTo(tip.x, tip.y); ctx.lineTo(tip.x + d.x * 22 - nrm.x * 0 * side, tip.y + d.y * 22); ctx.lineTo(tip.x + nrm.x * 10 * side, tip.y + nrm.y * 10 * side); ctx.closePath(); ctx.fill();
        if (z > 0.04) text('Départ', tip.x + d.x * 30 + nrm.x * 12 * side, tip.y + d.y * 30 + nrm.y * 12 * side, 700, 11, C.red, 'left');
      }
    }
    // lame touchée : sa partenaire (chute ou lame d'origine) entourée de la même couleur, et un trait qui les relie
    if (links && S.boardSel && S.sel && S.sel.id === S.boardSel.id && cal.results[S.boardSel.id]) {
      const g = cal.results[S.boardSel.id].group, me = (cal.polys[S.boardSel.id] || []).find((x) => x.n === S.boardSel.n);
      if (me && me.link) {
        let mate = null; for (const r of rooms) { const res = cal.results[r.id]; if (!res || res.group !== g) continue; const m = (cal.polys[r.id] || []).find((x) => x.n === me.link.other); if (m) { mate = m; break; } }
        if (mate) {
          const col = LC[me.link.ci], ca = App.w2s(G.centroid(me.poly)), cb = App.w2s(G.centroid(mate.poly));
          ctx.save(); path(mate.poly); ctx.strokeStyle = col; ctx.lineWidth = 3; ctx.stroke();
          ctx.setLineDash([6, 5]); ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(ca.x, ca.y); ctx.lineTo(cb.x, cb.y); ctx.stroke(); ctx.restore();
        }
      }
    }
  }

  function hatch(pts, col, step = 9, ang = Math.PI / 4) {
    ctx.save(); path(pts); ctx.clip(); const bb = G.bbox(pts.map(App.w2s)); ctx.strokeStyle = col; ctx.lineWidth = 0.8; ctx.beginPath();
    const d = Math.hypot(bb.w, bb.h); for (let t = -d; t < d; t += step) { ctx.moveTo(bb.x0 + t, bb.y1); ctx.lineTo(bb.x0 + t + bb.h, bb.y0); }
    ctx.stroke(); ctx.restore();
  }

  function tiles(pts) {
    const z = S.view.z; const step = 600 * z; if (step < 5) return;
    ctx.save(); path(pts); ctx.clip(); const bb = G.bbox(pts.map(App.w2s)); ctx.strokeStyle = C.ink4; ctx.lineWidth = 0.7; ctx.beginPath();
    const o = App.w2s({ x: 0, y: 0 }); const x0 = o.x + Math.floor((bb.x0 - o.x) / step) * step, y0 = o.y + Math.floor((bb.y0 - o.y) / step) * step;
    for (let x = x0; x < bb.x1; x += step) { ctx.moveTo(x, bb.y0); ctx.lineTo(x, bb.y1); } for (let y = y0; y < bb.y1; y += step) { ctx.moveTo(bb.x0, y); ctx.lineTo(bb.x1, y); }
    ctx.stroke(); ctx.restore();
  }
  function drawZone(zn, over) {
    const z = S.view.z;
    if (zn.drop) { // faux plafond : hachures fines en biais (sous le mobilier), puis contour tireté et étiquette par-dessus
      if (!over) { ctx.save(); path(zn.pts); ctx.clip(); const bb = G.bbox(zn.pts.map(App.w2s)); const st = Math.max(7, Math.min(14, 220 * z)); ctx.strokeStyle = C.ink3; ctx.lineWidth = 0.7; ctx.beginPath(); for (let x = bb.x0 - bb.h; x < bb.x1; x += st) { ctx.moveTo(x, bb.y1); ctx.lineTo(x + bb.h, bb.y0); } ctx.stroke(); ctx.restore(); return; }
      path(zn.pts); ctx.setLineDash([6, 3, 1.5, 3]); ctx.strokeStyle = C.ink2; ctx.lineWidth = 1.1; ctx.stroke(); ctx.setLineDash([]);
      if (z > 0.035) { const room = App.rooms().find((r) => G.pointInPoly(G.centroid(zn.pts), r.pts)), Hc = room ? App.feat.ceiling(room) : 250; const c = App.w2s(G.centroid(zn.pts)); const lbl = `Faux plafond −${App.fmtCm(zn.drop * 10, 0)} cm · ${((Hc - zn.drop) / 100).toLocaleString('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} m`; ctx.font = font(600, 10); const tw = ctx.measureText(lbl).width; ctx.fillStyle = C.paper; ctx.fillRect(c.x - tw / 2 - 3, c.y - 7, tw + 6, 14); text(lbl, c.x, c.y, 600, 10, C.ink2); }
      return;
    } ctx.save(); path(zn.pts); ctx.clip(); const bb = G.bbox(zn.pts.map(App.w2s)); ctx.fillStyle = C.ink3; const st = Math.max(5, Math.min(9, 160 * z));
    for (let y = bb.y0; y < bb.y1; y += st) for (let x = bb.x0 + ((Math.round(y / st) % 2) * st) / 2; x < bb.x1; x += st) { ctx.fillRect(x, y, 1.2, 1.2); }
    ctx.restore(); path(zn.pts); ctx.setLineDash([2, 3]); ctx.strokeStyle = C.ink2; ctx.lineWidth = 1; ctx.stroke(); ctx.setLineDash([]);
    if (z > 0.035) { const c = App.w2s(G.centroid(zn.pts)); const f2 = (v) => (v / 100).toLocaleString('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }); const lbl = zn.hmin ? `${f2(zn.hmin)} → ${f2(zn.hmax || 180)} m` : `< ${f2(zn.hmax || 180)} m`; ctx.font = font(600, 10); const tw = ctx.measureText(lbl).width; ctx.fillStyle = C.paper; ctx.fillRect(c.x - tw / 2 - 3, c.y - 7, tw + 6, 14); text(lbl, c.x, c.y, 600, 10, C.ink2); }
  }
  function drawStep() {
    const st = S.step; const r = App.byId(st.id); if (!r) return; const res = (App.calepinage().results || {})[st.id]; if (!res) return;
    const row = res.rows[st.row - 1]; if (!row) return;
    const x0 = Math.min(...row.runs.map((u) => u.x0)), x1 = Math.max(...row.runs.map((u) => u.x1));
    const q = [{ x: x0, y: row.ya }, { x: x1, y: row.ya }, { x: x1, y: row.yb }, { x: x0, y: row.yb }].map((p) => G.rot(p, res.ang));
    path(q); ctx.strokeStyle = C.red; ctx.lineWidth = 2.5; ctx.stroke();
    // lames du rang numérotées
    row.runs.forEach((ru) => ru.pieces.forEach((pc, k) => { const c = App.w2s(G.rot({ x: (pc.x0 + pc.x1) / 2, y: (row.ya + row.yb) / 2 }, res.ang)); const ang = upright(-res.ang); ctx.save(); ctx.translate(c.x, c.y); ctx.rotate(ang); ctx.font = font(700, 11); const t = (pc.n ? pc.n + ' · ' : '') + Math.round(pc.len); const tw = ctx.measureText(t).width; ctx.fillStyle = pc.kind === 'cut' ? C.red : C.ink; ctx.fillRect(-tw / 2 - 4, -8, tw + 8, 16); ctx.fillStyle = C.paper; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(t, 0, 0.5); ctx.restore(); }));
  }

  function drawObstacle(s) {
    const sel = S.sel && S.sel.id === s.id;
    if (s.kind === 'poteau') { path(s.pts); if (s.h) { ctx.fillStyle = C.ink; ctx.globalAlpha = 0.38; ctx.fill(); ctx.globalAlpha = 1; ctx.strokeStyle = C.ink; ctx.lineWidth = 1.2; ctx.stroke(); } else { ctx.fillStyle = C.ink; ctx.fill(); } return; }
    path(s.pts); ctx.fillStyle = C.paper; ctx.fill();
    if (s.kind === 'escalier' && App.stairs) { const lay = App.stairs.layout(s); if (lay) { drawStair(s, lay); return; } }
    if (s.kind === 'escalier') {
      // marches
      const bb = G.bbox(s.pts); const lp = s.pts; const lens = lp.map((p, i) => G.dist(p, lp[(i + 1) % lp.length]));
      const i0 = lens.indexOf(Math.max(...lens)); const a = lp[i0], b = lp[(i0 + 1) % lp.length]; const dir = G.norm(G.sub(b, a));
      ctx.save(); path(s.pts); ctx.clip(); ctx.strokeStyle = C.ink3; ctx.lineWidth = 0.8; ctx.beginPath();
      const L = G.dist(a, b), nrm = G.perp(dir); for (let t = 250; t < L; t += 250) { const p = G.add(a, G.mul(dir, t)); const q1 = App.w2s(G.add(p, G.mul(nrm, -20000))), q2 = App.w2s(G.add(p, G.mul(nrm, 20000))); ctx.moveTo(q1.x, q1.y); ctx.lineTo(q2.x, q2.y); }
      ctx.stroke(); ctx.restore();
      path(s.pts); ctx.strokeStyle = C.ink; ctx.lineWidth = 1.2; ctx.stroke();
      const c = App.w2s(G.centroid(s.pts));
      const dirTxt = s.stair && s.stair.dir === 'descend' ? 'Descend' : 'Monte';
      ctx.fillStyle = C.paper; ctx.fillRect(c.x - 34, c.y - 16, 68, 32);
      text(dirTxt, c.x, c.y - 5, 700, 11, C.ink); text((s.stair && s.stair.steps ? s.stair.steps + ' marches' : 'Escalier'), c.x, c.y + 8, 300, 10, C.ink2);
      return;
    }
    hatch(s.pts, C.ink4, 8);
    path(s.pts); ctx.strokeStyle = C.ink2; ctx.lineWidth = 1; ctx.stroke();
    if (S.view.z > 0.04 && s.name) { const c = App.w2s(G.centroid(s.pts)); text(s.name, c.x, c.y, 500, 10, C.ink2); }
  }

  /* escalier : marches le long de la ligne de foulée, rayonnantes dans les tournants, flèche vers l'arrivée */
  function drawStair(s, lay) {
    const W = (p) => App.w2s(lay.fr.from(p)); const tr = App.stairs.treads(s, lay);
    ctx.save(); path(s.pts); ctx.clip();
    for (const c of lay.corners) { const q = [{ x: c.cell.x0, y: c.cell.y0 }, { x: c.cell.x1, y: c.cell.y0 }, { x: c.cell.x1, y: c.cell.y1 }, { x: c.cell.x0, y: c.cell.y1 }].map(W); ctx.beginPath(); q.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y))); ctx.closePath(); ctx.fillStyle = C.ink5; ctx.globalAlpha = 0.5; ctx.fill(); ctx.globalAlpha = 1; }
    ctx.strokeStyle = C.ink2; ctx.lineWidth = 1; ctx.beginPath();
    for (const l of tr.lines) { const a = W(l.a), b = W(l.b); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); }
    ctx.stroke(); ctx.restore();
    path(s.pts); ctx.strokeStyle = C.ink; ctx.lineWidth = 1.4; ctx.stroke();
    // ligne de foulée
    const P = lay.path.map(W); ctx.strokeStyle = C.ink; ctx.lineWidth = 1.4; ctx.beginPath(); P.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y))); ctx.stroke();
    const st = P[0]; ctx.fillStyle = C.paper; ctx.strokeStyle = C.ink; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.arc(st.x, st.y, 5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    const e = P[P.length - 1], e0 = P[P.length - 2], u = G.norm(G.sub(e, e0)), nn = { x: -u.y, y: u.x };
    ctx.fillStyle = C.ink; ctx.beginPath(); ctx.moveTo(e.x, e.y); ctx.lineTo(e.x - u.x * 12 + nn.x * 6, e.y - u.y * 12 + nn.y * 6); ctx.lineTo(e.x - u.x * 12 - nn.x * 6, e.y - u.y * 12 - nn.y * 6); ctx.closePath(); ctx.fill();
    // numéros des marches
    const tread = (lay.L / tr.n) * S.view.z;
    if (tread > 15) tr.nums.forEach((p, k) => { const q = W(p); const t = String(k + 1); ctx.font = font(600, 9); const tw = ctx.measureText(t).width; ctx.fillStyle = C.paper; ctx.fillRect(q.x - tw / 2 - 2, q.y - 6, tw + 4, 12); text(t, q.x, q.y + 0.5, 600, 9, k === 0 || k === tr.n - 1 ? C.ink : C.ink3); });
    // garde-corps de la trémie
    if (s.stair && s.stair.dir === 'descend') { const gd = App.stairs.guard(s); if (gd.type !== 'aucun') for (const e of App.stairs.openEdges(s)) { const o = G.norm(G.perp(G.sub(e.b, e.a))), m = G.lerp(e.a, e.b, 0.5), ins = G.pointInPoly(G.add(m, G.mul(o, 5)), s.pts) ? o : G.mul(o, -1), t = gd.type === 'plein' ? gd.th : 40; const q = [e.a, e.b, G.add(e.b, G.mul(ins, t)), G.add(e.a, G.mul(ins, t))]; path(q); ctx.fillStyle = gd.type === 'plein' ? C.ink : C.paper; ctx.globalAlpha = gd.type === 'plein' ? 0.38 : 1; ctx.fill(); ctx.globalAlpha = 1; ctx.strokeStyle = C.ink; ctx.lineWidth = 1.2; ctx.stroke(); } }
    // étiquette au départ
    const dirTxt = s.stair && s.stair.dir === 'descend' ? 'Descend' : 'Monte'; const sub = `${tr.n} marches${lay.kind !== 'Droit' ? ' · ' + lay.kind.toLowerCase() : ''}`;
    ctx.font = font(300, 10); const w = Math.max(54, ctx.measureText(sub).width + 14); const lp = G.sub(st, G.mul(G.norm(G.sub(P[1], P[0])), 26));
    ctx.fillStyle = C.paper; ctx.fillRect(lp.x - w / 2, lp.y - 15, w, 30); ctx.strokeStyle = C.ink; ctx.lineWidth = 1; ctx.strokeRect(lp.x - w / 2, lp.y - 15, w, 30);
    text(dirTxt, lp.x, lp.y - 5, 800, 11, C.ink); text(sub, lp.x, lp.y + 8, 300, 10, C.ink2);
  }

  function drawFree(s) {
    path(s.pts); ctx.strokeStyle = C.ink; ctx.lineWidth = 1.2; ctx.setLineDash([]); ctx.stroke();
    if (s.name && S.view.z > 0.03) { const c = App.w2s(G.centroid(s.pts)); text(s.name, c.x, c.y, 500, 10, C.ink2); }
  }

  function drawFurniture(s, faint) {
    ctx.save();
    if (s.round) { const c = App.w2s(G.centroid(s.pts)); const r = (G.dist(s.pts[0], s.pts[2]) / 2 / Math.SQRT2) * S.view.z; ctx.beginPath(); ctx.ellipse(c.x, c.y, (G.dist(s.pts[0], s.pts[1]) / 2) * S.view.z, (G.dist(s.pts[1], s.pts[2]) / 2) * S.view.z, -Math.atan2(s.pts[1].y - s.pts[0].y, s.pts[1].x - s.pts[0].x), 0, Math.PI * 2); }
    else path(s.pts);
    if (faint) { ctx.setLineDash([4, 3]); ctx.strokeStyle = C.ink2; ctx.lineWidth = 1; ctx.stroke(); ctx.restore(); return; }
    // meuble modélisé (vasques, WC, étagères…) : contour et détails du symbole
    const md = !s.round && s.pts.length === 4 && PL.furnModel ? (() => { const P = s.pts, U = G.norm(G.sub(P[1], P[0])), V = G.norm(G.sub(P[3], P[0])), w = G.dist(P[0], P[1]), d = G.dist(P[0], P[3]); const M = PL.furnModel(s.lib, w, d, s); return M && { M, at: ([u, v]) => G.add(G.add(P[0], G.mul(U, u)), G.mul(V, v)) }; })() : null;
    if (md && md.M.outline) { ctx.beginPath(); path(md.M.outline.map(md.at)); }
    if (md && md.M.dash) ctx.setLineDash([6, 4]);
    if (!md || md.M.fill) { ctx.fillStyle = C.paper; ctx.globalAlpha = md && md.M.dash ? 0.55 : 0.92; ctx.fill(); ctx.globalAlpha = 1; }
    const FIT = App.stack && s.on ? App.stack.fit(s) : null, BAD = FIT && (FIT.over || FIT.tall);
    ctx.strokeStyle = BAD ? C.red : md && !md.M.fill ? C.ink2 : C.ink; ctx.lineWidth = BAD ? 2 : md && !md.M.fill ? 1 : 1.2; ctx.stroke(); ctx.setLineDash([]);
    if (md && S.view.z > 0.025) { ctx.lineWidth = 0.8; for (const q of md.M.plan) { const W = q.pts.map(md.at).map(App.w2s); ctx.beginPath(); W.forEach((p, k) => (k ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y))); if (!q.open) ctx.closePath(); if (q.dash) ctx.setLineDash([4, 3]); ctx.stroke(); ctx.setLineDash([]); } }
    // détail : oreillers pour les lits, dossier et accoudoirs pour les canapés
    const sp = App.sofaParts && App.sofaParts(s);
    if (sp) { ctx.lineWidth = 0.8; for (const q of sp.back.concat(sp.arms)) { path(q); ctx.stroke(); } }
    if (/^lit/.test(s.lib || '') && s.pts.length === 4) {
      const a = s.pts[0], b = s.pts[1], c = s.pts[2], d = s.pts[3]; const hd = G.lerp(d, a, 0.12), hc = G.lerp(c, b, 0.12);
      const q1 = App.w2s(hd), q2 = App.w2s(hc); ctx.beginPath(); ctx.moveTo(q1.x, q1.y); ctx.lineTo(q2.x, q2.y); ctx.lineWidth = 0.8; ctx.stroke();
    }
    ctx.restore();
    if (S.view.z > 0.035 && s.name) { const it = s.lib && PL.lib.furniture.find((x) => x.id === s.lib); const lbl = it && it.short != null && s.name === it.name ? it.short : s.name.replace(/ \(type .*\)/, ''); if (lbl) { const c = App.w2s(G.centroid(s.pts)); if (App.stack && App.stack.ceil(s)) c.y -= Math.max(G.dist(s.pts[0], s.pts[3]), G.dist(s.pts[0], s.pts[1]) * 0.3) * S.view.z / 2 + 9; // luminaire : nom au-dessus du symbole, pour ne pas couvrir celui de la table
 const dk = s.on && App.stack ? App.stack.deck(s) : null; const two = dk && App.stack.decks(App.stack.support(s)).length > 1; const t2 = lbl + (two ? ' · ' + dk.name.replace('étage ', 'ét. ') : ''); ctx.font = font(500, 10); const small = it && it.put && !(S.sel && S.sel.id === s.id) && ctx.measureText(t2).width > Math.max(G.dist(App.w2s(s.pts[0]), App.w2s(s.pts[1])), G.dist(App.w2s(s.pts[1]), App.w2s(s.pts[2]))) + 6; if (!small) text(t2, c.x, c.y, 500, 10, C.ink2); } }
  }

  function drawOpenings(rooms, selOp) {
    const z = S.view.z; const selLink = selOp && selOp.o.link;
    const items = [];
    for (const r of rooms) for (const o of r.openings || []) {
      const g = App.ops.geo(r, o); if (!g) continue;
      let T = POCHE; if (o.link) { const tw = App.ops.twin(r, o); if (tw) { const tg = App.ops.geo(tw.room, tw.o); if (tg) T = Math.max(0, Math.min(POCHE, -G.dot(G.sub(tg.p0, g.p0), g.nin))); } }
      items.push({ r, o, g, T, isSel: !!(selOp && (o.oid === selOp.o.oid || (selLink && o.link === selLink))) });
    }
    // 1. trouées dans les murs (toutes d'abord, pour ne pas effacer le symbole de la pièce voisine)
    for (const it of items) {
      const { p0, p1, nin } = it.g; const out = G.mul(nin, -1); const e = it.T + (it.o.link ? 0.5 / z : 4);
      const gap = [G.add(p0, G.mul(nin, 2 / z)), G.add(p1, G.mul(nin, 2 / z)), G.add(p1, G.mul(out, e)), G.add(p0, G.mul(out, e))];
      path(gap); ctx.fillStyle = C.paper; ctx.fill();
      if (calShown && it.o.link) calPatch(gap); // seuil centré : les lames qui entrent dans l'embrasure restent visibles
      if (it.isSel) { path(gap); ctx.fillStyle = C.red; ctx.globalAlpha = 0.14; ctx.fill(); ctx.globalAlpha = 1; }
    }
    // 2. tableaux et symboles
    for (const { r, o, g, T, isSel } of items) {
      const { d, nin, p0, p1 } = g; const w = g.w; const col = isSel ? C.red : C.ink; const out = G.mul(nin, -1);
      ctx.strokeStyle = col; ctx.lineWidth = isSel ? 1.6 : 1;
      if (T > 15) { const jamb = (p) => segLine(p, G.add(p, G.mul(out, T))); jamb(p0); jamb(p1); }
      if (T > 15 && o.link && (App.ops.DOORS.includes(o.type) || o.type === 'passage') && !(o.sill > 0)) { /* barre de seuil fine, au joint du calepinage (milieu du mur, ou sous la porte) */
        const tw = App.ops.twin(r, o), Pq = Object.assign({}, PL.layout.DEFAULTS, S.p.parquet || {});
        if (tw && String(o.oid) < String(tw.o.oid) && Pq.doorMid !== false && (r.parquet !== false || tw.room.parquet !== false)) {
          const at = PL.layout.doorJointAt(r, o, App.shapesOn(r.floor).filter((x) => x.kind === 'piece'), Pq, T), jw = Math.min(Pq.doorJoint || 20, 40) + 12, a = Math.max(-jw / 2, at - jw / 2), b = Math.min(T + jw / 2, at + jw / 2);
          path([G.add(p0, G.mul(out, a)), G.add(p1, G.mul(out, a)), G.add(p1, G.mul(out, b)), G.add(p0, G.mul(out, b))]); ctx.fillStyle = '#d9d3c6'; ctx.fill(); ctx.lineWidth = 0.8; ctx.stroke(); ctx.lineWidth = isSel ? 1.6 : 1;
        }
      }
      else { const tk = 5 / z; segLine(G.add(p0, G.mul(nin, tk)), G.add(p0, G.mul(out, tk))); segLine(G.add(p1, G.mul(nin, tk)), G.add(p1, G.mul(out, tk))); }
      const t = o.type;
      if (o.sw !== 0) {
        if (t === 'porte' || t === 'porte2' || t === 'porte-fenetre' || t === 'fenetre') {
          const side = o.out ? -1 : 1;
          if (t === 'fenetre') for (const f of [0.35, 0.65]) segLine(G.add(p0, G.mul(out, T * f)), G.add(p1, G.mul(out, T * f)));
          const leaves = App.ops.leaves(o) === 1 ? [[o.hinge === 'd' ? p1 : p0, w, o.hinge === 'd' ? -1 : 1]] : [[p0, w / 2, 1], [p1, w / 2, -1]];
          for (const [h, lw, sg] of leaves) {
            const tip = G.add(h, G.mul(nin, lw * side)); const hs = App.w2s(h), ts = App.w2s(tip), closed = App.w2s(G.add(h, G.mul(d, lw * sg)));
            ctx.lineWidth = isSel ? 2.4 : 1.6; ctx.beginPath(); ctx.moveTo(hs.x, hs.y); ctx.lineTo(ts.x, ts.y); ctx.stroke();
            const a0 = Math.atan2(ts.y - hs.y, ts.x - hs.x), a1 = Math.atan2(closed.y - hs.y, closed.x - hs.x); const da = G.normAng(a1 - a0);
            ctx.lineWidth = isSel ? 1.2 : 0.8; ctx.setLineDash([3, 3]); ctx.beginPath(); ctx.arc(hs.x, hs.y, lw * z, a0, a0 + da, da < 0); ctx.stroke(); ctx.setLineDash([]);
            if (isSel && t === 'porte') { ctx.fillStyle = C.red; ctx.beginPath(); ctx.arc(hs.x, hs.y, 4, 0, Math.PI * 2); ctx.fill(); }
          }
          if (t === 'porte-fenetre') { ctx.lineWidth = 0.8; segLine(G.add(p0, G.mul(out, T * 0.5)), G.add(p1, G.mul(out, T * 0.5))); }
        } else if (t === 'coulissante' || t === 'galandage') {
          const side = o.out ? -1 : 1; const from = o.hinge === 'd' ? p1 : p0, to = o.hinge === 'd' ? p0 : p1; const off = G.mul(nin, side * 45);
          const leafA = t === 'galandage' ? G.add(from, G.mul(G.sub(from, to), 0.05)) : from;
          ctx.lineWidth = isSel ? 3.2 : 2.4; segLine(G.add(leafA, off), G.add(to, off)); ctx.lineWidth = 1;
          if (t === 'galandage') { ctx.setLineDash([4, 3]); segLine(G.add(from, G.mul(out, T / 2)), G.add(G.add(from, G.mul(G.sub(from, to), 1)), G.mul(out, T / 2))); ctx.setLineDash([]); }
          const am = App.w2s(G.add(G.lerp(from, to, 0.5), G.mul(nin, side * 160))), ad = G.norm(G.sub(App.w2s(from), App.w2s(to)));
          ctx.beginPath(); ctx.moveTo(am.x - ad.x * 10, am.y - ad.y * 10); ctx.lineTo(am.x + ad.x * 10, am.y + ad.y * 10); ctx.moveTo(am.x + ad.x * 10 - ad.y * 4 - ad.x * 4, am.y + ad.y * 10 + ad.x * 4 - ad.y * 4); ctx.lineTo(am.x + ad.x * 10, am.y + ad.y * 10); ctx.lineTo(am.x + ad.x * 10 + ad.y * 4 - ad.x * 4, am.y + ad.y * 10 - ad.x * 4 - ad.y * 4); ctx.stroke();
        } else if (t === 'velux') { const dv = Math.round((o.h || 980) * 0.72), up = o.up ?? 150, a0 = G.add(p0, G.mul(nin, up)), a1 = G.add(p1, G.mul(nin, up)); const q = [a0, a1, G.add(a1, G.mul(nin, dv)), G.add(a0, G.mul(nin, dv))]; ctx.setLineDash([4, 3]); path(q); ctx.stroke(); ctx.setLineDash([]); }
        else if (t !== 'passage') {
          const fr = t === 'baie' ? [0.25, 0.5, 0.75] : t === 'fixe' ? [0.5] : [0.35, 0.65];
          for (const f of fr) segLine(G.add(p0, G.mul(out, T * f)), G.add(p1, G.mul(out, T * f)));
          if (t === 'baie') { ctx.lineWidth = isSel ? 2.6 : 2; segLine(G.add(p0, G.mul(out, T * 0.38)), G.add(G.lerp(p0, p1, 0.55), G.mul(out, T * 0.38))); segLine(G.add(G.lerp(p0, p1, 0.45), G.mul(out, T * 0.62)), G.add(p1, G.mul(out, T * 0.62))); }
        }
      }
      if (t === 'garage') { ctx.save(); ctx.setLineDash([6, 4]); ctx.lineWidth = isSel ? 2 : 1.4; segLine(G.add(p0, G.mul(out, T * 0.5)), G.add(p1, G.mul(out, T * 0.5))); ctx.restore(); } // porte de garage : tablier en tirets
      if (t === 'sautdeloup') { // puits de lumière dehors, devant la fenêtre
        const dw = o.well || 500, a0 = G.add(G.add(p0, G.mul(out, T)), G.mul(d, -100)), a1 = G.add(G.add(p1, G.mul(out, T)), G.mul(d, 100));
        ctx.save(); ctx.setLineDash([5, 3]); ctx.lineWidth = isSel ? 1.4 : 1; ctx.strokeStyle = col; ctx.beginPath(); [a0, G.add(a0, G.mul(out, dw)), G.add(a1, G.mul(out, dw)), a1].map(App.w2s).forEach((q, k) => (k ? ctx.lineTo(q.x, q.y) : ctx.moveTo(q.x, q.y))); ctx.stroke(); ctx.restore();
        if (z > 0.04) { const c = App.w2s(G.add(G.lerp(a0, a1, 0.5), G.mul(out, dw / 2))); text('saut de loup', c.x, c.y, 400, 9, C.ink2); }
      }
      if (isSel && o.oid === selOp.o.oid) {
        const s0 = App.w2s(p0), s1 = App.w2s(p1);
        for (const q of [s0, s1]) { ctx.fillStyle = C.paper; ctx.strokeStyle = C.red; ctx.lineWidth = 2; ctx.fillRect(q.x - 6, q.y - 6, 12, 12); ctx.strokeRect(q.x - 6, q.y - 6, 12, 12); }
        App.opHandles = { oid: o.oid, s0, s1 };
      }
    }
  }

  function drawRoomLabel(r, cal) {
    const z = S.view.z; if (z < 0.012) return;
    const c = App.w2s(PL.geom.centroid(r.pts)); let inside = G.pointInPoly(App.s2w(c), r.pts);
    let pos = c; if (!inside) { const bb = G.bbox(r.pts); pos = App.w2s({ x: (bb.x0 + bb.x1) / 2, y: (bb.y0 + bb.y1) / 2 }); }
    const area = Math.abs(G.area(r.pts));
    const big = Math.max(13, Math.min(26, z * 300));
    const compact = z < 0.035;
    if (cal) {
      ctx.font = font(600, 12); const w = Math.max(compact ? 30 : 70, ctx.measureText(r.name || 'Pièce').width + 16); ctx.fillStyle = C.paper; ctx.globalAlpha = 0.92; ctx.fillRect(pos.x - w / 2, pos.y - (compact ? 9 : 20), w, compact ? 18 : 38); ctx.globalAlpha = 1;
    }
    if (compact && cal) { text(r.name || 'Pièce', pos.x, pos.y, 600, 11, C.ink); return; }
    text(r.name || 'Pièce', pos.x, pos.y - big * 0.55, 600, 12, C.ink);
    text(App.fmtM2(area) + ' m²', pos.x, pos.y + big * 0.45, 200, big, C.ink);
  }

  function drawDims(s, selected) {
    const z = S.view.z; if (!selected && z < 0.035) return;
    const n = s.pts.length, m = PL.solver.measure(s.pts);
    const inner = s.kind === 'piece';
    for (let i = 0; i < n; i++) {
      const a = s.pts[i], b = s.pts[(i + 1) % n], L = m.L[i]; if (L * z < 34) continue;
      const d = G.norm(G.sub(b, a)), nin = G.perp(d); const off = (inner ? 1 : -1) * 14 / z;
      const mid = G.add(G.lerp(a, b, 0.5), G.mul(nin, off)); const q = App.w2s(mid);
      const ang = upright(-Math.atan2(b.y - a.y, b.x - a.x));
      const lk = s.locks && s.locks[i] && s.locks[i].L;
      const label = App.fmtCm(L);
      ctx.save(); ctx.translate(q.x, q.y); ctx.rotate(ang); ctx.font = font(lk ? 700 : 300, selected ? 12 : 11);
      const tw = ctx.measureText(label).width;
      if (selected) { ctx.fillStyle = C.paper; ctx.fillRect(-tw / 2 - 4, -8, tw + 8, 16); }
      if (selected && lk) { ctx.fillStyle = C.paper; ctx.fillRect(tw / 2 + 2, -8, 13, 16); }
      ctx.fillStyle = selected ? (lk ? C.red : C.ink) : C.ink2; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(label, 0, 0);
      if (lk) padlock(tw / 2 + 8, 0, selected ? 1 : 0.85, selected ? C.red : C.ink2);
      ctx.restore();
      if (selected) App.labelRects.push({ id: s.id, i, x: q.x, y: q.y, r: Math.max(18, tw / 2 + 6) });
    }
    if (selected && z > 0.02) {
      for (let i = 0; i < n; i++) {
        const deg = G.deg(m.A[i]); const right = Math.abs(deg - 90) < 0.05 || Math.abs(deg - 270) < 0.05;
        const lk = s.locks && s.locks[i] && s.locks[i].A; if (right && !lk) continue;
        const p = s.pts[i], prev = s.pts[(i - 1 + n) % n], next = s.pts[(i + 1) % n];
        if (right && Math.abs(deg - 90) < 0.05) { const u1 = G.norm(G.sub(prev, p)), u2 = G.norm(G.sub(next, p)); const k = 11 / z; const a1 = App.w2s(G.add(p, G.mul(u1, k))), c1 = App.w2s(G.add(G.add(p, G.mul(u1, k)), G.mul(u2, k))), b1 = App.w2s(G.add(p, G.mul(u2, k))); ctx.strokeStyle = C.red; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(a1.x, a1.y); ctx.lineTo(c1.x, c1.y); ctx.lineTo(b1.x, b1.y); ctx.stroke(); const q0 = App.w2s(G.add(p, G.mul(G.add(u1, u2), k * 0.75))); App.labelRects.push({ id: s.id, i, ang: true, x: q0.x, y: q0.y, r: 12 }); continue; }
        const bis = G.norm(G.add(G.norm(G.sub(prev, p)), G.norm(G.sub(next, p))));
        const q = App.w2s(G.add(p, G.mul(bis, (deg > 180 ? -1 : 1) * 34 / z)));
        text(deg.toLocaleString('fr-FR', { maximumFractionDigits: 1 }) + '°', q.x, q.y, lk ? 700 : 300, 10, lk ? C.red : C.ink2);
        if (lk) { ctx.save(); ctx.font = font(700, 10); const aw = ctx.measureText(deg.toLocaleString('fr-FR', { maximumFractionDigits: 1 }) + '°').width; padlock(q.x + aw / 2 + 7, q.y, 0.85, C.red); ctx.restore(); }
        App.labelRects.push({ id: s.id, i, ang: true, x: q.x, y: q.y, r: 16 });
      }
    }
  }

  function drawMeasure(m, sel) {
    const a = App.w2s(m.a), b = App.w2s(m.b); const d = G.norm(G.sub(b, a)), nrm = { x: -d.y, y: d.x };
    ctx.strokeStyle = C.red; ctx.lineWidth = sel ? 2 : 1.2; ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y);
    for (const p of [a, b]) { ctx.moveTo(p.x + nrm.x * 6 + d.x * 3, p.y + nrm.y * 6 + d.y * 3); ctx.lineTo(p.x - nrm.x * 6 - d.x * 3, p.y - nrm.y * 6 - d.y * 3); }
    ctx.stroke();
    const L = G.dist(m.a, m.b); const mid = G.lerp(a, b, 0.5); const ang = upright(Math.atan2(b.y - a.y, b.x - a.x));
    const label = App.fmtCm(L) + ' cm';
    ctx.save(); ctx.translate(mid.x, mid.y); ctx.rotate(ang); ctx.font = font(700, 12); const tw = ctx.measureText(label).width;
    ctx.fillStyle = C.paper; ctx.fillRect(-tw / 2 - 4, -19, tw + 8, 15); ctx.fillStyle = C.red; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(label, 0, -11.5); ctx.restore();
  }

  App.drawElecGlyph = (c, g, sz, col, rot = 0) => {
    c.save(); c.rotate(rot); c.strokeStyle = col; c.fillStyle = col; c.lineWidth = 1.4; const r = sz / 2;
    const semi = (x) => { c.beginPath(); c.arc(x, 0, r * 0.62, Math.PI, 0, false); c.stroke(); c.beginPath(); c.moveTo(x, -r * 0.62); c.lineTo(x, -r); c.stroke(); };
    const t = (s, y = 0, w = 700, px = sz * 0.5) => { c.font = font(w, px); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(s, 0, y); };
    switch (g) {
      case 'prise': semi(0); c.beginPath(); c.moveTo(-r * 0.62, 0); c.lineTo(r * 0.62, 0); c.stroke(); break;
      case 'prise2': semi(-r * 0.55); semi(r * 0.55); c.beginPath(); c.moveTo(-r * 1.2, 0); c.lineTo(r * 1.2, 0); c.stroke(); break;
      case 'prise32': semi(0); c.beginPath(); c.moveTo(-r * 0.62, 0); c.lineTo(r * 0.62, 0); c.stroke(); t('32', r * 0.55, 700, sz * 0.38); break;
      case 'prisecmd': semi(0); c.beginPath(); c.moveTo(-r * 0.62, 0); c.lineTo(r * 0.62, 0); c.moveTo(r * 0.2, -r * 0.3); c.lineTo(r * 0.9, -r * 1); c.stroke(); break;
      case 'usb': semi(0); c.beginPath(); c.moveTo(-r * 0.62, 0); c.lineTo(r * 0.62, 0); c.stroke(); t('U', r * 0.55, 700, sz * 0.38); break;
      case 'rj45': c.strokeRect(-r * 0.7, -r * 0.7, r * 1.4, r * 1.4); t('R'); break;
      case 'tv': c.strokeRect(-r * 0.8, -r * 0.7, r * 1.6, r * 1.4); t('TV', 0, 700, sz * 0.4); break;
      case 'inter': c.beginPath(); c.arc(0, 0, r * 0.4, 0, Math.PI * 2); c.stroke(); c.beginPath(); c.moveTo(r * 0.28, -r * 0.28); c.lineTo(r, -r); c.stroke(); break;
      case 'vv': c.beginPath(); c.arc(0, 0, r * 0.4, 0, Math.PI * 2); c.stroke(); c.beginPath(); c.moveTo(r * 0.28, -r * 0.28); c.lineTo(r, -r); c.moveTo(-r * 0.28, r * 0.28); c.lineTo(-r, r); c.stroke(); break;
      case 'bp': c.beginPath(); c.arc(0, 0, r * 0.5, 0, Math.PI * 2); c.stroke(); c.beginPath(); c.arc(0, 0, r * 0.18, 0, Math.PI * 2); c.fill(); break;
      case 'variateur': c.beginPath(); c.arc(0, 0, r * 0.4, 0, Math.PI * 2); c.stroke(); c.beginPath(); c.moveTo(-r, r * 0.6); c.lineTo(r, -r * 0.6); c.lineTo(r * 0.5, -r * 0.65); c.stroke(); break;
      case 'dcl': c.beginPath(); c.arc(0, 0, r * 0.7, 0, Math.PI * 2); c.stroke(); c.beginPath(); c.moveTo(-r * 0.5, -r * 0.5); c.lineTo(r * 0.5, r * 0.5); c.moveTo(r * 0.5, -r * 0.5); c.lineTo(-r * 0.5, r * 0.5); c.stroke(); break;
      case 'applique': c.beginPath(); c.arc(0, 0, r * 0.7, Math.PI, 0); c.closePath(); c.stroke(); c.beginPath(); c.moveTo(-r * 0.35, -r * 0.45); c.lineTo(r * 0.35, -r * 0.05); c.moveTo(r * 0.35, -r * 0.45); c.lineTo(-r * 0.35, -r * 0.05); c.stroke(); break;
      case 'spot': c.beginPath(); c.arc(0, 0, r * 0.35, 0, Math.PI * 2); c.fill(); c.beginPath(); c.arc(0, 0, r * 0.6, 0, Math.PI * 2); c.stroke(); break;
      case 'tableau': c.fillRect(-r, -r * 0.55, r * 2, r * 1.1); break;
      case 'thermostat': c.strokeRect(-r * 0.7, -r * 0.7, r * 1.4, r * 1.4); t('T'); break;
      case 'detecteur': c.beginPath(); c.arc(0, 0, r * 0.75, 0, Math.PI * 2); c.stroke(); t('DF', 0, 700, sz * 0.36); break;
      case 'vmc': c.beginPath(); c.arc(0, 0, r * 0.75, 0, Math.PI * 2); c.stroke(); t('V', 0, 700, sz * 0.45); break;
      case 'eau': c.beginPath(); c.arc(0, 0, r * 0.75, 0, Math.PI * 2); c.stroke(); t('E', 0, 700, sz * 0.45); break;
      case 'evac': c.beginPath(); c.arc(0, 0, r * 0.75, 0, Math.PI * 2); c.stroke(); c.beginPath(); c.arc(0, 0, r * 0.3, 0, Math.PI * 2); c.fill(); break;
      default: c.beginPath(); c.arc(0, 0, r * 0.5, 0, Math.PI * 2); c.stroke();
    }
    c.restore();
  };

  function drawElec(p, sel) {
    const q = App.w2s(p); const sz = Math.max(14, Math.min(24, S.view.z * 260));
    ctx.save(); ctx.translate(q.x, q.y);
    if (sel) { ctx.beginPath(); ctx.arc(0, 0, sz * 0.95, 0, Math.PI * 2); ctx.fillStyle = C.paper; ctx.fill(); ctx.strokeStyle = C.red; ctx.lineWidth = 1; ctx.setLineDash([2, 2]); ctx.stroke(); ctx.setLineDash([]); }
    App.drawElecGlyph(ctx, (PL.lib.elec.find((e) => e.id === p.type) || {}).g || p.type, sz, C.red, -(p.rot || 0));
    ctx.restore();
    if (S.view.z > 0.09 && p.h != null && S.mode === 'elec') text(p.h + ' cm', q.x, q.y + sz * 0.95, 400, 9, C.ink2);
  }

  function drawSelection(s) {
    if (s.kind === 'elec' || s.a) return;
    if (!s.pts) return;
    path(s.pts); ctx.strokeStyle = C.red; ctx.lineWidth = 2; ctx.setLineDash(s.locked ? [5, 4] : []); ctx.stroke(); ctx.setLineDash([]);
    if (s.locked) { const c = App.w2s(G.centroid(s.pts)); ctx.fillStyle = C.red; text('Verrouillé', c.x, c.y + 34, 700, 10, C.red); return; }
    App.edgeHandles = [];
    if (App.resize && App.resize.active(s)) drawResizeBox(s);
    else for (let i = 0; i < s.pts.length; i++) { const q = App.w2s(s.pts[i]); const hot = S.dragV === i, picked = S.sel && S.sel.id === s.id && S.sel.vtx != null && (S.sel.vtxs || [S.sel.vtx]).includes(i); const k = picked ? 9 : 6; ctx.fillStyle = hot || picked ? C.red : C.paper; ctx.strokeStyle = C.red; ctx.lineWidth = 1.5; ctx.fillRect(q.x - k, q.y - k, 2 * k, 2 * k); ctx.strokeRect(q.x - k, q.y - k, 2 * k, 2 * k); if (picked) text(String.fromCharCode(65 + i), q.x, q.y + 0.5, 700, 10, C.paper); }
    if (S.tool === 'select') { let cw = G.centroid(s.pts); if (s.kind === 'escalier' && App.stairs) { const lay = App.stairs.layout(s); if (lay && lay.segs.length > 1) { const g = lay.segs[0]; cw = lay.fr.from(G.lerp(g.a, g.b, 0.5)); } } const c = App.w2s(cw); const y = c.y + (s.kind === 'piece' ? 58 : 0); ctx.beginPath(); ctx.arc(c.x, y, 13, 0, Math.PI * 2); ctx.fillStyle = C.red; ctx.fill(); ctx.strokeStyle = C.paper; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(c.x - 6, y); ctx.lineTo(c.x + 6, y); ctx.moveTo(c.x, y - 6); ctx.lineTo(c.x, y + 6); ctx.stroke(); App.moveHandle = { x: c.x, y }; }
  }

  /* cadre de redimensionnement : réglettes (cotes du cadre), coins et points au milieu des bords */
  function drawResizeBox(s) {
    const H = App.resize.handles(s), b = H.b; const W = (x, y) => App.w2s(b.fr.from({ x, y }));
    const c = [W(b.x0, b.y0), W(b.x1, b.y0), W(b.x1, b.y1), W(b.x0, b.y1)];
    ctx.strokeStyle = C.red; ctx.lineWidth = 1; ctx.setLineDash([4, 4]); ctx.beginPath(); c.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y))); ctx.closePath(); ctx.stroke(); ctx.setLineDash([]);
    // réglettes : largeur sous le cadre, hauteur à droite
    const off = 40 / S.view.z;
    const ruler = (p0, p1, nrm, v) => { const a = App.w2s(G.add(p0, G.mul(nrm, off))), e = App.w2s(G.add(p1, G.mul(nrm, off))), u = G.norm(G.sub(e, a)), t = { x: -u.y, y: u.x };
      ctx.strokeStyle = C.red; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(e.x, e.y); for (const q of [a, e]) { ctx.moveTo(q.x + t.x * 6, q.y + t.y * 6); ctx.lineTo(q.x - t.x * 6, q.y - t.y * 6); } ctx.stroke();
      const m = G.lerp(a, e, 0.5); pill(App.fmtCm(v, 0) + ' cm', m.x, m.y, false); };
    const P = (x, y) => b.fr.from({ x, y }); const dn = G.norm(G.sub(P(0, -1), P(0, 0))), rt = G.norm(G.sub(P(1, 0), P(0, 0)));
    ruler(P(b.x0, b.y0), P(b.x1, b.y0), dn, b.w); ruler(P(b.x1, b.y0), P(b.x1, b.y1), rt, b.h);
    for (const sg of S.resizeSnap || []) { ctx.strokeStyle = C.red; ctx.lineWidth = 5; segLine(sg[0], sg[1]); }
    for (const h of H.list) { const q = App.w2s(h.w);
      if (h.kind === 'corner') { ctx.fillStyle = C.paper; ctx.strokeStyle = C.red; ctx.lineWidth = 1.8; ctx.fillRect(q.x - 6, q.y - 6, 12, 12); ctx.strokeRect(q.x - 6, q.y - 6, 12, 12); }
      else if (h.kind === 'inner') { ctx.beginPath(); ctx.arc(q.x, q.y, 6.5, 0, Math.PI * 2); ctx.fillStyle = C.red; ctx.fill(); ctx.beginPath(); ctx.arc(q.x, q.y, 2.5, 0, Math.PI * 2); ctx.fillStyle = C.paper; ctx.fill(); }
      else { ctx.beginPath(); ctx.arc(q.x, q.y, 6.5, 0, Math.PI * 2); ctx.fillStyle = C.paper; ctx.fill(); ctx.beginPath(); ctx.arc(q.x, q.y, 4.5, 0, Math.PI * 2); ctx.fillStyle = C.red; ctx.fill(); } }
  }

  function drawDraft() {
    const d = S.draft; if (!d.pts.length && !d.cursor) return;
    if (S.drawRect && d.pts.length === 1 && d.cursor) { /* aperçu du rectangle, cotes au milieu */
      const R = App.resize.rectFrom(d.pts[0], d.cursor), Q = R.map(App.w2s); ctx.strokeStyle = C.red; ctx.lineWidth = 1.6; ctx.setLineDash([]); ctx.beginPath(); Q.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y))); ctx.closePath(); ctx.stroke();
      const c = App.w2s(d.pts[0]); ctx.fillStyle = C.red; ctx.beginPath(); ctx.arc(c.x, c.y, 6, 0, Math.PI * 2); ctx.fill();
      const m = App.w2s(G.centroid(R)), s = `${App.fmtCm(G.dist(R[0], R[1]))} × ${App.fmtCm(G.dist(R[1], R[2]))} cm`; ctx.font = font(700, 12); const tw = ctx.measureText(s).width; ctx.fillStyle = C.paper; ctx.fillRect(m.x - tw / 2 - 4, m.y - 8, tw + 8, 16); text(s, m.x, m.y + 4, 700, 12, C.red);
      return;
    }
    const pts = d.pts.map(App.w2s); ctx.strokeStyle = C.red; ctx.lineWidth = 1.6; ctx.beginPath();
    pts.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
    if (d.cursor) { const c = App.w2s(d.cursor); if (pts.length) ctx.lineTo(c.x, c.y); }
    ctx.stroke();
    pts.forEach((p, i) => { ctx.fillStyle = i === 0 ? C.red : C.paper; ctx.strokeStyle = C.red; ctx.beginPath(); ctx.arc(p.x, p.y, i === 0 ? 6 : 4, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); });
    if (d.cursor && d.pts.length) { const a = d.pts[d.pts.length - 1], L = G.dist(a, d.cursor); const m = App.w2s(G.lerp(a, d.cursor, 0.5)); ctx.font = font(700, 12); const s = App.fmtCm(L) + ' cm'; const tw = ctx.measureText(s).width; ctx.fillStyle = C.paper; ctx.fillRect(m.x - tw / 2 - 4, m.y - 22, tw + 8, 16); text(s, m.x, m.y - 14, 700, 12, C.red); }
  }

  function drawSnap(m) { const q = App.w2s(m.p); ctx.strokeStyle = C.red; ctx.lineWidth = 1.2; if (m.kind === 'sommet' || m.kind === 'fond') { ctx.strokeRect(q.x - 7, q.y - 7, 14, 14); } else { ctx.beginPath(); ctx.arc(q.x, q.y, 7, 0, Math.PI * 2); ctx.stroke(); } }

  function drawScale() {
    const z = S.view.z; const sh = App.ui ? App.ui.obstruction() : { bottom: 0 };
    const target = 90 / z; const steps = [100, 200, 500, 1000, 2000, 5000, 10000]; let L = steps[0]; for (const s of steps) if (s <= target) L = s;
    const x = 16, y = H - sh.bottom - 18; const px = L * z;
    ctx.strokeStyle = C.ink; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(x, y - 4); ctx.lineTo(x, y); ctx.lineTo(x + px, y); ctx.lineTo(x + px, y - 4); ctx.stroke();
    text(L >= 1000 ? L / 1000 + ' m' : L / 10 + ' cm', x + px + 6, y - 2, 400, 10, C.ink2, 'left');
  }

  function drawLoupe() {
    const l = S.loupe, R = 56, mag = 2.6; const cx = Math.min(W - R - 8, Math.max(R + 8, l.x)), cy = Math.max(R + 8, l.y - 110);
    ctx.save(); ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.closePath(); ctx.clip();
    ctx.fillStyle = C.paper; ctx.fillRect(cx - R, cy - R, 2 * R, 2 * R);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    const sw = (2 * R) / mag; ctx.drawImage(cv, (l.x - sw / 2) * dpr, (l.y - sw / 2) * dpr, sw * dpr, sw * dpr, (cx - R) * dpr, (cy - R) * dpr, 2 * R * dpr, 2 * R * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.strokeStyle = C.red; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(cx - 10, cy); ctx.lineTo(cx + 10, cy); ctx.moveTo(cx, cy - 10); ctx.lineTo(cx, cy + 10); ctx.stroke();
    ctx.restore(); ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.strokeStyle = C.ink; ctx.lineWidth = 1; ctx.stroke();
  }

  /* ---------- export image ---------- */
  App.exportPNG = () => new Promise((res) => { draw(); cv.toBlob((b) => res(b), 'image/png'); });
})();
