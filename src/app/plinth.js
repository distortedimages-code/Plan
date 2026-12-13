/* Calepin — onglet Plinthes du calepinage : tracé numéroté sur le plan, fiche de coupe, plan de débit des barres, réglages. */
(function () {
  const PL = globalThis.PL, G = PL.geom, App = globalThis.App, S = App.state;
  const K = (App.plinth = {});
  const esc = (t) => String(t == null ? '' : t).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const fmt = (v, d = 0) => Number(v).toLocaleString('fr-FR', { minimumFractionDigits: d, maximumFractionDigits: d });
  const mm = (v) => fmt(Math.round(v));
  const COL = PL.layout.LINK_COLORS;
  K.state = { open: { debit: true }, sel: null };
  K.SHIMS = [{ s: 1, c: '#e4e3df', t: '#222', n: 'blanche' }, { s: 2, c: '#2e3c47', t: '#fff', n: 'bleue' }, { s: 3, c: '#6e2b22', t: '#fff', n: 'marron' }, { s: 4, c: '#e9d46c', t: '#222', n: 'jaune' }, { s: 5, c: '#3e6b55', t: '#fff', n: 'verte' }, { s: 6, c: '#2a2a2a', t: '#fff', n: 'noire' }];
  /* épaisseur → cales à empiler (les plus épaisses d'abord) */
  K.shimStack = (s) => { const out = []; let r = Math.round(s * 10) / 10; while (r >= 1 - 1e-6 && out.length < 12) { const k = Math.min(6, Math.floor(r + 1e-6)); out.push(k); r = Math.round((r - k) * 10) / 10; } return r > 0.05 ? null : out; };
  K.shimCol = (k) => K.SHIMS[k - 1] || { c: '#999', t: '#fff', n: '' };
  K.shimChips = (st) => (st || []).map((k) => `<i class="plsc" style="background:${K.shimCol(k).c};color:${K.shimCol(k).t}">${k}</i>`).join('');
  K.shimName = (s, st) => { const L = st || K.shimStack(s); return L && L.length ? L.map((k) => `${K.shimCol(k).n} (${k})`).join(' + ') : fmt(s, 1) + ' mm'; };
  /* réglages ; avant la v2, « par étage » était le défaut : on passe à « par pièce » tant qu'on n'a rien choisi depuis */
  K.P = () => { const q = S.p.plinth || {}, P = Object.assign({}, PL.plinth.DEFAULTS, q); if (q.v !== 2) P.scope = 'piece'; return P; };
  K.chutes = () => ((S.p.plinth || {}).chutes || []);
  K.active = () => S.mode === 'calepinage' && S.calView === 'plinthes';
  K.on = (r) => !!r && r.kind === 'piece' && (r.plinth != null ? !!r.plinth : r.parquet !== false);

  /* ---------- contexte d'une pièce : murets, poteaux, trémies, pièces voisines, ouvertures au sol ---------- */
  const touches = (r, Q) => Q.some((p) => G.pointInPoly(p, r.pts)) || G.pointInPoly(G.centroid(Q), r.pts) || r.pts.some((p) => G.pointInPoly(p, Q));
  function ctxFor(r, fid, P) {
    const shapes = App.shapesOn(fid), rooms = shapes.filter((s) => s.kind === 'piece' && s !== r);
    const obstacles = shapes.filter((s) => s.kind === 'poteau' && s.pts && s.pts.length > 2 && touches(r, s.pts)).map((s) => s.pts);
    const holes = shapes.filter((s) => (s.kind === 'escalier' || (s.kind === 'exclusion' && s.lib === 'tremie')) && s.pts && touches(r, s.pts)).map((s) => s.pts);
    const covers = shapes.filter((s) => s.kind === 'meuble' && s.noPlinth && s.pts && touches(r, s.pts)).map((s) => s.pts);
    const openings = [];
    for (const o of r.openings || []) {
      const g = App.ops.geo(r, o); if (!g) continue;
      let kind = null;
      if (App.ops.DOORS.includes(o.type)) kind = 'porte';
      else if (o.type === 'passage') kind = 'passage';
      else if (['baie', 'porte-fenetre', 'garage'].includes(o.type)) kind = 'baie';
      else if (o.type === 'fenetre' && (o.sill || 0) < P.h + 10) kind = 'baie';
      if (!kind) continue;
      const out = G.pointInPoly(G.add(g.mid, G.mul(g.nin, 15)), r.pts) ? G.mul(g.nin, -1) : g.nin;
      const depth = kind === 'passage' ? PL.layout.wallDepth(g.mid, out, rooms) : 0;
      if (kind === 'passage' && depth < 20) kind = 'baie';
      /* portes de 73 / 83 : la plinthe s'arrête au bord extérieur du chambranle, d'après la largeur hors chambranles relevée */
      const cls = K.doorClass(o), outer = cls && P.doorOuter ? +P.doorOuter[cls] : 0;
      const ret = kind === 'porte' && outer > 0 ? Math.max(0, Math.min(400, (outer - g.w) / 2)) : null;
      openings.push({ wall: o.wall, pos: g.pos, w: g.w, kind, depth, out, ret });
    }
    return { room: r, obstacles, holes, neighbors: rooms.map((x) => x.pts), covers, openings, off: r.plinthOff || [], angles: r.plinthAng || {}, lengths: r.plinthLen || {}, shims: r.plinthShim || {}, shimPts: r.plinthShims || {} };
  }

  /* classes de portes : vantaux de 73 et de 83 cm (d'après la largeur dessinée sur le plan) */
  K.doorClass = (o) => (o.type !== 'porte' ? null : o.width < 780 ? '73' : o.width <= 900 ? '83' : null);
  K.doorCount = () => {
    const seen = new Set(), n = { 73: 0, 83: 0 };
    for (const s of S.p.shapes) if (s.kind === 'piece') for (const o of s.openings || []) { const c = K.doorClass(o); if (!c) continue; const k = o.link || o.oid; if (seen.has(k)) continue; seen.add(k); n[c]++; }
    return n;
  };
  /* ---------- calcul (mis en cache jusqu'à la prochaine modification du projet) ---------- */
  K.data = (fid = S.p.floorId) => {
    const P = K.P(), scope = P.scope, ck = 'plinth|' + scope + '|' + (scope === 'maison' ? '*' : fid);
    if (S.calc[ck]) return S.calc[ck];
    const floors = scope === 'maison' ? S.p.floors.slice().sort((a, b) => (b.level || 0) - (a.level || 0)) : S.p.floors.filter((f) => f.id === fid);
    const rooms = [];
    for (const f of floors) for (const r of App.rooms(f.id)) {
      if (!K.on(r)) continue; let res;
      try { res = PL.plinth.room(ctxFor(r, f.id, P), P); } catch (e) { console.error('plinthes', r.name, e); continue; }
      res.pieces.forEach((pc) => { pc.room = r; pc.floor = f; });
      rooms.push({ r, f, res });
    }
    const bars = [];
    if (scope === 'piece') {
      /* pièce par pièce : chaque pièce prend d'abord dans les chutes réutilisables. Une pièce commencée garde
         la découpe figée au premier trait de scie ; les autres se partagent les chutes libres, dans l'ordre. */
      const all = K.chutes().filter((c) => c.len > 0), started = (r) => (r.plinthDone || []).length > 0;
      const taken = new Set(all.filter((c) => c.used).map((c) => c.id));
      for (const x of rooms.slice().sort((a, b) => started(b.r) - started(a.r))) {
        let bs = started(x.r) && x.r.plinthPlan ? PL.plinth.rebuild(x.r.plinthPlan.bins || [], x.res.pieces, P, all) : null;
        if (!bs) bs = PL.plinth.pack(x.res.pieces, P, started(x.r) ? all.filter((c) => c.used === x.r.id) : all.filter((c) => !taken.has(c.id) && c.from !== x.r.id));
        bs.forEach((b) => { if (b.chute) taken.add(b.chute.id); });
        bars.push(...bs);
      }
    } else for (const g of scope === 'etage' ? floors.map((f) => rooms.filter((x) => x.f === f)) : [rooms]) bars.push(...PL.plinth.pack(g.flatMap((x) => x.res.pieces), P));
    const ord = new Map(); rooms.forEach((x, i) => x.res.pieces.forEach((pc) => ord.set(pc, i * 10000 + pc.n)));
    bars.forEach((b) => { b.ord = Math.min(...b.items.map((pc) => ord.get(pc))) - (b.chute ? 0.5 : 0); b.items.sort((x, y) => ord.get(x) - ord.get(y)); });
    let nb = 0;
    bars.sort((a, b) => a.ord - b.ord).forEach((b, i) => { b.no = i + 1; b.col = COL[i % COL.length]; b.tag = b.chute ? 'C' + (b.chute.no || '?') : 'B' + ++nb; b.items.forEach((pc) => { pc.bar = b; }); });
    const sum = (f) => rooms.reduce((s, x) => s + f(x), 0), pcs = rooms.flatMap((x) => x.res.pieces);
    const fresh = bars.filter((b) => !b.chute), used = bars.filter((b) => b.chute);
    const T = { ml: sum((x) => x.res.total) / 1000, bars: fresh.length, chutes: used.length, mat: fresh.length * P.L + used.reduce((s, b) => s + Math.max(0, b.chute.len - P.t), 0), boxes: Math.ceil(fresh.length / (P.perBox || 1)), left: bars.reduce((s, b) => s + b.left, 0), keep: bars.filter((b) => b.left >= P.minOff).map((b) => b.left), cin: sum((x) => x.res.corners.in), cout: sum((x) => x.res.corners.out), pieces: pcs.length, returns: sum((x) => x.res.returns || 0), miters: pcs.reduce((s, pc) => s + (pc.e0.k === 'onglet') + (pc.e1.k === 'onglet') + (pc.ret || 0), 0), cuts: pcs.reduce((s, pc) => s + pc.cuts, 0) };
    return (S.calc[ck] = { P, rooms, bars, T, scope, floors });
  };
  /* longueur et barres d'un étage (liste de courses) */
  K.floorTotals = (fid) => { const P = K.P(); const D = K.data(fid); const here = D.rooms.filter((x) => x.f.id === fid); const bars = D.bars.filter((b) => !b.chute && b.items.some((pc) => pc.floor.id === fid)); return { ml: here.reduce((s, x) => s + x.res.total, 0) / 1000, bars: D.scope === 'maison' ? null : bars.length, L: P.L }; };

  /* ---------- géométrie d'un morceau : contour vu de dessus (épaisseur tv, exagérée à l'écran) ---------- */
  const piecePoly = (pc, tv, t) => {
    const tr = pc.tr, k = tv / t, sc = tr.sc || 1, x0 = pc.x0 + (pc.k0 || 0) * (tv - t), x1 = pc.x1 - (pc.k1 || 0) * (tv - t), sh = (x) => (tr.off ? tr.off(x) : tr.shim || 0) * k, at = (x, off) => G.add(G.add(tr.a, G.mul(tr.d, x * sc)), G.mul(tr.n, off + sh(x)));
    return [at(x0, 0), at(x1, 0), at(x1 + pc.fe * k, tv), at(x0 + pc.fs * k, tv)];
  };
  /* petits retours d'onglet : triangle au bout, de la face au mur */
  const returnPolys = (pc, tv, t) => {
    const tr = pc.tr, sc = tr.sc || 1, sh = (x) => (tr.off ? tr.off(x) : tr.shim || 0) * (tv / t), at = (x, off) => G.add(G.add(tr.a, G.mul(tr.d, x * sc)), G.mul(tr.n, off + sh(x))), out = [];
    if (pc.e0.k === 'retour') { const x0 = pc.x0 + (pc.k0 || 0) * (tv - t); out.push([at(x0 - tv, 0), at(x0, 0), at(x0 - tv, tv)]); }
    if (pc.e1.k === 'retour') { const x1 = pc.x1 - (pc.k1 || 0) * (tv - t); out.push([at(x1, 0), at(x1 + tv, 0), at(x1 + tv, tv)]); }
    return out;
  };
  K.solids = (fid) => { const P = K.P(); if (!P.show3d) return []; const D = K.data(fid); return D.rooms.filter((x) => x.f.id === fid).flatMap((x) => x.res.pieces.flatMap((pc) => [{ poly: piecePoly(pc, P.t, P.t), h: P.h }, ...returnPolys(pc, P.t, P.t).map((poly) => ({ poly, h: P.h }))])); };
  const here = (D) => D.rooms.filter((x) => x.f.id === S.p.floorId);
  const findSel = (D) => { const s = K.state.sel; if (!s) return null; const x = D.rooms.find((y) => y.r.id === s.id); return x ? x.res.pieces.find((pc) => pc.n === s.n) || null : null; };

  /* ---------- dessin sur le plan ---------- */
  K.draw = (ctx, rooms, z) => {
    const D = K.data(), P = D.P, tv = Math.max(P.t, 6 / z), sel = findSel(D), w2s = App.w2s;
    const poly = (pts) => { ctx.beginPath(); pts.forEach((p, i) => { const q = w2s(p); i ? ctx.lineTo(q.x, q.y) : ctx.moveTo(q.x, q.y); }); ctx.closePath(); };
    ctx.save(); ctx.lineJoin = 'miter';
    for (const x of here(D)) {
      for (const tr of x.res.walls) { /* cales : pastilles de couleur entre la plinthe et le mur */
        const len = tr.lenM || tr.len, sc = tr.sc || 1, mk = (u, s, st) => { const L = st || K.shimStack(s) || [], q = w2s(G.add(G.add(tr.a, G.mul(tr.d, u * sc)), G.mul(tr.n, 2 / z))); L.slice(0, 3).forEach((k, i) => { ctx.fillStyle = K.shimCol(k).c; ctx.strokeStyle = '#111'; ctx.lineWidth = 0.8; ctx.beginPath(); ctx.rect(q.x - 4 + i * 2, q.y - 4 - i * 2, 8, 8); ctx.fill(); ctx.stroke(); }); };
        if (z > 0.02) { if (tr.shim) for (let u = 50; u < len; u += 400) mk(u, tr.shim); for (const q of tr.spts || []) mk(q.x, q.s, q.st); }
      }
      for (const tr of x.res.excluded) { const a = w2s(G.add(tr.a, G.mul(tr.n, tv / 2))), b = w2s(G.add(tr.b, G.mul(tr.n, tv / 2))); ctx.setLineDash([5, 4]); ctx.strokeStyle = '#9a958c'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke(); ctx.setLineDash([]); }
      for (const pc of x.res.pieces) {
        const isSel = pc === sel; poly(piecePoly(pc, tv, P.t));
        ctx.globalAlpha = isSel ? 1 : 0.8; ctx.fillStyle = isSel ? '#111' : pc.bar ? pc.bar.col : '#888'; ctx.fill(); ctx.globalAlpha = 1;
        ctx.strokeStyle = isSel ? '#e2401c' : '#111'; ctx.lineWidth = isSel ? 2 : 0.8; ctx.stroke();
        for (const rp of returnPolys(pc, tv, P.t)) { poly(rp); ctx.fillStyle = '#fff'; ctx.fill(); ctx.strokeStyle = '#111'; ctx.lineWidth = 0.8; ctx.stroke(); }
      }
    }
    // numéros (ordre de pose dans la pièce) et barre où couper
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    for (const x of here(D)) for (const pc of x.res.pieces) {
      const tr = pc.tr, L = (pc.x1 - pc.x0) * z, isSel = pc === sel; if (L < 16 && !isSel) continue;
      const c = w2s(G.add(G.add(tr.a, G.mul(tr.d, ((pc.x0 + pc.x1) / 2) * (tr.sc || 1))), G.mul(tr.n, tv + 11 / z)));
      ctx.beginPath(); ctx.arc(c.x, c.y, isSel ? 10 : 8.5, 0, Math.PI * 2); ctx.fillStyle = isSel ? '#e2401c' : pc.bar ? pc.bar.col : '#888'; ctx.fill();
      ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.5; ctx.stroke();
      ctx.fillStyle = '#fff'; ctx.font = `700 ${pc.n > 99 ? 8 : 10}px "Inter Tight", Helvetica, Arial, sans-serif`; ctx.fillText(String(pc.n), c.x, c.y + 0.5);
      if (L > 80 && pc.bar) { /* barre et longueur, écrites le long du mur, à côté du numéro */
        const c2 = c, sd = G.sub(w2s(tr.b), w2s(tr.a)); let ang = Math.atan2(sd.y, sd.x); if (ang > Math.PI / 2) ang -= Math.PI; if (ang <= -Math.PI / 2) ang += Math.PI;
        ctx.save(); ctx.translate(c2.x, c2.y); ctx.rotate(ang); ctx.font = '600 9px "Inter Tight", Helvetica, Arial, sans-serif'; ctx.fillStyle = pc.bar.col; ctx.textAlign = 'left'; ctx.fillText(pc.bar.tag + ' · ' + mm(pc.raw), 13, 0.5); ctx.restore(); }
    }
    /* boutons d'angle : un rond « ∠ » par coin, ou la valeur relevée sur place */
    if (z >= ANGZ) for (const x of here(D)) for (const c of x.res.cornerList) {
      const q = w2s(cornerPos(c, tv, z)), v = c.inner ? c.alpha : 360 - c.alpha;
      if (c.measured) {
        const s = fmtDeg(v) + '°'; ctx.font = '700 10px "Inter Tight", Helvetica, Arial, sans-serif'; const w = ctx.measureText(s).width + 19, x0 = q.x - w / 2;
        ctx.fillStyle = '#111'; ctx.fillRect(x0, q.y - 8, w, 16); ctx.fillStyle = '#fff'; ctx.textAlign = 'left'; ctx.fillText(s, x0 + 14, q.y + 0.5);
        ctx.fillRect(x0 + 4, q.y - 1, 7, 5); ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.arc(x0 + 7.5, q.y - 1, 2.3, Math.PI, 0); ctx.stroke();
      } else {
        ctx.beginPath(); ctx.arc(q.x, q.y, 8, 0, Math.PI * 2); ctx.fillStyle = '#fff'; ctx.fill(); ctx.strokeStyle = '#111'; ctx.lineWidth = 1.2; ctx.stroke();
        ctx.fillStyle = '#111'; ctx.font = '700 11px "Inter Tight", Helvetica, Arial, sans-serif'; ctx.textAlign = 'center'; ctx.fillText('∠', q.x, q.y + 1);
      }
    }
    ctx.restore();
  };
  const ANGZ = 0.028, fmtDeg = (v) => fmt(Math.round(v * 10) / 10, Math.abs(v - Math.round(v)) < 0.05 ? 0 : 1);
  const cornerPos = (c, tv, z) => { let b = G.add(c.A.n, c.B.n); const l = G.len(b); b = l > 1e-6 ? G.mul(b, 1 / l) : c.A.n; return G.add(c.p, G.mul(b, (tv + 17 / z) * (c.inner ? 1.25 : 1))); };
  K.cornerAt = (w) => {
    const D = K.data(), P = D.P, z = S.view.z; if (z < ANGZ) return null; const tv = Math.max(P.t, 6 / z); let best = null, bd = 20 / z;
    for (const x of here(D)) for (const c of x.res.cornerList) { const d = G.dist(w, cornerPos(c, tv, z)); if (d < bd) { bd = d; best = { id: x.r.id, key: c.key }; } }
    return best;
  };
  K.tap = (w) => { const c = K.cornerAt(w); if (c) { K.editAngle(c.id, c.key); return true; } const h = K.hit(w); if (h) { K.select(h); return true; } K.state.sel = null; return false; };
  K.hit = (w) => {
    const D = K.data(), P = D.P, z = S.view.z, tv = Math.max(P.t, 6 / z), lim = tv + 16 / z; let best = null, bd = Infinity;
    for (const x of here(D)) for (const pc of x.res.pieces) {
      const tr = pc.tr, sc = tr.sc || 1, a = G.add(tr.a, G.mul(tr.d, pc.x0 * sc)), b = G.add(tr.a, G.mul(tr.d, pc.x1 * sc)), pr = G.projSeg(w, a, b);
      const side = G.dot(G.sub(w, pr.p), tr.n); if (side < -6 / z || pr.t < -0.02 || pr.t > 1.02) continue;
      const dd = G.dist(w, pr.p); if (dd < lim && dd < bd) { bd = dd; best = { id: x.r.id, n: pc.n }; }
    }
    return best;
  };
  K.select = (hit) => {
    K.state.sel = hit; S.sel = null; App.ui.refresh(); App.render();
    const pc = hit && findSel(K.data()); if (pc) App.toast(`${pc.room.name} n° ${pc.n} · ${mm(pc.raw)} mm · ${short(pc.e0)} / ${short(pc.e1)} · ${pc.bar ? (pc.bar.chute ? 'chute ' : 'barre ') + pc.bar.tag : 'barre ?'}`, 4500);
    const pn = document.getElementById('panel'); if (pn) pn.scrollTop = 0;
  };

  /* ---------- textes ---------- */
  const where = (pc) => { const tr = pc.tr; if (tr.src === 'obs') return 'muret / poteau'; if (tr.src === 'retour') return 'retour dans le passage'; return 'mur ' + PL.layout.wallName(tr.wall, pc.room.pts.length); };
  const short = (e) => (e.k === 'retour' ? 'retour d\'onglet' : e.k === 'onglet' ? `onglet ${String(e.saw).replace('.', ',')}°` : e.k === 'raccord' ? (e.biais ? 'biais 45°' : 'droite') : e.k === 'about' ? 'droite, aboutée' : 'droite');
  const label = (pc, D) => `${esc(pc.room.name || 'Pièce')}${D.scope === 'maison' && pc.floor.id !== S.p.floorId ? ' (' + esc(pc.floor.name) + ')' : ''} n° ${pc.n}`;
  K.text = () => {
    const D = K.data(), P = D.P, T = D.T, L = [];
    L.push(`Plinthes — ${P.name} ${P.t} × ${P.h} × ${P.L} mm`);
    L.push(`${fmt(T.ml, 1)} m de plinthe · ${T.bars} barres · ${T.boxes} cartons de ${P.perBox} · ${T.pieces} morceaux${T.returns ? ` + ${T.returns} retours d'onglet de ${P.t} mm (dans les chutes)` : ''}`);
    L.push(''); L.push('PLAN DE DÉBIT (longueurs pointe à pointe, en mm)');
    for (const b of D.bars) L.push(`${b.chute ? `Chute ${b.tag} (${Math.round(b.chute.len)} mm)` : `Barre ${b.tag}`} : ` + b.items.map((pc) => `${pc.room.name} n°${pc.n} ${Math.round(pc.raw)}`).join(' + ') + (b.left > 0.5 ? ` · chute ${Math.round(b.left)}` : ''));
    for (const x of D.rooms) {
      L.push(''); L.push(`${x.r.name.toUpperCase()}${D.scope === 'maison' ? ' (' + x.f.name + ')' : ''} — ${fmt(x.res.total / 1000, 2)} m`);
      for (const pc of x.res.pieces) L.push(`n°${pc.n} ${where(pc)} : ${Math.round(pc.raw)} mm (côté mur ${Math.round(pc.back)}) — ${pc.bar ? (pc.bar.chute ? 'chute ' : 'barre ') + pc.bar.tag : 'barre ?'} — ${PL.plinth.endText(pc.e0, P)} / ${PL.plinth.endText(pc.e1, P)}`);
    }
    return L.join('\n');
  };

  /* croquis d'un morceau vu de dessus : côté mur en haut, côté pièce en bas */
  function sketch(pc, P) {
    const W = 320, X0 = 54, len = Math.max(pc.back, 1), sx = 212 / len, th = 30, k = th / P.t;
    const X1 = X0 + len * sx, F0 = X0 + pc.fs * k, F1 = X1 + pc.fe * k, y0 = 34, y1 = y0 + th;
    const lab = (x, y, s, a = 'middle', w = 400) => `<text x="${x}" y="${y}" text-anchor="${a}" font-size="11" font-weight="${w}" fill="currentColor">${esc(s)}</text>`;
    return `<svg viewBox="0 0 ${W} 112" width="100%" style="display:block;color:var(--ink);max-width:420px">
      <line x1="${Math.min(X0, F0) - 10}" y1="${y0 - 1}" x2="${Math.max(X1, F1) + 10}" y2="${y0 - 1}" stroke="currentColor" stroke-width="3" opacity=".25"/>
      <polygon points="${X0},${y0} ${X1},${y0} ${F1},${y1} ${F0},${y1}" fill="${pc.bar ? pc.bar.col : '#999'}" fill-opacity=".85" stroke="currentColor" stroke-width="1.2"/>
      ${pc.e0.k === 'retour' ? `<polygon points="${X0 - th},${y0} ${X0},${y0} ${X0 - th},${y1}" fill="none" stroke="currentColor" stroke-width="1" stroke-dasharray="3 2"/>` : ''}${pc.e1.k === 'retour' ? `<polygon points="${X1},${y0} ${X1 + th},${y0} ${X1 + th},${y1}" fill="none" stroke="currentColor" stroke-width="1" stroke-dasharray="3 2"/>` : ''}
      ${lab((X0 + X1) / 2, y0 - 10, 'côté mur · ' + mm(pc.back) + ' mm', 'middle', 600)}
      ${lab((F0 + F1) / 2, y1 + 15, 'côté pièce · ' + mm(pc.front) + ' mm')}
      ${lab(Math.min(X0, F0) - 4, y1 + 34, short(pc.e0), 'start')}${lab(Math.max(X1, F1) + 4, y1 + 34, short(pc.e1), 'end')}
    </svg>`;
  }

  K.sketchHTML = (pc) => sketch(pc, K.P());

  /* ---------- vue 3D fixe de chaque bout, vue depuis sa place devant la scie : guide derrière, décor dessus ----------
     Un onglet de coin (ou un biais de raccord) devient une coupe inclinée : plateau à 0°, lame inclinée vers la gauche.
     Avec une lame qui penche à gauche, la pointe longue est dessous pour le morceau à gauche de la lame, dessus pour
     celui de droite. Le bout de départ et le bout d'arrivée d'une même plinthe ne tombent donc pas toujours du même
     côté : l'arrondi du haut de la plinthe passe alors côté vous ou côté guide (plinthe retournée bout pour bout).
     Repère : sur le mur, face au décor, la pose avance de droite à gauche (bout de départ à droite) ; à plat décor
     dessus, arrondi vers soi, le bout de départ est donc à gauche. */
  const cutOf = (e) => {
    if (e.k === 'onglet') return { bevel: e.saw, long: e.inner ? 'dos' : 'decor' };
    if (e.k === 'retour') return { bevel: 45, long: 'decor', retour: true };
    if (e.k === 'raccord' && e.biais) return { bevel: 45, long: e.after ? 'dos' : 'decor' };
    return { bevel: 0, long: null };
  };
  /* comment poser la plinthe pour couper ce bout (end 0 = départ, 1 = arrivée) */
  const sawPose = (e, end) => {
    const c = cutOf(e), dir = c.bevel ? (c.long === 'dos' ? 1 : -1) : end === 1 ? 1 : -1;
    const near = (end === 1 ? dir : -dir) === 1;
    return { c, dir, near, side: dir === 1 ? 'gauche' : 'droite', txt: `plinthe à ${dir === 1 ? 'gauche' : 'droite'} de la lame, arrondi ${near ? 'vers vous' : 'contre le guide'}` };
  };
  K.sawPose = sawPose;
  let evId = 0;
  function endView(e, side) {
    const end = side === 'left' ? 0 : 1, pose = sawPose(e, end), c = pose.c, dir = pose.dir, near = pose.near, id = 'plh' + ++evId;
    const W = 200, H = 118, T = 14, D = 60, r = 6, Lp = 104, tb = c.bevel ? Math.tan((c.bevel * Math.PI) / 180) : 0;
    const kx = 0.36 * dir, kz = 0.62, xc = dir === 1 ? 136 : 64, ox = dir === 1 ? 8 : 22, oy = 86;
    const P = (x, y, z) => [ox + x + kx * z, oy - y - kz * z], p = (x, y, z) => P(x, y, z).map((v) => v.toFixed(1)).join(',');
    const cx = (y) => xc - y * tb, far = xc - dir * Lp; /* plan de coupe : x = xc − y·tan(inclinaison), lame penchée à gauche */
    const poly = (pts, fill, st = 'stroke="#222" stroke-width="1"') => `<polygon points="${pts.join(' ')}" fill="${fill}" ${st} stroke-linejoin="round"/>`;
    const ln = (a, b, st) => `<line x1="${a[0].toFixed(1)}" y1="${a[1].toFixed(1)}" x2="${b[0].toFixed(1)}" y2="${b[1].toFixed(1)}" ${st}/>`;
    /* section de la plinthe (y, z) avec l'arrondi en haut, côté vous ou côté guide */
    const arc = (cy, cz, a0, a1) => { const o = []; for (let k = 0; k <= 6; k++) { const a = a0 + ((a1 - a0) * k) / 6; o.push([cy + r * Math.sin(a), cz + r * Math.cos(a)]); } return o; };
    const sec = near ? [[0, 0], [0, D], [T, D], [T, r], ...arc(T - r, r, 0, -Math.PI / 2).slice(1, -1), [T - r, 0]]
      : [[0, 0], [0, D], [T - r, D], ...arc(T - r, D - r, Math.PI / 2, 0).slice(1, -1), [T, D - r], [T, 0]];
    let g = `<defs><pattern id="${id}" width="4" height="4" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="4" height="4" fill="#fbe3dc"/><line x1="0" y1="0" x2="0" y2="4" stroke="#e2401c" stroke-width="1.4"/></pattern>
      <linearGradient id="${id}r" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f6f5f2"/><stop offset="1" stop-color="#9d978b"/></linearGradient></defs>`;
    /* table et guide (derrière la plinthe) */
    g += poly([p(-40, 0, -8), p(240, 0, -8), p(240, 0, D), p(-40, 0, D)], '#f4f2ee', 'stroke="none"');
    g += poly([p(-40, 0, D), p(240, 0, D), p(240, T + 16, D), p(-40, T + 16, D)], '#a9a499', 'stroke="#6b675f" stroke-width="1"');
    const gl = P(dir === 1 ? -6 : 176, T + 4, D); g += `<text x="${gl[0].toFixed(1)}" y="${gl[1].toFixed(1)}" font-size="9" fill="#fff" text-anchor="middle">guide</text>`;
    /* décor (dessus) : la partie plate, puis la bande de l'arrondi */
    const z0 = near ? r : 0, z1 = near ? D : D - r;
    g += poly([p(far, T, z0), p(cx(T), T, z0), p(cx(T), T, z1), p(far, T, z1)], '#efeeea');
    if (near) g += poly([p(far, T - r, 0), p(cx(T - r), T - r, 0), p(cx(T), T, r), p(far, T, r)], `url(#${id}r)`, 'stroke="#222" stroke-width="0.8"');
    else g += poly([p(far, T, D - r), p(cx(T), T, D - r), p(cx(T - r), T - r, D), p(far, T - r, D)], `url(#${id}r)`, 'stroke="#222" stroke-width="0.8"');
    /* l'arrondi, souligné en vert sur toute la longueur */
    const ra = near ? [T - r * 0.3, r * 0.3] : [T - r * 0.3, D - r * 0.3];
    g += ln(P(far, ra[0], ra[1]), P(cx(ra[0]), ra[0], ra[1]), 'stroke="#2f6f3e" stroke-width="3" stroke-opacity=".6" stroke-linecap="round"');
    /* chant côté vous */
    const yTop = near ? T - r : T;
    g += poly([p(far, 0, 0), p(cx(0), 0, 0), p(cx(yTop), yTop, 0), p(far, yTop, 0)], '#d4d0c7');
    /* bout coupé : la section hachurée, sur le plan de la lame */
    g += poly(sec.map(([y, z]) => p(cx(y), y, z)), `url(#${id})`);
    /* dos (dessous, sur la table) */
    g += ln(P(far, 0, 0), P(cx(0), 0, 0), 'stroke="#35322d" stroke-width="4"');
    /* la lame, penchée vers la gauche, et la verticale pour l'angle */
    const a = P(cx(-7), -7, 0), b = P(cx(T + 28), T + 28, 0);
    g += ln(a, b, 'stroke="#e2401c" stroke-width="2.4" stroke-dasharray="5 3"');
    if (c.bevel) { const q0 = P(xc, 0, 0); g += ln(q0, [q0[0], q0[1] - T - 28], 'stroke="#222" stroke-width="1" stroke-dasharray="2 2"'); }
    g += `<text x="${(a[0] + (dir === 1 ? 4 : -4)).toFixed(1)}" y="${(a[1] + 6).toFixed(1)}" font-size="9" font-weight="600" fill="#e2401c" text-anchor="${dir === 1 ? 'start' : 'end'}">lame${c.bevel ? ' ' + String(c.bevel).replace('.', ',') + '°' : ''}</text>`;
    /* pointe longue */
    const lp = c.long === 'dos' ? P(cx(0), 0, 0) : c.long === 'decor' ? P(cx(T), T, near ? r : 0) : null;
    if (lp) g += `<circle cx="${lp[0].toFixed(1)}" cy="${lp[1].toFixed(1)}" r="3.6" fill="#e2401c" stroke="#fff" stroke-width="1.2"/>`;
    /* repères : arrondi, décor, dos, et votre place */
    const ar = near ? P(far + dir * 22, T - r / 2, r / 2) : P(far + dir * 22, T - r / 2, D - r / 2);
    const at = near ? [ar[0], oy + 18] : [ar[0], ar[1] - 16];
    g += ln(ar, at, 'stroke="#2f6f3e" stroke-width="1"') + `<circle cx="${ar[0].toFixed(1)}" cy="${ar[1].toFixed(1)}" r="2" fill="#2f6f3e"/>`;
    g += `<text x="${at[0].toFixed(1)}" y="${(near ? at[1] + 10 : at[1] - 2).toFixed(1)}" font-size="10" font-weight="600" fill="#2f6f3e" text-anchor="middle">arrondi</text>`;
    const dl = P((far + cx(T)) / 2, T, D / 2); g += `<text x="${dl[0].toFixed(1)}" y="${(dl[1] + 3).toFixed(1)}" font-size="10" fill="#6b675f" text-anchor="middle">décor</text>`;
    const ol = P(far + dir * 66, 0, 0); g += `<text x="${ol[0].toFixed(1)}" y="${(ol[1] + 12).toFixed(1)}" font-size="9" fill="#35322d" text-anchor="middle">dos dessous</text>`;
    g += `<text x="${dir === 1 ? 150 : 50}" y="${H - 2}" font-size="9" fill="#6b675f" text-anchor="middle">▲ vous</text>`;
    const title = end === 0 ? 'Bout de départ' : 'Bout d\'arrivée';
    const set = c.bevel ? `Lame inclinée <b>${String(c.bevel).replace('.', ',')}°</b>, plateau 0° · pointe longue <b>${c.long === 'dos' ? 'dessous (dos)' : 'dessus (décor)'}</b>${c.retour ? ' + petit retour' : ''}` : '<b>Coupe droite</b> : lame et plateau à 0°';
    return `<figure class="plev"><figcaption><b>${title}</b> · <span style="color:#2f6f3e">arrondi ${near ? 'vers vous' : 'contre le guide'}</span></figcaption><svg viewBox="0 0 ${W} ${H}" width="100%">${g}</svg><p>${set} · plinthe à <b>${pose.side}</b> de la lame</p></figure>`;
  }
  K.cutOf = cutOf; K.endView = endView;
  K.endViews = (pc) => `<div class="plevs">${endView(pc.e0, 'left')}${endView(pc.e1, 'right')}</div><p class="hint2" style="margin-top:2px">Vu depuis votre place devant la scie : plinthe à plat, décor dessus, guide derrière. En vert, l'arrondi du haut de la plinthe : selon le bout, il va vers vous ou contre le guide (vous retournez la plinthe bout pour bout). Point rouge : la pointe longue, celle qu'on mesure. Scie qui s'incline vers la gauche.</p>`;
  /* ---------- panneau ---------- */
  const seg = (a, cur, opts) => `<div class="seg sm">${opts.map(([v, t]) => `<button data-a="${a}" data-v="${v}" aria-pressed="${cur === v}">${t}</button>`).join('')}</div>`;
  const det = (k, title, body) => `<details data-pd="${k}" ${K.state.open[k] ? 'open' : ''}><summary>${title}</summary>${body}</details>`;
  K.panel = () => {
    const D = K.data(), P = D.P, T = D.T, f = App.floor(), sel = findSel(D), H = here(D);
    const scopeTxt = { piece: 'pièce par pièce, en reprenant les chutes des pièces déjà coupées', etage: 'chutes partagées sur tout l\'étage', maison: 'chutes partagées dans toute la maison' }[D.scope];
    const sr = !sel && S.sel && S.sel.id ? App.byId(S.sel.id) : null, selRoom = sr && sr.kind === 'piece' ? sr : null;
    let h = `<div class="seg"><button data-a="pl-view" data-v="parquet">Parquet</button><button data-a="pl-view" data-v="plinthes" aria-pressed="true">Plinthes</button></div>${sel ? pieceCard(sel, D) : selRoom ? roomCard(selRoom, D.rooms.find((y) => y.r === selRoom), D) : ''}
      <h2>Plinthes · ${esc(D.scope === 'maison' ? 'toute la maison' : f.name)}</h2>
      <p class="lead">${esc(P.name)} — ${P.t} × ${P.h} × ${P.L} mm${P.perBox ? ', cartons de ' + P.perBox : ''}</p>
      <div class="kpis"><div><b>${fmt(T.ml, 1)}</b><span>m de plinthe</span></div><div><b>${T.bars}</b><span>barres de ${fmt(P.L / 1000, 2)} m</span></div><div><b>${T.boxes}</b><span>carton${T.boxes > 1 ? 's' : ''} de ${P.perBox}</span></div></div>
      <p>${T.pieces} morceaux, ${T.cin} angles rentrants, ${T.cout} sortants, ${T.miters} coupes d'onglet${T.returns ? `, ${T.returns} retours d'onglet (petits morceaux de ${P.t} mm à couper dans les chutes)` : ''}. ${T.chutes ? `${T.chutes} chute${T.chutes > 1 ? 's' : ''} réutilisée${T.chutes > 1 ? 's' : ''} en plus des barres. ` : ''}Chutes : ${fmt(T.left / 1000, 1)} m (${T.mat ? Math.round((100 * T.left) / T.mat) : 0} %)${T.keep.length ? `, dont ${T.keep.length} de plus de ${fmt(P.minOff / 10)} cm à garder` : ''} — ${scopeTxt}.</p>
      ${doorBlock(P)}
      <div class="field"><label>Optimiser les chutes</label></div>${seg('pl-scope', D.scope, [['piece', 'Par pièce'], ['etage', 'Par étage'], ['maison', 'Toute la maison']])}
      <p class="hint2"><b style="color:var(--ink)">Sur le plan</b>, chaque morceau porte son numéro de pose dans la pièce, en partant d'une porte ; la couleur et le « B » (ou « C » pour une chute) donnent la barre où le couper. Touchez une plinthe pour sa fiche de coupe, ou l'intérieur d'une pièce pour la relever et la couper pas à pas.</p>`;
    h += det('debit', `Plan de débit — ${T.bars} barres${T.chutes ? ` + ${T.chutes} chute${T.chutes > 1 ? 's' : ''}` : ''}`, `<div class="plbars">${D.bars.map((b) => barRow(b, D)).join('')}</div>
      <div class="row" style="margin-top:10px"><button class="btn sm" data-a="pl-copy">Copier la liste de coupe</button><button class="btn sm ghost" data-a="pl-dl">Télécharger (.txt)</button></div>`);
    if (D.scope === 'piece') {
      const C = K.chutes(), free = C.filter((c) => !c.used), plan = new Set(D.bars.filter((b) => b.chute).map((b) => b.chute.id));
      const who = (id) => esc((App.byId(id) || {}).name || 'une pièce');
      h += det('chutes', `Chutes réutilisables — ${free.length} libre${free.length > 1 ? 's' : ''}`, `${C.length ? `<div class="plchs">${C.slice().sort((a, b) => !!a.used - !!b.used || b.len - a.len).map((c) => `<div class="field"><label><b>C${c.no}</b> · ${mm(c.len)} mm <small style="color:var(--ink-2)">${esc(c.fromName || '')}${c.used ? ' · utilisée dans ' + who(c.used) : plan.has(c.id) ? ' · prévue dans le plan' : ''}</small></label>${c.used ? '' : `<button class="btn sm ghost" data-a="pl-chdel" data-v="${esc(c.id)}" aria-label="Retirer la chute C${c.no}">Retirer</button>`}</div>`).join('')}</div>` : '<p>Aucune pour l\'instant.</p>'}
        <div class="row" style="margin-top:8px"><button class="btn sm" data-a="pl-chadd">Ajouter une chute</button></div>
        <p class="hint2">Quand une pièce est entièrement coupée, ses restes de plus de ${fmt(P.minOff / 10)} cm s'ajoutent ici (C1, C2…), et la pièce suivante s'en sert avant d'entamer une barre neuve. Le bout déjà coupé d'une chute est toujours recoupé : on compte ${P.t} mm pour ça. Retirez une chute abîmée ou perdue ; ajoutez celles que vous aviez déjà.</p>`);
    }
    h += det('rooms', 'Pièces avec plinthes', `${App.rooms().map((r) => { const x = D.rooms.find((y) => y.r.id === r.id); return `<div class="field"><label>${esc(r.name || 'Pièce')}${x ? ` <small style="color:var(--ink-2)">${fmt(x.res.total / 1000, 2)} m · ${x.res.pieces.length} morceaux</small>` : ''}</label><input type="checkbox" data-c="pl-room" data-id="${r.id}" ${K.on(r) ? 'checked' : ''}></div>`; }).join('')}
      ${H.some((x) => x.res.excluded.length) ? `<p style="margin-top:10px"><b>Murs sans plinthe</b></p>${H.flatMap((x) => x.res.excluded.map((tr) => `<div class="field"><label>${esc(x.r.name)} · ${tr.src === 'mur' ? 'mur ' + PL.layout.wallName(tr.wall, x.r.pts.length) : 'muret'} (${fmt(tr.len / 1000, 2)} m)</label><button class="btn sm ghost" data-a="pl-on" data-v="${x.r.id}|${tr.key}">Rétablir</button></div>`)).join('')}` : ''}
      <p class="hint2">Par défaut, les pièces en parquet. Pour ne pas poser de plinthe sur un mur (derrière un meuble encastré…), touchez-la sur le plan puis « Pas de plinthe sur ce mur ».</p>`);
    const furn = furnitureAgainstWalls(H);
    if (furn.length) h += det('furn', 'Meubles contre les murs', `${furn.map((s) => `<div class="field"><label>${esc(s.name || 'Meuble')} <small style="color:var(--ink-2)">${esc((App.byId(s._room) || {}).name || '')}</small></label><input type="checkbox" data-c="pl-furn" data-id="${s.id}" ${s.noPlinth ? '' : 'checked'}></div>`).join('')}<p class="hint2">Coché : la plinthe passe derrière le meuble. Décochez une armoire ou un meuble fixé au mur : la plinthe s'arrête de chaque côté.</p>`);
    const num = (k, lab, unit) => `<div class="field"><label>${lab}</label><div class="unit"><input data-c="pl-f:${k}" inputmode="decimal" value="${P[k] ?? ''}"><span>${unit}</span></div></div>`;
    h += det('ref', 'Référence et réglages', `<div class="field"><label>Nom</label><input data-c="pl-f:name" value="${esc(P.name)}"></div>
      ${num('L', 'Longueur d\'une barre', 'mm')}${num('h', 'Hauteur', 'mm')}${num('t', 'Épaisseur', 'mm')}${num('perBox', 'Barres par carton', '')}
      <div class="field"><label>Angles rentrants</label></div>${seg('pl-inner', P.inner, [['onglet', 'Onglet 45°'], ['droit', 'Coupe droite aboutée']])}
      <div class="field"><label>Aux chambranles des portes</label></div>${seg('pl-door', P.doorEnd, [['retour', 'Retour d\'onglet'], ['droit', 'Coupe droite']])}
      <div class="field"><label>Aux bouts visibles (escalier, bout libre)</label></div>${seg('pl-free', P.freeEnd, [['retour', 'Retour d\'onglet'], ['droit', 'Coupe droite']])}
      <p class="hint2">Retour d'onglet : le bout de la plinthe est coupé à 45°, et un petit morceau de ${P.t} mm, coupé lui aussi à 45°, revient vers le mur pour cacher la tranche. Utile quand la plinthe est plus épaisse que le chambranle.</p>
      <div class="field"><label>Raccords sur les murs plus longs qu'une barre</label></div>${seg('pl-joint', P.joint, [['biais', 'Biais 45°'], ['droit', 'Coupe droite']])}
      ${num('kerf', 'Trait de scie', 'mm')}${num('minPiece', 'Plus petit morceau en raccord', 'mm')}${num('minOff', 'Chute à garder à partir de', 'mm')}
      ${num('chamb', 'Retrait aux autres portes (entrée, coulissantes…), de chaque côté', 'mm')}
      <div class="field"><label>Plinthes dans la visite 3D</label><input type="checkbox" data-c="pl-3d" ${P.show3d ? 'checked' : ''}></div>
      <p class="hint2">Les portes de 73 et de 83 se règlent avec leur largeur hors chambranles, en haut du panneau ; ce retrait ne sert qu'aux autres portes. Les angles qui ne font pas 90° sont toujours coupés en onglet (moitié de l'angle).</p>`);
    h += `<div class="pltips"><p><b>Avant de couper</b></p><ul>${tips(D).map((t) => `<li>${t}</li>`).join('')}</ul></div>`;
    return h;
  };
  function doorBlock(P) {
    const n = K.doorCount(), o = P.doorOuter || {}; if (!n[73] && !n[83]) return '';
    const btn = (c) => n[c] ? `<button class="plm${o[c] > 0 ? ' on' : ''}" data-a="pl-door-w" data-v="${c}"><small>portes de ${c} · ${n[c]} porte${n[c] > 1 ? 's' : ''}</small><b>${o[c] > 0 ? '🔒 ' + mm(o[c]) + ' mm' : 'à mesurer'}</b><small>${o[c] > 0 ? 'hors chambranles' : 'largeur hors chambranles'}</small></button>` : '';
    return `<p style="margin:12px 0 0"><b>Chambranles</b> — ${P.doorEnd === 'retour' ? 'retour d\'onglet' : 'coupe droite'} contre chaque chambranle</p><div class="plms">${btn('73')}${btn('83')}</div>`;
  }
  function pieceCard(pc, D) {
    const P = D.P, b = pc.bar, others = b ? b.items.filter((x) => x !== pc) : [], x = D.rooms.find((y) => y.r === pc.room), N = x ? x.res.pieces.length : pc.n;
    const tr = pc.tr, lenTxt = tr.pieces.length > 1 ? ` — mur de ${fmt(tr.len / 1000, 2)} m en ${tr.pieces.length} morceaux` : '';
    return `<div class="plcard"><div class="plh"><b>${label(pc, D)}</b><span style="background:${b ? b.col : '#999'}">${b ? (b.chute ? 'Chute ' : 'Barre ') + b.tag : 'Barre ?'}</span></div>
      <p class="lead" style="margin:2px 0 6px">${esc(where(pc))}${lenTxt}</p>
      ${sketch(pc, P)}
      ${K.endViews(pc)}
      <p style="margin:6px 0"><b>À couper : ${mm(pc.raw)} mm</b> pointe à pointe</p>
      <ul class="plends"><li><b>Bout de départ :</b> ${esc(PL.plinth.endText(pc.e0, P))}</li><li><b>Bout d'arrivée :</b> ${esc(PL.plinth.endText(pc.e1, P))}</li></ul>
      ${measureRow(pc, x)}
      ${b ? `<p class="note">Dans ${b.chute ? 'la chute' : 'la barre'} ${b.tag}${others.length ? ' avec ' + others.map((o) => `${label(o, D)} (${mm(o.raw)})`).join(', ') : ', seul'}${b.left > 0.5 ? ` — chute ${mm(b.left)} mm` : ''}.</p>` : ''}
      <div class="row" style="margin-top:8px"><button class="btn sm" data-a="pl-step" data-v="-1" ${pc.n <= 1 ? 'disabled' : ''} style="flex:1">‹ n° ${pc.n - 1 || ''}</button><button class="btn sm" data-a="pl-step" data-v="1" ${pc.n >= N ? 'disabled' : ''} style="flex:1">n° ${pc.n < N ? pc.n + 1 : ''} ›</button></div>
      <button class="btn sm ghost" data-a="pl-off" data-v="${pc.room.id}|${tr.key}" style="margin-top:6px">Pas de plinthe sur ce mur</button></div>`;
  }
  /* relevés sur place : angle de chaque bout en coin, longueur réelle du mur */
  const angBtn = (c, r, lab) => { const v = c.inner ? c.alpha : 360 - c.alpha, cv = c.inner ? c.cut : 360 - c.cut, tilt = c.cut != null && Math.abs(c.cut - c.alpha) > 0.05; return `<button class="plm${c.measured ? ' on' : ''}" data-a="pl-ang" data-v="${r.id}|${c.key}"><small>${lab}</small><b>${c.measured ? '🔒 ' : ''}${fmtDeg(v)}°</b><small>${tilt ? `plinthes à ${fmtDeg(cv)}° (cales)` : c.measured ? 'relevé' : 'plan · toucher pour saisir'}</small></button>`; };
  const lenBtn = (tr, r, lab) => `<button class="plm${tr.lenM ? ' on' : ''}" data-a="pl-len" data-v="${r.id}|${tr.mkey}"><small>${lab}</small><b>${tr.lenM ? '🔒 ' : ''}${mm(tr.lenM || tr.len)}</b><small>${tr.lenM ? 'relevée' : 'plan · toucher pour saisir'}${tr.shim ? ` · cale ${fmt(tr.shim, tr.shim % 1 ? 1 : 0)}` : ''}</small></button>`;
  function measureRow(pc, x) {
    if (!x) return ''; const tr = pc.tr, L = x.res.cornerList, r = x.r, out = [];
    if (pc === tr.pieces[0]) { const c = L.find((y) => y.B === tr); if (c) out.push(angBtn(c, r, `angle n° ${c.nA}/${c.nB}`)); }
    out.push(lenBtn(tr, r, 'longueur du mur'));
    out.push(`<button class="plm${tr.shim ? ' on' : ''}" data-a="pl-shim" data-v="${r.id}|${tr.mkey}"><small>cale derrière</small><b>${tr.shim ? '🔒 ' + fmt(tr.shim, tr.shim % 1 ? 1 : 0) + ' mm' : 'aucune'}</b><small>${tr.shim ? 'plinthe décollée du mur' : 'toucher pour en déclarer une'}</small></button>`);
    if (pc === tr.pieces[tr.pieces.length - 1]) { const c = L.find((y) => y.A === tr); if (c) out.push(angBtn(c, r, `angle n° ${c.nA}/${c.nB}`)); }
    return `<div class="plms">${out.join('')}</div>${tr.spts && tr.spts.length ? `<p class="hint2">Cales à un endroit : ${tr.spts.map((q) => `${fmt(q.s, q.s % 1 ? 1 : 0)} mm à ${fmt(q.x / 10, q.x % 10 ? 1 : 0)} cm du début du mur`).join(', ')} (modifiables dans « Relever la pièce pas à pas »).</p>` : ''}`;
  }
  /* cales à préparer pour la pièce, par couleur */
  function shimNeeds(x) {
    const n = {}; let odd = 0; const add = (s, st, k = 1) => { const L = st || K.shimStack(s); if (!L) { odd += k; return; } L.forEach((c) => { n[c] = (n[c] || 0) + k; }); };
    for (const tr of x.res.walls) { const len = tr.lenM || tr.len; if (tr.shim) add(tr.shim, null, Math.floor(Math.max(0, len - 50) / 400) + 1); for (const q of tr.spts || []) add(q.s, q.st); }
    const ks = Object.keys(n).sort((a, b) => a - b); if (!ks.length && !odd) return '';
    return `<p style="margin:10px 0 0"><b>Cales à préparer</b> — ${ks.map((k) => `${K.shimChips([+k])}${n[k]} ${K.shimCol(+k).n}${n[k] > 1 && K.shimCol(+k).n !== 'marron' ? 's' : ''} (${k} mm)`).join(' · ')}${odd ? ` · ${odd} d'une autre épaisseur` : ''}</p>`;
  }
  function roomCard(r, x, D) {
    if (!x) return `<div class="plcard"><div class="plh"><b>${esc(r.name || 'Pièce')}</b></div><p>Pas de plinthes dans cette pièce.</p><button class="btn sm" data-a="pl-roomon" data-v="${r.id}">Ajouter des plinthes ici</button></div>`;
    const bars = new Set(x.res.pieces.map((pc) => pc.bar)), done = (r.plinthDone || []).length;
    return `<div class="plcard"><div class="plh"><b>${esc(r.name || 'Pièce')}</b><span style="background:var(--ink)">${fmt(x.res.total / 1000, 2)} m</span></div>
      <div class="plwgo"><button class="btn red" data-a="pl-wz" data-v="${r.id}|releve">Relever la pièce pas à pas</button><button class="btn" data-a="pl-wz" data-v="${r.id}|coupe">Couper les plinthes une par une${done ? ` (${done}/${x.res.pieces.length})` : ''}</button></div>
      <p style="margin:4px 0">${x.res.pieces.length} morceaux, ${x.res.corners.in} angles rentrants, ${x.res.corners.out} sortants${D.scope === 'piece' ? (() => { const nb = [...bars].filter((b) => b && !b.chute).length, nc = bars.size - nb; return `, ${nb} barre${nb > 1 ? 's' : ''} neuve${nb > 1 ? 's' : ''}${nc ? ` + ${nc} chute${nc > 1 ? 's' : ''} (${[...bars].filter((b) => b && b.chute).map((b) => b.tag).join(', ')})` : ''}`; })() : ` — dans ${bars.size} barres (chutes partagées)`}.</p>
      <p style="margin:10px 0 0"><b>Relevé des angles</b> — ${x.res.cornerList.filter((c) => c.measured).length} sur ${x.res.cornerList.length}</p>
      <div class="plms">${x.res.cornerList.map((c) => angBtn(c, r, `n° ${c.nA}/${c.nB} · ${c.inner ? 'rentrant' : 'sortant'}`)).join('')}</div>
      ${shimNeeds(x)}
      <p style="margin:10px 0 0"><b>Relevé des murs</b> — ${x.res.walls.filter((t) => t.lenM).length} sur ${x.res.walls.length}</p>
      <div class="plms">${x.res.walls.map((t) => lenBtn(t, r, `n° ${t.pieces[0].n}${t.pieces.length > 1 ? '–' + t.pieces[t.pieces.length - 1].n : ''}`)).join('')}</div>
      <p style="margin:10px 0 0"><b>Morceaux</b></p>
      <div class="plist">${x.res.pieces.map((pc) => `<button data-a="pl-sel" data-v="${r.id}|${pc.n}"><i style="background:${pc.bar ? pc.bar.col : '#999'}">${pc.n}</i>${mm(pc.raw)}<small>${esc(short(pc.e0))} · ${esc(short(pc.e1))}</small></button>`).join('')}</div></div>`;
  }
  function barRow(b, D) {
    const P = D.P;
    return `<div class="plbar"><div class="plbh"><b>${b.tag}</b><span>${b.chute ? `<small>chute de ${mm(b.chute.len)} mm${b.chute.fromName ? ' · ' + esc(b.chute.fromName) : ''}</small> ` : ''}${b.items.map((pc) => `<a data-a="pl-sel" data-v="${pc.room.id}|${pc.n}">${label(pc, D)} · ${mm(pc.raw)}</a>`).join(' + ')}${b.left > 0.5 ? ` <em>chute ${mm(b.left)}</em>` : ''}</span></div>
      <div class="plb">${b.items.map((pc) => `<span style="flex:${Math.min(P.L, pc.raw + (pc.raw >= P.L - 0.5 ? 0 : P.kerf))} 0 0;background:${b.col}">${pc.n}</span>`).join('')}${b.left > 0.5 ? `<em style="flex:${b.left} 0 0"></em>` : ''}</div></div>`;
  }
  function furnitureAgainstWalls(H) {
    const out = [];
    for (const x of H) for (const s of App.shapesOn(S.p.floorId)) {
      if (s.kind !== 'meuble' || !s.pts || out.includes(s) || !touches(x.r, s.pts)) continue;
      if (s.pts.some((p) => G.distPointPoly(p, x.r.pts) < 60)) { s._room = x.r.id; out.push(s); }
    }
    return out;
  }
  function tips(D) {
    const P = D.P, pq = S.p.parquet || {}, out = [], cal = App.calepinage(), gap = (cal && cal.P && cal.P.gap) || pq.gap || 0;
    out.push('Relevez les angles sur place : touchez un rond « ∠ » sur le plan (zoomez sur la pièce) et tapez la valeur lue sur votre rapporteur. Les longueurs se relèvent dans la fiche d\'une plinthe. Chaque relevé est verrouillé : il ne bouge plus, ni avec les autres saisies, ni avec le plan.');
    out.push('Coupez les onglets 1 à 2 mm trop longs, puis ajustez.');
    if (gap) out.push(gap <= P.t ? `Le jeu de dilatation du parquet (${gap} mm) est bien caché par la plinthe de ${P.t} mm.` : `<b>Attention :</b> le jeu de dilatation (${gap} mm) dépasse l'épaisseur de la plinthe (${P.t} mm). Prévoyez un quart-de-rond ou une plinthe plus épaisse.`);
    if (pq.lay === 'flottante') out.push('Parquet flottant : fixez les plinthes au mur (colle ou clous), jamais au parquet, et sans appuyer dessus, pour qu\'il puisse bouger.');
    out.push('Collez les onglets sortants entre eux ; un trait de mastic acrylique blanc en haut, le long du mur, cache les petits jours.');
    const low = (S.p.points || []).filter((q) => q.floor === S.p.floorId && q.kind === 'elec' && q.h != null && q.h * 10 - 40 < P.h);
    if (low.length) out.push(`<b>Attention :</b> ${low.length} prise${low.length > 1 ? 's' : ''} ou sortie${low.length > 1 ? 's' : ''} à moins de ${fmt((P.h + 40) / 10)} cm du sol : la plinthe de ${fmt(P.h / 10, 1)} cm la touche, il faudra l'entailler.`);
    return out;
  }
  K.bind = (panel) => { panel.querySelectorAll('details[data-pd]').forEach((d) => d.addEventListener('toggle', () => { K.state.open[d.dataset.pd] = d.open; })); };

  /* ---------- actions ---------- */
  const setP = (o) => App.mutate((Q) => { const q = Q.plinth || {}; Q.plinth = Object.assign({}, q, q.v !== 2 ? { v: 2, scope: 'piece' } : {}, o); });
  K.view = (v) => { S.calView = v; S.boardSel = null; K.state.sel = null; if (S.mode !== 'calepinage') App.ui.setMode('calepinage'); else { S.sel = null; App.ui.refresh(); App.render(); } };
  K.act = async (a, v) => {
    const D = K.data();
    switch (a) {
      case 'pl-view': K.view(v); break;
      case 'pl-scope': setP({ scope: v }); break;
      case 'pl-inner': setP({ inner: v }); break;
      case 'pl-joint': setP({ joint: v }); break;
      case 'pl-door': setP({ doorEnd: v }); break;
      case 'pl-free': setP({ freeEnd: v }); break;
      case 'pl-sel': { const [id, n] = v.split('|'); const r = App.byId(id); if (r && r.floor !== S.p.floorId && App.ui.switchFloor) App.ui.switchFloor(r.floor); K.state.sel = { id, n: +n }; S.sel = null; App.ui.refresh(); App.render(); const pn = document.getElementById('panel'); if (pn) pn.scrollTop = 0; break; }
      case 'pl-step': { const s = K.state.sel; if (!s) break; const x = D.rooms.find((y) => y.r.id === s.id); if (!x) break; const n = Math.max(1, Math.min(x.res.pieces.length, s.n + +v)); K.state.sel = { id: s.id, n }; App.ui.refresh(); App.render(); break; }
      case 'pl-off': case 'pl-on': { const [id, key] = v.split('|'); K.state.sel = null; App.mutate((Q) => { const r = Q.shapes.find((x) => x.id === id); if (!r) return; const off = new Set(r.plinthOff || []); if (a === 'pl-off') off.add(key); else off.delete(key); r.plinthOff = [...off]; }); break; }
      case 'pl-door-w': K.editDoor(v); break;
      case 'pl-chadd': K.addChute(); break;
      case 'pl-chdel': App.mutate((Q) => { if (Q.plinth && Q.plinth.chutes) Q.plinth.chutes = Q.plinth.chutes.filter((c) => c.id !== v || c.used); }); App.toast('Chute retirée'); break;
      case 'pl-wz': { const [id, mode] = v.split('|'); K.wizard(id, mode); break; }
      case 'pl-ang': { const [id, k] = v.split('|'); K.editAngle(id, k); break; }
      case 'pl-shim': { const [id, k] = v.split('|'); K.editShim(id, k); break; }
      case 'pl-len': { const [id, k] = v.split('|'); K.editLen(id, k); break; }
      case 'pl-roomon': App.mutate((Q) => { const r = Q.shapes.find((x) => x.id === v); if (r) r.plinth = true; }); break;
      case 'pl-copy': try { await navigator.clipboard.writeText(K.text()); App.toast('Liste de coupe copiée'); } catch (e) { App.toast('Copie refusée par le navigateur'); } break;
      case 'pl-dl': App.download(`plinthes-${D.scope === 'maison' ? 'maison' : App.floor().name}.txt`, K.text(), 'text/plain'); break;
    }
  };
  K.change = (c, val, t) => {
    if (c === 'pl-room') { const id = t.dataset.id; App.mutate((Q) => { const r = Q.shapes.find((x) => x.id === id); if (r) r.plinth = !!val; }); return; }
    if (c === 'pl-furn') { const id = t.dataset.id; App.mutate((Q) => { const s = Q.shapes.find((x) => x.id === id); if (s) { if (val) delete s.noPlinth; else s.noPlinth = true; } }); return; }
    if (c === 'pl-3d') { setP({ show3d: !!val }); return; }
    if (c.startsWith('pl-f:')) {
      const f = c.slice(5); if (f === 'name') { setP({ name: val }); return; }
      const v = parseFloat(String(val).replace(',', '.'));
      const lim = { L: [300, 6000], h: [10, 300], t: [3, 60], perBox: [1, 100], kerf: [0, 10], minPiece: [0, 1500], minOff: [0, 3000], chamb: [0, 200] }[f];
      if (!lim || !(v >= lim[0] && v <= lim[1])) { App.toast(`Valeur entre ${lim ? lim[0] : 0} et ${lim ? lim[1] : 0}`); App.ui.refresh(true); return; }
      setP({ [f]: v });
    }
  };
})();

/* Saisie des relevés sur place : une fenêtre simple, gros chiffres, + / − pour ajuster, clavier numérique du téléphone. */
(function () {
  const PL = globalThis.PL, App = globalThis.App, S = App.state, K = App.plinth;
  const fmt = (v, d) => Number(v).toLocaleString('fr-FR', { minimumFractionDigits: d, maximumFractionDigits: d });
  const num = (s) => parseFloat(String(s).replace(',', '.').replace(/[^\d.]/g, ''));
  const find = (id) => { const D = K.data(); return D.rooms.find((y) => y.r.id === id); };
  /* fenêtre : html du contenu, pas des boutons + / −, aperçu ; resolve(valeur | null = revenir au plan | undefined = annuler, suivant) */
  function sheet({ title, sub, value, unit, steps, help, preview, canReset, next, min, max, dec }) {
    return new Promise((res) => {
      const m = document.getElementById('modal'), box = document.getElementById('modalBox');
      const show = (v) => (dec ? fmt(v, dec) : String(Math.round(v)));
      box.innerHTML = `<h4>${title}</h4><p style="margin:0 0 12px">${sub}</p>
        <div class="plin"><input id="plv" inputmode="decimal" enterkeyhint="done" autocomplete="off" value="${show(value)}"><span>${unit}</span></div>
        <div class="plst">${steps.map((s) => `<button class="btn" data-s="${s}">${s > 0 ? '+' : '−'} ${fmt(Math.abs(s), dec && Math.abs(s) < 1 ? 1 : 0)}</button>`).join('')}</div>
        <p id="plpv" class="plpv"></p><p style="font-size:13px">${help}</p>
        <div class="row" style="justify-content:space-between;margin-top:14px;flex-wrap:wrap;gap:8px">${canReset ? '<button class="btn ghost" data-k="reset">Revenir au plan</button>' : '<span></span>'}<span class="row" style="gap:8px"><button class="btn ghost" data-k="cancel">Annuler</button>${next ? '<button class="btn" data-k="next">Enregistrer, suivant ›</button>' : ''}<button class="btn red" data-k="ok">Enregistrer</button></span></div>`;
      m.hidden = false;
      const inp = box.querySelector('#plv'), pv = box.querySelector('#plpv');
      const upd = () => { const v = num(inp.value); pv.innerHTML = v >= min && v <= max ? preview(v) : `Entrez une valeur entre ${show(min)} et ${show(max)} ${unit}.`; };
      upd(); setTimeout(() => { inp.focus(); inp.select(); }, 40);
      inp.oninput = upd;
      const done = (k) => { const v = num(inp.value); if ((k === 'ok' || k === 'next') && !(v >= min && v <= max)) { inp.focus(); return; } m.hidden = true; box.onclick = null; m.onclick = null; box.onkeydown = null; res(k === 'ok' || k === 'next' ? { v, next: k === 'next' } : k === 'reset' ? { v: null } : undefined); };
      const t0 = performance.now(), ghost = () => performance.now() - t0 < 450; /* le clic fantôme qui suit un toucher ne doit rien valider */
      box.onclick = (e) => { if (ghost()) return; const s = e.target.closest('[data-s]'); if (s) { const v = (num(inp.value) || value) + +s.dataset.s; inp.value = show(Math.max(min, Math.min(max, Math.round(v * 10) / 10))); upd(); return; } const b = e.target.closest('[data-k]'); if (b) done(b.dataset.k); };
      m.onclick = (e) => { if (!ghost() && e.target === m) done('cancel'); };
      box.onkeydown = (e) => { if (e.key === 'Enter') { e.preventDefault(); done('ok'); } else if (e.key === 'Escape') done('cancel'); };
    });
  }
  K.editAngle = async (id, key) => {
    const x = find(id); if (!x) return; const L = x.res.cornerList, i = L.findIndex((c) => c.key === key); const c = L[i]; if (!c) return;
    const P = K.P(), plan = c.inner ? c.plan : 360 - c.plan, cur = c.inner ? c.alpha : 360 - c.alpha;
    const r = await sheet({
      title: `Angle ${c.inner ? 'rentrant' : 'sortant'} · ${x.r.name}`, sub: `Entre les plinthes n° ${c.nA} et n° ${c.nB}. Plan : ${fmt(plan, Math.abs(plan - Math.round(plan)) < 0.05 ? 0 : 1)}°${c.measured ? ' · relevé actuel verrouillé' : ''}.`,
      value: cur, unit: '°', steps: [-1, -0.1, 0.1, 1], dec: 1, min: 30, max: 179.9, canReset: c.measured, next: i < L.length - 1,
      help: c.inner ? 'Mesurez l\'angle entre les deux murs, dans la pièce, au ras du sol (rapporteur numérique ou fausse équerre).' : 'Mesurez l\'angle du coin qui avance dans la pièce, autour du mur, au ras du sol.',
      preview: (v) => { const saw = Math.abs(90 - v / 2); return `Coupe : <b>onglet ${fmt(Math.round(saw * 10) / 10, 1)}°</b> sur chacune des deux plinthes${Math.abs(v - 90) >= 3 && P.inner === 'droit' && c.inner ? ' (en onglet : l\'angle n\'est pas droit)' : ''}.`; },
    });
    if (r === undefined) return;
    App.mutate((Q) => { const rm = Q.shapes.find((s) => s.id === id); if (!rm) return; const a = Object.assign({}, rm.plinthAng || {}); if (r.v == null) delete a[key]; else a[key] = Math.round((c.inner ? r.v : 360 - r.v) * 10) / 10; rm.plinthAng = a; });
    App.toast(r.v == null ? 'Angle remis comme sur le plan' : `Angle relevé : ${fmt(r.v, 1)}° (verrouillé)`);
    if (r.next) { const nx = L[i + 1]; if (nx) setTimeout(() => K.editAngle(id, nx.key), 60); }
  };
  K.editDoor = async (cls) => {
    const P = K.P(), n = K.doorCount()[cls] || 0, cur = P.doorOuter && P.doorOuter[cls] > 0 ? +P.doorOuter[cls] : null;
    const leaf = +cls * 10, guess = cur || leaf + 170;
    const r = await sheet({
      title: `Portes de ${cls} · chambranles`, sub: `${n} porte${n > 1 ? 's' : ''} sur le plan${cur ? ' · relevé actuel verrouillé' : ''}.`,
      value: guess, unit: 'mm', steps: [-10, -1, 1, 10], dec: 0, min: leaf, max: leaf + 600, canReset: !!cur, next: false,
      help: 'Mesurez au ras du sol, du bord extérieur d\'un chambranle au bord extérieur de l\'autre (largeur hors chambranles). Une seule mesure suffit pour toutes les portes de cette largeur.',
      preview: (v) => `La plinthe s'arrêtera contre le chambranle, à ${Math.round((v - leaf) / 2)} mm environ du bord du vantail de chaque côté.`,
    });
    if (r === undefined) return;
    App.mutate((Q) => { const o = Object.assign({}, (Q.plinth && Q.plinth.doorOuter) || {}); if (r.v == null) delete o[cls]; else o[cls] = Math.round(r.v); Q.plinth = Object.assign({}, Q.plinth || {}, { doorOuter: o }); });
    App.toast(r.v == null ? 'Mesure retirée' : `Portes de ${cls} : ${Math.round(r.v)} mm hors chambranles (verrouillé)`);
  };
  K.addChute = async () => {
    const P = K.P();
    const r = await sheet({
      title: 'Ajouter une chute', sub: 'Un reste de plinthe que vous avez déjà, à utiliser avant d\'entamer une barre neuve.',
      value: 1000, unit: 'mm', steps: [-100, -10, 10, 100], dec: 0, min: Math.max(100, P.minOff), max: P.L, canReset: false, next: false,
      help: 'Mesurez la longueur à son point le plus court.',
      preview: (v) => `Utilisable : ${fmt(Math.max(0, v - P.t))} mm (le bout est recoupé).`,
    });
    if (!r || r.v == null) return;
    App.mutate((Q) => { Q.plinth = Q.plinth || {}; const C = (Q.plinth.chutes || []).slice(), no = C.reduce((m, c) => Math.max(m, c.no || 0), 0) + 1; C.push({ id: 'm' + Date.now().toString(36), no, len: Math.round(r.v), from: null, fromName: 'ajoutée à la main', used: null }); Q.plinth.chutes = C; });
    App.toast('Chute ajoutée');
  };
  K.shimHint = (x) => {
    const P = K.P(); let gap = 0; try { const c = App.calepinage(x.f.id); gap = (c.results[x.r.id] || {}).gap || (c.P || {}).gap || 0; } catch (e) { gap = 0; }
    if (!gap) return ''; const need = Math.ceil(gap + 3 - P.t);
    return need > 0 ? `Jeu de dilatation de cette pièce : ${gap} mm. Pour que la plinthe de ${P.t} mm le recouvre d'au moins 3 mm, il faut une cale d'au moins ${need} mm là où le parquet arrive au jeu complet.` : `Jeu de dilatation de cette pièce : ${gap} mm : la plinthe de ${P.t} mm le recouvre sans cale.`;
  };
  K.editShim = async (id, mkey) => {
    const x = find(id); if (!x) return; const tr = x.res.walls.find((t) => t.mkey === mkey); if (!tr) return; const nA = tr.pieces[0].n, nB = tr.pieces[tr.pieces.length - 1].n;
    const r = await sheet({
      title: `Cale derrière la plinthe · ${x.r.name}`, sub: `Mur des plinthe${nA === nB ? ' n° ' + nA : 's n° ' + nA + ' à ' + nB}${tr.shim ? ' · cale actuelle verrouillée' : ''}.`,
      value: tr.shim || 3, unit: 'mm', steps: [-1, -0.5, 0.5, 1], dec: 1, min: 0.5, max: 60, canReset: !!tr.shim, next: false,
      help: `Épaisseur de la cale entre le mur et la plinthe, sur toute la longueur de ce mur. ${K.shimHint(x)}`,
      preview: () => 'Les angles de coupe ne changent pas. Les plinthes des murs voisins raccourcissent (angle rentrant) ou s\'allongent (angle sortant) de l\'épaisseur de la cale : c\'est recalculé.',
    });
    if (r === undefined) return;
    App.mutate((Q) => { const rm = Q.shapes.find((s) => s.id === id); if (!rm) return; const a = Object.assign({}, rm.plinthShim || {}); if (r.v == null || r.v === 0) delete a[mkey]; else a[mkey] = Math.round(r.v * 10) / 10; rm.plinthShim = a; });
    App.toast(r.v == null ? 'Cale retirée' : `Cale de ${fmt(r.v, r.v % 1 ? 1 : 0)} mm (verrouillée)`);
  };
  K.editLen = async (id, mkey) => {
    const x = find(id); if (!x) return; const W = x.res.walls, i = W.findIndex((t) => t.mkey === mkey), tr = W[i]; if (!tr) return;
    const nA = tr.pieces[0].n, nB = tr.pieces[tr.pieces.length - 1].n;
    const r = await sheet({
      title: `Longueur du mur · ${x.r.name}`, sub: `Plinthe${nA === nB ? ' n° ' + nA : 's n° ' + nA + ' à ' + nB}. Plan : ${Math.round(tr.len)} mm${tr.lenM ? ' · relevé actuel verrouillé' : ''}.`,
      value: tr.lenM || tr.len, unit: 'mm', steps: [-10, -1, 1, 10], dec: 0, min: 20, max: 20000, canReset: !!tr.lenM, next: i < W.length - 1,
      help: 'Mesurez au ras du sol, d\'un angle à l\'autre (ou jusqu\'au chambranle, à la baie, à l\'escalier).',
      preview: (v) => { const d = v - tr.len; return Math.abs(d) < 0.5 ? 'Identique au plan.' : `${d > 0 ? '+' : '−'} ${Math.round(Math.abs(d))} mm par rapport au plan : les coupes de ce mur sont recalculées, le plan ne bouge pas.`; },
    });
    if (r === undefined) return;
    App.mutate((Q) => { const rm = Q.shapes.find((s) => s.id === id); if (!rm) return; const a = Object.assign({}, rm.plinthLen || {}); if (r.v == null) delete a[mkey]; else a[mkey] = Math.round(r.v); rm.plinthLen = a; });
    App.toast(r.v == null ? 'Longueur remise comme sur le plan' : `Longueur relevée : ${Math.round(r.v)} mm (verrouillée)`);
    if (r.next) { const nx = W[i + 1]; if (nx) setTimeout(() => K.editLen(id, nx.mkey), 60); }
  };
})();

/* Assistant pas à pas d'une pièce : relevé (mur, angle, mur, angle…) sur un schéma où le mur à mesurer est en rouge
   et passe au vert une fois relevé ; puis les coupes une par une, barre par barre. */
(function () {
  const PL = globalThis.PL, G = PL.geom, App = globalThis.App, S = App.state, K = App.plinth;
  const esc = (t) => String(t == null ? '' : t).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const fmt = (v, d = 0) => Number(v).toLocaleString('fr-FR', { minimumFractionDigits: d, maximumFractionDigits: d });
  const mm = (v) => fmt(Math.round(v));
  const deg = (v) => fmt(Math.round(v * 10) / 10, Math.abs(v - Math.round(v)) < 0.05 ? 0 : 1);
  const num = (s) => parseFloat(String(s).replace(',', '.').replace(/[^\d.]/g, ''));
  const RED = '#e2401c', GREEN = '#1f9d55', GREY = '#a9a49a';
  const W = (K.wz = { id: null, mode: 'releve', i: 0, stack: [] });
  const data = () => { const D = K.data(); return { D, x: D.rooms.find((y) => y.r.id === W.id) }; };
  const nums = (tr) => { const a = tr.pieces[0].n, b = tr.pieces[tr.pieces.length - 1].n; return a === b ? 'n° ' + a : 'n° ' + a + '–' + b; };
  const relSteps = (x) => { const out = [{ t: 'intro' }]; for (const run of x.res.runs) for (const tr of run.tr) { out.push({ t: 'len', key: tr.mkey }); const c = x.res.cornerList.find((y) => y.A === tr); if (c && Math.abs(c.plan - 180) > 0.5) out.push({ t: 'ang', key: c.key }); } out.push({ t: 'finrel' }); return out; };
  const cutOrder = (x) => x.res.pieces.slice().sort((a, b) => (a.bar ? a.bar.no : 0) - (b.bar ? b.bar.no : 0) || (a.bar ? a.bar.items.indexOf(a) - a.bar.items.indexOf(b) : 0) || a.n - b.n);
  /* séquence des coupes de la pièce : barre par barre, un bout après l'autre. Dans une barre, on enchaîne
     les plinthes et on choisit le bout à couper en premier pour garder le réglage de la lame le plus longtemps possible. */
  const isSquare = (e) => !K.cutOf(e).bevel;
  const cutSteps = (x) => {
    const P = K.P(), r = x.r, out = [], bars = []; let cur = null;
    for (const pc of cutOrder(x)) if (!bars.includes(pc.bar)) bars.push(pc.bar);
    for (const b of bars) {
      const rest = cutOrder(x).filter((p) => p.bar === b); let firstOfBar = true;
      while (rest.length) {
        const ends = (p) => [0, 1].filter((k) => !(p.raw >= P.L - 0.5 && isSquare(k ? p.e1 : p.e0))); /* bout d'usine : rien à couper */
        const bev = (p, k) => K.cutOf(k ? p.e1 : p.e0).bevel;
        let pi = rest.findIndex((p) => cur != null && ends(p).some((k) => bev(p, k) === cur)); if (pi < 0) pi = 0;
        const pc = rest.splice(pi, 1)[0]; let E = ends(pc);
        if (E.length === 2 && cur != null && bev(pc, 1) === cur && bev(pc, 0) !== cur) E = [1, 0];
        E.forEach((k, j) => { const c = K.cutOf(k ? pc.e1 : pc.e0); out.push({ t: 'cut', n: pc.n, end: k, first: j === 0, last: j === E.length - 1, single: E.length === 1, bevel: c.bevel, long: c.long, newBar: firstOfBar && j === 0 && b && b.items[0] === pc, bar: b }); cur = c.bevel; });
        if (!E.length) out.push({ t: 'cut', n: pc.n, end: -1, first: true, last: true, none: true, bevel: cur, bar: b });
        firstOfBar = false;
      }
    }
    out.push({ t: 'fincut' }); return out;
  };
  const steps = (x) => (W.mode === 'coupe' ? cutSteps(x) : relSteps(x));

  /* ---------- schéma de la pièce ---------- */
  function schema(x, st) {
    const r = x.r, b = G.bbox(r.pts), pad = 16, VW = 320, VH = 190, s = Math.min((VW - 2 * pad) / Math.max(b.x1 - b.x0, 1), (VH - 2 * pad) / Math.max(b.y1 - b.y0, 1));
    const ox = (VW - (b.x1 - b.x0) * s) / 2, oy = (VH - (b.y1 - b.y0) * s) / 2, P = (p) => [ox + (p.x - b.x0) * s, oy + (b.y1 - p.y) * s];
    const ptsAttr = (L) => L.map((p) => P(p).map((v) => v.toFixed(1)).join(',')).join(' ');
    const inset = 5 / s, line = (a, bb, n, col, w) => { const A = P(G.add(a, G.mul(n, inset))), B = P(G.add(bb, G.mul(n, inset))); return `<line x1="${A[0]}" y1="${A[1]}" x2="${B[0]}" y2="${B[1]}" stroke="${col}" stroke-width="${w}" stroke-linecap="round"/>`; };
    let h = `<svg viewBox="0 0 ${VW} ${VH}" width="100%" class="plwsvg"><polygon points="${ptsAttr(r.pts)}" fill="#f6f4ef" stroke="#555" stroke-width="3" stroke-linejoin="miter"/>`;
    for (const o of r.openings || []) { const g = App.ops.geo(r, o); if (!g) continue; const A = P(g.p0), B = P(g.p1); h += `<line x1="${A[0]}" y1="${A[1]}" x2="${B[0]}" y2="${B[1]}" stroke="#f6f4ef" stroke-width="5"/>`; }
    const done = new Set(r.plinthDone || []), cur = st.t === 'cut' ? x.res.pieces.find((p) => p.n === st.n) : null;
    let label = '';
    for (const run of x.res.runs) for (const tr of run.tr) {
      if (W.mode === 'coupe') {
        for (const pc of tr.pieces) { const sc = tr.sc || 1, a = G.add(tr.a, G.mul(tr.d, pc.x0 * sc)), bb = G.add(tr.a, G.mul(tr.d, pc.x1 * sc)); const isCur = pc === cur; h += line(a, bb, tr.n, isCur ? RED : done.has(pc.n) ? GREEN : GREY, isCur ? 6 : 3.5);
          if (isCur) { const m = P(G.add(G.lerp(a, bb, 0.5), G.mul(tr.n, 22 / s))); label = `<text x="${m[0]}" y="${m[1] + 4}" text-anchor="middle" font-size="12" font-weight="700" fill="${RED}">n° ${pc.n}</text>`; } }
      } else {
        const isCur = st.t === 'len' && st.key === tr.mkey; h += line(tr.a, tr.b, tr.n, isCur ? RED : tr.lenM ? GREEN : GREY, isCur ? 6 : 3.5);
        if (isCur) { const m = P(G.add(G.lerp(tr.a, tr.b, 0.5), G.mul(tr.n, 22 / s))), d0 = P(G.add(tr.a, G.mul(tr.n, inset))), d1 = P(G.add(G.add(tr.a, G.mul(tr.n, 18 / s)), G.mul(tr.d, 14 / s)));
          label = `<text x="${m[0]}" y="${m[1] + 4}" text-anchor="middle" font-size="12" font-weight="700" fill="${RED}">${mm(tr.lenM || tr.len)}</text><circle cx="${d0[0]}" cy="${d0[1]}" r="5" fill="#111" stroke="#fff" stroke-width="1.5"/><text x="${d1[0]}" y="${d1[1] + 3}" text-anchor="middle" font-size="10" font-weight="700" fill="#111">départ</text>`; }
      }
    }
    if (W.mode !== 'coupe') for (const c of x.res.cornerList) {
      const isCur = st.t === 'ang' && st.key === c.key, p = P(G.add(c.p, G.mul(G.add(c.A.n, c.B.n), inset)));
      h += `<circle cx="${p[0]}" cy="${p[1]}" r="${isCur ? 7 : 4}" fill="${isCur ? RED : c.measured ? GREEN : '#fff'}" stroke="${isCur ? RED : c.measured ? GREEN : GREY}" stroke-width="1.5"/>`;
      if (isCur) { let bis = G.add(c.A.n, c.B.n); const l = G.len(bis) || 1; bis = G.mul(bis, 1 / l); const q = P(G.add(c.p, G.mul(bis, 30 / s))); label = `<text x="${q[0]}" y="${q[1] + 4}" text-anchor="middle" font-size="12" font-weight="700" fill="${RED}">${deg(c.inner ? c.alpha : 360 - c.alpha)}°</text>`; }
    }
    if (st.t === 'len' || st.t === 'cut') { let a = null, bb = null; for (const run of x.res.runs) for (const tr of run.tr) { if (st.t === 'len' && tr.mkey === st.key) { a = tr.a; bb = tr.b; } if (st.t === 'cut') for (const pc of tr.pieces) if (pc.n === st.n) { const sc = tr.sc || 1; a = G.add(tr.a, G.mul(tr.d, pc.x0 * sc)); bb = G.add(tr.a, G.mul(tr.d, pc.x1 * sc)); } }
      if (a && G.dist(a, bb) * s < 26) { const m = P(G.lerp(a, bb, 0.5)); h += `<circle cx="${m[0]}" cy="${m[1]}" r="13" fill="none" stroke="${RED}" stroke-width="2"/>`; } }
    return h + label + '</svg>';
  }

  /* ---------- rendu d'une étape ---------- */
  function el() { let o = document.getElementById('plw'); if (!o) { o = document.createElement('div'); o.id = 'plw'; o.className = 'plw'; document.body.appendChild(o); o.addEventListener('click', onClick); o.addEventListener('keydown', (e) => { if (e.key === 'Enter' && e.target.id === 'plwv') { e.preventDefault(); act('ok'); } else if (e.key === 'Escape') act('close'); }); o.addEventListener('input', (e) => { if (e.target.id === 'plwv') preview(); }); } return o; }
  let curStep = null, curPrev = null;
  function render(focus = true) {
    const { x } = data(); if (!x) { close(); return; }
    const L = steps(x); W.i = Math.max(0, Math.min(L.length - 1, W.i)); const st = (curStep = L[W.i]), P = K.P(), r = x.r;
    const meas = L.filter((s) => s.t === 'len' || s.t === 'ang'), mdone = meas.filter((s) => (s.t === 'len' ? (x.res.walls.find((t) => t.mkey === s.key) || {}).lenM : (x.res.cornerList.find((c) => c.key === s.key) || {}).measured)).length;
    const cutDone = (r.plinthDone || []).length, N = x.res.pieces.length;
    const cutIdx = L.slice(0, W.i + 1).filter((s) => s.t === 'cut' && !s.none).length, cutTot = L.filter((s) => s.t === 'cut' && !s.none).length;
    const progTxt = W.mode === 'coupe' ? `Coupe ${Math.min(cutIdx, cutTot)} / ${cutTot} · ${cutDone} / ${N} plinthes` : `Relevé · ${mdone} / ${meas.length}`, prog = W.mode === 'coupe' ? cutDone / Math.max(N, 1) : mdone / Math.max(meas.length, 1);
    let body = '', nav = '';
    const input = (v, unit, steps) => `<div class="plin"><input id="plwv" inputmode="decimal" enterkeyhint="next" autocomplete="off" value="${v}"><span>${unit}</span></div><div class="plst">${steps.map((s) => `<button class="btn" data-ws="${s}">${s > 0 ? '+' : '−'} ${fmt(Math.abs(s), Math.abs(s) < 1 ? 1 : 0)}</button>`).join('')}</div><p class="plpv" id="plwp"></p>`;
    curPrev = null;
    if (st.t === 'intro') {
      body = `<h3>Relever ${esc(r.name)}</h3><p>${x.res.walls.length} murs et ${x.res.cornerList.length} angles, dans l'ordre de pose. Le mur ou l'angle à mesurer est en <b style="color:${RED}">rouge</b> ; il passe au <b style="color:${GREEN}">vert</b> une fois relevé.</p>
        <ul class="plends"><li>Longueurs : au ras du parquet, le long du mur, d'angle à angle, jusqu'au bord du chambranle à une porte, jusqu'à l'arête d'un coin sortant. Mesure brute, sans rien retirer.</li><li>Angles : avec le rapporteur, dans la pièce pour un angle rentrant, autour du coin pour un angle sortant. « Valider » sans rien changer confirme la valeur du plan.</li><li>Chaque relevé est verrouillé : le plan ne bouge pas, les autres saisies n'y touchent pas.</li></ul>`;
      nav = `<button class="btn ghost" data-w="tocut">Aller aux coupes</button><button class="btn red" data-w="next">Commencer ›</button>`;
    } else if (st.t === 'len') {
      const tr = x.res.walls.find((t) => t.mkey === st.key); if (!tr) { W.i++; return render(focus); }
      const from = { porte: 'du chambranle', baie: 'de la menuiserie', passage: 'du milieu du passage', escalier: 'du bord de l\'escalier', meuble: 'du meuble', exclu: 'de la fin de la plinthe' };
      const run = tr.pieces[0].run, k = run.tr.indexOf(tr), a0 = k > 0 || run.closed ? (Math.abs(tr.a0 - Math.PI) < 0.01 ? 'de la jonction' : tr.a0 < Math.PI ? 'de l\'angle' : 'de l\'arête du coin') : from[run.start] || 'du bout', a1 = k < run.tr.length - 1 || run.closed ? (Math.abs(tr.a1 - Math.PI) < 0.01 ? 'à la jonction' : tr.a1 < Math.PI ? 'à l\'angle' : 'à l\'arête du coin') : (from[run.end] || 'du bout').replace(/^du /, 'au ').replace(/^de la /, 'à la ').replace(/^de l'/, 'à l\'');
      if (W.stackKey !== st.key) { W.stack = []; W.stackKey = st.key; }
      const cur = tr.shim || 0, keepV = W.keep && W.keep.key === st.key ? W.keep.v : null;
      const cA = x.res.cornerList.find((y) => y.B === tr), cB = x.res.cornerList.find((y) => y.A === tr), saw = (c) => fmt(Math.round(Math.abs(90 - (c.inner ? c.cut : 360 - c.cut) / 2) * 10) / 10, 1);
      const locs = tr.spts || [];
      body = `<h3>Mur ${nums(tr)} : la longueur</h3><p class="lead">${a0.charAt(0).toUpperCase() + a0.slice(1)} ${a1}. Plan : ${mm(tr.len)} mm${tr.lenM ? ' · relevé verrouillé' : ''}.</p>${input(keepV != null ? keepV : Math.round(tr.lenM || tr.len), 'mm', [-10, -1, 1, 10])}
        <div class="plshim"><span>Cales derrière la plinthe</span>
          ${cur ? `<div class="plloc">${K.shimChips(K.shimStack(cur))}<b>${fmt(cur, cur % 1 ? 1 : 0)} mm</b> sur toute la longueur<button data-wdu="1" aria-label="Retirer">✕</button></div>` : ''}
          ${locs.map((q, i) => `<div class="plloc">${K.shimChips(q.st || K.shimStack(q.s))}<b>${fmt(q.s, q.s % 1 ? 1 : 0)} mm</b> à ${fmt(q.x / 10, q.x % 10 ? 1 : 0)} cm du départ<button data-wdl="${i}" aria-label="Retirer">✕</button></div>`).join('')}
          <div class="plpick">${K.SHIMS.map((c) => `<button data-wck="${c.s}" style="background:${c.c};color:${c.t}">${c.s}</button>`).join('')}</div>
          <p class="plstk">${W.stack.length ? `Épaisseur : ${K.shimChips(W.stack)} <b>${W.stack.join(' + ')}${W.stack.length > 1 ? ' = ' + W.stack.reduce((a, b) => a + b, 0) : ''} mm</b> <button data-wck="0">effacer</button>` : 'Touchez une cale ; touchez-en d\'autres pour les empiler.'}</p>
          <div class="pladd"><button data-w="shimall" ${W.stack.length ? '' : 'disabled'}>Sur toute la longueur</button><label>ou à <input id="plwx" inputmode="decimal" placeholder="30" value="${esc(W.keep && W.keep.key === st.key ? W.keep.x || '' : '')}"> cm du départ</label><button data-w="addloc" ${W.stack.length ? '' : 'disabled'}>Ajouter</button></div>
          <small>${esc(K.shimHint(x))}</small>
          <small>Le départ est le bout marqué d'un point noir sur le schéma. Entre deux cales, la plinthe passe en ligne droite : une cale près d'un coin la met en biais, l'onglet et la plinthe voisine sont recalculés. Sur toute la longueur : une cale tous les 40 cm.</small>
          ${cA || cB ? `<p class="plfx">Onglets de ce mur : ${cA ? `au départ <b>${saw(cA)}°</b>` : ''}${cA && cB ? ' · ' : ''}${cB ? `à l'arrivée <b>${saw(cB)}°</b>` : ''}</p>` : ''}
        </div>`;
      curPrev = (v) => { const d = v - tr.len; return Math.abs(d) < 0.5 ? 'Identique au plan.' : `${d > 0 ? '+' : '−'} ${Math.round(Math.abs(d))} mm par rapport au plan.`; };
      nav = `<button class="btn ghost" data-w="prev">‹</button><button class="btn ghost" data-w="skip">Passer</button><button class="btn red" data-w="ok">Valider ›</button>`;
    } else if (st.t === 'ang') {
      const c = x.res.cornerList.find((y) => y.key === st.key); if (!c) { W.i++; return render(focus); }
      const v = c.inner ? c.alpha : 360 - c.alpha;
      body = `<h3>Angle ${c.inner ? 'rentrant' : 'sortant'} entre n° ${c.nA} et n° ${c.nB}</h3><p class="lead">${c.inner ? 'Dans la pièce, entre les deux murs' : 'Autour du coin qui avance dans la pièce'}, au ras du parquet. Plan : ${deg(c.inner ? c.plan : 360 - c.plan)}°${c.measured ? ' · relevé verrouillé' : ''}.</p>${input(deg(v), '°', [-1, -0.1, 0.1, 1])}`;
      curPrev = (val) => (val >= 30 && val < 180 ? `Coupe : <b>onglet ${fmt(Math.round(Math.abs(90 - val / 2) * 10) / 10, 1)}°</b> sur les deux plinthes.` : 'Entre 30 et 179,9°.');
      nav = `<button class="btn ghost" data-w="prev">‹</button><button class="btn ghost" data-w="skip">Passer</button><button class="btn red" data-w="ok">Valider ›</button>`;
    } else if (st.t === 'finrel') {
      body = `<h3>Relevé terminé</h3><p>${mdone} relevé${mdone > 1 ? 's' : ''} sur ${meas.length}${mdone < meas.length ? ' (les autres gardent la valeur du plan)' : ''}. Les coupes de ${esc(r.name)} sont recalculées : ${N} plinthes, ${fmt(x.res.total / 1000, 2)} m.</p><p>Conseil : écrivez au crayon, au dos de chaque plinthe coupée, son numéro. Vous les poserez ensuite dans l'ordre, en partant de la porte.</p>${K.data().scope !== 'piece' ? `<p class="note">Les chutes sont partagées entre les pièces ${K.data().scope === 'maison' ? 'de la maison' : 'de l\'étage'} : relevez-les toutes avant de commencer à couper, sinon la répartition des barres peut encore changer.</p>` : ''}`;
      nav = `<button class="btn ghost" data-w="prev">‹</button><button class="btn red" data-w="tocut">Voir les coupes une par une ›</button>`;
    } else if (st.t === 'cut' && W.mode === 'coupe') {
      const pc = x.res.pieces.find((p) => p.n === st.n); if (!pc) { W.i++; return render(focus); }
      const b = pc.bar, isDone = (r.plinthDone || []).includes(pc.n), prev = L.slice(0, W.i).reverse().find((s) => s.t === 'cut' && !s.none);
      const A = (v) => (v ? `${fmt(Math.round(v * 10) / 10, Math.abs(v - Math.round(v)) < 0.05 ? 0 : 1)}° inclinée` : '0° (droite)');
      const endName = st.end === 0 ? 'le bout de départ' : 'le bout d\'arrivée', e = st.end === 0 ? pc.e0 : pc.e1;
      const nextCuts = L.slice(W.i + 1).filter((s) => s.t === 'cut' && !s.none).slice(0, 3);
      let banner, how;
      if (st.none) { banner = `<div class="plset same"><small>Rien à couper</small><b>Barre entière</b></div>`; how = `La plinthe n° ${pc.n} est une barre entière avec ses bouts d'usine : écrivez « ${pc.n} » au dos et passez à la suivante.`; }
      else {
        const changed = prev && Math.abs(prev.bevel - st.bevel) > 0.01;
        banner = !prev ? `<div class="plset chg"><small>Réglez la lame</small><b>${A(st.bevel)}</b></div>` : changed ? `<div class="plset chg"><small>Changez le réglage</small><b>${A(prev.bevel)} → ${A(st.bevel)}</b></div>` : `<div class="plset same"><small>Même réglage</small><b>${A(st.bevel)}</b></div>`;
        /* posée comme sur le dessin : décor dessus ; l'arrondi passe côté guide quand il faut retourner la plinthe */
        const pose = K.sawPose(e, st.end), pp = prev && prev.n === st.n ? K.sawPose(prev.end ? pc.e1 : pc.e0, prev.end) : null;
        const flip = pp && pp.near !== pose.near ? `<b>Retournez la plinthe bout pour bout</b> (décor toujours dessus). ` : '';
        const where = ` Décor dessus, <b>arrondi ${pose.near ? 'vers vous' : 'contre le guide'}</b>, plinthe à ${pose.side} de la lame${st.bevel ? ` : la pointe longue tombe ${st.long === 'dos' ? 'dessous (dos)' : 'dessus (décor)'}` : ''}.`;
        /* barre partagée : entamée par une plinthe déjà coupée, ou encore neuve si les autres pièces ne sont pas faites */
        const before = b ? b.items.slice(0, b.items.indexOf(pc)) : [], started = before.some((o) => (o.room.plinthDone || []).includes(o.n));
        const who = (L) => L.map((o) => (o.room === r ? '' : o.room.name + ' ') + 'n° ' + o.n).join(', ');
        const what = b && b.chute ? 'la chute' : 'la barre', ch = b && b.chute;
        const chTxt = ch ? `la chute ${b.tag} (${mm(ch.len)} mm${ch.fromName ? ', ' + esc(ch.fromName) : ''})` : '';
        const take = !b ? 'Prenez une barre neuve' : started ? `Reprenez ${what} ${b.tag}, déjà entamée (${esc(who(before))})` : ch ? `Prenez ${chTxt}` : `Prenez une barre neuve (${b.tag})`;
        const keep = b && !st.newBar && before.length && !started ? ` Gardez le reste de ${what} : il servira à ${esc(who(before))}.` : '';
        /* angle sortant : les deux onglets doivent tomber pile — on présente la paire avant de fixer */
        const runP = x.res.pieces.filter((p) => p.run === pc.run), ri = runP.indexOf(pc), m = runP.length;
        const nb = st.end === 1 ? (ri + 1 < m ? runP[ri + 1] : pc.run.closed ? runP[0] : null) : ri > 0 ? runP[ri - 1] : pc.run.closed ? runP[m - 1] : null;
        const pair = e && e.k === 'onglet' && !e.inner && nb && nb !== pc ? ` Angle sortant : présentez-la à blanc avec la n° ${nb.n} avant de fixer, les pointes doivent se rejoindre pile.` : '';
        how = st.first && !st.single ? `${take} et coupez ${endName} de la plinthe n° ${pc.n} au bout de ${what}${ch && !started ? ' (cette coupe recoupe son vieux bout)' : ''}.${where}${keep}${pair}`
          : `${flip}Mesurez <b>${mm(pc.raw)} mm</b> pointe à pointe${st.single ? ' depuis le bout d\'usine de la barre' : ' depuis la première coupe'}, puis coupez ${endName}.${where}${pair}${st.last ? ` Écrivez « ${pc.n} » au dos.` : ''}`;
      }
      body = `<h3>Plinthe n° ${pc.n} · ${st.none ? 'barre entière' : st.end === 0 ? 'bout de départ' : 'bout d\'arrivée'}</h3>
        <p class="lead">${mm(pc.raw)} mm pointe à pointe · ${b ? (b.chute ? 'chute ' : 'barre ') + b.tag : 'barre ?'}${isDone ? ' · déjà coupée' : ''}</p>
        ${banner}${st.none ? '' : `<div class="plev1">${K.endView(e, st.end === 0 ? 'left' : 'right')}</div>`}
        <p style="margin:6px 0">${how}</p>
        ${nextCuts.length ? `<p class="plnext">Ensuite : ${nextCuts.map((s) => `<span>${A(s.bevel).replace(' inclinée', '')}<small>n° ${s.n}</small></span>`).join('')}</p>` : ''}`;
      nav = `<button class="btn ghost" data-w="prev">‹</button><button class="btn red" data-w="cut">${st.last ? (st.none ? 'Suivante ›' : 'Coupée, plinthe suivante ›') : 'Coupé, bout suivant ›'}</button>`;
    } else if (st.t === 'cut') {
      const pc = x.res.pieces.find((p) => p.n === st.n); if (!pc) { W.i++; return render(focus); }
      const b = pc.bar, mine = b ? b.items.filter((p) => p.room === r) : [pc], others = b ? b.items.filter((p) => p.room !== r) : [], isDone = (r.plinthDone || []).includes(pc.n);
      body = `<h3>Plinthe n° ${pc.n} <small style="font-weight:400;color:var(--ink-2)">sur ${N}</small></h3>
        <p class="lead">${b ? (b.chute ? 'Chute ' : 'Barre ') + b.tag : 'Barre ?'}${b && b.chute && b.items[0] === pc ? ` : prenez la chute de ${mm(b.chute.len)} mm` : !b || b.items[0] === pc ? ' : prenez une barre neuve' : ` : dans le reste de la barre, après ${b.items.slice(0, b.items.indexOf(pc)).map((o) => (o.room === r ? '' : esc(o.room.name) + ' ') + 'n° ' + o.n).join(', ')}`}.</p>
        <p class="plbig">${mm(pc.raw)} mm <small>pointe à pointe</small></p>
        ${K.endViews(pc)}
        ${K.sketchHTML(pc)}
        <ul class="plends"><li><b>Bout de départ :</b> ${esc(PL.plinth.endText(pc.e0, K.P()))}</li><li><b>Bout d'arrivée :</b> ${esc(PL.plinth.endText(pc.e1, K.P()))}</li></ul>
        ${others.length ? `<p class="note">Le reste de ${b.chute ? 'la chute' : 'la barre'} ${b.tag} sert à ${others.map((o) => `${esc(o.room.name)} n° ${o.n}`).join(', ')} : gardez la chute.</p>` : b && b.left >= P.minOff && b.items[b.items.length - 1] === pc ? `<p class="note">Gardez la chute de ${mm(b.left)} mm.</p>` : ''}`;
      nav = `<button class="btn ghost" data-w="prev">‹</button><button class="btn ${isDone ? '' : 'red'}" data-w="cut">${isDone ? 'Coupée ✓ — suivante ›' : 'Coupée, suivante ›'}</button>`;
    } else if (st.t === 'fincut') {
      const left = new Set(x.res.pieces.map((p) => p.bar)), keep = [...left].filter((b) => b && b.left >= P.minOff && b.items.every((p) => p.room === r));
      const mine = K.chutes().filter((c) => c.from === r.id);
      const keepTxt = mine.length ? `Gardez ${mine.length > 1 ? 'ces chutes' : 'cette chute'}, notez le nom au crayon : ${mine.map((c) => `<b>C${c.no}</b> ${mm(c.len)} mm`).join(', ')}. ${mine.length > 1 ? 'Elles serviront' : 'Elle servira'} dans la pièce suivante.` : keep.length ? `Chutes à garder : ${keep.map((b) => mm(b.left) + ' mm').join(', ')}.` : '';
      body = `<h3>${cutDone >= N ? 'Toutes les plinthes sont coupées' : `${cutDone} plinthe${cutDone > 1 ? 's' : ''} coupée${cutDone > 1 ? 's' : ''} sur ${N}`}</h3><p>Posez-les dans l'ordre des numéros, en partant de la porte.</p>${keepTxt ? `<p>${keepTxt}</p>` : ''}`;
      nav = `<button class="btn ghost" data-w="prev">‹</button><button class="btn ghost" data-w="reset">Tout décocher</button><button class="btn red" data-w="close">Terminer</button>`;
    }
    const o = el();
    o.innerHTML = `<div class="plwbox" role="dialog" aria-label="Assistant plinthes"><div class="plwh"><b>${esc(r.name)}</b><span>${progTxt}</span><button class="plwx" data-w="close" aria-label="Fermer">✕</button></div>
      <div class="plwprog"><i style="width:${Math.round(prog * 100)}%"></i></div>
      <div class="seg sm plwtabs"><button data-w="mode" data-v="releve" aria-pressed="${W.mode !== 'coupe'}">1 · Relevé</button><button data-w="mode" data-v="coupe" aria-pressed="${W.mode === 'coupe'}">2 · Coupes</button></div>
      ${schema(x, st)}<div class="plwbody">${body}</div><div class="plwnav">${nav}</div></div>`;
    o.hidden = false; preview();
    const inp = o.querySelector('#plwv'); if (inp && focus) setTimeout(() => { inp.focus(); inp.select(); }, 30);
  }
  function preview() { const p = document.getElementById('plwp'), i = document.getElementById('plwv'); if (p && i && curPrev) p.innerHTML = curPrev(num(i.value)); }
  function close() { const o = document.getElementById('plw'); if (o) { o.hidden = true; o.innerHTML = ''; } if (W.id && W.mode !== 'coupe') { W.pos = W.pos || {}; W.pos[W.id] = curStep && curStep.t === 'finrel' ? 0 : W.i; } W.id = null; App.ui.refresh(); App.render(); }
  function save(st, v) {
    const { x } = data(); if (!x) return false; const id = x.r.id;
    if (st.t === 'len') { if (!(v >= 20 && v <= 20000)) return false; W.keep = null; App.mutate((Q) => { const rm = Q.shapes.find((s) => s.id === id); if (rm) rm.plinthLen = Object.assign({}, rm.plinthLen || {}, { [st.key]: Math.round(v) }); }); return true; }
    if (st.t === 'ang') { if (!(v >= 30 && v < 180)) return false; const c = x.res.cornerList.find((y) => y.key === st.key); App.mutate((Q) => { const rm = Q.shapes.find((s) => s.id === id); if (rm) rm.plinthAng = Object.assign({}, rm.plinthAng || {}, { [st.key]: Math.round((c.inner ? v : 360 - v) * 10) / 10 }); }); return true; }
    return true;
  }
  /* pièce par pièce : au premier trait de scie, la découpe de la pièce est figée et ses chutes réservées ;
     quand tout est coupé, les restes assez longs rejoignent les chutes réutilisables */
  function markCut(Q, rm, x, n) {
    const P = K.P(), d = new Set(rm.plinthDone || []), first = !d.size; d.add(n); rm.plinthDone = [...d];
    if (P.scope !== 'piece' || !x) return;
    Q.plinth = Q.plinth || {}; const C = (Q.plinth.chutes || []).map((c) => Object.assign({}, c)); Q.plinth.chutes = C;
    const bins = [...new Set(x.res.pieces.map((p) => p.bar))].filter(Boolean).sort((a, b) => a.no - b.no);
    if (first || !rm.plinthPlan) {
      rm.plinthPlan = { bins: bins.map((b) => ({ c: b.chute ? b.chute.id : null, n: b.items.map((p) => p.n) })) };
      for (const b of bins) if (b.chute) { const c = C.find((z) => z.id === b.chute.id); if (c) c.used = rm.id; }
    }
    if (d.size < x.res.pieces.length) return;
    let no = C.reduce((m, c) => Math.max(m, c.no || 0), 0);
    bins.forEach((b, i) => { const id = rm.id + '#' + i; if (b.left >= P.minOff && !C.some((c) => c.id === id)) C.push({ id, no: ++no, len: Math.round(b.left), from: rm.id, fromName: `reste de ${rm.name || 'la pièce'} ${b.tag}`, used: null }); });
  }
  function unmarkAll(Q, rm) {
    delete rm.plinthDone; delete rm.plinthPlan;
    if (Q.plinth && Q.plinth.chutes) Q.plinth.chutes = Q.plinth.chutes.filter((c) => !(c.from === rm.id && !c.used)).map((c) => (c.used === rm.id ? Object.assign({}, c, { used: null }) : c));
  }
  function act(k, v) {
    const st = curStep; if (!st) return;
    if (k === 'close') return close();
    if (k === 'mode') { W.mode = v; W.i = v === 'coupe' ? firstUncut() : 0; return render(); }
    if (k === 'tocut') { W.mode = 'coupe'; W.i = firstUncut(); return render(); }
    if (k === 'prev') { W.i--; return render(); }
    if (k === 'next' || k === 'skip') { W.i++; return render(); }
    if (k === 'ok') { const i = document.getElementById('plwv'); if (!save(st, num(i && i.value))) { App.toast(st.t === 'ang' ? 'Angle entre 30 et 179,9°' : 'Longueur entre 2 cm et 20 m'); i && i.focus(); return; } W.i++; return render(); }
    if (k === 'addloc') { const xx = num((document.getElementById('plwx') || {}).value) * 10, stk = W.stack.slice(), ss = stk.reduce((a, b) => a + b, 0); const { x } = data(); const tr = x && x.res.walls.find((t) => t.mkey === st.key); const len = tr ? tr.lenM || tr.len : 0; if (!(xx >= 0 && xx <= len) || !(ss > 0)) { App.toast(ss > 0 ? `Position entre 0 et ${fmt(len / 10, 0)} cm du départ` : 'Choisissez d\'abord une cale'); return; } W.stack = []; shimEdit(null, (L) => L.push({ x: Math.round(xx), s: ss, st: stk })); return; }
    if (k === 'shimall') { const ss = W.stack.reduce((a, b) => a + b, 0); if (!ss) return; W.stack = []; shimEdit((a) => { a[st.key] = ss; }); return; }
    if (k === 'cut') { if (st.last !== false) { const id = W.id, { x } = data(); App.mutate((Q) => { const rm = Q.shapes.find((s) => s.id === id); if (rm) markCut(Q, rm, x, st.n); }); } W.i++; return render(false); }
    if (k === 'reset') { const id = W.id; App.mutate((Q) => { const rm = Q.shapes.find((s) => s.id === id); if (rm) unmarkAll(Q, rm); }); W.i = 0; return render(false); }
  }
  /* cales : enregistrées tout de suite, la longueur tapée et pas encore validée est gardée */
  function shimEdit(fa, fl) {
    const st = curStep, id = W.id, i = document.getElementById('plwv'); if (!st || st.t !== 'len') return;
    W.keep = { key: st.key, v: i ? i.value : null, x: '' };
    App.mutate((Q) => { const rm = Q.shapes.find((s) => s.id === id); if (!rm) return;
      if (fa) { const a = Object.assign({}, rm.plinthShim || {}); fa(a); rm.plinthShim = a; }
      if (fl) { const all = Object.assign({}, rm.plinthShims || {}), L = (all[st.key] || []).slice(); fl(L); if (L.length) all[st.key] = L; else delete all[st.key]; rm.plinthShims = all; } });
    render(false);
  }
  function firstUncut() { const { x } = data(); if (!x) return 0; const L = cutSteps(x), d = new Set(x.r.plinthDone || []); const i = L.findIndex((s) => s.t === 'cut' && !d.has(s.n)); return i < 0 ? L.length - 1 : i; }
  function onClick(e) {
    const o = document.getElementById('plw');
    if (e.target === o) return act('close');
    const ck = e.target.closest('[data-wck]'); if (ck) { const v = +ck.dataset.wck; if (v) { if (W.stack.length < 6) W.stack.push(v); } else W.stack = []; const i = document.getElementById('plwv'), px = document.getElementById('plwx'); W.keep = { key: curStep.key, v: i ? i.value : null, x: px ? px.value : '' }; render(false); return; }
    const du = e.target.closest('[data-wdu]'); if (du) { shimEdit((a) => { delete a[curStep.key]; }); return; }
    const dl = e.target.closest('[data-wdl]'); if (dl) { shimEdit(null, (L) => L.splice(+dl.dataset.wdl, 1)); return; }
    const s = e.target.closest('[data-ws]'); if (s) { const i = document.getElementById('plwv'); const v = (num(i.value) || 0) + +s.dataset.ws; i.value = curStep.t === 'ang' ? deg(Math.max(30, Math.min(179.9, Math.round(v * 10) / 10))) : String(Math.max(20, Math.round(v))); preview(); return; }
    const b = e.target.closest('[data-w]'); if (b) act(b.dataset.w, b.dataset.v);
  }
  /* rouvert sur la même pièce : on reprend le relevé là où on l'avait laissé */
  K.wizard = (id, mode = 'releve') => { W.id = id; W.mode = mode; W.i = mode === 'coupe' ? firstUncut() : (W.pos && W.pos[id]) || 0; render(mode !== 'coupe'); };
})();
