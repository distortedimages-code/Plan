/* Calepin — redimensionner un objet ou une pièce d'un geste, sans toucher les points un par un.
   Cadre aligné sur la forme : les points au milieu des bords étirent dans un sens, les coins dans les deux.
   Les angles sont gardés : une forme d'équerre reste d'équerre ; une forme avec des angles quelconques
   est agrandie ou réduite en gardant ses proportions. */
(function () {
  const PL = globalThis.PL, G = PL.geom, O = PL.ortho, App = globalThis.App, S = App.state;
  const R = (App.resize = {});
  const MIN = 100;

  R.active = (s) => !!(s && s.pts && s.pts.length >= 3 && !s.locked && s.kind !== 'elec' && !s.a && !S.editPts && (s.kind !== 'piece' || S.resizeRoom === s.id));
  R.frameOf = (s) => {
    const th = s.kind === 'meuble' && s.pts.length >= 2 ? Math.atan2(s.pts[1].y - s.pts[0].y, s.pts[1].x - s.pts[0].x) : O.angleOf(s.pts);
    return O.frame(th);
  };
  R.box = (s, pts = s.pts) => {
    const fr = R.frameOf(s); const P = pts.map(fr.to); const b = G.bbox(P);
    const sq = O.square(P); const ortho = !!sq && sq.every((q, i) => G.dist(q, P[i]) < 3);
    return { fr, x0: b.x0, x1: b.x1, y0: b.y0, y1: b.y1, w: b.w, h: b.h, ortho };
  };
  /* côtés intérieurs (mur central d'un escalier en U, angle rentrant d'un L) : réglables un par un, parallèlement */
  const INNER_KINDS = ['escalier', 'forme', 'meuble'];
  R.inner = (s, pts = s.pts) => {
    if (!INNER_KINDS.includes(s.kind)) return []; const b = R.box(s, pts); if (!b.ortho) return []; const fr = b.fr; const out = [];
    for (let i = 0; i < pts.length; i++) {
      const a = fr.to(pts[i]), c = fr.to(pts[(i + 1) % pts.length]); if (G.dist(a, c) < 10) continue;
      const hor = Math.abs(a.y - c.y) < 2; const onBox = hor ? Math.abs(a.y - b.y0) < 2 || Math.abs(a.y - b.y1) < 2 : Math.abs(a.x - b.x0) < 2 || Math.abs(a.x - b.x1) < 2;
      if (!onBox) out.push({ kind: 'inner', i, w: G.lerp(pts[i], pts[(i + 1) % pts.length], 0.5) });
    }
    return out;
  };
  /* largeurs autour d'un côté intérieur : jour (vide en face) et volée (matière derrière), ou longueur du mur central */
  R.innerInfo = (s, pts, i) => {
    const b = R.box(s, pts), fr = b.fr, n = pts.length; const a = fr.to(pts[i]), c = fr.to(pts[(i + 1) % n]); const hor = Math.abs(a.y - c.y) < 2;
    const v = hor ? a.y : a.x, lo = Math.min(hor ? a.x : a.y, hor ? c.x : c.y), hi = Math.max(hor ? a.x : a.y, hor ? c.x : c.y);
    const nin = G.perp(G.norm(G.sub(c, a))); const sgn = Math.sign(hor ? nin.y : nin.x) || 1; // vers la matière
    let gap = null, mat = null;
    for (let k = 0; k < n; k++) {
      if (k === i) continue; const p = fr.to(pts[k]), q = fr.to(pts[(k + 1) % n]); const h2 = Math.abs(p.y - q.y) < 2; if (h2 !== hor) continue;
      const v2 = h2 ? p.y : p.x, l2 = Math.min(h2 ? p.x : p.y, h2 ? q.x : q.y), u2 = Math.max(h2 ? p.x : p.y, h2 ? q.x : q.y); if (Math.min(hi, u2) - Math.max(lo, l2) < 20) continue;
      const d = (v2 - v) * sgn; if (d > 1) { if (mat == null || d < mat) mat = d; } else if (d < -1) { if (gap == null || -d < gap) gap = -d; }
    }
    if (gap != null) return { txt: `jour ${App.fmtCm(gap, 0)} cm · volée ${App.fmtCm(mat || 0, 0)} cm`, gap, mat };
    const boxSide = sgn > 0 ? (hor ? b.y0 : b.x0) : (hor ? b.y1 : b.x1); const wallLen = Math.abs(v - boxSide);
    return { txt: `mur central ${App.fmtCm(wallLen, 0)} cm`, wallLen };
  };
  R.handles = (s) => {
    const b = R.box(s); const pt = (x, y) => b.fr.from({ x, y }); const mx = (b.x0 + b.x1) / 2, my = (b.y0 + b.y1) / 2; const out = [];
    for (const sx of [-1, 1]) for (const sy of [-1, 1]) out.push({ kind: 'corner', sx, sy, w: pt(sx < 0 ? b.x0 : b.x1, sy < 0 ? b.y0 : b.y1) });
    out.push({ kind: 'edge', sx: -1, sy: 0, w: pt(b.x0, my) }, { kind: 'edge', sx: 1, sy: 0, w: pt(b.x1, my) }, { kind: 'edge', sx: 0, sy: -1, w: pt(mx, b.y0) }, { kind: 'edge', sx: 0, sy: 1, w: pt(mx, b.y1) });
    out.push(...R.inner(s));
    return { b, list: out };
  };
  R.hit = (s, sp) => {
    if (!R.active(s)) return null; const H = R.handles(s); let best = null;
    for (const h of H.list) { const q = App.w2s(h.w); const d = G.dist(q, sp); if (d < (h.kind === 'edge' ? 20 : 18) && (!best || d < best.d)) best = { d, h }; }
    return best ? best.h : null;
  };

  /* faces de mur tournées vers la forme, parallèles à un côté du cadre (o : 'V' pour les côtés gauche/droit) */
  R.snapOn = () => S.p.snapWalls !== false;
  /* lignes où caler un côté : la face d'une pièce qui contient la forme (meuble contre son mur), ou, pour une forme
     hors pièce (escalier dans sa trémie), la face de la pièce voisine et l'autre face de la cloison (épaisseur habituelle) */
  function wallFor(s, fr, b, o, side, target, tol) {
    const F = App.sketch.faces(fr), t = App.sketch.thickness(F); const lo = o === 'V' ? b.y0 : b.x0, hi = o === 'V' ? b.y1 : b.x1; let best = null;
    for (const f of F) {
      if (f.o !== o || f.room === s) continue; const ov = Math.min(hi, f.hi) - Math.max(lo, f.lo); if (ov < Math.min(200, 0.3 * (hi - lo))) continue;
      const cands = f.n === -side ? [f.v] : [f.v, f.v - side * t];
      for (const v of cands) { const d = Math.abs(v - target); if (d <= tol && (!best || d < best.d)) best = { d, f, v }; }
    }
    return best && Object.assign({}, best.f, { v: best.v });
  }
  /* calage d'un côté : contre le mur de la pièce qui contient la forme, ou contre la pièce voisine si le côté la touche ou
     déborde dessus ; un côté déjà séparé d'une pièce voisine par l'épaisseur d'un mur (6 à 30 cm) ne bouge pas */
  function fitSide(s, fr, b, o, side, cur) {
    const F = App.sketch.faces(fr); const lo = o === 'V' ? b.y0 : b.x0, hi = o === 'V' ? b.y1 : b.x1; const items = [];
    for (const f of F) {
      if (f.o !== o || f.room === s) continue; const ov = Math.min(hi, f.hi) - Math.max(lo, f.lo); if (ov < Math.min(200, 0.3 * (hi - lo))) continue;
      if (f.n === -side) { const d = Math.abs(f.v - cur); if (d <= 400) items.push({ d, v: f.v }); continue; }
      const g = (f.v - cur) * side;
      if (Math.abs(g) <= 60) items.push({ d: Math.abs(g), v: f.v }); else if (g > 60 && g <= 300) items.push({ d: g, v: null }); else if (g < -60 && g > -800) items.push({ d: -g, v: f.v });
    }
    items.sort((x, y) => x.d - y.d); return items.length ? items[0].v : null;
  }
  const faceSeg = (fr, f) => (f.o === 'V' ? [fr.from({ x: f.v, y: f.lo }), fr.from({ x: f.v, y: f.hi })] : [fr.from({ x: f.lo, y: f.v }), fr.from({ x: f.hi, y: f.v })]);

  /* nouveau contour depuis l'état de départ (orig), la poignée tenue et la position du doigt (monde) */
  R.apply = (s, orig, origOps, h, w) => {
    if (h.kind === 'inner') { // côté intérieur déplacé parallèlement, au centimètre
      const n = orig.length, a = orig[h.i], c = orig[(h.i + 1) % n], nin = G.perp(G.norm(G.sub(c, a))); const delta = Math.round(G.dot(G.sub(w, G.lerp(a, c, 0.5)), nin) / 10) * 10;
      const valid = (dl) => { const pts = App.feat.moveEdgePts(orig, h.i, dl); if (G.isSelfIntersecting(pts) || !(G.area(pts) > 0.2e6) || (s.kind === 'escalier' && !App.stairs.layout(Object.assign({}, s, { pts })))) return null; const inf = R.innerInfo(s, pts, h.i); return (inf.gap == null || inf.gap >= 20) && (inf.mat == null || inf.mat >= 200) && (inf.wallLen == null || inf.wallLen >= 0) ? pts : null; };
      let pts = valid(delta);
      if (!pts) { let lo = 0, hi = delta; for (let it = 0; it < 14; it++) { const mid = (lo + hi) / 2; if (valid(mid)) lo = mid; else hi = mid; } pts = valid(Math.trunc(lo / 10) * 10) || valid(lo); } // butée : jour mini 2 cm, volée mini 20 cm
      if (pts) s.pts = pts;
      const nb = R.box(s); return { w: nb.w, h: nb.h, inner: R.innerInfo(s, s.pts, h.i).txt };
    }
    const b = R.box(s, orig); const fr = b.fr; const p = fr.to(w);
    const ax = h.sx > 0 ? b.x0 : b.x1, ay = h.sy > 0 ? b.y0 : b.y1; // côté fixe (opposé à la poignée)
    const cx = h.sx > 0 ? b.x1 : b.x0, cy = h.sy > 0 ? b.y1 : b.y0;
    const snapLen = (L) => Math.max(MIN, Math.round(L / 10) * 10);
    let kx = 1, ky = 1; const snaps = []; let onX = false, onY = false;
    // aimant : le bord qui bouge se colle à la cloison la plus proche (longueur exacte, sans arrondi)
    if (R.snapOn() && b.ortho && s.kind !== 'piece') {
      const tol = Math.min(300, 18 / S.view.z);
      const clip = (f, lo, hi) => Object.assign({}, f, { lo: Math.max(f.lo, lo - 300), hi: Math.min(f.hi, hi + 300) }); // trait rouge limité autour de la forme
      if (h.sx) { const f = wallFor(s, fr, b, 'V', h.sx, p.x, tol); if (f) { p.x = f.v; onX = true; snaps.push(faceSeg(fr, clip(f, b.y0, b.y1))); } }
      if (h.sy) { const f = wallFor(s, fr, b, 'H', h.sy, p.y, tol); if (f) { p.y = f.v; onY = true; snaps.push(faceSeg(fr, clip(f, b.x0, b.x1))); } }
    }
    if (h.sx) kx = (onX ? Math.max(MIN, Math.abs(p.x - ax)) : snapLen(Math.abs(p.x - ax))) / Math.max(1, b.w);
    if (h.sy) ky = (onY ? Math.max(MIN, Math.abs(p.y - ay)) : snapLen(Math.abs(p.y - ay))) / Math.max(1, b.h);
    S.resizeSnap = snaps;
    if (h.sx && Math.sign(p.x - ax) !== Math.sign(cx - ax)) kx = MIN / Math.max(1, b.w);
    if (h.sy && Math.sign(p.y - ay) !== Math.sign(cy - ay)) ky = MIN / Math.max(1, b.h);
    let uniform = !b.ortho;
    if (uniform) { // angles quelconques : on garde les proportions (et donc tous les angles)
      const k = h.sx && h.sy ? Math.max(kx, ky) : h.sx ? kx : ky; kx = ky = k;
    }
    const oxp = h.sx ? ax : (b.x0 + b.x1) / 2, oyp = h.sy ? ay : (b.y0 + b.y1) / 2; // en proportionnel par un bord, on reste centré sur l'autre axe
    const T = (q) => { const f = fr.to(q); return fr.from({ x: oxp + (f.x - oxp) * kx, y: oyp + (f.y - oyp) * ky }); };
    s.pts = orig.map(T);
    if (s.kind === 'piece' && origOps) {
      s.openings = origOps.map((o0) => {
        const o = Object.assign({}, o0); const n = orig.length; if (o.wall >= n) return o;
        const a0 = orig[o.wall], b0 = orig[(o.wall + 1) % n], d0 = G.norm(G.sub(b0, a0)); const c0 = G.add(a0, G.mul(d0, o.pos + o.width / 2));
        const a1 = s.pts[o.wall], b1 = s.pts[(o.wall + 1) % n], el = G.dist(a1, b1), d1 = G.norm(G.sub(b1, a1)); const c1 = T(c0);
        o.width = Math.min(o.width, Math.max(300, el - 20)); o.pos = Math.max(0, Math.min(el - o.width, G.dot(G.sub(c1, a1), d1) - o.width / 2));
        return o;
      });
    }
    const nb = R.box(s); return { w: nb.w, h: nb.h, uniform, k: kx };
  };
  /* caler d'un coup chaque côté du cadre sur la cloison voisine (moins de 40 cm) */
  R.fitWalls = (s) => {
    const b = R.box(s); if (!b.ortho) return 0; const fr = b.fr; let n = 0; const nb = { x0: b.x0, x1: b.x1, y0: b.y0, y1: b.y1 };
    for (const [o, side, key] of [['V', -1, 'x0'], ['V', 1, 'x1'], ['H', -1, 'y0'], ['H', 1, 'y1']]) { const v = fitSide(s, fr, b, o, side, b[key]); if (v != null && Math.abs(v - b[key]) > 0.5) { nb[key] = v; n++; } }
    if (!n || nb.x1 - nb.x0 < MIN || nb.y1 - nb.y0 < MIN) return 0;
    const T = (q) => { const f = fr.to(q); return fr.from({ x: nb.x0 + ((f.x - b.x0) * (nb.x1 - nb.x0)) / b.w, y: nb.y0 + ((f.y - b.y0) * (nb.y1 - nb.y0)) / b.h }); };
    App.mutate(() => { s.pts = s.pts.map(T); if (s.stair && s.stair.start) s.stair.start = T(s.stair.start); });
    return n;
  };
  /* ---------- zones d'équerre : repère des murs de la pièce, pas celui du tracé à main levée ---------- */
  const roomAt = (pts, floor) => { const rs = App.rooms(floor), c = G.centroid(pts); return rs.find((r) => G.pointInPoly(c, r.pts)) || rs.find((r) => pts.some((p) => G.pointInPoly(p, r.pts))) || rs.slice().sort((a, b) => Math.abs(G.area(b.pts)) - Math.abs(G.area(a.pts)))[0]; };
  R.wallFrame = (pts, floor) => { const r = roomAt(pts, floor); return O.frame(r ? O.angleOf(r.pts) : 0); };
  const SQ_KINDS = ['plafond', 'exclusion', 'forme'];
  R.canSquare = (s) => !!(s && SQ_KINDS.includes(s.kind) && s.pts && s.pts.length >= 4 && !s.locked);
  R.isSquare = (s) => { const fr = R.wallFrame(s.pts, s.floor), Q = s.pts.map(fr.to); return Q.every((a, i) => { const b = Q[(i + 1) % Q.length]; return Math.abs(a.x - b.x) < 1 || Math.abs(a.y - b.y) < 1; }); };
  /* contour remis d'équerre (null si la forme a un vrai côté en biais et que force est faux) */
  R.squared = (pts, fr, tol, force) => {
    const P = G.cleanPoly(pts, 1, 5); if (P.length < 4) return null;
    const Q = P.map(fr.to); let sq = O.squareLoose(Q, tol, force);
    if (!sq && force && P.length === 4) { const b = G.bbox(Q); sq = O.rect(b.x0, b.y0, b.x1, b.y1); }
    if (!sq) return null;
    let out = G.cleanPoly(sq.map(fr.from), 0.5, 1); if (out.length < 4) return null; out = G.ensureCCW(out);
    const a0 = Math.abs(G.area(P)), a1 = Math.abs(G.area(out));
    return G.isSelfIntersecting(out) || !(a1 > 0.6 * a0 && a1 < 1.6 * a0) ? null : out;
  };
  const setSq = (s, out) => { s.pts = out; s.locks = PL.solver.syncLocks(out, out.map(() => ({ L: false, A: true }))); }; /* angles droits verrouillés : les cotes et les poignées les gardent */
  R.squareUp = (s) => {
    if (!R.canSquare(s)) return false; const fr = R.wallFrame(s.pts, s.floor); const out = R.squared(s.pts, fr, 12, false) || R.squared(s.pts, fr, 45, true); if (!out) return false;
    App.mutate(() => setSq(s, out)); return true;
  };
  R.squareQuiet = (pts, floor) => R.squared(pts, R.wallFrame(pts, floor), 12, false); /* fin de tracé : seulement si chaque côté est presque droit */
  R.lockRight = (s) => { s.locks = PL.solver.syncLocks(s.pts, s.pts.map(() => ({ L: false, A: true }))); };
  /* rectangle d'un coin à l'autre, côtés parallèles aux murs de la pièce touchée */
  R.rectFrom = (a, b) => { const fr = R.wallFrame([a, b]), A = fr.to(a), B = fr.to(b); return O.rect(Math.min(A.x, B.x), Math.min(A.y, B.y), Math.max(A.x, B.x), Math.max(A.y, B.y)).map(fr.from); };
  /* largeur (↔) et longueur (↕) d'une zone rectangulaire ; le coin en haut à gauche du plan reste en place */
  R.rectDims = (s) => { if (!R.canSquare(s) || s.pts.length !== 4 || !R.isSquare(s)) return null; const fr = R.wallFrame(s.pts, s.floor), b = G.bbox(s.pts.map(fr.to)); return { fr, b, w: b.w, h: b.h }; };
  R.setRectDim = (s, axis, v) => {
    const d = R.rectDims(s); if (!d || !(v >= 10)) return false; const { fr, b } = d;
    const out = G.ensureCCW(O.rect(b.x0, axis === 'h' ? b.y1 - v : b.y0, axis === 'w' ? b.x0 + v : b.x1, b.y1).map(fr.from));
    App.mutate(() => setSq(s, out)); return true;
  };
  R.label = (s, info) => info.inner ? info.inner : `${App.fmtCm(info.w, 0)} × ${App.fmtCm(info.h, 0)} cm${info.uniform ? ' · proportions gardées' : ''}${S.resizeSnap && S.resizeSnap.length ? ' · calé sur le mur' : ''}`;
  /* après coup : les longueurs verrouillées qui ont changé ne le sont plus (les angles restent) */
  R.finish = (s, orig) => {
    if (!s.locks) return; const n = s.pts.length;
    s.locks = s.locks.map((lk, i) => { const L0 = G.dist(orig[i], orig[(i + 1) % n]), L1 = G.dist(s.pts[i], s.pts[(i + 1) % n]); return Math.abs(L1 - L0) > 1 ? Object.assign({}, lk, { L: false }) : lk; });
    s.locks = PL.solver.syncLocks(s.pts, s.locks);
  };
})();
