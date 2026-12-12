/* Calepin — interface contextuelle : menu porte, menu cloison, barre flottante, aperçu de déplacement. */
(function () {
  const PL = globalThis.PL, G = PL.geom, App = globalThis.App, S = App.state, esc = App.esc;
  const $ = (id) => document.getElementById(id);
  const X = (App.ctx = {});
  const fmt = (v, d = 1) => (Math.round(v * 10 ** d) / 10 ** d).toLocaleString('fr-FR', { maximumFractionDigits: d });
  const num = (v) => { const x = parseFloat(String(v).replace(/\s/g, '').replace(',', '.')); return isFinite(x) ? x : null; };
  const L = (i) => String.fromCharCode(65 + (i % 26));
  const LOCK = '<svg viewBox="0 0 16 16"><rect x="3" y="7" width="10" height="7"/><path d="M5 7V5a3 3 0 0 1 6 0v2"/></svg>';

  /* ---------- configurations d'une porte, dans un repère stable ---------- */
  X.configs = (room, o) => {
    const pr = App.ops.primary(room, o); const tw = App.ops.twin(pr.room, pr.o);
    const base = tw && tw.o.oid < pr.o.oid ? tw : pr; const other = tw ? (base === pr ? tw : pr) : null;
    const g = App.ops.geo(base.room, base.o); const into = App.ops.opensInto(pr.room, pr.o);
    const H = App.ops.hingePt(pr.room, pr.o);
    return { pr, base, other, g, curInto: into === base.room ? 0 : 1, curH: G.dist(H, g.p0) <= G.dist(H, g.p1) ? 0 : 1, names: [base.room.name || 'Pièce', other ? other.room.name || 'Pièce' : 'Extérieur'] };
  };
  X.handingOf = (c, into, h) => { const f = into === 0 ? c.g.nin : G.mul(c.g.nin, -1); const H = h ? c.g.p1 : c.g.p0; const right = { x: f.y, y: -f.x }; return G.dot(G.sub(H, c.g.mid), right) > 0 ? 'droit' : 'gauche'; };
  X.setConfig = (room, o, into, h) => {
    const c = X.configs(room, o); const H = h ? c.g.p1 : c.g.p0; const type = c.pr.o.type;
    App.mutate(() => {
      const tgt = into === 1 && c.other ? c.other : c.base; const tw = App.ops.twin(tgt.room, tgt.o);
      if (tw) { tw.o.sw = 0; tw.o.out = false; }
      const ng = App.ops.geo(tgt.room, tgt.o);
      tgt.o.sw = 1; tgt.o.type = type; tgt.o.out = into === 1 && !c.other; tgt.o.hinge = G.dist(H, ng.p0) <= G.dist(H, ng.p1) ? 'g' : 'd';
      S.sel = { id: tgt.room.id, oid: tgt.o.oid };
    });
  };

  /* pictogramme orienté comme sur le plan */
  function picto(c, type, into, h) {
    const s0 = App.w2s(c.g.p0), s1 = App.w2s(c.g.p1); const d = G.norm(G.sub(s1, s0)); const ns = G.norm({ x: c.g.nin.x, y: -c.g.nin.y });
    const C = { x: 36, y: 36 }, hw = 14, P0 = G.sub(C, G.mul(d, hw)), P1 = G.add(C, G.mul(d, hw)), side = into === 0 ? ns : G.mul(ns, -1);
    const pt = (p) => p.x.toFixed(1) + ' ' + p.y.toFixed(1);
    const A0 = G.sub(C, G.mul(d, 33)), A1 = G.add(C, G.mul(d, 33));
    let s = `<path class="w" d="M${pt(A0)}L${pt(P0)}M${pt(P1)}L${pt(A1)}"/>`;
    const leafArc = (Hh, E, r) => { const tip = G.add(Hh, G.mul(side, r)); const v1 = G.sub(E, Hh), v2 = G.sub(tip, Hh); const sweep = v1.x * v2.y - v1.y * v2.x > 0 ? 1 : 0; return `<path class="l" d="M${pt(Hh)}L${pt(tip)}"/><path class="a" d="M${pt(E)}A${r} ${r} 0 0 ${sweep} ${pt(tip)}"/>`; };
    if (type === 'porte') s += leafArc(h ? P1 : P0, h ? P0 : P1, 2 * hw);
    else if (type === 'porte2') s += leafArc(P0, C, hw) + leafArc(P1, C, hw);
    else { const off = G.mul(side, 5); const from = h ? P1 : P0, to = h ? P0 : P1; const q0 = G.add(from, off), q1 = G.add(to, off); const ar = G.add(q1, G.mul(G.norm(G.sub(q1, q0)), -6)); s += `<path class="l" d="M${pt(q0)}L${pt(q1)}"/><path class="a" d="M${pt(G.add(ar, G.mul(side, 3)))}L${pt(q1)}L${pt(G.sub(ar, G.mul(side, 3)))}"/>`; }
    return `<svg viewBox="0 0 72 72" aria-hidden="true">${s}</svg>`;
  }

  /* ---------- menu porte / fenêtre ---------- */
  X.inspOpening = () => {
    const f = App.ops.selected(); if (!f) return '';
    const { room, o } = f; const tw = App.ops.twin(room, o); const g = App.ops.geo(room, o); const isDoor = App.ops.DOORS.includes(o.type); const isWin = ['fenetre', 'porte-fenetre', 'baie', 'fixe', 'velux', 'sautdeloup'].includes(o.type);
    const where = tw ? `Entre ${esc(room.name || 'pièce')} et ${esc(tw.room.name || 'pièce')}` : `${esc(room.name || 'Pièce')} · mur ${App.walls.name(room, o.wall)}`;
    let h = `<button class="link" data-x="back">← ${esc(room.name || 'Pièce')}</button>
      <div class="ctxhead"><h2>${esc(App.ops.name(o.type))}</h2><span class="big2">${App.fmtCm(o.width, 0)}<small>cm</small></span></div><p class="lead">${where}${o.type === 'porte' ? ' · poussant ' + App.ops.handing(room, o) : ''}</p>`;
    if (isDoor) {
      const c = X.configs(room, o); const two = o.type === 'porte2';
      const cells = []; for (const into of [0, 1]) for (const hh of two ? [0] : [0, 1]) cells.push({ into, hh });
      h += `<h3>${o.type === 'coulissante' || o.type === 'galandage' ? 'Côté et sens de glissement' : 'Sens d\'ouverture'}</h3><div class="picker ${two ? 'two' : ''}">${cells.map(({ into, hh }) => { const on = c.curInto === into && (two || c.curH === hh); return `<button data-x="cfg" data-into="${into}" data-h="${hh}" aria-pressed="${on}">${picto(c, o.type, into, hh)}<b>${esc(c.names[into])}</b>${o.type === 'porte' ? `<small>poussant ${X.handingOf(c, into, hh)}</small>` : ''}</button>`; }).join('')}</div>`;
      if (o.type === 'porte') h += `<p class="hint2">Poussant droit : les paumelles sont à droite quand on pousse la porte.</p>`;
    }
    h += `<h3>Dimensions</h3>
      <div class="field"><label>Largeur de passage</label><div class="unit"><input data-xc="width" inputmode="decimal" value="${fmt(o.width / 10)}"><span>cm</span></div></div>
      ${isDoor || o.type === 'passage' ? `<div class="chips sm">${[63, 73, 83, 93].map((v) => `<button data-x="w" data-v="${v}" aria-pressed="${Math.abs(o.width / 10 - v) < 0.5}">${v}</button>`).join('')}<span class="chipnote">vantaux standard</span></div>` : ''}
      <div class="field"><label>Hauteur</label><div class="unit"><input data-xc="h" inputmode="decimal" value="${o.h ? fmt(o.h / 10) : ''}"><span>cm</span></div></div>
      ${isDoor ? `<div class="chips sm">${[204, 215, 224].map((v) => `<button data-x="hh" data-v="${v}" aria-pressed="${o.h && Math.abs(o.h / 10 - v) < 0.5}">${v}</button>`).join('')}</div>` : ''}
      ${(() => { const L = PL.lib.openings.find((x) => x.id === o.type) || {}; if (L.widths) return `<div class="chips sm">${L.widths.map((v) => `<button data-x="w" data-v="${v}" aria-pressed="${Math.abs(o.width / 10 - v) < 0.5}">${v}</button>`).join('')}<span class="chipnote">largeurs courantes</span></div>`; if (L.sizes) return `<div class="chips sm">${L.sizes.map((q) => `<button data-x="vx" data-v="${q.code}" aria-pressed="${Math.abs(o.width - q.w) < 5 && Math.abs((o.h || L.h) - q.h) < 5}">${q.code} · ${q.w / 10} × ${q.h / 10}</button>`).join('')}</div><p class="hint2">Tailles Velux courantes (largeur × hauteur en cm). Sur le plan, le pointillé montre son emprise dans le rampant.</p>`; return ''; })()}
      ${o.type === 'velux' ? (() => { const up = o.up ?? 150, xd = App.ext && App.ext.wallDepth ? App.ext.wallDepth(room, o) : null;
        return `<div class="field"><label>Recul depuis le mur (dans le rampant)</label><div class="unit"><input data-xc="up" inputmode="decimal" value="${fmt(up / 10)}"><span>cm</span></div></div><div class="chips sm">${[0, 15, 50, 100, 150].map((v) => `<button data-x="vxup" data-v="${v}" aria-pressed="${Math.abs(up / 10 - v) < 0.5}">${v}</button>`).join('')}</div>
        <p class="hint2">${xd ? 'Mur de façade : en 3D, le velux est percé dans le toit au-dessus de ce mur, à ' + fmt(up / 10) + ' cm du pied-droit (mesuré à plat), et la lumière passe.' : 'Ce mur est à l\'intérieur de la maison : posez le velux sur le mur de la pièce qui donne sur la façade, sous le rampant, pour qu\'il soit percé dans le toit.'}</p>`; })() : ''}
      ${o.type === 'sautdeloup' ? `<div class="field"><label>Profondeur du puits (dehors)</label><div class="unit"><input data-xc="well" inputmode="decimal" value="${fmt((o.well || 500) / 10)}"><span>cm</span></div></div><p class="hint2">Fenêtre haute de sous-sol : l'allège se mesure depuis le sol de la pièce. Le puits de lumière (saut de loup) est dessiné dehors, devant la fenêtre, 10 cm plus large de chaque côté.</p>` : ''}
      ${isWin && o.type !== 'velux' ? (() => { const Hw = App.fps.wallHeightAt(room, o), sill = o.sill || 0, h = o.h || 0, above = Hw - sill - h;
        return `<div class="field"><label>Haut de la fenêtre</label><div class="unit"><input data-xc="top" inputmode="decimal" value="${fmt((sill + h) / 10)}"><span>cm</span></div></div>
        <div class="row" style="flex-wrap:wrap;gap:8px"><button class="btn sm" data-x="vcenter">Centrer en hauteur</button><button class="btn sm" data-x="vtop" data-v="2150">Haut à 215 (portes)</button></div>
        <p class="hint2">Mur de ${fmt(Hw / 10)} cm ici${Hw < App.feat.ceiling(room) * 10 - 5 ? ' (sous rampant)' : ''} : ${fmt(sill / 10)} cm sous la fenêtre, ${above >= 0 ? fmt(above / 10) + ' cm au-dessus' : '<b style="color:var(--red)">elle dépasse le plafond de ' + fmt(-above / 10) + ' cm</b>'}.</p>`; })() : ''}
      ${isWin ? `<div class="field"><label>Allège</label><div class="unit"><input data-xc="sill" inputmode="decimal" value="${o.sill != null ? fmt(o.sill / 10) : ''}"><span>cm</span></div></div>` : ''}
      <div class="field"><label>Distance à l'angle ${L(o.wall)}</label><div class="unit"><input data-xc="pos" inputmode="decimal" value="${fmt(g.pos / 10)}"><span>cm</span></div></div>
      <p class="hint2">Sur le plan : glissez l'ouverture le long du mur, tirez ses extrémités pour l'élargir.</p>
      ${X.recessAt(f) ? `<div class="preview"><b>Mur en décrochement</b> — la pièce entre de ${App.fmtCm(X.recessAt(f).off, 0)} cm dans l'épaisseur du mur autour de cette ouverture (souvent un vantail coulissant ou une embrasure lus comme une cloison sur le PDF).<div class="row" style="margin-top:8px"><button class="btn sm red" data-x="dstraight">Redresser le mur</button></div></div>` : ''}
      ${isWin && PL.lib.winRefs.length ? `<h3>Référence</h3><div class="chips">${PL.lib.winRefs.map((q) => `<button data-x="wref" data-v="${q.id}" aria-pressed="${o.ref === q.id}">${esc(q.short || q.name)}</button>`).join('')}</div>${o.ref ? `<p class="hint2">${esc((PL.lib.winRefs.find((q) => q.id === o.ref) || {}).name || '')} — changer une cote la détache de la référence.</p>` : ''}` : ''}
      ${o.type === 'fenetre' || o.type === 'porte-fenetre' ? `<div class="field"><label>Partie fixe en bas (vitrée)</label><div class="unit"><input data-xc="fixe" inputmode="decimal" value="${o.fixe ? fmt(o.fixe / 10) : ''}" placeholder="aucune"><span>cm</span></div></div><div class="chips sm">${[0, 50, 60, 70].map((v) => `<button data-x="fixe" data-v="${v}" aria-pressed="${Math.round((o.fixe || 0) / 10) === v}">${v ? v : 'Aucune'}</button>`).join('')}</div>` : ''}
      ${o.type === 'fenetre' || o.type === 'porte-fenetre' ? `<h3>Ouvrants</h3><div class="chips"><button data-x="leaves" data-v="1" aria-pressed="${App.ops.leaves(o) === 1}">1 vantail</button><button data-x="leaves" data-v="2" aria-pressed="${App.ops.leaves(o) === 2}">2 vantaux</button>${App.ops.leaves(o) === 1 ? `<button data-x="hinge">Gonds à ${o.hinge === 'd' ? 'droite' : 'gauche'} ⇄</button>` : ''}</div>` : ''}
      <h3>Type</h3><div class="chips">${PL.lib.openings.map((t) => `<button data-x="type" data-v="${t.id}" aria-pressed="${t.id === o.type}">${esc(t.name)}</button>`).join('')}</div>
      <div class="row" style="margin-top:18px"><button class="btn sm" data-x="zoom">Zoomer</button><button class="btn sm red" data-x="del">Supprimer</button></div>`;
    return h;
  };

  X.recessAt = (f) => {
    const tw = App.ops.twin(f.room, f.o);
    for (const x of [f, tw]) { if (!x) continue; const b = App.walls.recessBase(x.room, x.o.wall); if (b != null && App.walls.chainPlan(x.room, x.o.wall)) { const W = App.ops.wall(x.room, x.o.wall), V = App.ops.wall(x.room, b); return { room: x.room, wall: x.o.wall, off: G.dot(G.sub(V.a, W.a), W.nin) }; } }
    return null;
  };

  /* ---------- menu cloison ---------- */
  X.inspWall = () => {
    const room = App.selected(); const i = S.sel.wall; if (!room || i == null || i >= room.pts.length) return '';
    const n = room.pts.length, W = App.ops.wall(room, i), parts = App.walls.partners(room, i), th = App.walls.thickness(room, i), locked = App.walls.isLocked(room, i);
    const others = [...new Set(parts.map((p) => p.room))]; const P = S.pending;
    const end = S.wallEnd || App.walls.defaultEnd(room, i);
    let h = `<button class="link" data-x="back">← ${esc(room.name || 'Pièce')}</button>
      <div class="ctxhead"><h2>${parts.length ? 'Cloison' : 'Mur'} ${App.walls.name(room, i)}</h2><span class="big2">${App.fmtCm(W.el)}<small>cm</small></span></div>
      <p class="lead">${parts.length ? `Entre ${esc(room.name || 'pièce')} et ${others.map((r) => esc(r.name || 'pièce')).join(', ')}${th > 15 ? ` · épaisseur ${App.fmtCm(th, 0)} cm` : ""}` : `${esc(room.name || 'Pièce')} · mur extérieur ou sans voisin`}</p>`;
    if (!locked && !P && App.sketch.tips(room, i).length) h += `<p class="note">Cette cloison s'arrête dans une pièce : tirez la flèche à son bout pour la prolonger, puis ajustez la longueur au centimètre.</p>`;
    if (P) {
      const toward = P.delta < 0 ? (others[0] ? others[0].name : 'l\'extérieur') : room.name;
      h += `<div class="preview"><b>Aperçu</b> — ${P.info ? esc(P.info) + ' · ' : ''}la cloison avance de ${App.fmtCm(Math.abs(P.delta))} cm vers ${esc(toward || 'la pièce')}.
        ${P.affected.length ? `<ul>${P.affected.map((a) => `<li>${esc(a.name || 'Pièce')} · mur ${App.walls.name(App.byId(a.id), a.i)} : ${App.fmtCm(a.L0)} → <b>${App.fmtCm(a.L1)}</b> cm${a.locked ? ' <span class="tag red">cote verrouillée</span>' : ''}</li>`).join('')}</ul>` : ''}
        ${P.valid ? '' : '<p class="warn">Une pièce se retournerait : réduisez le déplacement.</p>'}
        <div class="row"><button class="btn sm ghost" data-x="pcancel">Annuler</button><button class="btn sm red" data-x="pok" ${P.valid ? '' : 'disabled'}>Valider</button></div></div>`;
    }
    h += `<div class="row" style="margin:12px 0 4px"><button class="btn sm ${locked ? 'primary' : ''}" data-x="wlock">${LOCK}${locked ? 'Cloison verrouillée' : 'Verrouiller la cloison'}</button>${parts.length ? '<button class="btn sm ghost" data-x="wmerge">Supprimer la cloison</button>' : ''}${App.walls.canStraighten(room, i) ? '<button class="btn sm" data-x="wstraight">Redresser</button>' : ''}${(() => { const j = App.sketch.joinCandidate(room, i); return j ? `<button class="btn sm" data-x="wjoin">Joindre à ${esc(j.room.name || 'la pièce voisine')}</button>` : ''; })()}</div>
      ${App.walls.canStraighten(room, i) ? '<p class="hint2">Redresser : supprime les décrochements de moins de 30 cm le long de ce mur (embrasures, châssis…) et l\'aligne d\'un seul trait sur ses deux bouts ; une fenêtre ou une porte en renfoncement prend toute la largeur du trou.</p>' : ''}
      <h3>Longueur</h3>
      <div class="field"><label>Longueur ${App.walls.name(room, i)}</label><div class="unit"><input data-xc="wlen" inputmode="decimal" value="${fmt(W.el / 10)}" ${locked ? '' : ''}><span>cm</span></div></div>
      <div class="seg"><button data-x="wend" data-v="A" aria-pressed="${end === 'A'}">Allonger côté ${L(i)}</button><button data-x="wend" data-v="B" aria-pressed="${end === 'B'}">Allonger côté ${L((i + 1) % n)}</button></div>
      <p class="hint2">Le mur voisin de ce côté se déplace parallèlement ; les autres ne bougent pas.</p>
      ${parts.length && th != null ? `<h3>Épaisseur</h3><div class="field"><label>Épaisseur de la cloison</label><div class="unit"><input data-xc="wthick" inputmode="decimal" value="${fmt(th / 10)}"><span>cm</span></div></div><p class="hint2">Seul le côté ${esc(room.name || 'de cette pièce')} bouge ; ${esc(others[0] ? others[0].name || 'la pièce voisine' : 'la pièce voisine')} ne change pas. Sur le plan : bouton « Épaisseur », puis glissez la poignée ↔.</p>` : ''}
      <h3>Déplacer la cloison</h3>
      <div class="field"><label>Décaler de</label><div class="unit"><input data-xc="wmove" inputmode="decimal" placeholder="0"><span>cm</span></div></div>
      <div class="seg"><button data-x="wdir" data-v="out" aria-pressed="${S.wallDir !== 'in'}">Agrandir ${esc(room.name || 'la pièce')}</button><button data-x="wdir" data-v="in" aria-pressed="${S.wallDir === 'in'}">${others.length ? 'Agrandir ' + esc(others[0].name || 'la voisine') : 'Réduire la pièce'}</button></div>
      <p class="hint2">Ou glissez la poignée sur le plan. Seuls les murs parallèles bougent ; ceux qui touchent la cloison s'allongent ou raccourcissent. Rien n'est appliqué avant « Valider ».</p>
      <h3>Ouvertures sur ce mur</h3>`;
    const ops = (room.openings || []).filter((o) => o.wall === i);
    h += ops.length ? `<div class="list">${ops.map((o) => { const pr = App.ops.primary(room, o); return `<button class="item" data-x="opsel" data-v="${pr.o.oid}"><span class="nm">${esc(App.ops.name(o.type))}</span><span class="meta">${esc(App.ops.describe(room, o))}</span><span class="v">${App.fmtCm(o.width, 0)}<small style="font-size:12px"> cm</small></span></button>`; }).join('')}</div>` : '<p>Aucune.</p>';
    h += `<div class="row" style="margin-top:10px"><button class="btn sm" data-x="wadd" data-v="porte">+ Porte</button><button class="btn sm" data-x="wadd" data-v="fenetre">+ Fenêtre</button><button class="btn sm" data-x="wadd" data-v="passage">+ Passage</button>${(App.floor().level || 0) < 0 ? '<button class="btn sm" data-x="wadd" data-v="sautdeloup">+ Saut de loup</button>' : ''}</div>`;
    return h;
  };

  /* ---------- barre flottante ---------- */
  X.renderOpbar = () => {
    const bar = $('opbar'); if (!bar) return; let h = '';
    const P = S.pending; const f = App.ops.selected();
    if (S.mode === 'deco') h = ''; // peinture : tout se règle dans le panneau
    else if (S.skPlan && S.skPlan.handle) { const p = S.skPlan, full = p.kind === 'line'; h = `<span class="ob-v">${full ? 'Jusqu\'au mur' : 'Prolonger'}</span>${full ? `<span class="ob-n">${App.esc(App.sketch.summary())}</span>` : `<label class="ob-len">+<input data-obx="sklen" type="number" inputmode="decimal" step="0.5" min="5" value="${+(p.len / 10).toFixed(1)}">cm</label>${p.canClose ? '<button data-ob="skclose">Jusqu\'au mur</button>' : ''}`}<button data-ob="skcancel">Annuler</button><button data-ob="skok" class="ok">Valider</button>`; }
    else if (S.skPlan && S.skPlan.kind === 'step') { const p = S.skPlan; h = `<span class="ob-v">${p.mode === 'cloison' ? 'Cloison décalée' : 'Décrochement'}</span><label class="ob-len">prof.<input data-obx="skdepth" type="number" inputmode="decimal" step="0.5" min="1" value="${+(p.depth / 10).toFixed(1)}">cm</label><label class="ob-len">long.<input data-obx="skslen" type="number" inputmode="decimal" step="0.5" min="5" value="${+(p.len / 10).toFixed(1)}">cm</label><button data-ob="skcancel">Annuler</button><button data-ob="skok" class="ok">Valider</button>`; }
    else if (S.skPlan) h = `<span class="ob-v">${S.skPlan.kind === 'line' || S.skPlan.kind === 'join' ? 'Cloison' : 'Pièce'}</span><span class="ob-n">${App.esc(App.sketch.summary())}</span><button data-ob="skcancel">Annuler</button><button data-ob="skok" class="ok">Valider</button>`;
    else if (S.simpFocus && App.walls.spots().some((x) => x.key === S.simpFocus)) { const x = App.walls.spots().find((q) => q.key === S.simpFocus); h = `<span class="ob-v">Décrochement</span><span class="ob-n">${App.esc(x.name)} · ${App.fmtCm(x.depth, 0)} cm${x.width > 1 ? ' × ' + App.fmtCm(x.width, 0) + ' cm' : ''}</span><button data-ob="simpx">Fermer</button><button data-ob="simpign" data-v="${App.esc(x.key)}">Ignorer</button><button data-ob="simpok" data-v="${App.esc(x.key)}" class="ok">Simplifier</button>`; }
    else if (P && P.solo && P.t0 != null) h = `<span class="ob-v">ép. ${App.fmtCm(P.t0, 0)} → ${App.fmtCm(P.t0 + P.delta, 0)} cm</span>${P.affected.length ? `<span class="ob-n">${P.affected.length} mur${P.affected.length > 1 ? 's' : ''} étiré${P.affected.length > 1 ? 's' : ''}</span>` : ''}<button data-ob="cancel">Annuler</button><button data-ob="ok" class="ok" ${P.valid ? '' : 'disabled'}>Valider</button>`;
    else if (P) h = `<span class="ob-v">${P.delta >= 0 ? '' : '−'}${App.fmtCm(Math.abs(P.delta))} cm</span>${P.affected.length ? `<span class="ob-n">${P.affected.length} mur${P.affected.length > 1 ? 's' : ''} étiré${P.affected.length > 1 ? 's' : ''}${P.affected.some((a) => a.locked) ? ' · cote verrouillée' : ''}</span>` : ''}<button data-ob="cancel">Annuler</button><button data-ob="ok" class="ok" ${P.valid ? '' : 'disabled'}>Valider</button>`;
    else if (f) {
      const t = f.o.type;
      if (t === 'porte') h = '<button data-ob="flip">Inverser</button><button data-ob="hinge">Gonds</button>';
      else if (t === 'porte2') h = '<button data-ob="flip">Inverser</button>';
      else if (t === 'coulissante' || t === 'galandage') h = '<button data-ob="flip">Côté</button><button data-ob="hinge">Glisse</button>';
      h += '<button data-ob="del">Supprimer</button><button data-ob="more">Réglages</button>';
    } else if (S.sel && S.sel.vtx != null && App.selected() && App.selected().pts && S.sel.vtx < App.selected().pts.length) {
      const vs = (S.sel.vtxs || [S.sel.vtx]).slice().sort((a, b) => a - b); h = `<span class="ob-v">${vs.length > 1 ? 'Points ' : 'Point '}${vs.map((k) => String.fromCharCode(65 + k)).join(', ')}</span>${vs.length === 1 ? '<span class="ob-n">+ touchez-en d\'autres</span>' : ''}<button data-ob="vx">Fermer</button><button data-ob="vdel" class="ok">Supprimer ${vs.length > 1 ? 'les ' + vs.length + ' points' : 'le point'}</button>`;
    } else if (S.sel && !S.sel.oid && S.sel.wall == null && App.selected() && App.selected().kind === 'piece' && !App.selected().locked) {
      const r = App.selected(); const on = S.resizeRoom === r.id;
      h = on ? `<span class="ob-n">Bords : étirer · coins : les deux</span><button data-ob="rsz" class="ok">Terminé</button>` : (App.plinth && App.plinth.active() && App.plinth.on(r) ? `<button data-ob="plw" class="ok">Plinthes pas à pas</button><button data-ob="plcut">Coupes</button>` : `<button data-ob="rsz">Redimensionner</button>`) + `<button data-ob="tour">Visite 3D</button><button data-ob="more">Réglages</button>`;
    } else if (S.sel && !S.sel.oid && S.sel.wall == null && App.selected() && App.selected().kind === 'escalier') {
      const st = App.selected(), cands = App.stairs.candidates(st);
      h = `<button data-ob="editpts">${S.editPts ? 'Cadre' : 'Points'}</button><button data-ob="fitwalls">Caler aux murs</button><button data-ob="stflip">Inverser</button>${cands.length === 1 ? `<button data-ob="stjoin" data-v="${cands[0].id}">Assembler</button>` : ''}<button data-ob="more">Réglages</button>`;
    } else if (S.sel && !S.sel.oid && S.sel.wall == null && App.selected() && ['plafond', 'exclusion'].includes(App.selected().kind) && !App.selected().locked) {
      const z = App.selected(), sq = App.resize.isSquare(z);
      h = `<button data-ob="editpts">${S.editPts ? 'Cadre' : 'Points'}</button>${sq ? '' : '<button data-ob="square">Équerre</button>'}<button data-ob="fitwalls">Caler aux murs</button><button data-ob="sdel">Supprimer</button><button data-ob="more">Réglages</button>`;
    } else if (S.sel && !S.sel.oid && S.sel.wall == null && App.selected() && ['meuble', 'poteau', 'forme'].includes(App.selected().kind) && !App.selected().locked) {
      const m = App.selected();
      h = `<button data-ob="editpts">${S.editPts ? 'Cadre' : 'Points'}</button><button data-ob="rot90">Pivoter</button>${m.kind === 'meuble' && m.pts.length >= 4 ? '<button data-ob="backwall">Dos au mur</button>' : ''}<button data-ob="sdel">Supprimer</button><button data-ob="more">Réglages</button>`;
    } else if (S.sel && S.sel.wall != null && App.selected() && S.wallSolo && !P) {
      const r = App.selected(), th = App.walls.thickness(r, S.sel.wall);
      h = `<span class="ob-v">Épaisseur</span><label class="ob-len">ép.<input data-obx="wthick" type="number" inputmode="decimal" step="0.5" min="1" value="${th != null ? +(th / 10).toFixed(1) : ''}">cm</label><span class="ob-n">ou glissez ↔ : ce côté seul</span><button data-ob="wsolo" class="ok">Terminé</button>`;
    } else if (S.sel && S.sel.wall != null && App.selected()) {
      const r = App.selected(); const lk = App.walls.isLocked(r, S.sel.wall); const hasT = !lk && App.walls.thickness(r, S.sel.wall) != null;
      h = `${hasT ? '<button data-ob="wsolo">Épaisseur</button>' : ''}<button data-ob="lock">${lk ? 'Déverrouiller' : 'Verrouiller'}</button>${!lk && App.walls.canStraighten(r, S.sel.wall) ? '<button data-ob="wstraight">Redresser</button>' : ''}${!lk && App.sketch.joinCandidate(r, S.sel.wall) ? '<button data-ob="wjoin">Joindre</button>' : ''}<button data-ob="door">+ Porte</button><button data-ob="more">Réglages</button>`;
    }
    bar.innerHTML = h; bar.hidden = !h; X.placeOpbar();
  };
  X.placeOpbar = () => {
    const bar = $('opbar'); if (!bar || bar.hidden) return; let p = null;
    const P = S.pending; const f = App.ops.selected();
    if (S.skPlan) { const pts = (S.skPlan.zone || S.skPlan.strips.flat()).map(App.w2s); const top = Math.min(...pts.map((q) => q.y)); const cx = pts.reduce((a, q) => a + q.x, 0) / pts.length; p = App.s2w({ x: cx, y: top - 10 }); }
    else if (S.simpFocus) { const x = App.walls.spots().find((q) => q.key === S.simpFocus); if (x) { const sp = x.chain.concat([x.A, x.B]).map(App.w2s); const top = Math.min(...sp.map((q) => q.y)); p = App.s2w({ x: sp.reduce((a, q) => a + q.x, 0) / sp.length, y: top - 14 }); } }
    else if (P) { const m = P.moving[0]; const r = App.byId(m.id); if (r) p = G.lerp(r.pts[m.i], r.pts[(m.i + 1) % r.pts.length], 0.5); }
    else if (f) { const g = App.ops.geo(f.room, f.o); if (g) p = g.mid; }
    else if (S.sel && S.sel.vtx != null) { const r = App.selected(); if (r && r.pts[S.sel.vtx]) p = r.pts[S.sel.vtx]; }
    else if (S.sel && S.sel.wall != null) { const r = App.selected(); if (r) p = G.lerp(r.pts[S.sel.wall], r.pts[(S.sel.wall + 1) % r.pts.length], 0.5); }
    else if (App.selected() && App.selected().pts) { const sp = App.selected().pts.map(App.w2s); const top = Math.min(...sp.map((q) => q.y)); const cx = sp.reduce((a, q) => a + q.x, 0) / sp.length; p = App.s2w({ x: cx, y: top - 8 }); }
    if (!p) { bar.style.visibility = 'hidden'; return; }
    const q = App.w2s(p), st = $('stage').getBoundingClientRect(), bw = bar.offsetWidth, bh = bar.offsetHeight, ob = App.ui.obstruction();
    if (q.y > st.height - ob.bottom + 4 || q.y < ob.top - 10 || q.x < -20 || q.x > st.width + 20) { bar.style.visibility = 'hidden'; return; }
    let x = Math.max(8, Math.min(st.width - bw - 8, q.x - bw / 2)), y = q.y - bh - 34;
    if (y < ob.top + 4) y = q.y + 34;
    y = Math.min(y, st.height - ob.bottom - bh - 6);
    // ne pas cacher les poignées « prolonger » (bout libre d'une cloison)
    const hits = (X0, Y0) => (App.tipHandles || []).some((t) => t.sp.x > X0 - 18 && t.sp.x < X0 + bw + 18 && t.sp.y > Y0 - 18 && t.sp.y < Y0 + bh + 18);
    if (hits(x, y)) { const alt = [[x, q.y + 34], [x, q.y - bh - 90], [x, q.y + 90]].find(([a, b]) => b > ob.top && b + bh < st.height - ob.bottom && !hits(a, b)); if (alt) [x, y] = alt; }
    bar.style.left = x + 'px'; bar.style.top = y + 'px'; bar.style.visibility = 'visible';
  };

  X.focus = (p) => {
    const sh = App.ui.obstruction(); let z = S.view.z; if (z < 0.055) z = 0.075;
    App.animateView({ cx: p.x + (sh.right / 2) / z, cy: p.y - ((sh.bottom - sh.top) / 2) / z, z });
  };

  /* ---------- actions ---------- */
  const describeToast = () => { const f = App.ops.selected(); if (f) App.toast(`${App.ops.name(f.o.type)} : ${App.ops.describe(f.room, f.o)}`); };
  X.act = async (a, v, el) => {
    const f = App.ops.selected();
    switch (a) {
      case 'flip': if (!f) return; App.mutate(() => { const r = App.ops.flipSwing(f.room, f.o); S.sel = { id: r.room.id, oid: r.o.oid }; }); describeToast(); break;
      case 'hinge': if (!f) return; App.mutate(() => { App.ops.flipHinge(f.room, f.o); }); describeToast(); break;
      case 'del':
        if (f) { App.mutate(() => App.ops.remove(f.room, f.o)); S.sel = { id: f.room.id }; App.ui.refresh(); App.toast('Ouverture supprimée — Annuler pour revenir'); }
        break;
      case 'more': App.ui.sheet(innerWidth < 900 ? 'half' : App.ui.sheetState()); App.ui.refresh(); break;
      case 'back': S.sel = S.sel ? { id: S.sel.id } : null; App.ui.refresh(); App.render(); break;
      case 'type': if (!f) return; App.mutate(() => { const def = PL.lib.openings.find((x) => x.id === v) || {}; const was = f.o.type; f.o.type = v; if (def.h && (!f.o.h || App.ops.DOORS.includes(v) !== App.ops.DOORS.includes(was) || v === 'velux' || was === 'velux' || v === 'sautdeloup' || was === 'sautdeloup')) f.o.h = def.h; f.o.sill = def.sill != null ? def.sill : 0; App.ops.syncTwin(f.room, f.o); }); break;
      case 'leaves': if (!f) return; App.mutate(() => { f.o.leaves = +v; delete f.o.ref; App.ops.syncTwin(f.room, f.o); }); break;
      case 'fixe': if (!f) return; App.mutate(() => { if (+v) f.o.fixe = +v * 10; else delete f.o.fixe; delete f.o.ref; App.ops.syncTwin(f.room, f.o); }); break;
      case 'vcenter': case 'vtop': { if (!f) return; const h = f.o.h || 0, Hw = App.fps.wallHeightAt(f.room, f.o); if (h > Hw) { App.toast('La fenêtre est plus haute que le mur à cet endroit'); return; }
        const sill = a === 'vcenter' ? Math.round((Hw - h) / 20) * 10 : Math.max(0, Math.min(Hw - h, +v - h)); App.mutate(() => { f.o.sill = sill; App.ops.syncTwin(f.room, f.o); }); App.toast(a === 'vcenter' ? `Centrée : ${App.fmtCm(sill, 0)} cm dessous et au-dessus` : `Haut de la fenêtre à ${App.fmtCm(sill + h, 0)} cm`); break; }
      case 'wref': { if (!f) return; const q = PL.lib.winRefs.find((x) => x.id === v); if (!q) return; App.mutate(() => { App.ops.applyRef(f.room, f.o, q); App.ops.syncTwin(f.room, f.o); }); break; }
      case 'vxup': { if (!f) return; App.mutate(() => { f.o.up = +v * 10; }); break; }
      case 'vx': { if (!f) return; const q = ((PL.lib.openings.find((x) => x.id === 'velux') || {}).sizes || []).find((x) => x.code === v); if (!q) return; let cl = false; App.mutate(() => { const g = App.ops.geo(f.room, f.o); cl = App.ops.setSpan(f.room, f.o, g.pos + (g.w - q.w) / 2, q.w); f.o.h = q.h; f.o.ref = q.code; }); if (cl) App.toast('Ajusté : une ouverture voisine ou l\'angle du mur limite la largeur'); break; }
      case 'cfg': if (!f) return; X.setConfig(f.room, f.o, +el.dataset.into, +el.dataset.h); describeToast(); break;
      case 'w': { if (!f) return; let cl = false; App.mutate(() => { const g = App.ops.geo(f.room, f.o); const nw = +v * 10; cl = App.ops.setSpan(f.room, f.o, g.pos + (g.w - nw) / 2, nw); }); if (cl) App.toast('Ajusté : une ouverture voisine ou l\'angle du mur limite la largeur'); break; }
      case 'hh': if (!f) return; App.mutate(() => { f.o.h = +v * 10; App.ops.syncTwin(f.room, f.o); }); break;
      case 'zoom': if (f) { const g = App.ops.geo(f.room, f.o); const pad = 1200; App.fitBox({ x0: g.mid.x - pad, y0: g.mid.y - pad, x1: g.mid.x + pad, y1: g.mid.y + pad, w: 2 * pad, h: 2 * pad }, 20); } break;
      case 'opsel': { const fo = App.ops.find(v); if (!fo) return; S.sel = { id: fo.room.id, oid: v }; App.ui.onSelect(); App.render(); break; }
      case 'optool': App.ui.setTool('opening'); if (innerWidth < 900) App.ui.sheet('min'); break;
      case 'ok': case 'pok': await App.walls.validate(); App.ui.refresh(); break;
      case 'cancel': case 'pcancel': App.walls.cancel(); App.toast('Déplacement annulé'); break;
      case 'lock': case 'wlock': { const r = App.selected(); if (!r) return; const lk = App.walls.toggleLock(r, S.sel.wall); App.toast(lk ? 'Cloison verrouillée (des deux côtés)' : 'Cloison déverrouillée'); break; }
      case 'door': case 'wadd': {
        const r = App.selected(); if (!r) return; const W = App.ops.wall(r, S.sel.wall); const p = G.add(G.lerp(W.a, W.b, 0.5), G.mul(W.nin, 5));
        const res = App.ops.addAt(p, v || 'porte'); if (res.exist) { S.sel = { id: res.exist.room.id, oid: res.exist.o.oid }; App.ui.onSelect(); App.toast('Il y a déjà une ouverture au milieu de ce mur'); break; } if (res.err) { App.toast(res.err); return; }
        S.sel = { id: res.room.id, oid: res.o.oid }; App.ui.onSelect(); App.render(); App.toast(`${App.ops.name(res.o.type)} ajoutée au milieu du mur`); break;
      }
      case 'wsel': { const r = App.selected(); if (!r) return; S.sel = { id: r.id, wall: +v }; S.wallEnd = null; App.ui.onSelect(); break; }
      case 'rot90': { const m = App.selected(); if (!m || m.locked) return; App.mutate(() => { const c = G.centroid(m.pts); m.pts = m.pts.map((q) => G.rotAround(q, c, Math.PI / 2)); }); break; }
      case 'backwall': { const m = App.selected(); if (!m || m.locked) return; let ok = false; App.mutate(() => { ok = App.guides.backToWall(m); }); App.toast(ok ? 'Dos contre le mur le plus proche' : 'Aucun mur à proximité'); break; }
      case 'sdel': App.ui.deleteSelected(); break;
      case 'wstraight': {
        const r = App.selected(); if (!r || S.sel.wall == null) return; if (r.locked || App.walls.isLocked(r, S.sel.wall)) { App.toast('Mur verrouillé'); return; }
        let n = 0; const before = r.pts.length; App.mutate(() => { n = App.walls.straighten(r, S.sel.wall); }); S.sel = { id: r.id }; App.ui.onSelect();
        App.toast(n ? `Mur redressé : ${before - r.pts.length} angle${before - r.pts.length > 1 ? 's' : ''} en moins` : 'Rien à redresser ici'); break;
      }
      case 'dstraight': {
        const rc = f && X.recessAt(f); if (!rc) return; App.mutate(() => { App.walls.straighten(rc.room, rc.wall); }); App.toast(`${rc.room.name || 'Pièce'} : mur redressé, l'ouverture prend toute la largeur du trou`); App.ui.refresh(); break;
      }
      case 'simpgo': { const sp = App.walls.spots().find((x) => x.key === v); if (!sp) return; S.simpFocus = v; S.sel = null; App.ui.onSelect && App.ui.onSelect(); X.focus(sp.center); App.ui.refresh(); App.render(); break; }
      case 'simpok': { const n = App.walls.acceptSpot(v); S.simpFocus = null; App.toast(n ? 'Décrochement simplifié — Annuler pour revenir' : 'Ce décrochement ne peut plus être simplifié tel quel'); App.ui.refresh(); App.render(); break; }
      case 'simpign': { App.walls.ignoreSpot(v); S.simpFocus = null; App.toast('Ignoré : il ne sera plus proposé (« Reproposer les ignorés » pour revenir)'); App.ui.refresh(); App.render(); break; }
      case 'simpreset': App.walls.resetIgnored(); App.ui.refresh(); App.render(); break;
      case 'simpx': S.simpFocus = null; App.ui.refresh(); App.render(); break;
      case 'fixall': {
        let n = 0; App.mutate(() => { for (const r of App.rooms()) if (App.walls.simplify(r)) n++; }); App.toast(n ? `${n} pièce${n > 1 ? 's' : ''} simplifiée${n > 1 ? 's' : ''} — Annuler pour revenir` : 'Rien à simplifier'); break;
      }
      case 'wjoin': { const r = App.selected(); if (!r || S.sel.wall == null) return; App.sketch.joinWall(r, S.sel.wall); break; }
      case 'stshape': { const st = App.selected(); if (st && st.kind === 'escalier') { const [sh, sd] = String(v).split(':'); App.stairs.setShape(st, sh, sd || null); } break; }
      case 'stflip': { const st = App.selected(); if (st && st.kind === 'escalier') { App.stairs.flip(st); App.toast('Départ et arrivée inversés'); } break; }
      case 'stjoin': { const st = App.selected(), o = App.byId(v); if (st && o) App.stairs.assemble(st, o); break; }
      case 'stjoin2': { const r = App.selected(), st = App.byId(v); if (r && st) App.stairs.assemble(st, r); break; }
      case 'square': { const o = App.selected(); if (!o || o.locked) return; App.toast(App.resize.squareUp(o) ? 'Zone d\'équerre avec les murs, angles droits verrouillés' : 'Forme trop en biais pour être redressée'); break; }
      case 'fitwalls': { const o = App.selected(); if (!o || o.locked) return; const n = App.resize.fitWalls(o); App.toast(n ? `Calé sur ${n} mur${n > 1 ? 's' : ''}` : 'Aucune cloison à moins de 40 cm'); break; }
      case 'snapwalls': S.p.snapWalls = S.p.snapWalls === false; App.save(); App.ui.refresh(); App.toast(S.p.snapWalls === false ? 'Aimant aux murs désactivé' : 'Aimant aux murs activé'); break;
      case 'editpts': S.editPts = !S.editPts; App.ui.refresh(); App.render(); break;
      case 'plw': case 'plcut': { const r = App.selected(); if (r && App.plinth) App.plinth.wizard(r.id, a === 'plcut' ? 'coupe' : 'releve'); break; }
      case 'tour': { const r = App.selected(); if (r && App.fps) App.fps.open({ floor: r.floor, room: r.id }); break; }
      case 'rsz': { const r = App.selected(); if (!r) return; S.resizeRoom = S.resizeRoom === r.id ? null : r.id; if (S.resizeRoom) { S.editPts = false; App.toast('Seule cette pièce change. Pour pousser une cloison commune, touchez la cloison'); } App.ui.refresh(); App.render(); break; }
      case 'theme': App.setTheme(v); App.ui.refresh(true); break;
      case 'wsolo': { S.wallSolo = !S.wallSolo; App.toast(S.wallSolo ? 'Épaisseur : la poignée ↔ ne déplace plus que ce côté de la cloison' : 'Poignée ↔ : toute la cloison se déplace'); App.ui.refresh(); break; }
      case 'vdel': { const r = App.selected(); if (r && S.sel.vtx != null && App.ui.deletePoint(r, S.sel.vtxs || [S.sel.vtx])) { S.sel = { id: r.id }; App.ui.onSelect(true); } break; }
      case 'vx': { if (S.sel) S.sel = { id: S.sel.id }; App.ui.onSelect(true); break; }
      case 'skok': App.sketch.validate(); break;
      case 'skclose': App.sketch.closeStub(); break;
      case 'skcancel': App.sketch.cancel(); App.ui.refreshHint(); break;
      case 'wend': S.wallEnd = v; App.ui.refresh(); break;
      case 'wdir': S.wallDir = v; App.ui.refresh(); break;
      case 'wmerge': {
        const r = App.selected(); const parts = App.walls.partners(r, S.sel.wall); if (!parts.length) return; const o = parts[0].room;
        if (!(await App.ui.confirm('Supprimer la cloison', `${r.name || 'La pièce'} et ${o.name || 'la pièce voisine'} deviendront une seule pièce.`, 'Fusionner'))) return;
        const m = App.feat.merge(r, o); if (m) { S.sel = { id: m.id }; App.ui.refresh(); App.toast('Cloison supprimée : pièces fusionnées'); } break;
      }
    }
    App.render();
  };
  X.change = (c, val) => {
    const f = App.ops.selected(); const v = num(val);
    if (c === 'stjour' || c === 'stwall') { const st = App.selected(); if (st && st.kind === 'escalier' && v != null) App.stairs.setWell(st, c === 'stjour' ? 'jour' : 'wall', v * 10); return; }
    if (f && c === 'top') { if (!(v > 0)) return; const h = f.o.h || 0; App.mutate(() => { f.o.sill = Math.max(0, v * 10 - h); App.ops.syncTwin(f.room, f.o); }); return; }
    if (f && c === 'fixe') { App.mutate(() => { if (v > 0) f.o.fixe = v * 10; else delete f.o.fixe; delete f.o.ref; App.ops.syncTwin(f.room, f.o); }); return; }
    if (f && c === 'well') { if (v > 0) App.mutate(() => { f.o.well = v * 10; App.ops.syncTwin(f.room, f.o); }); return; }
    if (f && c === 'up') { if (v != null && v >= 0) App.mutate(() => { f.o.up = Math.min(3000, v * 10); }); return; }
    if (f && ['width', 'h', 'sill', 'pos'].includes(c)) {
      if (v == null && c !== 'sill' && c !== 'h') return;
      let cl = false;
      App.mutate(() => { if (c === 'width' || c === 'h') delete f.o.ref; const g = App.ops.geo(f.room, f.o); if (c === 'width') cl = App.ops.setSpan(f.room, f.o, g.pos + (g.w - v * 10) / 2, v * 10); else if (c === 'pos') cl = App.ops.setSpan(f.room, f.o, v * 10, g.w, { jump: true }); else { f.o[c] = v == null ? null : v * 10; App.ops.syncTwin(f.room, f.o); } });
      if (cl) App.toast('Ajusté : pas de chevauchement avec une autre ouverture');
      return;
    }
    const r = App.selected(); if (!r || S.sel.wall == null) return; const i = S.sel.wall;
    if (c === 'wlen') {
      if (!v) return; const end = S.wallEnd || App.walls.defaultEnd(r, i); const plan = App.walls.lengthPlan(r, i, end, v * 10);
      if (plan.err) { App.toast(plan.err); App.ui.refresh(true); return; }
      const b = App.walls.begin(r, plan.j, `longueur ${App.walls.name(r, i)} → ${fmt(v)} cm`); if (b.err) { App.toast(b.err + (end === 'B' ? ' — essayez l\'autre côté' : '')); App.ui.refresh(true); return; }
      App.walls.apply(plan.delta); App.ui.refresh(true); App.render(); return;
    }
    if (c === 'wthick') { if (!v) return; const q = App.walls.setThickness(r, i, v * 10); if (q.err) App.toast(q.err); App.ui.refresh(true); App.render(); return; }
    if (c === 'wmove') {
      if (!v) return; const b = App.walls.begin(r, i); if (b.err) { App.toast(b.err); App.ui.refresh(true); return; }
      App.walls.apply((S.wallDir === 'in' ? 1 : -1) * v * 10); App.ui.refresh(true); App.render();
    }
  };

  X.init = () => {
    $('panel').addEventListener('click', (e) => { const b = e.target.closest('[data-x]'); if (b) X.act(b.dataset.x, b.dataset.v, b); });
    $('panel').addEventListener('change', (e) => { const t = e.target; if (t.dataset.xc) X.change(t.dataset.xc, t.value); });
    $('opbar').addEventListener('click', (e) => { const b = e.target.closest('[data-ob]'); if (b) X.act(b.dataset.ob, b.dataset.v ?? null, b); });
    $('opbar').addEventListener('change', (e) => { const t = e.target; if (t.dataset.obx === 'sklen') { const v = parseFloat(String(t.value).replace(',', '.')); if (v > 0) App.sketch.setLen(v); } if (t.dataset.obx === 'wthick') { const v = parseFloat(String(t.value).replace(',', '.')); const r = App.selected(); if (v > 0 && r && S.sel && S.sel.wall != null) { const q = App.walls.setThickness(r, S.sel.wall, v * 10); if (q.err) App.toast(q.err); App.ui.refresh(); App.render(); } } if (t.dataset.obx === 'skdepth' || t.dataset.obx === 'skslen') { const v = parseFloat(String(t.value).replace(',', '.')); if (v > 0) t.dataset.obx === 'skdepth' ? App.sketch.setStep(v, null) : App.sketch.setStep(null, v); } });
    $('opbar').addEventListener('keydown', (e) => { if (e.key === 'Enter' && e.target.dataset.obx) e.target.blur(); });
  };
})();
