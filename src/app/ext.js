/* Calepin — enveloppe extérieure de la maison, tirée des pièces de chaque étage : contour (cloisons et refends comblés),
   murs de façade d'épaisseur réglable, étages recalés les uns sur les autres, toiture à deux pans du dernier étage
   (pignons ou demi-croupes, volumes de profondeurs différentes), ouvertures ramenées sur la façade.
   Pur calcul en mm dans le repère du plan : la visite 3D (fps.js) le dessine. */
(function () {
  const PL = globalThis.PL, G = PL.geom, OR = PL.ortho, App = globalThis.App, S = App.state;
  const E = (App.ext = {});
  const SLAB = 200;
  /* réglages par défaut tirés des plans (coupe AA, façades) : murs 20 + ITE = 38 cm, sous-sol 20 cm, terrain ~50 cm sous le rez,
     charpente 45°, pied-droit 1,43 m, débord 50 cm, demi-croupe côté est à ~2,90 m au-dessus du sol de l'étage, croupe à 60° */
  E.DEF = { on: true, tUp: 38, tDown: 20, ground: 44, groundE: 136, pitch: 45, knee: 143, over: 50, verge: 20, roofT: 35, croupe: ['est'], croupeH: 290, croupeP: 60, site: true, rampL: 696, rampW: 482, pathW: 120, gardenW: 701 }; /* abords du plan de masse : rampe 6,96 × 4,82 m, allée 1,20 m, jardin 7,01 m le long de la rue */
  E.cfg = () => Object.assign({}, E.DEF, S.p.ext || {});
  E.set = (k, v) => App.mutate((P) => { P.ext = Object.assign({}, P.ext || {}, { [k]: v }); });
  const lv = (f) => f.level ?? 0;
  E.floors = () => S.p.floors.slice().sort((a, b) => lv(a) - lv(b));
  E.Hf = (f) => (f.ceiling || 250) * 10 + SLAB;
  E.SLAB = SLAB;
  /* altitude du sol fini de fid par rapport à celui de ref */
  E.zOf = (fid, ref) => { const L = E.floors(), a = L.findIndex((f) => f.id === fid), b = L.findIndex((f) => f.id === ref); if (a < 0 || b < 0) return 0; let z = 0; if (a > b) for (let i = b; i < a; i++) z += E.Hf(L[i]); else for (let i = a; i < b; i++) z -= E.Hf(L[i]); return z; };
  E.T = (fid) => { const f = S.p.floors.find((x) => x.id === fid), c = E.cfg(); return Math.max(50, (f && lv(f) < 0 ? c.tDown : c.tUp) * 10); };
  E.ground = () => E.floors().find((f) => lv(f) === 0) || E.floors()[0];
  /* terrain naturel : plan incliné d'ouest en est (façades : TN +0,74 à l'ouest, −0,18 à l'est pour un rez à +1,18), hauteurs dans le repère de l'étage ref */
  E.terrain = (ref) => {
    const c = E.cfg(), g0 = E.ground(), O = g0 && E.outer(g0.id); if (!O) return null; const sh = E.shift(g0.id, ref), b = G.bbox(O.map((p) => G.add(p, sh))), z0 = E.zOf(g0.id, ref);
    const gW = (c.ground ?? 44) * 10, gE = (c.groundE ?? c.ground ?? 44) * 10, k = (gE - gW) / Math.max(1, b.x1 - b.x0);
    const f = (p) => z0 - gW - k * (p.x - b.x0);
    return { f, min: Math.min(f({ x: b.x0 }), f({ x: b.x1 })), max: Math.max(f({ x: b.x0 }), f({ x: b.x1 })), mid: f({ x: (b.x0 + b.x1) / 2 }) };
  };

  const memo = new Map(); const remember = (k, f) => { if (memo.has(k)) return memo.get(k); const v = f(); memo.set(k, v); if (memo.size > 60) memo.delete(memo.keys().next().value); return v; };
  /* emprise intérieure d'un étage : pièces et escaliers, cloisons de moins de 65 cm comblées, trous bouchés ; face intérieure des murs de façade */
  E.inner = (fid) => {
    const rooms = App.rooms(fid); if (!rooms.length) return null;
    const polys = rooms.map((r) => r.pts).concat(App.shapesOn(fid).filter((s) => s.kind === 'escalier').map((s) => s.pts)).filter((p) => p && p.length > 2);
    return remember('in|' + JSON.stringify(polys), () => {
      const big = rooms.reduce((a, r) => (Math.abs(G.area(r.pts)) > Math.abs(G.area(a.pts)) ? r : a)), fr = OR.frame(OR.angleOf(big.pts)), P = polys.map((p) => p.map(fr.to));
      /* fermeture morphologique (dilatation puis érosion par un carré de ±R) sur la grille des coordonnées exactes :
         cloisons, refends, gaines et poches de moins de 1,30 m sont comblés, un porche plus large reste en creux */
      const R = 650, pts = P.flat(), grid = (k) => OR.coords([].concat(...pts.map((p) => [p[k], p[k] - R, p[k] + R, p[k] - 2 * R, p[k] + 2 * R])), 40);
      const xs = grid('x'), ys = grid('y'), nx = xs.length - 1, ny = ys.length - 1; if (nx < 1 || ny < 1) return null;
      const F0 = []; for (let i = 0; i < nx; i++) { F0.push([]); for (let j = 0; j < ny; j++) { const c = { x: (xs[i] + xs[i + 1]) / 2, y: (ys[j] + ys[j + 1]) / 2 }; F0[i].push(P.some((q) => G.pointInPoly(c, q))); } }
      const sums = (M) => { const Sm = []; for (let i = 0; i <= nx; i++) { Sm.push(new Float64Array(ny + 1)); } for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) Sm[i + 1][j + 1] = (M[i][j] ? 1 : 0) + Sm[i][j + 1] + Sm[i + 1][j] - Sm[i][j]; return (i0, i1, j0, j1) => Sm[i1 + 1][j1 + 1] - Sm[i0][j1 + 1] - Sm[i1 + 1][j0] + Sm[i0][j0]; };
      const lo = (A, v) => { let a = 0, b = A.length - 2; while (a < b) { const m = (a + b) >> 1; if (A[m + 1] > v + 1) b = m; else a = m + 1; } return a; }; // première case qui dépasse v
      const hi = (A, v) => { let a = 0, b = A.length - 2; while (a < b) { const m = (a + b + 1) >> 1; if (A[m] < v - 1) a = m; else b = m - 1; } return a; }; // dernière case qui commence avant v
      const sF = sums(F0), D = []; for (let i = 0; i < nx; i++) { D.push([]); const i0 = lo(xs, xs[i] - R), i1 = hi(xs, xs[i + 1] + R); for (let j = 0; j < ny; j++) { const j0 = lo(ys, ys[j] - R), j1 = hi(ys, ys[j + 1] + R); D[i].push(sF(i0, i1, j0, j1) > 0); } }
      const empty = D.map((c) => c.map((v) => !v)), sE = sums(empty), F = [];
      for (let i = 0; i < nx; i++) { F.push([]); const xa = xs[i] - R, xb = xs[i + 1] + R, i0 = lo(xs, xa), i1 = hi(xs, xb); for (let j = 0; j < ny; j++) { const ya = ys[j] - R, yb = ys[j + 1] + R, inGrid = xa >= xs[0] - 1 && xb <= xs[nx] + 1 && ya >= ys[0] - 1 && yb <= ys[ny] + 1; F[i].push(F0[i][j] || (inGrid && sE(i0, i1, lo(ys, ya), hi(ys, yb)) === 0)); } }
      const out = F.map((c) => c.map(() => false)), stack = [];
      for (let i = 0; i < nx; i++) stack.push([i, 0], [i, ny - 1]); for (let j = 0; j < ny; j++) stack.push([0, j], [nx - 1, j]);
      while (stack.length) { const [i, j] = stack.pop(); if (i < 0 || j < 0 || i >= nx || j >= ny || F[i][j] || out[i][j]) continue; out[i][j] = true; stack.push([i + 1, j], [i - 1, j], [i, j + 1], [i, j - 1]); }
      for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) if (!F[i][j] && !out[i][j]) F[i][j] = true;
      const loops = OR.trace(xs, ys, (x, y, i, j) => F[i][j]).filter((l) => G.area(l) > 0).sort((a, b) => G.area(b) - G.area(a));
      return loops.length ? tidy(loops[0].map(fr.from)) : null;
    });
  };
  /* contour sans points alignés ni côtés minuscules */
  const tidy = (P) => { let Q = P.slice(); for (let pass = 0; pass < 4; pass++) { const n = Q.length; if (n <= 4) break; Q = Q.filter((p, k) => { const a = Q[(k - 1 + n) % n], b = Q[(k + 1) % n]; return G.dist(a, p) > 30 && Math.abs(G.cross(G.norm(G.sub(p, a)), G.norm(G.sub(b, p)))) > 0.02; }); } return Q; };
  /* décalage d'un contour avec limite d'onglet (pas de pointe à l'infini entre deux côtés presque alignés) */
  const offset = (P, d) => {
    const n = P.length, L = P.map((a, i) => { const b = P[(i + 1) % n], u = G.norm(G.sub(b, a)), nr = G.perp(u); return { p: G.add(a, G.mul(nr, d)), d: u, q: G.add(b, G.mul(nr, d)) }; });
    return P.map((v, i) => { const A = L[(i - 1 + n) % n], B = L[i]; const x = Math.abs(G.cross(A.d, B.d)) < 0.05 ? null : G.lineInter(A.p, A.d, B.p, B.d); return x && G.dist(x, v) < 3 * Math.abs(d) ? x : G.lerp(A.q, B.p, 0.5); });
  };
  /* face extérieure : l'emprise élargie de l'épaisseur du mur */
  E.outer = (fid) => {
    const P = E.inner(fid); if (!P) return null; const T = E.T(fid);
    return remember('out|' + T + '|' + JSON.stringify(P), () => { const a = offset(P, T), b = offset(P, -T); return Math.abs(G.area(a)) > Math.abs(G.area(b)) ? a : b; });
  };
  /* recalage d'un étage sur un autre (plans importés de pages différentes) : emprises extérieures centrées l'une sur l'autre */
  E.shift = (fid, ref) => {
    if (fid === ref) return { x: 0, y: 0 }; const a = E.outer(fid), b = E.outer(ref); if (!a || !b) return { x: 0, y: 0 };
    const A = G.bbox(a), B = G.bbox(b); return { x: (B.x0 + B.x1 - A.x0 - A.x1) / 2, y: (B.y0 + B.y1 - A.y0 - A.y1) / 2 };
  };
  const toward = (r, o, g) => { let nin = G.perp(g.d); if (!G.pointInPoly(G.add(G.lerp(g.p0, g.p1, 0.5), G.mul(nin, 15)), r.pts)) nin = G.mul(nin, -1); return nin; };
  E.nin = toward;
  E.DOORISH = ['porte', 'porte2', 'porte-fenetre', 'baie', 'coulissante', 'passage'];
  /* ouvertures des murs de façade, ramenées sur le côté du contour extérieur qui les porte (u le long du côté, hauteurs depuis le sol de l'étage) */
  E.openings = (fid) => {
    const out = E.outer(fid), inn = E.inner(fid), T = E.T(fid); if (!out || !inn) return [];
    const res = [];
    for (const r of App.rooms(fid)) for (const o of r.openings || []) {
      if (o.type === 'velux' || App.ops.twin(r, o)) continue;
      const g = App.ops.geo(r, o); if (!g || g.w < 50) continue; const nin = toward(r, o, g), m = G.lerp(g.p0, g.p1, 0.5);
      if (G.pointInPoly(G.add(m, G.mul(nin, -40)), inn)) continue; // ouverture d'un mur intérieur (le refend est comblé dans l'emprise)
      const qm = G.add(m, G.mul(nin, -T)); let best = null;
      for (let k = 0; k < out.length; k++) { const A = out[k], B = out[(k + 1) % out.length], L = G.dist(A, B); if (L < 1) continue; const d = G.mul(G.sub(B, A), 1 / L); if (Math.abs(G.dot(d, g.d)) < 0.985) continue; const dist = Math.abs(G.cross(d, G.sub(qm, A))), ua = G.dot(G.sub(G.add(g.p0, G.mul(nin, -T)), A), d), ub = G.dot(G.sub(G.add(g.p1, G.mul(nin, -T)), A), d), ov = Math.min(L, Math.max(ua, ub)) - Math.max(0, Math.min(ua, ub)); if (dist < 140 && ov > 50 && (!best || ov - dist > best.sc)) best = { k, A, d, L, dist, sc: ov - dist }; }
      if (!best) continue;
      const u = (p) => G.dot(G.sub(G.add(p, G.mul(nin, -T)), best.A), best.d); let u0 = u(g.p0), u1 = u(g.p1); if (u0 > u1) [u0, u1] = [u1, u0]; u0 = Math.max(0, u0); u1 = Math.min(best.L, u1); if (u1 - u0 < 50) continue;
      const lib = PL.lib.openings.find((x) => x.id === o.type) || {}, Hc = App.feat.ceiling(r) * 10;
      const floorLevel = App.ops.DOORS.includes(o.type) || ['passage', 'porte-fenetre', 'baie', 'garage'].includes(o.type);
      const sill = floorLevel ? 0 : Math.max(0, Math.min(Hc - 100, o.sill ?? lib.sill ?? 0)), top = Math.max(sill + 100, Math.min(Hc, sill + (o.h || lib.h || 2040)));
      res.push({ k: best.k, u0, u1, sill, top, o, r, g, nin, T, door: floorLevel && E.DOORISH.includes(o.type), glass: !['porte', 'porte2', 'passage', 'coulissante', 'garage'].includes(o.type), garage: o.type === 'garage' });
    }
    return res;
  };
  /* le mur d'une ouverture est-il en façade ? (profondeur de l'embrasure = épaisseur du mur) */
  E.wallDepth = (r, o) => {
    if (!E.cfg().on) return null; const fid = r.floor, inn = E.inner(fid); if (!inn) return null; const g = App.ops.geo(r, o); if (!g) return null;
    const nin = toward(r, o, g); return G.pointInPoly(G.add(G.lerp(g.p0, g.p1, 0.5), G.mul(nin, -40)), inn) ? null : E.T(fid);
  };

  /* ---------- toiture du dernier étage, dans le repère de l'étage ref ----------
     volumes : bandes de même profondeur le long du faîtage ; plans de couverture z = a·x + b·y + c (repère local du faîtage),
     la couverture est leur enveloppe basse (pans, croupes) ; sous-face = plan − épaisseur verticale. */
  const compass = (d) => (Math.abs(d.x) >= Math.abs(d.y) ? (d.x > 0 ? 'est' : 'ouest') : d.y > 0 ? 'nord' : 'sud');
  E.roof = (ref) => {
    const L = E.floors(), top = L[L.length - 1]; if (!top || !E.cfg().on) return null; const out = E.outer(top.id); if (!out) return null;
    const c = E.cfg(), sh = E.shift(top.id, ref), zF = E.zOf(top.id, ref), T = E.T(top.id);
    return remember(['roof', ref, JSON.stringify(c), JSON.stringify(out), sh.x, sh.y, zF].join('|'), () => {
      const P = out.map((p) => G.add(p, sh)); let th = OR.angleOf(P), fr = OR.frame(th), Q = P.map(fr.to), bb = G.bbox(Q);
      if (bb.h > bb.w) { th += Math.PI / 2; fr = OR.frame(th); Q = P.map(fr.to); bb = G.bbox(Q); }
      const xs = OR.coords(Q.map((p) => p.x), 20); let strips = [];
      for (let i = 0; i < xs.length - 1; i++) {
        const xm = (xs[i] + xs[i + 1]) / 2, ys = [];
        for (let k = 0; k < Q.length; k++) { const a = Q[k], b = Q[(k + 1) % Q.length]; if ((a.x - xm) * (b.x - xm) < 0) ys.push(a.y + ((b.y - a.y) * (xm - a.x)) / (b.x - a.x)); }
        if (ys.length >= 2) strips.push({ x0: xs[i], x1: xs[i + 1], y0: Math.min(...ys), y1: Math.max(...ys) });
      }
      // bande étroite (< 60 cm) fondue dans sa voisine ; voisines de même profondeur réunies
      for (let guard = 0; guard < 20; guard++) { const i = strips.findIndex((s) => s.x1 - s.x0 < 600); if (i < 0 || strips.length < 2) break; const j = i === 0 ? 1 : i === strips.length - 1 ? i - 1 : strips[i - 1].y1 - strips[i - 1].y0 >= strips[i + 1].y1 - strips[i + 1].y0 ? i - 1 : i + 1; const s = strips[i], t = strips[j]; strips[j] = { x0: Math.min(s.x0, t.x0), x1: Math.max(s.x1, t.x1), y0: t.y0, y1: t.y1 }; strips.splice(i, 1); }
      const vols = []; for (const s of strips) { const v = vols[vols.length - 1]; if (v && Math.abs(v.y0 - s.y0) < 30 && Math.abs(v.y1 - s.y1) < 30 && Math.abs(v.x1 - s.x0) < 1) v.x1 = s.x1; else vols.push(Object.assign({}, s)); }
      const rad = Math.PI / 180, tan = Math.tan(c.pitch * rad), tv = (c.roofT * 10) / Math.cos(c.pitch * rad), kn = c.knee * 10, ov = c.over * 10, vg = c.verge * 10;
      const tanB = Math.tan(c.croupeP * rad), tvB = (c.roofT * 10) / Math.cos(c.croupeP * rad), zc = zF + c.croupeH * 10, dirX = G.sub(fr.from({ x: 1, y: 0 }), fr.from({ x: 0, y: 0 }));
      const ends = { x0: compass(G.mul(dirX, -1)), x1: compass(dirX) };
      vols.forEach((v, i) => {
        const prev = vols[i - 1], next = vols[i + 1], free0 = !prev || Math.abs(prev.x1 - v.x0) > 1, free1 = !next || Math.abs(next.x0 - v.x1) > 1, z0 = zF + kn + tv;
        const te = Math.min(tv, 250); v.planes = [{ a: 0, b: tan, c: z0 - tan * (v.y0 + T), t: te, side: 'S' }, { a: 0, b: -tan, c: z0 + tan * (v.y1 - T), t: te, side: 'N' }];
        v.croupe = [];
        if (free0 && (c.croupe || []).includes(ends.x0)) { v.planes.push({ a: tanB, b: 0, c: zc + Math.min(tvB, 250) - tanB * v.x0, t: Math.min(tvB, 250), side: 'H0' }); v.croupe.push(0); }
        if (free1 && (c.croupe || []).includes(ends.x1)) { v.planes.push({ a: -tanB, b: 0, c: zc + Math.min(tvB, 250) + tanB * v.x1, t: Math.min(tvB, 250), side: 'H1' }); v.croupe.push(1); }
        v.ox0 = v.x0 - (free0 ? vg : 0); v.ox1 = v.x1 + (free1 ? vg : 0); v.oy0 = v.y0 - ov; v.oy1 = v.y1 + ov; v.free0 = free0; v.free1 = free1;
        v.ridge = z0 + tan * ((v.y1 - v.y0) / 2 - T);
      });
      return { fr, th, zF, T, tan, tv, vols, ends, zc };
    });
  };
  const zP = (q, x, y) => q.a * x + q.b * y + q.c;
  E.zPlane = zP;
  /* couverture (dessus) et sous-face au point local q d'un volume */
  E.topZ = (v, x, y) => Math.min(...v.planes.map((q) => zP(q, x, y)));
  E.underZ = (v, x, y) => Math.min(...v.planes.map((q) => zP(q, x, y) - q.t));
  /* haut d'un mur du dernier étage au point p du plan (repère ref) : la sous-face du volume le plus haut qui le couvre */
  E.wallTop = (R, p) => { const q = R.fr.to(p); let best = null; for (const v of R.vols) if (q.x >= v.x0 - 2 && q.x <= v.x1 + 2 && q.y >= v.y0 - 2 && q.y <= v.y1 + 2) { const z = E.underZ(v, q.x, q.y); if (best == null || z > best) best = z; } return best; };
  /* pans de couverture d'un volume : contour (débords compris) découpé par les arêtes (faîtage, arêtiers) */
  const clip = (poly, o, nr) => { const out = []; const side = (p) => G.dot(G.sub(p, o), nr); for (let i = 0; i < poly.length; i++) { const a = poly[i], b = poly[(i + 1) % poly.length], sa = side(a), sb = side(b); if (sa >= 0) out.push(a); if ((sa >= 0) !== (sb >= 0)) out.push(G.lerp(a, b, sa / (sa - sb))); } return out; };
  const below = (poly, q, others) => { let P = poly; for (const r of others) { const A = { x: q.a - r.a, y: q.b - r.b }, dc = q.c - r.c, l2 = A.x * A.x + A.y * A.y; if (l2 < 1e-12) { if (dc > 0) return []; continue; } P = clip(P, G.mul(A, -dc / l2), G.mul(A, -1)); if (P.length < 3) return []; } return P; };
  E.facets = (v, poly) => v.planes.map((q, i) => ({ q, poly: below(poly || [{ x: v.ox0, y: v.oy0 }, { x: v.ox1, y: v.oy0 }, { x: v.ox1, y: v.oy1 }, { x: v.ox0, y: v.oy1 }], q, v.planes.filter((r, j) => j !== i)) })).filter((f) => f.poly.length >= 3 && Math.abs(G.area(f.poly)) > 100);
  /* débords (sous-faces visibles) : bandes d'égout et de rive, hors des murs */
  E.overhangs = (v) => {
    const R = (x0, y0, x1, y1) => (x1 - x0 > 1 && y1 - y0 > 1 ? [{ x: x0, y: y0 }, { x: x1, y: y0 }, { x: x1, y: y1 }, { x: x0, y: y1 }] : null);
    return [R(v.ox0, v.oy0, v.ox1, v.y0), R(v.ox0, v.y1, v.ox1, v.oy1), R(v.ox0, v.y0, v.x0, v.y1), R(v.x1, v.y0, v.ox1, v.y1)].filter(Boolean);
  };
  /* tranche visible entre deux volumes accolés : le pignon du plus haut au-dessus de la couverture du plus bas */
  E.junctions = (R) => {
    const out = [];
    for (let i = 0; i < R.vols.length - 1; i++) {
      const a = R.vols[i], b = R.vols[i + 1]; if (Math.abs(a.x1 - b.x0) > 1) continue; const xs = a.x1;
      const hi = a.y1 - a.y0 >= b.y1 - b.y0 ? a : b, lo = hi === a ? b : a, y0 = Math.max(lo.oy0, hi.y0), y1 = Math.min(lo.oy1, hi.y1); if (y1 - y0 < 10) continue;
      const ys = [y0, y1, (hi.y0 + hi.y1) / 2, (lo.y0 + lo.y1) / 2, lo.y0, lo.y1].filter((y) => y >= y0 - 0.5 && y <= y1 + 0.5).sort((p, q) => p - q);
      const up = ys.map((y) => ({ y, z: E.underZ(hi, xs, y) })), dn = ys.map((y) => ({ y, z: Math.min(E.topZ(lo, xs, y), E.underZ(hi, xs, y)) }));
      out.push({ x: xs, up, dn, dir: hi === a ? 1 : -1 });
    }
    return out;
  };
  /* fenêtres de toit du dernier étage : rectangle de la trémie au plafond (rampant) et sur la couverture, repère ref */
  E.veluxes = (ref) => {
    const L = E.floors(), top = L[L.length - 1], R = E.roof(ref); if (!top || !R) return [];
    const sh = E.shift(top.id, ref), out = [], k = R.tv * Math.cos(Math.atan(R.tan)) * Math.sin(Math.atan(R.tan));
    for (const r of App.rooms(top.id)) for (const o of r.openings || []) {
      if (o.type !== 'velux') continue; const g = App.ops.geo(r, o); if (!g) continue; const nin = toward(r, o, g), dv = (o.h || 980) * 0.72, s0 = o.up ?? 150; /* recul réglable dans la fiche du velux */
      const at = (p, d) => G.add(G.add(p, sh), G.mul(nin, d));
      const q = [at(g.p0, s0), at(g.p1, s0), at(g.p1, s0 + dv), at(g.p0, s0 + dv)], qo = q.map((p) => G.add(p, G.mul(nin, -k)));
      out.push({ r, o, q, qo, nin, fid: top.id, shift: sh, hull: [at(g.p0, s0 - k), at(g.p1, s0 - k), at(g.p1, s0 + dv), at(g.p0, s0 + dv)] });
    }
    return out;
  };
  E.roofAt = (R, p) => { const q = R.fr.to(p); for (const v of R.vols) if (q.x >= v.ox0 && q.x <= v.ox1 && q.y >= v.oy0 && q.y <= v.oy1) return E.topZ(v, q.x, q.y); return null; };
})();
