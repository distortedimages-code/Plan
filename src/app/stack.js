/* Calepin — poser une machine sur un support (stand Jaspers, bureau, table) : étage, hauteur, dépassement et hauteur libre.
   La machine garde on (id du support), deck (n° d'étage) et onAt (repère du support au moment de la pose) : quand le support
   bouge, pivote ou change de taille, ses machines suivent ; la hauteur se lit toujours sur le support. */
(function () {
  const PL = globalThis.PL, G = PL.geom, App = globalThis.App, S = App.state;
  const K = (App.stack = {});
  const lib = (s) => s && s.lib && PL.lib.furniture.find((x) => x.id === s.lib);
  const GENERIC = [[/^(table|bureau)/, 750], [/^basse$/, 400], [/^besta$/, 420], [/^chevet$/, 500], [/^commode[36]$/, 780], [/^caisson$/, 600], [/^meublebas$/, 900], [/^hemnes8$/, 1310], [/^ilot$/, 900], [/^lavelinge$/, 850]];

  K.canPut = (s) => !!(s && s.kind === 'meuble' && (lib(s) || {}).put);
  const frame = (s) => {
    if (!s || !s.pts || s.pts.length !== 4) return null;
    const P = s.pts, w = G.dist(P[0], P[1]), d = G.dist(P[0], P[3]); if (w < 1 || d < 1) return null;
    return { o: P[0], U: G.mul(G.sub(P[1], P[0]), 1 / w), V: G.mul(G.sub(P[3], P[0]), 1 / d), w, d };
  };
  K.frame = frame;
  const at = (f, u, v) => G.add(G.add(f.o, G.mul(f.U, u)), G.mul(f.V, v));
  const loc = (f, p) => { const q = G.sub(p, f.o); return [G.dot(q, f.U), G.dot(q, f.V)]; };

  /* étages d'un support, en coordonnées du plan */
  K.decks = (s) => {
    if (!s || s.kind !== 'meuble' || K.canPut(s)) return [];
    const f = frame(s); if (!f) return [];
    const M = PL.furnModel && PL.furnModel(s.lib, f.w, f.d, s);
    if (M && M.decks) return M.decks.map((q, k) => ({ k, z: q.z, name: q.name, arm: q.arm, top: !!q.top, th: q.th, r: q.r, poly: q.pts.map(([u, v]) => at(f, u, v)) }));
    const g = GENERIC.find(([re]) => re.test(s.lib || '')); if (!g) return [];
    return [{ k: 0, z: g[1], name: 'plateau', poly: s.pts.slice() }];
  };
  K.isSupport = (s) => K.decks(s).length > 0;
  K.support = (s) => { if (!s || !s.on) return null; const p = App.byId(s.on); return p && p.kind === 'meuble' && p.floor === s.floor ? p : null; };
  K.deck = (s) => { const p = K.support(s); if (!p) return null; const D = K.decks(p); return D[Math.min(D.length - 1, Math.max(0, s.deck || 0))] || null; };
  K.zOf = (s) => { const q = K.deck(s); return q ? q.z : 0; };
  K.children = (p) => (p ? App.shapesOn(p.floor).filter((x) => x.on === p.id) : []);
  K.tweeter = (s) => { const it = lib(s); const sp = it && it.g && it.g.spk; return sp ? Math.round(Math.max(...sp.drv.map((q) => q[1])) * sp.h) : Math.round(K.height(s) / 2); };
  const tune = (p, s) => { if (p && p.lib === 'pied') p.tw = K.tweeter(s); };
  K.height = (s) => { const f = frame(s); const M = f && PL.furnModel && PL.furnModel(s.lib, f.w, f.d, s); return M ? M.h : 100; };

  /* la machine tient-elle sur son étage ? dépassement hors du plateau, hauteur libre sous l'étage du dessus */
  K.fit = (s) => {
    const p = K.support(s), q = p && K.deck(s); if (!q) return null;
    let over = 0; for (const c of s.pts) if (!G.pointInPoly(c, q.poly)) over = Math.max(over, G.distPointPoly(c, q.poly));
    const h = K.height(s); let limit = Infinity;
    const ovl = (A, B) => A.some((c) => G.pointInPoly(c, B)) || B.some((c) => G.pointInPoly(c, A)) || G.pointInPoly(G.centroid(A), B);
    for (const o of K.decks(p)) if (o.z > q.z + 1 && ovl(s.pts, o.poly)) limit = Math.min(limit, o.z - (o.th != null ? o.th : 30) - q.z);
    return { support: p, deck: q, over: over > 10 ? over : 0, h, limit, tall: Number.isFinite(limit) && h > limit + 2 ? h - limit : 0 };
  };

  /* après un déplacement : posée sur l'étage qui la reçoit, ou au sol */
  K.place = (s, opts = {}) => {
    if (!K.canPut(s)) return null;
    if (!s.on && (s.floorLock || (lib(s) || {}).low)) return null; // caisson de basse, ou machine posée au sol exprès : reste au sol
    const c = G.centroid(s.pts); const cands = [];
    for (const p of App.shapesOn(s.floor)) { if (p === s || p.kind !== 'meuble' || K.canPut(p)) continue; for (const q of K.decks(p)) if (G.pointInPoly(c, q.poly)) cands.push({ p, q }); }
    if (!cands.length) { const was = !!s.on; delete s.on; delete s.deck; delete s.onAt; return was ? { floor: true } : null; }
    let pick = cands.find((x) => x.p.id === s.on && x.q.k === (s.deck || 0));
    if (!pick || opts.fresh) { const cv = (x) => { const f = frame(x.p), qc = G.centroid(x.q.poly); return Math.round(Math.abs(G.dot(G.sub(c, qc), f ? f.V : { x: 0, y: 1 }))); }; pick = cands.slice().sort((a, b) => cv(a) - cv(b) || b.q.top - a.q.top || a.q.z - b.q.z)[0]; }
    s.on = pick.p.id; s.deck = pick.q.k; tune(pick.p, s); K.pin(s);
    return { support: pick.p, deck: pick.q };
  };
  // au chargement : un objet posable resté au sol par-dessus un meuble porteur (meuble devenu porteur depuis) s'y pose
  K.settle = () => { for (const s of S.p.shapes || []) if (K.canPut(s) && !s.on && !s.floorLock) K.place(s); };
  K.pin = (s) => { const f = frame(K.support(s)); if (f) s.onAt = [f.o.x, f.o.y, f.U.x, f.U.y, f.V.x, f.V.y, f.w, f.d]; };

  /* mettre la machine sur un étage précis (inspecteur) : glissée sur cet étage si elle n'y est pas */
  K.setDeck = (s, p, k) => {
    const q = K.decks(p)[k]; if (!q) return;
    const c = G.centroid(s.pts), qc = G.centroid(q.poly); let d = { x: 0, y: 0 };
    if (!G.pointInPoly(c, q.poly)) { const f = frame(p); const off = G.sub(qc, c); d = f && p.id === s.on && q.r == null ? G.mul(f.V, G.dot(off, f.V)) : off; }
    s.pts = s.pts.map((pt) => G.add(pt, d));
    s.on = p.id; s.deck = k; delete s.floorLock; tune(p, s); K.pin(s);
  };
  K.onStand = (s) => {
    const f = frame(s); if (!f) return null; let c = G.centroid(s.pts); const W = 300, D = 300;
    const sq = (o) => [G.add(G.add(o, G.mul(f.U, -W / 2)), G.mul(f.V, -D / 2)), G.add(G.add(o, G.mul(f.U, W / 2)), G.mul(f.V, -D / 2)), G.add(G.add(o, G.mul(f.U, W / 2)), G.mul(f.V, D / 2)), G.add(G.add(o, G.mul(f.U, -W / 2)), G.mul(f.V, D / 2))];
    // posée sur un bureau ou une table : le pied va juste derrière, s'il reste dans une pièce
    const cur = K.support(s);
    if (cur) {
      const hit = (Q) => Q.some((x) => G.pointInPoly(x, cur.pts)) || cur.pts.some((x) => G.pointInPoly(x, Q));
      for (let t = 0; t <= 1500; t += 10) {
        const o = G.add(c, G.mul(f.V, t)); const Q = sq(o); if (hit(Q)) continue;
        const o2 = G.add(o, G.mul(f.V, 20)), Q2 = sq(o2); if (App.rooms(s.floor).some((r) => Q2.every((x) => G.pointInPoly(x, r.pts)))) { const dv = G.mul(f.V, t + 20); s.pts = s.pts.map((x) => G.add(x, dv)); c = o2; }
        break;
      }
    }
    const pts = sq(c);
    const it = PL.lib.furniture.find((x) => x.id === 'pied'); const p = App.makeShape('meuble', pts, { name: it.name, lib: 'pied', floor: s.floor });
    const prev = K.support(s); if (prev && prev.lib === 'pied' && prev.ear) p.ear = prev.ear;
    S.p.shapes.push(p); K.setDeck(s, p, 0); return p;
  };
  /* Kallax couché ou debout : la largeur change autour du centre, le dos reste en place ; les machines gardent le dessus ou leur rangée */
  K.orient = (s, o) => {
    const it = lib(s), f = frame(s); if (!it || it.m !== 'kallax' || !f) return;
    const kids = K.children(s).map((x) => [x, K.deck(x)]);
    s.orient = o; const dw = (PL.kallaxSize(PL.kallaxGrid(it, s)[0]) - f.w) / 2, P = s.pts;
    s.pts = [G.add(P[0], G.mul(f.U, -dw)), G.add(P[1], G.mul(f.U, dw)), G.add(P[2], G.mul(f.U, dw)), G.add(P[3], G.mul(f.U, -dw))];
    K.sync();
    const D = K.decks(s);
    for (const [x, q0] of kids) {
      const c = G.centroid(x.pts), hit = D.filter((q) => !q.top && G.pointInPoly(c, q.poly));
      const q = !q0 || q0.top ? D[0] : hit.find((q) => q.r === q0.r) || hit.sort((a, b) => a.z - b.z)[0] || D[0];
      if (!q.top) { const f2 = frame(s), du = G.dot(G.sub(G.centroid(q.poly), c), f2.U); x.pts = x.pts.map((p) => G.add(p, G.mul(f2.U, du))); } // recentrée dans sa case
      x.deck = q.k; K.pin(x);
    }
  };
  /* miroir debout ou couché : la largeur au sol devient la hauteur, autour du centre, le dos reste au mur */
  K.hang = (s, o) => { // debout ↔ couché : largeur et hauteur s'échangent, autour du centre, le dos reste au mur
    const it = lib(s), f = frame(s); if (!it || it.m !== 'mir' || !f) return; const H = PL.mirrorH(it, s); if ((o === 'v') === (H >= f.w - 1)) return;
    s.hang = o; s.mh = Math.round(f.w) / 10; const dw = (H - f.w) / 2, P = s.pts; s.pts = [G.add(P[0], G.mul(f.U, -dw)), G.add(P[1], G.mul(f.U, dw)), G.add(P[2], G.mul(f.U, dw)), G.add(P[3], G.mul(f.U, -dw))];
  };
  K.under = (s) => !!(lib(s) || {}).under; // tapis : dessous des autres meubles, au dessin comme au clic
  K.ceil = (s) => !!(lib(s) || {}).ceil; // luminaire suspendu : au-dessus des autres meubles, au dessin comme au clic ; on passe dessous en visite
  K.layer = (s) => K.zOf(s) - (K.under(s) ? 1 : 0) + (K.ceil(s) ? 1e6 : 0);
  K.resizeTo = (s, W, D) => { const f = frame(s); if (!f) return; const c = G.centroid(s.pts), at2 = (a, b) => G.add(G.add(c, G.mul(f.U, a)), G.mul(f.V, b)); s.pts = [at2(-W / 2, -D / 2), at2(W / 2, -D / 2), at2(W / 2, D / 2), at2(-W / 2, D / 2)]; };
  K.toFloor = (s) => { delete s.on; delete s.deck; delete s.onAt; };
  /* BILLY recomposé dans la fiche : hauteur, surmeuble, couleur, éléments et façades ; le dos et le bord gauche ne bougent pas */
  K.billyEdit = (s, a, v) => {
    const it = lib(s), f = frame(s); if (!it || it.m !== 'billy' || !f) return;
    const c = PL.billyCfg(it, s, f.w), by = { h: c.h, top: c.top, col: c.col, mods: c.mods.map((m) => ({ w: m.w, f: m.f })) };
    if (a === 'byh') { by.h = +v === 106 ? 106 : 202; if (by.h === 106) by.top = false; }
    if (a === 'bytop') by.top = v === '1';
    if (a === 'bycol') by.col = v;
    if (a === 'byw') { const [i, x] = String(v).split(':').map(Number); if (by.mods[i]) by.mods[i].w = x === 40 ? 40 : 80; }
    if (a === 'bydel' && by.mods.length > 1) by.mods.splice(+v, 1);
    if (a === 'byadd') by.mods.push({ w: +v === 40 ? 40 : 80, f: 'o' });
    if (a === 'byf') { const [i, x] = String(v).split(':'); if (by.mods[+i]) by.mods[+i].f = x; }
    s.by = by;
    const W = by.mods.reduce((t, m) => t + m.w * 10, 0), c2 = PL.billyCfg(it, s, W), D = PL.billyDoors(c2) ? 300 : 280, o = G.add(f.o, G.mul(f.V, f.d)), fr = G.sub(o, G.mul(f.V, D));
    s.by = { h: c2.h, top: c2.top, col: c2.col, mods: c2.mods };
    s.pts = [fr, G.add(fr, G.mul(f.U, W)), G.add(o, G.mul(f.U, W)), o];
    if (/^(BILLY|Biblioth)/.test(s.name || '')) s.name = PL.billyName(c2);
  };

  /* le support a bougé (glissé, pivoté, miroir, redimensionné) : ses machines suivent */
  K.sync = () => {
    if (!S.p || !S.p.shapes) return;
    for (const s of S.p.shapes) {
      if (!s.on) continue; const p = App.byId(s.on);
      if (!p || p.kind !== 'meuble' || p.floor !== s.floor) { K.toFloor(s); continue; }
      const f = frame(p); if (!f) continue; const a = s.onAt;
      if (!a) { K.pin(s); continue; }
      const f0 = { o: { x: a[0], y: a[1] }, U: { x: a[2], y: a[3] }, V: { x: a[4], y: a[5] }, w: a[6], d: a[7] };
      if (G.dist(f0.o, f.o) < 0.01 && G.dist(f0.U, f.U) < 1e-6 && G.dist(f0.V, f.V) < 1e-6 && Math.abs(f0.w - f.w) < 0.01 && Math.abs(f0.d - f.d) < 0.01) continue;
      const c = G.centroid(s.pts), [cu, cv] = loc(f0, c);
      const nc = at(f, (cu / f0.w) * f.w, (cv / f0.d) * f.d);
      s.pts = s.pts.map((pt) => { const [ou, ov] = loc(f0, pt); return G.add(nc, G.add(G.mul(f.U, ou - cu), G.mul(f.V, ov - cv))); });
      K.pin(s);
    }
  };

  /* panneau de l'inspecteur */
  const fmt = (v) => (Math.round(v) / 10).toLocaleString('fr-FR');
  const esc = (t) => String(t).replace(/[&<>"']/g, (m) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[m]);
  K.fitText = (s) => {
    const F = K.fit(s); if (!F) return '';
    const bad = []; if (F.over) bad.push(`dépasse de ${fmt(F.over)} cm du plateau`); if (F.tall) bad.push(`trop haute de ${fmt(F.tall)} cm sous l'étage du dessus`);
    return bad.length ? `<b style="color:var(--red)">Attention : ${bad.join(', ')}.</b>` : `Tient sur l'étage${Number.isFinite(F.limit) ? ` (${fmt(F.limit - F.h)} cm libres au-dessus)` : ''}.`;
 };
  // téléviseur : sur pied ou au mur, hauteur du centre de l'écran, recul conseillé
  const tvHTML = (s, it) => { let h = '';
    { const wall = PL.tvWall(s), zc = PL.tvCenter(s), D = it.tvd.D;
        h += `<h3>Téléviseur ${D}"</h3><div class="chips">${[['0', 'Sur pied'], ['1', 'Au mur']].map(([v, l]) => `<button data-a="tvw" data-v="${v}" aria-pressed="${wall === (v === '1')}">${l}</button>`).join('')}</div>`
          + (wall ? `<div class="field"><label>Centre de l'écran au-dessus du sol</label><div class="unit"><input data-c="tvz" inputmode="decimal" value="${fmt(zc)}"><span>cm</span></div></div><div class="chips sm">${[100, 110, 120, 130].map((v) => `<button data-a="tvzq" data-v="${v}" aria-pressed="${Math.abs(zc - v * 10) < 5}">${v}</button>`).join('')}</div>` : '')
          + `<p class="hint2">Écran ${fmt(it.w * 10)} × ${fmt(it.tvd.H * 10)} cm. ${wall ? 'Assis, les yeux sont vers 100 à 110 cm : c\'est la bonne hauteur pour le centre de l\'écran. « Dos au mur » le plaque au mur.' : 'Posez-le sur le meuble TV : il s\'y installe tout seul.'} Recul conseillé en 4K : environ ${(Math.round(D * 2.54 * 1.2 / 10) / 10).toLocaleString('fr-FR')} m.</p>`; }
    return h; };
  /* hauteur de pose au mur (étendoirs) : boutons et saisie libre, en cm */
  const wallZ = (z, lab, list) => `<div class="field"><label>${lab}</label><div class="unit"><input data-c="wallz" inputmode="decimal" value="${String(Math.round(z * 10) / 10).replace('.', ',')}"><span>cm</span></div></div><div class="chips sm">${list.map((v) => `<button data-a="etd" data-v="az:${v}" aria-pressed="${Math.abs(z - v) < 0.5}">${v} cm</button>`).join('')}</div>`;
  K.inspHTML = (s) => {
    let h = '';
    { const it = lib(s); if (it && it.m === 'tv') { h += tvHTML(s, it); if (PL.tvWall(s)) return h; } }
    if (K.canPut(s)) {
      const p = K.support(s), q = p && K.deck(s); const sups = App.shapesOn(s.floor).filter((x) => x !== s && K.isSupport(x));
      h += `<h3>Posée</h3><p>${q ? `Sur <b>${esc((p.name || 'support').replace(/ \(.*\)$/, ''))}</b>, ${esc(q.name)} à <b>${fmt(q.z)} cm</b> du sol · machine haute de ${fmt(K.height(s))} cm. ${K.fitText(s)}` : `Au sol (haute de ${fmt(K.height(s))} cm).`}</p>`;
      if (p) { const D = K.decks(p); if (D.length > 1) h += `<div class="chips">${D.map((o) => `<button data-a="stdeck" data-v="${o.k}" aria-pressed="${o.k === q.k}">${esc(o.name)} · ${fmt(o.z)}</button>`).join('')}</div>`; }
      if (p && p.lib === 'pied') h += `<div class="row"><button class="btn sm" data-a="stsel" data-v="${p.id}">Régler le pied (oreille à ${PL.earHeight(p)} cm)</button></div>`;
      if ((lib(s) || {}).g && lib(s).g.spk && !lib(s).low && !(p && p.lib === 'pied')) h += `<div class="row"><button class="btn sm primary" data-a="stpied">Mettre sur un pied (tweeter à hauteur d'oreille)</button></div>`;
      h += `<div class="row" style="flex-wrap:wrap">${sups.filter((x) => !p || x.id !== p.id).map((x) => `<button class="btn sm" data-a="ston" data-v="${x.id}">Poser sur ${esc((x.name || 'support').replace(/ \(.*\)$/, ''))}</button>`).join('')}${p ? '<button class="btn sm ghost" data-a="stfloor">Poser au sol</button>' : ''}</div><p class="hint2">Glissez la machine sur le stand ou le bureau : elle se pose sur l'étage le plus proche et suit le support quand il bouge.</p>`;
      return h;
    }
    if (s.lib === 'jaspers') { const T = PL.jaspersTiers(s); h += `<h3>Étages (hauteur du plateau)</h3>${T.map((v, i) => `<div class="field"><label>Étage ${i + 1}${i === 0 ? ' (bras 60 cm)' : ' (bras 40 cm)'}</label><div class="unit"><input data-c="tier" data-i="${i}" inputmode="decimal" value="${v}"><span>cm</span></div></div>`).join('')}<p class="hint2">Réglables et inclinables sur le vrai stand ; 22 cm entre deux étages laissent environ 19 cm libres sous les bras du dessus.</p>`; }
    { const it = lib(s); if (it && it.m === 'kallax') { const g = PL.kallaxGrid(it, s), o = (s.orient || it.orient || 'v'), sq = it.grid[0] === it.grid[1], W = PL.kallaxSize(g[0]), H = PL.kallaxSize(g[1]);
      h += `<h3>Kallax ${g[0]} × ${g[1]}</h3>${sq ? '' : `<div class="chips">${[['h', 'Couché', PL.kallaxSize(Math.max(...it.grid)), PL.kallaxSize(Math.min(...it.grid))], ['v', 'Debout', PL.kallaxSize(Math.min(...it.grid)), PL.kallaxSize(Math.max(...it.grid))]].map(([v, l, a, b]) => `<button data-a="kxo" data-v="${v}" aria-pressed="${o === v}">${l} · ${fmt(a)} × ${fmt(b)}</button>`).join('')}</div>`}<p>${fmt(W)} cm de large × ${fmt(H)} cm de haut · dessus à <b>${fmt(H)} cm</b> · ${g[0] * g[1]} cases de 33,5 × 33,5 cm.</p><p class="hint2">Glissez une machine sur le Kallax : elle se pose sur le dessus. Pour la ranger dans une case, choisissez la case dans la fiche de la machine.</p>`; } }
    { const it = lib(s);
      if (it && it.m === 'desk' && it.dk.Hs) { const z = PL.deskHeight(it, s); h += `<h3>Hauteur du plateau</h3><div class="chips">${it.dk.Hs.map((v) => `<button data-a="dhq" data-v="${v}" aria-pressed="${z === v}">${v} cm</button>`).join('')}</div><p class="hint2">Réglable avec les boutons des pieds ; les objets posés dessus suivent.</p>`; }
      if (it && it.m === 'walkin' && !(it.wi && it.wi.glass)) h += `<p class="hint2">Receveur seul, à fleur du carrelage, bonde centrée. La taille se règle dans Dimensions ; ajoutez une « Vitre de douche fixe » à part et posez-la où vous voulez.</p>`;
      if (it && it.m === 'harper') { const st = PL.harperState(s);
        h += `<h3>Canapé Harper</h3><div class="chips">${[['g', 'Méridienne à gauche'], ['d', 'Méridienne à droite']].map(([v, l]) => `<button data-a="mer" data-v="${v}" aria-pressed="${st.mer === v}">${l}</button>`).join('')}</div><div class="chips">${[['0', 'Canapé'], ['1', 'Couchage déplié']].map(([v, l]) => `<button data-a="lit" data-v="${v}" aria-pressed="${st.lit === (v === '1')}">${l}</button>`).join('')}</div><p class="hint2">Couchage de 140 × 205 cm : la banquette se tire vers l'avant et on retire les coussins de dossier. Coffre de rangement dans la méridienne. Gauche et droite s'entendent face au canapé.</p>`; }
      if (it && it.m === 'kpdt') { const f = PL.pdt(s), n = App.shapesOn(s.floor).filter((x) => x.kind === 'meuble' && PL.lib.furniture.some((y) => y.id === x.lib && y.m === 'kpdt')).length;
        h += `<h3>Finition du plan de travail</h3><div class="chips sm">${PL.PDT.map(([k, l, c]) => `<button data-a="pdt" data-v="${k}" aria-pressed="${f.key === k}"><span class="dc-sw" style="background:${c};width:14px;height:14px;margin-right:6px"></span>${l}</button>`).join('')}</div>${n > 1 ? `<div class="row"><button class="btn sm" data-a="pdtall">Appliquer aux ${n} plans de travail</button></div>` : ''}<p class="hint2">Bois massif en lamelles de 4 cm aboutées, veinage dans la longueur (visible dans la visite 3D, mode Rendu). Le bon de commande indique du chêne.</p>`; }
      if (it && it.m === 'plante') { const hh = PL.plantH(it, s) / 10, pt = s.pot || it.pot;
        h += `<h3>Hauteur</h3><div class="chips sm">${(it.phs || [it.ph]).map((v) => `<button data-a="plh" data-v="${v}" aria-pressed="${hh === v}">${v} cm</button>`).join('')}</div><h3>Pot</h3><div class="chips sm">${PL.POTS.map(([v, l]) => `<button data-a="plpot" data-v="${v}" aria-pressed="${pt === v}">${l}</button>`).join('')}</div><p class="hint2">Hauteur totale, pot compris. Silhouette simplifiée, à l'échelle${it.put ? ' ; elle se pose aussi sur un meuble' : ''}.</p>`; }
      if (it && it.m === 'mazio') { const c = PL.mazioCfg(s); h += `<h3>Chaise haute Mazio</h3><div class="chips sm">${PL.MAZIO.map((x) => `<button data-a="mzc" data-v="${x[0]}" aria-pressed="${c === x[0]}"><span class="ik-sw" style="background:${x[2]}"></span>${x[1]}</button>`).join('')}</div><p class="hint2">50 × 51,5 cm, 95,5 cm de haut, assise à 65,5 cm pour un îlot ou un comptoir de 91 cm. Hévéa massif teinte châtaigne, coussin de 7 cm, repose-pieds en acier, dossier enveloppant avec une poignée cachée dessous. Le dossier est du côté du dos de la chaise sur le plan.</p>`; }
      if (it && it.m === 'bianca') { const c = PL.biancaCfg(s), ch = (k, L) => `<div class="chips sm">${L.map((x) => `<button data-a="bia" data-v="${k}:${x[0]}" aria-pressed="${c[k] === x[0]}"><span class="ik-sw" style="background:${x[2]}"></span>${x[1]}</button>`).join('')}</div>`;
        h += `<h3>Chaise Bianca</h3>${ch('wood', PL.BIANCA.wood)}${ch('fab', PL.BIANCA.fab)}<p class="hint2">49 × 44 cm, 76,5 cm de haut, assise à 51 cm. Chêne verni, coussin en bouclé sur contreplaqué, dossier cintré de 16 cm. Le dossier est du côté du dos de la chaise sur le plan ; « Pivoter » la tourne face à la table.</p>`; }
      if (it && it.m === 'prima') { const hg = s.hg === 'd' ? 'd' : 'g';
        if (it.pr !== 'evier80') h += `<h3>Porte</h3><div class="chips sm">${[['g', 'Charnières à gauche'], ['d', 'Charnières à droite']].map(([v, l]) => `<button data-a="phg" data-v="${v}" aria-pressed="${hg === v}">${l}</button>`).join('')}</div>`;
        if (it.pr === 'haut60') { const z0 = PL.primaHaut(s) / 10; h += `<h3>Hauteur de pose</h3><div class="field"><label>Bas du meuble au-dessus du sol</label><div class="unit"><input data-c="az" inputmode="decimal" value="${fmt(z0 * 10)}"><span>cm</span></div></div><div class="chips sm">${[130, 140, 145, 150, 160].map((v) => `<button data-a="azq" data-v="${v}" aria-pressed="${Math.abs(z0 - v) < 0.5}">${v}</button>`).join('')}</div><p class="hint2">Haut du meuble à ${fmt(z0 * 10 + 600)} cm. Au-dessus d'un plan de travail à 88 cm, on laisse souvent 55 à 60 cm : bas du meuble vers 145 cm.</p>`; }
        else h += `<p class="hint2">${it.pr === 'bas40' ? 'Socle de 10 cm en retrait, tiroir de 14 cm, porte et étagère, plan de travail mélaminé blanc de 19 mm (dessus à 87,9 cm) qui déborde de 1,6 cm devant.' : 'Socle de 10 cm en retrait, 2 portes et une étagère, dessus à 86 cm sans plan de travail : posez l\'évier Riga dessus (son rebord arrive à 87,9 cm, au niveau du plan du meuble de 40).'}</p>`; }
      if (it && it.m === 'riga') { const c = PL.rigaCfg(s), on = { col: c.col, tap: c.tap }, ch = (k, L) => `<div class="chips sm">${L.map((x) => `<button data-a="riga" data-v="${k}:${x[0]}" aria-pressed="${on[k] === x[0]}">${x[2] ? `<span class="ik-sw" style="background:${x[2]}"></span>` : ''}${x[1]}</button>`).join('')}</div>`;
        h += `<h3>Évier Riga</h3>${ch('col', PL.RIGA.col)}${ch('tap', PL.RIGA.tap)}<p class="hint2">78 × 50 cm, bac de 74 × 39 cm et 20 cm de profondeur, plage arrière avec 5 emplacements de robinetterie (celui du milieu est percé). Posé sur le meuble sous-évier de 80, son rebord de 19 mm arrive au niveau du plan de travail voisin. Le mitigeur n'est pas fourni avec l'évier : il est dessiné pour l'aperçu.</p>`; }
      if (it && it.m === 'lightess') { const c = PL.lightessCfg(s); h += `<h3>Finition</h3><div class="chips sm">${PL.LIGHTESS.map((x) => `<button data-a="lgt" data-v="${x[0]}" aria-pressed="${c === x[0]}"><span class="ik-sw" style="background:linear-gradient(135deg, ${x[2]} 50%, ${x[3]} 50%)"></span>${x[1]}</button>`).join('')}</div>`; }
      if (it && (it.m === 'cassian' || it.m === 'lightess')) { const zc = PL.wallLampZ(s, it.az0), WZ = it.wlz || [65, 65], su = App.fps && App.fps.stepUnder ? App.fps.stepUnder(s) : null, mk = !!(su && s.azRef === 'marche');
        h += `<h3>Hauteur de l'applique</h3>`;
        if (su) h += `<div class="chips sm">${[['sol', 'Depuis le sol'], ['marche', 'Depuis les marches']].map(([v, l]) => `<button data-a="azref" data-v="${v}" aria-pressed="${(v === 'marche') === mk}">${l}</button>`).join('')}</div>`;
        h += `<div class="field"><label>${mk ? 'Centre au-dessus de la marche' : 'Centre au-dessus du sol'}</label><div class="unit"><input data-c="az" inputmode="decimal" value="${fmt(zc)}"><span>cm</span></div></div><div class="chips sm">${(mk ? [170, 180, 190, 200, 210, 220] : it.az0 ? [110, 120, 130, 140, 150, 160] : [150, 160, 170, 175, 180, 190, 200]).map((v) => `<button data-a="azq" data-v="${v}" aria-pressed="${Math.abs(zc - v * 10) < 5}">${v}</button>`).join('')}</div>`;
        if (mk) { const zs = Math.round(su.z / 10), tot = zc + su.z; h += `<p class="hint2">Contre l'escalier, au droit de la marche ${su.k + 1} sur ${su.n} en partant du bas (dessus à ${fmt(Math.abs(su.z))} cm ${su.down ? 'sous le' : 'au-dessus du'} sol de l'étage). Centre de l'applique à ${fmt(tot)} cm ${tot < 0 ? 'sous le' : 'au-dessus du'} sol de l'étage${zs > 0 && tot > (S.p.floors.find((f) => f.id === s.floor) || {}).ceiling * 10 ? ', dans la trémie' : ''}. Elle suit la marche si vous la faites glisser le long du mur. Dans un escalier, on la pose souvent entre 180 et 200 cm au-dessus des marches.</p>`; }
        else h += `<p class="hint2">${it.az0 ? 'Hauteur du centre de la platine. ' : ''}Haut à ${fmt(zc + WZ[0])} cm, bas à ${fmt(zc - WZ[1])} cm. ${it.az0 ? 'Au-dessus d\'une tête de lit, on la pose souvent vers 120 à 140 cm du sol, pour lire sans avoir l\'ampoule dans les yeux.' : 'On pose souvent une applique entre 160 et 180 cm (plus bas à côté d\'un lit, vers 120 à 140).'}${su ? ' Elle est contre l\'escalier : « Depuis les marches » mesure la hauteur depuis la marche en dessous.' : ''}</p>`; }
      if (it && it.m === 'stefania') { const f = frame(s), D = f ? Math.round(Math.min(f.w, f.d) / 10) : it.w, n = PL.stefN(D * 10);
        h += `<h3>Modèle</h3><div class="chips sm">${[[3, 46], [5, 58], [6, 68]].map(([k, v]) => `<button data-a="lumd" data-v="${v}" aria-pressed="${n === k}">${k} lampes · Ø ${v}</button>`).join('')}</div><p class="hint2">${n} tulipes de verre blanc (E14), 9,5 cm sous le plafond${n > 3 ? ' (hauteur supposée comme le 3 lampes)' : ''}.</p>`; }
      if (it && (it.m === 'boho' || it.m === 'rondo')) { const f = frame(s), D = f ? Math.round(Math.min(f.w, f.d) / 10) : it.w, sizes = it.m === 'boho' ? [40, 60, 80] : it.rc ? [45, 60, 80] : [30, 45, 50, 60, 80];
        h += `<h3>Diamètre</h3><div class="chips sm">${sizes.map((v) => `<button data-a="lumd" data-v="${v}" aria-pressed="${Math.abs(D - v) < 1}">Ø ${v}</button>`).join('')}</div><p class="hint2">${it.m === 'boho' ? `Ø ${D} × ${fmt(PL.bohoH(D * 10))} cm. Seul le Ø 80 × 28 est au catalogue : les autres tailles sont à l'échelle.` : it.rc ? `Ø ${D} × 13 cm, tissu beige et liseré caramel, diffuseur blanc. Le Ø 45 a 4 douilles E27 (15 W LED au plus chacune).` : `Ø ${D} × 13 cm (hauteur relevée pour les Ø 50 et 80).`}</p>`; }
      if (it && it.lp === 'arstid') h += `<h3>Pied</h3><div class="chips">${[['laiton', 'Laiton'], ['nickel', 'Nickelé']].map(([v, l]) => `<button data-a="lfin" data-v="${v}" aria-pressed="${(s.fin || 'laiton') === v}">${l}</button>`).join('')}</div>`;
      if (it && it.ik && PL.IKEA[it.ik]) { const F = PL.IKEA[it.ik], c = PL.ikeaCol(it, s), n = App.shapesOn(s.floor).filter((x) => x.kind === 'meuble' && (PL.lib.furniture.find((y) => y.id === x.lib) || {}).ik === it.ik).length;
        const sw = (x) => { const o = x[3] || {}, b = o.top || o.front; return `<span class="ik-sw" style="background:${b ? `linear-gradient(135deg, ${b} 50%, ${x[2]} 50%)` : x[2]}"></span>`; };
        const chips = (a, L, on) => `<div class="chips sm">${L.map((x) => `<button data-a="${a}" data-v="${x[0]}" aria-pressed="${on === x[0]}">${sw(x)}${esc(x[1])}</button>`).join('')}</div>`;
        h += `<h3>${F.fronts ? 'Caisson' : 'Coloris'} ${esc(F.n)}</h3>${chips('icol', F.cols, c.key)}`;
        if (F.fronts) h += `<h3>Façades</h3>${chips('ifront', F.fronts, c.fkey)}`;
        if (n > 1) h += `<div class="row"><button class="btn sm" data-a="ikall">Même coloris pour les ${n} meubles ${esc(F.n)} de l'étage</button></div>`;
        h += `<p class="hint2">${F.cols.length === 1 && !F.fronts ? 'Un seul coloris au catalogue IKEA. ' : 'Coloris proposés par IKEA pour cette gamme (hors éditions limitées). '}${F.note || ''}Visible dans la visite 3D en mode Rendu${F.fronts ? ' : façades et caisson séparément' : ''}.</p>`; }
      if (it && it.m === 'tuenra') { const c = PL.tuenraCfg(s), T = PL.TUENRA, ch = (k, L) => `<div class="chips sm">${L.map((x) => `<button data-a="tn" data-v="${k}:${x[0]}" aria-pressed="${c[k] === x[0]}">${x[2] ? `<span class="ik-sw" style="background:${x[2]}"></span>` : ''}${x[1]}</button>`).join('')}</div>`;
        h += `<h3>Séparateur Tuenra</h3>${ch('fin', T.fin)}${ch('motif', T.motif)}${ch('side', T.side)}<p class="hint2">100 × 30 × 190 cm. Colonne de 30 cm à 5 cases ouvertes des deux côtés (28,4 / 53,4 / 28,4 / 28,4 / 28,4 cm du haut vers le bas), plinthe de 15 cm. Les cases, ${c.motif === 'lattes' ? 'la tablette ' : ''}et le dessus accueillent plantes et objets. ${c.motif === 'lattes' ? 'Patères côté avant du meuble.' : 'Métal noir.'}</p>`; }
      if (it && it.m === 'emma') { const c = PL.emmaCfg(s), E = PL.EMMA, on = { col: c.col, mat: c.mat ? '1' : '0' }, ch = (k, L) => `<div class="chips sm">${L.map((x) => `<button data-a="emma" data-v="${k}:${x[0]}" aria-pressed="${on[k] === x[0]}">${x[2] ? `<span class="ik-sw" style="background:${x[2]}"></span>` : ''}${x[1]}</button>`).join('')}</div>`;
        h += `<h3>Lit Emma Original</h3>${ch('col', E.col)}${ch('mat', E.mat)}<p class="hint2">165 × 208 × 90 cm avec la tête de lit (165 × 205 sans). Cadre tapissé de 33 cm de haut, dont 20 cm de pieds en bois, sommier à lattes ; tête de lit en tissu tapissé fixée sur 2 montants, réglable en hauteur (dessus à 90 cm ici). La tête de lit est du côté du mur.</p>`; }
      if (it && it.m === 'mir') h += `<h3>Éclairage du miroir</h3><div class="chips">${[['0', 'Sans éclairage'], ['1', 'LED derrière (halo)']].map(([v, l]) => `<button data-a="mhalo" data-v="${v}" aria-pressed="${!!s.halo === (v === '1')}">${l}</button>`).join('')}</div><p class="hint2">Un ruban LED derrière le miroir dessine un halo de lumière sur le mur, visible dans la visite 3D en mode Rendu.</p>`;
      if (it && (it.lum || (it.m === 'mir' && s.halo))) { const f = frame(s), q = PL.lumState(s), lm = PL.lumNominal(it, f ? f.w : it.w * 10, f ? f.d : it.d * 10), kn = q.k <= 2900 ? 'chaud' : q.k <= 3500 ? 'blanc chaud' : q.k <= 4500 ? 'neutre' : 'froid';
        h += `<h3>Lumière</h3><div class="chips">${[['1', 'Allumée'], ['0', 'Éteinte']].map(([v, l]) => `<button data-a="lon" data-v="${v}" aria-pressed="${q.on === (v === '1')}">${l}</button>`).join('')}</div>`
          + `<div class="field"><label>Chaleur · ${q.k} K, ${kn}</label><input type="range" min="2200" max="6500" step="100" value="${q.k}" data-c="lk" aria-label="Température de couleur"></div>`
          + `<div class="chips sm">${[[2700, '2700 K'], [3000, '3000 K'], [4000, '4000 K'], [5000, '5000 K'], [6500, '6500 K']].map(([v, l]) => `<button data-a="lkq" data-v="${v}" aria-pressed="${q.k === v}">${l}</button>`).join('')}</div>`
          + `<div class="field"><label>Intensité · ${q.i} %</label><input type="range" min="5" max="100" step="5" value="${q.i}" data-c="li" aria-label="Intensité"></div>`
          + `<p class="hint2">Environ ${Math.round((lm * q.i) / 100)} lumens${it.m === 'pendel3' || it.m === 'mir' ? '' : ' (ampoule au choix, non fournie)'}. On voit la lumière dans la visite 3D en mode Rendu : le bouton Lumières y règle aussi le moment de la journée.</p>`; }
      if (it && it.m === 'billy') { const f = frame(s), c = PL.billyCfg(it, s, f ? f.w : it.w * 10), Wt = c.mods.reduce((a, m) => a + m.w, 0), dr = PL.billyDoors(c);
        h += `<h3>${esc(PL.billyName(c).replace(' (IKEA)', ''))}</h3><div class="chips">${[106, 202].map((v) => `<button data-a="byh" data-v="${v}" aria-pressed="${c.h === v}">${v} cm</button>`).join('')}${c.h === 202 ? `<button data-a="bytop" data-v="${c.top ? 0 : 1}" aria-pressed="${c.top}">Surmeuble + 35</button>` : ''}</div>`
          + `<div class="chips sm">${PL.BILLY_COL.map(([v, l]) => `<button data-a="bycol" data-v="${v}" aria-pressed="${c.col === v}">${l}</button>`).join('')}</div>`
          + c.mods.map((m, i) => `<div class="field"><label>Élément ${i + 1} · ${m.w} cm</label><select data-c="byf" data-i="${i}">${PL.BILLY_F.filter(([v]) => (v !== 't' || m.w === 80) && (c.h === 202 || (v !== 'm' && v !== 'b'))).map(([v, l]) => `<option value="${v}"${m.f === v ? ' selected' : ''}>${l}</option>`).join('')}</select></div><div class="chips sm">${[40, 80].map((v) => `<button data-a="byw" data-v="${i}:${v}" aria-pressed="${m.w === v}">Largeur ${v}</button>`).join('')}${c.mods.length > 1 ? `<button data-a="bydel" data-v="${i}">Retirer</button>` : ''}</div>`).join('')
          + `<div class="row"><button class="btn sm" data-a="byadd" data-v="40">+ Élément de 40</button><button class="btn sm" data-a="byadd" data-v="80">+ Élément de 80</button></div>`
          + `<p class="hint2">${Wt} cm de large, ${dr ? '30 cm de profondeur avec les portes (caisson de 28)' : '28 cm de profondeur'}, ${c.h + (c.top ? 35 : 0)} cm de haut. Portes OXBERG : une par élément de 40, deux par élément de 80 (40 × 192, ou 40 × 97 pour les portes basses et le BILLY de 106 ; 40 × 35 sur le surmeuble). Le tiroir à roulettes (80 × 28 × 43, blanc seulement) va dans le bas d'un élément de 80. Le dos et le bord gauche restent en place quand on ajoute ou retire un élément. À fixer au mur.</p>`; }
      if (it && (it.m === 'kingston' || it.m === 'arezzo')) { const ki = it.m === 'kingston', U = PL.hungUnit[it.m], st = PL.kingState(s), f = frame(s), W = f ? f.w : it.w * 10, n = U.doors(W), zt = (st.mur ? st.z : U.FT) + U.H, pl = n > 1;
        h += `<h3>Meuble TV ${ki ? 'Kingston' : 'Arezzo'}</h3><div class="chips">${[['1', 'Suspendu au mur'], ['0', 'Sur pieds']].map(([v, l]) => `<button data-a="kmur" data-v="${v}" aria-pressed="${st.mur === (v === '1')}">${l}</button>`).join('')}</div>`
          + (st.mur ? `<div class="field"><label>Dessous du meuble au-dessus du sol</label><div class="unit"><input data-c="kz" inputmode="decimal" value="${fmt(st.z)}"><span>cm</span></div></div><div class="chips sm">${[15, 20, 25, 30, 40, 50].map((v) => `<button data-a="kzq" data-v="${v}" aria-pressed="${Math.abs(st.z - v * 10) < 5}">${v}</button>`).join('')}</div>` : '')
          + `<div class="chips">${[['0', 'Abattants fermés'], ['1', 'Abattants ouverts']].map(([v, l]) => `<button data-a="kop" data-v="${v}" aria-pressed="${st.open === (v === '1')}">${l}</button>`).join('')}</div>`
          + (ki ? `<div class="chips sm">${[105, 140, 210, 245, 280].map((v) => `<button data-a="kgw" data-v="${v}" aria-pressed="${Math.abs(W - v * 10) < 5}">${v} cm</button>`).join('')}</div>` : '')
          + `<p class="hint2">Dessus à <b>${fmt(zt)} cm</b> du sol · ${n} abattant${pl ? 's' : ''} ${ki ? 'push-to-open' : 'à vérin'} : ${pl ? 'ils s\'ouvrent' : 'il s\'ouvre'} vers le bas et ${pl ? 'restent' : 'reste'} à plat devant le meuble, sur ${fmt(U.flap)} cm (pointillés sur le plan)`
          + (ki ? ` · passe-câbles au dos. La fiche annonce 10 kg au plus sur le dessus : un grand téléviseur se fixe plutôt au mur, au-dessus. Pour ranger une box ou une machine dans une case, choisissez la case dans sa fiche.</p>`
            : ` · étagère fixe derrière, espace passe-câbles. Manguier massif de 57 kg : en suspendu, il faut des fixations adaptées à un mur plein. Sur pieds : 6 tiges noires d'environ 17 cm (estimées sur la photo, la fiche ne les cote pas). Une box ou une machine se range sur le fond ou l'étagère depuis sa fiche.</p>`); }
      if (it && it.m === 'brimcoif') { const o = !!s.miroir;
        h += `<h3>Coiffeuse BRIMNES</h3><div class="chips">${[['0', 'Couvercle fermé'], ['1', 'Miroir relevé']].map(([v, l]) => `<button data-a="miroir" data-v="${v}" aria-pressed="${o === (v === '1')}">${l}</button>`).join('')}</div><p class="hint2">70 × 42 cm, plateau à 77 cm, ${o ? '109 cm en haut du miroir relevé' : 'miroir caché sous le couvercle de droite (109 cm relevé)'}. Tiroir à gauche (intérieur 29 × 34 × 6 cm), casiers sous le couvercle, 65 cm sous la ceinture pour les jambes : un tabouret de 40 à 45 cm y va bien.</p>`; }
      if (it && it.m === 'trevtable') { const f = frame(s), n = PL.trevLeaves(f ? f.w : it.w * 10);
        h += `<h3>Rallonges</h3><div class="chips">${[[0, 'Fermée · 220'], [1, '1 rallonge · 270'], [2, '2 rallonges · 320']].map(([v, l]) => `<button data-a="trevx" data-v="${v}" aria-pressed="${n === v}">${l}</button>`).join('')}</div><p class="hint2">Les rallonges de 50 cm se glissent au centre (elles se rangent sous le plateau) ; la table s'allonge autour de son milieu. Jusqu'à 12 personnes avec les deux.</p>`; }
      if (it && it.m === 'pendel3') { const room = App.rooms().find((r) => G.pointInPoly(G.centroid(s.pts), r.pts)), C = room ? App.feat.ceiling(room) * 10 : 2500, [lo, hi] = PL.pendantRange(C), zb = PL.pendantBottom(s, C);
        h += `<h3>Hauteur de la suspension</h3><div class="field"><label>Bas des abat-jour au-dessus du sol</label><div class="unit"><input data-c="lz" inputmode="decimal" value="${fmt(zb)}"><span>cm</span></div></div><div class="chips sm">${[135, 140, 145, 150, 160, 180].filter((v) => v * 10 >= lo && v * 10 <= hi).map((v) => `<button data-a="lzq" data-v="${v}" aria-pressed="${Math.abs(zb - v * 10) < 5}">${v}</button>`).join('')}</div><p class="hint2">Plafond à ${fmt(C)} cm ici : le Comfort Lift règle de ${fmt(lo)} à ${fmt(hi)} cm. Au-dessus d'une table de 75 cm, on compte 60 à 70 cm d'écart (135 à 145 cm).</p>`; }
      if (it && it.m === 'dz30') h += `<h3>Dreame Z30</h3><p class="hint2">110,6 × 25,6 × 25,6 cm. Livré avec un socle au sol qui range les accessoires, sans perçage. Dreame n'en publie pas les cotes : il est estimé ici à 28 × 32 cm, ajustable ci-dessus. Prévoyez une prise à proximité pour le chargeur.</p>`;
      if (it && it.m === 'v15') { const c = PL.v15Cfg(s);
        h += `<h3>Dyson V15 Detect Absolute</h3><div class="chips sm">${PL.V15.map((x) => `<button data-a="v15" data-v="${x[0]}" aria-pressed="${c.col === x[0]}"><span class="ik-sw" style="background:${x[2]}"></span>${x[1]}</button>`).join('')}</div><p class="hint2">${it.dock === 'sol' ? 'Floor Dok Multi (105 × 13,5 × 33,5 cm), vendu à part : rien à percer, il range aussi 5 accessoires. La version sur station murale est aussi dans le catalogue.' : 'Station murale livrée avec l\'aspirateur, fixée pour que la brosse touche juste le sol ; prévoyez une prise à proximité. La version sur Floor Dok (socle au sol) est aussi dans le catalogue.'}</p>`; }
      if (it && it.m === 'vseau') { const mop = !(s.vs && s.vs.mop === false);
        h += `<h3>Seau Vileda UltraMax</h3><div class="chips sm"><button data-a="vs" data-v="1" aria-pressed="${mop}">Balai rangé dans le seau</button><button data-a="vs" data-v="0" aria-pressed="${!mop}">Seau seul</button></div><p class="hint2">Vileda ne publie pas les cotes du seau seul : environ 40 × 29 × 30 cm (10 L) d'après les fiches revendeurs, ajustables ci-dessus. Le balai seul, debout contre un mur, est aussi dans le catalogue.</p>`; }
      if (it && it.m === 'trep') { const c = PL.trepCfg(s);
        h += `<h3>Table à repasser</h3><div class="chips sm">${[80, 85, 90, 95, 100].map((x) => `<button data-a="trep" data-v="h:${x}" aria-pressed="${c.h === x}">${x} cm</button>`).join('')}</div><div class="chips sm"><button data-a="trep" data-v="side:g" aria-pressed="${c.side === 'g'}">Repose-fer à gauche</button><button data-a="trep" data-v="side:d" aria-pressed="${c.side === 'd'}">Repose-fer à droite</button></div><div class="chips sm">${PL.TREP.map((x) => `<button data-a="trep" data-v="col:${x[0]}" aria-pressed="${c.col === x[0]}"><span class="ik-sw" style="background:${x[2]}"></span>${x[1]}</button>`).join('')}</div><p class="hint2">Hauteur du plateau. Plus elle est basse, plus les pieds s'écartent (patins en pointillés sur le plan).</p>`; }
      if (it && it.m === 'pana') { const c = PL.panaCfg(s);
        h += `<h3>Panier bambou PANA ECO</h3><div class="chips sm">${PL.PANA.map((x) => `<button data-a="pana" data-v="${x[0]}" aria-pressed="${c.col === x[0]}"><span class="ik-sw" style="background:${x[2]}"></span>${x[1]}</button>`).join('')}</div><div class="chips sm"><button data-a="etd" data-v="dep:0" aria-pressed="${!s.deplie}">Couvercle fermé</button><button data-a="etd" data-v="dep:1" aria-pressed="${!!s.deplie}">Couvercle ouvert</button></div><p class="hint2">Dans la visite 3D, touchez le couvercle pour l'ouvrir ou le fermer. Les tailles 72 et 104 L sont aussi dans le catalogue.</p>`; }
      if (it && it.m === 'retract') { const c = PL.retCfg(s), f = frame(s), L = f ? f.d / 10 : it.d, max = c.fils === 5 ? 375 : 320, zc = PL.wallLampZ(s, it.az0 || 180) / 10;
        h += `<h3>Étendoir rétractable</h3>${wallZ(zc, 'Hauteur des fils', [60, 100, 140, 160, 180, 200])}<div class="chips sm"><button data-a="ret" data-v="fils:4" aria-pressed="${c.fils === 4}">4 fils (3,2 m)</button><button data-a="ret" data-v="fils:5" aria-pressed="${c.fils === 5}">5 fils (3,75 m)</button></div><div class="chips sm"><button data-a="etd" data-v="dep:0" aria-pressed="${!s.deplie}">Fils rangés</button><button data-a="etd" data-v="dep:1" aria-pressed="${!!s.deplie}">Fils déroulés</button></div><p class="hint2">${L > max + 0.5 ? `<b>Trop long :</b> ${fmt(L * 10)} cm entre les murs, ${max} cm au plus en ${c.fils} fils. ` : `${fmt(L * 10)} cm de fil entre le boîtier et la barre. `}Mettez le boîtier « Dos au mur » et réglez la profondeur sur la distance jusqu'au mur d'en face, où se visse la barre. Dans la visite 3D, touchez le boîtier, la barre ou un fil pour dérouler ou ranger les fils ; la visite s'ouvre dans l'état choisi ici.</p>`; }
      if (it && it.m === 'etendoir') { const c = PL.etdCfg(s), zt = PL.wallLampZ(s, it.az0 || 170) / 10;
        h += `<h3>Étendoir mural</h3>${wallZ(zt, 'Haut de l\'étendoir', [60, 100, 140, 160, 170, 180])}<div class="chips sm"><button data-a="etd" data-v="col:blanc" aria-pressed="${c.col === 'blanc'}"><span class="ik-sw" style="background:#f2f2f0"></span>Blanc</button><button data-a="etd" data-v="col:noir" aria-pressed="${c.col === 'noir'}"><span class="ik-sw" style="background:#27282b"></span>Noir</button></div><div class="chips sm"><button data-a="etd" data-v="dep:0" aria-pressed="${!s.deplie}">Replié</button><button data-a="etd" data-v="dep:1" aria-pressed="${!!s.deplie}">Déplié</button></div><p class="hint2">Replié, il ne dépasse que de quelques centimètres du mur ; ouvert, il avance de 50 cm (pointillés sur le plan). Dans la visite 3D, touchez-le pour le déplier ou le replier ; la visite s'ouvre dans l'état choisi ici.</p>`; }
      if (it && it.m === 'valberg') { const ch = s.vb && s.vb.ch === 'g' ? 'g' : 'd';
        h += `<h3>Congélateur Valberg</h3><div class="chips sm"><button data-a="vb" data-v="ch:g" aria-pressed="${ch === 'g'}">Charnières à gauche</button><button data-a="vb" data-v="ch:d" aria-pressed="${ch === 'd'}">Charnières à droite</button></div><p class="hint2">172,2 × 59,5 × 63,2 cm, 238 L, porte réversible. L'intérieur (tiroirs et abattants) est indicatif : la fiche ne détaille pas les compartiments. Dans la visite 3D, touchez la porte pour l'ouvrir ; laissez quelques centimètres derrière pour l'aération.</p>`; }
      if (it && it.m === 'romo') { const inR = !(s.romo && s.romo.robot === false);
        h += `<h3>DJI Romo P</h3><div class="chips sm"><button data-a="romo" data-v="1" aria-pressed="${inR}">Robot sur la station</button><button data-a="romo" data-v="0" aria-pressed="${!inR}">Station seule</button></div><p class="hint2">Station de 42,5 × 45,3 × 44 cm, façade transparente. Laissez de la place devant pour que le robot (Ø 35,1 cm) y entre. Le « Robot DJI Romo P seul » se place ailleurs pour vérifier qu'il passe sous les meubles (9,8 cm).</p>`; }
      if (it && it.m === 'haier') { const c = PL.haierCfg(s), ch = (k, cur, lab) => `<div class="chips sm">${PL.HAIER[k].map((x) => `<button data-a="frz" data-v="${k}:${x[0]}" aria-pressed="${cur === x[0]}">${lab ? lab(x) : x[1]}</button>`).join('')}</div>`;
        h += `<h3>Congélateur Haier UP 55</h3>${ch('facade', c.facade, (x) => `<span class="ik-sw" style="background:${x[2]}"></span>${x[1]}`)}${c.facade !== 'appareil' ? ch('poignee', c.poignee) : ''}<div class="chips sm"><button data-a="frz" data-v="ch:g" aria-pressed="${c.ch === 'g'}">Charnières à gauche</button><button data-a="frz" data-v="ch:d" aria-pressed="${c.ch === 'd'}">Charnières à droite</button></div><p class="hint2">Appareil encastrable de 54 × 54,5 × 176,9 cm, 200 L, Total No Frost, 9 tiroirs transparents. Il se loge dans une niche de colonne ; choisissez « Façade » pour voir la porte de meuble qui l'habille. Dans la visite 3D, touchez la porte pour l'ouvrir.</p>`; }
      if (it && it.m === 'pax150') { const c = PL.pax150Cfg(s), ch = (k, T, cur, lab) => `<div class="chips sm">${T.map((x) => `<button data-a="p150" data-v="${k}:${x[0]}" aria-pressed="${String(cur) === String(x[0])}">${lab ? lab(x) : x[1]}</button>`).join('')}</div>`, sw = (x) => `<span class="ik-sw" style="background:${x[2]}"></span>${x[1]}`;
        h += `<h3>PAX 150 · 2 caissons de 75</h3>${ch('h', PL.PAX.h, c.h)}${ch('col', PL.PAX.col, c.col, sw)}<h3>Caisson de gauche</h3>${ch('amG', PL.PAX.am, c.amG)}<p class="hint2">${PL.paxAmHint(c.amG, c.h)}</p><h3>Caisson de droite</h3>${ch('amD', PL.PAX.am, c.amD)}<p class="hint2">${PL.paxAmHint(c.amD, c.h)} Largeur intérieure 71,4 cm par caisson.</p><h3>Portes coulissantes</h3>${ch('porte', PL.PAX150.porte, c.porte)}${c.porte === 'mehamn' ? ch('pan', PL.PAX150.pan, c.pan, sw) : ''}${c.porte !== 'sans' ? ch('prof', PL.PAX150.prof, c.prof, sw) : ''}<p class="hint2">${c.porte === 'sans' ? 'Caissons ouverts : les 8 cm de rails à l\'avant restent libres.' : `Paire de portes de 150 × ${c.h} cm, 4 panneaux chacune, sur rails de 8 cm devant les caissons : rien ne déborde à l'ouverture. Dans la visite 3D, touchez une porte pour la faire coulisser devant l'autre.${c.h === 236 ? ' IKEA demande 240 cm sous plafond.' : ''}`}</p>`; }
      if (it && it.m === 'paxk') { const f = frame(s), W = f ? f.w : it.w * 10, c = PL.paxCfg(s, it, W), dok = PL.paxDoorsOK(W), ch = (k, cur, lab) => `<div class="chips sm">${PL.PAX[k].map((x) => `<button data-a="pax" data-v="${k}:${x[0]}" aria-pressed="${String(cur) === String(x[0])}">${lab ? lab(x) : x[1]}</button>`).join('')}</div>`;
        h += `<h3>PAX · caisson</h3>${ch('h', c.h)}${ch('col', c.col, (x) => `<span class="ik-sw" style="background:${x[2]}"></span>${x[1]}`)}<h3>Aménagement KOMPLEMENT</h3>${ch('am', c.am)}<p class="hint2">${PL.paxAmHint(c.am, c.h)}${W - 36 > 0 ? ` Largeur intérieure ${fmt(W - 36)} cm.` : ''}</p><h3>Portes</h3>${dok ? `${ch('porte', c.porte)}${c.porte !== 'sans' ? ch('poignee', c.poignee) : ''}${c.porte !== 'sans' && W < 900 ? `<div class="chips sm"><button data-a="pax" data-v="ch:g" aria-pressed="${c.ch === 'g'}">Charnières à gauche</button><button data-a="pax" data-v="ch:d" aria-pressed="${c.ch === 'd'}">Charnières à droite</button></div>` : ''}<p class="hint2">${c.porte === 'sans' ? 'Caisson ouvert.' : `${W >= 900 ? '2 portes' : '1 porte'} de 49,5 × ${c.h === 201 ? 195 : 229} cm. Dans la visite 3D, touchez une porte pour l'ouvrir ou la fermer : elle devient rouge si un meuble ou un mur la bloque. Le débattement est en pointillés sur le plan.`}</p>` : '<p class="hint2">Pas de porte battante pour un caisson de 75 cm chez IKEA (portes coulissantes ou rangement ouvert).</p>'}`; }
      if (it && it.m === 'etag5') { const c = PL.etagCfg(s);
        h += `<h3>Étagère Arrocco</h3><div class="chips sm">${PL.ETAG.col.map((x) => `<button data-a="etag" data-v="${x[0]}" aria-pressed="${c.col === x[0]}"><span class="ik-sw" style="background:${x[2]}"></span>${x[1]}</button>`).join('')}</div><p class="hint2">5 cases de 32,9 cm de haut sur un socle en retrait. À fixer au mur (sécurité anti-basculement) : « Dos au mur » la plaque contre la cloison.</p>`; }
      if (it && it.m === 'washer') { const c = PL.washCfg(s), sup = K.children(s).filter((x) => (lib(x) || {}).m === 'dryer');
        h += `<h3>Lave-linge Bosch Série 4</h3><div class="chips sm">${PL.WASH.kit.map((x) => `<button data-a="wash" data-v="kit:${x[0]}" aria-pressed="${c.kit === x[0]}">${x[1]}</button>`).join('')}</div><p class="hint2">${sup.length ? `Sèche-linge posé dessus, à ${fmt(848 + (c.kit === 'tablette' ? 32 : c.kit === 'kit' ? 14 : 0))} cm : la colonne monte à ${fmt(848 + (c.kit === 'tablette' ? 32 : c.kit === 'kit' ? 14 : 0) + 850)} cm.` : 'Pour empiler, glissez le sèche-linge AEG sur ce lave-linge : il se pose dessus.'} ${c.kit === 'sans' ? 'Sans kit, le sèche-linge n\'est pas tenu : les fabricants l\'imposent.' : c.kit === 'tablette' ? 'La tablette coulissante sert à poser le panier de linge.' : ''}</p>`; }
      if (it && it.m === 'dryer') { const p = K.support(s);
        h += `<h3>Sèche-linge AEG Série 9000</h3><p class="hint2">${p ? `Posé sur ${(p.name || 'le lave-linge').replace(/ \(.*\)$/, '')} : le centre de son hublot est à ${fmt(K.zOf(s) + 432)} cm du sol.` : 'Au sol. Glissez-le sur le lave-linge Bosch pour faire une colonne (il dépasse de 3 cm à l\'avant, plus profond).'}</p>`; }
      if (it && it.m === 'neo') { const c = PL.neoCfg(s), ch = (k, cur) => `<div class="chips sm">${PL.NEO[k].map((x) => `<button data-a="neo" data-v="${k}:${x[0]}" aria-pressed="${cur === x[0]}">${x[1]}</button>`).join('')}</div>`;
        h += `<h3>Baignoire Néo</h3>${ch('side', c.side)}<h3>Pare-bain</h3>${ch('pb', c.pb)}<h3>Marchepied en bois</h3><div class="chips sm"><button data-a="neo" data-v="mp:1" aria-pressed="${c.mp}">Avec</button><button data-a="neo" data-v="mp:0" aria-pressed="${!c.mp}">Sans</button></div><h3>Finition</h3>${ch('fin', c.fin)}<h3>Habillage</h3>${ch('hab', c.hab)}${c.hab !== 'nu' ? `<div class="chips sm"><span class="chipnote">Bouts habillés</span>${PL.NEO.ends.map((x) => `<button data-a="neo" data-v="ends:${x[0]}" aria-pressed="${c.ends === x[0]}">${x[1]}</button>`).join('')}</div>` : ''}${c.hab === 'carrelage' ? `<div class="chips sm">${PL.NEO.tf.map((x) => `<button data-a="neo" data-v="tf:${x[0]}" aria-pressed="${c.tf === x[0]}">${x[1]}</button>`).join('')}</div><div class="chips sm">${PL.NEO.tc.map((x) => `<button data-a="neo" data-v="tc:${x[0]}" aria-pressed="${c.tc === x[0]}"><span class="ik-sw" style="background:${x[2]}"></span>${x[1]}</button>`).join('')}</div>` : ''}<p class="hint2">${c.hab === 'carrelage' ? 'Le carrelage habille la façade, le pan coupé et le retrait côté bain, du sol jusque sous le rebord (panneau de 3 cm, le rebord dépasse de 7 mm). Les bouts contre un mur restent nus : choisissez ceux qui sont libres. ' : c.hab === 'alu' ? 'Tablier aluminium laqué blanc Néo (frontal et latéral), sous le rebord. ' : ''}Zone de douche de 90 cm de large ${c.side === 'g' ? 'à gauche' : 'à droite'}, bain de 70 cm avec dossier incliné, 48,5 cm de haut sur pieds réglables. Le pare-bain Néo (111,5 × 140 cm, verre 6 mm) a un volet fixe le long de la douche et un volet qui pivote sur le pan coupé, montré fermé. Le marchepied se glisse dans le retrait côté bain. « Dos au mur » plaque le grand côté contre la cloison.</p>`; }
      if (it && it.m === 'vitre' && it.vg) { const f = frame(s), W = f ? f.w : it.w * 10, side = PL.walkinSide(s), bar = PL.glassBar(s, it), c = PL.bristolCfg(s), g = it.vg;
        h += `<h3>Paroi Bristol</h3><div class="chips sm">${g.sizes.map((v) => `<button data-a="vitlen" data-v="${v}" aria-pressed="${Math.abs(W - v * 10) < 5}">${v} × ${g.H / 10}</button>`).join('')}</div><div class="chips sm">${PL.BRISTOL.fin.map((x) => `<button data-a="bri" data-v="fin:${x[0]}" aria-pressed="${c.fin === x[0]}"><span class="ik-sw" style="background:${x[2]}"></span>${x[1]}</button>`).join('')}</div><div class="chips sm">${PL.BRISTOL.verre.map((x) => `<button data-a="bri" data-v="verre:${x[0]}" aria-pressed="${c.verre === x[0]}"><span class="ik-sw" style="background:${x[2]}"></span>Verre ${x[1].toLowerCase()}</button>`).join('')}</div><div class="chips">${[['g', 'Profilé mural à gauche'], ['d', 'Profilé mural à droite']].map(([v, l]) => `<button data-a="vside" data-v="${v}" aria-pressed="${side === v}">${l}</button>`).join('')}</div><div class="chips sm">${g.bars.map((v) => `<button data-a="vbar" data-v="${v}" aria-pressed="${Math.abs(bar - v * 10) < 5}">Barre ${v}</button>`).join('')}</div><p class="hint2">Verre trempé 8 mm de ${fmt(W - g.prof)} cm, ${g.H / 10} cm de haut, profilé mural de 2,5 cm. La barre carrée de 1,9 cm part du haut du verre vers le mur d'en face (pointillés sur le plan, 120 cm au plus) : réglez-la sur la distance jusqu'à ce mur. « Pivoter » deux fois la fait passer de l'autre côté.</p>`; }
      else if (it && it.m === 'vitre') { const f = frame(s), W = f ? f.w : it.w * 10, side = PL.walkinSide(s), bar = PL.glassBar(s);
        h += `<h3>Vitre de douche</h3><div class="chips sm">${[60, 70, 80, 90, 100, 120, 140].map((v) => `<button data-a="vitlen" data-v="${v}" aria-pressed="${Math.abs(W - v * 10) < 5}">${v}</button>`).join('')}</div><div class="chips">${[['g', 'Profilé mural à gauche'], ['d', 'Profilé mural à droite']].map(([v, l]) => `<button data-a="vside" data-v="${v}" aria-pressed="${side === v}">${l}</button>`).join('')}</div><div class="chips sm">${[[0, 'Sans barre'], [60, 'Barre 60'], [90, 'Barre 90'], [120, 'Barre 120']].map(([v, l]) => `<button data-a="vbar" data-v="${v}" aria-pressed="${Math.abs(bar - v * 10) < 5}">${l}</button>`).join('')}</div><p class="hint2">Vitre de ${fmt(W)} cm, 2 m de haut. La longueur se règle aussi dans Dimensions ; le bout du profilé ne bouge pas. La barre part vers l'arrière (pointillés sur le plan) : « Pivoter » deux fois la fait passer de l'autre côté.</p>`; }
      if (it && it.m === 'walkin' && it.wi && it.wi.glass) { const f = frame(s), W = f ? f.w : it.w * 10, L = PL.walkinGlass(it, s, W), side = PL.walkinSide(s);
        h += `<h3>Vitre de douche</h3><div class="chips">${[['g', 'Vitre à gauche'], ['d', 'Vitre à droite']].map(([v, l]) => `<button data-a="vside" data-v="${v}" aria-pressed="${side === v}">${l}</button>`).join('')}</div><div class="field"><label>Longueur de la vitre</label><div class="unit"><input data-c="vl" inputmode="decimal" value="${fmt(L)}"><span>cm</span></div></div><div class="chips sm">${[60, 70, 80, 90, 100].filter((v) => v * 10 <= W).map((v) => `<button data-a="vlq" data-v="${v}" aria-pressed="${Math.abs(L - v * 10) < 5}">${v}</button>`).join('')}</div><p class="hint2">Accès de ${fmt(W - L)} cm de l'autre côté · vitre fixe de 2 m de haut · receveur encastré à fleur du carrelage, bonde centrée. « Dos au mur » met la vitre côté pièce.</p>`; }
      if (it && it.m === 'mir') { const f = frame(s), Wm = f ? f.w : it.w * 10, Hm = PL.mirrorH(it, s), z0 = PL.mirrorZ(it, s), round = it.mi.shape === 'round', sq = round || Math.abs(Hm - Wm) < 5, o = Hm >= Wm - 1 ? 'v' : 'h', lo = Math.min(Wm, Hm), hi = Math.max(Wm, Hm);
        h += `<h3>Pose du miroir</h3>${sq ? '' : `<div class="chips">${[['v', 'Debout', lo, hi], ['h', 'Couché', hi, lo]].map(([v, l, a, b]) => `<button data-a="hangq" data-v="${v}" aria-pressed="${o === v}">${l} · ${fmt(a)} × ${fmt(b)}</button>`).join('')}</div>`}${round ? `<p class="hint2">Rond Ø ${fmt(Wm)} cm : changez le diamètre avec la largeur, dans Dimensions.</p>` : `<div class="field"><label>Hauteur du miroir</label><div class="unit"><input data-c="mh" inputmode="decimal" value="${fmt(Hm)}"><span>cm</span></div></div><p class="hint2">La largeur se règle dans Dimensions.</p>`}<div class="field"><label>Bas du miroir à</label><div class="unit"><input data-c="mz" inputmode="decimal" value="${fmt(z0)}"><span>cm</span></div></div><div class="chips sm">${[[3, 'au sol'], [30, '30'], [90, '90'], [110, '110'], [Math.round(155 - Hm / 20), 'centré 155']].map(([v, l]) => `<button data-a="mzq" data-v="${v}" aria-pressed="${Math.abs(z0 - v * 10) < 5}">${l}</button>`).join('')}</div><p class="hint2">Haut du miroir à ${fmt(z0 + Hm)} cm. « Dos au mur » le plaque contre le mur le plus proche.</p>`; } }
    if (s.lib === 'please') { const z = PL.chairSeat(s); h += `<h3>Réglages</h3><div class="field"><label>Hauteur d'assise</label><div class="unit"><input data-c="seat" inputmode="decimal" value="${z}"><span>cm</span></div></div><div class="chips sm">${[42, 44, 46, 48, 50, 52].map((v) => `<button data-a="seatq" data-v="${v}" aria-pressed="${z === v}">${v}</button>`).join('')}</div><div class="chips">${[[0, 'Sans têtière'], [1, 'Avec têtière']].map(([v, l]) => `<button data-a="headq" data-v="${v}" aria-pressed="${!!s.head === !!v}">${l}</button>`).join('')}</div><p class="hint2">66 × 64 cm, ${fmt(z * 10 + 650 + (s.head ? 120 : 0))} cm de haut. Tournez-le face au bureau avec Pivoter.</p>`; }
    if (s.lib === 'persan') { const f = frame(s); if (f) { const L = Math.max(f.w, f.d), Sx = Math.min(f.w, f.d); h += `<h3>Taille du tapis</h3><div class="chips sm">${[[60, 90], [80, 150], [120, 180], [140, 200], [160, 230], [170, 240], [200, 300], [250, 350], [300, 400], [80, 300]].map(([a, b]) => `<button data-a="rugsz" data-v="${a}x${b}" aria-pressed="${Math.abs(Sx - a * 10) < 5 && Math.abs(L - b * 10) < 5}">${a} × ${b}${b / a > 3 ? ' galerie' : ''}</button>`).join('')}</div><p class="hint2">Ou toute autre taille dans Largeur et Profondeur ci-dessus. Les autres meubles se posent dessus.</p>`; } }
    if (s.lib === 'pied') { const e = PL.earHeight(s), kid = K.children(s)[0]; h += `<h3>Hauteur d'oreille</h3><div class="field"><label>Oreille de l'auditeur à</label><div class="unit"><input data-c="ear" inputmode="decimal" value="${e}"><span>cm</span></div></div><div class="chips sm">${[[110, 'assis 110'], [115, '115'], [120, 'assis 120'], [125, '125'], [160, 'debout 160']].map(([v, l]) => `<button data-a="earq" data-v="${v}" aria-pressed="${e === v}">${l}</button>`).join('')}</div><p>Plateau du pied à <b>${fmt(PL.standTop(s))} cm</b>${kid ? ` : tweeter de ${esc((kid.name || '').replace(/ \(.*\)$/, ''))} à ${fmt(PL.standTop(s) + K.tweeter(kid))} cm` : ''}.</p><p class="hint2">Le plateau se règle pour mettre le tweeter de l'enceinte posée dessus à hauteur d'oreille. Pivotez le pied (avec l'enceinte) pour l'orienter vers la place d'écoute.</p>`; }
    if (s.lib === 'idasen') { const t = PL.deskTop(s); h += `<h3>Hauteur du plateau</h3><div class="field"><label>Plateau à</label><div class="unit"><input data-c="desktop" inputmode="decimal" value="${t}"><span>cm</span></div></div><div class="chips sm">${[63, 72, 75, 105, 110, 127].map((v) => `<button data-a="desktopq" data-v="${v}" aria-pressed="${t === v}">${v}</button>`).join('')}</div><p class="hint2">De 63 à 127 cm : assis vers 72 cm, debout vers 105 – 110 cm. Les machines posées montent avec le plateau dans la visite 3D.</p>`; }
    const kids = K.children(s); if (kids.length) h += `<h3>Machines posées</h3><div class="list">${kids.map((x) => { const q = K.deck(x); const F = K.fit(x); const bad = F && (F.over || F.tall); return `<button class="item" data-a="stsel" data-v="${x.id}"><span class="nm">${esc((x.name || '').replace(/ \(.*\)$/, ''))}</span><span class="meta">${q ? esc(q.name) : ''}${bad ? ' · <b style="color:var(--red)">à revoir</b>' : ''}</span></button>`; }).join('')}</div>`;
    return h;
  };
})();
