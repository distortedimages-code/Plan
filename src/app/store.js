/* Calepin — état, persistance, historique. */
(function () {
  const PL = globalThis.PL; const G = PL.geom;
  const App = (globalThis.App = globalThis.App || {});
  const KEY = 'calepin.projet.v1';
  App.uid = () => Math.random().toString(36).slice(2, 9) + Date.now().toString(36).slice(-3);

  App.newProject = () => {
    const f = { id: App.uid(), name: 'RDC', level: 0 };
    return { v: 1, name: 'Ma maison', floors: [f], floorId: f.id, shapes: [], points: [], measures: [], parquet: Object.assign({}, PL.layout.DEFAULTS), updatedAt: Date.now() };
  };

  App.state = {
    p: null, sel: null, tool: 'select', mode: 'plan', tab: 'pieces',
    layers: { fond: true, cotes: true, mobilier: true, elec: true, calepinage: false },
    view: { cx: 0, cy: 0, z: 0.05 }, sheet: 'half', calc: {}, bgs: {}, draft: null, hover: null,
  };
  const S = App.state;

  /* ---------- accès ---------- */
  App.floor = () => S.p.floors.find((f) => f.id === S.p.floorId) || S.p.floors[0];
  App.shapesOn = (fid = S.p.floorId) => S.p.shapes.filter((s) => s.floor === fid);
  App.pointsOn = (fid = S.p.floorId) => S.p.points.filter((s) => s.floor === fid);
  App.measuresOn = (fid = S.p.floorId) => S.p.measures.filter((s) => s.floor === fid);
  App.byId = (id) => S.p.shapes.find((s) => s.id === id) || S.p.points.find((s) => s.id === id) || S.p.measures.find((s) => s.id === id);
  App.selected = () => (S.sel ? App.byId(S.sel.id) : null);
  App.rooms = (fid) => App.shapesOn(fid).filter((s) => s.kind === 'piece').sort((a, b) => (a.order ?? 0) - (b.order ?? 0) || (a.name || '').localeCompare(b.name || '', 'fr'));

  /* ---------- historique ---------- */
  const hist = [], fut = [];
  let pending = null;
  App.snapshot = () => JSON.stringify(S.p);
  App.begin = () => { if (!pending) pending = App.snapshot(); };
  App.end = (changed = true) => { if (pending && changed) { hist.push(pending); if (hist.length > 80) hist.shift(); fut.length = 0; App.changed(); } pending = null; };
  App.mutate = (fn) => { const before = App.snapshot(); const r = fn(S.p); hist.push(before); if (hist.length > 80) hist.shift(); fut.length = 0; App.changed(); return r; };
  App.undo = () => { if (S.pending && App.walls) { App.walls.cancel(); App.toast('Déplacement annulé'); return; } if (!hist.length) return; fut.push(App.snapshot()); S.p = JSON.parse(hist.pop()); fixSel(); App.changed(true); App.toast('Annulé'); };
  App.redo = () => { if (S.pending && App.walls) App.walls.cancel(true); if (!fut.length) return; hist.push(App.snapshot()); S.p = JSON.parse(fut.pop()); fixSel(); App.changed(true); };
  App.canUndo = () => hist.length > 0 || !!S.pending; App.canRedo = () => fut.length > 0;
  const fixSel = () => { if (S.sel && !App.byId(S.sel.id)) S.sel = null; if (S.sel && S.sel.vtx != null) { const r = App.byId(S.sel.id); if (!r || !r.pts || (S.sel.vtxs || [S.sel.vtx]).some((k) => k >= r.pts.length)) S.sel = r ? { id: r.id } : null; } if (S.sel && S.sel.oid && !(App.ops && App.ops.find(S.sel.oid))) S.sel = { id: S.sel.id }; if (S.sel && S.sel.wall != null) { const r = App.byId(S.sel.id); if (!r || !r.pts || S.sel.wall >= r.pts.length) S.sel = { id: S.sel.id }; } };

  /* ---------- recalcul + rendu ---------- */
  let saveT = null;
  App.changed = (noSave) => {
    S.p.updatedAt = Date.now(); if (S.p.seeded) delete S.p.seeded; if (App.stack) App.stack.sync();
    S.calc = {};
    if (App.feat && App.feat.normalizeAll) App.feat.normalizeAll();
    if (App.ops) App.ops.relink(S.p, S.p.floorId);
    clearTimeout(saveT); saveT = setTimeout(App.save, 400); if (S.saveState !== 'err') S.saveState = 'dirty';
    App.render && App.render();
    App.ui && App.ui.refresh();
  };

  App.calepinage = (fid = S.p.floorId) => {
    if (!S.calc[fid]) {
      try { S.calc[fid] = PL.layout.computeFloor(App.shapesOn(fid).map((s) => s.kind === 'meuble' && s.noParquet ? s : s), S.p.parquet); }
      catch (e) { console.error(e); S.calc[fid] = { results: {}, totals: { boards: 0, area: 0 } }; }
    }
    return S.calc[fid];
  };

  /* ---------- persistance locale ---------- */
  App.save = () => {
    clearTimeout(saveT); let ok = true;
    const json = JSON.stringify(S.p);
    try { localStorage.setItem(KEY, json); } catch (e) { ok = false; /* stockage indisponible ou plein */ }
    if (!S.p.seeded) App.filePut('projet:auto', json).then((r) => { if (r && !ok) { S.saveState = 'ok'; S.savedAt = Date.now(); App.ui && App.ui.saveBadge && App.ui.saveBadge(); } });
    S.saveState = ok ? 'ok' : 'err'; if (ok) S.savedAt = Date.now();
    if (!ok && !S.saveWarned && App.toast) { S.saveWarned = true; App.toast('Enregistrement automatique impossible ici : enregistrez une version ou exportez le projet'); }
    App.cloud && App.cloud.push();
    App.ui && App.ui.saveBadge && App.ui.saveBadge();
  };
  App.load = () => {
    let p = null;
    try { const t = localStorage.getItem(KEY); if (t) p = JSON.parse(t); } catch (e) { p = null; }
    S.p = migrate(App.seedPolicy(p) || App.newProject());
  };
  /* plan intégré : remplacé s'il n'a pas été touché, sinon mise à jour proposée */
  App.seedPolicy = (p) => {
    const seed = globalThis.CALEPIN_SEED; if (!seed) return p;
    const fresh = () => { try { const q = JSON.parse(JSON.stringify(seed)); q.seeded = true; return q; } catch (e) { return null; } };
    if (!p) return fresh();
    const sv = seed.seedVersion || 1;
    if (p.seeded && (p.seedVersion || 1) < sv) return fresh();
    const ov = seed.offerVersion || sv; // version à partir de laquelle les ouvertures ont changé
    if (!p.seeded && (p.seedVersion || 1) < ov && (p.seedApplied || 1) < ov) {
      const names = new Set(seed.shapes.filter((s) => s.kind === 'piece').map((s) => s.name));
      if ((p.shapes || []).filter((s) => s.kind === 'piece' && names.has(s.name)).length >= 4) p.seedOffer = sv;
    }
    return p;
  };
  function migrate(p) {
    p.floors = p.floors && p.floors.length ? p.floors : [{ id: App.uid(), name: 'RDC', level: 0 }];
    if (!p.floors.find((f) => f.id === p.floorId)) p.floorId = p.floors[0].id;
    p.shapes = p.shapes || []; p.points = p.points || []; p.measures = p.measures || [];
    p.parquet = Object.assign({}, PL.layout.DEFAULTS, p.parquet || {});
    // une porte garde parfois l'allège de la fenêtre qu'elle remplace : elle part du sol
    const DOORISH = ['porte', 'porte2', 'coulissante', 'galandage', 'passage'];
    (p.shapes || []).forEach((s) => (s.openings || []).forEach((o) => { if (DOORISH.includes(o.type) && o.sill) o.sill = 0; }));
    // référence 120 × 200 corrigée : un seul vantail au-dessus de la partie fixe
    (p.shapes || []).forEach((s) => (s.openings || []).forEach((o) => { if (o.ref === 'f2v-af-120') { o.ref = 'f1v-af-120'; o.leaves = 1; } }));
    p.shapes.forEach((s) => { s.locks = s.locks || s.pts.map(() => ({ L: false, A: false })); while (s.locks.length < s.pts.length) s.locks.push({ L: false, A: false }); s.locks.length = s.pts.length; s.openings = s.openings || []; s.openings.forEach((o) => { if (!o.oid) o.oid = App.uid(); }); });
    // portes en double laissées par l'ancienne mise à jour du plan intégré : relecture propre depuis le plan
    if (App.ops && p.seedApplied && globalThis.CALEPIN_SEED && App.ops.countDups(p) > 0) {
      try { App.ops.applySeed(p, globalThis.CALEPIN_SEED); setTimeout(() => App.toast && App.toast('Portes en double corrigées : ouvertures relues depuis le plan'), 1500); } catch (e) { console.error(e); }
    }
    // porte de garage du plan du sous-sol (400 × 200, à 60 cm de l'angle extérieur côté entrée) : posée une fois si elle manque
    if (!p.garageDoorV && /pfaffenheim/i.test(p.name || '')) {
      const f = p.floors.find((x) => (x.level ?? 0) < 0), g = f && p.shapes.find((s) => s.floor === f.id && s.kind === 'piece' && /^garage$/i.test((s.name || '').trim()));
      if (g && !(g.openings || []).some((o) => o.type === 'garage')) {
        let wi = -1, y = Infinity; g.pts.forEach((a, i) => { const b = g.pts[(i + 1) % g.pts.length]; if (Math.abs(a.y - b.y) < 2 && Math.abs(b.x - a.x) > 4500 && a.y < y) { y = a.y; wi = i; } });
        if (wi >= 0) { const a = g.pts[wi], b = g.pts[(wi + 1) % g.pts.length], x0 = Math.min(a.x, b.x) + 400, pos = b.x > a.x ? x0 - a.x : a.x - (x0 + 4000); g.openings.push({ oid: App.uid(), type: 'garage', wall: wi, pos, width: 4000, h: 2000, sill: 0, sw: 0, hinge: 'g', out: false, to: null }); p.garageDoorV = 1; setTimeout(() => App.toast && App.toast('Porte de garage du plan ajoutée au sous-sol (400 × 200)'), 1800); }
      }
    }
    if (App.ops) App.ops.relinkAll(p);
    return p;
  }
  App.migrate = migrate;

  /* ---------- fichiers d'arrière-plan (IndexedDB) ---------- */
  let dbp = null;
  /* IndexedDB : sur iPhone, la connexion peut être coupée quand Safari passe en arrière-plan (sélecteur de fichiers, autre app) ;
     une transaction peut alors ne jamais aboutir. Chaque accès a donc un délai, et on rouvre la base une fois avant d'abandonner. */
  const idb = () => {
    if (dbp) return dbp;
    const pr = new Promise((res) => {
      let done = false; const fin = (v) => { if (done) return; done = true; if (!v && dbp === pr) dbp = null; res(v); };
      setTimeout(() => fin(null), 4000);
      try {
        const r = indexedDB.open('calepin', 1);
        r.onupgradeneeded = () => r.result.createObjectStore('files');
        r.onsuccess = () => { const db = r.result; const drop = () => { if (dbp === pr) dbp = null; }; db.onclose = drop; db.onversionchange = () => { drop(); try { db.close(); } catch (e) { /* */ } }; if (done) { try { db.close(); } catch (e) { /* */ } } fin(db); };
        r.onerror = () => fin(null);
      } catch (e) { fin(null); }
    });
    dbp = pr; return pr;
  };
  const idbOp = async (fn, ms) => {
    for (let k = 0; k < 2; k++) {
      const pr = idb(), db = await pr; if (!db) return { ok: false };
      const r = await new Promise((res) => {
        let done = false; const fin = (v) => { if (!done) { done = true; clearTimeout(t); res(v); } }; const t = setTimeout(() => fin({ ok: false }), ms);
        try { fn(db, (v) => fin({ ok: true, v }), () => fin({ ok: false })); } catch (e) { fin({ ok: false }); }
      });
      if (r.ok) return r;
      if (dbp === pr) dbp = null; try { db.close(); } catch (e) { /* */ } /* connexion perdue : on rouvre et on réessaie une fois */
    }
    return { ok: false };
  };
  App.filePut = async (key, val) => (await idbOp((db, ok, ko) => { const tx = db.transaction('files', 'readwrite'); tx.objectStore('files').put(val, key); tx.oncomplete = () => ok(true); tx.onerror = ko; tx.onabort = ko; }, 12000)).ok;
  App.fileGet = async (key) => { const r = await idbOp((db, ok, ko) => { const tx = db.transaction('files'); const q = tx.objectStore('files').get(key); q.onsuccess = () => ok(q.result == null ? null : q.result); q.onerror = ko; tx.onabort = ko; }, 4000); return r.ok ? r.v : null; };
  /* ---------- projet complet : le JSON + les fichiers des fonds de plan (PDF, images, DXF…) ---------- */
  const toDataURL = (blob) => new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = () => rej(r.error); r.readAsDataURL(blob); });
  App.exportProject = async () => {
    const p = JSON.parse(JSON.stringify(S.p)), files = {};
    for (const f of p.floors || []) {
      const key = f.bg && f.bg.key; if (!key || files[key]) continue; const v = await App.fileGet(key); if (v == null) continue;
      if (typeof v === 'string') files[key] = { t: 'text', d: v };
      else if (v instanceof ArrayBuffer) files[key] = { t: 'ab', d: await toDataURL(new Blob([v], { type: 'application/pdf' })) };
      else if (v instanceof Blob) files[key] = { t: 'blob', d: await toDataURL(v), type: v.type };
    }
    if (Object.keys(files).length) p._files = files;
    return { text: JSON.stringify(p), files: Object.keys(files).length };
  };
  /* charge un projet (texte JSON) : le projet s'affiche tout de suite, le projet ouvert est d'abord gardé comme version,
     puis les fonds de plan embarqués sont remis sur l'appareil */
  App.importProject = async (text) => {
    const raw = JSON.parse(text); if (!raw || typeof raw !== 'object' || !(Array.isArray(raw.floors) || Array.isArray(raw.shapes))) throw new Error('pas un projet Calepin');
    const files = raw._files || {}; delete raw._files; const keys = Object.keys(files);
    const p = App.migrate(raw); delete p.seeded; const nm = p.name ? ` « ${p.name} »` : '';
    const kept = !S.p.seeded && (S.p.shapes || []).length && App.versions; if (kept) App.versions.save('Avant import' + (p.name ? ` de « ${p.name} »` : ''), true, App.snapshot()).catch(() => {});
    App.mutate(() => {}); S.p = p; S.sel = null; S.draft = null; S.step = null; S.bgs = {}; S.bgMissing = {}; App.stack && App.stack.settle && App.stack.settle(); App.changed(); App.fitAll && App.fitAll(); App.save();
    App.toast('Projet' + nm + ' chargé' + (keys.length ? ', mise en place des fonds de plan…' : ''));
    let n = 0;
    for (const [key, f] of Object.entries(files)) {
      try {
        let v; if (f.t === 'text') v = f.d; else { const b = await (await fetch(f.d)).blob(); v = f.t === 'ab' ? await b.arrayBuffer() : (f.type ? new Blob([b], { type: f.type }) : b); }
        if (await App.filePut(key, v)) n++;
      } catch (e) { console.error(e); }
    }
    if (S.p === p) { S.bgs = {}; S.bgMissing = {}; App.importer && App.importer.ensureBg && App.importer.ensureBg(S.p.floorId); App.render && App.render(); }
    const synced = App.cloud && App.cloud.ready ? await App.cloud.push(true) : false;
    const bg = keys.length ? (n === keys.length ? ` avec ${n} fond${n > 1 ? 's' : ''} de plan` : `, mais ${keys.length - n} fond${keys.length - n > 1 ? 's' : ''} de plan n'ont pas pu être enregistrés sur cet appareil`) : (p.floors || []).some((f) => f.bg) ? ' (fonds de plan absents de ce fichier)' : '';
    App.toast('Projet' + nm + ' chargé' + bg + (synced ? ' et enregistré dans votre compte : vos autres appareils le reçoivent' : App.cloud && App.cloud.state === 'err' ? ' sur cet appareil — la synchronisation a échoué' : '') + (kept ? ' · l\'ancien est gardé dans Versions' : ''));
  };
  App.fileDel = async (key) => { await idbOp((db, ok, ko) => { const tx = db.transaction('files', 'readwrite'); tx.objectStore('files').delete(key); tx.oncomplete = () => ok(true); tx.onerror = ko; tx.onabort = ko; }, 4000); };

  /* ---------- synchronisation (capacité db de l'artefact, si disponible) ---------- */
  App.cloud = {
    db: null, uid: null, ready: false, busy: false, again: false, last: 0,
    seen: 0, // updatedAt de la dernière copie du compte reçue ou envoyée
    state: 'off', err: '', hooked: false,
    note() { App.ui && App.ui.saveBadge && App.ui.saveBadge(); if (App.ui && S.tab === 'projet') App.ui.refresh(); },
    async init() {
      await App.restoreLocal();
      if (!globalThis.claude || typeof globalThis.claude.use !== 'function') { this.state = 'off'; this.note(); return; }
      this.state = 'wait'; this.note();
      try {
        const [db, user] = await Promise.all([globalThis.claude.use('db'), globalThis.claude.use('user')]);
        if (!db || !user) { this.state = 'off'; this.note(); return; }
        const uid = await user.id(); if (!uid) { this.state = 'off'; this.note(); return; }
        this.db = db; this.uid = uid; this.col = db.collection('data/users/' + uid); this.ref = this.col.doc('projet');
        const snap = await Promise.race([this.ref.get(), new Promise((r) => setTimeout(() => r(null), 10000))]);
        if (!snap) { this.state = 'err'; this.err = 'compte injoignable'; this.ready = true; this.note(); this.hook(); return; }
        this.ready = true; this.state = 'ok';
        if (snap.exists) this.apply(snap.data(), true);
        // copie de l'appareil plus récente (projet importé avant la connexion, modifs hors ligne…) : on l'envoie
        if (!S.p.seeded && (!snap.exists || (S.p.updatedAt || 0) > this.seen + 1000)) await this.push(true);
        if (App.versions) App.versions.list = null;
        this.hook(); this.note();
      } catch (e) { this.db = null; this.state = 'err'; this.err = (e && (e.code || e.message)) || 'erreur'; this.note(); }
    },
    // écoute les modifications faites depuis un autre appareil, et relit le compte quand l'app revient au premier plan
    hook() {
      if (this.hooked) return; this.hooked = true;
      try { if (this.ref && typeof this.ref.onSnapshot === 'function') this.ref.onSnapshot((sn) => { if (sn && sn.exists) this.apply(sn.data()); }, () => {}); } catch (e) { /* */ }
      document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') this.pull(); });
      window.addEventListener('focus', () => this.pull());
    },
    async pull() {
      if (!this.ready || !this.ref || this.busy) return;
      try { const sn = await this.ref.get(); if (sn && sn.exists) this.apply(sn.data()); if (!S.p.seeded && (S.p.updatedAt || 0) > this.seen + 1000) this.push(); } catch (e) { /* */ }
    },
    // copie du compte : prise si elle est plus récente que celle de l'appareil
    apply(d, first) {
      const at = d.updatedAt || 0;
      if (!first && at <= this.seen + 500) return; // notre propre envoi, ou déjà vu
      const local = S.p.updatedAt || 0;
      if (!(at > local + 1000 || S.p.seeded)) { this.seen = Math.max(this.seen, at); return; }
      let cp; try { cp = App.seedPolicy(JSON.parse(d.json)); } catch (e) { return; }
      if (cp.seeded && S.p.seeded) { this.seen = at; return; }
      // des modifications de cet appareil pas encore envoyées : gardées dans une version avant de prendre celle du compte
      const before = App.snapshot();
      if (!S.p.seeded && this.seen && local > this.seen + 1000 && App.versions) App.versions.save('Copie de cet appareil avant synchronisation', true, before);
      if (!S.p.seeded) { hist.push(before); if (hist.length > 80) hist.shift(); fut.length = 0; }
      S.p = migrate(cp); App.stack && App.stack.settle(); S.sel = null; S.draft = null; App.changed(); S.p.updatedAt = at; this.seen = at; this.state = 'ok'; this.err = ''; this.last = Date.now(); this.note();
      App.fitAll && App.fitAll(); if (!first || local) App.toast('Projet mis à jour depuis votre compte');
    },
    async push(force) {
      if (!this.ready || !this.ref || S.p.seeded) return false;
      const at = S.p.updatedAt || Date.now();
      if (!force && at <= this.seen) return true;
      if (this.busy) { this.again = true; return false; }
      this.busy = true; let ok = false;
      try { await this.ref.set({ json: JSON.stringify(S.p), updatedAt: at }); this.seen = Math.max(this.seen, at); this.last = Date.now(); this.state = 'ok'; this.err = ''; ok = true; }
      catch (e) { this.state = 'err'; this.err = (e && (e.code || e.message)) || 'erreur'; if (e && (e.code === 'revoked' || e.code === 'not_granted')) this.ready = false; }
      this.busy = false; this.note();
      if (this.again) { this.again = false; setTimeout(() => this.push(), 1500); }
      return ok;
    },
  };

  /* copie de secours dans IndexedDB : certains navigateurs intégrés vident le localStorage entre deux ouvertures */
  App.restoreLocal = async () => {
    try {
      const t = await App.fileGet('projet:auto'); if (typeof t !== 'string') return;
      const p = JSON.parse(t); if (!p || p.seeded) return;
      if ((p.updatedAt || 0) > (S.p.updatedAt || 0) + 1000 || S.p.seeded || !(S.p.shapes || []).length) { S.p = migrate(App.seedPolicy(p)); App.stack && App.stack.settle(); S.sel = null; App.changed(); S.p.updatedAt = p.updatedAt; App.fitAll && App.fitAll(); }
    } catch (e) { /* */ }
  };

  /* ---------- versions enregistrées (copies nommées du projet) ----------
     sur l'appareil : IndexedDB 'ver:<id>' + index 'versions:index' ;
     dans le compte (artefact) : docs 'v_<id>' + index 'versions'. */
  const VIDX = 'versions:index';
  const cloudOn = () => App.cloud && App.cloud.ready && App.cloud.col;
  const cloudIdx = async () => { try { const s = await App.cloud.col.doc('versions').get(); return s && s.exists ? JSON.parse(s.data().json || '[]') : []; } catch (e) { return []; } };
  App.versions = {
    list: null, loading: null,
    meta(name, auto) {
      const P = S.p; const rooms = (P.shapes || []).filter((x) => x.kind === 'piece').length;
      return { id: App.uid(), name: String(name || 'Version').slice(0, 80), at: Date.now(), rooms, floors: (P.floors || []).length, proj: P.name || '', auto: !!auto };
    },
    load() {
      if (this.loading) return this.loading;
      this.loading = (async () => {
        const loc = (await App.fileGet(VIDX)) || []; const cl = cloudOn() ? await cloudIdx() : [];
        const m = new Map();
        for (const v of loc) m.set(v.id, Object.assign({}, v, { local: true }));
        for (const v of cl) { const o = m.get(v.id); m.set(v.id, o ? Object.assign(o, { cloud: true }) : Object.assign({}, v, { cloud: true })); }
        this.list = [...m.values()].sort((a, b) => b.at - a.at); this.loading = null; return this.list;
      })();
      return this.loading;
    },
    async save(name, auto, json0) {
      if (!json0) App.save();
      const meta = this.meta(name, auto); const json = json0 || JSON.stringify(S.p);
      let local = false, cloud = false;
      if (await App.filePut('ver:' + meta.id, json)) { const idx = (await App.fileGet(VIDX)) || []; idx.push(meta); local = await App.filePut(VIDX, idx); }
      if (cloudOn() && json.length < 240000) {
        try { await App.cloud.col.doc('v_' + meta.id).set({ json, at: meta.at }); const ci = await cloudIdx(); ci.push(meta); await App.cloud.col.doc('versions').set({ json: JSON.stringify(ci), updatedAt: Date.now() }); cloud = true; } catch (e) { cloud = false; }
      }
      this.list = null;
      return { ok: local || cloud, local, cloud, meta };
    },
    async json(id) {
      const v = await App.fileGet('ver:' + id); if (typeof v === 'string') return v;
      if (cloudOn()) { try { const s = await App.cloud.col.doc('v_' + id).get(); if (s && s.exists) return s.data().json || null; } catch (e) { /* */ } }
      return null;
    },
    async restore(id) {
      const v = (this.list || []).find((x) => x.id === id); const text = await this.json(id); if (!text) return false;
      let p; try { p = migrate(JSON.parse(text)); } catch (e) { return false; }
      await this.save('Avant restauration' + (v ? ' de « ' + v.name + ' »' : ''), true);
      S.sel = null; S.draft = null; S.step = null; S.bgs = {}; S.bgMissing = {};
      App.mutate(() => { S.p = p; });
      App.fitAll && App.fitAll(); App.save();
      return true;
    },
    async remove(id) {
      await App.fileDel('ver:' + id);
      const idx = (await App.fileGet(VIDX)) || []; await App.filePut(VIDX, idx.filter((x) => x.id !== id));
      if (cloudOn()) {
        try { const d = App.cloud.col.doc('v_' + id); if (d.delete) await d.delete(); const ci = await cloudIdx(); await App.cloud.col.doc('versions').set({ json: JSON.stringify(ci.filter((x) => x.id !== id)), updatedAt: Date.now() }); } catch (e) { /* */ }
      }
      this.list = null;
    },
  };

  /* ---------- téléchargements ---------- */
  App.download = async (filename, data, mime) => {
    try {
      if (globalThis.claude && typeof globalThis.claude.use === 'function') {
        const dl = await Promise.race([globalThis.claude.use('downloads'), new Promise((r) => setTimeout(() => r(null), 2500))]);
        if (dl) { await dl.save({ filename, data }); return true; }
      }
    } catch (e) { if (e && e.code === 'declined') return false; }
    try {
      const blob = data instanceof Blob ? data : new Blob([data], { type: mime || 'application/octet-stream' });
      const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = filename; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 2000);
      return true;
    } catch (e) { return false; }
  };

  /* ---------- formes ---------- */
  App.makeShape = (kind, pts, extra = {}) => {
    pts = G.ensureCCW(pts);
    return Object.assign({ id: App.uid(), floor: S.p.floorId, kind, name: '', pts, locks: pts.map(() => ({ L: false, A: false })), locked: false, openings: [] }, extra);
  };
  App.shapeCenter = (s) => G.centroid(s.pts);
  App.fmtCm = (mm, d = 1) => (mm / 10).toLocaleString('fr-FR', { minimumFractionDigits: 0, maximumFractionDigits: d });
  App.fmtM2 = (mm2) => (mm2 / 1e6).toLocaleString('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  App.esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  App.noParquetName = /bain|sdb|salle d.eau|douche|wc|toilette|buanderie|garage|cave|chaufferie|technique|local|cellier/i;
})();
