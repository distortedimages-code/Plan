/* Calepin — visite 3D à hauteur d'yeux : rendu papier / encre, contours nets, ombres et volumes en tramage. */
(function () {
  const PL = globalThis.PL, G = PL.geom, OR = PL.ortho, App = globalThis.App, S = App.state;
  const V = (App.fps = {});
  const SRC = 'https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js';
  const EYE = 1620, RAD = 220, WALK = 1350, SLAB = 200;
  let T = null, st = null;

  const load = () => (globalThis.THREE ? Promise.resolve(globalThis.THREE) : new Promise((res, rej) => {
    const s = document.createElement('script'); s.src = SRC; s.async = true;
    s.onload = () => (globalThis.THREE ? res(globalThis.THREE) : rej(new Error('three'))); s.onerror = () => rej(new Error('three'));
    document.head.appendChild(s);
  }));

  /* ---------- petite fabrique de géométrie (mm du plan → m, y vers le haut) ---------- */
  /* le plan a son axe y vers le haut de l'écran : dans la scène (y en haut, z vers soi), z = −y */
  let ZO = 0; // machine posée sur un support : tout son modèle est remonté de la hauteur de l'étage
  let FD = null; // meuble en cours de construction dans la pièce visitée : ses portes deviennent des vantaux animés
  const P3 = (p, h) => [p.x / 1000, (h + ZO) / 1000, -p.y / 1000];
  const H3 = (v, k = 1) => [k * v.x, 0, -k * v.y];
  const mk = () => ({ p: [], n: [], c: [], uv: [] });
  const tri = (B, a, b, c, hint, col, uv) => {
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
    let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const l = Math.hypot(nx, ny, nz); if (l < 1e-9) return;
    nx /= l; ny /= l; nz /= l;
    if (nx * hint[0] + ny * hint[1] + nz * hint[2] < 0) { const t = b; b = c; c = t; nx = -nx; ny = -ny; nz = -nz; if (uv) uv = [uv[0], uv[2], uv[1]]; }
    B.p.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2]);
    for (let k = 0; k < 3; k++) { B.n.push(nx, ny, nz); if (col) B.c.push(col[0], col[1], col[2]); }
    if (uv) B.uv.push(uv[0][0], uv[0][1], uv[1][0], uv[1][1], uv[2][0], uv[2][1]);
  };
  const quad = (B, a, b, c, d, hint, col) => { tri(B, a, b, c, hint, col); tri(B, a, c, d, hint, col); };
  const ln = (a, b) => st.L.push(a[0], a[1], a[2], b[0], b[1], b[2]);
  const fill = (B, outer, holes, hAt, hint, col, uvf) => {
    const V2 = (p) => new T.Vector2(p.x, p.y); const all = outer.concat(...holes);
    let f; try { f = T.ShapeUtils.triangulateShape(outer.map(V2), holes.map((h) => h.map(V2))); } catch (e) { return; }
    for (const [i, j, k] of f) { const q = [all[i], all[j], all[k]]; if (q.some((x) => !x)) continue; tri(B, P3(q[0], hAt(q[0])), P3(q[1], hAt(q[1])), P3(q[2], hAt(q[2])), hint, col, uvf ? q.map(uvf) : null); }
  };
  /* surface réglée entre deux contours de même nombre de sommets (a en za, b en zb) : faces tournées vers l'extérieur, ou vers l'axe (in) ; fond optionnel */
  const loft = (B, f, q, col) => {
    const A = q.a, Bq = q.b, n = A.length; if (n < 3 || Bq.length !== n) return; let ar = 0; for (let i = 0; i < n; i++) { const p = A[i], r = A[(i + 1) % n]; ar += p[0] * r[1] - r[0] * p[1]; }
    const W = (p, z) => P3(f.at(p[0], p[1]), z);
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n, du = A[j][0] - A[i][0], dv = A[j][1] - A[i][1]; let nu = ar > 0 ? dv : -dv, nv = ar > 0 ? -du : du; if (q.in) { nu = -nu; nv = -nv; }
      const o = f.at(0, 0), wn = G.sub(f.at(nu, nv), o), hz = q.in ? (q.za > q.zb ? 0.3 : -0.3) : 0, L = Math.hypot(wn.x, wn.y) || 1;
      quad(B, W(A[i], q.za), W(A[j], q.za), W(Bq[j], q.zb), W(Bq[i], q.zb), [wn.x / L, hz, -wn.y / L], col);
      if (!q.nl) ln(W(A[i], q.za), W(Bq[i], q.zb));
    }
    if (!q.nl) for (let i = 0; i < n; i++) { const j = (i + 1) % n; ln(W(A[i], q.za), W(A[j], q.za)); ln(W(Bq[i], q.zb), W(Bq[j], q.zb)); }
    if (q.cap) fill(B, Bq.map((p) => f.at(p[0], p[1])), [], () => q.zb, q.cap === 'up' ? [0, 1, 0] : [0, -1, 0], col);
  };
  const outward = (poly, a, b) => { const d = G.norm(G.sub(b, a)); let o = { x: d.y, y: -d.x }; if (G.pointInPoly(G.add(G.lerp(a, b, 0.5), G.mul(o, 2)), poly)) o = G.mul(o, -1); return o; };
  /* prisme vertical : côtés, dessus (et dessous s'il décolle du sol), arêtes */
  const prism = (B, poly, y0, y1, col, smooth, holes, nol, bot) => { /* bot : face du dessous même au ras du sol (couvercle qui bascule) */
    const n = poly.length; if (n < 3 || y1 - y0 < 1) return; holes = (holes || []).filter((h) => h.length >= 3);
    const ring = (R, sg) => { // côtés d'un contour (sg −1 : un trou, faces tournées vers son intérieur)
      const m = R.length;
      for (let i = 0; i < m; i++) { const a = R[i], b = R[(i + 1) % m]; if (G.dist(a, b) < 0.5) continue; const o = G.mul(outward(R, a, b), sg); quad(B, P3(a, y0), P3(b, y0), P3(b, y1), P3(a, y1), H3(o), col); }
      const corner = (i) => { const a = R[(i + m - 1) % m], b = R[i], c = R[(i + 1) % m], u = G.sub(b, a), v = G.sub(c, b); return Math.abs(Math.atan2(G.cross(u, v), G.dot(u, v))) > 0.2 || !(G.dist(a, b) > 0.5 && G.dist(b, c) > 0.5); }; /* arête verticale aux vrais angles seulement (pas le long d'un arrondi) */
      if (nol) return; /* feuillage : pas de traits en mode Rendu */
      for (let i = 0; i < m; i++) { const a = R[i], b = R[(i + 1) % m]; ln(P3(a, y1), P3(b, y1)); ln(P3(a, y0), P3(b, y0)); if (!smooth && corner(i)) ln(P3(a, y0), P3(a, y1)); }
      if (smooth) for (const k of [0, Math.round(m / 4), Math.round(m / 2), Math.round((3 * m) / 4)]) ln(P3(R[k % m], y0), P3(R[k % m], y1));
    };
    ring(poly, 1); for (const h of holes) ring(h, -1);
    fill(B, poly, holes, () => y1, [0, 1, 0], col); if (y0 > 5 || bot) fill(B, poly, holes, () => y0, [0, -1, 0], col);
  };
  /* demi-plan (Sutherland–Hodgman) : garde le côté dot(p − o, nr) ≥ 0 */
  const clip = (poly, o, nr) => { const out = []; const side = (p) => G.dot(G.sub(p, o), nr); for (let i = 0; i < poly.length; i++) { const a = poly[i], b = poly[(i + 1) % poly.length], sa = side(a), sb = side(b); if (sa >= 0) out.push(a); if ((sa >= 0) !== (sb >= 0)) out.push(G.lerp(a, b, sa / (sa - sb))); } return out; };
  /* intersection pièce ∩ zone (faux plafond à cheval sur plusieurs pièces ou débordant dans les murs) */
  const inter = (pts, zp) => {
    const Z = G.area(zp) < 0 ? zp.slice().reverse() : zp;
    if (!Z.some((p) => G.pointInPoly(p, pts)) && !pts.some((p) => G.pointInPoly(p, Z)) && !G.pointInPoly(G.centroid(Z), pts)) return [];
    const fr = OR.frame(OR.angleOf(pts)); const A = OR.square(pts.map(fr.to)), C = OR.square(Z.map(fr.to));
    if (A && C) {
      const xs = OR.coords(A.concat(C).map((p) => p.x)), ys = OR.coords(A.concat(C).map((p) => p.y));
      return OR.trace(xs, ys, (x, y) => G.pointInPoly({ x, y }, A) && G.pointInPoly({ x, y }, C)).filter((l) => G.area(l) > 1e4).map((l) => l.map(fr.from));
    }
    const R = G.area(pts) < 0 ? pts.slice().reverse() : pts;
    const convex = (P) => P.every((p, i) => G.cross(G.sub(P[(i + 1) % P.length], p), G.sub(P[(i + 2) % P.length], P[(i + 1) % P.length])) >= -1e-6);
    const cut = (P, K) => { let o = P; for (let i = 0; i < K.length && o.length >= 3; i++) { const a = K[i], b = K[(i + 1) % K.length], d = G.sub(b, a); o = clip(o, a, { x: -d.y, y: d.x }); } return o.length >= 3 && Math.abs(G.area(o)) > 1e4 ? [o] : []; };
    if (convex(R)) return cut(Z, R);
    if (convex(Z)) return cut(R, Z);
    return G.pointInPoly(G.centroid(Z), pts) ? [Z] : [];
  };
  /* une pièce moins des trous (trémies) : par cases d'équerre si possible */
  const minus = (pts, cuts) => {
    cuts = cuts.filter((c) => c.some((p) => G.pointInPoly(p, pts)) || pts.some((p) => G.pointInPoly(p, c)) || G.pointInPoly(G.centroid(c), pts));
    if (!cuts.length) return [{ outer: pts, holes: [] }];
    const fr = OR.frame(OR.angleOf(pts)); const A = OR.square(pts.map(fr.to)), Cs = cuts.map((c) => OR.square(c.map(fr.to)));
    if (A && Cs.every(Boolean)) {
      const xs = OR.coords(A.concat(...Cs).map((p) => p.x)), ys = OR.coords(A.concat(...Cs).map((p) => p.y));
      const loops = OR.trace(xs, ys, (x, y) => G.pointInPoly({ x, y }, A) && !Cs.some((c) => G.pointInPoly({ x, y }, c)));
      const outs = loops.filter((l) => G.area(l) > 0), hs = loops.filter((l) => G.area(l) < 0);
      if (outs.length) return outs.map((o) => ({ outer: o.map(fr.from), holes: hs.filter((h) => G.pointInPoly(G.centroid(h), o)).map((h) => h.map(fr.from)) }));
    }
    return [{ outer: pts, holes: cuts.filter((c) => c.every((p) => G.pointInPoly(p, pts))) }];
  };
  const uniq = (vals, lo, hi) => { const s = vals.map((v) => Math.max(lo, Math.min(hi, v))).sort((a, b) => a - b); const o = []; for (const v of s) if (!o.length || v - o[o.length - 1] > 0.5) o.push(v); return o; };

  /* ---------- mobilier : hauteurs et volumes simples ---------- */
  const HGT = { chevet: 500, pax50: 2360, pax100: 2360, pax150: 2360, pax200: 2360, dressingL: 2360, commode3: 780, commode6: 780, hemnes8: 1310, kallax2: 770, kallax4: 1470, billy: 2020, besta: 420,
    caisson: 600, piano: 1250, pianon: 900, meublebas: 900, colonne: 2200, frigo: 1800, lv: 850, ilot: 900, vasque: 850, lavelinge: 850, angle: 420, douche90: 50, douche120: 50, baignoire: 560 };
  const frameOf = (P) => { const o = P[0], U = G.norm(G.sub(P[1], P[0])), Vv = G.norm(G.sub(P[3], P[0])); return { at: (u, v) => G.add(G.add(o, G.mul(U, u)), G.mul(Vv, v)), w: G.dist(P[0], P[1]), d: G.dist(P[0], P[3]), U, V: Vv }; };
  /* plaque verticale : contour dans le plan (u, z) du meuble, épaisseur de v0 à v1 (miroirs ronds, cadres) */
  const slab = (B, f, face, v0, v1, col, smooth) => {
    const n = face.length; if (n < 3) return; const W = (q, v) => P3(f.at(q[0], v), q[1]);
    const cu = face.reduce((a, q) => a + q[0], 0) / n, cz = face.reduce((a, q) => a + q[1], 0) / n;
    for (let i = 0; i < n; i++) { const a = face[i], b = face[(i + 1) % n]; let nu = b[1] - a[1], nz = -(b[0] - a[0]); if (nu * ((a[0] + b[0]) / 2 - cu) + nz * ((a[1] + b[1]) / 2 - cz) < 0) { nu = -nu; nz = -nz; } quad(B, W(a, v0), W(b, v0), W(b, v1), W(a, v1), [f.U.x * nu, nz, -f.U.y * nu], col); }
    let tr = []; try { tr = T.ShapeUtils.triangulateShape(face.map((q) => new T.Vector2(q[0], q[1])), []); } catch (e) { tr = []; }
    for (const [i, j, k] of tr) { tri(B, W(face[i], v0), W(face[j], v0), W(face[k], v0), H3(f.V, -1), col); tri(B, W(face[i], v1), W(face[j], v1), W(face[k], v1), H3(f.V), col); }
    for (let i = 0; i < n; i++) { const a = face[i], b = face[(i + 1) % n]; ln(W(a, v0), W(b, v0)); ln(W(a, v1), W(b, v1)); if (!smooth) ln(W(a, v0), W(a, v1)); }
    if (smooth) for (const k of [0, Math.round(n / 4), Math.round(n / 2), Math.round((3 * n) / 4)]) ln(W(face[k % n], v0), W(face[k % n], v1));
  };
  const sub = (f, u0, u1, v0, v1) => [f.at(u0, v0), f.at(u1, v0), f.at(u1, v1), f.at(u0, v1)];
  const ellipse = (f, n = 28, cu = f.w / 2, cv = f.d / 2, ru = f.w / 2, rv = f.d / 2) => { const o = []; for (let k = 0; k < n; k++) { const a = (k / n) * Math.PI * 2; o.push(f.at(cu + Math.cos(a) * ru, cv + Math.sin(a) * rv)); } return o; };
  /* canapés : assise, dossier le long du dos (côté 3 pour un droit, les deux côtés extérieurs pour un angle), accoudoirs aux bouts */
  App.sofaParts = (s) => {
    const id = s.lib || '', P = s.pts; if (!/^canape|^fauteuil$|^angle$/.test(id)) return null;
    if (P.length === 4) {
      const f = frameOf(P), w = f.w, d = f.d, ar = Math.min(170, w * 0.2), bk = Math.min(220, d * 0.25);
      return { seat: sub(f, ar, w - ar, 0, d - bk), back: [sub(f, 0, w, d - bk, d)], arms: [sub(f, 0, ar, 0, d - bk), sub(f, w - ar, w, 0, d - bk)] };
    }
    if (P.length !== 6 || id !== 'angle') return null;
    const sg = Math.sign(G.area(P)); let k = -1;
    for (let i = 0; i < 6; i++) { const a = P[(i + 5) % 6], b = P[i], c = P[(i + 1) % 6]; if (Math.sign(G.cross(G.sub(b, a), G.sub(c, b))) === -sg) { k = i; break; } }
    if (k < 0) return null;
    const O = P[(k + 3) % 6], A = P[(k + 4) % 6], Bp = P[(k + 5) % 6], C = P[(k + 2) % 6], D = P[(k + 1) % 6];
    const U = G.norm(G.sub(A, O)), Vv = G.norm(G.sub(C, O)), w1 = G.dist(A, O), w2 = G.dist(C, O), t1 = G.dist(Bp, A), t2 = G.dist(D, C);
    const at = (u, v) => G.add(G.add(O, G.mul(U, u)), G.mul(Vv, v)), R = (u0, u1, v0, v1) => [at(u0, v0), at(u1, v0), at(u1, v1), at(u0, v1)];
    const bk = Math.min(220, Math.min(t1, t2) * 0.25), ar = Math.min(170, Math.min(w1, w2) * 0.12);
    // méridienne : la branche la plus courte se termine sans accoudoir (les deux en ont un si les branches sont égales)
    const eq = Math.abs(w1 - w2) < 0.05 * Math.max(w1, w2), a1 = eq || w1 > w2 ? ar : 0, a2 = eq || w2 > w1 ? ar : 0;
    const arms = []; if (a1) arms.push(R(w1 - a1, w1, bk, t1)); if (a2) arms.push(R(bk, t2, w2 - a2, w2));
    return { seat: [at(bk, bk), at(w1 - a1, bk), at(w1 - a1, t1), at(t2, t1), at(t2, w2 - a2), at(bk, w2 - a2)], back: [R(0, w1, 0, bk), R(0, bk, bk, w2)], arms };
  };
  const legs = (B, f, y, s, ins, col) => { for (const [u, v] of [[ins, ins], [f.w - ins - s, ins], [f.w - ins - s, f.d - ins - s], [ins, f.d - ins - s]]) prism(B, sub(f, u, u + s, v, v + s), 0, y, col); };
  const furniture = (B, s, Hc, col) => {
    const id = s.lib || '', P = s.pts;
    if (s.kind === 'poteau') return prism(B, s.round && P.length === 4 ? ellipse(frameOf(P)) : P, 0, s.h ? Math.min(Hc, s.h * 10) : Hc, col, s.round);
    if (s.kind === 'exclusion') { if (id === 'tremie') return; if (id === 'poele') { const f = P.length === 4 ? frameOf(P) : null; prism(B, P, 0, 1100, col); if (f) prism(B, ellipse(f, 16, f.w / 2, f.d / 2, 90, 90), 1100, Hc, col, true); return; } return prism(B, P, 0, Hc, col); }
    if (s.kind === 'forme') return prism(B, P, 0, s.h ? s.h * 10 : 900, col);
    const sp = App.sofaParts(s);
    if (sp) { prism(B, sp.seat, 0, 430, col); for (const q of sp.back) prism(B, q, 0, 820, col); for (const q of sp.arms) prism(B, q, 0, 620, col); return; }
    if (P.length !== 4) return prism(B, P, 0, HGT[id] || 800, col);
    const f = frameOf(P), w = f.w, d = f.d;
    const M = PL.furnModel && PL.furnModel(id, w, d, s, { ceil: Hc }); // meubles modélisés (bibliothèque), luminaires accrochés au plafond de la pièce
    if (M) {
      const hz = (q) => q.holes && q.holes.map((h) => h.map(([u, v]) => f.at(u, v)));
      for (const q of M.solids) { if (q.rk && M.rack && FD && FD.s === s && st.leafDefs) continue; prism(B, q.pts.map(([u, v]) => f.at(u, v)), q.z0, q.z1, PH && (q.col || q.mat) ? hexLin(q.col || MATS[q.mat] || '#a4a6a9') : col, q.round, hz(q), PH && q.nl);
        if (PH && q.tex) { const o = f.at(0, 0), du = G.norm(G.sub(f.at(1000, 0), o)), dv = G.norm(G.sub(f.at(0, 1000), o)); fill(texBuf(q.tex), q.pts.map(([u, v]) => f.at(u, v)), [], () => q.z1 + 0.6, [0, 1, 0], null, (p) => [G.dot(G.sub(p, o), du) / 2000, G.dot(G.sub(p, o), dv) / 500]); } } /* pieds métal, plâtre… en mode Rendu */
      for (const q of M.slabs || []) slab(q.mat === 'mirror' && BM ? BM : B, f, q.face, q.v0, q.v1, q.mat === 'mirror' && BM ? [0.9, 0.9, 0.9] : PH && q.col ? hexLin(q.col) : col, q.round);
      for (const q of M.lofts || []) loft(B, f, q, PH && (q.col || q.mat) ? hexLin(q.col || MATS[q.mat] || '#a4a6a9') : col); /* parois en pente (cuve de baignoire) */
      if (M.doors && FD && FD.s === s && st.leafDefs) { const o0 = f.at(0, 0), U = G.norm(G.sub(f.at(1, 0), o0)), od = G.mul(G.norm(G.sub(f.at(0, 1), o0)), -1); /* portes de meuble : pivot sur la charnière, ouverture vers l'avant */
        M.doors.forEach((q, k) => { const cd = q.side === 'd' ? G.mul(U, -1) : U; st.leafDefs.push({ kind: 'swing', furn: true, o: { oid: s.id + ':' + k }, self: s.id, into: FD.home || null, h0: f.at(q.side === 'd' ? q.u1 : q.u0, q.v), cd, od, L: q.u1 - q.u0, th: q.th, s: Math.sign(G.cross(cd, od)) || 1, A: Math.PI / 2, z0: ZO + q.z0, z1: ZO + q.z1, rgb: PH && q.col ? hexLin(q.col) : col, ex: (q.ex || []).map((e) => Object.assign({}, e, { z0: ZO + e.z0, z1: ZO + e.z1 })) }); }); }
      if (M.rack && FD && FD.s === s && st.leafDefs) { const o0 = f.at(0, 0), hand = Math.sign(G.cross(G.sub(f.at(1, 0), o0), G.sub(f.at(0, 1), o0))) || 1; /* pièces mobiles (étendoir) : un seul toucher les déplie toutes */
        const parts = M.rack.map((p) => {
          if (p.tilt) { const pv = f.at(p.tilt.from[0], p.tilt.from[1]), dw = G.norm(G.sub(f.at(p.tilt.from[0] + p.tilt.dir[0], p.tilt.from[1] + p.tilt.dir[1]), pv)), th = Math.atan2(dw.y, dw.x), hz = ZO + p.tilt.z; /* couvercle : pivote autour de sa charnière horizontale */
            const sol = p.solids.map((q) => ({ pts: q.pts.map(([u, v]) => G.rot(G.sub(f.at(u, v), pv), -th)), z0: ZO + q.z0 - hz, z1: ZO + q.z1 - hz, col: q.col })); let cy = 0, nn = 0; for (const q of sol) for (const pt of q.pts) { cy += pt.y; nn++; }
            return { solids: sol, pv, th, hz, tilt: p.tilt.ang * (Math.sign(cy / (nn || 1)) || 1) }; }
          if (p.stretch) { const pv = f.at(p.stretch.from[0], p.stretch.from[1]), dw = G.norm(G.sub(f.at(p.stretch.from[0] + p.stretch.dir[0], p.stretch.from[1] + p.stretch.dir[1]), pv)), th = Math.atan2(dw.y, dw.x); /* fils qui se déroulent : géométrie dans l'axe du fil, étirée de 0 à 1 */
            return { solids: p.solids.map((q) => ({ pts: q.pts.map(([u, v]) => G.rot(G.sub(f.at(u, v), pv), -th)), z0: ZO + q.z0, z1: ZO + q.z1, col: q.col })), pv, th, stretch: true }; }
          const pv = f.at(p.pivot[0], p.pivot[1]); return { solids: p.solids.map((q) => ({ pts: q.pts.map(([u, v]) => G.sub(f.at(u, v), pv)), z0: ZO + q.z0, z1: ZO + q.z1, col: q.col })), pv, ang: (p.ang || 0) * hand, off: p.off ? G.sub(f.at(p.off[0], p.off[1]), o0) : null, dz: p.off ? p.off[2] || 0 : 0 }; });
        const grp = []; M.rack.forEach((p, i) => { const g = p.grp || 0; (grp[g] = grp[g] || []).push(parts[i]); }); /* groupes indépendants (portes coulissantes) : chacun s'ouvre de son côté */
        grp.forEach((ps, g) => { if (ps) st.leafDefs.push({ kind: 'rack', furn: true, o: { oid: s.id + ':r' + (g || '') }, self: s.id, parts: ps, rgb: col, t: s.deplie ? 1 : 0, t0: s.deplie ? 1 : 0, lim: 1, z0: 0, z1: 0 }); }); }
      for (const g of M.glass || []) { const Q = g.q.map(([u, v, z]) => P3(f.at(u, v), z)); if (GLS) { const c = hexLin(g.col || '#dfe9ea'); tri(GLS, Q[0], Q[1], Q[2], [0, 0, 1], c); tri(GLS, Q[0], Q[2], Q[3], [0, 0, 1], c); } for (let i = 0; i < 4; i++) ln(Q[i], Q[(i + 1) % 4]); } /* verre : transparent en mode Rendu, arêtes en mode Trait */
      for (const [a, b] of M.lines) ln(P3(f.at(a[0], a[1]), a[2]), P3(f.at(b[0], b[1]), b[2]));
      // luminaires : tissu et diffuseurs à part (ils s'illuminent en mode Rendu), sources de lumière posées dans la scène
      for (const q of M.glow || []) prism(PH && M.lamps ? glowBuf(s.id, q.k || 0.5) : B, q.pts.map(([u, v]) => f.at(u, v)), q.z0, q.z1, PH ? hexLin(q.col || '#f4f1ea') : col, q.round, hz(q));
      if (PH && M.halo) st.halos.push({ sid: s.id, f, h: M.halo, zo: ZO }); // miroir rétroéclairé : halo sur le mur
      if (M.lamps) { if (!st.lumList.includes(s.id)) st.lumList.push(s.id); if (PH) { const lm = PL.lumNominal((PL.lib.furniture || []).find((x) => x.id === id), w, d); for (const L of M.lamps) st.lampDefs.push({ sid: s.id, p: f.at(L.u, L.v), z: L.z + ZO, kind: L.kind, dir: L.dir || -1, angle: L.angle, lm: lm * (L.part || 1), gain: L.gain || 1, ns: !!L.ns }); } }
      return;
    }
    if (/^lit/.test(id) && id !== 'litbebe') { const mc = PH && PL.ikeaCol && PL.ikeaCol(PL.lib.furniture.find((x) => x.id === id), s) ? hexLin('#e7e3dc') : col; prism(B, sub(f, 0, w, 0, d), 0, 280, col); prism(B, sub(f, 25, w - 25, 25, d - 70), 280, 480, mc); prism(B, sub(f, 0, w, d - 60, d), 280, 950, col); return; }
    if (id === 'litbebe') { prism(B, sub(f, 0, w, 0, d), 0, 900, col); return; }
    if (id === 'tableronde') { prism(B, ellipse(f), 720, 750, col, true); prism(B, sub(f, w / 2 - 45, w / 2 + 45, d / 2 - 45, d / 2 + 45), 0, 720, col); return; }
    if (/^(table|bureau)/.test(id)) { prism(B, sub(f, 0, w, 0, d), 720, 750, col); legs(B, f, 720, 50, 35, col); return; }
    if (id === 'basse') { prism(B, sub(f, 0, w, 0, d), 360, 400, col); legs(B, f, 360, 40, 25, col); return; }
    if (id === 'chaise') { prism(B, sub(f, 0, w, 0, d), 430, 460, col); legs(B, f, 430, 30, 15, col); prism(B, sub(f, 0, w, d - 35, d), 460, 880, col); return; }
    if (id === 'fauteuilbur') { prism(B, ellipse(f, 20, w / 2, d / 2, w * 0.38, d * 0.38), 440, 500, col, true); prism(B, sub(f, w / 2 - 30, w / 2 + 30, d / 2 - 30, d / 2 + 30), 0, 440, col); prism(B, sub(f, w * 0.18, w * 0.82, d - 70, d - 20), 500, 1050, col); return; }
    if (id === 'wc') { prism(B, sub(f, w * 0.12, w * 0.88, 0, d - 120), 0, 400, col); prism(B, sub(f, 0, w, d - 120, d), 0, 1100, col); return; }
    if (id === 'baignoire') { prism(B, sub(f, 0, w, 0, d), 0, 560, col); const q = sub(f, 70, w - 70, 70, d - 70); for (let i = 0; i < 4; i++) ln(P3(q[i], 560), P3(q[(i + 1) % 4], 560)); return; }
    if (/^douche/.test(id)) { prism(B, sub(f, 0, w, 0, d), 0, 50, col); for (const k of [0, 1]) ln(P3(f.at(0, k ? d : 0), 50), P3(f.at(0, k ? d : 0), 2000)); ln(P3(f.at(0, 0), 2000), P3(f.at(0, d), 2000)); return; }
    if (['meublebas', 'lv', 'ilot', 'vasque', 'lavelinge', 'colonne', 'frigo'].includes(id)) { prism(B, sub(f, 0, w, 50, d), 0, 100, col); prism(B, sub(f, 0, w, 0, d), 100, HGT[id], col); return; }
    prism(B, sub(f, 0, w, 0, d), 0, HGT[id] || 800, col);
  };

  /* ---------- escalier : marches découpées case par case, contremarches, limons en escalier ---------- */
  const stairModel = (s, Hf) => {
    const lay = App.stairs.layout(s); if (!lay) return null;
    const tr = App.stairs.treads(s, lay); const n = tr.n, L = lay.L, fr = lay.fr, cells = lay.cells; if (L < 100) return null;
    const pointAt = (t) => { for (const g of lay.segs) if (t <= g.t0 + g.l + 1e-6) { const u = g.l ? (t - g.t0) / g.l : 0; return { p: G.lerp(g.a, g.b, u), d: G.norm(G.sub(g.b, g.a)) }; } const g = lay.segs[lay.segs.length - 1]; return { p: g.b, d: G.norm(G.sub(g.b, g.a)) }; };
    const corner = (c) => lay.corners.find((q) => q.cell === c);
    const inCell = (c, p, e) => p.x >= c.x0 - e && p.x <= c.x1 + e && p.y >= c.y0 - e && p.y <= c.y1 + e;
    const rng = []; let t0 = 0;
    cells.forEach((c, k) => {
      if (k === cells.length - 1) { rng.push([t0, L]); return; }
      let t = t0 + 1; while (t < L && inCell(c, pointAt(t).p, -0.3)) t += 15; let lo = Math.max(t0, t - 15), hi = Math.min(t, L);
      for (let it = 0; it < 30; it++) { const m = (lo + hi) / 2; if (inCell(c, pointAt(m).p, -0.01)) lo = m; else hi = m; }
      rng.push([t0, hi]); t0 = hi;
    });
    const lineAt = (c, t) => { const { p, d } = pointAt(t); const q = corner(c); if (q && G.dist(p, q.inner) > 1) { const u = G.norm(G.sub(p, q.inner)); let nr = { x: -u.y, y: u.x }; if (G.dot(nr, d) < 0) nr = G.mul(nr, -1); return { o: q.inner, n: nr }; } return { o: p, n: d }; };
    const cellAt = (t) => { let k = rng.findIndex(([a, b]) => t >= a - 0.01 && t < b - 0.01); if (k < 0) k = cells.length - 1; return k; };
    const segIn = (c, o, dir) => { let s0 = -1e9, s1 = 1e9; for (const [p, q] of [[-dir.x, o.x - c.x0], [dir.x, c.x1 - o.x], [-dir.y, o.y - c.y0], [dir.y, c.y1 - o.y]]) { if (Math.abs(p) < 1e-12) { if (q < -0.01) return null; } else { const r = q / p; if (p < 0) s0 = Math.max(s0, r); else s1 = Math.min(s1, r); } } return s1 - s0 > 1 ? [G.add(o, G.mul(dir, s0)), G.add(o, G.mul(dir, s1))] : null; };
    const down = s.stair && s.stair.dir === 'descend', base = down ? -Hf : 0, rise = Hf / (n + 1), step = L / n, top = (k) => base + (k + 1) * rise;
    const pieces = [], risers = [];
    for (let k = 0; k < n; k++) {
      const tA = k * step, tB = (k + 1) * step;
      cells.forEach((c, ci) => {
        const [c0, c1] = rng[ci]; if (tB <= c0 + 0.5 || tA >= c1 - 0.5) return;
        let poly = OR.rect(c.x0, c.y0, c.x1, c.y1);
        if (tA > c0 + 0.5) { const l = lineAt(c, tA); poly = clip(poly, l.o, l.n); }
        if (tB < c1 - 0.5) { const l = lineAt(c, tB); poly = clip(poly, l.o, G.mul(l.n, -1)); }
        if (poly.length >= 3 && Math.abs(G.area(poly)) > 200) pieces.push({ k, poly: poly.map(fr.from) });
      });
      const ci = cellAt(tA), l = lineAt(cells[ci], tA), sg = segIn(cells[ci], l.o, { x: -l.n.y, y: l.n.x });
      if (sg) risers.push({ k, a: fr.from(sg[0]), b: fr.from(sg[1]), back: fr.from(G.mul(l.n, -1)) });
    }
    const tOf = (pw) => {
      const p = fr.to(pw); const ci = cells.findIndex((c) => inCell(c, p, 1)); if (ci < 0) return null; const c = cells[ci], [c0, c1] = rng[ci];
      const f = (t) => { const l = lineAt(c, t); return G.dot(G.sub(p, l.o), l.n); };
      if (f(c0) <= 0) return c0; if (f(c1) >= 0) return c1; let lo = c0, hi = c1;
      for (let it = 0; it < 28; it++) { const m = (lo + hi) / 2; if (f(m) > 0) lo = m; else hi = m; } return (lo + hi) / 2;
    };
    const kOf = (p) => { const t = tOf(p); return t == null ? null : Math.max(0, Math.min(n - 1, Math.floor(t / step))); };
    const bot = fr.from(lay.path[0]), topP = fr.from(lay.path[lay.path.length - 1]), P = s.pts, ent = down ? topP : bot; let open = -1, od = Infinity;
    for (let i = 0; i < P.length; i++) { const dd = G.distPointSeg(ent, P[i], P[(i + 1) % P.length]); if (dd < od) { od = dd; open = i; } }
    return { s, n, rise, base, top, pieces, risers, kOf, tOf, L, bot, topP, open, down, Hf, fr };
  };

  /* marche sous un objet posé contre le mur d'un escalier (applique) : hauteur du dessus de la marche, depuis le sol de l'étage */
  const stepAt = (s, list) => {
    const c = G.centroid(s.pts); let best = null;
    for (const m of list) {
      const P = m.s.pts; let p = null;
      if (G.pointInPoly(c, P)) p = c;
      else { let bd = 400; for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length], ab = G.sub(b, a), L2 = G.dot(ab, ab); if (L2 < 1) continue; const t = Math.max(0.02, Math.min(0.98, G.dot(G.sub(c, a), ab) / L2)), q = G.add(a, G.mul(ab, t)), dd = G.dist(c, q); if (dd < bd) { const ins = G.mul(outward(P, a, b), -30); bd = dd; p = G.add(q, ins); } } }
      if (!p) continue; const k = m.kOf(p); if (k == null) continue; const dd = G.dist(c, p);
      if (!best || dd < best.dd) best = { dd, k, n: m.n, z: m.top(k), down: m.down, stair: m.s };
    }
    return best;
  };
  /* l'escalier vu de l'autre étage : même volée, en haut (trémie, « descend ») ou en bas (« monte ») ; off : décalage du plan d'un étage à l'autre */
  const lvl = (f) => f.level ?? 0;
  const nextFloor = (fid, up) => { const f0 = S.p.floors.find((x) => x.id === fid); if (!f0) return null; return S.p.floors.filter((x) => (up ? lvl(x) > lvl(f0) : lvl(x) < lvl(f0))).sort((a, b) => (up ? lvl(a) - lvl(b) : lvl(b) - lvl(a)))[0] || null; };
  /* une volée dessinée sur deux étages : si le départ n'a été réglé que d'un côté, l'autre le reprend (sinon un escalier en U peut partir du mauvais côté) */
  const aligned = (s) => {
    if (!s.stair || (s.stair.userSet && s.stair.fin && s.stair.mid)) return s; const down = s.stair.dir === 'descend', f = nextFloor(s.floor, !down); if (!f) return s;
    const twin = (ok) => App.shapesOn(f.id).find((x) => x.kind === 'escalier' && x.stair && ok(x.stair) && (x.stair.dir === 'descend') !== down && G.dist(G.centroid(x.pts), G.centroid(s.pts)) < 3000);
    const o = s.stair.userSet ? null : twin((q) => q.userSet && q.start), oF = s.stair.fin ? null : twin((q) => q.fin), oM = s.stair.mid ? null : twin((q) => q.mid); if (!o && !oF && !oM) return s;
    const add = {}; if (o) add.start = G.add(o.stair.start, G.sub(G.centroid(s.pts), G.centroid(o.pts))); if (oF) add.fin = oF.stair.fin; if (oM) { add.mid = oM.stair.mid; add.midH = oM.stair.midH; }
    return Object.assign({}, s, { stair: Object.assign({}, s.stair, add) });
  };
  /* finitions de l'escalier : marches, contremarches, côtés (une volée maçonnée a des côtés enduits comme les murs) */
  const TREADS = { parquet: null, chene: '#c9a27a', noyer: '#7a5236', beton: '#a9a59d', carrelage: '#d9d4cb', blanc: '#efeeea' };
  const stairCols = (s) => { const fin = (s.stair && s.stair.fin) || {}; if (!PH) return { T: st.C.stair, R: st.C.stair, S: st.C.stair }; const T = TREADS[fin.tread] ? hexLin(TREADS[fin.tread]) : st.C.stair; return { T, R: fin.riser === 'blanc' ? hexLin('#f1f0ec') : T, S: fin.side === 'marche' ? T : st.C.wall }; };
  const linkOf = (m, fid) => {
    const f0 = S.p.floors.find((x) => x.id === fid); if (!f0) return null;
    const f = nextFloor(fid, !m.down); if (!f) return null;
    const Hf2 = (f.ceiling || 250) * 10 + SLAB; let best = null;
    for (const o of App.shapesOn(f.id)) {
      if (o.kind !== 'escalier' || (o.stair && o.stair.dir === 'descend') === m.down) continue; const m2 = stairModel(aligned(o), Hf2); if (!m2) continue;
      const a = G.sub(m2.bot, m.bot), b = G.sub(m2.topP, m.topP), off = G.mul(G.add(a, b), 0.5), dd = Math.hypot(off.x, off.y) + G.dist(a, b);
      if (dd < 4000 && (!best || dd < best.dd)) best = { dd, m2, off, rev: G.dist(a, b) > 0.6 * m.L };
    }
    return { f, Hf2, m2: best && !best.rev ? best.m2 : null, off: best ? best.off : { x: 0, y: 0 } };
  };
  const onStair = (p) => { if (!p || !st.stairs) return null; for (const m of st.stairs) if (G.pointInPoly(p, m.s.pts)) { const t = m.tOf(p); return { m, t, z: t == null ? null : m.base + (m.Hf * t) / m.L }; } return null; };
  /* au milieu de la volée (ou au bout s'il n'y a pas d'escalier en face), on passe à l'étage relié */
  const stairHop = () => {
    const o = onStair(st.pos); if (!o || o.t == null || (st.hopP && G.dist(st.pos, st.hopP) < 350)) return; st.hopP = null;
    const { m, t } = o, k = linkOf(m, st.fid); if (!k) return;
    const go = k.m2 ? (m.down ? t < 0.45 * m.L : t > 0.55 * m.L) : (m.down ? t < 250 : t > m.L - 250); if (!go) return;
    let p = G.add(st.pos, k.off);
    if (!k.m2) { const e = m.down ? m.bot : m.topP, d = G.norm(G.sub(e, m.down ? m.topP : m.bot)); p = G.add(G.add(e, G.mul(d, 450)), k.off); }
    const rel = st.eye - o.z; setFloor(k.f.id, null, p);
    if (!k.m2 && (!walkable(st.pos) || onStair(st.pos) || clearance(st.pos) < RAD)) { // pas de trémie dessinée de ce côté : on sort à côté
      let q = null; for (let r = 150; r <= 3000 && !q; r += 150) for (let a = 0; a < 24; a++) { const c = { x: p.x + Math.cos((a * Math.PI) / 12) * r, y: p.y + Math.sin((a * Math.PI) / 12) * r }; if (walkable(c) && !onStair(c) && clearance(c) > RAD + 20) { q = c; break; } }
      if (q) st.pos = q;
    }
    st.hopP = Object.assign({}, st.pos); const o2 = onStair(st.pos); st.eye = (o2 && o2.z != null ? o2.z : 0) + rel; st.fz = o2 && o2.z != null ? o2.z : 0;
    App.toast && App.toast(k.f.name);
  };
  V.stepUnder = (s) => {
    const f = S.p.floors.find((x) => x.id === s.floor); if (!f) return null; const Hf = (f.ceiling || 250) * 10 + SLAB;
    return stepAt(s, App.shapesOn(s.floor).filter((o) => o.kind === 'escalier').map((o) => stairModel(aligned(o), Hf)).filter(Boolean));
  };
  /* mur central d'un escalier en U (entre les deux volées) : la poche du contour, vue dans le repère de l'escalier */
  const notchOf = (m) => { const L = m.s.pts.map(m.fr.to), xs = L.map((p) => p.x), ys = L.map((p) => p.y), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
    const R = [{ x: x0, y: y0 }, { x: x1, y: y0 }, { x: x1, y: y1 }, { x: x0, y: y1 }].map(m.fr.from); try { return minus(R, [m.s.pts]).filter((p) => Math.abs(G.area(p.outer)) > 5000); } catch (e) { return []; } };
  const buildStair = (B, m, Hc, rooms) => {
    const { s, pieces, risers, top, base, down, Hf } = m, P = s.pts, SC = stairCols(s), COL = SC.T;
    const mid = s.stair && ['muret', 'plein', 'rampant'].includes(s.stair.mid) ? s.stair.mid : null, notch = mid ? notchOf(m) : [], midE = new Set();
    if (notch.length) { for (let i = 0; i < P.length; i++) if (notch.some((q) => G.distPointPoly(G.lerp(P[i], P[(i + 1) % P.length], 0.5), q.outer) < 3)) midE.add(i);
      const h = mid === 'plein' ? Hc : Math.max(100, ((s.stair && s.stair.midH) || 100) * 10); // au-dessus du sol de l'étage du haut (muret) ou des marches (rampant)
      if (mid !== 'rampant') for (const q of notch) prism(B, q.outer, 0, down ? h : Math.min(Hf + h, Hf + 2500), st.C.wall, false, q.holes);
      else for (const q of notch) { // dessus en pente : à h au-dessus de la volée la plus haute de part et d'autre, du haut de l'escalier jusqu'au palier
        const L = q.outer.map(m.fr.to), xs = L.map((p) => p.x), ys = L.map((p) => p.y), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys), alongX = x1 - x0 >= y1 - y0;
        const len = alongX ? x1 - x0 : y1 - y0, hw = (alongX ? y1 - y0 : x1 - x0) / 2, c0 = alongX ? (y0 + y1) / 2 : (x0 + x1) / 2, N = Math.max(2, Math.ceil(len / 60));
        const at = (sv, w) => m.fr.from(alongX ? { x: x0 + sv, y: c0 + w } : { x: c0 + w, y: y0 + sv }), zb = down ? base : 0, zs = [];
        for (let i = 0; i <= N; i++) { const sv = (len * i) / N; let z = null; for (const sd of [-1, 1]) { const t = m.tOf(at(sv, sd * (hw + 90))); if (t != null) { const zz = base + (Hf * t) / m.L; z = z == null ? zz : Math.max(z, zz); } } zs.push(z); }
        for (let i = 0; i <= N; i++) if (zs[i] == null) { let j = 1; while (j <= N && zs[i - j] == null && zs[i + j] == null) j++; zs[i] = zs[i - j] != null ? zs[i - j] : zs[i + j] != null ? zs[i + j] : 0; }
        const zt = zs.map((z) => Math.max(zb + 50, z + h));
        for (let i = 0; i < N; i++) { const sa = (len * i) / N, sb = (len * (i + 1)) / N, aL = at(sa, -hw), aR = at(sa, hw), bL = at(sb, -hw), bR = at(sb, hw), za = zt[i], zc = zt[i + 1];
          quad(B, P3(aL, za), P3(aR, za), P3(bR, zc), P3(bL, zc), [0, 1, 0], st.C.wall);
          for (const [p, q2, n] of [[aL, bL, -1], [aR, bR, 1]]) { const o = G.norm(G.sub(at(sa, n * hw * 2), at(sa, 0))); quad(B, P3(p, zb), P3(q2, zb), P3(q2, zc), P3(p, za), H3(o), st.C.wall); ln(P3(p, za), P3(q2, zc)); } }
        for (const [i, sv, sg] of [[0, 0, -1], [N, len, 1]]) { const pL = at(sv, -hw), pR = at(sv, hw), o = G.norm(G.sub(at(sv + sg * 10, 0), at(sv, 0))); quad(B, P3(pL, zb), P3(pR, zb), P3(pR, zt[i]), P3(pL, zt[i]), H3(o), st.C.wall); ln(P3(pL, zt[i]), P3(pR, zt[i])); ln(P3(pL, zb), P3(pL, zt[i])); ln(P3(pR, zb), P3(pR, zt[i])); }
      } }
    for (const pc of pieces) fill(B, pc.poly, [], () => top(pc.k), [0, 1, 0], COL);
    for (const r of risers) { const y0 = base + r.k * m.rise, y1 = top(r.k); quad(B, P3(r.a, y0), P3(r.b, y0), P3(r.b, y1), P3(r.a, y1), H3(r.back), SC.R); ln(P3(r.a, y1), P3(r.b, y1)); ln(P3(r.a, y0), P3(r.b, y0)); }
    // côtés : découpés aux extrémités des marches
    const ends = risers.flatMap((r) => [r.a, r.b]);
    for (let i = 0; i < P.length; i++) {
      const a = P[i], b = P[(i + 1) % P.length], el = G.dist(a, b); if (el < 1 || (midE.has(i) && (!down || mid === 'rampant'))) continue; const d = G.norm(G.sub(b, a)); const o = outward(P, a, b);
      const us = uniq([0, el, ...ends.filter((e) => G.distPointSeg(e, a, b) < 3).map((e) => G.dot(G.sub(e, a), d))], 0, el);
      const ks = [];
      for (let j = 0; j < us.length - 1; j++) { const mid = G.sub(G.add(a, G.mul(d, (us[j] + us[j + 1]) / 2)), G.mul(o, 4)); ks.push(m.kOf(mid)); }
      for (let j = 0; j < us.length - 1; j++) {
        const k = ks[j]; if (k == null) continue; const pa = G.add(a, G.mul(d, us[j])), pb = G.add(a, G.mul(d, us[j + 1])), h = top(k);
        if (down) quad(B, P3(pa, base), P3(pb, base), P3(pb, 0), P3(pa, 0), H3(o, -1), st.C.wall);
        else if (i !== m.open) quad(B, P3(pa, 0), P3(pb, 0), P3(pb, h), P3(pa, h), H3(o), SC.S); /* au départ, la première contremarche est déjà là : pas de face en double (scintillement) */
        ln(P3(pa, h), P3(pb, h));
        const hn = j + 1 < ks.length && ks[j + 1] != null ? top(ks[j + 1]) : 0; ln(P3(pb, h), P3(pb, hn));
        if (j === 0) ln(P3(pa, 0), P3(pa, h));
      }
      if (!down) ln(P3(a, 0), P3(b, 0));
      // trémie : puits au-dessus (monte) ou garde-corps (descend)
      if (!down) { quad(B, P3(a, Hc), P3(b, Hc), P3(b, Hf + 2500), P3(a, Hf + 2500), H3(o, -1), st.C.wall); ln(P3(a, Hf), P3(b, Hf)); ln(P3(a, Hc), P3(a, Hf + 2500)); }
      else { ln(P3(a, base), P3(b, base)); ln(P3(a, base), P3(a, 0)); }
    }
    // garde-corps de la trémie, sur les bords qui ne longent pas un mur
    if (down) {
      const gd = App.stairs.guard(s), H = gd.h;
      for (const e of App.stairs.openEdges(s)) { if (midE.has(e.i)) continue;
        const a = e.a, b = e.b, el = G.dist(a, b), d = G.norm(G.sub(b, a)), o = outward(P, a, b), ins = G.mul(o, -1);
        if (gd.type === 'plein') { const q = [a, b, G.add(b, G.mul(ins, gd.th)), G.add(a, G.mul(ins, gd.th))]; prism(B, q, -SLAB, H, st.C.wall); }
        else if (gd.type === 'vitre') { const nb = Math.max(1, Math.ceil(el / 1100)); for (const y of [H, H - 40, 100]) ln(P3(a, y), P3(b, y)); for (let j = 0; j <= nb; j++) { const q = G.lerp(a, b, j / nb); ln(P3(q, 0), P3(q, H)); } const t = G.mul(ins, 25); for (let j = 0; j < nb; j++) { const q0 = G.add(G.lerp(a, b, j / nb), t), q1 = G.add(G.lerp(a, b, (j + 1) / nb), t); ln(P3(G.lerp(q0, q1, 0.12), 180), P3(G.lerp(q0, q1, 0.32), H - 120)); } }
        else if (gd.type === 'ajoure') { ln(P3(a, H), P3(b, H)); ln(P3(a, H - 40), P3(b, H - 40)); ln(P3(a, 80), P3(b, 80)); const nb = Math.max(1, Math.round(el / 120)); for (let j = 0; j <= nb; j++) { const q = G.lerp(a, b, j / nb); ln(P3(q, j === 0 || j === nb ? 0 : 80), P3(q, H)); } }
        if (gd.type !== 'aucun') st.rail.push([a, b]);
      }
    }
    if (!down) fill(B, P, [], () => Hf + 2500, [0, -1, 0], st.C.ceil);
    else fill(B, P, [], () => base, [0, 1, 0], st.C.floor);
  };

  /* ---------- plafonds rampants (zones « sous 1,80 m ») ---------- */
  const slopesOf = (room, Hc) => App.feat.zonesIn(room).filter((z) => !z.drop).map((z) => {
    const n = z.pts.length; let best = null;
    for (let i = 0; i < n; i++) { const a = z.pts[i], b = z.pts[(i + 1) % n], l = G.dist(a, b); if (G.distPointPoly(G.lerp(a, b, 0.5), room.pts) < 80 && (!best || l > best.l)) best = { a, b, l }; }
    if (!best) return null;
    const d = G.norm(G.sub(best.b, best.a)); let nin = { x: -d.y, y: d.x }; if (!G.pointInPoly(G.add(G.lerp(best.a, best.b, 0.5), G.mul(nin, 30)), z.pts)) nin = G.mul(nin, -1);
    const D = Math.max(...z.pts.map((p) => G.dot(G.sub(p, best.a), nin))), h0 = (z.hmin ?? 140) * 10, h1 = (z.hmax ?? 180) * 10; if (D < 50 || h1 <= h0 || h0 >= Hc) return null;
    const k = (h1 - h0) / D, D2 = (Hc - h0) / k; const ss = z.pts.map((p) => G.dot(G.sub(p, best.a), d)); const s0 = Math.min(...ss), s1 = Math.max(...ss);
    let poly = clip(room.pts, best.a, nin); poly = clip(poly, G.add(best.a, G.mul(nin, D2)), G.mul(nin, -1)); poly = clip(poly, G.add(best.a, G.mul(d, s0)), d); poly = clip(poly, G.add(best.a, G.mul(d, s1)), G.mul(d, -1));
    if (poly.length < 3 || Math.abs(G.area(poly)) < 1e4) return null;
    const hAt = (p) => h0 + k * Math.max(0, Math.min(D2, G.dot(G.sub(p, best.a), nin)));
    const inside = (p) => { const u = G.dot(G.sub(p, best.a), d), v = G.dot(G.sub(p, best.a), nin); return u >= s0 && u <= s1 && v >= -50 && v <= D2; };
    return { poly, hAt, inside };
  }).filter(Boolean);

  V.ceilAt = (room, p) => { const Hc = App.feat.ceiling(room) * 10; let h = Hc; try { for (const z of slopesOf(room, Hc)) if (z.inside(p)) h = Math.min(h, z.hAt(p)); } catch (e) { /* zone illisible : plafond plein */ } return h; };
  /* hauteur de mur disponible au droit d'une ouverture : la plus basse sur sa largeur, mesurée 10 cm dans la pièce */
  V.wallHeightAt = (room, o) => { const g = App.ops.geo(room, o); if (!g) return App.feat.ceiling(room) * 10; let h = Infinity; for (let k = 0; k <= 4; k++) h = Math.min(h, V.ceilAt(room, G.add(G.lerp(g.p0, g.p1, k / 4), G.mul(g.nin, 100)))); return h; };

  /* ---------- scène de l'étage ---------- */
  const opInfo = (r, o, Hc, nin) => {
    if (o.type === 'velux') return null; // dans le rampant, pas dans le mur
    const g = App.ops.geo(r, o); if (!g) return null; const lib = PL.lib.openings.find((x) => x.id === o.type) || {};
    const win = ['fenetre', 'fixe', 'velux', 'sautdeloup'].includes(o.type);
    const floorLevel = App.ops.DOORS.includes(o.type) || ['passage', 'porte-fenetre', 'baie', 'garage'].includes(o.type); // une porte part du sol, même si elle était une fenêtre avant
    const sill = floorLevel ? 0 : Math.max(0, Math.min(Hc - 100, o.sill ?? lib.sill ?? 0)), top = Math.max(sill + 100, Math.min(Hc, sill + (o.h || lib.h || 2040)));
    const tw = App.ops.twin(r, o), tg = tw && App.ops.geo(tw.room, tw.o);
    const xd = !tg && App.ext ? App.ext.wallDepth(r, o) : null, depth = tg ? Math.abs(G.dot(G.sub(tg.p0, g.p0), nin)) : xd || 300;
    const out = xd && App.ext.DOORISH.includes(o.type) && st.ext !== false ? [G.add(g.p0, G.mul(nin, -xd)), G.add(g.p1, G.mul(nin, -xd))] : null; /* porte sur le dehors : on peut sortir */
    return { o, g, lib, sill, top, u0: g.pos, u1: g.pos + g.w, win, tw, tg, depth, xq: out, pass: !win && (!!tg || !!out) && o.type !== 'fixe' };
  };

  const buildOpening = (B, r, I, W, nin) => {
    const { o, g, sill, top, depth, tw, lib } = I, out = G.mul(nin, -1), p0 = g.p0, p1 = g.p1, WALL = PH ? hexLin(wallHex(r, o.wall)) : st.C.wall;
    ln(P3(p0, sill), P3(p0, top)); ln(P3(p1, sill), P3(p1, top)); if (top < App.feat.ceiling(r) * 10 - 1) ln(P3(p0, top), P3(p1, top)); if (sill > 0) ln(P3(p0, sill), P3(p1, sill));
    const mine = !tw || String(o.oid) < String(tw.o.oid);
    if (mine && depth > 5) {
      const q0 = G.add(p0, G.mul(out, depth)), q1 = G.add(p1, G.mul(out, depth));
      quad(B, P3(p0, sill), P3(q0, sill), P3(q0, top), P3(p0, top), H3(W.d), WALL);
      quad(B, P3(p1, sill), P3(q1, sill), P3(q1, top), P3(p1, top), H3(W.d, -1), WALL);
      quad(B, P3(p0, top), P3(p1, top), P3(q1, top), P3(q0, top), [0, -1, 0], WALL);
      const cp = st.calP, flx = st._fl, thr = sill === 0 && tw && !I.win && cp && cp.doorMid !== false && flx && (r.parquet !== false || tw.room.parquet !== false);
      if (thr) { /* embrasure entre deux pièces : parquet continu, barre de seuil fine au joint (au milieu, ou sous la porte selon le calepinage) */
        fill(flx.FL, [p0, p1, q1, q0], [], () => 0, [0, 1, 0], null, flx.uvf);
        const at = PL.layout.doorJointAt(r, o, st.rooms, cp, depth), jw = Math.min(cp.doorJoint || 20, 40) + 12, a = Math.max(-jw / 2, at - jw / 2), b = Math.min(depth + jw / 2, at + jw / 2);
        prism(B, [G.add(p0, G.mul(out, a)), G.add(p1, G.mul(out, a)), G.add(p1, G.mul(out, b)), G.add(p0, G.mul(out, b))], 0, 5, PH ? hexLin('#bdb6a8') : st.C.sill);
      } else quad(B, P3(p0, sill), P3(p1, sill), P3(q1, sill), P3(q0, sill), [0, 1, 0], sill > 0 ? WALL : st.C.sill);
      for (const h of sill > 0 ? [sill, top] : [top]) { ln(P3(p0, h), P3(q0, h)); ln(P3(p1, h), P3(q1, h)); }
      if (!tw) { ln(P3(q0, sill), P3(q0, top)); ln(P3(q1, sill), P3(q1, top)); ln(P3(q0, top), P3(q1, top)); if (sill > 0) ln(P3(q0, sill), P3(q1, sill)); }
      // dormant et montants de la fenêtre
      if (!tw && (I.win || o.type === 'porte-fenetre' || o.type === 'baie')) {
        const k = Math.max(10, Math.min(depth * 0.55, depth - 30)), f0 = G.add(p0, G.mul(out, k)), f1 = G.add(p1, G.mul(out, k)), e = 45;
        const ins = (p, q) => G.add(p, G.mul(G.norm(G.sub(q, p)), e)); const g0 = ins(f0, f1), g1 = ins(f1, f0);
        const rect = (a, b, y0, y1) => { ln(P3(a, y0), P3(b, y0)); ln(P3(a, y1), P3(b, y1)); ln(P3(a, y0), P3(a, y1)); ln(P3(b, y0), P3(b, y1)); };
        rect(g0, g1, sill + e, top - e);
        const zf = o.fixe > 0 && (o.type === 'fenetre' || o.type === 'porte-fenetre') ? Math.min(top - e - 200, sill + o.fixe) : 0; // partie fixe basse (allège vitrée) : traverse
        if (zf) { ln(P3(g0, zf), P3(g1, zf)); ln(P3(g0, zf + 40), P3(g1, zf + 40)); }
        const leaves = o.type === 'fixe' ? 1 : App.ops.leaves(o); for (let j = 1; j < leaves; j++) { const q = G.lerp(g0, g1, j / leaves); ln(P3(q, (zf ? zf + 40 : sill + e)), P3(q, top - e)); }
        if (PH && (I.win || o.type === 'baie') && o.type !== 'velux') { // mode Rendu : vrais profils blancs (dormant, ouvrants, traverse et parclose de la partie fixe)
          const toward = (p, q, dd) => G.add(p, G.mul(G.norm(G.sub(q, p)), dd));
          const bar = (a, b, z0, z1, t = 60) => { const hh = G.mul(out, t / 2); prism(B, [G.sub(a, hh), G.sub(b, hh), G.add(b, hh), G.add(a, hh)], z0, z1, st.C.frame); };
          bar(f0, g0, sill, top, 70); bar(g1, f1, sill, top, 70); bar(f0, f1, top - e, top, 70); bar(f0, f1, sill, sill + e, 70);
          const z0 = zf ? zf + 40 : sill + e, z1 = top - e, SW = 50;
          if (zf) { bar(g0, g1, zf, zf + 40); bar(g0, toward(g0, g1, 30), sill + e, zf, 40); bar(toward(g1, g0, 30), g1, sill + e, zf, 40); bar(g0, g1, sill + e, sill + e + 30, 40); }
          for (let j = 0; j < leaves; j++) { const a = G.lerp(g0, g1, j / leaves), b = G.lerp(g0, g1, (j + 1) / leaves); bar(a, toward(a, b, SW), z0, z1, 54); bar(toward(b, a, SW), b, z0, z1, 54); bar(a, b, z0, z0 + SW, 54); bar(a, b, z1 - SW, z1, 54); }
        }
      }
    }
    if (o.type === 'garage' && !tw) { // porte sectionnelle fermée, rainurée tous les 50 cm
      const k = Math.max(20, depth * 0.6), a = G.add(p0, G.mul(out, k)), b = G.add(p1, G.mul(out, k)), th = G.mul(out, 40), GD = PH ? hexLin('#6c6f73') : st.C.furn;
      prism(B, [a, b, G.add(b, th), G.add(a, th)], sill, top, GD); for (let z = sill + 500; z < top - 100; z += 500) ln(P3(G.add(a, G.mul(nin, 1)), z), P3(G.add(b, G.mul(nin, 1)), z));
    }
    // saut de loup : puits de lumière en béton devant la fenêtre, dehors (fond en caillebotis, 3 parois)
    if (o.type === 'sautdeloup' && !tw) {
      const e = depth > 5 ? depth : 0, dw = o.well || lib.well || 500, sx = 100, zb = Math.max(0, sill - 160), zt = top + 320;
      const a0 = G.add(G.add(p0, G.mul(out, e)), G.mul(W.d, -sx)), a1 = G.add(G.add(p1, G.mul(out, e)), G.mul(W.d, sx)), b0 = G.add(a0, G.mul(out, dw)), b1 = G.add(a1, G.mul(out, dw));
      quad(B, P3(a0, zb), P3(a1, zb), P3(b1, zb), P3(b0, zb), [0, 1, 0], st.C.sill);
      const CW = st.C.well || WALL; quad(B, P3(a0, zb), P3(b0, zb), P3(b0, zt), P3(a0, zt), H3(W.d), CW); quad(B, P3(a1, zb), P3(b1, zb), P3(b1, zt), P3(a1, zt), H3(W.d, -1), CW); quad(B, P3(b0, zb), P3(b1, zb), P3(b1, zt), P3(b0, zt), H3(nin), CW);
      for (let z = zb + 250; z < zt; z += 250) { ln(P3(G.add(b0, G.mul(nin, 2)), z), P3(G.add(b1, G.mul(nin, 2)), z)); ln(P3(a0, z), P3(b0, z)); ln(P3(a1, z), P3(b1, z)); } // joints de coffrage
      for (const [p, q] of [[a0, b0], [a1, b1], [b0, b1]]) { ln(P3(p, zb), P3(q, zb)); ln(P3(p, zt), P3(q, zt)); } ln(P3(b0, zb), P3(b0, zt)); ln(P3(b1, zb), P3(b1, zt));
      for (let k = 1; k < 8; k++) { const t = k / 8; ln(P3(G.lerp(a0, a1, t), zb + 2), P3(G.lerp(b0, b1, t), zb + 2)); }
    }
    // vantaux (accent) : battants et coulissants animés, posés à part (on les ouvre et ferme d'un toucher)
    if (o.sw !== 0 && ['porte', 'porte2', 'porte-fenetre'].includes(o.type)) {
      const side = o.out ? -1 : 1, into = side > 0 ? r : tw ? tw.room : null, sh = side < 0 ? depth : 0; /* poussée vers l'autre pièce : le vantail bat sur l'autre face du mur */
      const leaves = App.ops.leaves(o) === 1 && o.type !== 'porte2' ? [[o.hinge === 'd' ? p1 : p0, g.w, o.hinge === 'd' ? -1 : 1]] : [[p0, g.w / 2, 1], [p1, g.w / 2, -1]];
      for (const [h, lw, sg] of leaves) { const cd = G.mul(g.d, sg), od = G.mul(g.nin, side); st.leafDefs.push({ kind: 'swing', o, into, wallP: [G.add(p0, G.mul(od, sh)), G.add(p1, G.mul(od, sh))], h0: G.add(h, G.mul(od, sh + 10)), cd, od, L: lw - 20, s: Math.sign(G.cross(cd, od)) || 1, A: Math.PI / 2, z0: 8, z1: top - 8 }); }
    } else if (o.sw !== 0 && o.type === 'coulissante') {
      const side = o.out ? -1 : 1, from = o.hinge === 'd' ? p1 : p0, to = o.hinge === 'd' ? p0 : p1, off = G.mul(g.nin, side * 30), th = G.mul(g.nin, side * 35);
      const a = G.add(to, off), b = G.add(from, off); st.leafDefs.push({ kind: 'slide', o, into: side > 0 ? r : tw ? tw.room : null, poly0: [a, b, G.add(b, th), G.add(a, th)], dir: G.norm(G.sub(from, to)), W: g.w, z0: 8, z1: top - 8 });
    }
  };

  /* embrasures de portes et passages entre deux pièces : le parquet y continue (calepinage : chaque pièce jusqu'au joint) */
  const embrasures = (rooms) => {
    const out = [], P = Object.assign({}, PL.layout.DEFAULTS, (App.state.p && App.state.p.parquet) || {}); if (P.doorMid === false) return out;
    for (const r of rooms) for (const o of r.openings || []) {
      if (!o.link || !(App.ops.DOORS.includes(o.type) || o.type === 'passage') || o.sill > 0) continue;
      const tw = App.ops.twin(r, o); if (!tw || String(o.oid) > String(tw.o.oid) || (r.parquet === false && tw.room.parquet === false)) continue;
      const g = App.ops.geo(r, o), tg = App.ops.geo(tw.room, tw.o); if (!g || !tg) continue; const depth = Math.abs(G.dot(G.sub(tg.p0, g.p0), g.nin)); if (depth < 5) continue;
      const dv = G.mul(g.nin, -depth); out.push({ q: [g.p0, g.p1, G.add(g.p1, dv), G.add(g.p0, dv)], rooms: [r, tw.room] });
    }
    return out;
  };
  const floorTexture = (fid, rooms, bb, cal) => {
    const W = bb.x1 - bb.x0, H = bb.y1 - bb.y0, k = Math.min(2048 / W, 2048 / H, 0.5); const cw = Math.max(16, Math.ceil(W * k)), ch = Math.max(16, Math.ceil(H * k));
    const c = document.createElement('canvas'); c.width = cw; c.height = ch; const x = c.getContext('2d');
    const tp = (p) => [(p.x - bb.x0) * k, (p.y - bb.y0) * k];
    const path = (pts) => { x.beginPath(); pts.forEach((p, i) => { const [a, b] = tp(p); i ? x.lineTo(a, b) : x.moveTo(a, b); }); x.closePath(); };
    x.fillStyle = '#dedede'; x.fillRect(0, 0, cw, ch);
    for (const r of rooms) {
      x.save(); path(r.pts); x.clip();
      x.fillStyle = r.parquet === false ? '#e2e2e2' : '#dbdbdb'; x.fillRect(0, 0, cw, ch);
      const polys = cal && cal.results[r.id] ? (cal.polys = cal.polys || {}, cal.polys[r.id] = cal.polys[r.id] || PL.layout.boardPolys(cal.results[r.id])) : null;
      x.strokeStyle = '#8c8c8c'; x.lineWidth = Math.max(1, 3 * k * 2);
      if (polys && polys.length) for (const b of polys) { path(b.poly); x.stroke(); }
      else if (r.parquet === false) { // carrelage 60 × 60 aligné sur la pièce
        const th = OR.angleOf(r.pts), fr = OR.frame(th), q = r.pts.map(fr.to); const X0 = Math.min(...q.map((p) => p.x)), X1 = Math.max(...q.map((p) => p.x)), Y0 = Math.min(...q.map((p) => p.y)), Y1 = Math.max(...q.map((p) => p.y));
        x.beginPath(); for (let u = X0; u <= X1; u += 600) { const [a, b] = tp(fr.from({ x: u, y: Y0 })), [c2, d2] = tp(fr.from({ x: u, y: Y1 })); x.moveTo(a, b); x.lineTo(c2, d2); } for (let v = Y0; v <= Y1; v += 600) { const [a, b] = tp(fr.from({ x: X0, y: v })), [c2, d2] = tp(fr.from({ x: X1, y: v })); x.moveTo(a, b); x.lineTo(c2, d2); } x.stroke();
      }
      // ombre portée douce au pied des murs et autour des meubles (occlusion)
      x.save(); x.shadowColor = 'rgba(0,0,0,0.42)'; x.shadowBlur = 260 * k; x.shadowOffsetX = 20000; x.lineWidth = 120 * k; x.translate(-20000, 0); path(r.pts); x.strokeStyle = '#000'; x.stroke(); x.restore();
      x.restore();
    }
    for (const em of embrasures(rooms)) { /* embrasures : lames des deux pièces jusqu'au joint */
      x.save(); path(em.q); x.clip(); x.fillStyle = '#dbdbdb'; x.fillRect(0, 0, cw, ch); x.strokeStyle = '#8c8c8c'; x.lineWidth = Math.max(1, 3 * k * 2);
      for (const rr of em.rooms) { const polys = cal && cal.results[rr.id] ? (cal.polys = cal.polys || {}, cal.polys[rr.id] = cal.polys[rr.id] || PL.layout.boardPolys(cal.results[rr.id])) : null; if (polys) for (const b of polys) { path(b.poly); x.stroke(); } }
      x.restore(); }
    x.save(); x.shadowColor = 'rgba(0,0,0,0.38)'; x.shadowBlur = 180 * k; x.shadowOffsetX = 20000; x.translate(-20000, 0); x.fillStyle = '#000';
    for (const s of App.shapesOn(fid)) if (['meuble', 'poteau', 'forme'].includes(s.kind) || (s.kind === 'exclusion' && s.lib !== 'tremie') || (s.kind === 'escalier' && !(s.stair && s.stair.dir === 'descend'))) { path(s.pts); x.fill(); }
    x.restore();
    const tex = new T.CanvasTexture(c); tex.flipY = false; tex.anisotropy = st.R.capabilities.getMaxAnisotropy ? st.R.capabilities.getMaxAnisotropy() : 1; tex.minFilter = T.LinearMipmapLinearFilter;
    return tex;
  };

  /* ---------- mode Rendu : couleurs (linéaires), peinture par pièce, parquet planche par planche ---------- */
  let PH = false, BM = null, GLS = null; // PH : scène construite en mode Rendu ; BM : verre des miroirs, à part ; GLS : vitrages de douche (transparents)
  const lin = (c) => (c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4));
  const hexLin = (h) => { const m = /^#?([0-9a-f]{6})$/i.exec(h || ''); if (!m) return [0.85, 0.85, 0.85]; const n = parseInt(m[1], 16); return [lin(((n >> 16) & 255) / 255), lin(((n >> 8) & 255) / 255), lin((n & 255) / 255)]; };
  const hexRgb = (h) => { const m = /^#?([0-9a-f]{6})$/i.exec(h || ''); const n = m ? parseInt(m[1], 16) : 0xb98b5a; return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
  V.PAINT0 = '#f1eee8';
  V.PAINTS = [['Blanc cassé', '#f1eee8'], ['Blanc pur', '#f7f7f4'], ['Lin', '#e7dece'], ['Grège', '#cdc2b2'], ['Gris perle', '#d5d5d0'], ['Gris galet', '#b4b0a7'], ['Vert sauge', '#b3bca5'], ['Vert de gris', '#8f9e92'], ['Bleu brume', '#b7c6cf'], ['Bleu pétrole', '#3e5d66'], ['Rose poudré', '#e2c3b9'], ['Terracotta', '#c27a5a'], ['Ocre', '#d2a35a'], ['Anthracite', '#4a4c4e']];
  V.WOODS = [['Chêne clair', '#cfae80'], ['Chêne naturel', '#b98b5a'], ['Chêne miel', '#a87442'], ['Chêne fumé', '#7d5a3e'], ['Noyer', '#5f4130'], ['Gris cendré', '#a39d93']];
  V.wood = () => (S.p.render && S.p.render.wood) || '#b98b5a';
  const nameOf = (list, hex) => { const f = list.find((x) => x[1].toLowerCase() === String(hex || '').toLowerCase()); return f ? f[0] : null; };
  const paintHex = (r) => (r && r.paint && r.paint.hex) || V.PAINT0;
  const wallHex = (r, i) => (r && r.wallPaint && r.wallPaint[i] && r.wallPaint[i].hex) || paintHex(r); // teinte propre à un mur (onglet Déco), sinon celle de la pièce
  const paintCol = (r) => hexLin(paintHex(r));
  const MATS = { noir: '#2a2a2c', acier: '#a4a6a9', blanc: '#f2f1ec', bois: '#c09a6e' }; // matières propres à une partie d'un meuble (pieds, tiroir…)
  const furnCol = (s) => {
    const id = s.lib || '', it = PL.lib.furniture.find((x) => x.id === id) || {};
    if (s.kind !== 'meuble') return hexLin('#e6e3dd');
    { const ik = PL.ikeaCol && PL.ikeaCol(it, s); if (ik) return hexLin(ik.body); } /* coloris IKEA choisi dans la fiche */
    if (id === 'persan') return hexLin('#7a2b23');
    if (it.m === 'pendel3') return hexLin('#b8734a');
    if (it.m === 'tv') return hexLin('#1c1d1f');
    if (id === 'harper') return hexLin('#cdbfa9'); // velours côtelé beige
    if (/^treveris/.test(id)) return hexLin('#c49a6c');
    if (it.m === 'kingston') return hexLin('#d0aa7a'); // chêne clair
    if (it.m === 'emma') return hexLin(PL.EMMA.col.find((x) => x[0] === PL.emmaCfg(s).col)[2]); /* tissu du lit Emma */
    if (it.m === 'walia') return hexLin('#c09062'); /* placage chêne */
    if (it.m === 'mazio') return hexLin(PL.MAZIO.find((x) => x[0] === PL.mazioCfg(s))[2]); /* revêtement de la chaise haute */
    if (it.m === 'bianca') return hexLin(PL.BIANCA.fab.find((x) => x[0] === PL.biancaCfg(s).fab)[2]); /* bouclé de la chaise */
    if (it.m === 'prima') return hexLin('#f0efeb'); /* blanc mat Primalight */
    if (it.m === 'riga') return hexLin(PL.RIGA.col.find((x) => x[0] === PL.rigaCfg(s).col)[2]); /* granit */
    if (it.m === 'lightess') return hexLin(PL.LIGHTESS.find((x) => x[0] === PL.lightessCfg(s))[2]); /* métal de l'applique */
    if (it.m === 'arezzo') return hexLin('#b98552'); // manguier massif naturel
    if (it.m === 'billy') { const c = PL.billyCfg(it, s, 0); return hexLin((PL.BILLY_COL.find((x) => x[0] === c.col) || PL.BILLY_COL[0])[2]); }
    if (it.m === 'vitre') return hexLin(it.vg ? PL.BRISTOL.fin.find((x) => x[0] === PL.bristolCfg(s).fin)[2] : '#b9bcbf'); /* profilés */
    if (it.m === 'neo') return hexLin('#f4f4f2'); /* acrylique blanc */
    if (it.m === 'washer' || it.m === 'dryer') return hexLin('#f5f5f3'); /* tôle laquée blanche */
    if (it.m === 'haier') return hexLin('#f4f4f2');
    if (it.m === 'valberg') return hexLin('#f5f5f3');
    if (it.m === 'romo' || it.m === 'romobot') return hexLin('#3a3d41');
    if (it.m === 'retract') return hexLin('#f3f3f1');
    if (it.m === 'panierl') return hexLin('#eeebe3');
    if (it.m === 'dz30') return hexLin('#33353a');
    if (it.m === 'v15') return hexLin(PL.V15.find((x) => x[0] === PL.v15Cfg(s).col)[3]);
    if (it.m === 'vseau') return hexLin('#232427');
    if (it.m === 'vbalai') return hexLin('#c8102e');
    if (it.m === 'trep') return hexLin(PL.TREP.find((x) => x[0] === PL.trepCfg(s).col)[2]);
    if (it.m === 'pana') return hexLin(PL.PANA.find((x) => x[0] === PL.panaCfg(s).col)[2]);
    if (it.m === 'etendoir') return hexLin(PL.etdCfg(s).col === 'noir' ? '#27282b' : '#f2f2f0');
    if (it.m === 'mirled') return hexLin('#f4f4f2');
    if (it.m === 'musik') return hexLin('#aeb3b9');
    if (it.m === 'lastare') return hexLin(PL.LAST.col.find((x) => x[0] === PL.lastCfg(s, it).col)[2]);
    if (it.m === 'lastbanc' || it.m === 'lasttable' || it.m === 'lastcombo') return hexLin('#f3f2ee');
    if (it.m === 'pax150b') return hexLin(PL.PAX.col.find((x) => x[0] === PL.pax150bCfg(s).col)[2]);
    if (it.m === 'pax150') return hexLin(PL.PAX.col.find((x) => x[0] === PL.pax150Cfg(s).col)[2]);
    if (it.m === 'paxk') return hexLin(PL.PAX.col.find((x) => x[0] === PL.paxCfg(s, it).col)[2]);
    if (it.m === 'etag5') return hexLin(PL.etagCfg(s).col === 'noir' ? '#28292c' : '#f3f3f1');
    if (/^(please|pied|jaspers)$/.test(id) || it.m === 'gear' || /^knarrevik/.test(id)) return hexLin('#2d2d30');
    if (/hemnes|noah|olderdalen|idanas|basseverre|piano|banquette/.test(id)) return hexLin('#c09a6e');
    if (/^lit|canape|lindakra|fauteuil|angle/.test(id)) return hexLin('#d8d2c8');
    return hexLin('#ecebe7');
  };
  const renderPalette = () => ({ frame: hexLin('#f0f0ee'), wall: hexLin(V.PAINT0), ceil: hexLin('#f5f4f1'), fp: hexLin('#f2f1ee'), well: hexLin('#b9b5ad'), furn: hexLin('#ecebe7'), stair: hexLin(V.wood()), sill: hexLin('#dcd7cf'), floor: hexLin('#d8d4cc'), ground: hexLin('#7b8a5f'), acc: hexLin('#f1efea') });
  const rnd = (k) => { const x = Math.sin(k * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
  /* sol du mode Rendu : lames du calepinage teintées une à une (veinage, joints), carrelage 60 × 60, ombres de contact au pied des murs et des meubles */
  const floorTextureRender = (fid, rooms, bb, cal) => {
    const MAX = Math.min(matchMedia('(pointer:coarse)').matches ? 2048 : 4096, st.R.capabilities.maxTextureSize || 2048);
    const W = bb.x1 - bb.x0, H = bb.y1 - bb.y0, k = Math.min(MAX / W, MAX / H, 0.5); const cw = Math.max(16, Math.ceil(W * k)), ch = Math.max(16, Math.ceil(H * k));
    const c = document.createElement('canvas'); c.width = cw; c.height = ch; const x = c.getContext('2d');
    const tp = (p) => [(p.x - bb.x0) * k, (p.y - bb.y0) * k];
    const path = (pts) => { x.beginPath(); pts.forEach((p, i) => { const [a, b] = tp(p); i ? x.lineTo(a, b) : x.moveTo(a, b); }); x.closePath(); };
    const wood = hexRgb(V.wood()), tone = (rgb, f, dr) => `rgb(${Math.round(Math.max(0, Math.min(255, rgb[0] * f + dr)))},${Math.round(Math.max(0, Math.min(255, rgb[1] * f)))},${Math.round(Math.max(0, Math.min(255, rgb[2] * f - dr * 0.6)))})`;
    const plank = (poly, i) => {
      x.fillStyle = tone(wood, 0.9 + rnd(i) * 0.17, (rnd(i + 7.3) - 0.5) * 12); path(poly); x.fill();
      let a = poly[0], b = poly[1], L = 0; for (let j = 0; j < poly.length; j++) { const p = poly[j], q = poly[(j + 1) % poly.length], l = G.dist(p, q); if (l > L) { L = l; a = p; b = q; } }
      const d = G.norm(G.sub(b, a)), nr = { x: -d.y, y: d.x }, ws = poly.map((p) => G.dot(G.sub(p, a), nr)), w0 = Math.min(...ws), w1 = Math.max(...ws);
      x.save(); path(poly); x.clip(); x.lineWidth = Math.max(0.7, 2.2 * k);
      for (let g = 0; g < 6; g++) { const o = G.add(a, G.mul(nr, w0 + (w1 - w0) * rnd(i * 13.7 + g))), e = G.add(G.add(o, G.mul(d, L)), G.mul(nr, (rnd(i * 5.1 + g) - 0.5) * 8)); x.strokeStyle = rnd(i * 3.3 + g) > 0.5 ? 'rgba(255,238,215,0.10)' : 'rgba(55,32,14,0.11)'; x.beginPath(); x.moveTo(...tp(o)); x.lineTo(...tp(e)); x.stroke(); }
      x.restore(); x.strokeStyle = 'rgba(48,30,16,0.45)'; x.lineWidth = Math.max(0.7, 1.2 * k); path(poly); x.stroke();
    };
    x.fillStyle = '#cfcac2'; x.fillRect(0, 0, cw, ch);
    let n = 0;
    for (const r of rooms) {
      x.save(); path(r.pts); x.clip();
      const th = OR.angleOf(r.pts), fr = OR.frame(th), q = r.pts.map(fr.to), X0 = Math.min(...q.map((p) => p.x)), X1 = Math.max(...q.map((p) => p.x)), Y0 = Math.min(...q.map((p) => p.y)), Y1 = Math.max(...q.map((p) => p.y));
      if (r.parquet === false) { // carrelage 60 × 60 : carreaux à peine nuancés, joints gris
        for (let u = X0; u < X1; u += 600) for (let v = Y0; v < Y1; v += 600) { const f = 0.97 + rnd(u * 0.013 + v * 0.007) * 0.06; x.fillStyle = tone([222, 218, 211], f, 0); path([fr.from({ x: u, y: v }), fr.from({ x: u + 600, y: v }), fr.from({ x: u + 600, y: v + 600 }), fr.from({ x: u, y: v + 600 })]); x.fill(); }
        x.strokeStyle = '#bdb6ab'; x.lineWidth = Math.max(1, 3 * k); x.beginPath();
        for (let u = X0; u <= X1; u += 600) { x.moveTo(...tp(fr.from({ x: u, y: Y0 }))); x.lineTo(...tp(fr.from({ x: u, y: Y1 }))); }
        for (let v = Y0; v <= Y1; v += 600) { x.moveTo(...tp(fr.from({ x: X0, y: v }))); x.lineTo(...tp(fr.from({ x: X1, y: v }))); } x.stroke();
      } else {
        const polys = cal && cal.results[r.id] ? (cal.polys = cal.polys || {}, cal.polys[r.id] = cal.polys[r.id] || PL.layout.boardPolys(cal.results[r.id])) : null;
        if (polys && polys.length) for (const b of polys) plank(b.poly, n++);
        else for (let v = Y0; v < Y1; v += 190) { let u = X0 - rnd(v * 0.01) * 1400; while (u < X1) { const l = 900 + rnd(n * 3.1) * 900; plank([fr.from({ x: u, y: v }), fr.from({ x: u + l, y: v }), fr.from({ x: u + l, y: v + 190 }), fr.from({ x: u, y: v + 190 })], n++); u += l; } } // pas encore de calepinage : lames de 19 cm à coupes perdues
      }
      x.save(); x.shadowColor = 'rgba(0,0,0,0.30)'; x.shadowBlur = 220 * k; x.shadowOffsetX = 20000; x.lineWidth = 110 * k; x.translate(-20000, 0); path(r.pts); x.strokeStyle = '#000'; x.stroke(); x.restore();
      x.restore();
    }
    for (const em of embrasures(rooms)) { /* embrasures : lames des deux pièces jusqu'au joint, fond bois sous le joint */
      x.save(); path(em.q); x.clip(); x.fillStyle = tone(wood, 0.86, 0); x.fillRect(0, 0, cw, ch);
      for (const rr of em.rooms) { if (rr.parquet === false) continue; const polys = cal && cal.results[rr.id] ? (cal.polys = cal.polys || {}, cal.polys[rr.id] = cal.polys[rr.id] || PL.layout.boardPolys(cal.results[rr.id])) : null; if (polys) for (const b of polys) plank(b.poly, n++); }
      x.restore(); }
    x.save(); x.shadowColor = 'rgba(0,0,0,0.30)'; x.shadowBlur = 150 * k; x.shadowOffsetX = 20000; x.translate(-20000, 0); x.fillStyle = '#000';
    for (const s of App.shapesOn(fid)) if (!(App.stack && App.stack.ceil(s)) && (['meuble', 'poteau', 'forme'].includes(s.kind) || (s.kind === 'exclusion' && s.lib !== 'tremie') || (s.kind === 'escalier' && !(s.stair && s.stair.dir === 'descend')))) { path(s.pts); x.fill(); }
    x.restore();
    const tex = new T.CanvasTexture(c); tex.flipY = false; tex.encoding = T.sRGBEncoding; tex.anisotropy = st.R.capabilities.getMaxAnisotropy ? st.R.capabilities.getMaxAnisotropy() : 1; tex.minFilter = T.LinearMipmapLinearFilter;
    return tex;
  };
  /* ciel du mode Rendu (fond) et environnement lumineux (ciel bleu, horizon clair, sol chaud) pour l'éclairage d'ambiance et les reflets */
  const skyTex = () => {
    if (st.sky) return st.sky; const c = document.createElement('canvas'); c.width = 4; c.height = 256; st.skyC = c; st.skyD = null; drawSky(st.day);
    st.sky = new T.CanvasTexture(c); st.sky.encoding = T.sRGBEncoding; return st.sky;
  };
  const envMap = () => {
    if (st.env) return st.env;
    const sc = new T.Scene(), g = new T.SphereGeometry(40, 48, 24), pos = g.attributes.position, cols = [], sky = [0.5, 0.64, 0.86], hor = [1.0, 0.98, 0.95], gnd = [0.66, 0.61, 0.55]; // sol clair et chaud : la lumière renvoyée par le sol éclaire les plafonds
    const mix = (a, b, t) => a.map((v, j) => v + (b[j] - v) * t);
    for (let i = 0; i < pos.count; i++) { const y = pos.getY(i) / 40; cols.push(...(y >= 0 ? mix(hor, sky, Math.pow(y, 0.55)) : mix(hor, gnd, Math.min(1, -y * 4)))); }
    g.setAttribute('color', new T.Float32BufferAttribute(cols, 3)); sc.add(new T.Mesh(g, new T.MeshBasicMaterial({ vertexColors: true, side: T.BackSide })));
    const pm = new T.PMREMGenerator(st.R); st.envRT = pm.fromScene(sc, 0.03); st.env = st.envRT.texture; pm.dispose(); g.dispose();
    return st.env;
  };

  /* ---------- dehors (App.ext) : façades de tous les étages, toiture, terrain, perrons ; vitrages des autres étages dans BG ---------- */
  const EXTC = { crepi: '#e9e6df', socle: '#8e8c87', tuile: '#5a2219', rive: '#5f5a55', sous: '#efede8', terr: '#cdc9c1', glass: '#3a4954', door: '#3e4145', frame: '#45484c', marche: '#bdb8af', lin: '#f2f1ec', sol: '#6d7a58' };
  /* face verticale : polygone (u, z) posé le long de A + d·u, tourné vers n */
  const vface = (B, A, d, n, contour, holes, col) => {
    const V2 = (q) => new T.Vector2(q[0], q[1]); const all = contour.concat(...holes); let f;
    try { f = T.ShapeUtils.triangulateShape(contour.map(V2), holes.map((h) => h.map(V2))); } catch (e) { return; }
    const P = (q) => P3(G.add(A, G.mul(d, q[0])), q[1]), hint = H3(n);
    for (const [i, j, k] of f) { const q = [all[i], all[j], all[k]]; if (q.some((x) => !x)) continue; tri(B, P(q[0]), P(q[1]), P(q[2]), hint, col); }
  };
  const thick = (P) => { let per = 0; for (let i = 0; i < P.length; i++) per += G.dist(P[i], P[(i + 1) % P.length]); return per ? (2 * Math.abs(G.area(P))) / per : 0; };
  /* A moins C, cases d'équerre (vide si C couvre tout A) */
  const diff = (A, C) => {
    const fr = OR.frame(OR.angleOf(A)), a = OR.square(A.map(fr.to)), c = OR.square(C.map(fr.to)); if (!a || !c) return [];
    const xs = OR.coords(a.concat(c).map((p) => p.x)), ys = OR.coords(a.concat(c).map((p) => p.y));
    const loops = OR.trace(xs, ys, (x, y) => G.pointInPoly({ x, y }, a) && !G.pointInPoly({ x, y }, c));
    return loops.filter((l) => G.area(l) > 0).map((o) => ({ outer: o.map(fr.from), holes: loops.filter((h) => G.area(h) < 0 && G.pointInPoly(G.centroid(h), o)).map((h) => h.map(fr.from)) }));
  };
  const buildExterior = (B, BG, OC, VX) => {
    const X = App.ext; if (!X || !X.cfg().on) return false; const cfg = X.cfg(), cur = st.fid, L = X.floors();
    const C = (h, plain) => (PH ? hexLin(h) : plain || st.C.wall), GL = PH ? hexLin(EXTC.glass) : [0.62, 0.66, 0.7];
    const info = L.map((f) => { const O = X.outer(f.id); if (!O) return null; const sh = X.shift(f.id, cur); return { f, O: O.map((p) => G.add(p, sh)), sh, z: X.zOf(f.id, cur), Hc: (f.ceiling || 250) * 10, T: X.T(f.id) }; }).filter(Boolean);
    const me = info.find((F) => F.f.id === cur); if (!me) return false;
    const TR = X.terrain(cur), tz = TR ? TR.f : () => -500, zG = TR ? TR.mid : -500, R = X.roof(cur), topId = L[L.length - 1].id, surf = [], gaps = [], ramps = [], trench = [];
    const vel = R ? (VX.length ? VX : X.veluxes(cur)) : [];
    info.forEach((F, idx) => {
      const mine = F.f.id === cur, isTop = F.f.id === topId && !!R, zb = idx === 0 ? Math.min((TR ? TR.min : zG) - 600, F.z - SLAB) : F.z - SLAB, zt = F.z + F.Hc;
      const wc = C((F.f.level ?? 0) < 0 ? EXTC.socle : EXTC.crepi), ops = X.openings(F.f.id), n = F.O.length;
      for (let k = 0; k < n; k++) {
        const A = F.O[k], Bp = F.O[(k + 1) % n], Lk = G.dist(A, Bp); if (Lk < 5) continue; const d = G.mul(G.sub(Bp, A), 1 / Lk), nout = outward(F.O, A, Bp);
        let top = [[0, zt], [Lk, zt]];
        if (isTop) {
          const N = Math.max(2, Math.ceil(Lk / 40)), smp = []; for (let i = 0; i <= N; i++) { const u = (Lk * i) / N, z = X.wallTop(R, G.add(A, G.mul(d, u))); smp.push([u, Math.max(F.z + 150, z == null ? zt : z)]); }
          top = smp.filter((q, i) => i === 0 || i === smp.length - 1 || Math.abs((q[1] - smp[i - 1][1]) / (q[0] - smp[i - 1][0]) - (smp[i + 1][1] - q[1]) / (smp[i + 1][0] - q[0])) > 1e-4);
        }
        const topAt = (u) => { for (let i = 0; i < top.length - 1; i++) if (u <= top[i + 1][0] + 1e-6) return top[i][1] + ((top[i + 1][1] - top[i][1]) * (u - top[i][0])) / Math.max(1e-6, top[i + 1][0] - top[i][0]); return top[top.length - 1][1]; };
        const hs = [];
        for (const op of ops.filter((x) => x.k === k)) { const lim = Math.min(topAt(op.u0), topAt(op.u1), ...top.filter((q) => q[0] > op.u0 && q[0] < op.u1).map((q) => q[1])) - 30; const zs = F.z + op.sill, ze = Math.min(F.z + op.top, lim); if (ze - zs < 60 || op.u1 - op.u0 < 60) continue; hs.push({ op, u0: Math.max(1, op.u0), u1: Math.min(Lk - 1, op.u1), zs: Math.max(zb + 1, zs), ze }); }
        vface(B, A, d, nout, [[0, zb], [Lk, zb], ...top.slice().reverse()], hs.map((h) => [[h.u0, h.zs], [h.u1, h.zs], [h.u1, h.ze], [h.u0, h.ze]]), wc);
        for (const h of hs) if (h.op.garage) ramps.push({ A, d, nout, u0: h.u0, u1: h.u1, z: F.z + h.op.sill, mine });
        const At = (u, z) => P3(G.add(A, G.mul(d, u)), z);
        ln(At(0, Math.max(zb, tz(A))), At(0, top[0][1])); for (let i = 0; i < top.length - 1; i++) ln(At(top[i][0], top[i][1]), At(top[i + 1][0], top[i + 1][1]));
        for (const h of hs) {
          const p0 = G.add(A, G.mul(d, h.u0)), p1 = G.add(A, G.mul(d, h.u1)); ln(P3(p0, h.zs), P3(p1, h.zs)); ln(P3(p0, h.ze), P3(p1, h.ze)); ln(P3(p0, h.zs), P3(p0, h.ze)); ln(P3(p1, h.zs), P3(p1, h.ze));
          if (mine) { if (h.op.door) gaps.push({ k, u0: h.u0, u1: h.u1, op: h.op }); const zg0 = tz(p0), zg1 = tz(p1); if (!h.op.door && h.op.o.type !== 'sautdeloup' && Math.max(zg0, zg1) > h.zs + 20) { const e0 = G.add(p0, G.mul(nout, 60)), e1 = G.add(p1, G.mul(nout, 60)); quad(B, P3(e0, h.zs - 50), P3(e1, h.zs - 50), P3(e1, Math.min(zg1, h.ze + 400)), P3(e0, Math.min(zg0, h.ze + 400)), H3(nout, -1), C('#5d4b3b', [0.45, 0.45, 0.45])); } continue; } // l'étage visité a ses propres embrasures ; une fenêtre enterrée donne sur la terre
          const e = 130, inn = G.mul(nout, -e), q0 = G.add(p0, inn), q1 = G.add(p1, inn), FR = C(EXTC.frame, [0.5, 0.5, 0.5]);
          quad(B, P3(p0, h.zs), P3(q0, h.zs), P3(q0, h.ze), P3(p0, h.ze), H3(d), wc); quad(B, P3(p1, h.zs), P3(q1, h.zs), P3(q1, h.ze), P3(p1, h.ze), H3(d, -1), wc);
          quad(B, P3(p0, h.ze), P3(p1, h.ze), P3(q1, h.ze), P3(q0, h.ze), [0, -1, 0], wc); quad(B, P3(p0, h.zs), P3(p1, h.zs), P3(q1, h.zs), P3(q0, h.zs), [0, 1, 0], C(EXTC.terr));
          quad(h.op.glass ? BG : B, P3(q0, h.zs), P3(q1, h.zs), P3(q1, h.ze), P3(q0, h.ze), H3(nout), h.op.glass ? GL : C(h.op.garage ? '#6c6f73' : EXTC.door, [0.55, 0.55, 0.55])); if (h.op.garage) for (let z = h.zs + 500; z < h.ze - 100; z += 500) ln(P3(G.add(q0, G.mul(nout, 2)), z), P3(G.add(q1, G.mul(nout, 2)), z));
          if (h.op.glass) { /* dormant et montants, anthracite côté rue */
            const b = 55, f0 = G.add(q0, G.mul(nout, 2)), f1 = G.add(q1, G.mul(nout, 2)), th = G.mul(nout, 50), box = (a, c, z0, z1) => prism(B, [a, c, G.add(c, th), G.add(a, th)], z0, z1, FR, false, null, true);
            box(f0, G.add(f0, G.mul(d, b)), h.zs, h.ze); box(G.add(f1, G.mul(d, -b)), f1, h.zs, h.ze); box(f0, f1, h.ze - b, h.ze); box(f0, f1, h.zs, h.zs + b);
            const lv = h.op.o.type === 'fixe' ? 1 : App.ops.leaves(h.op.o); for (let j = 1; j < lv; j++) { const m = G.lerp(f0, f1, j / lv); box(G.add(m, G.mul(d, -b * 0.6)), G.add(m, G.mul(d, b * 0.6)), h.zs, h.ze); }
          }
        }
      }
      // planchers vus de dehors : terrasse sur l'étage du dessous, sous-face d'un étage en débord
      if (idx > 0) { const Lo = info[idx - 1];
        for (const part of diff(Lo.O, F.O)) if (thick(part.outer) > 80) { const z = Lo.z + Lo.Hc; fill(B, part.outer, part.holes, () => z, [0, 1, 0], C(EXTC.terr)); if (z <= 1 && z > -1500) surf.push({ poly: part.outer, z }); }
        for (const part of diff(F.O, Lo.O)) if (thick(part.outer) > 80) fill(B, part.outer, part.holes, () => F.z - SLAB, [0, -1, 0], C(EXTC.sous));
      }
    });
    // toiture : pans (faîtage, croupes), rives et égouts, sous-faces des débords, pignon du volume haut au-dessus du bas
    if (R) {
      const fr = R.fr, LP = (q) => fr.from(q), mineTop = topId === cur, TU = C(EXTC.tuile, [0.8, 0.8, 0.8]), RV = C(EXTC.rive, [0.7, 0.7, 0.7]), SO = C(EXTC.sous);
      const nrm = (q) => { const v = G.sub(LP({ x: -q.a, y: -q.b }), LP({ x: 0, y: 0 })); return [v.x, 1, -v.y]; };
      for (const v of R.vols) {
        for (const fc of X.facets(v)) {
          const poly = fc.poly.map(LP), hz = (p) => { const q = fr.to(p); return X.zPlane(fc.q, q.x, q.y); };
          fill(B, poly, mineTop ? vel.filter((w) => w.qo.every((p) => G.pointInPoly(p, poly))).map((w) => w.qo) : [], hz, nrm(fc.q), TU);
          for (let i = 0; i < poly.length; i++) { const a = poly[i], b = poly[(i + 1) % poly.length], m = fr.to(G.lerp(a, b, 0.5)); ln(P3(a, hz(a)), P3(b, hz(b)));
            const sd = Math.abs(m.y - v.oy0) < 1 ? { x: 0, y: -1 } : Math.abs(m.y - v.oy1) < 1 ? { x: 0, y: 1 } : Math.abs(m.x - v.ox0) < 1 ? { x: -1, y: 0 } : Math.abs(m.x - v.ox1) < 1 ? { x: 1, y: 0 } : null;
            if (sd) quad(B, P3(a, hz(a) - fc.q.t), P3(b, hz(b) - fc.q.t), P3(b, hz(b)), P3(a, hz(a)), H3(G.sub(LP(sd), LP({ x: 0, y: 0 }))), RV); }
        }
        for (const oh of X.overhangs(v)) for (const fc of X.facets(v, oh)) { const hz = (p) => { const q = fr.to(p); return X.zPlane(fc.q, q.x, q.y) - fc.q.t; }; fill(B, fc.poly.map(LP), [], hz, [0, -1, 0], SO); }
      }
      for (const j of X.junctions(R)) {
        const A = LP({ x: j.x, y: 0 }), d = G.sub(LP({ x: j.x, y: 1 }), A), n = G.mul(G.sub(LP({ x: 1, y: 0 }), LP({ x: 0, y: 0 })), j.dir);
        const pts = j.up.map((q) => [q.y, q.z]).concat(j.dn.slice().reverse().map((q) => [q.y, q.z])).filter((q, i, a) => i === 0 || Math.hypot(q[0] - a[i - 1][0], q[1] - a[i - 1][1]) > 1);
        if (pts.length >= 3) vface(B, A, d, n, pts, [], C(EXTC.crepi));
      }
      // fenêtres de toit : trémie habillée (étage visité) ou vitrage posé sur la couverture
      for (const w of vel) {
        const zo = (p) => X.roofAt(R, p), FR = C(EXTC.frame, [0.5, 0.5, 0.5]), r1 = G.offset(w.qo, 70), r2 = G.offset(w.qo, -70), ring = Math.abs(G.area(r1)) > Math.abs(G.area(r2)) ? r1 : r2, oz = w.qo.map(zo); if (oz.some((z) => z == null)) continue;
        const raised = (p) => zo(p) + 60;
        if (ring && ring.length === 4 && Math.abs(G.area(ring)) > Math.abs(G.area(w.qo))) { fill(B, ring, [w.qo], raised, [0, 1, 0], FR); for (const R2 of [ring, w.qo]) for (let i = 0; i < 4; i++) { const a = R2[i], b = R2[(i + 1) % 4], c = G.centroid(w.qo), m = G.lerp(a, b, 0.5); quad(B, P3(a, zo(a)), P3(b, zo(b)), P3(b, raised(b)), P3(a, raised(a)), H3(G.norm(R2 === ring ? G.sub(m, c) : G.sub(c, m))), FR); } }
        if (mineTop && VX.includes(w)) {
          const sl = st.slopes[w.r.id] || [], Hc = App.feat.ceiling(w.r) * 10, zi = (p) => Math.min(Hc, ...sl.filter((z) => z.inside(p)).map((z) => z.hAt(p))) - 6, c = G.centroid(w.q.concat(w.qo));
          for (let i = 0; i < 4; i++) { const a = w.q[i], b = w.q[(i + 1) % 4], a2 = w.qo[i], b2 = w.qo[(i + 1) % 4]; quad(B, P3(a, zi(a)), P3(b, zi(b)), P3(b2, zo(b2)), P3(a2, zo(a2)), H3(G.norm(G.sub(c, G.lerp(a, b, 0.5)))), C(EXTC.lin)); ln(P3(a, zi(a)), P3(b, zi(b))); }
        } else fill(BG, w.qo, [], (p) => zo(p) + 45, [0, 1, 0], GL);
      }
    }
    // gouttières et descentes (zinc) le long des égouts
    if (R) { const fr = R.fr, LP = (q) => fr.from(q), ZN = C('#9b9da0', [0.75, 0.75, 0.75]);
      for (const v of R.vols) for (const sd of [-1, 1]) {
        const y = sd < 0 ? v.oy0 : v.oy1, ze = Math.min(...v.planes.filter((q) => q.side === (sd < 0 ? 'S' : 'N')).map((q) => X.zPlane(q, (v.x0 + v.x1) / 2, y))), yo = y + sd * 110;
        prism(B, [LP({ x: v.ox0, y }), LP({ x: v.ox1, y }), LP({ x: v.ox1, y: yo }), LP({ x: v.ox0, y: yo })], ze - 260, ze - 150, ZN, false, null, true);
        for (const xx of [v.x0 + 160, v.x1 - 160]) { const c0 = LP({ x: xx, y: (sd < 0 ? v.y0 : v.y1) + sd * 70 }), ring = []; for (let k = 0; k < 10; k++) ring.push({ x: c0.x + 45 * Math.cos((k * Math.PI) / 5), y: c0.y + 45 * Math.sin((k * Math.PI) / 5) }); prism(B, ring, tz(c0) - 50, ze - 200, ZN, true, null, true); }
      } }
    // abords d'après le plan de masse : rampe de garage jusqu'à la rue (6,96 m, de la rue à 0,00 au sous-sol à −1,47, soit 11,91°), murs en L
    // de chaque côté en gradins, allée de l'entrée (1,20 m) bordée par le mur du jardin, bande plantée, mur du jardin le long de la rue, la rue
    const site = cfg.site !== false, g0f = info.find((F) => F.f.id === X.ground().id), zR0 = g0f ? g0f.z : 0, CO = C('#bdbbb6', [0.85, 0.85, 0.85]), W2 = 200;
    const wall = (P, u1, u2, s1, s2, z0, z1) => { if (z1 - z0 > 20) prism(B, [P(u1, s1), P(u2, s1), P(u2, s2), P(u1, s2)], z0, z1, CO); };
    for (const rp of ramps) {
      const P = (u, s2) => G.add(G.add(rp.A, G.mul(rp.d, u)), G.mul(rp.nout, s2)), um = (rp.u0 + rp.u1) / 2, drop = tz(P(um, 0)) - rp.z; if (drop < 300) continue;
      const Lr = site ? Math.max(2000, (cfg.rampL || 696) * 10) : Math.min(15000, Math.max(3000, drop / 0.12)), hw = site ? Math.max(rp.u1 - rp.u0 + 200, (cfg.rampW || 482) * 10) / 2 : (rp.u1 - rp.u0) / 2 + 300, a = um - hw, b = um + hw, zEnd = tz(P(um, Lr));
      const zR = (q) => { const s2 = Math.max(0, Math.min(Lr, G.dot(G.sub(q, rp.A), rp.nout))); return rp.z + ((zEnd - rp.z) * s2) / Lr; };
      const poly = [P(a, 0), P(b, 0), P(b, Lr), P(a, Lr)]; fill(B, poly, [], zR, [0, 1, 0], C('#7f7d79', [0.8, 0.8, 0.8])); surf.push({ poly, zf: zR });
      // murs en L en gradins : hauts contre la maison (au niveau du rez), 52 cm au-dessus de la rue au bout (façade est)
      const nE = Math.max(1, Math.round(Lr / 1160));
      for (const [u1, u2] of [[a - W2, a], [b, b + W2]]) { for (let i = 0; i < nE; i++) { const s1 = (Lr * i) / nE, s2 = (Lr * (i + 1)) / nE, t = i / Math.max(1, nE - 1), hi = zR0 - 100, lo = tz(P(u1, Lr)) + 520; wall(P, u1, u2, s1, s2, rp.z - 300, Math.max(lo, hi + (lo - hi) * t)); } st.segs.push([P(u1 === a - W2 ? a : b, 0), P(u1 === a - W2 ? a : b, Lr)]); }
      trench.push([P(a - W2, 0), P(b + W2, 0), P(b + W2, Lr), P(a - W2, Lr)]);
      if (!site || !g0f) continue;
      // allée, bande plantée et mur du jardin, côté de l'entrée (angle de la maison le plus proche de la rampe)
      const uv = (q) => ({ u: G.dot(G.sub(q, rp.A), rp.d), s: G.dot(G.sub(q, rp.A), rp.nout) }); let cn = null;
      for (const q of g0f.O.map(uv)) if (q.s > 200 && q.s < Lr - 500) { const side = q.u < a ? -1 : q.u > b ? 1 : 0; if (side && (!cn || Math.abs(q.u - um) < Math.abs(cn.u - um))) cn = Object.assign({ side }, q); }
      if (!cn) continue;
      const sg = cn.side, pw = (cfg.pathW || 120) * 10, gw = (cfg.gardenW || 701) * 10, u0 = cn.u, u1 = cn.u - sg * pw, rampEdge = sg < 0 ? a - W2 : b + W2, zt = (u, s2) => tz(P(u, s2));
      const flat = (uA, uB, s1, s2, col, dz) => { const q = [P(Math.min(uA, uB), s1), P(Math.max(uA, uB), s1), P(Math.max(uA, uB), s2), P(Math.min(uA, uB), s2)]; fill(B, q, [], (x) => tz(x) + dz, [0, 1, 0], col); };
      flat(u0, u1, cn.s - 2600, Lr, C('#cfcac0', [0.9, 0.9, 0.9]), 14); // allée en pavés clairs jusqu'au perron
      if (Math.abs(rampEdge - u1) > 100) flat(u1, rampEdge, cn.s, Lr, C('#6b5442', [0.7, 0.7, 0.7]), 10); // bande plantée entre l'allée et la rampe
      const uw = u0 + sg * W2, ztop = (s2) => zt(u0, s2) + 400; // mur du jardin : le long de l'allée puis de la rue
      wall(P, Math.min(u0, uw), Math.max(u0, uw), cn.s, Lr, zt(u0, Lr) - 300, ztop(cn.s)); st.segs.push([P(u0, cn.s), P(u0, Lr)]);
      wall(P, Math.min(uw, uw + sg * gw), Math.max(uw, uw + sg * gw), Lr - W2, Lr, zt(uw, Lr) - 300, Math.max(ztop(Lr), zt(uw + sg * gw, Lr) + 400)); st.segs.push([P(uw, Lr - W2), P(uw + sg * gw, Lr - W2)]);
      // la rue : chaussée et bordure, au niveau du terrain devant la rampe
      const RU = 30000, sA = Lr, sB = Lr + 5500; fill(B, [P(um - RU, sA), P(um + RU, sA), P(um + RU, sB), P(um - RU, sB)], [], (x) => tz(x) + 8, [0, 1, 0], C('#4f5052', [0.6, 0.6, 0.6]));
      for (const [uA, uB] of [[um - RU, a - W2 - 1], [b + W2 + 1, um + RU]]) for (let x = uA; x < uB - 1; x += 2000) { const x2 = Math.min(uB, x + 2000), zc = tz(P((x + x2) / 2, sA)); prism(B, [P(x, sA), P(x2, sA), P(x2, sA + 160), P(x, sA + 160)], zc - 100, zc + 110, CO, false, null, true); } /* bordure qui suit la pente de la rue */
    }
    // perrons devant les portes de l'étage visité qui donnent sur un sol plus bas
    const outZ0 = (p) => { let z = tz(p); for (const s2 of surf) if (!s2.zf && G.pointInPoly(p, s2.poly)) z = Math.max(z, s2.z); return z; };
    for (const gp of gaps) {
      const A = me.O[gp.k], Bp = me.O[(gp.k + 1) % me.O.length], d = G.norm(G.sub(Bp, A)), nout = outward(me.O, A, Bp), mid = G.add(A, G.mul(d, (gp.u0 + gp.u1) / 2)), zo = outZ0(G.add(mid, G.mul(nout, 900)));
      const D = -zo; if (D < 70) continue; const nst = Math.max(1, Math.round((D - 20) / 170)), rise = (D - 20) / nst, w0 = gp.u0 - 150, w1 = gp.u1 + 150, ST = C(EXTC.marche, [0.85, 0.85, 0.85]);
      for (let i = 0; i < nst; i++) {
        const s0 = i === 0 ? 0 : 700 + (i - 1) * 300, s1 = i === 0 ? 700 : s0 + 300, ztp = -20 - i * rise, P = (u, s) => G.add(G.add(A, G.mul(d, u)), G.mul(nout, s)), poly = [P(w0, s0), P(w1, s0), P(w1, s1), P(w0, s1)];
        prism(B, poly, zo - 40, ztp, ST); surf.push({ poly, z: ztp });
      }
    }
    // terrain : la maison y est découpée à la hauteur où il la coupe
    const gf = info.find((F) => zG >= F.z - SLAB - 1 && zG <= F.z + F.Hc) || info[0], c0 = G.centroid(me.O), E = 60000;
    let hole = [gf.O]; if (trench.length) { const fr = OR.frame(OR.angleOf(gf.O)), A2 = OR.square(gf.O.map(fr.to)), Ts = trench.map((t) => OR.square(t.map(fr.to))); if (A2 && Ts.every(Boolean)) { const all = A2.concat(...Ts), xs = OR.coords(all.map((p) => p.x)), ys = OR.coords(all.map((p) => p.y)), lp = OR.trace(xs, ys, (x, y) => G.pointInPoly({ x, y }, A2) || Ts.some((t) => G.pointInPoly({ x, y }, t))).filter((l) => G.area(l) > 0).map((l) => l.map(fr.from)); if (lp.length) hole = lp; } } /* la tranchée de la rampe est creusée dans le terrain */
    fill(B, [{ x: c0.x - E, y: c0.y - E }, { x: c0.x + E, y: c0.y - E }, { x: c0.x + E, y: c0.y + E }, { x: c0.x - E, y: c0.y + E }], hole, tz, [0, 1, 0], PH ? hexLin(EXTC.sol) : st.C.ground);
    // dehors praticable : murs de façade (sauf les portes), sol et perrons
    const n = me.O.length;
    for (let k = 0; k < n; k++) { const A = me.O[k], Bp = me.O[(k + 1) % n], Lk = G.dist(A, Bp), d = G.mul(G.sub(Bp, A), 1 / Math.max(1e-6, Lk)); let cu = 0; for (const gp of gaps.filter((x) => x.k === k).sort((a, b) => a.u0 - b.u0)) { if (gp.u0 - cu > 1) st.segs.push([G.add(A, G.mul(d, cu)), G.add(A, G.mul(d, gp.u0))]); cu = gp.u1; } if (Lk - cu > 1) st.segs.push([G.add(A, G.mul(d, cu)), Bp]); }
    st.ext = { O: me.O, zG, tz, surf, c: c0, bb: G.bbox(me.O), gaps: gaps.length };
    return true;
  };
  /* ---------- portes : vantaux qu'on ouvre et ferme d'un toucher, arrêtés par les meubles et les murs ---------- */
  const leafPoly = (D, t) => {
    if (D.kind === 'slide') { const sh = G.mul(D.dir, t * D.W); return D.poly0.map((p) => G.add(p, sh)); }
    const a = D.s * t * D.A, dir = G.rot(D.cd, a), pr = G.rot(G.mul(D.od, -1), a), tip = G.add(D.h0, G.mul(dir, D.L));
    return [D.h0, tip, G.add(tip, G.mul(pr, 40)), G.add(D.h0, G.mul(pr, 40))];
  };
  const leafSeg = (D, t) => { const q = leafPoly(D, t); return D.kind === 'swing' ? [q[0], q[1]] : [q[0], q[1]]; };
  const polyHit = (A, B) => {
    for (let i = 0; i < A.length; i++) { const a = A[i], b = A[(i + 1) % A.length]; for (let j = 0; j < B.length; j++) { const x = G.segInter(a, b, B[j], B[(j + 1) % B.length]); if (x && x.t > 1e-6 && x.t < 1 - 1e-6 && x.u > 1e-6 && x.u < 1 - 1e-6) return true; } }
    return G.pointInPoly(G.centroid(A), B) || G.pointInPoly(G.centroid(B), A);
  };
  /* ce qui arrête le vantail à l'angle t : un meuble de sa hauteur, ou un mur de la pièce où il bat */
  const leafBlock = (D, t, obs) => {
    const q = leafPoly(D, t);
    for (const ob of obs) if (polyHit(q, ob.pts)) return ob.name;
    const R = D.into; if (!R) return null;
    const far = D.kind === 'swing' ? [q[1], G.lerp(q[0], q[1], 0.5)] : [G.lerp(q[0], q[1], 0.02), G.lerp(q[0], q[1], 0.98)];
    for (const p of far) if (!G.pointInPoly(p, R.pts) && G.distPointPoly(p, R.pts) > 15) return 'le mur';
    if (D.kind === 'swing') { const a = G.add(q[0], G.mul(G.norm(G.sub(q[1], q[0])), 30)), b = q[1]; for (let i = 0; i < R.pts.length; i++) { const c = R.pts[i], d = R.pts[(i + 1) % R.pts.length]; if (G.distPointSeg(D.h0, c, d) < 60) continue; const x = G.segInter(a, b, c, d); if (x && x.t > 0 && x.t < 1 && x.u > 0 && x.u < 1) return 'le mur'; } }
    return null;
  };
  const leafLimits = (shapes, stairs) => {
    const K = App.stack, ell = (P) => { const f = { o: P[0], U: G.norm(G.sub(P[1], P[0])), V: G.norm(G.sub(P[3], P[0])), w: G.dist(P[0], P[1]), d: G.dist(P[0], P[3]) }, o = []; for (let k = 0; k < 24; k++) { const a = (k / 24) * Math.PI * 2; o.push(G.add(G.add(f.o, G.mul(f.U, f.w / 2 + Math.cos(a) * f.w / 2)), G.mul(f.V, f.d / 2 + Math.sin(a) * f.d / 2))); } return o; };
    const all = [], shrink = (P, e = 20) => { /* 2 cm de tolérance : un meuble dessiné au ras du chambranle ne bloque pas la porte */
      try { const A = Math.abs(G.area(P)); for (const k of [e, -e]) { const o = G.offset(P, k); if (o && o.length >= 3 && Math.abs(G.area(o)) < A && Math.abs(G.area(o)) > A * 0.3) return o; } } catch (e) { /* contour illisible : tel quel */ } return P; };
    for (const x of shapes) { if (!['meuble', 'poteau', 'forme'].includes(x.kind) || !x.pts || x.pts.length < 3 || /^douche/.test(x.lib || '')) continue;
      if (K && (K.under(x) || K.ceil(x) || x.on)) continue; /* tapis, suspensions, objets posés sur un meuble */
      const it = x.lib && PL.lib.furniture.find((y) => y.id === x.lib); all.push({ pts: shrink(x.round && x.pts.length === 4 ? ell(x.pts) : x.pts), name: '« ' + ((it && it.short && x.name === it.name ? it.short : x.name) || 'un meuble').replace(/ \(type .*\)/, '') + ' »', z0: K ? K.zOf(x) : 0, id: x.id }); }
    for (const m of stairs) if (!m.down) all.push({ pts: shrink(m.s.pts, 40), name: "l'escalier", z0: 0 }); /* l'escalier déborde souvent un peu sur les murs au dessin */
    for (const D of st.leafDefs) {
      if (D.kind === 'rack') { D.lim = 1; D.by = null; D.t = D.t0 || 0; D.goal = D.t; D.anim = null; continue; } /* étendoir : rien ne l'arrête */
      const c = D.kind === 'swing' ? D.h0 : G.centroid(D.poly0), R = (D.kind === 'swing' ? D.L : D.W * 2) + 400;
      const obs = all.filter((ob) => ob.id !== D.self && ob.z0 < D.z1 && ob.pts.some((p, i) => G.distPointSeg(c, p, ob.pts[(i + 1) % ob.pts.length]) < R) || G.pointInPoly(c, ob.pts));
      const N = D.kind === 'swing' ? 180 : 100; let lim = 1, by = null;
      for (let k = 0; k <= N; k++) { const t = k / N, b = leafBlock(D, t, obs); if (b) { by = b; if (k === 0) { lim = 0; break; } let lo = (k - 1) / N, hi = t; for (let j = 0; j < 7; j++) { const m = (lo + hi) / 2; if (leafBlock(D, m, obs)) hi = m; else lo = m; } lim = lo; break; } }
      D.lim = lim; D.by = by; D.t = D.furn ? 0 : lim; D.goal = D.t; D.anim = null; /* portes de meuble : fermées au départ */
    }
  };
  const leafApply = (D) => {
    if (D.kind === 'rack') { const k = 1 - D.t; for (const p of D.parts) if (p.g && p.tilt != null) { p.g.rotation.order = 'YXZ'; p.g.rotation.y = p.th; p.g.rotation.x = p.tilt * D.t; p.g.position.set(p.pv.x / 1000, p.hz / 1000, -p.pv.y / 1000); } else if (p.g && p.stretch) { p.g.rotation.y = p.th; p.g.scale.set(Math.max(0.002, D.t), 1, 1); p.g.position.set(p.pv.x / 1000, 0, -p.pv.y / 1000); } else if (p.g) { p.g.rotation.y = p.ang * k; p.g.position.set((p.pv.x + (p.off ? p.off.x * k : 0)) / 1000, (p.dz * k) / 1000, -(p.pv.y + (p.off ? p.off.y * k : 0)) / 1000); } if (D.mat) D.mat.color.setRGB(1, 1, 1); return; }
    if (D.g) { if (D.kind === 'swing') D.g.rotation.y = D.s * D.t * D.A; else { const sh = G.mul(D.dir, D.t * D.W); D.g.position.set(sh.x / 1000, 0, -sh.y / 1000); } }
    if (D.seg) { const q = leafSeg(D, D.t); D.seg[0] = q[0]; D.seg[1] = q[1]; }
    const red = D.by && D.t > 0.005 && D.t >= D.lim - 0.002; /* arrêté contre un meuble ou un mur */
    if (D.mat) { if (red) D.mat.color.setRGB(st.mode === 'rendu' ? 1 : 0.28, st.mode === 'rendu' ? 0.42 : 1, st.mode === 'rendu' ? 0.36 : 1); else D.mat.color.setRGB(1, 1, 1); }
  };
  const ease = (x) => (x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2);
  const leafToggle = (D, now) => {
    const to = D.t > 0.02 ? 0 : D.lim; if (Math.abs(to - D.t) < 0.003) { if (D.lim === 0) App.toast && App.toast(`La porte ne s'ouvre pas : ${D.by} est dans son passage.`, 3200); return; }
    D.anim = { from: D.t, to, t0: now, dur: 250 + 650 * Math.abs(to - D.t) }; D.goal = to;
  };
  const leafTick = (now) => {
    let any = false;
    for (const D of st.leafDefs || []) { const a = D.anim; if (!a) continue; any = true; const k = Math.min(1, (now - a.t0) / a.dur); D.t = a.from + (a.to - a.from) * ease(k); leafApply(D);
      if (k >= 1) { D.anim = null; if (a.to > 0 && D.by && a.to >= D.lim - 1e-6 && D.lim < 1) { const deg = Math.round((D.kind === 'swing' ? D.lim * 90 : D.lim * 100)); App.toast && App.toast(D.kind === 'swing' ? `La porte bute sur ${D.by} à ${deg}° : elle ne s'ouvre pas en grand (90°).` : `La porte coulissante bute sur ${D.by} : ouverte à ${deg} %.`, 3600); } } }
    if (any && st.mode === 'rendu') st.R.shadowMap.needsUpdate = true;
    return any;
  };
  const pickLeaf = (cx, cy) => {
    if (!st.leafDefs || !st.leafDefs.length || !st.grp) return null;
    const r = st.R.domElement.getBoundingClientRect(), rc = new T.Raycaster(); rc.setFromCamera(new T.Vector2(((cx - r.left) / r.width) * 2 - 1, -((cy - r.top) / r.height) * 2 + 1), st.cam);
    const objs = []; st.grp.traverse((o) => { if (o.isMesh && o.visible && o.material && o.material.colorWrite !== false && !o.userData.glass) objs.push(o); });
    const hit = rc.intersectObjects(objs, false)[0]; return (hit && hit.object.userData.leaf) || null;
  };
  V.doors = () => (st && st.leafDefs ? st.leafDefs.map((D) => ({ oid: D.o.oid, kind: D.kind, t: +D.t.toFixed(3), lim: +D.lim.toFixed(3), by: D.by })) : []);
  V.toggleDoor = (i) => { const D = st && st.leafDefs && st.leafDefs[i]; if (D) { leafToggle(D, performance.now()); st.dirty = true; } return !!D; };
  const build = () => {
    PH = st.mode === 'rendu'; st.C = PH ? renderPalette() : st.col;
    const fid = st.fid, f = S.p.floors.find((x) => x.id === fid) || App.floor(); const rooms = App.rooms(fid), shapes = App.shapesOn(fid);
    const Hf = (f.ceiling || 250) * 10 + SLAB, Hc0 = (f.ceiling || 250) * 10;
    const B = mk(), FL = mk(), BF = PH ? mk() : B, OC = mk(); BM = PH ? mk() : null; GLS = PH ? mk() : null; /* OC : caches d'ombre au-dessus des plafonds et sous les sols (le soleil ne fuit plus par la jonction mur-plafond) */ st.L = []; st.segs = []; st.leaves = []; st.leafDefs = []; st.leafLines = []; st.rail = []; st.doors = []; st.slopes = {}; st.fpDefs = []; st.lampDefs = []; st.glowB = {}; st.texB = {}; st.lumList = []; st.lights = []; st.envMats = []; st.halos = []; st.haloMeshes = [];
    const all = shapes.flatMap((s) => s.pts || []); if (!all.length) return false;
    const bb = { x0: Math.min(...all.map((p) => p.x)) - 200, y0: Math.min(...all.map((p) => p.y)) - 200, x1: Math.max(...all.map((p) => p.x)) + 200, y1: Math.max(...all.map((p) => p.y)) + 200 };
    st.bb = bb; st.rooms = rooms; st.Hf = Hf;
    const stairs = shapes.filter((s) => s.kind === 'escalier').map((s) => stairModel(aligned(s), Hf)).filter(Boolean); st.stairs = stairs;
    const ramp = (m) => (m.s.stair && m.s.stair.mid === 'rampant' ? notchOf(m).map((q) => q.outer) : []); // mur central en pente : le sol (étage) et le plafond (rez) s'ouvrent au-dessus
    const ups = stairs.filter((m) => !m.down).flatMap((m) => [m.s.pts, ...ramp(m)]), downs = stairs.filter((m) => m.down).flatMap((m) => [m.s.pts, ...ramp(m)]);
    const uvf = (p) => [(p.x - bb.x0) / (bb.x1 - bb.x0), (p.y - bb.y0) / (bb.y1 - bb.y0)];
    st._fl = { FL, uvf }; st.calP = Object.assign({}, PL.layout.DEFAULTS, (App.state.p && App.state.p.parquet) || {}); /* seuils : sol de l'embrasure en parquet, barre fine au joint */
    const fps0 = shapes.filter((z) => z.kind === 'plafond' && z.drop > 0);
    const X = App.ext, xon = !!(X && X.cfg().on), FLs = xon ? X.floors() : [], VX = xon && FLs.length && FLs[FLs.length - 1].id === fid ? X.veluxes(fid) : []; /* fenêtres de toit percées dans le rampant et la couverture */
    for (const r of rooms) {
      const Hc = App.feat.ceiling(r) * 10, n = r.pts.length, wc = PH ? paintCol(r) : st.C.wall;
      const vx = VX.filter((w) => w.r.id === r.id), hulls = vx.map((w) => w.hull);
      if (OC) { const big = G.offset(r.pts, G.area(r.pts) > 0 ? -260 : 260); if (big && big.length > 2) { prism(OC, big, Hc, Hc + 320, [0.5, 0.5, 0.5], false, hulls.filter((h) => h.every((p) => G.pointInPoly(p, big)))); prism(OC, big, -320, -2, [0.5, 0.5, 0.5]); } }
      for (const part of minus(r.pts, downs)) fill(FL, part.outer, part.holes, () => 0, [0, 1, 0], null, uvf);
      for (const part of minus(r.pts, ups.concat(hulls))) fill(B, part.outer, part.holes, () => Hc, [0, -1, 0], st.C.ceil);
      const sl = slopesOf(r, Hc); st.slopes[r.id] = sl;
      for (const z of sl) { for (const part of vx.length ? minus(z.poly, vx.map((w) => w.q)) : [{ outer: z.poly, holes: [] }]) fill(B, part.outer, part.holes, z.hAt, [0, -1, 0], st.C.ceil); /* rampant percé par les velux, même à cheval sur le plafond */ for (let i = 0; i < z.poly.length; i++) { const a = z.poly[i], b = z.poly[(i + 1) % z.poly.length]; ln(P3(a, z.hAt(a)), P3(b, z.hAt(b))); } }
      // faux plafonds : plafond abaissé de l'épaisseur, avec les côtés du coffrage là où il ne touche pas un mur
      for (const z of fps0.filter((x) => x.drop > 0)) for (const Z of inter(r.pts, z.pts)) {
        const h = Hc - z.drop * 10; if (h <= 300) continue;
        fill(B, Z, [], () => h, [0, -1, 0], st.C.fp); st.fpDefs.push({ Z, h, drop: z.drop });
        for (let i = 0; i < Z.length; i++) { const a = Z[i], b = Z[(i + 1) % Z.length]; ln(P3(a, h), P3(b, h)); if (G.distPointPoly(G.lerp(a, b, 0.5), r.pts) < 40) continue; const dd = G.norm(G.sub(b, a)), nout = { x: dd.y, y: -dd.x }; quad(B, P3(a, h), P3(b, h), P3(b, Hc), P3(a, Hc), H3(nout), wc); }
      }
      for (let i = 0; i < n; i++) {
        const W = App.ops.wall(r, i); if (W.el < 1) continue;
        let nin = W.nin; if (!G.pointInPoly(G.add(G.lerp(W.a, W.b, 0.5), G.mul(nin, 15)), r.pts)) nin = G.mul(nin, -1);
        const ops = (r.openings || []).filter((o) => o.wall === i).map((o) => opInfo(r, o, Hc, nin)).filter(Boolean);
        const zs = PH ? (r.paintZones || []).filter((z) => z.wall === i) : [], wcI = PH ? hexLin(wallHex(r, i)) : wc; // zones peintes : le mur est découpé à leurs bords
        const us = uniq([0, W.el, ...ops.flatMap((o) => [o.u0, o.u1]), ...zs.flatMap((z) => [z.u0, z.u1])], 0, W.el), vs = uniq([0, Hc, ...ops.flatMap((o) => [o.sill, o.top]), ...zs.flatMap((z) => [z.z0, z.z1])], 0, Hc);
        for (let a = 0; a < us.length - 1; a++) for (let b = 0; b < vs.length - 1; b++) {
          const um = (us[a] + us[a + 1]) / 2, vm = (vs[b] + vs[b + 1]) / 2; if (ops.some((o) => um > o.u0 && um < o.u1 && vm > o.sill && vm < o.top)) continue;
          const pa = G.add(W.a, G.mul(W.d, us[a])), pb = G.add(W.a, G.mul(W.d, us[a + 1])), zc = zs.filter((z) => um > z.u0 && um < z.u1 && vm > z.z0 && vm < z.z1).pop();
          quad(B, P3(pa, vs[b]), P3(pb, vs[b]), P3(pb, vs[b + 1]), P3(pa, vs[b + 1]), H3(nin), zc ? hexLin(zc.hex) : wcI);
        }
        ln(P3(W.a, 0), P3(W.b, 0)); if (!sl.length) ln(P3(W.a, Hc), P3(W.b, Hc));
        const Wp = App.ops.wall(r, (i - 1 + n) % n); if (Math.abs(G.cross(Wp.d, W.d)) > 0.1 || G.dot(Wp.d, W.d) < 0) ln(P3(W.a, 0), P3(W.a, sl.length ? Math.min(Hc, ...sl.filter((z) => z.inside(W.a)).map((z) => z.hAt(W.a))) : Hc));
        // obstacles : le mur moins les passages
        let cur = 0; const pass = ops.filter((o) => o.pass).sort((p, q) => p.u0 - q.u0);
        for (const o of pass) { if (o.u0 - cur > 1) st.segs.push([G.add(W.a, G.mul(W.d, cur)), G.add(W.a, G.mul(W.d, o.u0))]); cur = Math.max(cur, o.u1); const tp0 = o.tg ? o.tg.p0 : o.xq[0], tp1 = o.tg ? o.tg.p1 : o.xq[1], t0 = G.dist(tp0, o.g.p0) < G.dist(tp1, o.g.p0) ? tp0 : tp1, t1 = t0 === tp0 ? tp1 : tp0; st.segs.push([o.g.p0, t0], [o.g.p1, t1]); st.doors.push([o.g.p0, o.g.p1, t1, t0]); }
        if (W.el - cur > 1) st.segs.push([G.add(W.a, G.mul(W.d, cur)), W.b]);
        for (const I of ops) buildOpening(B, r, I, W, nin);
        for (const o of (r.openings || []).filter((x) => x.wall === i && x.type === 'velux' && !vx.some((w) => w.o.oid === x.oid))) {
          const g = App.ops.geo(r, o); if (!g) continue; const dv = (o.h || 980) * 0.72, s0 = o.up ?? 150;
          const hAt = (p) => Math.min(Hc, ...sl.filter((z) => z.inside(p)).map((z) => z.hAt(p))) - 6;
          const at = (p, k) => G.add(p, G.mul(nin, k)), ins = (a, b, e) => G.add(a, G.mul(G.norm(G.sub(b, a)), e));
          const q = [at(g.p0, s0), at(g.p1, s0), at(g.p1, s0 + dv), at(g.p0, s0 + dv)], c = G.centroid(q), qi = q.map((p) => ins(p, c, 70));
          for (const R of [q, qi]) for (let k = 0; k < 4; k++) ln(P3(R[k], hAt(R[k])), P3(R[(k + 1) % 4], hAt(R[(k + 1) % 4])));
        }
      }
    }
    for (const m of stairs) buildStair(B, m, Hc0, rooms);
    if (App.plinth) { try { for (const s of App.plinth.solids(fid)) prism(BF, s.poly, 0, s.h, PH ? hexLin('#f3f1ec') : st.C.wall); } catch (e) { console.warn('plinthes 3D', e); } }
    for (const m of stairs) { // appliques accrochées dans la cage, posées depuis l'autre étage : on les voit aussi d'ici
      const k = linkOf(m, fid); if (!k || !k.m2) continue;
      for (const s of App.shapesOn(k.f.id)) { if (s.azRef !== 'marche' || s.kind !== 'meuble') continue; const u = stepAt(s, [k.m2]); if (!u) continue;
        const c = Object.assign({}, s, { pts: s.pts.map((q) => G.sub(q, k.off)) }); ZO = u.z + (m.down ? -k.m2.Hf : m.Hf); furniture(BF, c, Hc0, PH ? furnCol(s) : st.C.furn); ZO = 0; }
    }
    for (const s of shapes) if (['meuble', 'poteau', 'forme', 'exclusion'].includes(s.kind)) {
      const home = rooms.find((r) => G.pointInPoly(G.centroid(s.pts), r.pts)); ZO = App.stack ? App.stack.zOf(s) : 0; if (s.azRef === 'marche') { const u = stepAt(s, stairs); if (u) ZO += u.z; } FD = { s, home }; furniture(BF, s, home ? App.feat.ceiling(home) * 10 : Hc0, PH ? furnCol(s) : st.C.furn); ZO = 0; FD = null;
      if (!(s.kind === 'exclusion' && s.lib === 'tremie') && !/^douche/.test(s.lib || '') && !(App.stack && App.stack.ceil(s))) for (let i = 0; i < s.pts.length; i++) st.segs.push([s.pts[i], s.pts[(i + 1) % s.pts.length]]);
    }
    for (const m of stairs) for (let i = 0; i < m.s.pts.length; i++) if (i !== m.open) st.segs.push([m.s.pts[i], m.s.pts[(i + 1) % m.s.pts.length]]); // on entre dans l'escalier par le bas (ou par l'arrivée, à l'étage)
    leafLimits(shapes, stairs); for (const D of st.leafDefs) { if (D.kind === 'rack') continue; D.seg = leafSeg(D, D.t); st.leaves.push(D.seg); }
    st.segs.push(...st.leaves);
    // dehors : façades, toit et terrain (sinon un sol à perte de vue)
    st.ext = null; const BG = mk(); let hasExt = false; try { hasExt = buildExterior(B, BG, OC, VX); } catch (e) { console.warn('extérieur', e); st.ext = null; }
    if (!hasExt) { const lvl = f.level || 0, gy = lvl > 0 ? -lvl * Hf - 150 : -150, cx = (bb.x0 + bb.x1) / 2, cy = (bb.y0 + bb.y1) / 2, E = 90000;
      quad(B, P3({ x: cx - E, y: cy - E }, gy), P3({ x: cx + E, y: cy - E }, gy), P3({ x: cx + E, y: cy + E }, gy), P3({ x: cx - E, y: cy + E }, gy), [0, 1, 0], PH ? hexLin('#6d7a58') : st.C.ground); }
    // maillages
    const geo = (A, withUv) => { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(A.p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(A.n, 3)); if (A.c.length) g.setAttribute('color', new T.Float32BufferAttribute(A.c, 3)); if (withUv) g.setAttribute('uv', new T.Float32BufferAttribute(A.uv, 2)); return g; };
    const matOpts = { specular: 0x000000, shininess: 0, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1, side: T.FrontSide, shadowSide: T.DoubleSide };
    let meshes;
    if (PH) { // mode Rendu : matériaux mats physiques, éclairés par le soleil et le ciel
      const std = (o) => new T.MeshStandardMaterial(Object.assign({ roughness: 0.92, metalness: 0, envMapIntensity: 0.7, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1, side: T.FrontSide, shadowSide: T.DoubleSide }, o));
      meshes = [new T.Mesh(geo(B), std({ vertexColors: true })), new T.Mesh(geo(BF), std({ vertexColors: true, roughness: 0.62, envMapIntensity: 0.85 })), new T.Mesh(geo(FL, true), std({ map: floorTextureRender(fid, rooms, bb, App.calepinage(fid)), roughness: 0.5, envMapIntensity: 0.9 }))];
      if (BM.p.length) meshes.push(new T.Mesh(geo(BM), std({ color: 0xe9eef1, metalness: 1, roughness: 0.04, envMapIntensity: 1.3 })));
      if (GLS.p.length) { const me = new T.Mesh(geo(GLS), std({ vertexColors: true, transparent: true, opacity: 0.26, roughness: 0.05, metalness: 0, envMapIntensity: 1.6, side: T.DoubleSide, depthWrite: false, polygonOffset: false })); me.userData.glass = true; me.renderOrder = 2; meshes.push(me); } /* parois de douche */
      if (BG.p.length) meshes.push(new T.Mesh(geo(BG), std({ vertexColors: true, roughness: 0.08, metalness: 0.2, envMapIntensity: 1.6 }))); /* vitrages vus de dehors */
      for (const t of Object.values(st.texB)) if (t.B.p.length) meshes.push(new T.Mesh(geo(t.B, true), std({ map: pdtTexture(t.key), roughness: t.key === 'blanc' || t.key === 'noir' ? 0.7 : 0.55, envMapIntensity: 0.8 })));
      for (const g of Object.values(st.glowB)) { if (!g.B.p.length) continue; g.mat = std({ vertexColors: true, roughness: 0.9, envMapIntensity: 0.6, emissive: 0x000000 }); const me = new T.Mesh(geo(g.B), g.mat); me.userData.glow = true; meshes.push(me); }
      st.envMats = meshes.map((m) => m.material); for (const m of st.envMats) m.userData.env0 = m.envMapIntensity;
    } else { meshes = [new T.Mesh(geo(B), new T.MeshPhongMaterial(Object.assign({ vertexColors: true }, matOpts))), new T.Mesh(geo(FL, true), new T.MeshPhongMaterial(Object.assign({ map: floorTexture(fid, rooms, bb, App.calepinage(fid)) }, matOpts)))]; if (BG.p.length) meshes.push(new T.Mesh(geo(BG), new T.MeshPhongMaterial(Object.assign({ vertexColors: true }, matOpts)))); }
    const lg = new T.BufferGeometry(); lg.setAttribute('position', new T.Float32BufferAttribute(st.L, 3));
    const lines = new T.LineSegments(lg, PH ? new T.LineBasicMaterial({ color: 0x24221f, transparent: true, opacity: 0.22, depthWrite: false }) : new T.LineBasicMaterial({ color: 0x000000 }));
    lines.visible = !PH || st.edges; st.lines = lines;
    for (const o of meshes) { o.castShadow = !o.userData.glow && !o.userData.glass; o.receiveShadow = !o.userData.glass; } // tissu et diffuseurs laissent passer la lumière de leur lampe
    const occ = new T.Mesh(geo(OC), new T.MeshBasicMaterial({ colorWrite: false, depthWrite: false })); occ.castShadow = true; // invisible : il ne fait que de l'ombre
    const grp = new T.Group(); grp.add(...meshes, lines, occ); st.scene.add(grp); st.grp = grp;
    for (const D of st.leafDefs) { /* un vantail = un pivot (sur ses paumelles) ou un rail, qui tourne ou glisse */
      if (D.kind === 'rack') { D.mat = PH ? new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.5, metalness: 0.1, envMapIntensity: 0.9, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 }) : new T.MeshPhongMaterial(Object.assign({ vertexColors: true }, matOpts));
        for (const p of D.parts) { const Bp = mk(), L0 = st.L; st.L = []; for (const q of p.solids) prism(Bp, q.pts, q.z0, q.z1, PH && q.col ? hexLin(q.col) : D.rgb, false, null, false, p.tilt != null); const LL = st.L; st.L = L0;
          const me = new T.Mesh(geo(Bp), D.mat); me.castShadow = me.receiveShadow = true; me.userData.leaf = D; const lgl = new T.BufferGeometry(); lgl.setAttribute('position', new T.Float32BufferAttribute(LL, 3)); const ll = new T.LineSegments(lgl, lines.material.clone()); ll.visible = lines.visible; st.leafLines.push(ll);
          p.g = new T.Group(); p.g.add(me, ll); grp.add(p.g); }
        leafApply(D); continue; }
      const Bl = mk(), Mi = PH && (D.ex || []).some((e) => e.mirror) ? mk() : null, L0 = st.L; st.L = []; const th = D.th || 40, rel = D.kind === 'swing' ? [{ x: 0, y: 0 }, G.mul(D.cd, D.L), G.sub(G.mul(D.cd, D.L), G.mul(D.od, th)), G.mul(D.od, -th)] : D.poly0;
      prism(Bl, rel, D.z0, D.z1, D.rgb || st.C.acc);
      for (const e of D.ex || []) { const pts = e.pts.map(([a, b]) => G.add(G.mul(D.cd, a), G.mul(D.od, b))); if (e.mirror && Mi) prism(Mi, pts, e.z0, e.z1, [0.9, 0.9, 0.9]); else prism(Bl, pts, e.z0, e.z1, PH && e.col ? hexLin(e.col) : D.rgb || st.C.acc); } /* poignée, cadre, miroir de la porte */
      const LL = st.L; st.L = L0;
      D.mat = PH ? new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.62, metalness: 0, envMapIntensity: 0.85, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1, side: T.FrontSide, shadowSide: T.DoubleSide }) : new T.MeshPhongMaterial(Object.assign({ vertexColors: true }, matOpts));
      const me = new T.Mesh(geo(Bl), D.mat); me.castShadow = me.receiveShadow = true; me.userData.leaf = D;
      const lgl = new T.BufferGeometry(); lgl.setAttribute('position', new T.Float32BufferAttribute(LL, 3)); const ll = new T.LineSegments(lgl, lines.material.clone()); ll.visible = lines.visible; st.leafLines.push(ll);
      D.g = new T.Group(); D.g.add(me, ll); if (Mi && Mi.p.length) { const mm = new T.Mesh(geo(Mi), new T.MeshStandardMaterial({ color: 0xe9eef1, metalness: 1, roughness: 0.04, envMapIntensity: 1.3 })); mm.userData.leaf = D; D.g.add(mm); } if (D.kind === 'swing') D.g.position.set(D.h0.x / 1000, 0, -D.h0.y / 1000); grp.add(D.g); leafApply(D);
    }
    if (PH) { makeHalos(grp); makeLights(grp); } placeSun(); return true;
  };

  /* ---------- luminaires et lumière du jour (mode Rendu) ---------- */
  /* plan de travail : dessus texturé (lamelles et veinage dans le sens de la longueur), un maillage par finition */
  const texBuf = (key) => (st.texB[key] = st.texB[key] || { key, B: mk() }).B;
  const pdtTexture = (key) => {
    const f = PL.pdt({ pdt: key }), c = document.createElement('canvas'); c.width = 1024; c.height = 256; const x = c.getContext('2d'); // 2000 × 500 mm
    const R = (k) => rnd(k * 1.7 + key.length * 13.1), hex = (h, m) => { const v = parseInt(h.slice(1), 16), r = Math.min(255, ((v >> 16) & 255) * m), g = Math.min(255, ((v >> 8) & 255) * m), b = Math.min(255, (v & 255) * m); return `rgb(${r | 0},${g | 0},${b | 0})`; };
    x.fillStyle = f.top; x.fillRect(0, 0, 1024, 256);
    if (!f.grain) { for (let i = 0; i < 9000; i++) { const g = R(i) - 0.5; x.fillStyle = g > 0 ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.05)'; x.fillRect(R(i + 0.3) * 1024, R(i + 0.6) * 256, 1 + (key === 'beton' ? R(i + 0.9) * 3 : 0), 1 + (key === 'beton' ? R(i + 1.2) * 3 : 0)); } }
    else {
      const sw = 256 / 12.5; // lamelles de 40 mm
      for (let s = 0; s < 13; s++) { const y0 = s * sw; let u = -R(s) * 400;
        while (u < 1024) { const len = 150 + R(s * 31 + u) * 330, m = 1 + (R(s * 7 + u * 0.13) - 0.5) * 2 * f.vary; x.fillStyle = hex(f.top, m); x.fillRect(u, y0, len, sw + 0.5);
          x.strokeStyle = hex(f.grain, 1); x.globalAlpha = 0.28; x.lineWidth = 0.7;
          for (let g = 0; g < 7; g++) { const gy = y0 + R(s * 101 + g + u) * sw, a = 0.6 + R(g * 3 + u) * 1.6; x.beginPath(); for (let px = u; px <= u + len; px += 8) x.lineTo(px, gy + Math.sin((px + g * 40) / (30 + g * 7)) * a); x.stroke(); }
          x.globalAlpha = 0.5; x.strokeStyle = hex(f.grain, 0.8); x.lineWidth = 0.8; x.beginPath(); for (let k = 0; k <= 6; k++) x.lineTo(u + (k % 2 ? 3 : 0), y0 + (k * sw) / 6); x.stroke(); x.globalAlpha = 1; // aboutage en dents
          u += len; }
        x.fillStyle = 'rgba(0,0,0,0.12)'; x.fillRect(0, y0, 1024, 0.6); }
    }
    const tex = new T.CanvasTexture(c); tex.wrapS = tex.wrapT = T.RepeatWrapping; tex.encoding = T.sRGBEncoding; tex.anisotropy = st.R.capabilities.getMaxAnisotropy ? st.R.capabilities.getMaxAnisotropy() : 1; tex.minFilter = T.LinearMipmapLinearFilter; return tex;
  };
  const glowBuf = (sid, k) => { const key = sid + '|' + k; return (st.glowB[key] = st.glowB[key] || { sid, k, B: mk() }).B; };
  const kelvin = (K) => { // couleur d'une lumière à K kelvins (approximation de Tanner Helland), en linéaire, luminance ramenée à 1
    const t = K / 100; let r, g, b;
    if (t <= 66) { r = 255; g = 99.4708025861 * Math.log(t) - 161.1195681661; b = t <= 19 ? 0 : 138.5177312231 * Math.log(t - 10) - 305.0447927307; }
    else { r = 329.698727446 * Math.pow(t - 60, -0.1332047592); g = 288.1221695283 * Math.pow(t - 60, -0.0755148492); b = 255; }
    const c = [r, g, b].map((x) => lin(Math.max(0, Math.min(255, x)) / 255)), Y = 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; return c.map((x) => x / Y);
  };
  const LAMP_I = 0.65, MAXL = 14, MAXSH = 8; // intensité pour 1000 lm ; au plus 14 sources par étage, dont 8 qui portent ombre (les murs arrêtent leur lumière)
  const lampQ = (sid) => st.lampLive[sid] || PL.lumState(App.byId(sid));
  const makeLights = (grp) => {
    let ns = 0;
    for (const L of st.lampDefs) {
      if (st.lights.length >= MAXL) break;
      const spot = L.kind === 'spot', range = spot ? 5 : 7, o = spot ? new T.SpotLight(0xffffff, 0, range, L.angle || 0.9, 0.75, 2) : new T.PointLight(0xffffff, 0, range, 2);
      o.position.set(L.p.x / 1000, L.z / 1000, -L.p.y / 1000);
      if (spot) { o.target.position.set(o.position.x, o.position.y + (L.dir > 0 ? 1 : -1), o.position.z); grp.add(o.target); }
      if (!L.ns && ns < MAXSH) { ns++; o.castShadow = true; /* plafonnier plaqué : pas d’ombre de son propre corps sur le plafond */ const m = 512; o.shadow.mapSize.set(m, m); o.shadow.bias = -0.003; o.shadow.normalBias = 0.03; o.shadow.radius = 5; o.shadow.camera.near = 0.02; o.shadow.camera.far = range; }
      grp.add(o); st.lights.push({ o, L });
    }
    applyLamps();
  };
  /* halo d'un miroir rétroéclairé : dégradé doux de la forme du miroir, ajouté à la lumière du mur derrière lui */
  const haloTex = (h, W, H, Gp) => {
    const k = 256 / Math.max(W + 2 * Gp, H + 2 * Gp), c = document.createElement('canvas'); c.width = Math.ceil((W + 2 * Gp) * k); c.height = Math.ceil((H + 2 * Gp) * k);
    const x = c.getContext('2d'), X = Gp * k - 10000, Y = Gp * k, w = W * k, hh = H * k;
    const path = () => { x.beginPath(); if (h.shape === 'round') x.ellipse(X + w / 2, Y + hh / 2, w / 2, hh / 2, 0, 0, Math.PI * 2); else { const r = h.shape === 'pill' ? Math.min(w, hh) / 2 : h.shape === 'rrect' ? Math.min(h.r * k, w / 2, hh / 2) : 0; if (x.roundRect) x.roundRect(X, Y, w, hh, r); else x.rect(X, Y, w, hh); } };
    x.fillStyle = '#fff'; x.shadowColor = '#fff'; x.shadowOffsetX = 10000; // seule l'ombre floue est dessinée, ramenée dans le cadre
    for (const [b, a] of [[Gp * k * 0.95, 1], [Gp * k * 0.4, 0.85]]) { x.shadowBlur = b; x.globalAlpha = a; path(); x.fill(); }
    return new T.CanvasTexture(c);
  };
  const makeHalos = (grp) => {
    for (const H of st.halos) {
      const { f, h } = H, W = h.u1 - h.u0, Hh = h.z1 - h.z0, Gp = Math.max(120, Math.min(260, Math.min(W, Hh) * 0.35)), v = h.v - 1;
      const C = [[h.u0 - Gp, h.z0 - Gp, 0, 0], [h.u1 + Gp, h.z0 - Gp, 1, 0], [h.u1 + Gp, h.z1 + Gp, 1, 1], [h.u0 - Gp, h.z1 + Gp, 0, 1]], pos = [], uv = [];
      for (const i of [0, 1, 2, 0, 2, 3]) { const [u, z, a, b] = C[i], p = f.at(u, v); pos.push(p.x / 1000, (z + H.zo) / 1000, -p.y / 1000); uv.push(a, b); }
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
      const mat = new T.MeshBasicMaterial({ map: haloTex(h, W, Hh, Gp), color: 0x000000, transparent: true, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide });
      const me = new T.Mesh(g, mat); me.renderOrder = 2; grp.add(me); st.haloMeshes.push({ sid: H.sid, me, mat });
    }
  };
  const applyLamps = () => {
    if (!st || st.mode !== 'rendu') return; let tot = 0;
    for (const { o, L } of st.lights) { const q = lampQ(L.sid), c = kelvin(q.k), on = q.on ? q.i / 100 : 0; o.color.setRGB(c[0], c[1], c[2]); o.intensity = LAMP_I * (L.lm / 1000) * on * L.gain; tot += L.lm * on; }
    for (const H of st.haloMeshes || []) { const q = lampQ(H.sid), c = kelvin(q.k), a = q.on ? (0.75 * q.i) / 100 : 0; H.mat.color.setRGB(c[0] * a, c[1] * a, c[2] * a); }
    for (const g of Object.values(st.glowB || {})) if (g.mat) { const q = lampQ(g.sid), c = kelvin(q.k), on = q.on ? q.i / 100 : 0; g.mat.emissive.setRGB(c[0] * 0.5, c[1] * 0.5, c[2] * 0.5); g.mat.emissiveIntensity = g.k * on; }
    st.bounce = Math.min(0.08, (tot / 1000) * 0.005); levels(); // lumière renvoyée par les murs, à peu près
  };
  const SKY = { day: ['#7ea8d4', '#cadced', '#e6ecef'], dusk: ['#46689a', '#e8a679', '#d49a7a'], night: ['#070c18', '#131c2d', '#1b2434'] };
  const mixHex = (a, b, t) => { const A = parseInt(a.slice(1), 16), B2 = parseInt(b.slice(1), 16), c = [16, 8, 0].map((k) => Math.round(((A >> k) & 255) + ((((B2 >> k) & 255) - ((A >> k) & 255)) * t))); return `rgb(${c.join(',')})`; };
  const drawSky = (d) => {
    if (!st.skyC || st.skyD === d) return; st.skyD = d; const x = st.skyC.getContext('2d'), g = x.createLinearGradient(0, 0, 0, 256);
    const [A, Bq, t] = d >= 0.4 ? [SKY.dusk, SKY.day, (d - 0.4) / 0.6] : [SKY.night, SKY.dusk, d / 0.4], c = [0, 1, 2].map((i) => mixHex(A[i], Bq[i], t));
    g.addColorStop(0, c[0]); g.addColorStop(0.5, c[1]); g.addColorStop(0.6, c[2]); g.addColorStop(1, c[2]); x.fillStyle = g; x.fillRect(0, 0, 4, 256); if (st.sky) st.sky.needsUpdate = true;
  };
  const levels = () => { // soleil, ciel et ambiance selon le moment de la journée
    if (!st || st.mode !== 'rendu') return; const d = st.day, t = Math.max(0, Math.min(1, (d - 0.15) / 0.5));
    st.sun.intensity = 2.7 * Math.pow(d, 1.6); st.sun.color.setRGB(1, 0.66 + 0.28 * t, 0.38 + 0.48 * t);
    st.hemi.intensity = 0.16 * (0.05 + 0.95 * d); st.amb.intensity = 0.05 * (0.25 + 0.75 * d) + (st.bounce || 0);
    for (const m of st.envMats || []) m.envMapIntensity = (m.userData.env0 || 0.7) * (0.03 + 0.97 * d);
    drawSky(d); st.dirty = true;
  };
  const persistLamps = (ids) => App.mutate(() => { for (const id of ids) { const s = App.byId(id); if (s) s.lum = Object.assign({}, lampQ(id)); } });
  /* le soleil entre par les plus grandes baies extérieures */
  const placeSun = () => {
    const bb = st.bb, cx = (bb.x0 + bb.x1) / 2000, cz = -(bb.y0 + bb.y1) / 2000, R0 = Math.hypot(bb.x1 - bb.x0, bb.y1 - bb.y0) / 2000 + 3;
    if (st.sunBase == null) {
      let sx = 0, sy = 0;
      for (const r of st.rooms) for (const o of r.openings || []) { if (App.ops.twin(r, o) || o.type === 'velux') continue; const g = App.ops.geo(r, o); if (!g) continue; let nin = g.nin; if (!G.pointInPoly(G.add(g.mid, G.mul(nin, 15)), r.pts)) nin = G.mul(nin, -1); const w = g.w * ((o.h || 1200) / 1000); sx -= nin.x * w; sy -= nin.y * w; }
      st.sunBase = sx || sy ? Math.atan2(sy, sx) + 0.45 : 0.8;
    }
    const az = st.sunBase + st.sunStep * (Math.PI / 4), el = 0.56;
    const L = st.sun; L.position.set(cx + Math.cos(az) * Math.cos(el) * 40, Math.sin(el) * 40, cz - Math.sin(az) * Math.cos(el) * 40); L.target.position.set(cx, 0, cz); L.target.updateMatrixWorld();
    const cam = L.shadow.camera; cam.left = -R0; cam.right = R0; cam.top = R0; cam.bottom = -R0; cam.near = st.mode === 'rendu' ? 40 - R0 - 2 : 1; cam.far = st.mode === 'rendu' ? 40 + R0 + 2 : 90; cam.updateProjectionMatrix(); // Rendu : profondeur serrée, biais au millimètre (pas de fuite de soleil sous les plafonds)
    st.fill.position.set(cx + Math.cos(az + 1.9) * 30, 25, cz - Math.sin(az + 1.9) * 30); st.fill.target.position.set(cx, 0, cz); st.fill.target.updateMatrixWorld();
    st.R.shadowMap.needsUpdate = true; st.dirty = true;
  };

  /* ---------- déplacement : cercle contre segments, on glisse le long des murs ---------- */
  const closest = (p, a, b) => { const d = G.sub(b, a), l2 = G.dot(d, d); const t = l2 ? Math.max(0, Math.min(1, G.dot(G.sub(p, a), d) / l2)) : 0; return G.add(a, G.mul(d, t)); };
  const clearance = (p) => { let m = Infinity; for (const [a, b] of st.segs) m = Math.min(m, G.dist(p, closest(p, a, b))); return m; };
  const outside = (p) => !!(st.ext && p && !G.pointInPoly(p, st.ext.O) && Math.abs(p.x - st.ext.c.x) < 45000 && Math.abs(p.y - st.ext.c.y) < 45000);
  const walkable = (p) => st.rooms.some((r) => G.pointInPoly(p, r.pts)) || st.doors.some((q) => G.pointInPoly(p, q)) || (st.stairs || []).some((m) => G.pointInPoly(p, m.s.pts)) || outside(p);
  const outZ = (p) => { if (!outside(p)) return null; let z = st.ext.tz(p), ramp = null; for (const s of st.ext.surf) if (G.pointInPoly(p, s.poly)) { if (s.zf) ramp = s.zf(p); else z = Math.max(z, s.z); } return ramp != null ? ramp : z; }; /* dehors : terrain, terrasse ou marche sous les pieds */
  const collide = (p) => { for (let it = 0; it < 4; it++) { let moved = false; for (const [a, b] of st.segs) { const q = closest(p, a, b), dx = p.x - q.x, dy = p.y - q.y, d = Math.hypot(dx, dy); if (d < RAD && d > 1e-6) { const k = (RAD - d) / d; p.x += dx * k; p.y += dy * k; moved = true; } } if (!moved) break; } return p; };
  const roomAt = (p) => st.rooms.find((r) => G.pointInPoly(p, r.pts));
  const ceilingAt = (p) => { const r = roomAt(p); if (!r) return (App.floor().ceiling || 250) * 10; let h = App.feat.ceiling(r) * 10; for (const z of st.slopes[r.id] || []) if (z.inside(p)) h = Math.min(h, z.hAt(p)); return h; };
  const spawnIn = (r) => {
    const c = G.centroid(r.pts); const xs = r.pts.map((p) => p.x), ys = r.pts.map((p) => p.y); let best = null;
    for (let x = Math.min(...xs) + 150; x < Math.max(...xs); x += 150) for (let y = Math.min(...ys) + 150; y < Math.max(...ys); y += 150) {
      const p = { x, y }; if (!G.pointInPoly(p, r.pts)) continue; const cl = Math.min(clearance(p), 900); const sc = cl - 0.25 * G.dist(p, c); if (cl > RAD + 40 && (!best || sc > best.sc)) best = { p, sc };
    }
    const p = best ? best.p : c;
    // regarder vers la plus grande fenêtre, sinon vers le centre de la pièce
    let tgt = null, bw = 0; for (const o of r.openings || []) { const g = App.ops.geo(r, o); if (g && !App.ops.twin(r, o) && g.w > bw) { bw = g.w; tgt = g.mid; } }
    if (!tgt || G.dist(tgt, p) < 400) { let far = 0; for (const q of r.pts) { const d = G.dist(q, p); if (d > far) { far = d; tgt = G.lerp(p, q, 0.7); } } }
    st.pos = { x: p.x, y: p.y }; const d = G.sub(tgt, p); st.yaw = Math.atan2(-d.x, d.y); st.pitch = -0.05; st.eye = Math.min(st.eyeH, ceilingAt(st.pos) - 140);
  };

  /* ---------- trame : 8 × 8 de Bayer, encre / papier / accent ---------- */
  const bayer = () => { let m = [[0]]; while (m.length < 8) { const k = m.length, M2 = [[0, 2], [3, 1]], nm = []; for (let y = 0; y < 2 * k; y++) { nm.push([]); for (let x = 0; x < 2 * k; x++) nm[y].push(4 * m[y % k][x % k] + M2[Math.floor(y / k)][Math.floor(x / k)]); } m = nm; } return m; };
  const css = (v) => { const e = document.createElement('i'); e.style.color = `var(${v})`; st.el.appendChild(e); const c = getComputedStyle(e).color; e.remove(); const m = (c.match(/[\d.]+/g) || [0, 0, 0]).map(Number); const sc = /color\(/.test(c) ? 1 : 1 / 255; return new T.Vector3(m[0] * sc, m[1] * sc, m[2] * sc); };
  const POST_V = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
  const POST_F = `uniform sampler2D tScene; uniform sampler2D tBayer; uniform vec3 uInk; uniform vec3 uPaper; uniform vec3 uAcc; varying vec2 vUv;
    void main(){
      vec3 c = texture2D(tScene, vUv).rgb;
      float acc = (c.g < 0.004 && c.r > 0.02) ? 1.0 : 0.0;
      float t = texture2D(tBayer, gl_FragCoord.xy / 8.0).r;
      if (acc > 0.5) { float dens = clamp(1.18 - c.r * 0.78, 0.25, 0.95); gl_FragColor = vec4(t < dens ? uAcc : uPaper, 1.0); return; }
      float l = clamp((c.r - 0.08) / 0.86, 0.0, 1.0);
      gl_FragColor = vec4(l < t ? uInk : uPaper, 1.0);
    }`;

  /* ---------- mode Rendu : occlusion ambiante en demi-résolution (positions et normales tirées de la profondeur) ---------- */
  const AO_N = 12;
  const AO_F = `precision highp sampler2D; uniform sampler2D tDepth; uniform sampler2D tNorm; uniform mat4 uProj; uniform mat4 uInvProj; uniform vec3 uK[${AO_N}]; uniform float uRad; varying vec2 vUv;
    vec3 vpos(vec2 uv){ float d = texture2D(tDepth, uv).x; vec4 v = uInvProj * vec4(uv * 2.0 - 1.0, d * 2.0 - 1.0, 1.0); return v.xyz / v.w; }
    void main(){
      if (texture2D(tDepth, vUv).x >= 0.99999) { gl_FragColor = vec4(1.0); return; }
      vec3 P = vpos(vUv), N = normalize(texture2D(tNorm, vUv).xyz * 2.0 - 1.0); // normales d'une passe dédiée : la profondeur seule les fausse (plafonds rayés)
      vec2 cc = mod(floor(gl_FragCoord.xy), 4.0); // rotation tramée 4 × 4 (Bayer) : le flou 4 × 4 de la composition l'efface sans motif
      float bb = mod(cc.x, 2.0) * 2.0 + mod(cc.y, 2.0) * 3.0 - 4.0 * mod(cc.x, 2.0) * mod(cc.y, 2.0) + mod(floor(cc.x / 2.0), 2.0) * 0.5 + mod(floor(cc.y / 2.0), 2.0) * 0.75 - mod(floor(cc.x / 2.0), 2.0) * mod(floor(cc.y / 2.0), 2.0);
      float a = 6.2831853 * (bb + 0.5) / 4.0;
      vec3 r = vec3(cos(a), sin(a), 0.0), Tg = normalize(r - N * dot(r, N)), Bt = cross(N, Tg); mat3 M = mat3(Tg, Bt, N);
      float occ = 0.0;
      for (int i = 0; i < ${AO_N}; i++) {
        vec3 Q = P + M * uK[i] * uRad; vec4 o = uProj * vec4(Q, 1.0); vec2 suv = o.xy / o.w * 0.5 + 0.5;
        float sz = vpos(suv).z; occ += (sz >= Q.z + 0.015 + 0.004 * abs(P.z) ? 1.0 : 0.0) * smoothstep(0.0, 1.0, uRad / max(0.001, abs(P.z - sz)));
      }
      gl_FragColor = vec4(vec3(1.0 - occ / float(${AO_N})), 1.0);
    }`;
  const COMP_F = `precision highp sampler2D; uniform sampler2D tColor; uniform sampler2D tAO; uniform sampler2D tDepth; uniform vec2 uPx; uniform vec2 uAOpx; uniform float uNear; uniform float uFar; uniform float uAOk; uniform float uHasAO; varying vec2 vUv;
    float vz(vec2 uv){ float z = texture2D(tDepth, uv).x * 2.0 - 1.0; return 2.0 * uNear * uFar / (uFar + uNear - z * (uFar - uNear)); }
    vec3 fxaa(vec2 uv){
      vec3 nw = texture2D(tColor, uv + vec2(-1.0, -1.0) * uPx).rgb, ne = texture2D(tColor, uv + vec2(1.0, -1.0) * uPx).rgb, sw = texture2D(tColor, uv + vec2(-1.0, 1.0) * uPx).rgb, se = texture2D(tColor, uv + vec2(1.0, 1.0) * uPx).rgb, m = texture2D(tColor, uv).rgb;
      vec3 L = vec3(0.299, 0.587, 0.114); float a = dot(nw, L), b = dot(ne, L), c = dot(sw, L), d = dot(se, L), e = dot(m, L);
      float lo = min(e, min(min(a, b), min(c, d))), hi = max(e, max(max(a, b), max(c, d)));
      vec2 dir = vec2(-((a + b) - (c + d)), (a + c) - (b + d)); float red = max((a + b + c + d) * 0.03125, 0.0078125);
      dir = clamp(dir / (min(abs(dir.x), abs(dir.y)) + red), -8.0, 8.0) * uPx;
      vec3 A = 0.5 * (texture2D(tColor, uv - dir / 6.0).rgb + texture2D(tColor, uv + dir / 6.0).rgb);
      vec3 B = A * 0.5 + 0.25 * (texture2D(tColor, uv - dir * 0.5).rgb + texture2D(tColor, uv + dir * 0.5).rgb);
      float lb = dot(B, L); return (lb < lo || lb > hi) ? A : B;
    }
    void main(){
      vec3 c = pow(fxaa(vUv), vec3(2.2)); float ao = 1.0;
      if (uHasAO > 0.5) { float z0 = vz(vUv), s = 0.0, w = 0.0;
        for (int x = -2; x <= 1; x++) for (int y = -2; y <= 1; y++) { vec2 uv = vUv + (vec2(float(x), float(y)) + 0.5) * uAOpx; float wi = 1.0 - smoothstep(0.02, 0.07, abs(vz(uv) - z0) / z0); s += texture2D(tAO, uv).r * wi; w += wi; }
        ao = w > 0.0 ? s / w : 1.0; }
      c *= mix(1.0, ao, uAOk); vec2 q = vUv - 0.5; c *= 1.0 - 0.28 * dot(q, q) * 1.6;
      float n = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - 0.5; // grain d'un demi-niveau : pas de paliers dans les dégradés
      gl_FragColor = vec4(pow(c, vec3(1.0 / 2.2)) + n / 255.0, 1.0);
    }`;
  const aoKernel = () => { const o = []; for (let i = 0; i < AO_N; i++) { const v = new T.Vector3(rnd(i * 1.7 + 0.3) * 2 - 1, rnd(i * 2.9 + 1.1) * 2 - 1, 0.35 + rnd(i * 4.3 + 2.7) * 0.65).normalize(); const t = (i + 1) / AO_N; o.push(v.multiplyScalar(0.25 + 0.75 * t * t)); } return o; };
  const ensureR = () => {
    if (st.rtR) return; const R = st.R;
    st.aoOK = !!(R.capabilities.isWebGL2 || R.extensions.get('WEBGL_depth_texture'));
    st.rtR = new T.WebGLRenderTarget(4, 4, { minFilter: T.LinearFilter, magFilter: T.LinearFilter, depthBuffer: true }); st.rtR.texture.encoding = T.sRGBEncoding;
    if (st.aoOK) { st.rtR.depthTexture = new T.DepthTexture(4, 4); st.rtR.depthTexture.type = T.UnsignedIntType; }
    st.rtAO = new T.WebGLRenderTarget(4, 4, { minFilter: T.LinearFilter, magFilter: T.LinearFilter, depthBuffer: false });
    st.rtN = new T.WebGLRenderTarget(4, 4, { minFilter: T.NearestFilter, magFilter: T.NearestFilter, depthBuffer: true }); st.normMat = new T.MeshNormalMaterial();
    const dep = st.aoOK ? st.rtR.depthTexture : st.rtR.texture;
    st.aoMat = new T.ShaderMaterial({ vertexShader: POST_V, fragmentShader: AO_F, depthTest: false, depthWrite: false, uniforms: { tDepth: { value: dep }, uProj: { value: new T.Matrix4() }, uInvProj: { value: new T.Matrix4() }, tNorm: { value: st.rtN.texture }, uK: { value: aoKernel() }, uRad: { value: 0.42 } } });
    st.compMat = new T.ShaderMaterial({ vertexShader: POST_V, fragmentShader: COMP_F, depthTest: false, depthWrite: false, uniforms: { tColor: { value: st.rtR.texture }, tAO: { value: st.rtAO.texture }, tDepth: { value: dep }, uPx: { value: new T.Vector2() }, uAOpx: { value: new T.Vector2() }, uNear: { value: 0.05 }, uFar: { value: 300 }, uAOk: { value: 0.95 }, uHasAO: { value: st.aoOK ? 1 : 0 } } });
  };
  /* une image : trame encre / papier, ou rendu couleur (scène → occlusion → composition), vers l'écran ou vers une cible (photo) */
  const renderFrame = (target = null) => {
    const R = st.R;
    if (st.mode !== 'rendu') { R.setRenderTarget(st.rt); R.render(st.scene, st.cam); st.quad.material = st.post; R.setRenderTarget(target); R.render(st.pScene, st.pCam); return; }
    R.setRenderTarget(st.rtR); R.render(st.scene, st.cam);
    if (st.aoOK) { // passe des normales (sans ciel ni traits), puis occlusion en demi-résolution
      const bg = st.scene.background, lv = st.lines ? st.lines.visible : false; st.scene.background = null; st.scene.overrideMaterial = st.normMat; if (st.lines) st.lines.visible = false; for (const H of st.haloMeshes || []) H.me.visible = false;
      R.setRenderTarget(st.rtN); R.setClearColor(0x8080ff, 1); R.clear(); R.render(st.scene, st.cam); R.setClearColor(0xffffff, 1);
      st.scene.overrideMaterial = null; st.scene.background = bg; if (st.lines) st.lines.visible = lv; for (const H of st.haloMeshes || []) H.me.visible = true;
      const u = st.aoMat.uniforms; u.uProj.value.copy(st.cam.projectionMatrix); u.uInvProj.value.copy(st.cam.projectionMatrixInverse); st.quad.material = st.aoMat; R.setRenderTarget(st.rtAO); R.render(st.pScene, st.pCam); }
    const c = st.compMat.uniforms; c.uNear.value = st.cam.near; c.uFar.value = st.cam.far; c.uPx.value.set(1 / st.rtR.width, 1 / st.rtR.height); c.uAOpx.value.set(1 / st.rtAO.width, 1 / st.rtAO.height);
    st.quad.material = st.compMat; R.setRenderTarget(target); R.render(st.pScene, st.pCam);
  };
  /* caméra : position, visée ; « verticales droites » : visée horizontale et image décentrée (comme un objectif à bascule) */
  const setCam = () => {
    const c = st.cam; c.position.set(st.pos.x / 1000, st.eye / 1000, -st.pos.y / 1000);
    if (st.vert) { const p = Math.max(-0.7, Math.min(0.7, st.pitch)), t = Math.tan(p) / Math.tan((c.fov * Math.PI) / 360), H = 1000, W = H * c.aspect; c.rotation.set(0, st.yaw, 0); c.setViewOffset(W, H, 0, (-t * H) / 2, W, H); }
    else { if (c.view && c.view.enabled) c.clearViewOffset(); c.rotation.set(st.pitch, st.yaw, 0); }
    c.updateMatrixWorld();
  };
  const vfov = (w, h) => (2 * Math.atan((w < h ? 18 : 12) / st.focal) * 180) / Math.PI; // focale « plein format » : 24 × 36 mm
  const hfovDeg = () => Math.round((2 * Math.atan(18 / st.focal) * 180) / Math.PI);
  const applyFov = () => { st.cam.fov = vfov(window.innerWidth, window.innerHeight); st.cam.updateProjectionMatrix(); st.dirty = true; };
  /* lumières et rendu selon le mode */
  const applyLook = () => {
    const R = st.R, rd = st.mode === 'rendu';
    R.toneMapping = rd ? T.ACESFilmicToneMapping : T.NoToneMapping; R.toneMappingExposure = rd ? Math.pow(2, st.expo) : 1;
    R.shadowMap.type = rd ? T.PCFSoftShadowMap : T.PCFShadowMap; R.shadowMap.needsUpdate = true;
    st.amb.intensity = rd ? 0.05 : 0.62; st.hemi.intensity = rd ? 0.16 : 0.22; st.hemi.color.set(rd ? 0xdfe8f2 : 0xffffff); st.hemi.groundColor.set(rd ? 0xd9ccb8 : 0xbbbbbb);
    st.sun.intensity = rd ? 2.7 : 1.0; st.sun.shadow.bias = rd ? -0.0002 : -0.0004; st.sun.shadow.normalBias = rd ? 0.012 : 0.02; st.sun.color.set(rd ? 0xfff0dc : 0xffffff); st.fill.intensity = rd ? 0 : 0.24;
    st.scene.environment = rd ? envMap() : null; st.scene.background = rd ? skyTex() : null; st.cam.near = rd ? 0.1 : 0.05; st.cam.updateProjectionMatrix();
    st.el.classList.toggle('rendu', rd); st.el.querySelectorAll('[data-f=mode]').forEach((b) => b.setAttribute('aria-pressed', rd));
    levels(); st.dirty = true;
  };
  const PREF = 'calepin:fps';
  const savePrefs = () => { try { localStorage.setItem(PREF, JSON.stringify({ mode: st.mode, focal: st.focal, eyeH: st.eyeH, vert: st.vert, expo: st.expo, edges: st.edges, day: st.day })); } catch (e) { /* stockage plein ou interdit */ } };
  const loadPrefs = () => { try { return JSON.parse(localStorage.getItem(PREF) || '{}') || {}; } catch (e) { return {}; } };
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  /* ---------- ouverture / fermeture ---------- */
  V.open = async (opts = {}) => {
    if (st) return;
    const host = document.createElement('div'); host.className = 'fps'; host.innerHTML = `<canvas class="view"></canvas><div class="fps-load">Préparation de la visite…</div>`;
    document.body.appendChild(host);
    try { T = await load(); }
    catch (e) { host.remove(); App.toast && App.toast('Impossible de charger le moteur 3D. Vérifiez la connexion.'); return; }
    let R; try { R = new T.WebGLRenderer({ canvas: host.querySelector('canvas'), antialias: false, powerPreference: 'high-performance' }); }
    catch (e) { host.remove(); App.toast && App.toast(V.lostOnce ? 'La 3D est bloquée après une saturation de la mémoire graphique : rechargez la page pour la réactiver.' : 'La 3D n\'est pas disponible sur cet appareil.'); return; }
    host.querySelector('canvas').addEventListener('webglcontextlost', (e) => { e.preventDefault(); V.lostOnce = true; if (st) { App.toast && App.toast('La 3D a perdu la main (mémoire graphique saturée). Fermez la visite ; si elle ne revient pas, rechargez la page.'); } });
    st = { el: host, R, keys: {}, sunStep: 0, sunBase: null, scale: 1, dirty: true, fid: opts.floor || S.p.floorId, ptr: new Map() };
    const pf = loadPrefs(); st.mode = pf.mode === 'rendu' ? 'rendu' : 'trait'; st.focal = clamp(+pf.focal || 20, 12, 50); st.eyeH = clamp(+pf.eyeH || EYE, 800, 2000); st.vert = !!pf.vert; st.expo = clamp(+pf.expo || 0, -1.5, 1.5); st.edges = pf.edges !== false; st.day = pf.day == null ? 1 : clamp(+pf.day, 0, 1); st.lampLive = {};
    R.shadowMap.enabled = true; R.shadowMap.type = T.PCFShadowMap; R.shadowMap.autoUpdate = false; R.setClearColor(0xffffff, 1);
    st.col = { wall: [0.97, 0.97, 0.97], ceil: [0.96, 0.96, 0.96], fp: [0.86, 0.86, 0.86], well: [0.8, 0.8, 0.8], furn: [0.97, 0.97, 0.97], stair: [0.95, 0.95, 0.95], sill: [0.93, 0.93, 0.93], floor: [0.9, 0.9, 0.9], ground: [0.9, 0.9, 0.9], acc: [0.9, 0, 0] };
    st.scene = new T.Scene(); st.cam = new T.PerspectiveCamera(70, 1, 0.05, 300); st.cam.rotation.order = 'YXZ';
    st.amb = new T.AmbientLight(0xffffff, 0.62); st.hemi = new T.HemisphereLight(0xffffff, 0xbbbbbb, 0.22); st.scene.add(st.amb, st.hemi);
    const sun = new T.DirectionalLight(0xffffff, 1.0); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.02; st.scene.add(sun, sun.target); st.sun = sun;
    st.fill = new T.DirectionalLight(0xffffff, 0.24); st.scene.add(st.fill, st.fill.target);
    // passe de trame
    const bm = bayer(), data = new Uint8Array(256); for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { const v = Math.round(((bm[y][x] + 0.5) / 64) * 255); data.set([v, v, v, 255], (y * 8 + x) * 4); }
    const bt = new T.DataTexture(data, 8, 8, T.RGBAFormat); bt.wrapS = bt.wrapT = T.RepeatWrapping; bt.minFilter = bt.magFilter = T.NearestFilter; bt.needsUpdate = true;
    st.rt = new T.WebGLRenderTarget(4, 4, { minFilter: T.NearestFilter, magFilter: T.NearestFilter, depthBuffer: true });
    st.post = new T.ShaderMaterial({ vertexShader: POST_V, fragmentShader: POST_F, depthTest: false, depthWrite: false, uniforms: { tScene: { value: st.rt.texture }, tBayer: { value: bt }, uInk: { value: css('--ink') }, uPaper: { value: css('--paper') }, uAcc: { value: css('--red') } } });
    st.pScene = new T.Scene(); st.pCam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1); st.quad = new T.Mesh(new T.PlaneGeometry(2, 2), st.post); st.pScene.add(st.quad);
    hud(); applyLook(); setFloor(st.fid, opts.room);
    window.addEventListener('resize', resize); window.addEventListener('keydown', onKey); window.addEventListener('keyup', onKey); window.addEventListener('blur', clearKeys);
    resize(); st.raf = requestAnimationFrame(tick);
  };
  V.close = () => {
    if (!st) return; cancelAnimationFrame(st.raf);
    window.removeEventListener('resize', resize); window.removeEventListener('keydown', onKey); window.removeEventListener('keyup', onKey); window.removeEventListener('blur', clearKeys);
    dispose(); st.rt.dispose(); for (const k of ['rtR', 'rtAO', 'rtN', 'envRT', 'normMat']) if (st[k]) st[k].dispose(); if (st.rtR && st.rtR.depthTexture) st.rtR.depthTexture.dispose(); if (st.sky) st.sky.dispose(); if (st.shotUrl) URL.revokeObjectURL(st.shotUrl); if (st.aiUrl) URL.revokeObjectURL(st.aiUrl); st.R.dispose(); if (st.R.forceContextLoss) st.R.forceContextLoss(); st.el.remove(); st = null;
  };
  V.active = () => !!st;
  V.debug = () => st;

  const dispose = () => { if (!st.grp) return; st.grp.traverse((o) => { if (o.geometry) o.geometry.dispose(); if (o.material) { if (o.material.map) o.material.map.dispose(); o.material.dispose(); } }); st.scene.remove(st.grp); st.grp = null; };
  const setFloor = (fid, roomId, at) => {
    const prev = st.pos ? Object.assign({}, st.pos) : null; st.fid = fid; dispose(); st.sunBase = null;
    if (!build()) { st.rooms = []; st.segs = []; label(); App.toast && App.toast('Aucune pièce à visiter sur cet étage.'); return; }
    const sel = roomId ? st.rooms.find((r) => r.id === roomId) : null;
    const keep = !sel && prev && walkable(prev) && clearance(prev) > RAD ? prev : null;
    if (at) { st.pos = at; st.eye = Math.min(st.eyeH, ceilingAt(at) - 140); }
    else if (keep) { st.pos = keep; st.eye = Math.min(st.eyeH, ceilingAt(keep) - 140); }
    else spawnIn(sel || st.rooms.slice().sort((a, b) => Math.abs(G.area(b.pts)) - Math.abs(G.area(a.pts)))[0]);
    st.el.querySelectorAll('[data-fl]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.fl === fid));
    const ld = st.el.querySelector('.fps-load'); if (ld) ld.remove();
    label(); st.dirty = true;
  };

  /* ---------- interface ---------- */
  const hud = () => {
    const touch = matchMedia('(pointer:coarse)').matches; const fl = S.p.floors.slice().sort((a, b) => (b.level ?? 0) - (a.level ?? 0));
    st.el.insertAdjacentHTML('beforeend', `
      <div class="fps-tl"><button class="fps-x" data-f="close" aria-label="Quitter la visite">✕</button><div class="fps-room"><b></b></div></div>
      <div class="fps-tr"><canvas class="fps-map" aria-label="Plan de situation"></canvas></div>
      <div class="fps-br">${fl.length > 1 || App.ext ? `<div class="fps-seg">${fl.length > 1 ? fl.map((f) => `<button data-fl="${f.id}">${App.esc ? App.esc(f.name) : f.name}</button>`).join('') : ''}${App.ext ? '<button data-f="out" title="Sortir devant la maison">Dehors</button>' : ''}</div>` : ''}
        <div class="fps-seg"><button data-f="sun">Soleil</button><button data-f="grain" aria-pressed="false">Gros grain</button></div>
        <div class="fps-seg"><button data-f="mode" aria-pressed="false" title="Couleurs, ombres douces, lumière du jour">Rendu</button><button data-f="panel" aria-expanded="false">Réglages</button><button data-f="lights" aria-expanded="false" title="Luminaires et moment de la journée">Lumières</button><button data-f="shot" title="Image haute définition à enregistrer">Photo</button></div></div>
      <div class="fps-panel" hidden></div>
      <div class="fps-hint">${touch ? 'Pouce gauche : marcher · glisser à droite : regarder · toucher une porte : l\'ouvrir ou la fermer' : 'ZQSD ou flèches : marcher · glisser : regarder · Maj : presser le pas · clic sur une porte : l\'ouvrir ou la fermer'}</div>
      <div class="fps-joy"><i></i></div>`);
    st.el.addEventListener('click', (e) => {
      const b = e.target.closest('button'); if (!b) return; const f = b.dataset.f, v = b.dataset.v;
      if (b.dataset.fl) { setFloor(b.dataset.fl); return; }
      if (f === 'close') V.close();
      else if (f === 'out') goOutside();
      else if (f === 'xset') { const k = b.dataset.k; App.ext.set(k, k === 'croupe' ? (v ? v.split(',') : []) : v); rebuild(); refreshPanel(); }
      else if (f === 'sun') { st.sunStep = (st.sunStep + 1) % 8; placeSun(); }
      else if (f === 'grain') { st.scale = st.scale === 1 ? 0.5 : 1; b.setAttribute('aria-pressed', st.scale < 1); resize(); }
      else if (f === 'mode') setMode(st.mode === 'rendu' ? 'trait' : 'rendu');
      else if (f === 'panel') togglePanel(null, 'vue');
      else if (f === 'lights') togglePanel(null, 'lum');
      else if (f === 'day') { st.day = clamp(+v / 100, 0, 1); levels(); savePrefs(); refreshPanel(); }
      else if (f === 'allon' || f === 'alloff') { const ids = st.lumList.filter((id) => App.byId(id)); for (const id of ids) st.lampLive[id] = Object.assign({}, lampQ(id), { on: f === 'allon' }); applyLamps(); persistLamps(ids); refreshPanel(); }
      else if (f === 'shot') takeShot();
      else if (f === 'save') saveShot();
      else if (f === 'prompt') copyPrompt();
      else if (f === 'shotx') closeShot();
      else if (f === 'ai') aiRender();
      else if (f === 'key') keyForm(true);
      else if (f === 'keysave') keySave();
      else if (f === 'keydel') keyDel();
      else if (f === 'keyx') keyForm(false);
      else if (f === 'vcap') shotView('cap');
      else if (f === 'vai') shotView('ai');
      else if (f === 'focal') { st.focal = +v; savePrefs(); applyFov(); syncPanel(); }
      else if (f === 'eye') { st.eyeH = +v * 10; savePrefs(); st.dirty = true; syncPanel(); }
      else if (f === 'paint') setPaint(v);
      else if (f === 'wood') setWood(v);
    });
    st.el.addEventListener('input', (e) => {
      const t = e.target;
      if (t.dataset && (t.dataset.lk || t.dataset.li)) { // réglage d'un luminaire : effet immédiat, enregistré au lâcher
        const id = t.dataset.lk || t.dataset.li, q = Object.assign({}, lampQ(id)); if (t.dataset.lk) q.k = clamp(+t.value, 2200, 6500); else q.i = clamp(+t.value, 1, 100); st.lampLive[id] = q; applyLamps();
        const o = panelEl().querySelector(`[data-o="${t.dataset.lk ? 'k' : 'i'}-${id}"]`); if (o) o.textContent = t.dataset.lk ? `${q.k} K · ${kName(q.k)}` : `${q.i} %`; return;
      }
      const r = t.dataset && t.dataset.r; if (!r) return;
      if (r === 'day') { st.day = clamp(+t.value / 100, 0, 1); levels(); const o = panelEl().querySelector('[data-o=day]'); if (o) o.textContent = dayLabel(Math.round(st.day * 100)); panelEl().querySelectorAll('[data-f=day]').forEach((b) => b.setAttribute('aria-pressed', +b.dataset.v === Math.round(st.day * 100))); clearTimeout(st.prefT); st.prefT = setTimeout(savePrefs, 400); return; }
      if (r === 'focal') { st.focal = clamp(+t.value, 12, 50); applyFov(); }
      else if (r === 'eye') { st.eyeH = clamp(+t.value * 10, 800, 2000); st.dirty = true; }
      else if (r === 'expo') { st.expo = clamp(+t.value, -1.5, 1.5); st.R.toneMappingExposure = Math.pow(2, st.expo); st.dirty = true; }
      else return;
      syncPanel(); clearTimeout(st.prefT); st.prefT = setTimeout(savePrefs, 400);
    });
    st.el.addEventListener('change', (e) => {
      const t = e.target; if (t.dataset.r === 'paint') { setPaint(t.value); return; }
      if (t.dataset.lon) { const id = t.dataset.lon; st.lampLive[id] = Object.assign({}, lampQ(id), { on: t.checked }); applyLamps(); persistLamps([id]); panelEl().querySelectorAll(`[data-lon="${id}"]`).forEach((x) => { x.checked = t.checked; }); return; }
      if (t.dataset.lk || t.dataset.li) { persistLamps([t.dataset.lk || t.dataset.li]); return; }
      if (t.dataset.x) { const v = parseFloat(String(t.value).replace(',', '.')); if (isFinite(v)) { App.ext.set(t.dataset.x, Math.max(+t.min, Math.min(+t.max, v))); rebuild(); refreshPanel(); } return; }
      if (t.dataset.k === 'site') { App.ext.set('site', t.checked); rebuild(); refreshPanel(); return; }
      if (t.dataset.k === 'ext') { App.ext.set('on', t.checked); const p = st.pos; rebuild(); if (!t.checked && p && !walkable(p)) setFloor(st.fid); refreshPanel(); return; }
      if (t.dataset.k === 'vert') { st.vert = t.checked; st.dirty = true; savePrefs(); }
      else if (t.dataset.k === 'edges') { st.edges = t.checked; if (st.lines) st.lines.visible = st.mode !== 'rendu' || st.edges; for (const l of st.leafLines || []) l.visible = st.lines ? st.lines.visible : true; st.dirty = true; savePrefs(); }
    });
    const cv = st.el.querySelector('canvas.view');
    cv.addEventListener('pointerdown', onDown); cv.addEventListener('pointermove', onMove); cv.addEventListener('pointerup', onUp); cv.addEventListener('pointercancel', onUp); cv.addEventListener('lostpointercapture', onUp);
    cv.addEventListener('contextmenu', (e) => e.preventDefault());
    const mp = st.el.querySelector('.fps-map'); mp.addEventListener('pointerdown', (e) => { e.preventDefault(); const p = mapToWorld(e); if (p && walkable(p) && clearance(p) > RAD + 20) { st.pos = p; st.dirty = true; label(); } });
    setTimeout(() => { const h = st && st.el.querySelector('.fps-hint'); if (h) h.style.opacity = '0'; }, 6000);
  };
  /* ---------- réglages : vue (focale, hauteur, verticales) et rendu (exposition, arêtes, peinture, parquet) ---------- */
  const esc = (t) => (App.esc ? App.esc(t) : String(t));
  const panelHTML = () => {
    const rd = st.mode === 'rendu', r = st.pos && roomAt(st.pos), ph = paintHex(r).toLowerCase(), wd = V.wood().toLowerCase(), eye = Math.round(st.eyeH / 10);
    const chip = (f, v, l, on) => `<button data-f="${f}" data-v="${v}" aria-pressed="${!!on}">${l}</button>`, sw = (f, n, h, on) => `<button data-f="${f}" data-v="${h}" title="${n}" aria-label="${n}" aria-pressed="${!!on}" style="background:${h}"></button>`;
    return `<div class="fps-ph"><b>Réglages de la vue</b><button data-f="panel" aria-label="Fermer les réglages">✕</button></div>
      <label class="fps-lab" for="fps-focal">Focale <output data-o="focal">${Math.round(st.focal)} mm · ${hfovDeg()}°</output></label>
      <input id="fps-focal" type="range" min="12" max="50" step="1" value="${Math.round(st.focal)}" data-r="focal">
      <div class="fps-chips">${[14, 18, 20, 24, 28, 35].map((v) => chip('focal', v, v + ' mm', Math.round(st.focal) === v)).join('')}</div>
      <label class="fps-lab" for="fps-eye">Hauteur des yeux <output data-o="eye">${eye} cm</output></label>
      <input id="fps-eye" type="range" min="80" max="200" step="1" value="${eye}" data-r="eye">
      <div class="fps-chips">${[[115, 'Assis'], [162, 'Debout'], [180, 'Haut']].map(([v, l]) => chip('eye', v, l, eye === v)).join('')}</div>
      <label class="fps-chk"><input type="checkbox" data-k="vert"${st.vert ? ' checked' : ''}> Verticales droites <small>cadrage d'architecte</small></label>
      ${rd ? `<label class="fps-lab" for="fps-expo">Exposition <output data-o="expo">${st.expo > 0 ? '+' : ''}${st.expo.toFixed(1).replace('.', ',')}</output></label>
      <input id="fps-expo" type="range" min="-1.5" max="1.5" step="0.1" value="${st.expo}" data-r="expo">
      <label class="fps-chk"><input type="checkbox" data-k="edges"${st.edges ? ' checked' : ''}> Arêtes au crayon</label>
      <h4>Murs${r ? ' · ' + esc(r.name || 'pièce') : ''}</h4>
      ${r ? `<div class="fps-sw">${V.PAINTS.map(([n, h]) => sw('paint', n, h, ph === h)).join('')}<label class="fps-pick" title="Autre couleur"><input type="color" data-r="paint" value="${ph}" aria-label="Autre couleur"><span>+</span></label></div><p class="fps-note">${esc(nameOf(V.PAINTS, ph) || 'Couleur libre')} · ${ph}</p>` : `<p class="fps-note">Placez-vous dans une pièce pour choisir sa peinture.</p>`}
      <h4>Parquet</h4><div class="fps-sw">${V.WOODS.map(([n, h]) => sw('wood', n, h, wd === h)).join('')}</div><p class="fps-note">${esc(nameOf(V.WOODS, wd) || 'Teinte libre')} · lames du calepinage</p>` : `<p class="fps-note">Le mode Rendu ajoute les couleurs des murs, le parquet, les ombres douces et l'exposition.</p>`}${extHTML()}`;
  };
  /* maison vue de dehors : murs de façade, terrain, toiture (App.ext) */
  const extHTML = () => {
    const X = App.ext; if (!X) return ''; const c = X.cfg(), R = c.on ? X.roof(st.fid) : null, num = (k, l, u, min, max) => `<label class="fps-num"><span>${l}</span><input type="number" inputmode="decimal" data-x="${k}" value="${c[k]}" min="${min}" max="${max}"><em>${u}</em></label>`;
    const ends = R ? [R.ends.x0, R.ends.x1] : ['ouest', 'est'], cr = c.croupe || [];
    return `<h4>Maison vue de dehors</h4><label class="fps-chk"><input type="checkbox" data-k="ext"${c.on ? ' checked' : ''}> Murs extérieurs, toit et terrain</label>
      ${c.on ? `<div class="fps-nums">${num('tUp', 'Murs de façade', 'cm', 10, 80)}${num('tDown', 'Murs du sous-sol', 'cm', 10, 80)}${num('ground', 'Terrain sous le rez, ouest', 'cm', -100, 300)}${num('groundE', 'Terrain sous le rez, est', 'cm', -100, 300)}${num('pitch', 'Pente du toit', '°', 15, 60)}${num('knee', 'Pied-droit (étage)', 'cm', 0, 250)}${num('over', 'Débord d\'égout', 'cm', 0, 120)}</div>
      <p class="fps-lab">Demi-croupe</p><div class="fps-chips">${chipX('croupe', '', 'Aucune', !cr.length)}${ends.map((e) => chipX('croupe', e, 'Côté ' + e, cr.includes(e) && cr.length === 1)).join('')}${chipX('croupe', ends.join(','), 'Des deux côtés', ends.every((e) => cr.includes(e)))}</div>
      ${cr.length ? num('croupeH', 'Départ de la croupe', 'cm', 50, 600) : ''}
      <label class="fps-chk"><input type="checkbox" data-k="site"${c.site !== false ? ' checked' : ''}> Abords du plan de masse <small>rampe, murets, allée, rue</small></label>
      ${c.site !== false ? `<div class="fps-nums">${num('rampL', 'Rampe de garage, longueur', 'cm', 200, 2000)}${num('rampW', 'Rampe de garage, largeur', 'cm', 250, 800)}${num('pathW', 'Allée de l\'entrée', 'cm', 60, 300)}</div>` : ''}
      <p class="fps-note">Cotes par défaut tirées des plans : murs 20 + isolant = 38 cm, charpente 45°, pied-droit 1,43 m, débord 50 cm. Les portes sur le dehors s'ouvrent : on peut sortir, ou toucher « Dehors ».</p>` : ''}`;
  };
  const chipX = (k, v, l, on) => `<button data-f="xset" data-k="${k}" data-v="${v}" aria-pressed="${!!on}">${l}</button>`;
  const kName = (k) => (k <= 2900 ? 'chaud' : k <= 3500 ? 'blanc chaud' : k <= 4500 ? 'neutre' : 'froid');
  const kLum = (k) => (k <= 2900 ? 'chaude' : k <= 3500 ? 'blanc chaud' : k <= 4500 ? 'neutre' : 'froide'); /* accordé à « lumière » */
  const dayLabel = (v) => `${v} % · ${v >= 75 ? 'plein jour' : v >= 35 ? 'fin de journée' : v >= 8 ? 'soirée' : 'nuit'}`;
  const lightsHTML = () => {
    const rd = st.mode === 'rendu', r = st.pos && roomAt(st.pos), dv = Math.round(st.day * 100), chip = (f, v, l, on) => `<button data-f="${f}" data-v="${v}" aria-pressed="${!!on}">${l}</button>`;
    const items = (st.lumList || []).map((id) => App.byId(id)).filter(Boolean).map((s) => ({ s, room: st.rooms.find((x) => G.pointInPoly(G.centroid(s.pts), x.pts)) }));
    const here = items.filter((x) => r && x.room && x.room.id === r.id), other = items.filter((x) => !here.includes(x));
    const row = ({ s }) => { const q = lampQ(s.id); return `<div class="fps-lamp"><label class="fps-chk"><input type="checkbox" data-lon="${s.id}"${q.on ? ' checked' : ''}> ${esc(s.name || 'Luminaire')}</label>
      <label class="fps-lab">Chaleur <output data-o="k-${s.id}">${q.k} K · ${kName(q.k)}</output></label><input class="fps-k" type="range" min="2200" max="6500" step="100" value="${q.k}" data-lk="${s.id}" aria-label="Chaleur">
      <label class="fps-lab">Intensité <output data-o="i-${s.id}">${q.i} %</output></label><input type="range" min="1" max="100" step="1" value="${q.i}" data-li="${s.id}" aria-label="Intensité"></div>`; };
    return `<div class="fps-ph"><b>Lumières</b><button data-f="lights" aria-label="Fermer">✕</button></div>
      ${rd ? '' : `<p class="fps-note">Les lumières et le moment de la journée se voient en mode Rendu.</p><div class="fps-chips"><button data-f="mode">Passer en Rendu</button></div>`}
      <label class="fps-lab" for="fps-day">Lumière du jour <output data-o="day">${dayLabel(dv)}</output></label>
      <input id="fps-day" type="range" min="0" max="100" step="1" value="${dv}" data-r="day">
      <div class="fps-chips">${[[100, 'Jour'], [45, 'Fin de journée'], [15, 'Soirée'], [0, 'Nuit']].map(([v, l]) => chip('day', v, l, dv === v)).join('')}</div>
      <h4>${r ? esc(r.name || 'Cette pièce') : 'Ici'}</h4>
      ${here.length ? here.map(row).join('') : `<p class="fps-note">Aucun luminaire dans cette pièce. Ajoutez-en depuis Mobilier › Luminaires (plafonniers, appliques, suspension).</p>`}
      ${other.length ? `<h4>Ailleurs à cet étage</h4>${other.map(({ s, room }) => `<label class="fps-chk"><input type="checkbox" data-lon="${s.id}"${lampQ(s.id).on ? ' checked' : ''}> ${esc(s.name || 'Luminaire')} <small>${esc(room ? room.name || '' : '')}</small></label>`).join('')}` : ''}
      ${items.length ? `<div class="fps-chips">${chip('allon', 1, 'Tout allumer', false)}${chip('alloff', 0, 'Tout éteindre', false)}</div>` : ''}
      ${items.length > MAXL ? `<p class="fps-note">Au-delà de ${MAXL} luminaires sur un étage, les derniers s'illuminent sans éclairer la pièce.</p>` : ''}`;
  };
  const panelEl = () => st.el.querySelector('.fps-panel');
  const refreshPanel = () => { const el = panelEl(); st.panelRoom = (st.pos && roomAt(st.pos) || {}).id; if (!el || el.hidden) return; const top = el.scrollTop; el.innerHTML = st.ptab === 'lum' ? lightsHTML() : panelHTML(); el.scrollTop = top; };
  const syncPanel = () => { // pendant un glissé : textes et puces seulement, sans reconstruire le panneau
    const el = panelEl(); if (!el || el.hidden) return; const o = (k) => el.querySelector(`[data-o=${k}]`), eye = Math.round(st.eyeH / 10);
    if (o('focal')) o('focal').textContent = `${Math.round(st.focal)} mm · ${hfovDeg()}°`; if (o('eye')) o('eye').textContent = `${eye} cm`; if (o('expo')) o('expo').textContent = `${st.expo > 0 ? '+' : ''}${st.expo.toFixed(1).replace('.', ',')}`;
    const set = (sel, v) => { const i = el.querySelector(sel); if (i && document.activeElement !== i) i.value = v; }; set('[data-r=focal]', Math.round(st.focal)); set('[data-r=eye]', eye);
    el.querySelectorAll('[data-f=focal]').forEach((b) => b.setAttribute('aria-pressed', +b.dataset.v === Math.round(st.focal))); el.querySelectorAll('[data-f=eye]').forEach((b) => b.setAttribute('aria-pressed', +b.dataset.v === eye));
  };
  const togglePanel = (force, tab) => {
    const el = panelEl(), want = tab || st.ptab || 'vue', open = force != null ? force : el.hidden || st.ptab !== want; st.ptab = want; el.hidden = !open;
    st.el.querySelectorAll('[data-f=panel],[data-f=lights]').forEach((b) => b.hasAttribute('aria-expanded') && b.setAttribute('aria-expanded', open && b.dataset.f === (want === 'lum' ? 'lights' : 'panel'))); if (open) refreshPanel();
  };
  const closeOverlays = () => { if (st.el.querySelector('.fps-shot')) { closeShot(); return true; } const el = panelEl(); if (el && !el.hidden) { togglePanel(false); return true; } return false; };
  const rebuild = () => { dispose(); build(); st.dirty = true; };
  /* « Dehors » : au rez-de-chaussée, devant la façade sud, à bonne distance pour voir toute la maison */
  const goOutside = () => {
    const X = App.ext; if (!X) return; if (!X.cfg().on) { X.set('on', true); }
    const g0 = X.ground(); if (st.fid !== g0.id || !st.ext) setFloor(g0.id); if (!st.ext) return;
    const b = st.ext.bb, c = st.ext.c, p = { x: c.x - 0.18 * (b.x1 - b.x0), y: b.y0 - Math.max(9000, 1.15 * (b.y1 - b.y0)) }, d = G.sub(c, p);
    st.pos = p; st.yaw = Math.atan2(-d.x, d.y); st.pitch = 0.16; st.fz = st.ext.tz(p); st.eye = st.fz + st.eyeH; st.dirty = true; label(); refreshPanel();
  };
  const setMode = (m) => { st.mode = m; savePrefs(); applyLook(); resize(); rebuild(); refreshPanel(); };
  const setPaint = (hex) => { const r = st.pos && roomAt(st.pos); if (!r || !/^#[0-9a-f]{6}$/i.test(hex)) return; App.mutate(() => { r.paint = { hex: hex.toLowerCase() }; }); rebuild(); refreshPanel(); };
  const setWood = (hex) => { App.mutate((P) => { P.render = Object.assign({}, P.render, { wood: hex }); }); rebuild(); refreshPanel(); };

  /* ---------- photo : image de 2560 px dans le mode courant, aperçu, enregistrement, prompt pour l'IA ---------- */
  const capture = () => {
    const w = window.innerWidth, h = window.innerHeight, k = 2560 / Math.max(w, h), W = Math.round(w * k), H = Math.round(h * k), R = st.R;
    const out = new T.WebGLRenderTarget(W, H, { minFilter: T.LinearFilter, magFilter: T.LinearFilter, depthBuffer: false }); st.cap = true;
    try {
      sizeTargets(W, H); setCam(); renderFrame(out);
      const px = new Uint8Array(W * H * 4); R.readRenderTargetPixels(out, 0, 0, W, H, px);
      const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d'), img = x.createImageData(W, H);
      for (let y = 0; y < H; y++) img.data.set(px.subarray((H - 1 - y) * W * 4, (H - y) * W * 4), y * W * 4);
      x.putImageData(img, 0, 0); return c;
    } finally { out.dispose(); st.cap = false; resize(); st.dirty = true; }
  };
  const takeShot = () => {
    if (!st.pos) return; try { st.shotSeen = lampsSeen(); } catch (e) { st.shotSeen = null; } try { st.shotFp = fpSeen(); } catch (e) { st.shotFp = null; } let c; try { c = capture(); } catch (e) { App.toast && App.toast('La photo n\'a pas pu être prise sur cet appareil.'); return; }
    const rd = st.mode === 'rendu';
    c.toBlob((blob) => {
      if (!blob || !st) return; st.shot = blob; if (st.shotUrl) URL.revokeObjectURL(st.shotUrl); st.shotUrl = URL.createObjectURL(blob);
      st.ai = null; st.shotView = 'cap'; closeShot();
      st.el.insertAdjacentHTML('beforeend', `<div class="fps-shot" role="dialog" aria-label="Photo de la vue"><div class="fps-shotin"><img alt="Photo de la vue" src="${st.shotUrl}">
        <div class="fps-ab" hidden><button data-f="vcap" aria-pressed="false">Capture</button><button data-f="vai" aria-pressed="true">Rendu IA</button></div>
        <p class="fps-note fps-st">${c.width} × ${c.height} px${rd ? '' : ' · passez en mode Rendu pour une image en couleurs'}</p>
        <div class="fps-row"><button class="pri" data-f="ai">Rendu IA</button><button data-f="save">Enregistrer l'image</button><button data-f="prompt">Copier le prompt</button><button data-f="key" title="Coller ou changer la clé OpenAI">Clé OpenAI</button><button data-f="shotx">Fermer</button></div>
        <div class="fps-key" hidden><p><b>Rendu IA avec votre clé OpenAI.</b> La clé reste sur cet appareil (jamais dans le projet ni sur GitHub) ; chaque rendu est facturé sur votre compte OpenAI.</p><input type="password" autocomplete="off" spellcheck="false" placeholder="sk-…" aria-label="Clé API OpenAI"><div class="fps-row"><button class="pri" data-f="keysave">Enregistrer sur cet appareil</button><a href="https://platform.openai.com/api-keys" target="_blank" rel="noopener">Créer une clé</a><button data-f="keydel">Oublier la clé</button><button data-f="keyx">Annuler</button></div></div>
        <p class="fps-note fps-msg" role="status"></p>
        <p class="fps-note">« Rendu IA » envoie cette image et le prompt à OpenAI et affiche le résultat ici. Sinon, « Copier le prompt » et l'image marchent avec n'importe quelle IA.</p></div></div>`);
    }, rd ? 'image/jpeg' : 'image/png', 0.93);
  };
  const closeShot = () => { const d = st.el.querySelector('.fps-shot'); if (d) d.remove(); if (st.aiUrl) { URL.revokeObjectURL(st.aiUrl); st.aiUrl = null; } st.ai = null; };
  /* ---------- rendu IA direct : la capture + le prompt envoyés à l'API d'édition d'image d'OpenAI, le résultat revient dans la fenêtre ---------- */
  const KEY = 'calepin:openai-key', MODEL = 'calepin:openai-model', PAGES = 'https://distortedimages-code.github.io/Plan/';
  const getKey = () => { try { return localStorage.getItem(KEY) || ''; } catch (e) { return ''; } };
  const shotEl = (sel) => { const d = st.el.querySelector('.fps-shot'); return d && (sel ? d.querySelector(sel) : d); };
  const shotMsg = (h) => { const m = shotEl('.fps-msg'); if (m) m.innerHTML = h || ''; };
  const shotView = (w) => { if (w === 'ai' && !st.ai) return; st.shotView = w; const im = shotEl('img'); if (im) im.src = w === 'ai' ? st.aiUrl : st.shotUrl; const b = (f) => shotEl(`[data-f=${f}]`); if (b('vai')) { b('vai').setAttribute('aria-pressed', w === 'ai'); b('vcap').setAttribute('aria-pressed', w !== 'ai'); } };
  const keyForm = (open) => { const k = shotEl('.fps-key'); if (!k) return; k.hidden = !open; if (open) { const i = k.querySelector('input'); i.value = ''; i.placeholder = getKey() ? 'Une clé est déjà enregistrée : collez la nouvelle ici' : 'sk-…'; i.focus(); } };
  const keySave = () => {
    const i = shotEl('.fps-key input'), k = ((i && i.value) || '').replace(/\s+/g, '');
    if (!/^sk-[A-Za-z0-9_-]{20,}$/.test(k)) { shotMsg('Ce texte ne ressemble pas à une clé OpenAI : elle commence par « sk- » (copiez-la en entier).'); return; }
    try { localStorage.setItem(KEY, k); } catch (e) { shotMsg('Impossible d\'enregistrer la clé dans ce navigateur (navigation privée ?).'); return; }
    i.value = ''; keyForm(false); shotMsg('Clé enregistrée sur cet appareil.'); aiRender();
  };
  const keyDel = () => { try { localStorage.removeItem(KEY); } catch (e) { /* rien */ } const i = shotEl('.fps-key input'); if (i) i.value = ''; shotMsg('Clé oubliée sur cet appareil.'); };
  const aiRender = async () => {
    const onPages = location.protocol === 'file:' || /(^|\.)github\.io$/.test(location.hostname) || /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
    if (!onPages) { shotMsg(`Le rendu IA ne marche pas ici : cette version (dans l'app Claude) n'a pas le droit d'envoyer l'image à OpenAI. Ouvrez Calepin dans Safari : <a href="${PAGES}" target="_blank" rel="noopener">distortedimages-code.github.io/Plan</a>. En attendant, « Copier le prompt » et « Enregistrer l'image » marchent partout.`); return; }
    const key = getKey(); if (!key) { keyForm(true); shotMsg('Collez votre clé OpenAI une fois : elle restera sur cet appareil.'); return; }
    if (!st.shot || st.aiBusy) return;
    const btn = shotEl('[data-f=ai]'), stx = shotEl('.fps-st'), prev = stx ? stx.textContent : '', shot = st.shot;
    st.aiBusy = true; if (btn) btn.disabled = true; shotEl().classList.add('busy'); shotMsg('');
    try {
      // modèle d'édition d'image : le plus précis d'abord, puis les précédents si le compte n'y a pas accès
      let pref = ''; try { pref = localStorage.getItem(MODEL) || ''; } catch (e) { /* rien */ }
      const models = [...new Set([pref, 'gpt-image-2.6-sunburst', 'gpt-image-2.5-sunburst', 'gpt-image-2', 'gpt-image-1.5'].filter(Boolean))];
      let r, j = {};
      for (let mi = 0; mi < models.length; mi++) {
        const fd = new FormData(); fd.append('model', models[mi]); fd.append('image[]', new File([shot], shot.type === 'image/png' ? 'capture.png' : 'capture.jpg', { type: shot.type })); fd.append('prompt', V.prompt()); fd.append('quality', 'high'); fd.append('size', 'auto'); fd.append('output_format', 'jpeg');
        if (stx) stx.textContent = `Rendu IA en cours (${models[mi]})… jusqu'à 1 ou 2 minutes`;
        try { r = await fetch('https://api.openai.com/v1/images/edits', { method: 'POST', headers: { Authorization: 'Bearer ' + key }, body: fd }); } catch (e) { throw new Error('net'); }
        j = await r.json().catch(() => ({}));
        const em = (j.error && j.error.message) || '';
        if (!r.ok && mi < models.length - 1 && (r.status === 404 || ((r.status === 400 || r.status === 403) && /model|does not exist|not found|access|available|deprecat|shut down/i.test(em) && !/verif/i.test(em)))) continue; // modèle inconnu, fermé ou pas ouvert à ce compte : on essaie le suivant
        if (r.ok) { try { localStorage.setItem(MODEL, models[mi]); } catch (e) { /* rien */ } }
        break;
      }
      if (!r.ok) { const m = (j.error && j.error.message) || ''; throw new Error(r.status === 401 ? 'Clé refusée par OpenAI : vérifiez-la (« Clé OpenAI », puis recollez-la).' : r.status === 403 ? 'Accès refusé : vérifiez votre organisation OpenAI (la vérification d\'identité est demandée pour les modèles d\'image). ' + m : r.status === 429 ? 'Crédit épuisé ou limite de dépense atteinte sur votre compte OpenAI.' : 'OpenAI a refusé le rendu : ' + (m || r.status)); }
      const b = j.data && j.data[0] && j.data[0].b64_json; if (!b) throw new Error('OpenAI a répondu sans image.');
      if (!st || st.shot !== shot || !shotEl()) return; // fenêtre fermée ou nouvelle photo entre-temps
      const bin = atob(b), u8 = new Uint8Array(bin.length); for (let k = 0; k < bin.length; k++) u8[k] = bin.charCodeAt(k);
      st.ai = new Blob([u8], { type: 'image/jpeg' }); if (st.aiUrl) URL.revokeObjectURL(st.aiUrl); st.aiUrl = URL.createObjectURL(st.ai);
      const ab = shotEl('.fps-ab'); if (ab) ab.hidden = false; if (btn) btn.textContent = 'Relancer le rendu IA'; shotView('ai'); if (stx) stx.textContent = 'Rendu IA prêt · touchez « Capture » pour comparer';
    } catch (e) {
      if (stx) stx.textContent = prev; if (/Clé refusée/.test(e.message)) keyForm(true);
      shotMsg(e.message === 'net' ? 'Envoi impossible vers OpenAI : vérifiez la connexion. Si ça persiste, dites-le-moi (le navigateur a peut-être bloqué la requête).' : esc(e.message));
    } finally { if (st) { st.aiBusy = false; const d = shotEl(); if (d) d.classList.remove('busy'); if (btn) btn.disabled = false; } }
  };
  const saveShot = async () => {
    const blob = st.shotView === 'ai' && st.ai ? st.ai : st.shot; if (!blob) return; const r = st.pos && roomAt(st.pos), d = new Date(), pad = (n) => String(n).padStart(2, '0');
    const name = `calepin-${st.shotView === 'ai' && st.ai ? 'rendu-ia-' : ''}${String((r && r.name) || 'vue').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/gi, '-').replace(/^-|-$/g, '').toLowerCase()}-${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}-${pad(d.getHours())}${pad(d.getMinutes())}.${blob.type === 'image/png' ? 'png' : 'jpg'}`;
    const file = new File([blob], name, { type: blob.type });
    if (navigator.canShare && navigator.canShare({ files: [file] })) { try { await navigator.share({ files: [file], title: 'Vue Calepin' }); return; } catch (e) { if (e && e.name === 'AbortError') return; } }
    const a = document.createElement('a'); a.href = blob === st.ai ? st.aiUrl : st.shotUrl; a.download = name; document.body.appendChild(a); a.click(); a.remove();
  };
  /* luminaires vraiment visibles sur la photo : dans le cadre et pas cachés par un mur (le prompt ne nomme que ceux-là, sinon l'IA les dessine quand même) */
  /* caissons de faux plafond visibles sur la capture : épaisseurs (cm), pour que l'IA les garde */
  const fpSeen = () => {
    const out = []; if (!st.fpDefs || !st.grp || !st.cam) return out;
    const objs = []; st.grp.traverse((o) => { if (o.isMesh && o.visible && o.material && o.material.colorWrite !== false && !o.userData.glow && !o.userData.glass) objs.push(o); });
    const rc = new T.Raycaster(), cp = st.cam.position;
    for (const F of st.fpDefs) {
      const c = G.centroid(F.Z), probes = [c].concat(F.Z.map((p) => G.lerp(p, c, 0.15)));
      const ok = probes.some((p) => { const v = new T.Vector3(p.x / 1000, (F.h - 15) / 1000, -p.y / 1000), n = v.clone().project(st.cam); if (n.z > 1 || n.z < -1 || Math.abs(n.x) > 1 || Math.abs(n.y) > 1) return false; const dir = v.clone().sub(cp), dist = dir.length(); rc.set(cp, dir.normalize()); rc.far = dist; const hit = rc.intersectObjects(objs, false)[0]; return !hit || hit.distance > dist - 0.05; });
      if (ok && !out.includes(F.drop)) out.push(F.drop);
    }
    return out;
  };
  const lampsSeen = () => {
    const seen = new Set(); if (!st.lampDefs || !st.grp || !st.cam) return seen;
    const objs = []; st.grp.traverse((o) => { if (o.isMesh && o.visible && o.material && o.material.colorWrite !== false && !o.userData.glow && !o.userData.glass) objs.push(o); });
    const rc = new T.Raycaster(), cp = st.cam.position;
    for (const L of st.lampDefs) {
      if (seen.has(L.sid)) continue; const v = new T.Vector3(L.p.x / 1000, L.z / 1000, -L.p.y / 1000), n = v.clone().project(st.cam);
      if (n.z > 1 || n.z < -1 || Math.abs(n.x) > 1.08 || Math.abs(n.y) > 1.08) continue; /* hors du cadre ou derrière soi */
      const dir = v.clone().sub(cp), dist = dir.length(); rc.set(cp, dir.normalize()); rc.far = dist;
      const h = rc.intersectObjects(objs, false)[0]; if (!h || h.distance > dist - 0.35) seen.add(L.sid); /* rien devant, ou seulement le corps du luminaire */
    }
    return seen;
  };
  const lightPrompt = (r) => {
    const on = st.mode === 'rendu' ? (st.lumList || []).map((id) => App.byId(id)).filter((s) => s && lampQ(s.id).on && (!r || G.pointInPoly(G.centroid(s.pts), r.pts))) : [];
    const seen = st.shotSeen || lampsSeen(), vis = on.filter((s) => seen.has(s.id)), off = on.length - vis.length;
    const k = on.length ? Math.round(on.reduce((a, s) => a + lampQ(s.id).k, 0) / on.length / 100) * 100 : 0;
    const lamps = (vis.length ? ` Luminaires allumés visibles sur l'image (${vis.map((s) => (s.name || 'luminaire').toLowerCase()).join(', ')}), lumière ${kLum(k)} vers ${k} K, avec le halo qu'ils font sur les murs et le plafond.` : '')
      + (off ? ` ${off > 1 ? `${off} autres luminaires allumés, hors du cadre, éclairent` : 'Un autre luminaire allumé, hors du cadre, éclaire'} aussi la pièce${vis.length ? '' : ` (lumière ${kLum(k)} vers ${k} K)`} : n'en dessine aucun, ni au plafond ni ailleurs.` : '');
    const d = st.mode === 'rendu' ? st.day : 1;
    if (d >= 0.75) return `Lumière : jour naturel qui entre par les fenêtres, ombres douces placées comme sur l'image, couleurs fidèles, sans surexposition.${lamps}`;
    if (d >= 0.35) return `Lumière : fin de journée, soleil bas et doré par les fenêtres, ombres longues et douces.${lamps}`;
    return `Lumière : ${d >= 0.08 ? 'soirée, ciel bleu sombre derrière les fenêtres' : 'nuit noire derrière les fenêtres'}, la pièce éclairée par ses luminaires seulement.${lamps || ' Aucun luminaire allumé : pénombre.'}`;
  };
  const ikeaPrompt = (r) => { /* meubles IKEA de la pièce avec leur coloris catalogue */
    if (!r) return ''; const L = [];
    for (const s of App.shapesOn(r.floor || st.fid)) { if (s.kind !== 'meuble' || !G.pointInPoly(G.centroid(s.pts), r.pts)) continue; const it = PL.lib.furniture.find((x) => x.id === s.lib); const lb = it && PL.ikeaLabel(it, s); if (lb) { const t = `${it.name.replace(/\s*\((IKEA|type [^)]*)\)$/, '')} (IKEA ${PL.IKEA[it.ik].n}) : ${lb.charAt(0).toLowerCase() + lb.slice(1)}`; if (!L.includes(t)) L.push(t); } }
    return L.length ? `Meubles IKEA à reconnaître, avec leur vrai coloris : ${L.join(' ; ')}.` : '';
  };
  const extPrompt = () => { /* vue de dehors : façades, toit, terrain */
    const c = App.ext.cfg();
    return [`Transforme cette image 3D en photographie d'architecture réaliste d'une maison individuelle neuve en Alsace, vue de l'extérieur.`,
      "Garde exactement le même cadrage, la même perspective et la même géométrie : volumes, toit, fenêtres, portes, escaliers et murets restent à leur place, avec leurs proportions. N'ajoute ni ne retire aucune ouverture.",
      `Matériaux : façades en crépi blanc cassé sur isolation extérieure, soubassement gris, toit à ${c.pitch}° en tuiles à côtes rouge flammé brun, débords de toit avec sous-face blanche, gouttières et descentes en zinc, menuiseries blanches à l'intérieur et anthracite à l'extérieur, porte de garage sectionnelle grise, murs de soutènement en béton.`,
      "Abords : terrain en pente douce, gazon et terre fraîchement remuée, ciel naturel, lumière du jour douce.",
      `Style : photo d'architecte, objectif ${Math.round(st.focal)} mm${st.vert ? ', verticales bien droites' : ''}, netteté naturelle, aucun texte ni filigrane.`].join('\n');
  };
  V.prompt = () => {
    if (st && st.pos && outside(st.pos)) return extPrompt(); // prompt d'image fidèle à la capture : géométrie figée, matériaux et lumière décrits
    const r = st.pos && roomAt(st.pos), ph = paintHex(r), pn = (r && r.paint && r.paint.name && (r.paint.ref ? r.paint.name + ' (Unikalo ' + r.paint.ref + ')' : r.paint.name)) || nameOf(V.PAINTS, ph), wn = nameOf(V.WOODS, V.wood());
    const sol = r && r.parquet === false ? 'carrelage clair 60 × 60 cm' : `parquet en lames, teinte ${(wn || 'chêne naturel').toLowerCase()}`;
    return [`Transforme cette image 3D en photographie d'intérieur réaliste${r && r.name ? ` (${r.name.toLowerCase()})` : ''}.`,
      "Garde exactement le même cadrage, la même perspective et la même géométrie : murs, plafond, portes, fenêtres, escalier et meubles restent à leur place, avec leurs proportions. N'ajoute et ne retire aucun meuble, aucun luminaire ni aucune ouverture : un plafond vide sur l'image reste vide.",
      (() => { let fp = st.shotFp; if (!fp) try { fp = fpSeen(); } catch (e) { fp = []; } return fp.length ? `Le faux plafond en caisson visible au plafond (retombée de ${fp.map((v) => String(v).replace(".", ",")).join(' et ')} cm, plaque de plâtre peinte en blanc) reste exactement en place, avec ses arêtes et ses côtés : ne l'aplatis pas dans le plafond.` : ''; })(),
      `Matériaux : murs en peinture mate${pn ? ' ' + pn.toLowerCase() : ''} (${ph}), plafond blanc, sol en ${sol}, menuiseries blanches. Les meubles gardent leurs formes ; tu peux leur donner des matières crédibles (bois, tissu, métal) dans des teintes proches de l'image.`,
      ikeaPrompt(r),
      lightPrompt(r),
      `Style : photo d'architecte, objectif ${Math.round(st.focal)} mm${st.vert ? ', verticales bien droites' : ''}, netteté naturelle, aucun texte ni filigrane.`].filter(Boolean).join('\n');
  };
  const copyPrompt = async () => {
    const t = V.prompt(); let ok = false;
    try { await navigator.clipboard.writeText(t); ok = true; } catch (e) { const ta = document.createElement('textarea'); ta.value = t; ta.style.position = 'fixed'; ta.style.opacity = '0'; st.el.appendChild(ta); ta.select(); try { ok = document.execCommand('copy'); } catch (e2) { ok = false; } ta.remove(); }
    App.toast && App.toast(ok ? 'Prompt copié : collez-le avec l\'image dans l\'IA.' : 'Copie impossible ici.');
  };

  const label = () => { const r = st.pos && roomAt(st.pos); const b = st.el.querySelector('.fps-room b'); const t = onStair(st.pos) ? 'Escalier' : r ? r.name || 'Pièce' : outside(st.pos) ? 'Dehors' : 'Passage'; if (b.textContent !== t) b.textContent = t; };
  const resize = () => {
    if (!st || st.cap) return; const w = window.innerWidth, h = window.innerHeight, pr = st.mode === 'rendu' ? Math.min(window.devicePixelRatio || 1, 1.5) : st.scale; st.R.setPixelRatio(pr); st.R.setSize(w, h, true);
    sizeTargets(Math.max(1, Math.round(w * pr)), Math.max(1, Math.round(h * pr))); st.cam.aspect = w / h; applyFov();
    const mp = st.el.querySelector('.fps-map'); const d = Math.min(3, window.devicePixelRatio || 1); mp.width = mp.clientWidth * d; mp.height = mp.clientHeight * d; st.dirty = true;
  };
  const sizeTargets = (W, H) => { if (st.mode === 'rendu') { ensureR(); st.rtR.setSize(W, H); st.rtAO.setSize(Math.max(1, W >> 1), Math.max(1, H >> 1)); st.rtN.setSize(W, H); /* pleine résolution : normale et profondeur lues au même texel, pas de liseré aux arêtes */ } else st.rt.setSize(W, H); };
  const clearKeys = () => { st && (st.keys = {}); };
  const onKey = (e) => {
    if (!st) return; if (e.target && e.target.closest && e.target.closest('.fps-panel, .fps-shot')) { if (e.key === 'Escape' && e.type === 'keydown') closeOverlays(); return; }
    if (e.key === 'Escape' && e.type === 'keydown') { if (closeOverlays()) return; V.close(); return; }
    const k = e.code; if (/^(Key[WASDQZ]|Arrow|Shift)/.test(k)) { st.keys[k] = e.type === 'keydown'; e.preventDefault(); }
  };
  const onDown = (e) => {
    e.preventDefault(); e.target.setPointerCapture && e.target.setPointerCapture(e.pointerId);
    const touch = e.pointerType !== 'mouse';
    if (touch && e.clientX < window.innerWidth * 0.45 && ![...st.ptr.values()].some((p) => p.joy)) { st.ptr.set(e.pointerId, { joy: true, x0: e.clientX, y0: e.clientY }); st.joy = { x: 0, y: 0 }; const j = st.el.querySelector('.fps-joy'); j.style.display = 'block'; j.style.left = e.clientX + 'px'; j.style.top = e.clientY + 'px'; j.firstChild.style.transform = ''; }
    else st.ptr.set(e.pointerId, { look: true, x: e.clientX, y: e.clientY });
    const q = st.ptr.get(e.pointerId); if (q) { q.tx = e.clientX; q.ty = e.clientY; q.tt = performance.now(); }
    const h = st.el.querySelector('.fps-hint'); if (h) h.style.opacity = '0';
  };
  const onMove = (e) => {
    const p = st && st.ptr.get(e.pointerId); if (!p) return;
    if (p.joy) { let dx = e.clientX - p.x0, dy = e.clientY - p.y0; const l = Math.hypot(dx, dy), m = 46; if (l > m) { dx *= m / l; dy *= m / l; } st.joy = { x: dx / m, y: dy / m }; st.el.querySelector('.fps-joy i').style.transform = `translate(${dx}px,${dy}px)`; }
    else { const k = e.pointerType === 'mouse' ? 0.0042 : 0.0058; st.yaw -= (e.clientX - p.x) * k; st.pitch = Math.max(-1.3, Math.min(1.3, st.pitch - (e.clientY - p.y) * k)); p.x = e.clientX; p.y = e.clientY; st.dirty = true; }
  };
  const onUp = (e) => { const p = st && st.ptr.get(e.pointerId); if (!p) return; st.ptr.delete(e.pointerId); if (p.joy) { st.joy = null; st.el.querySelector('.fps-joy').style.display = 'none'; }
    if (e.type === 'pointerup' && p.tt && performance.now() - p.tt < 450 && Math.hypot(e.clientX - p.tx, e.clientY - p.ty) < 12) { const D = pickLeaf(e.clientX, e.clientY); if (D) { leafToggle(D, performance.now()); st.dirty = true; } } }; /* toucher ou clic bref sur une porte : elle s'ouvre ou se ferme */

  /* plan de situation */
  const mapBox = () => { const b = st.bb; if (!st.ext || !outside(st.pos)) return b; const p = st.pos, m = 2500; return { x0: Math.min(b.x0, p.x - m), y0: Math.min(b.y0, p.y - m), x1: Math.max(b.x1, p.x + m), y1: Math.max(b.y1, p.y + m) }; }; /* dehors : la carte s'élargit jusqu'à soi */
  const mapFit = () => { const mp = st.el.querySelector('.fps-map'), bb = mapBox(), W = mp.width, H = mp.height, pad = 8 * (W / mp.clientWidth || 1); const k = Math.min((W - 2 * pad) / (bb.x1 - bb.x0), (H - 2 * pad) / (bb.y1 - bb.y0)); return { mp, k, ox: (W - (bb.x1 - bb.x0) * k) / 2 - bb.x0 * k, oy: (H + (bb.y1 - bb.y0) * k) / 2 + bb.y0 * k }; };
  const mapToWorld = (e) => { if (!st.bb) return null; const f = mapFit(), r = f.mp.getBoundingClientRect(), s = f.mp.width / r.width; return { x: ((e.clientX - r.left) * s - f.ox) / f.k, y: (f.oy - (e.clientY - r.top) * s) / f.k }; };
  const drawMap = () => {
    if (!st.bb) return; const f = mapFit(), x = f.mp.getContext('2d'), W = f.mp.width, H = f.mp.height, d = W / (f.mp.clientWidth || W);
    const rgb = (v) => `rgb(${v.toArray().map((c) => Math.round(c * 255)).join(',')})`, ink = rgb(st.post.uniforms.uInk.value), red = rgb(st.post.uniforms.uAcc.value);
    x.clearRect(0, 0, W, H); x.lineWidth = d; x.strokeStyle = ink;
    const tp = (p) => [p.x * f.k + f.ox, f.oy - p.y * f.k];
    for (const r of st.rooms) { x.beginPath(); r.pts.forEach((p, i) => { const [a, b] = tp(p); i ? x.lineTo(a, b) : x.moveTo(a, b); }); x.closePath(); x.stroke(); }
    if (st.ext) { x.save(); x.setLineDash([3 * d, 2 * d]); x.beginPath(); st.ext.O.forEach((p, i) => { const [a, b] = tp(p); i ? x.lineTo(a, b) : x.moveTo(a, b); }); x.closePath(); x.stroke(); x.restore(); }
    if (!st.pos) return; const [px, py] = tp(st.pos), fx = -Math.sin(st.yaw), fy = -Math.cos(st.yaw), a = Math.atan2(fy, fx) /* écran : y vers le bas */, L = 26 * d;
    x.fillStyle = red; x.globalAlpha = 0.28; x.beginPath(); x.moveTo(px, py); x.arc(px, py, L, a - 0.55, a + 0.55); x.closePath(); x.fill(); x.globalAlpha = 1;
    x.beginPath(); x.arc(px, py, 3.2 * d, 0, Math.PI * 2); x.fill();
  };

  /* ---------- boucle ---------- */
  const tick = (now) => {
    if (!st) return; st.raf = requestAnimationFrame(tick);
    const dt = Math.min(0.05, (now - (st.last || now)) / 1000); st.last = now; const k = st.keys;
    let fwd = 0, side = 0;
    if (k.KeyW || k.ArrowUp) fwd += 1; if (k.KeyS || k.ArrowDown) fwd -= 1; if (k.KeyA) side -= 1; if (k.KeyD) side += 1;
    if (k.ArrowLeft) { st.yaw += 1.9 * dt; st.dirty = true; } if (k.ArrowRight) { st.yaw -= 1.9 * dt; st.dirty = true; }
    if (st.joy) { fwd -= st.joy.y; side += st.joy.x; }
    if (st.pos && (fwd || side)) {
      const l = Math.hypot(fwd, side); if (l > 1) { fwd /= l; side /= l; }
      const sp = WALK * (k.ShiftLeft || k.ShiftRight ? 1.9 : 1) * dt, f = { x: -Math.sin(st.yaw), y: Math.cos(st.yaw) }, r = { x: Math.cos(st.yaw), y: Math.sin(st.yaw) };
      const old = st.pos, p = collide({ x: old.x + (f.x * fwd + r.x * side) * sp, y: old.y + (f.y * fwd + r.y * side) * sp });
      if (walkable(p)) st.pos = p; st.dirty = true; stairHop(); label();
    }
    if (st.pos) { const os = onStair(st.pos), oz = os ? null : outZ(st.pos); if (os && os.z != null) st.fz = os.z; else if (oz != null) st.fz = oz; else if (!os) st.fz = 0; const target = os || oz != null ? st.fz + st.eyeH : Math.max(700, Math.min(st.eyeH, ceilingAt(st.pos) - 140)); if (Math.abs(target - st.eye) > 1) { st.eye += (target - st.eye) * Math.min(1, dt * 6); st.dirty = true; } }
    if (leafTick(now)) st.dirty = true;
    if (!st.dirty || !st.pos) return; st.dirty = false;
    setCam(); renderFrame(null); drawMap();
    if (st.panelRoom !== (roomAt(st.pos) || {}).id) refreshPanel(); // les teintes du panneau suivent la pièce où l'on est
  };
})();
