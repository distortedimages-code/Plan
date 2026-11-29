/* Calepin — peinture et déco : nuancier Unikalo, teinte d'une pièce, d'un mur ou d'une zone de mur (soubassement, bande, tête de lit…). */
(() => {
  const PL = globalThis.PL, G = PL.geom, App = globalThis.App, S = App.state;
  const D = (App.deco = {});
  const esc = (t) => String(t == null ? '' : t).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  // nuancier Unikalo « Mise en Couleur » I et II (D-001 à D-361) : tables de correspondance HEX d'Unikalo ; couleurs écran indicatives
  const RAW = 'Poudre|e1d6d7;Gloss|c8b3b4;Ballerine|cba3a8;Blush|ab5e75;Pivoine|92435e;Velours|702e3e;Dragée|efe4e5;Guimauve|f5dfdf;Barbapapa|f5c2cb;Malabar|f4878c;Macaron|e1627b;Praline|d63e62;Carmin|bc3b2c;Rubis|a22525;Sanguine|da3d2b;Chili|89312e;Piment|bc1520;Garance|ce1526;Mercure|fee1ce;Venus|ffa169;Jupiter|d16f24;Mars|c52e21;Saturne|9d9493;Pluton|676767;Abeille|ba944c;Mimosa|f5e6ad;Adonis|f9d962;Jonquille|ffcb49;Chrysalide|d3b373;Camomille|f3edcc;Amandine|f3edd2;Olivette|b6b09c;Marjolaine|d7cea2;Angélique|e5dcae;Hortense|eee77f;Roquette|a6b14e;Nénuphar|e0dfcf;Saule|c1c4b7;Lichen|a8ac9f;Roseau|9baeab;Libellule|539d98;Tortue|839794;Ecume|ebe4e5;Sirène|cddcdc;Alizés|c3dbdd;Récifs|a0ced8;Lagon|73afbf;Pacifique|2d8ca6;Céleste|d8dcdf;Firmament|c0d4dc;Azur|599fbf;Boréal|91b6c7;Zéphyr|b2d4d9;Zénith|0078ae;Accalmie|d2d1c7;Mousson|c0d0e0;Giboulée|b1c0c8;Averse|7691b2;Déluge|6e88ac;Orage|114175;Lueur|dddbde;Aube|cfd4df;Aurore|bbc6df;Crépuscule|64719a;Chien et loup|374287;Twilight|114175;Songe|efe8e6;Rêverie|c7b3b8;Utopie|977484;Mirage|ad9ba4;Vision|58295b;Pensée|836071;Idylle|d8bed1;Romance|9a8bc1;Poème|b8a7c1;Aria|d1c0d7;Comptine|e7dfe3;Rhapsodie|a64357;Maiko|ede2db;Sakura|ead8d3;Kimono|ebc5be;Zashiki|d5a49d;Kabuki|d18e88;Geisha|b63334;Craie|f1e8e0;Silice|ecd8cd;Limon|d0b4a9;Latérite|c09281;Grès|926659;Humus|6e4445;Dentelle|efe9da;Ivoire|dfc7ad;Thé|d0b69c;Cuir|a5887a;Scone|b09189;Irish Coffee|8e7368;Fossile|f0e9dc;Parchemin|e4d7ca;Manuscrit|dcc3b2;Fresque|b89c91;Vestige|90796a;Relique|463834;Soprano|f2ece3;Mezzo|e5d6cc;Alto|cbbdb5;Ténor|a0928e;Baryton|776058;Basse|877478;Nacre|e3ded7;Coquillage|dacbc1;Perle|c4bfbe;Bois flotté|b5a8a1;Mica|8a7e7a;Ormeau|74676c;Toile|e0dada;Croquis|d2cccc;Pastel|c4c2c5;Estompe|bcb7b6;Ombre|949298;Carbone|5f6574;Gypse|eceade;Plâtre|dddcd2;Schiste|d2d1c7;Lauze|a5a2a1;Zinc|868686;Ardoise|484c4e;Yéti|e5dbc5;Himalaya|e1d8c4;Terrai|cac2b2;Chang|b4a998;Katmandou|8b8274;Timut|796d60;Piranha|ece3d3;Liane|e5deca;Brousse|c9bc9e;Cayman|a4967b;Safari|908169;Jungle|b7a88d;Hermine|f0f0ea;Mycène|e1dfcb;Cabane|c6c4a7;Bestiaire|98937a;Ecorce|87806a;Bosquet|7a7b56;Calisson|e2dbc9;Vanille|eed5aa;Miel|eecb87;Loukoum|a18a61;Moka|705426;Caramel|d3ab72;Luna|f8ebd4;Hielo|fbf1e3;Helada|fdf7ee;Luz|f4ecd7;Desierto|eae0d2;Verano|f5e4d4;Bardenas|f5ecd4;Niebla|e4d7c8;Sol|f7e7d1;Email|eeede9;Cristalline|f1f0e4;Opale|ede7d6;Pierre de Lune|dfdedd;Marbre|eeede3;Albâtre|ece7d8;Aigue Marine|dbe0dd;Tourmaline|d2d1c5;Jaspe|ebe3d7;Lin|f2ecdb;Crêpe|f1e8e0;Mousseline|f7f5f1;Soie|e9e4d5;Tulle|e6d2c7;Organdi|ededed;Popeline|e2dbc9;Taffetas|e3cfc5;Satin|e3ded7;Kaziranga|d0d500;Bollywood|92435e;Yoga|73afbf;Sari|ea7038;Tika|b12028;Biryani|f5db17;India|374287;Curry|d4a447;Salamandre|505050;Magicienne|3c2641;Abysse|1d252c;Forêt|3d3e2e;Uruk|505952;Sortilège|5e514e;Elfe|335f54;Dragon|243746;Asgard|d2d0cd;Rune|bbc1c2;Freyja|c8cea9;Iceberg|d3dade;Valkyrie|95aaa6;Skali|9ba1a1;Jupon|d2d1c7;Nausicaa|d2cdc6;Mademoiselle|b0b0ae;Diabolo menthe|d0ebd8;Milkshake|f5e3e2;Princesse Peach|ffcdbf;Sable|dddcd2;Lainage|d8cfbe;Osier|d9cbbb;Jute|a5927d;Macramé|dde3db;Océan|cfdfe1;Drap|d2cccc;Maille|b2a59f;Crème de lait|dac0b1;Bois de rose|b59d94;Fourrure|5e514e;Expresso|443635;Hina hina|a3b0a7;Longboard|95aaa6;Anse secrète|c1c4b6;Sand dollar|d2cccc;Putoka|e0baaf;Coraline|d69082;Bain de soleil|ebd2b6;Hale|f2b08f;Chrome|cacfcc;Moire|b2ada7;Silhouette|928c8c;Contre-jour|717171;Givre|dde0d9;Frimas|c6c3b9;Fumée|8a8e8c;Slush|a3a39b;Lumen|d7b570;Nuit d\'encre|38536a;Elixir|dbe0dd;Porcelaine|e0dfcf;Tilleul|bec08e;Sauge|a2ae9b;Arboretum|4a7777;Botanique|004a4a;Voile|b9b8af;Amarre|998e7e;Sillage|9eaaad;Golfe|56696b;Tempête|50555c;Pompon|ca1427;Brunch|d7d6d2;Boulevard|c4bfbe;Bord de Seine|a9a7ad;Bistrot|7795a5;Atelier|466577;Architecte|11364a;Calcaire|e2dbc9;Bois d\'olivier|c3bdab;Savon noir|998e7e;Euphorbe|c4bf8d;Figue|ac989a;Source|6e7b86;Tajine|d3ac5c;Souk|785f5c;Argan|d7ccc5;Atlas|bc907b;Kasbah|ba695d;Harem|9e4f4a;Soucoupe|d3d0c9;Tolix|b7c2c3;Matinale|56686f;Quai de gare|153e4c;Bouchon|b55d25;Comptoir|80958c;Stellaire|d4d7d0;Museum|b9b8af;Neptune|989898;Infini|00618a;Yoda|dde24c;Pirate|50555c;Fauvette|635442;Tourterelle|a5a2a1;Pierre de Bourgogne|cdc7c6;Rose des prés|d9c0b7;Eglantine|eab9b9;Tulipe|d63f4f;Menthe à l\'eau|b1dfe3;Yacht|b0cde0;Bananana|e5dcae;Chamallow|f5dfdf;Flamingo|f1ab9c;Grenadine|ea6e5c;Barong|d6ceae;Citron vert|c0b460;Bambou|839a5a;Feuille de thé|307239;Batik|8b8274;Mangue|eaa55e;California|f8e87e;Antoni|e1d8c4;Eldorado|d8a796;Greta|6b849a;Béton|989898;Charles|313740;Rotin|c9c6b5;Terrarium|8f9582;Monstera|485344;Ecaille|908169;Verrière|2e2e2d;Hibiscus|932433;Mousse|736736;Feuille de marronnier|bf7d4d;Chevreuil|8f5e3a;Potimarron|c95825;Erable|a73f31;Châtaigne|614743;Pain d\'épices|ba935e;Pâte d\'amande|aec2b5;Epinette|4f6864;Minuit|004c5f;Bordelaise|834b48;Grand cru|4f292a;Hippie|716f63;Bakélite|34322c;Idole|a89080;Juke box|bc8437;Pop|af3e21;Pinup|5d232e;Colibri|00a79a;Curaçao|006f94;Ananas|ebbc00;Cactus|d6e46c;Bikini|b80645;Pierre de lave|5c5b5a;Amulette|cfa657;Ibiza|bd7d68;Woodstock|681a38;Divine|2d2547;Mystique|895093;Cosmique|4a367d;Custom|d4b589;Sacoche|8b4c2c;Scrambler|762526;Calamine|505050;Gentleman|1d352e;The ton|2e2e2d;Halo|dfdedd;Eclat|ededeb;Nitescence|eee9e2;Lumière blanche|f7f6e4;Miroir|e8eeef;Reflet|dbe0dd;Lux|eceade;Rayon|ebe7d6;Clarté|e8e8d8;Photon|f2ece3;Eclair|f1e8e0;Point du jour|ede2db;Etincelle|e6ebe8;Flash|dde0d9;Spectre|dddcd2;Intense|f1f0e4;Diaphane|f6efe2;Luminance|ece6df';
  D.UNIK = RAW.split(';').map((x, i) => { const [n, h] = x.split('|'); return { ref: 'D-' + String(i + 1).padStart(3, '0'), name: n, hex: '#' + h }; });
  const byRef = Object.fromEntries(D.UNIK.map((t) => [t.ref, t]));
  const hsl = (hex) => { const v = parseInt(hex.slice(1), 16), r = ((v >> 16) & 255) / 255, g = ((v >> 8) & 255) / 255, b = (v & 255) / 255, mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2, d = mx - mn;
    let h = 0; if (d) h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; h = (h * 60 + 360) % 360; return { h, s: d ? d / (1 - Math.abs(2 * l - 1)) : 0, l }; };
  D.FAMS = [['tous', 'Toutes'], ['blancs', 'Blancs'], ['gris', 'Gris'], ['beiges', 'Beiges et bruns'], ['jaunes', 'Jaunes'], ['rouges', 'Orangés et rouges'], ['roses', 'Roses et violets'], ['bleus', 'Bleus'], ['verts', 'Verts']];
  D.fam = (hex) => { const { h, s, l } = hsl(hex); if (l >= 0.9) return 'blancs'; if (s < 0.12) return 'gris'; if (h >= 15 && h < 55 && s < 0.45) return 'beiges'; if (h >= 40 && h < 75) return 'jaunes'; if (h < 40 || h >= 345) return h >= 300 || (h < 15 && l > 0.72) ? 'roses' : 'rouges'; if (h >= 270) return 'roses'; if (h >= 175) return 'bleus'; return 'verts'; };
  D.UNIK.forEach((t) => { t.fam = D.fam(t.hex); });
  const label = (p) => (p ? (p.ref ? `${p.ref} ${p.name || ''}` : p.name || p.hex) : '');

  /* ---------- données d'une pièce ---------- */
  D.wallPaint = (r, i) => (r.wallPaint && r.wallPaint[i]) || r.paint || null;
  D.zones = (r, i) => (r.paintZones || []).filter((z) => i == null || z.wall === i);
  const wallG = (r, i) => App.ops.wall(r, i);
  // sens de lecture : u compté depuis le bord gauche, vu de l'intérieur de la pièce
  const leftDir = (r, i) => { const W = wallG(r, i); let nin = W.nin; if (!G.pointInPoly(G.add(G.lerp(W.a, W.b, 0.5), G.mul(nin, 15)), r.pts)) nin = G.mul(nin, -1); const f = G.mul(nin, -1), right = { x: f.y, y: -f.x }; return G.dot(W.d, right) >= 0 ? 1 : -1; };
  const toLeft = (r, i, u) => (leftDir(r, i) > 0 ? u : wallG(r, i).el - u);
  const ceil = (r) => App.feat.ceiling(r) * 10;
  const fmt = (mm) => App.fmtCm(mm, 0);
  const m2 = (v) => (Math.round(v * 10) / 10).toLocaleString('fr-FR');

  /* ---------- surfaces à peindre (2 couches, 10 m² par litre) ---------- */
  D.quantities = () => {
    const acc = {};
    const add = (p, a) => { if (!p || a <= 0) return; const k = p.ref || p.hex; (acc[k] = acc[k] || { p, a: 0, rooms: new Set() }).a += a; };
    for (const r of S.p.shapes.filter((s) => s.kind === 'piece')) {
      const H = ceil(r), n = r.pts.length;
      for (let i = 0; i < n; i++) {
        const W = wallG(r, i); if (W.el < 1) continue; const ops = (r.openings || []).filter((o) => o.wall === i && o.type !== 'velux').reduce((s, o) => s + (o.width || 0) * Math.min(H, (o.h || 2040)), 0);
        const zs = D.zones(r, i), za = zs.reduce((s, z) => s + Math.max(0, z.u1 - z.u0) * Math.max(0, Math.min(H, z.z1) - z.z0), 0);
        const base = D.wallPaint(r, i); if (base) { add(base, (W.el * H - ops - za) / 1e6); acc[base.ref || base.hex].rooms.add(r.name || 'Pièce'); }
        for (const z of zs) { add(z, (Math.max(0, z.u1 - z.u0) * Math.max(0, Math.min(H, z.z1) - z.z0)) / 1e6); acc[z.ref || z.hex].rooms.add(r.name || 'Pièce'); }
      }
    }
    return Object.values(acc).sort((a, b) => b.a - a.a);
  };

  /* ---------- nuancier ---------- */
  D.state = { fam: 'tous', q: '', target: null, zone: null };
  const sw = (p, big) => `<span class="dc-sw${big ? ' big' : ''}" style="background:${esc(p ? p.hex : 'transparent')}"></span>`;
  const picker = () => {
    const st = D.state, cur = currentPaint(), list = D.UNIK;
    return `<div class="dc-pick"><div class="dc-cur">${sw(cur, true)}<div><b>${cur ? esc(label(cur)) : 'Aucune teinte'}</b><br><small>${cur ? esc(cur.hex) : 'Touchez une teinte'}</small></div><button class="btn sm" data-a="dc-close">OK</button></div>
      <input class="dc-q" data-live="dcq" placeholder="Nom ou référence (Lin, D-169…)" value="${esc(st.q)}" autocomplete="off">
      <div class="chips sm dc-fams">${D.FAMS.map(([k, l]) => `<button data-a="dc-fam" data-v="${k}" aria-pressed="${st.fam === k}">${l}</button>`).join('')}</div>
      <div class="dc-grid">${list.map((t) => `<button class="dc-t" data-a="dc-teinte" data-v="${t.ref}" data-f="${t.fam}" data-n="${esc((t.ref + ' ' + t.name).toLowerCase())}" title="${esc(t.ref + ' ' + t.name)}" aria-pressed="${!!(cur && cur.ref === t.ref)}" style="background:${t.hex}"></button>`).join('')}</div>
      <div class="field"><label>Autre teinte (référence libre)</label><input type="color" data-c="dc-hex" value="${esc(cur ? cur.hex : '#f1eee8')}"></div>
      <p class="hint2">Nuancier Unikalo Mise en Couleur I et II, 361 teintes (D-001 à D-361), d'après les correspondances HEX d'Unikalo. À l'écran, les couleurs restent indicatives : validez sur un échantillon.</p></div>`;
  };
  D.filter = (q) => { D.state.q = q; applyFilter(); };
  const applyFilter = () => { const pn = document.getElementById('panel'); if (!pn) return; const q = D.state.q.trim().toLowerCase(), f = D.state.fam; pn.querySelectorAll('.dc-t').forEach((b) => { b.hidden = !((f === 'tous' || b.dataset.f === f) && (!q || b.dataset.n.includes(q))); }); };
  D.bind = () => applyFilter();

  /* ---------- cible du nuancier : pièce, mur ou zone ---------- */
  const room = () => { const s = App.selected(); return s && s.kind === 'piece' ? s : null; };
  const currentPaint = () => { const t = D.state.target, r = room(); if (!t || !r) return null; if (t.k === 'room') return r.paint || null; if (t.k === 'wall') return (r.wallPaint && r.wallPaint[t.i]) || null; const z = (r.paintZones || []).find((x) => x.id === t.z); return z ? { ref: z.ref, name: z.name, hex: z.hex } : null; };
  const setPaint = (p) => { const t = D.state.target, r = room(); if (!t || !r) return; App.mutate(() => {
    if (t.k === 'room') r.paint = p;
    else if (t.k === 'wall') { r.wallPaint = Object.assign({}, r.wallPaint, { [t.i]: p }); }
    else { const z = (r.paintZones || []).find((x) => x.id === t.z); if (z) Object.assign(z, { ref: p.ref || null, name: p.name || null, hex: p.hex }); }
  }); };

  /* ---------- panneau ---------- */
  D.panel = () => {
    const r = room(), wi = S.sel && S.sel.wall != null && r && S.sel.wall < r.pts.length ? S.sel.wall : null, t = D.state.target;
    if (t && (!r || t.rid !== r.id || (t.k === 'room' && wi != null) || (t.k === 'wall' && t.i !== wi) || (t.k === 'zone' && !(r.paintZones || []).some((z) => z.id === t.z && z.wall === wi)))) D.state.target = null; // la sélection a changé sur le plan
    if (!r) return panelHome();
    return wi == null ? panelRoom(r) : panelWall(r, wi);
  };
  const panelHome = () => {
    const rooms = App.rooms(), q = D.quantities();
    return `<h2>Peinture et déco</h2><p class="lead">Touchez une pièce pour peindre tous ses murs, ou un mur pour lui donner sa teinte et y peindre une zone (soubassement, bande, tête de lit…).</p>
      ${q.length ? `<h3>Teintes du projet</h3><div class="list">${q.map((x) => `<div class="item dc-q-row">${sw(x.p)}<span class="nm">${esc(label(x.p))}<small>${esc([...x.rooms].join(', '))}</small></span><span class="v">${m2(x.a)} m²<small>≈ ${m2((x.a * 2) / 10)} L</small></span></div>`).join('')}</div><p class="hint2">Surfaces des murs moins les portes et fenêtres, sur tout le projet. Litres pour 2 couches à environ 10 m² par litre : vérifiez le rendement sur le pot.</p>` : ''}
      <h3>Pièces de l'étage</h3><div class="list">${rooms.map((x) => `<button class="item" data-a="sel" data-v="${x.id}">${sw(x.paint)}<span class="nm">${esc(x.name || 'Pièce')}</span><span class="meta">${x.paint ? esc(label(x.paint)) : 'non peinte'}${(x.paintZones || []).length ? ` · ${x.paintZones.length} zone${x.paintZones.length > 1 ? 's' : ''}` : ''}</span></button>`).join('')}</div>`;
  };
  const panelRoom = (r) => {
    const H = ceil(r), n = r.pts.length, tgt = D.state.target;
    const walls = []; for (let i = 0; i < n; i++) { const W = wallG(r, i); if (W.el >= 200) walls.push({ i, W }); }
    return `<button class="link" data-a="back" style="margin-bottom:10px">← Toutes les pièces</button><h2>${esc(r.name || 'Pièce')}</h2><p class="lead">Hauteur sous plafond ${fmt(H)} cm · ${walls.length} murs</p>
      <h3>Toute la pièce (murs, sans le plafond)</h3><div class="dc-row">${sw(r.paint, true)}<div class="dc-txt">${r.paint ? `<b>${esc(label(r.paint))}</b>` : 'Pas encore de teinte'}</div></div>
      <div class="row"><button class="btn sm${tgt && tgt.k === 'room' ? ' primary' : ''}" data-a="dc-pick" data-v="room">${r.paint ? 'Changer de teinte' : 'Choisir une teinte'}</button>${r.paint ? '<button class="btn sm ghost" data-a="dc-unroom">Retirer</button>' : ''}</div>
      ${tgt && tgt.k === 'room' ? picker() : ''}
      <h3>Murs</h3><p class="hint2">Touchez un mur sur le plan ou dans la liste pour lui donner sa propre teinte ou y peindre une zone.</p>
      <div class="list">${walls.map(({ i, W }) => { const p = D.wallPaint(r, i), own = r.wallPaint && r.wallPaint[i], zn = D.zones(r, i).length; return `<button class="item" data-a="dc-wall" data-v="${i}">${sw(p)}<span class="nm">Mur ${i + 1} · ${fmt(W.el)} cm</span><span class="meta">${own ? esc(label(own)) : p ? 'comme la pièce' : 'non peint'}${zn ? ` · ${zn} zone${zn > 1 ? 's' : ''}` : ''}</span></button>`; }).join('')}</div>`;
  };
  const PRESETS = [['soub', 'Soubassement'], ['bande', 'Bande'], ['haut', 'Haut de mur'], ['tete', 'Tête de lit'], ['libre', 'Rectangle libre']];
  const panelWall = (r, i) => {
    const W = wallG(r, i), H = ceil(r), own = r.wallPaint && r.wallPaint[i], p = D.wallPaint(r, i), zs = D.zones(r, i), tgt = D.state.target, zsel = zs.find((z) => tgt && tgt.k === 'zone' && tgt.z === z.id);
    const desc = (z) => { const a = toLeft(r, i, z.u0), b = toLeft(r, i, z.u1), lo = Math.min(a, b); return `${fmt(lo)} → ${fmt(lo + Math.abs(b - a))} cm du bord gauche · ${fmt(z.z0)} → ${fmt(Math.min(H, z.z1))} cm du sol`; };
    return `<button class="link" data-a="dc-roomback" style="margin-bottom:10px">← ${esc(r.name || 'Pièce')}</button><h2>Mur ${i + 1}</h2><p class="lead">${fmt(W.el)} cm de long · ${fmt(H)} cm de haut</p>
      <h3>Mur entier</h3><div class="dc-row">${sw(p, true)}<div class="dc-txt">${own ? `<b>${esc(label(own))}</b>` : p ? `Comme la pièce : <b>${esc(label(p))}</b>` : 'Pas encore de teinte'}</div></div>
      <div class="row"><button class="btn sm${tgt && tgt.k === 'wall' ? ' primary' : ''}" data-a="dc-pick" data-v="wall">${own ? 'Changer de teinte' : 'Teinte propre à ce mur'}</button>${own ? '<button class="btn sm ghost" data-a="dc-unwall">Comme la pièce</button>' : ''}</div>
      ${tgt && tgt.k === 'wall' ? picker() : ''}
      <h3>Zones peintes</h3>${zs.length ? `<div class="list">${zs.map((z) => `<button class="item${zsel === z ? ' on' : ''}" data-a="dc-zone" data-v="${z.id}">${sw(z)}<span class="nm">${esc(label(z) || 'Zone')}<small>${desc(z)}</small></span></button>`).join('')}</div>` : '<p class="hint2">Aucune zone : une peinture qui ne couvre qu\'une partie du mur (soubassement, bande, rectangle derrière un lit…).</p>'}
      <label class="sub">Ajouter une zone</label><div class="chips sm">${PRESETS.map(([k, l]) => `<button data-a="dc-addzone" data-v="${k}">${l}</button>`).join('')}</div>
      ${zsel ? zoneEditor(r, i, zsel) : ''}`;
  };
  const zoneEditor = (r, i, z) => {
    const W = wallG(r, i), H = ceil(r), a = toLeft(r, i, z.u0), b = toLeft(r, i, z.u1), lo = Math.min(a, b), w = Math.abs(b - a), num = (c, v, l) => `<div class="field"><label>${l}</label><div class="unit"><input data-c="${c}" inputmode="decimal" value="${(Math.round(v) / 10).toLocaleString('fr-FR')}"><span>cm</span></div></div>`;
    return `<div class="dc-zed"><h3>Zone sélectionnée</h3>${num('dc-zl', lo, 'Depuis le bord gauche du mur (vu de la pièce)')}${num('dc-zw', w, 'Largeur')}${num('dc-zb', z.z0, 'Bas, depuis le sol')}${num('dc-zt', Math.min(H, z.z1), 'Haut, depuis le sol')}
      <div class="row"><button class="btn sm" data-a="dc-zfull">Toute la largeur</button><button class="btn sm" data-a="dc-zcenter">Centrer</button><button class="btn sm" data-a="dc-zceil">Jusqu'au plafond</button></div>
      <div class="dc-row">${sw(z, true)}<div class="dc-txt"><b>${esc(label(z) || 'Sans teinte')}</b></div></div>
      ${D.state.target && D.state.target.k === 'zone' && D.state.target.pick ? picker() : '<div class="row"><button class="btn sm primary" data-a="dc-zpick">Choisir la teinte de la zone</button></div>'}
      <div class="row"><button class="btn sm ghost" data-a="dc-zdel">Supprimer la zone</button></div><p class="hint2">Mur de ${fmt(W.el)} cm. La zone se voit dans la visite 3D ; les portes et fenêtres restent visibles par-dessus.</p></div>`;
  };

  /* ---------- actions ---------- */
  const wallSel = () => (S.sel && S.sel.wall != null ? S.sel.wall : null);
  D.act = (a, v) => {
    const r = room(), i = wallSel(), st = D.state;
    switch (a) {
      case 'dc-pick': st.target = st.target && st.target.k === v ? null : { k: v, i, rid: r && r.id }; break;
      case 'dc-close': st.target = st.target && st.target.k === 'zone' ? { k: 'zone', z: st.target.z, rid: st.target.rid } : null; break;
      case 'dc-fam': st.fam = v; break;
      case 'dc-teinte': { const t = byRef[v]; if (t) setPaint({ ref: t.ref, name: t.name, hex: t.hex }); break; }
      case 'dc-unroom': if (r) App.mutate(() => { delete r.paint; }); break;
      case 'dc-unwall': if (r && i != null) App.mutate(() => { if (r.wallPaint) { delete r.wallPaint[i]; if (!Object.keys(r.wallPaint).length) delete r.wallPaint; } }); break;
      case 'dc-wall': S.sel = { id: r.id, wall: +v }; st.target = null; App.render(); break;
      case 'dc-roomback': S.sel = { id: r.id }; st.target = null; App.render(); break;
      case 'dc-zone': st.target = { k: 'zone', z: v, rid: r && r.id }; break;
      case 'dc-zpick': if (st.target) st.target.pick = true; break;
      case 'dc-addzone': {
        if (!r || i == null) break; const W = wallG(r, i), H = ceil(r), cur = D.wallPaint(r, i), base = { ref: 'D-169', name: 'Lin', hex: byRef['D-169'].hex }, p = st.last || (cur && cur.ref === 'D-169' ? { ref: 'D-120', name: 'Carbone', hex: byRef['D-120'].hex } : base);
        let u0 = 0, u1 = W.el, z0 = 0, z1 = 1100;
        if (v === 'bande') { z0 = 900; z1 = 1200; } else if (v === 'haut') { z0 = 1100; z1 = H; } else if (v === 'tete') { const w = Math.min(W.el, 1800); u0 = (W.el - w) / 2; u1 = u0 + w; z1 = 1300; } else if (v === 'libre') { const w = Math.min(W.el, 1000); u0 = (W.el - w) / 2; u1 = u0 + w; z0 = 600; z1 = 1600; }
        const z = { id: App.uid(), wall: i, u0, u1, z0, z1: Math.min(H, z1), ref: p.ref || null, name: p.name || null, hex: p.hex };
        App.mutate(() => { r.paintZones = (r.paintZones || []).concat([z]); }); st.target = { k: 'zone', z: z.id, pick: true, rid: r.id }; break;
      }
      case 'dc-zdel': if (r && st.target && st.target.z) { const id = st.target.z; App.mutate(() => { r.paintZones = (r.paintZones || []).filter((x) => x.id !== id); if (!r.paintZones.length) delete r.paintZones; }); st.target = null; } break;
      case 'dc-zfull': case 'dc-zcenter': case 'dc-zceil': { const z = r && st.target && (r.paintZones || []).find((x) => x.id === st.target.z); if (!z) break; const W = wallG(r, z.wall), H = ceil(r);
        App.mutate(() => { if (a === 'dc-zfull') { z.u0 = 0; z.u1 = W.el; } else if (a === 'dc-zcenter') { const w = z.u1 - z.u0; z.u0 = (W.el - w) / 2; z.u1 = z.u0 + w; } else z.z1 = H; }); break; }
    }
    if (a === 'dc-teinte') { const t = byRef[v]; if (t) st.last = { ref: t.ref, name: t.name, hex: t.hex }; }
    App.ui.refresh();
  };
  D.change = (c, val) => {
    const r = room(), st = D.state; if (!r) return;
    if (c === 'dc-hex') { if (/^#[0-9a-f]{6}$/i.test(val)) { const p = { ref: null, name: 'Teinte libre', hex: val.toLowerCase() }; setPaint(p); st.last = p; } App.ui.refresh(); return; }
    const z = st.target && (r.paintZones || []).find((x) => x.id === st.target.z); if (!z) return;
    const v = parseFloat(String(val).replace(',', '.')) * 10; if (!(v >= 0)) { App.ui.refresh(); return; }
    const W = wallG(r, z.wall), H = ceil(r), dir = leftDir(r, z.wall), a = toLeft(r, z.wall, z.u0), b = toLeft(r, z.wall, z.u1); let lo = Math.min(a, b), w = Math.abs(b - a);
    App.mutate(() => {
      if (c === 'dc-zl') lo = Math.min(Math.max(0, v), W.el - 50); else if (c === 'dc-zw') w = Math.max(50, v);
      else if (c === 'dc-zb') z.z0 = Math.min(Math.max(0, v), Math.min(H, z.z1) - 20); else if (c === 'dc-zt') z.z1 = Math.max(Math.min(H, v), z.z0 + 20);
      w = Math.min(w, W.el - lo); const l0 = lo, l1 = lo + w; if (dir > 0) { z.u0 = l0; z.u1 = l1; } else { z.u0 = W.el - l1; z.u1 = W.el - l0; }
    });
    App.ui.refresh();
  };

  /* ---------- plan : liserés de couleur le long des murs peints ---------- */
  D.hitRoom = (w) => App.rooms().slice().reverse().find((r) => G.pointInPoly(w, r.pts));
  D.draw = (ctx, rooms, z) => {
    const sel = App.selected(), wsel = S.sel && S.sel.wall != null ? S.sel.wall : null, px = Math.max(3, Math.min(7, 120 * z));
    const seg = (r, i, u0, u1, off, col, lw) => { const W = wallG(r, i); let nin = W.nin; if (!G.pointInPoly(G.add(G.lerp(W.a, W.b, 0.5), G.mul(nin, 15)), r.pts)) nin = G.mul(nin, -1);
      const a = App.w2s(G.add(W.a, G.mul(W.d, u0))), b = App.w2s(G.add(W.a, G.mul(W.d, u1))), q = App.w2s(G.add(W.a, nin)), o = App.w2s(W.a), sn = G.norm(G.sub(q, o)), d = G.norm(G.sub(b, a)), sh = Math.min(px, G.dist(a, b) / 3);
      const A = G.add(G.add(a, G.mul(sn, off)), G.mul(d, sh * 0.6)), B = G.add(G.add(b, G.mul(sn, off)), G.mul(d, -sh * 0.6));
      ctx.beginPath(); ctx.moveTo(A.x, A.y); ctx.lineTo(B.x, B.y); ctx.strokeStyle = col; ctx.lineWidth = lw; ctx.lineCap = 'butt'; ctx.stroke(); };
    for (const r of rooms) {
      const n = r.pts.length;
      for (let i = 0; i < n; i++) { const W = wallG(r, i); if (W.el < 1) continue; const p = D.wallPaint(r, i); if (p) { seg(r, i, 0, W.el, px * 0.75 + 1, 'rgba(0,0,0,.25)', px + 2); seg(r, i, 0, W.el, px * 0.75 + 1, p.hex, px); }
        for (const zz of D.zones(r, i)) { seg(r, i, zz.u0, zz.u1, px * 2.2 + 2, 'rgba(0,0,0,.35)', px + 2); seg(r, i, zz.u0, zz.u1, px * 2.2 + 2, zz.hex, px); } }
    }
    if (sel && sel.kind === 'piece') {
      if (wsel != null && wsel < sel.pts.length) { const W = wallG(sel, wsel); seg(sel, wsel, 0, W.el, 0, '#e2532d', 3); const m = App.w2s(G.lerp(W.a, W.b, 0.5)); ctx.fillStyle = '#e2532d'; ctx.font = '600 11px var(--sans, sans-serif)'; ctx.textAlign = 'center'; ctx.fillText(`Mur ${wsel + 1}`, m.x, m.y - 10); }
      else { ctx.beginPath(); sel.pts.forEach((w, k) => { const q = App.w2s(w); k ? ctx.lineTo(q.x, q.y) : ctx.moveTo(q.x, q.y); }); ctx.closePath(); ctx.strokeStyle = '#e2532d'; ctx.lineWidth = 2.5; ctx.stroke(); }
    }
  };
})();
