/* Calepin — plinthes : tracé le long des murs (pièces, murets, poteaux, trémies), coupes d'angle et de raccord,
   plan de débit des barres (moins de barres possible, chutes regroupées). Longueurs en mm. */
(function () {
  const PL = (globalThis.PL = globalThis.PL || {}), G = PL.geom;
  const DEFAULTS = { name: 'Plinthe MDF blanc', L: 2200, h: 58, t: 12, perBox: 5, inner: 'onglet', joint: 'biais', kerf: 3, minPiece: 250, minOff: 300, trim: 10, chamb: 0, doorEnd: 'droit', freeEnd: 'droit', scope: 'piece', show3d: true };
  const inAny = (p, polys) => polys.some((Q) => G.pointInPoly(p, Q));
  const cot = (a) => Math.cos(a) / Math.sin(a);
  const deg = (r) => (r * 180) / Math.PI;
  const turn = (d1, d2) => Math.atan2(G.cross(d1, d2), G.dot(d1, d2));
  const ptKey = (p) => Math.round(p.x / 5) * 5 + ',' + Math.round(p.y / 5) * 5;
  const key = (tr) => ptKey(G.lerp(tr.a, tr.b, 0.5));

  /* ---------- tracé : segments de plinthe d'une pièce, le sol à gauche (perp(d)) ----------
     ctx : { room:{pts}, obstacles:[pts] (murets, poteaux), holes:[pts] (escaliers, trémies), neighbors:[pts] (autres pièces),
             covers:[pts] (meubles sans plinthe derrière), openings:[{wall,pos,w,kind:'porte'|'passage'|'baie',depth,out}], off:[clés] } */
  function trace(ctx, P) {
    const R = ctx.room.pts, obst = ctx.obstacles || [], holes = ctx.holes || [], nbrs = ctx.neighbors || [], covers = ctx.covers || [], ops = ctx.openings || [];
    const inRoom = (p) => G.pointInPoly(p, R);
    const floorAt = (p) => inRoom(p) && !inAny(p, obst) && !inAny(p, holes);
    const polys = [R, ...obst, ...holes, ...nbrs];
    const marks = [], segs = [];
    const mark = (p, type) => { if (!marks.some((m) => G.dist(m.p, p) < 3 && m.type === type)) marks.push({ p, type }); };
    const cand = [];
    R.forEach((a, i) => cand.push({ a, b: R[(i + 1) % R.length], src: 'mur', wall: i }));
    obst.forEach((Q, k) => Q.forEach((a, i) => cand.push({ a, b: Q[(i + 1) % Q.length], src: 'obs', obs: k })));
    for (const c of cand) {
      const el = G.dist(c.a, c.b); if (el < 2) continue;
      const ts = [0, 1], cut = [];
      const addT = (t) => { if (t > 1e-6 && t < 1 - 1e-6) ts.push(t); };
      for (const Q of polys) for (let i = 0; i < Q.length; i++) {
        const p = Q[i], q = Q[(i + 1) % Q.length], pr = G.projSeg(p, c.a, c.b);
        if (G.dist(pr.p, p) < 2) addT(pr.t);
        const X = G.segInter(c.a, c.b, p, q); if (X && X.u > -1e-6 && X.u < 1 + 1e-6) addT(X.t);
      }
      for (const Q of covers) for (const p of Q) { const pr = G.projSeg(p, c.a, c.b); if (G.dist(pr.p, p) < 80) addT(pr.t); }
      if (c.src === 'mur') for (const o of ops) {
        if (o.wall !== c.wall) continue;
        const ret = o.ret != null ? o.ret : o.kind === 'porte' ? P.chamb || 0 : 0, t0 = Math.max(0, (o.pos - ret) / el), t1 = Math.min(1, (o.pos + o.w + ret) / el);
        addT(t0); addT(t1); cut.push([t0, t1, o]);
      }
      ts.sort((x, y) => x - y);
      for (let k = 0; k + 1 < ts.length; k++) {
        const t0 = ts[k], t1 = ts[k + 1]; if ((t1 - t0) * el < 1) continue;
        const a = G.lerp(c.a, c.b, t0), b = G.lerp(c.a, c.b, t1), tm = (t0 + t1) / 2;
        const op = cut.find((x) => tm > x[0] && tm < x[1]);
        if (op) { mark(a, op[2].kind); mark(b, op[2].kind); continue; }
        const d = G.norm(G.sub(b, a)), n = G.perp(d), m = G.lerp(a, b, 0.5);
        const pl = G.add(m, G.mul(n, 4)), pr = G.sub(m, G.mul(n, 4)), fl = floorAt(pl), fr = floorAt(pr);
        if (fl === fr) { if (!fl && (inAny(pl, holes) || inAny(pr, holes))) { mark(a, 'escalier'); mark(b, 'escalier'); } continue; }
        const other = fl ? pr : pl;
        if (inAny(other, holes)) { mark(a, 'escalier'); mark(b, 'escalier'); continue; }
        /* contre une autre pièce sans épaisseur de mur : pièce ouverte (pas de plinthe)… sauf s'il y a une porte
           dans ce mur — alors c'est une cloison dessinée sans épaisseur, et la plinthe la longe */
        if (!inRoom(other) && inAny(other, nbrs) && !(c.src === 'mur' && ops.some((o) => o.wall === c.wall && o.kind === 'porte'))) { mark(a, 'ouvert'); mark(b, 'ouvert'); continue; }
        if (covers.length && inAny(G.add(m, G.mul(fl ? n : G.mul(n, -1), 35)), covers)) { mark(a, 'meuble'); mark(b, 'meuble'); continue; }
        segs.push(fl ? { a, b, src: c.src, wall: c.wall, obs: c.obs } : { a: b, b: a, src: c.src, wall: c.wall, obs: c.obs });
      }
    }
    /* passages sans porte : la plinthe tourne dans l'embrasure jusqu'au milieu du mur */
    for (const o of ops) {
      if (o.kind !== 'passage' || !(o.depth > 20)) continue;
      const a = R[o.wall], b = R[(o.wall + 1) % R.length], d = G.norm(G.sub(b, a)), ret = o.depth / 2;
      for (const [p, sg] of [[G.add(a, G.mul(d, o.pos)), 1], [G.add(a, G.mul(d, o.pos + o.w)), -1]]) {
        const q = G.add(p, G.mul(o.out, ret)), dd = G.norm(G.sub(q, p));
        segs.push(G.dot(G.perp(dd), G.mul(d, sg)) > 0 ? { a: p, b: q, src: 'retour' } : { a: q, b: p, src: 'retour' }); mark(q, 'passage');
      }
    }
    return { segs, marks };
  }

  /* ---------- tronçons enchaînés : suites de murs entre deux bouts (porte, escalier…) ou en boucle ---------- */
  const sameRun = (x, y) => x.src === y.src || x.src === 'retour' || y.src === 'retour';
  const adopt = (t, s) => { if (t.src === 'retour' && s.src !== 'retour') { t.src = s.src; t.wall = s.wall; t.obs = s.obs; } };
  function runs(ctx, P) {
    const { segs, marks } = trace(ctx, P);
    const used = segs.map(() => false), N = segs.length;
    const nextOf = (s) => { let best = -1, bt = Infinity; for (let j = 0; j < N; j++) { if (used[j] || G.dist(segs[j].a, s.b) > 3) continue; const th = -turn(G.sub(s.b, s.a), G.sub(segs[j].b, segs[j].a)); if (th < bt) { bt = th; best = j; } } return best; };
    const hasPrev = (i) => segs.some((x, j) => j !== i && G.dist(x.b, segs[i].a) < 3);
    const walk = (i0) => { const ch = []; let i = i0; while (i >= 0 && !used[i]) { used[i] = true; ch.push(segs[i]); i = nextOf(segs[i]); } return ch; };
    const chains = [];
    for (let i = 0; i < N; i++) if (!used[i] && !hasPrev(i)) chains.push({ segs: walk(i), closed: false });
    for (let i = 0; i < N; i++) if (!used[i]) { const ch = walk(i); chains.push({ segs: ch, closed: G.dist(ch[ch.length - 1].b, ch[0].a) < 3 }); }
    const endType = (p) => { let m = marks.filter((x) => G.dist(x.p, p) < 3); if (!m.length) m = marks.filter((x) => G.dist(x.p, p) < 25); const order = ['porte', 'baie', 'passage', 'escalier', 'meuble', 'ouvert']; for (const t of order) if (m.some((x) => x.type === t)) return t; return 'libre'; };
    const off = new Set(ctx.off || []), out = [], excluded = [];
    for (const ch of chains) {
      let tr = [];
      for (const s of ch.segs) {
        const last = tr[tr.length - 1], ds = G.norm(G.sub(s.b, s.a));
        /* dans le prolongement : un seul morceau (un retour d'embrasure aligné sur le mur le prolonge) */
        if (last && G.dist(last.b, s.a) < 3 && Math.abs(turn(last.d, ds)) < 0.01 && sameRun(last, s)) { last.b = s.b; adopt(last, s); continue; }
        tr.push({ a: s.a, b: s.b, d: ds, src: s.src, wall: s.wall, obs: s.obs });
      }
      if (ch.closed && tr.length > 1) { const f = tr[0], l = tr[tr.length - 1]; if (Math.abs(turn(l.d, f.d)) < 0.01 && sameRun(l, f)) { f.a = l.a; adopt(f, l); tr.pop(); } }
      tr.forEach((t) => { t.len = G.dist(t.a, t.b); t.d = G.norm(G.sub(t.b, t.a)); t.n = G.perp(t.d); t.key = key(t); });
      let closed = ch.closed && tr.length > 1;
      if (!closed) { while (tr.length > 1 && tr[0].len < 15) tr.shift(); while (tr.length > 1 && tr[tr.length - 1].len < 15) tr.pop(); }
      if (!tr.length || tr.reduce((s, t) => s + t.len, 0) < 100) continue;
      /* tronçons écartés à la main (derrière un meuble…) : la suite est coupée là */
      let startT = closed ? null : endType(tr[0].a), endT = closed ? null : endType(tr[tr.length - 1].b);
      /* bout libre (escalier, pièce ouverte…) précédé d'un bout de mur de quelques centimètres : la plinthe s'arrête à l'angle */
      const loose = ['escalier', 'ouvert', 'libre', 'meuble'];
      if (!closed) { while (tr.length > 1 && loose.includes(startT) && tr[0].len < 60) tr.shift(); while (tr.length > 1 && loose.includes(endT) && tr[tr.length - 1].len < 60) tr.pop(); }
      if (tr.some((t) => off.has(t.key))) {
        if (closed) { const k = tr.findIndex((t) => off.has(t.key)); tr = tr.slice(k).concat(tr.slice(0, k)); closed = false; startT = 'exclu'; endT = 'exclu'; }
        let cur = [], st = startT;
        for (const t of tr) {
          if (off.has(t.key)) { excluded.push(t); if (cur.length) out.push({ tr: cur, closed: false, start: st, end: 'exclu' }); cur = []; st = 'exclu'; continue; }
          cur.push(t);
        }
        if (cur.length) out.push({ tr: cur, closed: false, start: st, end: endT });
        continue;
      }
      out.push({ tr, closed, start: startT, end: endT });
    }
    /* ordre de pose : on commence au bord d'une porte */
    out.sort((x, y) => (y.start === 'porte') - (x.start === 'porte'));
    return { runs: out, excluded };
  }

  /* ---------- coupes et morceaux ----------
     Repère d'un morceau : le long du mur, x0→x1 côté mur ; côté pièce de x0+fs à x1+fe (fs>0 : la face commence plus loin). */
  const isRight = (al) => Math.abs(deg(al) - 90) < 3;
  function cornerEnds(alpha, P) {
    const t = P.t, inner = alpha < Math.PI - 1e-3, saw = Math.round(Math.abs(180 - deg(alpha)) * 5) / 10;
    if (inner && P.inner === 'droit' && isRight(alpha)) return { end: { shift: 0, delta: 0, e: { k: 'droit' } }, start: { shift: t, k0: 1, delta: 0, e: { k: 'about' } } };
    const dlt = t * cot(alpha / 2), e = { k: 'onglet', inner, saw, alpha: Math.round(deg(alpha) * 10) / 10 };
    return { end: { shift: 0, delta: dlt, e }, start: { shift: 0, delta: dlt, e } };
  }
  /* bout qui se coupe (pas un bout d'usine possible) */
  const isCut = (e) => !!e && ((e.k === 'onglet' && (e.saw || 0) > 0.05) || e.k === 'retour' || (e.k === 'raccord' && e.biais));
  function split(len, s0, s1, P) {
    const L = P.L, je = P.joint === 'biais' ? P.t : 0, out = [], jEnd = { k: 'raccord', biais: !!je };
    /* coupée aux deux bouts, une plinthe ne peut pas faire toute la barre : on garde une marge pour recouper */
    const Lmax = (a, b, m = P.trim || 0) => L - (isCut(a) && isCut(b) ? m : 0);
    let x0 = s0.shift, fs = s0.delta, e0 = s0.e, k0 = s0.k0 || 0;
    const xE = len - s1.shift, fE = -s1.delta;
    for (let guard = 0; guard < 60; guard++) {
      const raw = Math.max(xE, xE + fE) - Math.min(x0, x0 + fs);
      /* le dernier morceau passe s'il laisse au moins 4 mm ; là où l'on choisit le raccord, on garde la marge entière */
      if (raw <= Lmax(e0, s1.e, Math.min(4, P.trim || 0)) + 0.01) { out.push({ x0, x1: xE, fs, fe: fE, e0, e1: s1.e, k0, k1: s1.k1 || 0 }); break; }
      let xj = Lmax(e0, jEnd) + Math.min(x0, x0 + fs) - je;
      if (xE - xj < P.minPiece && xE - P.minPiece > x0 + 50) xj = xE - P.minPiece;
      out.push({ x0, x1: xj, fs, fe: je, e0, e1: { k: 'raccord', biais: !!je }, k0 });
      x0 = xj; fs = je; e0 = { k: 'raccord', biais: !!je, after: true }; k0 = 0;
    }
    for (const pc of out) { pc.back = pc.x1 - pc.x0; pc.front = pc.x1 + pc.fe - (pc.x0 + pc.fs); pc.raw = Math.max(pc.x1, pc.x1 + pc.fe) - Math.min(pc.x0, pc.x0 + pc.fs); }
    return out;
  }
  /* une pièce : tronçons, coupes, morceaux numérotés dans l'ordre de pose.
     ctx.angles {clé du coin: angle côté pièce en °} et ctx.lengths {clé du mur: mm} : relevés sur place, qui remplacent
     ceux du plan pour les coupes seulement (le plan ne bouge pas). */
  function room(ctx, P) {
    P = Object.assign({}, DEFAULTS, P);
    const { runs: R, excluded } = runs(ctx, P), pieces = [], cornerList = [], angOv = ctx.angles || {}, lenOv = ctx.lengths || {};
    const o0 = ctx.room.pts[0], rel = (p) => ptKey({ x: p.x - o0.x, y: p.y - o0.y });
    let nIn = 0, nOut = 0, total = 0;
    /* clé d'un mur pour les longueurs relevées : n° du mur de la pièce + rang du tronçon le long de ce mur.
       Elle ne bouge ni quand on déplace la pièce, ni quand on change le retrait aux portes. */
    const byWall = {};
    for (const run of R) for (const tr of run.tr) if (tr.src === 'mur') (byWall[tr.wall] = byWall[tr.wall] || []).push(tr);
    for (const w in byWall) { const a = ctx.room.pts[w], L = byWall[w]; L.sort((p, q) => G.dot(G.sub(G.lerp(p.a, p.b, 0.5), a), p.d) - G.dot(G.sub(G.lerp(q.a, q.b, 0.5), a), q.d)); L.forEach((tr, i) => { tr.wkey = 'w' + w + '#' + i; }); }
    /* cales entre plinthe et mur (ctx.shims {clé du mur: mm}) : la plinthe est décalée du mur ; les angles de coupe
       ne changent pas (même épaisseur des deux côtés), mais la plinthe voisine raccourcit (angle rentrant) ou s'allonge
       (angle sortant) de l'épaisseur de la cale. */
    /* Cales ponctuelles (ctx.shimPts {clé du mur: [{x: mm depuis le début, s: mm}]}) : la plinthe touche le mur aux deux
       bouts sauf cale au bout, et passe d'un appui à l'autre en ligne droite. Près d'un coin, elle s'écarte du mur en biais :
       l'angle entre les deux plinthes change (l'onglet est recalculé) et le point de rencontre aussi. */
    const shims = ctx.shims || {}, spts = ctx.shimPts || {};
    for (const run of R) for (const tr of run.tr) {
      const old = rel(G.lerp(tr.a, tr.b, 0.5)); tr.mkey = tr.wkey || old; tr.okey = old; tr.shim = +(shims[tr.mkey] || 0) || 0;
      const lv = lenOv[tr.mkey] > 0 ? lenOv[tr.mkey] : lenOv[tr.okey]; if (lv > 0) tr.lenM = +lv;
      const len = tr.lenM || tr.len, loc = (spts[tr.mkey] || []).filter((q) => q.s > 0).map((q) => ({ x: Math.max(0, Math.min(len, +q.x)), s: +q.s, st: q.st })).sort((a, b) => a.x - b.x);
      tr.spts = loc;
      /* épaisseur réelle derrière la plinthe : cale ponctuelle à son endroit, sinon la cale posée sur toute la longueur (ou rien) */
      const base = tr.shim, pts = loc.map((q) => ({ x: q.x, s: Math.max(base, q.s) })); if (!pts.length || pts[0].x > 50) pts.unshift({ x: 0, s: base }); if (pts[pts.length - 1].x < len - 50) pts.push({ x: len, s: base });
      if (pts[0].x > 0) pts.unshift({ x: 0, s: pts[0].s }); if (pts[pts.length - 1].x < len) pts.push({ x: len, s: pts[pts.length - 1].s });
      tr.prof = pts;
      tr.off = (u) => { let i = 0; while (i < pts.length - 2 && u > pts[i + 1].x) i++; const a = pts[i], b = pts[i + 1], t = b.x > a.x ? (u - a.x) / (b.x - a.x) : 0; return a.s + (b.s - a.s) * Math.max(0, Math.min(1, t)); };
      const sl = (a, b) => (b.x > a.x ? Math.atan((b.s - a.s) / (b.x - a.x)) : 0);
      tr.f0 = tr.off(0); tr.f1 = tr.off(len); tr.r0 = loc.length ? sl(pts[0], pts[1]) : 0; tr.r1 = loc.length ? sl(pts[pts.length - 2], pts[pts.length - 1]) : 0;
    }
    const shimShift = (A, B) => { /* décalage du point de rencontre le long de A (fin) et de B (début) */
      const nn = G.dot(A.n, B.n), da = G.dot(A.d, B.n), db = G.dot(B.d, A.n);
      return { endA: Math.abs(da) > 1e-6 ? -(B.f0 - A.f1 * nn) / da : 0, startB: Math.abs(db) > 1e-6 ? (A.f1 - B.f0 * nn) / db : 0 };
    };
    for (const run of R) {
      const T = run.tr, m = T.length;
      const plan = (k) => Math.PI - turn(T[k].d, T[(k + 1) % m].d);
      const wallAng = (k) => { const ov = angOv[rel(T[k].b)]; return ov > 0 && ov < 360 ? (ov * Math.PI) / 180 : plan(k); };
      /* angle entre les deux plinthes : celui des murs, corrigé de l'inclinaison des plinthes calées en biais */
      const corner = (k) => wallAng(k) + T[k].r1 - T[(k + 1) % m].r0;
      /* deux murs dans le prolongement (mur et poteau alignés…) : simple raccord droit, pas un angle */
      const flat = (k) => Math.abs(plan(k) - Math.PI) < 0.009 && !(angOv[rel(T[k].b)] > 0);
      T.forEach((tr, k) => {
        const len = tr.lenM || tr.len; tr.sc = tr.len / len;
        /* bout : coupe droite, ou retour d'onglet (aux chambranles, aux bouts visibles) : la face va jusqu'au bout,
           le dos s'arrête une épaisseur avant, et un petit retour coupé à 45° revient vers le mur */
        const bout = (type) => ((type === 'porte' && P.doorEnd === 'retour') || ((type === 'escalier' || type === 'libre') && P.freeEnd === 'retour')
          ? { shift: P.t, k0: 1, k1: 1, delta: -P.t, e: { k: 'retour', type } } : { shift: 0, delta: 0, e: { k: 'bout', type } });
        let s0, s1;
        if ((k > 0 || run.closed) && flat((k - 1 + m) % m)) { s0 = { shift: 0, delta: 0, e: { k: 'raccord', biais: false, after: true } }; tr.a0 = Math.PI; }
        else if (k > 0 || run.closed) { const al = corner((k - 1 + m) % m); s0 = cornerEnds(al, P).start; tr.a0 = al; const pv = T[(k - 1 + m) % m]; if (pv.f1 || tr.f0) s0.shift += shimShift(pv, tr).startB; } else s0 = bout(run.start);
        if ((k < m - 1 || run.closed) && flat(k)) { s1 = { shift: 0, delta: 0, e: { k: 'raccord', biais: false } }; tr.a1 = Math.PI; }
        else if (k < m - 1 || run.closed) { const al = corner(k); s1 = cornerEnds(al, P).end; tr.a1 = al; if (al < Math.PI - 1e-3) nIn++; else nOut++; const nx = T[(k + 1) % m]; if (nx.f0 || tr.f1) s1.shift += shimShift(tr, nx).endA; } else s1 = bout(run.end);
        tr.pieces = split(len, s0, s1, P).map((pc) => Object.assign(pc, { tr, run }));
        total += len; pieces.push(...tr.pieces);
      });
      for (let k = 0; k < (run.closed ? m : m - 1); k++) {
        if (flat(k)) continue;
        const ck = rel(T[k].b), pl = deg(plan(k)), al = deg(wallAng(k)), cut = deg(corner(k));
        cornerList.push({ key: ck, p: T[k].b, A: T[k], B: T[(k + 1) % m], plan: pl, alpha: al, cut, measured: angOv[ck] > 0, inner: pl < 180 - 0.05 });
      }
    }
    pieces.forEach((pc, i) => { pc.n = i + 1; pc.cuts = pc.raw >= P.L - 0.5 && pc.e0.k === 'bout' && pc.e1.k === 'bout' ? 0 : 2; pc.ret = (pc.e0.k === 'retour') + (pc.e1.k === 'retour'); });
    cornerList.forEach((c) => { c.nA = c.A.pieces[c.A.pieces.length - 1].n; c.nB = c.B.pieces[0].n; });
    return { runs: R, excluded, pieces, total, returns: pieces.reduce((s, pc) => s + pc.ret, 0), corners: { in: nIn, out: nOut }, cornerList, walls: R.flatMap((r) => r.tr) };
  }

  /* ---------- plan de débit : moins de barres possible, puis chutes les plus longues (réutilisables) ---------- */
  function rng(seed) { let s = seed >>> 0; return () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296); }
  /* stock : chutes réutilisables [{id, len}] — utilisées d'abord ; leur bout déjà coupé est recoupé (on retire une épaisseur) */
  const needIn = (it, b, P) => (!b.chute && it.raw >= P.L - 0.5 ? P.L : Math.min(P.L, it.raw + (P.kerf || 0)));
  const chuteRoom = (c, P) => Math.max(0, (+c.len || 0) - P.t);
  function pack(items, P, stock) {
    const L = P.L, need = (it) => needIn(it, {}, P), st = (stock || []).filter((c) => chuteRoom(c, P) > 0);
    if (!items.length) return [];
    let best = null, bestScore = Infinity; const rnd = rng(7919 + items.length + 31 * st.length);
    for (let a = 0; a < 120; a++) {
      const ord = items.map((it) => ({ it, w: need(it) * (a ? 1 + (rnd() - 0.5) * 0.35 : 1) })).sort((x, y) => y.w - x.w).map((x) => x.it);
      const bins = st.map((c) => ({ items: [], left: chuteRoom(c, P), chute: c }));
      let fresh = 0;
      for (const it of ord) {
        let bi = -1, br = Infinity;
        for (let i = 0; i < bins.length; i++) { const r = bins[i].left - needIn(it, bins[i], P); if (r > -0.01 && r < br) { br = r; bi = i; } }
        if (bi < 0) { bins.push({ items: [], left: L }); bi = bins.length - 1; fresh++; }
        bins[bi].left -= needIn(it, bins[bi], P); bins[bi].items.push(it);
      }
      const score = fresh * 1e12 - bins.reduce((s, b) => s + b.left * b.left, 0);
      if (score < bestScore) { bestScore = score; best = bins; }
    }
    best = best.filter((b) => b.items.length);
    for (const b of best) { b.items.sort((x, y) => y.raw - x.raw); b.left = Math.max(0, b.left); }
    return best;
  }
  /* même découpe qu'au moment où l'on a commencé à couper la pièce (plan figé) */
  function rebuild(plan, items, P, chutes) {
    const byN = new Map(items.map((it) => [it.n, it])), out = [];
    for (const pb of plan) {
      const c = pb.c ? chutes.find((z) => z.id === pb.c) : null; if (pb.c && !c) return null;
      const its = pb.n.map((n) => byN.get(n)); if (its.some((it) => !it)) return null;
      const b = { items: its, chute: c || undefined }; b.left = (c ? chuteRoom(c, P) : P.L) - its.reduce((s, it) => s + needIn(it, b, P), 0);
      if (b.left < -0.5) return null; b.left = Math.max(0, b.left); out.push(b);
    }
    return out.reduce((s, b) => s + b.items.length, 0) === items.length ? out : null;
  }

  /* textes des coupes */
  const BOUT = { porte: 'coupe droite contre le chambranle', baie: 'coupe droite contre la menuiserie', passage: 'coupe droite au milieu du passage', escalier: 'coupe droite, bout visible côté escalier', meuble: 'coupe droite contre le meuble', ouvert: 'coupe droite', exclu: 'coupe droite', libre: 'coupe droite' };
  function endText(e, P) {
    if (!e) return '';
    if (e.k === 'onglet') { const a = e.inner ? e.alpha : Math.round((360 - e.alpha) * 10) / 10; return `onglet ${String(e.saw).replace('.', ',')}° — angle ${e.inner ? 'rentrant' : 'sortant'}${a !== 90 ? ' de ' + String(a).replace('.', ',') + '°' : ''}, pointe longue côté ${e.inner ? 'mur' : 'pièce'}`; }
    if (e.k === 'droit') return 'coupe droite, enfoncée dans l\'angle';
    if (e.k === 'about') return `coupe droite, aboutée contre la plinthe du mur voisin (${P.t} mm en retrait)`;
    if (e.k === 'retour') return `onglet 45° pour un retour d'onglet ${e.type === 'porte' ? 'contre le chambranle' : e.type === 'escalier' ? 'côté escalier' : 'en bout'}, pointe longue côté pièce — plus un petit retour de ${P.t} mm coupé à 45° dans une chute`;
    if (e.k === 'raccord') return e.biais ? `biais 45° dans l'épaisseur (raccord), pointe longue côté ${e.after ? 'mur' : 'pièce'}` : 'coupe droite (raccord)';
    return BOUT[e.type] || 'coupe droite';
  }

  PL.plinth = { DEFAULTS, trace, runs, room, split, pack, rebuild, endText, cornerEnds, ptKey };
})();
