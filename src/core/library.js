/* Calepin — bibliothèque de mobilier (dimensions indicatives, en cm, largeur × profondeur) et symboles électriques. */
(function () {
  const PL = (globalThis.PL = globalThis.PL || {});
  const F = (id, cat, name, w, d, extra = {}) => ({ id, cat, name, w, d, ...extra });
  const SOHO_REF = 'Cedam · 2 tiroirs · dessus à 90 cm · caisson et vasque estimés';
  const furniture = [
    F('lit90', 'Lits', 'Lit 90 × 200', 97, 209), F('lit140', 'Lits', 'Lit 140 × 200 (type Malm)', 156, 209), F('lit160', 'Lits', 'Lit 160 × 200 (type Malm)', 176, 209),
    F('lit180', 'Lits', 'Lit 180 × 200', 196, 209), F('litbebe', 'Lits', 'Lit bébé 60 × 120', 66, 124),
    // lit Emma Original (emma.fr) 160 × 200 : 165 × 208 × 90 avec tête de lit, cadre tapissé de 33 cm sur pieds bois de 20 cm (165 × 205 sans tête de lit)
    F('emma160', 'Lits', 'Lit Emma Original 160 × 200 avec tête de lit', 165, 208, { short: 'Emma Original', m: 'emma', ref: 'L 165 × P 208 × H 90 · cadre tapissé 33 cm sur pieds bois 20 cm · tête de lit sur 2 montants' }),
    // chevets IKEA (cotes des fiches produit ikea.com)
    F('chevet', 'Chevets', 'Chevet Malm 2 tiroirs (IKEA)', 40, 48, { short: 'Malm', m: 'cab', cab: { H: 55, leg: 1, socle: true, rows: [['t', 1], ['t', 1]] } }),
    F('brimnes-ch', 'Chevets', 'Chevet Brimnes (IKEA)', 39, 41, { short: 'Brimnes', m: 'cab', cab: { H: 53, leg: 2, socle: true, rows: [['t', 18], ['o', 27]] } }),
    F('hemnes-ch', 'Chevets', 'Chevet Hemnes (IKEA)', 46, 35, { short: 'Hemnes', m: 'cab', cab: { H: 70, leg: 25, rows: [['o', 22], ['t', 17]], shelf: 8 } }),
    F('idanas-ch', 'Chevets', 'Chevet Idanäs (IKEA)', 47, 40, { short: 'Idanäs', m: 'cab', cab: { H: 68, leg: 17, rows: [['o', 22], ['t', 22]] } }),
    F('gursken-ch', 'Chevets', 'Chevet Gursken (IKEA)', 39, 30, { short: 'Gursken', m: 'cab', cab: { H: 67, leg: 14, rows: [['o', 26], ['t', 16]] } }),
    F('olderdalen-ch', 'Chevets', 'Chevet Olderdalen (IKEA)', 47, 43, { short: 'Olderdalen', m: 'cab', cab: { H: 80, leg: 14, rows: [['o', 20], ['p', 30], ['o', 10]] } }),
    F('knarrevik-ch', 'Chevets', 'Chevet Knarrevik (IKEA)', 37, 28, { short: 'Knarrevik', m: 'cab', cab: { H: 45, leg: 0, metal: true, rows: [['o', 1], ['o', 1.3]] } }),
    // Sklum Walia (réf. 226072, vendu aussi par 2) : caisson aux angles arrondis en placage chêne, porte vitrée 37 × 39 à ouverture par pression, étagère, socle 47 × 32 en retrait de 6 cm
    F('walia-ch', 'Chevets', 'Table de chevet Walia 55 × 40, chêne et verre (Sklum)', 55, 40, { short: 'Walia', m: 'walia', ref: 'H 48 · porte vitrée 37 × 39 · étagère intérieure · socle en retrait 47 × 32 × 6' }),
    F('paxk50', 'Rangement', 'PAX caisson 50 × 58 avec porte (IKEA)', 50, 60, { short: 'PAX 50', m: 'paxk', ref: 'caisson 201 ou 236 cm · aménagement KOMPLEMENT au choix · porte qui s\'ouvre en 3D' }),
    F('paxk75', 'Rangement', 'PAX caisson 75 × 58, ouvert (IKEA)', 75, 60, { short: 'PAX 75', m: 'paxk', ref: 'caisson 201 ou 236 cm · sans porte battante (portes coulissantes ou ouvert)' }),
    F('pax150', 'Rangement', 'PAX 150 × 66 : 2 caissons 75 et portes coulissantes (IKEA)', 150, 66, { short: 'PAX 150 coulissantes', m: 'pax150', ref: '2 caissons PAX 75 × 58 · paire de portes coulissantes 150 (8 cm de rails) · aménagement au choix pour chaque caisson · portes qui coulissent en 3D' }),
    F('last-a80', 'Rangement', 'LASTARE armoire 80 × 62 × 201, 2 portes (IKEA)', 80, 62, { short: 'LASTARE armoire 80', m: 'lastare', H: 200, ty: 'portes', am: 'penderie', ref: 'largeur 40, 60 ou 80 · profondeur 42 ou 62 · hauteur 101 ou 201 · surmeuble 36 cm · aménagement ALTARLIDEN au choix' }),
    F('last-p80', 'Rangement', 'LASTARE structure avec portes 80 × 42 × 201 (IKEA)', 80, 42, { short: 'LASTARE portes 80', m: 'lastare', H: 200, ty: 'portes', am: 'etageres', ref: 'largeur 40, 60 ou 80 · profondeur 42 ou 62 · aménagement ALTARLIDEN au choix' }),
    F('last-p40', 'Rangement', 'LASTARE structure avec porte 40 × 42 × 201 (IKEA)', 40, 42, { short: 'LASTARE porte 40', m: 'lastare', H: 200, ty: 'portes', am: 'etageres', ref: 'largeur 40, 60 ou 80 · profondeur 42 ou 62 · aménagement ALTARLIDEN au choix' }),
    F('last-o80', 'Rangement', 'LASTARE structure ouverte 80 × 42 × 201 (IKEA)', 80, 42, { short: 'LASTARE ouvert 80', m: 'lastare', H: 200, ty: 'ouvert', am: 'etageres', ref: 'sans portes · tablettes, tringle ou corbeilles ALTARLIDEN' }),
    F('last-b80', 'Rangement', 'LASTARE bas avec portes 80 × 42 × 101 (IKEA)', 80, 42, { short: 'LASTARE bas 80', m: 'lastare', H: 100, ty: 'portes', am: 'etageres', ref: 'largeur 40, 60 ou 80 · tablette ou corbeilles' }),
    F('last-c40', 'Rangement', 'LASTARE commode 4 tiroirs 40 × 42 × 100 (IKEA)', 40, 42, { short: 'LASTARE commode 40', m: 'lastare', H: 100, ty: 'tiroirs', ref: 'aussi en 60 et 80 de large · poignées au choix' }),
    F('last-c60', 'Rangement', 'LASTARE commode 4 tiroirs 60 × 42 × 100 (IKEA)', 60, 42, { short: 'LASTARE commode 60', m: 'lastare', H: 100, ty: 'tiroirs', ref: 'aussi en 40 et 80 de large · poignées au choix' }),
    F('last-c80', 'Rangement', 'LASTARE commode 4 tiroirs 80 × 42 × 100 (IKEA)', 80, 42, { short: 'LASTARE commode 80', m: 'lastare', H: 100, ty: 'tiroirs', ref: 'aussi en 40 et 60 de large · poignées au choix' }),
    F('last-combo', 'Rangement', 'LASTARE commode 4 tiroirs + étagère ouverte 100 × 42 × 100 (IKEA)', 100, 42, { short: 'LASTARE commode + étagère', m: 'lastcombo', ref: 'commode 60 + structure ouverte 40 · largeurs, côté, aménagement et poignées au choix' }),
    F('last-banc', 'Rangement', 'LASTARE banc 90 × 42 × 48 (IKEA)', 90, 42, { short: 'LASTARE banc', m: 'lastbanc', ref: 'banc, petit bureau d\'enfant ou rangement en dessous' }),
    F('last-table', 'Rangement', 'LASTARE table 100 × 42 × 74 (IKEA)', 100, 42, { short: 'LASTARE table', m: 'lasttable', ref: 'bureau, table de loisirs créatifs ou coiffeuse' }),
    F('pax150b', 'Rangement', 'PAX 150 × 60 : caissons 100 + 50 et 3 portes battantes (IKEA)', 150, 60, { short: 'PAX 150 battantes', m: 'pax150b', ref: 'caissons PAX 100 et 50 × 58 · 3 portes de 49,5 cm · aménagement au choix pour chaque caisson · portes qui s\'ouvrent en 3D' }),
    F('paxk100', 'Rangement', 'PAX caisson 100 × 58 avec 2 portes (IKEA)', 100, 60, { short: 'PAX 100', m: 'paxk', ref: 'caisson 201 ou 236 cm · aménagement KOMPLEMENT au choix · portes qui s\'ouvrent en 3D' }),
    F('pax50', 'Rangement', 'Armoire 50 (type Pax)', 50, 58), F('pax100', 'Rangement', 'Armoire 100 (type Pax)', 100, 58), F('pax150', 'Rangement', 'Armoire 150 (type Pax)', 150, 58),
    F('pax200', 'Rangement', 'Dressing 200 (type Pax)', 200, 58), F('dressingL', 'Rangement', 'Dressing d\'angle', 150, 150, { shape: 'L', t: 58 }),
    // IKEA BRIMNES coiffeuse 70 × 42 × 77 cm (réf. 702.904.59) : tiroir à gauche, couvercle rabattable à droite qui cache un miroir et des casiers (77 → 109 cm ouvert)
    F('brimnes-coif', 'Rangement', 'Coiffeuse BRIMNES 70 × 42 (IKEA)', 70, 42, { short: 'Coiffeuse', m: 'brimcoif', ref: 'H 77 (109 miroir relevé) · passage des jambes 65 cm · tiroir et casiers' }),
    F('commode3', 'Rangement', 'Commode 3 tiroirs (type Malm)', 80, 48, { m: 'cab', cab: { H: 78, leg: 2, socle: true, rows: [['t', 1], ['t', 1], ['t', 1]] } }), F('commode6', 'Rangement', 'Commode 6 tiroirs (type Malm)', 160, 48, { m: 'cab', cab: { H: 78, leg: 2, socle: true, cols: [{ rows: [['t', 1], ['t', 1], ['t', 1]] }, { rows: [['t', 1], ['t', 1], ['t', 1]] }] } }), F('hemnes8', 'Rangement', 'Commode 8 tiroirs (type Hemnes)', 160, 50, { m: 'cab', cab: { H: 131, leg: 10, rows: null, cols: [{ rows: [['t', 1], ['t', 1], ['t', 1], ['t', 0.7]] }, { rows: [['t', 1], ['t', 1], ['t', 1], ['t', 0.7]] }] } }),
    // rangements vendus sur conforama.fr (cotes de la fiche, code article en référence)
    F('cf-colonne', 'Rangement', 'Étagère colonne 4 niches, tiroir et porte (Conforama)', 30, 24, { short: 'Colonne', m: 'cab', cab: { H: 158, leg: 2, socle: true, rows: [['o', 23], ['t', 9], ['o', 30.5], ['p', 29], ['o', 29], ['o', 29]] }, ref: 'conforama.fr · code S78627361' }),
    F('cf-enfant8', 'Rangement', 'Rangement enfant 8 compartiments (Conforama)', 104, 29, { short: 'Rangement 8 cases', m: 'cab', cab: { H: 101.5, blocks: [{ h: 91, cols: [{ f: 28, rows: [['o', 1], ['o', 1], ['o', 1]] }, { f: 43, rows: [['o', 1], ['o', 1]] }, { f: 28, rows: [['o', 1], ['o', 1], ['o', 1]] }] }, { h: 10.5, cols: [{ rows: [['o', 1]] }] }] }, ref: 'conforama.fr · code B75068399' }),
    F('cf-armoire3', 'Rangement', 'Meuble 3 portes 60 × 90 (Conforama)', 60, 29.5, { short: 'Meuble 3 portes', m: 'cab', cab: { H: 90, leg: 2, socle: true, rows: [['p', 1], ['p', 1], ['p', 1]] }, ref: 'conforama.fr · code J45696588' }),
    F('besta', 'Rangement', 'Meuble TV Bestå 180 × 42 (IKEA)', 180, 42, { short: 'Bestå', m: 'besta', ref: 'H 39 · 3 façades de 60 cm, ouverture par pression' }),
    // miroirs muraux (cotes IKEA ; ronds génériques) : hauteur de pose et sens réglables dans la fiche
    // miroirs muraux génériques : carrés, rectangulaires (debout ou couchés), ronds ; largeur dans Dimensions, hauteur dans la fiche
    // amazon.fr : miroir de maquillage LED 58 × 46 × 2 cm, cadre blanc, bande LED 3 couleurs réglable, loupe x10, ports USB et USB-C, pied de 12 cm ou fixation murale
    F('mirled', 'Miroirs', 'Miroir de maquillage LED 58 × 46, posé sur son pied (blanc)', 58, 12, { short: 'Miroir LED', m: 'mirled', put: true, lum: { lm: 600 }, ref: '58 × 46 × 2 cm · pied 12 cm · LED 3 couleurs à intensité réglable · loupe x10 · USB et USB-C' }),
    F('mirled-mur', 'Miroirs', 'Miroir de maquillage LED 58 × 46, fixé au mur (blanc)', 58, 2, { short: 'Miroir LED', m: 'mirled', mur: true, ceil: true, az0: 150, wlz: [230, 230], lum: { lm: 600 }, ref: '58 × 46 × 2 cm · LED 3 couleurs à intensité réglable · loupe x10 · USB et USB-C' }),
    F('mircar50', 'Miroirs', 'Miroir carré 50 × 50', 50, 3, { short: 'Miroir carré', m: 'mir', mi: { H: 50, shape: 'rect', fr: 20 } }),
    F('mircar60', 'Miroirs', 'Miroir carré 60 × 60', 60, 3, { short: 'Miroir carré', m: 'mir', mi: { H: 60, shape: 'rect', fr: 20 } }),
    F('mircar70', 'Miroirs', 'Miroir carré 70 × 70', 70, 3, { short: 'Miroir carré', m: 'mir', mi: { H: 70, shape: 'rect', fr: 20 } }),
    F('mirrect4060', 'Miroirs', 'Miroir rectangulaire 40 × 60', 40, 3, { short: 'Miroir', m: 'mir', mi: { H: 60, shape: 'rect', fr: 20 } }),
    F('mirrect5070', 'Miroirs', 'Miroir rectangulaire 50 × 70', 50, 3, { short: 'Miroir', m: 'mir', mi: { H: 70, shape: 'rect', fr: 20 } }),
    F('mirrect6080', 'Miroirs', 'Miroir rectangulaire 60 × 80', 60, 3, { short: 'Miroir', m: 'mir', mi: { H: 80, shape: 'rect', fr: 20 } }),
    F('mirrect6090', 'Miroirs', 'Miroir rectangulaire 60 × 90', 60, 3, { short: 'Miroir', m: 'mir', mi: { H: 90, shape: 'rect', fr: 20 } }),
    F('mirrect50150', 'Miroirs', 'Miroir rectangulaire 50 × 150 (en pied)', 50, 3, { short: 'Miroir en pied', m: 'mir', mi: { H: 150, shape: 'rect', fr: 20 } }),
    F('mirond50', 'Miroirs', 'Miroir rond Ø 50', 50, 3, { short: 'Miroir rond', m: 'mir', mi: { H: 50, shape: 'round', fr: 15 } }),
    F('mirond60', 'Miroirs', 'Miroir rond Ø 60', 60, 3, { short: 'Miroir rond', m: 'mir', mi: { H: 60, shape: 'round', fr: 15 } }),
    F('mirond70', 'Miroirs', 'Miroir rond Ø 70', 70, 3, { short: 'Miroir rond', m: 'mir', mi: { H: 70, shape: 'round', fr: 15 } }),
    F('mirond80', 'Miroirs', 'Miroir rond Ø 80', 80, 3, { short: 'Miroir rond', m: 'mir', mi: { H: 80, shape: 'round', fr: 15 } }),
    F('nissedal40', 'Miroirs', 'Miroir Nissedal 40 × 150 (IKEA)', 40, 3, { short: 'Nissedal', m: 'mir', mi: { H: 150, shape: 'rect', fr: 30 } }),
    F('nissedal65', 'Miroirs', 'Miroir Nissedal 65 × 150 (IKEA)', 65, 3, { short: 'Nissedal', m: 'mir', mi: { H: 150, shape: 'rect', fr: 30 } }),
    F('nissedal65c', 'Miroirs', 'Miroir Nissedal 65 × 65 (IKEA)', 65, 3, { short: 'Nissedal', m: 'mir', mi: { H: 65, shape: 'rect', fr: 30 } }),
    F('lindbyn60', 'Miroirs', 'Miroir Lindbyn 60 × 120, angles arrondis (IKEA)', 60, 3, { short: 'Lindbyn', m: 'mir', mi: { H: 120, shape: 'rrect', r: 90, fr: 10 } }),
    F('lindbyn40', 'Miroirs', 'Miroir Lindbyn 40 × 130, bouts ronds (IKEA)', 40, 3, { short: 'Lindbyn', m: 'mir', mi: { H: 130, shape: 'pill', fr: 10 } }),
    F('larbro', 'Miroirs', 'Miroir Lärbro 48 × 120 (IKEA)', 48, 3, { short: 'Lärbro', m: 'mir', mi: { H: 120, shape: 'rect', fr: 35 } }),
    // suspension LED cuivre (étiquette Braun, mod. 4012248400685) : 3 abat-jour Ø 16 alignés sur 72 cm, 2 m au plus du plafond au bas des abat-jour (Comfort Lift)
    F('susp3cuivre', 'Luminaires', 'Suspension LED 3 lumières cuivre 72 × 16', 72, 16, { short: 'Suspension', m: 'pendel3', ceil: true, lum: { lm: 1200 }, ref: 'mod. 4012248400685 · Ø 16 · 2 m au plus · hauteur réglable' }),
    // luminaire.fr : applique Lindby Cassian (réf. 9624507), plafonniers Boho beige/jute (réf. 10059317) et Rondo blanc TK Lighting (réf. 9050289) ; ampoules non fournies
    // ikea.com : applique MUSIK 202.174.85, barre chromée 60 × 3,7 × 7,7 cm à 4 douilles E14 (ampoules globe non fournies), IP21, installation fixe
    F('musik', 'Luminaires', 'Applique IKEA MUSIK 60 cm chromé, 4 ampoules, horizontale', 60, 12.5, { short: 'Applique MUSIK', m: 'musik', ceil: true, az0: 200, wlz: [25, 25], lum: { lm: 1880 }, ref: '60 × 3,7 × 7,7 cm · 4 × E14 globe opalin (non fournies) · IP21 · installation fixe' }),
    F('musik-v', 'Luminaires', 'Applique IKEA MUSIK 60 cm chromé, 4 ampoules, verticale', 6, 12.5, { short: 'Applique MUSIK', m: 'musik', ori: 'v', ceil: true, az0: 160, wlz: [300, 300], lum: { lm: 1880 }, ref: '60 × 3,7 × 7,7 cm · 4 × E14 globe opalin (non fournies) · IP21 · installation fixe' }),
    F('cassian', 'Luminaires', 'Applique Lindby Cassian 32 cm, plâtre blanc', 32, 12, { short: 'Applique', m: 'cassian', ceil: true, lum: { lm: 470 }, ref: 'H 13 · P 12 · E14 · éclaire vers le haut et le bas · hauteur réglable' }),
    // amazon.fr : applique Lightess (lampe de chevet murale) : platine ronde Ø 12, bras pivotant, douille dorée sur un abat-jour en lin Ø 12, saillie 16 cm ; variateur sur la platine
    F('lightess', 'Luminaires', 'Applique de chevet Lightess, lin et métal doré', 12, 16, { short: 'Applique', m: 'lightess', ceil: true, az0: 130, wlz: [64, 147], lum: { lm: 470 }, ref: 'Platine Ø 12 · abat-jour lin Ø 12 × 12 · saillie 16 cm · E27 40 W max · variateur' }),
    F('boho', 'Luminaires', 'Plafonnier Boho beige/jute Ø 80', 80, 80, { short: 'Plafonnier', m: 'boho', ceil: true, lum: { lm: 1055 }, ref: 'H 28 · tissu et jute · E27 · Ø 40 ou 60 dans la fiche' }),
    F('stefania', 'Luminaires', 'Plafonnier Lindby Stefania 3 lampes Ø 46, noir/or', 46, 46, { short: 'Plafonnier', m: 'stefania', ceil: true, lum: { lm: 1410 }, ref: 'luminaire.fr 9621465 · H 9,5 · métal et verre blanc · 3 × E14 · 5 ou 6 lampes dans la fiche' }),
    // lampes de chevet (à poser sur un chevet, une commode, un bureau…) : cotes IKEA (ÅRSTID, LAMPAN, NYMÅNE) et La Redoute (AGATHILDA)
    F('arstid', 'Luminaires', 'Lampe de chevet ÅRSTID, abat-jour blanc (IKEA)', 22, 22, { short: 'ÅRSTID', m: 'lampe', lp: 'arstid', put: true, lum: { lm: 806 }, ref: 'H 55 · abat-jour Ø 22 · pied Ø 15 · E27' }),
    F('lampan', 'Luminaires', 'Lampe de chevet LAMPAN blanche (IKEA)', 19, 19, { short: 'LAMPAN', m: 'lampe', lp: 'lampan', put: true, lum: { lm: 250 }, ref: 'H 29 · abat-jour Ø 19 · pied Ø 13 · E14' }),
    F('nymane', 'Luminaires', 'Lampe de chevet NYMÅNE blanche (IKEA)', 24, 24, { short: 'NYMÅNE', m: 'lampe', lp: 'nymane', put: true, lum: { lm: 806 }, ref: 'H 33 · Ø 24 · pied Ø 18 · verre dépoli dessus et dessous' }),
    F('agathilda', 'Luminaires', 'Lampe champignon AGATHILDA, opaline et marbre (La Redoute)', 22.3, 22.3, { short: 'AGATHILDA', m: 'lampe', lp: 'agathilda', put: true, lum: { lm: 450 }, ref: 'H 27 · chapeau Ø 22,3 × 12,8 · pied Ø 6,9 · G9' }),
    // luminaire.fr réf. 9050028 : Rondo beige Ø 45 × 13, métal et textile, liseré caramel en haut et en bas, diffuseur blanc, 4 × E27 (15 W LED max)
    // plantes (silhouettes simplifiées, à l'échelle) ; les petites se posent sur un meuble
    F('euphorbe', 'Plantes', 'Euphorbe trigona (cactus cathédrale), pot crème', 55, 55, { short: 'Euphorbe', m: 'plante', pl: 'euphorbe', ph: 190, phs: [120, 160, 190, 220], pot: 'creme', ref: 'colonnes à 3 arêtes, petites feuilles · pot céramique crème Ø 30 · hauteur au choix' }),
    F('monstera', 'Plantes', 'Monstera deliciosa', 90, 90, { short: 'Monstera', m: 'plante', pl: 'monstera', ph: 110, phs: [70, 110, 150], pot: 'blanc', ref: 'grandes feuilles percées · pot Ø 28' }),
    F('ficus-lyrata', 'Plantes', 'Ficus lyrata (figuier lyre)', 70, 70, { short: 'Ficus', m: 'plante', pl: 'ficus', ph: 160, phs: [110, 160, 200], pot: 'panier', ref: 'tronc et grandes feuilles en violon · pot Ø 30' }),
    F('sansevieria', 'Plantes', 'Sansevieria (langue de belle-mère)', 35, 35, { short: 'Sansevieria', m: 'plante', pl: 'sansevieria', ph: 70, phs: [40, 70, 100], pot: 'noir', put: true, ref: 'feuilles en lame dressées · pot Ø 20' }),
    F('zamioculcas', 'Plantes', 'Zamioculcas (plante ZZ)', 55, 55, { short: 'Zamioculcas', m: 'plante', pl: 'zz', ph: 70, phs: [45, 70, 95], pot: 'creme', put: true, ref: 'tiges garnies de folioles brillantes · pot Ø 22' }),
    F('aloe', 'Plantes', 'Aloe vera (plante grasse)', 40, 40, { short: 'Aloe', m: 'plante', pl: 'aloe', ph: 45, phs: [30, 45, 60], pot: 'terre', put: true, ref: 'rosette de feuilles charnues · pot Ø 20' }),
    F('cierge', 'Plantes', 'Cactus cierge à bras (Cereus)', 30, 30, { short: 'Cactus', m: 'plante', pl: 'cierge', ph: 90, phs: [50, 90, 140], pot: 'terre', put: true, ref: 'colonne à côtes et deux bras · pot Ø 18' }),
    F('cactus-boule', 'Plantes', 'Cactus boule (Echinocactus)', 25, 25, { short: 'Cactus', m: 'plante', pl: 'boule', ph: 25, phs: [18, 25, 35], pot: 'terre', put: true, ref: 'boule à côtes, couronne dorée · pot Ø 21' }),
    F('crassula', 'Plantes', 'Crassula ovata (arbre de jade, plante grasse)', 35, 35, { short: 'Crassula', m: 'plante', pl: 'crassula', ph: 45, phs: [30, 45, 70], pot: 'creme', put: true, ref: 'tronc, branches et feuilles rondes · pot Ø 20' }),
    F('echeveria', 'Plantes', 'Echeveria en coupelle (plante grasse)', 15, 15, { short: 'Echeveria', m: 'plante', pl: 'echeveria', ph: 12, phs: [10, 12], pot: 'blanc', put: true, ref: 'rosette bleutée · coupelle Ø 14' }),
    F('haworthia', 'Plantes', 'Haworthia (petite plante grasse)', 12, 12, { short: 'Haworthia', m: 'plante', pl: 'haworthia', ph: 15, phs: [12, 15], pot: 'blanc', put: true, ref: 'petite rosette pointue · pot Ø 9' }),
    // plafonnier LED « 5 têtes » en feuilles (Amazon, captures envoyées) : Ø 58 × H 8, fer forgé blanc et acrylique, 3000/4000/6000 K ; chaque tête = deux feuilles ajourées
    F('fleur5', 'Luminaires', 'Plafonnier LED feuilles, 5 têtes, blanc (Ø 58)', 58, 58, { short: 'Plafonnier', m: 'fleur5', ceil: true, lum: { lm: 4500, k: 4000 }, ref: 'Ø 58 × H 8 · fer forgé blanc et acrylique · LED 3000, 4000 ou 6000 K' }),
    F('rondo-beige', 'Luminaires', 'Plafonnier Rondo beige Ø 45 (TK Lighting)', 45, 45, { short: 'Plafonnier', m: 'rondo', rc: { fab: '#dbc8a6', trim: '#ad8155', dif: '#f6f2ea' }, ceil: true, lum: { lm: 1880 }, ref: 'H 13 · tissu beige, liseré caramel, diffuseur blanc · 4 × E27 · Ø 45, 60 ou 80 dans la fiche' }),
    /* spots génériques (pas de marque) : cotes et perçages courants ; lumière dirigée vers le bas dans la visite 3D */
    F('spot-enc', 'Luminaires', 'Spot LED encastré orientable Ø 8,5, blanc', 8.5, 8.5, { short: 'Spot', m: 'spotlum', ceil: true, lum: { lm: 500, k: 3000 }, ref: 'GU10 LED 5 à 6 W · faisceau 36°, orientable · perçage Ø 68 à 75 mm · environ 7 cm de vide au-dessus du plafond' }),
    F('spot-enc-noir', 'Luminaires', 'Spot LED encastré orientable Ø 8,5, noir', 8.5, 8.5, { short: 'Spot', m: 'spotlum', so: { col: '#262626' }, ceil: true, lum: { lm: 500, k: 3000 }, ref: 'GU10 LED 5 à 6 W · faisceau 36°, orientable · perçage Ø 68 à 75 mm · environ 7 cm de vide au-dessus du plafond' }),
    F('spot-plat', 'Luminaires', 'Spot LED encastré extra-plat Ø 9, blanc', 9, 9, { short: 'Spot plat', m: 'spotlum', so: { a: 0.85 }, ceil: true, lum: { lm: 600, k: 3000 }, ref: 'LED intégrée 6 à 7 W · faisceau large 100° · perçage Ø 75 mm · 3 cm de vide suffisent (sous rampant isolé)' }),
    F('spot-saillie', 'Luminaires', 'Spot LED en saillie, cylindre Ø 8, blanc', 8, 8, { short: 'Spot saillie', m: 'spotlum', so: { sail: 100 }, ceil: true, lum: { lm: 500, k: 3000 }, ref: 'GU10 LED 5 à 6 W · H 10 · vissé sous le plafond, sans perçage' }),
    F('rondo', 'Luminaires', 'Plafonnier Rondo blanc Ø 50 (TK Lighting)', 50, 50, { short: 'Plafonnier', m: 'rondo', ceil: true, lum: { lm: 1600 }, ref: 'H 13 · tissu blanc, diffuseur · E27 · Ø 30 à 80 dans la fiche' }),
    F('table4', 'Tables', 'Table 4 pers. 140 × 78', 140, 78), F('table6', 'Tables', 'Table 6 pers. 180 × 90', 180, 90), F('table8', 'Tables', 'Table 8 pers. 235 × 100', 235, 100),
    // Sklum Treveris : 220 × 95 × 76 cm, 2 rallonges (270 puis 320 cm), plateau 3 cm
    F('treveris-table', 'Tables', 'Table extensible Treveris 220-320 × 95, chêne (Sklum)', 220, 95, { short: 'Treveris', m: 'trevtable', ref: 'H 76 · 2 rallonges de 50 cm · jusqu\'à 12 pers.' }),
    F('tableronde', 'Tables', 'Table ronde Ø 110', 110, 110, { round: true }), F('basse', 'Tables', 'Table basse 90 × 55', 90, 55), F('basseverre', 'Tables', 'Table basse chêne et verre 80 × 80', 80, 80, { short: 'Table basse', m: 'basseverre' }), F('chaise', 'Tables', 'Chaise', 45, 52),
    // songmics.fr, VASAGLE Mazio (LBC125, tissu aspect lin ; LBC126, PU) : chaise haute d'îlot 50 × 51,5 × 95,5 cm, assise à 65,5 cm, hévéa massif, repose-pieds en acier
    F('mazio', 'Tables', 'Chaise haute Mazio, bois et tissu aspect lin (VASAGLE)', 50, 51.5, { short: 'Mazio', m: 'mazio', ref: 'H 95,5 · assise à 65,5 cm (îlot de 91 cm) · coussin 7 cm · repose-pieds acier' }),
    // Sklum Bianca (réf. 181903, vendue aussi par 2 ou 4) : chêne verni, assise ronde rembourrée en bouclé, dossier cintré de 16 cm ; H 76,5 · assise à 51 · pieds en carré de 32 cm
    F('bianca', 'Tables', 'Chaise Bianca, chêne et bouclé (Sklum)', 49, 44, { short: 'Bianca', m: 'bianca', ref: 'H 76,5 · assise à 51 cm · dossier cintré 16 cm · pieds Ø 3,5' }),
    // bureaux IKEA (cotes des fiches produit)
    F('micke105', 'Bureau', 'Bureau Micke 105 × 50 (IKEA)', 105, 50, { short: 'Micke', m: 'desk', dk: { H: 75, top: 20, L: { t: 'panneau' }, R: { t: 'caisson', w: 37, rows: [['o', 1], ['o', 1]] }, drawer: [[0, 1]], back: 45 } }),
    F('micke73', 'Bureau', 'Bureau Micke 73 × 50 (IKEA)', 73, 50, { short: 'Micke', m: 'desk', dk: { H: 75, top: 20, L: { t: 'panneau' }, R: { t: 'panneau' }, drawer: [[0.07, 0.93]], back: 45 } }),
    F('micke142', 'Bureau', 'Bureau Micke 142 × 50 (IKEA)', 142, 50, { short: 'Micke', m: 'desk', dk: { H: 75, top: 20, L: { t: 'panneau' }, R: { t: 'panneau' }, drawer: [[0.52, 0.97]], back: 45 } }),
    F('malm-bur', 'Bureau', 'Bureau Malm 140 × 65 (IKEA)', 140, 65, { short: 'Malm', m: 'desk', dk: { H: 73, top: 30, L: { t: 'panneau' }, R: { t: 'caisson', w: 42, rows: [['o', 1], ['o', 1], ['t', 0.55]] }, back: 30 } }),
    F('lagk140', 'Bureau', 'Bureau Lagkapten / Alex 140 × 60 (IKEA)', 140, 60, { short: 'Lagkapten / Alex', m: 'desk', dk: { H: 73, top: 30, L: { t: 'caisson', w: 36, d: 58, rows: [['t', 1], ['t', 1], ['t', 1], ['t', 1], ['t', 1]] }, R: { t: 'caisson', w: 36, d: 58, rows: [['p', 1]] } } }),
    F('lagk200', 'Bureau', 'Bureau Lagkapten / Alex 200 × 60 (IKEA)', 200, 60, { short: 'Lagkapten / Alex', m: 'desk', dk: { H: 73, top: 30, L: { t: 'caisson', w: 36, d: 58, rows: [['t', 1], ['t', 1], ['t', 1], ['t', 1], ['t', 1]] }, R: { t: 'caisson', w: 36, d: 58, rows: [['p', 1]] } } }),
    F('pahl', 'Bureau', 'Bureau enfant Påhl 96 × 58, réglable (IKEA)', 96, 58, { short: 'Påhl', m: 'desk', dk: { H: 72, Hs: [59, 66, 72], top: 22, L: { t: 'treteau' }, R: { t: 'treteau' } }, ref: 'hauteur 59, 66 ou 72 cm' }),
    // bureaux vendus sur conforama.fr
    F('cf-noah', 'Bureau', 'Bureau Noah pin massif, 2 tiroirs (Conforama)', 110, 54, { short: 'Noah', m: 'desk', dk: { H: 75, top: 25, L: { t: 'pied' }, R: { t: 'pied' }, drawer: [[0.04, 0.49], [0.51, 0.96]] }, ref: 'conforama.fr · code U19176483' }),
    F('cf-bur110', 'Bureau', 'Bureau 110 × 50, 5 tiroirs (Conforama)', 110, 50, { short: 'Bureau 5 tiroirs', m: 'desk', dk: { H: 76, top: 25, L: { t: 'panneau' }, R: { t: 'caisson', w: 40, rows: [['o', 1.2], ['t', 1], ['t', 1], ['t', 1]] }, drawer: [[0.04, 0.96]], back: 30 }, ref: 'conforama.fr · code A42866278' }),
    F('cf-bur90', 'Bureau', 'Bureau 90 × 50 avec étagère (Conforama)', 90, 50, { short: 'Bureau 90', m: 'desk', dk: { H: 74, top: 25, L: { t: 'panneau' }, R: { t: 'caisson', w: 30, rows: [['o', 1], ['o', 1]] } }, ref: 'conforama.fr · code Z49873847' }),
    F('bureau140', 'Bureau', 'Bureau 140 × 65', 140, 65), F('bureau160', 'Bureau', 'Bureau 160 × 80', 160, 80), F('caisson', 'Bureau', 'Caisson', 36, 58), F('fauteuilbur', 'Bureau', 'Fauteuil de bureau', 65, 65, { round: true }),
    F('canape2', 'Salon', 'Canapé 2 places', 180, 90), F('canape3', 'Salon', 'Canapé 3 places', 228, 95), F('angle', 'Salon', 'Canapé d\'angle', 250, 160, { shape: 'L', t: 95 }), F('fauteuil', 'Salon', 'Fauteuil', 68, 82),
    F('piano', 'Salon', 'Piano droit (piano d\'étude)', 150, 60, { short: 'Piano droit', m: 'pianodroit' }), F('pianon', 'Salon', 'Piano numérique', 140, 40, { m: 'pianonum' }), F('banquette', 'Salon', 'Banquette de piano', 57, 33, { m: 'banquette' }),
    F('lindakra', 'Salon', 'Canapé convertible Lindåkra, méridienne à droite', 206, 87, { short: 'Lindåkra', m: 'lindakra', ref: 'couchage 200 × 80 · assise 43' }),
    // BUT Harper : L. 242 × P. 158 × H. 92 cm, méridienne-coffre réversible, couchage 140 × 205
    F('harper', 'Salon', 'Canapé d\'angle convertible Harper 242 × 158 (BUT)', 242, 158, { short: 'Harper', m: 'harper', ref: 'méridienne réversible · couchage 140 × 205 · H 92' }),
    // Sklum Treveris : meuble TV 240 ou 180 × 45 × 45 cm, pieds de 15 cm, chêne
    F('treveris-tv240', 'Salon', 'Meuble TV Treveris 240 × 45, chêne (Sklum)', 240, 45, { short: 'Meuble TV', m: 'trevtv', tv: { doors: 4 }, ref: 'H 45 · pieds 15 cm · 4 portes' }),
    F('treveris-tv180', 'Salon', 'Meuble TV Treveris 180 × 45, chêne (Sklum)', 180, 45, { short: 'Meuble TV', m: 'trevtv', tv: { doors: 3 }, ref: 'H 45 · pieds 15 cm · 3 portes' }),
    // Mobistoxx Kingston : 280 × 33 × 30 cm (gamme 105, 140, 210, 245, 280), abattants push-to-open sur vérins, suspendu ou sur pieds, 10 kg max sur le dessus
    F('kingston', 'Salon', 'Meuble TV Kingston 280 cm, chêne (Mobistoxx)', 280, 33, { short: 'Meuble TV', m: 'kingston', ref: 'H 30 · P 33 · 2 abattants push-to-open · suspendu ou sur pieds' }),
    // Pier Import Arezzo : 280 × 30 × 35 cm, manguier massif, bouts arrondis, 5 portes battantes et étagère fixe derrière, suspendu ou sur pieds, 57 kg
    F('arezzo', 'Salon', 'Meuble TV Arezzo 280 cm, manguier (Pier Import)', 280, 30, { short: 'Meuble TV', m: 'arezzo', ref: 'réf. 30051265 · H 35 · P 30 · 5 abattants · suspendu ou sur pieds' }),
    // téléviseurs 16:9 aux tailles courantes : écran calculé depuis la diagonale, bords fins de 8 mm ; sur pied (posable sur un meuble) ou au mur
    ...[32, 43, 50, 55, 65, 75, 85].map((D) => { const W = D * 2.54 * 0.8716 + 1.6, H = D * 2.54 * 0.4903 + 1.6, r = (x) => Math.round(x * 2) / 2;
      return F('tv' + D, 'Téléviseurs', `Téléviseur ${D}" (${Math.round(D * 2.54)} cm)`, r(W), D <= 43 ? 20 : D <= 55 ? 25 : 30, { short: `TV ${D}"`, m: 'tv', tvd: { D, H: r(H) }, put: true, ref: `écran ${r(W)} × ${r(H)} cm · sur pied ou au mur` }); }),
    F('meublebas', 'Cuisine', 'Meuble bas 60', 60, 60), F('colonne', 'Cuisine', 'Colonne 60', 60, 60), F('frigo', 'Cuisine', 'Réfrigérateur', 60, 65), F('lv', 'Cuisine', 'Lave-vaisselle', 60, 60),
    F('ilot', 'Cuisine', 'Îlot 180 × 90', 180, 90, { noParquet: true }),
    // castorama.fr, gamme Primalight blanc mat (PPSM, poignées en métal brossé, socle de 10 cm) : bas 40 avec plan 19 mm, haut 60, sous-évier 80
    F('prima-bas40', 'Cuisine', 'Meuble bas Primalight 40, 1 tiroir + 1 porte, avec plan (Castorama)', 40, 58.6, { short: 'Bas 40', m: 'prima', pr: 'bas40', ref: 'H 87,9 · P 58,6 · plan de travail mélaminé 19 mm · 1 étagère' }),
    F('prima-evier80', 'Cuisine', 'Meuble sous-évier Primalight 80, 2 portes (Castorama)', 80, 57, { short: 'Sous-évier 80', m: 'prima', pr: 'evier80', ref: 'H 86 sans plan · P 57 · 1 étagère · reçoit un évier à poser de 80' }),
    F('prima-haut60', 'Cuisine', 'Meuble haut Primalight 60, 1 porte (Castorama)', 60, 34.6, { short: 'Haut 60', m: 'prima', pr: 'haut60', ceil: true, ref: 'H 60 · P 34,6 · à fixer au mur, hauteur de pose réglable' }),
    // leroymerlin.fr : évier Primagran Riga 80 XXL en granit, 78 × 50, bac 74 × 39 × 20, à poser sur un meuble de 80 (découpe 76 × 48)
    F('valberg238', 'Cuisine', 'Congélateur armoire Valberg UF 238 E W625C, 238 L', 59.5, 63.2, { short: 'Congélateur Valberg', m: 'valberg', ref: '172,2 × 59,5 × 63,2 cm · froid ventilé, dégivrage automatique · porte réversible' }),
    F('haun518', 'Cuisine', 'Congélateur encastrable Haier UP 55 Série 6, 200 L (HAUN518EW)', 54, 54.5, { short: 'Congélateur Haier', m: 'haier', ref: '54 × 54,5 × 176,9 cm · Total No Frost · 9 tiroirs transparents · porte réversible' }),
    F('riga80', 'Cuisine', 'Évier granit Primagran Riga 78 × 50, 1 bac (à poser sur meuble 80)', 78, 50, { short: 'Évier Riga', m: 'riga', put: true, ref: 'bac 74 × 39 × 20 cm · granit · bonde Ø 90 · se pose sur le sous-évier 80' }),
    // meubles vasque suspendus (cotes type Godmorgon : caisson 47 cm de profondeur, plan vasque 49 cm, dessus à 86 cm)
    F('vasque60', 'Meubles vasque', 'Meuble vasque 60 (type Godmorgon)', 63, 49, { m: 'vasque' }), F('vasque', 'Meubles vasque', 'Meuble vasque 80 (type Godmorgon)', 83, 49, { m: 'vasque' }),
    F('vasque100', 'Meubles vasque', 'Meuble vasque 100 (type Godmorgon)', 103, 49, { m: 'vasque' }), F('vasque120', 'Meubles vasque', 'Meuble vasque 120 (type Godmorgon)', 123, 49, { m: 'vasque' }),
    F('vasque120d', 'Meubles vasque', 'Meuble double vasque 120 (type Godmorgon)', 123, 49, { m: 'vasque2' }), F('vasque140d', 'Meubles vasque', 'Meuble double vasque 140 (type Godmorgon)', 143, 49, { m: 'vasque2' }),
    F('vasqueG100', 'Meubles vasque', 'Vasque à gauche 100 (type Tolken)', 102, 49, { m: 'vasqueG' }), F('vasqueD100', 'Meubles vasque', 'Vasque à droite 100 (type Tolken)', 102, 49, { m: 'vasqueD' }),
    F('vasqueG120', 'Meubles vasque', 'Vasque à gauche 120', 122, 49, { m: 'vasqueG' }), F('vasqueD120', 'Meubles vasque', 'Vasque à droite 120', 122, 49, { m: 'vasqueD' }),
    // Cedam Soho 120 : L. 120 × P. 46 cm, 2 tiroirs (un petit en haut, un grand en bas), dessus à 90 cm (pose conseillée par Cedam)
    F('soho120c', 'Meubles vasque', 'Cedam Soho 120 · vasque centrée', 120, 46, { short: 'Soho 120', m: 'soho', so: 'c', ref: SOHO_REF }),
    F('soho120g', 'Meubles vasque', 'Cedam Soho 120 · vasque à gauche', 120, 46, { short: 'Soho 120 G', m: 'soho', so: 'g', ref: SOHO_REF }),
    F('soho120d', 'Meubles vasque', 'Cedam Soho 120 · vasque à droite', 120, 46, { short: 'Soho 120 D', m: 'soho', so: 'd', ref: SOHO_REF }),
    F('soho120l', 'Meubles vasque', 'Cedam Soho 120 · vasque large', 120, 46, { short: 'Soho 120 large', m: 'soho', so: 'l', ref: SOHO_REF }),
    F('miroir60', 'Meubles vasque', 'Armoire de toilette 60 (type Godmorgon)', 60, 14, { m: 'miroir' }), F('miroir80', 'Meubles vasque', 'Armoire de toilette 80 (type Godmorgon)', 80, 14, { m: 'miroir' }),
    F('colonnesdb', 'Meubles vasque', 'Colonne 40 (type Godmorgon)', 40, 32, { m: 'colonnesdb' }),
    F('baignoire', 'Salle de bain', 'Baignoire 170 × 70', 170, 70, { noParquet: true }), F('douche90', 'Salle de bain', 'Douche 90 × 90', 90, 90, { noParquet: true }), F('douche120', 'Salle de bain', 'Douche 120 × 90', 120, 90, { noParquet: true }),
    F('douche120it', 'Salle de bain', 'Douche à l\'italienne 120 × 90 · vitre 70', 120, 90, { short: 'Douche 120 × 90', m: 'walkin', wi: { glass: 70 }, noParquet: true, ref: 'receveur encastré à fleur du carrelage · vitre fixe 2 m' }),
    F('douche120rec', 'Salle de bain', 'Receveur de douche encastré 120 × 90 (sans vitre)', 120, 90, { short: 'Receveur 120 × 90', m: 'walkin', wi: { glass: 0 }, noParquet: true, ref: 'à fleur du carrelage · taille réglable' }),
    F('vitre-douche', 'Salle de bain', 'Vitre de douche fixe 70 × 200', 70, 3, { short: 'Vitre', m: 'vitre', ref: 'verre 8 mm · longueur réglable' }),
    F('bristol80', 'Salle de bain', 'Paroi de douche fixe Bristol 80 × 195, verre 8 mm (Sklum)', 80, 3, { short: 'Paroi Bristol', m: 'vitre', vg: { H: 1950, prof: 25, bar: 19, sizes: [80, 90, 100, 120], bars: [60, 80, 90, 100, 120], bar0: 90 }, ref: 'verre trempé 8 mm anticalcaire · profilé mural et barre 1,9 × 1,9 cm (120 cm max)' }),
    F('neo170', 'Salle de bain', 'Baignoire bain-douche Néo 170 × 90, pare-bain et marchepied (Jacob Delafon)', 169, 90, { short: 'Baignoire Néo', m: 'neo', noParquet: true, ref: 'asymétrique 90 / 70 cm · H 48,5 cm · pare-bain 2 volets 111,5 × 140 · marchepied bois' }),
    F('v15-mur', 'Salon', 'Aspirateur sans fil Dyson V15 Detect Absolute sur sa station murale', 25, 26.6, { short: 'Dyson V15 (mur)', m: 'v15', dock: 'mur', ref: '126 × 25 × 26,6 cm · station murale de charge livrée avec · brosse au sol' }),
    F('v15-sol', 'Salon', 'Aspirateur sans fil Dyson V15 Detect Absolute sur Floor Dok Multi', 27, 33.5, { short: 'Dyson V15 (Floor Dok)', m: 'v15', dock: 'sol', ref: 'Floor Dok Multi 105 × 13,5 × 33,5 cm (vendu à part) · socle lesté, mât alu, 5 accessoires' }),
    F('dz30', 'Salon', 'Aspirateur balai sans fil Dreame Z30 sur son socle', 28, 32, { short: 'Dreame Z30', m: 'dz30', ref: '110,6 × 25,6 × 25,6 cm · noir · socle au sol qui range les accessoires (cotes du socle estimées)' }),
    F('romop', 'Salon', 'Robot aspirateur laveur DJI Romo P et sa station', 42.5, 45.3, { short: 'DJI Romo P', m: 'romo', ref: 'station 42,5 × 45,3 × 44 cm, transparente · robot Ø 35,1 cm, 9,8 cm de haut' }),
    F('romop-robot', 'Salon', 'Robot DJI Romo P seul (hors station)', 35.1, 35.1, { short: 'Robot Romo P', m: 'romobot', round: true, ref: 'Ø 35,1 cm · 9,8 cm de haut : vérifiez le passage sous les meubles' }),
    F('vileda-set', 'Salle de bain', 'Seau essoreur Vileda UltraMax Power avec son balai plat (≈ 40 × 29 × 30)', 40, 29, { short: 'Seau + balai Vileda', m: 'vseau', ref: 'seau 10 L à essoreur PowerPress · balai plat 34 cm, manche 3 parties ≈ 130 cm · cotes du seau relevées sur les fiches revendeurs' }),
    F('vileda-balai', 'Salle de bain', 'Balai plat Vileda UltraMax 34 cm, rangé debout contre le mur', 34, 15, { short: 'Balai Vileda', m: 'vbalai', ref: 'tête 34 cm, housse microfibre 2 en 1 · manche 3 parties ≈ 130 cm' }),
    F('trep', 'Salle de bain', 'Table à repasser 158 × 45 cm avec repose-fer', 158, 45, { short: 'Table à repasser', m: 'trep', ref: 'plateau ≈ 120 × 42 cm · repose-fer à grille · pieds en X à patins · hauteur réglable (95 cm sur la photo)' }),
    F('pana150', 'Salle de bain', 'Panier à linge bambou PANA ECO 150 L, 2 compartiments (60 × 40 × 63)', 60, 40, { short: 'Panier bambou 150 L', m: 'pana', H: 630, ref: 'bambou, sac en tissu amovible à 2 compartiments · couvercle · poignées en corde' }),
    F('pana104', 'Salle de bain', 'Panier à linge bambou PANA ECO 104 L (52 × 32 × 63)', 52, 32, { short: 'Panier bambou 104 L', m: 'pana', H: 630, ref: 'bambou, sac en tissu amovible · couvercle · poignées en corde' }),
    F('pana72', 'Salle de bain', 'Panier à linge bambou PANA ECO 72 L (40 × 30 × 60)', 40, 30, { short: 'Panier bambou 72 L', m: 'pana', H: 600, ref: 'bambou, sac en tissu amovible · couvercle · poignées en corde' }),
    F('panierlinge', 'Salle de bain', 'Panier à linge pliable sur roulettes, 60 L', 40, 31, { short: 'Panier à linge', m: 'panierl', ref: '40 × 31 × 50 cm · parois ajourées · 2 poignées · 4 roulettes à frein' }),
    F('retract4', 'Salle de bain', 'Étendoir rétractable mural 4 fils, jusqu\'à 3,2 m (Wakects)', 28, 250, { short: 'Étendoir rétractable', m: 'retract', ceil: true, az0: 180, ref: 'boîtier 28 × 6,2 × 5 cm, barre 27,5 cm · réglez la profondeur sur la distance jusqu\'au mur d\'en face' }),
    F('etendoir100', 'Salle de bain', 'Étendoir mural rabattable 100 cm, 6 m de séchage (KROMS)', 100, 50, { short: 'Étendoir mural 100', m: 'etendoir', ceil: true, az0: 170, ref: 'aluminium thermolaqué · 6 barres · replié 100 × 10,5 cm, ouvert 50 cm' }),
    F('etendoir80', 'Salle de bain', 'Étendoir mural rabattable 80 cm (KROMS)', 80, 50, { short: 'Étendoir mural 80', m: 'etendoir', ceil: true, az0: 170, ref: 'aluminium thermolaqué · 6 barres · replié 80 × 10,5 cm, ouvert 50 cm' }),
    F('bosch-s4', 'Salle de bain', 'Lave-linge Bosch Série 4, 9 kg (WGG04409FR)', 59.8, 63.2, { short: 'Lave-linge Bosch', m: 'washer', ref: '84,8 × 59,8 × 58,8 cm (63,2 hublot compris) · hublot 32 cm · kit de superposition' }),
    F('aeg-9000', 'Salle de bain', 'Sèche-linge AEG Série 9000, pompe à chaleur 9 kg', 59.6, 66.3, { short: 'Sèche-linge AEG', m: 'dryer', put: true, ref: '85 × 59,6 × 66,3 cm porte comprise · bandeau et hublot noirs · se pose sur le lave-linge' }),
    F('lavelinge', 'Salle de bain', 'Lave-linge', 60, 60), F('sechelinge', 'Salle de bain', 'Sèche-linge', 60, 60), F('colonnelavage', 'Salle de bain', 'Lave-linge + sèche-linge superposés', 60, 60, { m: 'colonnelavage' }),
    F('secheserv', 'Salle de bain', 'Sèche-serviettes 50', 50, 10, { m: 'secheserv' }),
    // WC (cotes courantes du commerce)
    F('wc', 'WC', 'WC suspendu (cuvette 36 × 54)', 36, 54, { m: 'wcsusp' }), F('wccoffre', 'WC', 'WC suspendu + coffrage du bâti', 60, 74, { m: 'wccoffre' }),
    F('wcposer', 'WC', 'WC à poser (pack avec réservoir)', 37, 66, { m: 'wcposer' }), F('lavemains', 'WC', 'Lave-mains 40', 40, 25, { m: 'lavemains' }),
    // étagères (cotes IKEA)
    F('arrocco', 'Étagères', 'Étagère 5 niveaux 50 × 31 × 183 (Arrocco)', 50, 31, { short: 'Étagère Arrocco', m: 'etag5', ref: 'panneaux 18 mm · 5 cases de 32,9 cm · socle en retrait · blanc ou noir' }),
    F('kallax14', 'Étagères', 'Étagère 1 × 4 (type Kallax)', 41.5, 39, { m: 'kallax', H: 147, grid: [1, 4] }), F('kallax2', 'Étagères', 'Étagère 2 × 2 (type Kallax)', 76.5, 39, { m: 'kallax', H: 77, grid: [2, 2] }),
    F('kallax24', 'Étagères', 'Étagère 2 × 4 (type Kallax)', 76.5, 39, { m: 'kallax', H: 147, grid: [2, 4] }), F('kallax4', 'Étagères', 'Étagère 4 × 4 (type Kallax)', 146.5, 39, { m: 'kallax', H: 147, grid: [4, 4] }),
    // IKEA BILLY (cotes ikea.com) : éléments de 40 ou 80 cm, 28 cm de profondeur (30 avec portes), 106 ou 202 cm de haut, surmeuble de 35 cm ;
    // portes OXBERG 40 × 192 / 40 × 97 / 40 × 35 (pleines, vitrées, pleines/vitrées), tiroir BILLY à roulettes 80 × 28 × 43 ; tout se recompose dans la fiche
    ...[
      ['billy40', 'BILLY 40 × 202 (IKEA)', 28, { h: 202, mods: [{ w: 40 }] }], ['billy', 'BILLY 80 × 202 (IKEA)', 28, { h: 202, mods: [{ w: 80 }] }],
      ['billy80b', 'BILLY 80 × 106 (IKEA)', 28, { h: 106, mods: [{ w: 80 }] }], ['billy120', 'BILLY 120 × 202, 80 + 40 (IKEA)', 28, { h: 202, mods: [{ w: 80 }, { w: 40 }] }],
      ['billy160', 'BILLY 160 × 202, 2 × 80 (IKEA)', 28, { h: 202, mods: [{ w: 80 }, { w: 80 }] }], ['billy200s', 'BILLY 200 × 237 avec surmeubles (IKEA)', 28, { h: 202, top: true, mods: [{ w: 80 }, { w: 40 }, { w: 80 }] }],
      ['billy-tir80', 'BILLY 80 × 202 avec tiroir (IKEA)', 28, { h: 202, mods: [{ w: 80, f: 't' }] }], ['billy-tir80b', 'BILLY 80 × 106 avec tiroir (IKEA)', 28, { h: 106, mods: [{ w: 80, f: 't' }] }],
      ['billy-ox80v', 'BILLY / OXBERG 80 × 202 portes vitrées (IKEA)', 30, { h: 202, mods: [{ w: 80, f: 'v' }] }], ['billy-ox80p', 'BILLY / OXBERG 80 × 202 portes pleines (IKEA)', 30, { h: 202, mods: [{ w: 80, f: 'p' }] }],
      ['billy-ox160m', 'BILLY / OXBERG 160 × 202 portes pleines/vitrées (IKEA)', 30, { h: 202, mods: [{ w: 80, f: 'm' }, { w: 80, f: 'm' }] }],
      ['billy-ox160c', 'BILLY / OXBERG 160 × 202 vitrines aux côtés (IKEA)', 30, { h: 202, mods: [{ w: 40, f: 'v' }, { w: 80 }, { w: 40, f: 'v' }] }],
      ['billy-ox120b', 'BILLY / OXBERG 120 × 202 portes basses (IKEA)', 30, { h: 202, mods: [{ w: 80, f: 'b' }, { w: 40, f: 'b' }] }],
      ['billy-ox240s', 'BILLY / OXBERG 240 × 237 vitrées, surmeubles (IKEA)', 30, { h: 202, top: true, mods: [{ w: 80, f: 'v' }, { w: 80, f: 'b' }, { w: 80, f: 'v' }] }],
    ].map(([id, nm, d, by]) => F(id, 'Étagères', nm, by.mods.reduce((a, m) => a + m.w, 0), d, { short: 'BILLY', m: 'billy', by, ref: `${by.h + (by.top ? 35 : 0)} cm de haut · se recompose dans la fiche` })),
    F('ivar', 'Étagères', 'Étagère 89 × 30 (type Ivar)', 89, 30, { m: 'ivar', H: 179 }), F('ivar50', 'Étagères', 'Étagère 89 × 50 (type Ivar)', 89, 50, { m: 'ivar', H: 179 }),
    // étagères vendues sur conforama.fr
    F('cf-samo', 'Étagères', 'Bibliothèque Samo 9 cases, 5 portes (Conforama)', 89, 29, { short: 'Samo', m: 'cab', cab: { H: 91, cols: [{ rows: [['p', 1], ['o', 1], ['p', 1]] }, { rows: [['o', 1], ['p', 1], ['o', 1]] }, { rows: [['p', 1], ['o', 1], ['p', 1]] }] }, ref: 'conforama.fr · code Q69934345' }),
    F('cf-new', 'Étagères', 'Bibliothèque New 50 × 160, 5 niveaux (Conforama)', 50, 19, { short: 'New', m: 'cab', cab: { H: 160, leg: 3, socle: true, rows: [['o', 1], ['o', 1], ['o', 1], ['o', 1], ['o', 1]] }, ref: 'conforama.fr · code H36523485' }),
    F('cf-soon', 'Étagères', 'Bibliothèque Soon 60 × 216, 5 étagères (Conforama)', 60, 40, { short: 'Soon', m: 'cab', cab: { H: 216, leg: 5, socle: true, rows: [['o', 1], ['o', 1], ['o', 1], ['o', 1], ['o', 1]] }, ref: 'conforama.fr · code W14626456' }),
    F('lack110', 'Étagères', 'Étagère murale 110 (type Lack)', 110, 26, { m: 'murale' }), F('lack30', 'Étagères', 'Étagère murale 30 (type Lack)', 30, 26, { m: 'murale' }),
    // séparateur de pièce Tuenra (Amazon, captures envoyées) : 100 × 30 × 190 cm, colonne de 5 cases ouvertes de 30 cm (28,4 / 53,4 / 28,4 / 28,4 / 28,4 cm), plinthe 15 cm ;
    // remplissage cadres géométriques noirs (3), tubes d'acier noirs (7) ou lattes avec patères et tablette ; chêne clair, bois foncé ou blanc ; colonne à gauche ou à droite
    F('tuenra', 'Étagères', 'Séparateur de pièce Tuenra 100 × 30 × 190', 100, 30, { short: 'Séparateur', m: 'tuenra', ref: 'H 190 · colonne de 5 cases ouvertes · plinthe 15 cm' }),
    // cuisine du bon de commande : caissons 56 cm + façade 2 cm, socle 10 cm, caisson bas 78 cm, plan 3,9 cm (dessus à 91,9 cm)
    F('kfrigo60', 'Cuisine commandée', 'Colonne réfrigérateur intégré 60', 60, 58, { short: 'Frigo', m: 'kcol', k: 'frigo', ref: 'GR201178T1 · niche 178' }),
    F('kfour60', 'Cuisine commandée', 'Colonne four + micro-ondes 60', 60, 58, { short: 'Four', m: 'kcol', k: 'four', ref: 'GR201OM · four 60 + niche 38' }),
    F('kbas120', 'Cuisine commandée', 'Meuble bas 1 tiroir + 2 casseroliers 120', 120, 58, { short: 'Bas 120', m: 'kbas', k: 'tiroirs', ref: 'U12078SZ2 · ×2' }),
    F('kbas90', 'Cuisine commandée', 'Meuble bas 1 tiroir + 2 casseroliers 90', 90, 58, { short: 'Bas 90', m: 'kbas', k: 'tiroirs', ref: 'U9078SZ2' }),
    F('kbas80', 'Cuisine commandée', 'Meuble bas 1 tiroir + 2 casseroliers 80', 80, 58, { short: 'Bas 80', m: 'kbas', k: 'tiroirs', ref: 'U8078SZ2' }),
    F('ksevier90', 'Cuisine commandée', 'Meuble sous-évier 90 (2 portes)', 90, 58, { short: 'Sous-évier 90', m: 'kbas', k: 'evier', ref: 'US9078' }),
    F('kepicier30', 'Cuisine commandée', 'Meuble épicier 30', 30, 58, { short: 'Épicier', m: 'kbas', k: 'plein', ref: 'U3078Z-V' }),
    F('klv60', 'Cuisine commandée', 'Lave-vaisselle intégré 60', 60, 58, { short: 'LV', m: 'kbas', k: 'lv', ref: 'UT6078GV86 + Whirlpool' }),
    F('khaut120', 'Cuisine commandée', 'Meuble haut 120 (2 portes)', 120, 35, { short: 'Haut 120', m: 'khaut', ref: 'O12065 · h 65, posé à 146,5' }),
    F('khotte90', 'Cuisine commandée', 'Hotte cheminée 90', 90, 50, { short: 'Hotte', m: 'khotte', ref: 'Ellux EFTF19X' }),
    F('kplaque80', 'Cuisine commandée', 'Table induction 80', 80, 52, { short: 'Induction', m: 'kplaque', ref: 'Rosières RIF84DCS' }),
    F('kevier100', 'Cuisine commandée', 'Évier 100 × 50, bac à gauche', 100, 50, { short: 'Évier', m: 'kevier', ref: 'Luisina Tam Tam + mitigeur' }), F('kevier100d', 'Cuisine commandée', 'Évier 100 × 50, bac à droite', 100, 50, { short: 'Évier', m: 'kevier', k: 'D', ref: 'Luisina Tam Tam + mitigeur' }),
    F('kpdt205', 'Cuisine commandée', 'Plan de travail 205 × 60', 205, 60, { short: '', m: 'kpdt', ref: 'chêne, ép. 3,9' }),
    F('kpdt220', 'Cuisine commandée', 'Plan de travail 220 × 64', 220, 64, { short: '', m: 'kpdt', ref: 'chêne, ép. 3,9' }),
    F('kpdt313', 'Cuisine commandée', 'Plan de travail 312,6 × 94', 312.6, 94, { short: '', m: 'kpdt', ref: 'chêne, ép. 3,9 · avancée' }),
    F('kjoue61', 'Cuisine commandée', 'Joue 61 × 88', 1.6, 61, { short: '', m: 'kpanneau', z: [0, 880], ref: 'panneau 1,6' }),
    F('kjoue82', 'Cuisine commandée', 'Joue 82 × 88', 1.6, 82, { short: '', m: 'kpanneau', z: [0, 880], ref: 'panneau 1,6' }),
    F('khab135', 'Cuisine commandée', 'Habillage arrière 135 × 78', 135, 1.6, { short: '', m: 'kpanneau', z: [100, 880], ref: 'panneau 1,6' }),
    F('khab180', 'Cuisine commandée', 'Habillage arrière 180 × 78', 180, 1.6, { short: '', m: 'kpanneau', z: [100, 880], ref: 'panneau 1,6' }),
    // ---- studio : supports (cotes fabricant) ----
    F('jaspers', 'Studio · mobilier', 'Stand Jaspers 4D-120B (4 étages)', 130, 70, { short: 'Jaspers 4D-120B', m: 'jaspers', ref: 'h 140 · entre montants 120 · prof. max 70' }),
    F('kallax24h', 'Studio · mobilier', 'Kallax 2 × 4 (couché ou debout)', 146.5, 39, { short: 'Kallax 2 × 4', m: 'kallax', grid: [2, 4], orient: 'h', ref: '147 × 77 × 39 · cases 33,5 × 33,5' }),
    F('please', 'Studio · mobilier', 'Fauteuil Steelcase Please', 66, 64, { short: 'Please', m: 'please', ref: 'assise 42 – 52 · têtière en option' }),
    F('persan', 'Studio · mobilier', 'Tapis persan', 300, 200, { short: 'Tapis persan', m: 'persan', under: true, ref: 'taille réglable dans la fiche' }),
    F('pied', 'Studio · mobilier', 'Pied d\'enceinte (tweeter à hauteur d\'oreille)', 30, 30, { short: 'Pied', m: 'pied', ref: 'plateau 20 × 23 · réglé sur l\'oreille assis' }),
    F('idasen', 'Studio · mobilier', 'Bureau assis-debout Idåsen 160 × 80', 160, 80, { short: 'Idåsen', m: 'idasen', ref: 'plateau réglable 63 – 127 cm' }),
    // ---- studio : machines, boîtiers simplifiés aux cotes du fabricant (largeur × profondeur × hauteur) ----
    ...[
      ['terra', 'synthés', 'Soma Terra', 40.5, 36.5, { h: 57, k: [6, 2, 0.1, 0.9, 0.62, 0.9], plates: [12, 0.08, 0.92, 0.12, 0.5] }],
      ['grandmother', 'synthés', 'Moog Grandmother', 58, 36.2, { h: 139, keys: { n: 19, d: 0.44, h: 70, l: 0.13, start: 'F' }, k: [9, 3, 0.03, 0.97, 0.12, 0.88] }],
      ['minifreak', 'synthés', 'Arturia MiniFreak', 57.8, 23.1, { h: 55, keys: { n: 22, d: 0.52, h: 40, l: 0.11 }, k: [12, 2, 0.04, 0.96, 0.15, 0.85], scr: [0.45, 0.55, 0.3, 0.75] }],
      ['echon6', 'synthés', 'Morphor Echon 6', 45, 18.5, { h: 53, k: [12, 3, 0.04, 0.96, 0.12, 0.88] }],
      ['perfourmer', 'synthés', 'Vermona PERfourMER MKII', 43.5, 31.5, { h: 105, step: [0.35, 45], k: [8, 4, 0.05, 0.95, 0.42, 0.95] }],
      ['malevolent', 'synthés', 'PWM Malevolent', 49, 25, { h: 80, keys: { n: 19, d: 0.45, h: 45, l: 0.12, start: 'F' }, k: [8, 3, 0.04, 0.96, 0.15, 0.85] }],
      ['medusa', 'synthés', 'Polyend / Dreadbox Medusa', 49, 21.3, { h: 54, k: [6, 4, 0.03, 0.42, 0.1, 0.9], pads: [8, 8, 0.48, 0.97, 0.08, 0.92] }],
      ['monomachine', 'synthés', 'Elektron Monomachine MKII', 34, 17.6, { h: 63, k: [8, 1, 0.3, 0.97, 0.72, 0.92], scr: [0.04, 0.26, 0.55, 0.9], pads: [16, 1, 0.05, 0.95, 0.08, 0.22] }],
      ['sidstation', 'synthés', 'Elektron SidStation', 24, 20, { h: 70, k: [4, 1, 0.1, 0.9, 0.2, 0.4], scr: [0.25, 0.75, 0.6, 0.85] }],
      ['strega', 'synthés', 'Make Noise Strega', 23, 14, { h: 19, kh: 20, k: [5, 3, 0.08, 0.92, 0.12, 0.88] }],
      ['spectravox', 'synthés', 'Moog Spectravox', 32.6, 14.3, { h: 107, step: [0.3, 60], k: [7, 3, 0.04, 0.72, 0.35, 0.95], jacks: [4, 8, 0.76, 0.97, 0.35, 0.95] }],
      ['volcamod', 'synthés', 'Korg Volca Modular', 19.3, 11.5, { h: 39, k: [6, 2, 0.05, 0.95, 0.5, 0.92], pads: [16, 1, 0.05, 0.95, 0.06, 0.22] }],
      ['op1field', 'synthés', 'Teenage Engineering OP-1 Field', 28.8, 10.2, { h: 15, kh: 10, keys: { n: 14, d: 0.5, h: 15, l: 0.02 }, k: [4, 1, 0.45, 0.95, 0.55, 0.9], scr: [0.05, 0.35, 0.55, 0.92] }],
      ['opxy', 'synthés', 'Teenage Engineering OP-XY', 28.8, 10.2, { h: 18, kh: 11, keys: { n: 14, d: 0.42, h: 18, l: 0.02 }, k: [8, 1, 0.3, 0.97, 0.55, 0.9], scr: [0.03, 0.27, 0.5, 0.92] }],
      ['pom400', 'synthés', 'Teenage Engineering POM-400', 45, 25, { h: 80, k: [8, 3, 0.05, 0.95, 0.15, 0.85], est: true }],
      ['pom170', 'synthés', 'Teenage Engineering POM-170', 30, 20, { h: 70, k: [5, 3, 0.05, 0.95, 0.15, 0.85], est: true }],
      ['kastle2', 'synthés', 'Bastl Kastle 2', 9.5, 7, { h: 45, k: [3, 2, 0.12, 0.88, 0.2, 0.8] }],
      ['roat', 'synthés', 'Soma Rumble of Ancient Times', 15, 10, { h: 35, k: [4, 1, 0.1, 0.9, 0.6, 0.85], pads: [4, 1, 0.1, 0.9, 0.12, 0.4], est: true }],
      ['theremin', 'synthés', 'Moog Etherwave (thérémine)', 63, 16, { theremin: true }],
      ['machinedrum', 'rythmiques', 'Elektron Machinedrum SPS-1 UW+', 34, 17.6, { h: 63, k: [8, 1, 0.3, 0.97, 0.72, 0.92], scr: [0.04, 0.26, 0.55, 0.9], pads: [16, 1, 0.05, 0.95, 0.08, 0.22] }],
      ['tonverk', 'rythmiques', 'Elektron Tonverk', 28.6, 17.6, { h: 63, k: [8, 1, 0.32, 0.97, 0.72, 0.92], scr: [0.04, 0.28, 0.55, 0.9], pads: [16, 1, 0.05, 0.95, 0.08, 0.22] }],
      ['pulsar23', 'rythmiques', 'Soma Pulsar-23', 38, 28, { h: 80, k: [8, 5, 0.04, 0.96, 0.1, 0.92] }],
      ['dfam', 'rythmiques', 'Moog DFAM', 31.9, 13.3, { h: 107, step: [0.3, 60], k: [8, 3, 0.04, 0.75, 0.35, 0.95], jacks: [3, 8, 0.78, 0.97, 0.35, 0.95] }],
      ['metalfet', 'rythmiques', 'Body Synths Metal Fetishist', 19, 12.4, { h: 55, k: [4, 3, 0.08, 0.92, 0.3, 0.92], sw: 1 }],
      ['sds3', 'rythmiques', 'Behringer SDS-3', 37.4, 13.6, { h: 93, step: [0.3, 55], k: [10, 4, 0.04, 0.96, 0.33, 0.95] }],
      ['monotribe', 'rythmiques', 'Korg Monotribe', 20.7, 14.5, { h: 70, step: [0.4, 40], k: [6, 2, 0.06, 0.94, 0.5, 0.92], pads: [8, 1, 0.08, 0.92, 0.08, 0.3] }],
      ['ep133', 'rythmiques', 'Teenage Engineering EP-133 K.O. II', 24, 17.6, { h: 16, kh: 10, pads: [4, 3, 0.5, 0.95, 0.08, 0.7], k: [2, 1, 0.08, 0.4, 0.75, 0.92], scr: [0.08, 0.42, 0.35, 0.65] }],
      ['po', 'rythmiques', 'Teenage Engineering Pocket Operator', 15, 7.5, { h: 6, kh: 6, k: [2, 1, 0.55, 0.95, 0.7, 0.92], pads: [4, 4, 0.06, 0.5, 0.06, 0.94], scr: [0.55, 0.95, 0.15, 0.6], est: true }],
      ['oxione', 'séquenceurs', 'OXI One MKII', 37.5, 13, { h: 19, kh: 11, pads: [16, 8, 0.2, 0.97, 0.06, 0.94], k: [4, 1, 0.03, 0.17, 0.65, 0.9], scr: [0.03, 0.17, 0.2, 0.55] }],
      ['zeroctrl', 'séquenceurs', 'Make Noise 0-Ctrl', 23, 14, { h: 19, kh: 20, k: [8, 3, 0.06, 0.94, 0.3, 0.92], pads: [8, 1, 0.06, 0.94, 0.06, 0.24] }],
      ['cosmos', 'effets', 'Soma Cosmos', 34.2, 15.3, { h: 68, k: [8, 2, 0.05, 0.95, 0.2, 0.8] }],
      ['twopole', 'effets', 'Waldorf 2-Pole', 18.5, 18.5, { h: 65, k: [3, 3, 0.15, 0.85, 0.25, 0.9] }],
      ['lossy', 'effets', 'Chase Bliss Lossy', 6.8, 12.4, { h: 60, kh: 0, k: [3, 2, 0.15, 0.85, 0.55, 0.9], sw: 2 }],
      ['lostfound', 'effets', 'Chase Bliss Lost + Found', 12, 12.4, { h: 60, kh: 0, k: [3, 2, 0.12, 0.88, 0.55, 0.9], sw: 2, est: true }],
      ['ether', 'effets', 'Soma Ether V2', 5.8, 10.3, { h: 17, kh: 0, k: [1, 2, 0.4, 0.6, 0.3, 0.7] }],
      ['ij7u', 'eurorack', 'Intellijel Performance Case 7U 104HP', 54.6, 31.2, { case7u: true, h: 83 }],
      ['af16rig', 'audio', 'Arturia AudioFuse 16Rig', 44, 26, { h: 45, k: [3, 1, 0.6, 0.95, 0.08, 0.2], scr: [0.35, 0.55, 0.05, 0.22] }],
      ['apollotwin', 'audio', 'Universal Audio Apollo Twin Duo', 16, 14.9, { h: 66, k: [1, 1, 0.3, 0.7, 0.3, 0.7], kr: 30 }],
      ['mioxl', 'audio', 'iConnectivity mioXL (19" 1U)', 48.3, 11, { h: 44, rack: 1, scr: [0.42, 0.58, 0.03, 0.2], est: true }],
      ['ada8200', 'audio', 'Behringer ADA8200 (19" 1U)', 48.3, 21.7, { h: 44, rack: 1, k: [8, 1, 0.12, 0.88, 0.04, 0.14] }],
      ['tx6', 'audio', 'Teenage Engineering TX-6', 6.2, 9, { h: 23, kh: 8, k: [6, 3, 0.1, 0.9, 0.35, 0.95], scr: [0.25, 0.75, 0.06, 0.25] }],
      ['tp7', 'audio', 'Teenage Engineering TP-7', 6.8, 9.6, { h: 16, kh: 2, reel: true, scr: [0.2, 0.8, 0.75, 0.92] }],
      ['kh120', 'enceintes', 'Neumann KH 120 (enceinte)', 18.2, 22, { spk: { h: 277, drv: [[0.5, 0.36, 0.33], [0.5, 0.78, 0.16]] } }],
      ['kh750', 'enceintes', 'Neumann KH 750 DSP (caisson)', 33, 38.3, { low: true, spk: { h: 383, drv: [[0.5, 0.48, 0.38]] } }],
      ['ob4', 'enceintes', 'Teenage Engineering OB-4', 23.3, 5.8, { spk: { h: 284, drv: [[0.5, 0.3, 0.3], [0.5, 0.66, 0.3]], handle: true } }],
      ['mbp16', 'ordinateurs', 'MacBook Pro 16" M2 Max', 35.6, 24.8, { laptop: 17, screen: 235 }],
      ['mbp15', 'ordinateurs', 'MacBook Pro 15" 2017', 34.9, 24.1, { laptop: 16, screen: 225 }],
      ['macpro13', 'ordinateurs', 'Mac Pro 2013 (cylindre)', 16.7, 16.7, { cyl: 251 }],
      ['boitier', 'synthés', 'Boîtier sur mesure (cotes à saisir)', 30, 20, { h: 60, est: true }],
    ].map(([id, cat, name, w, d, g]) => F(id, 'Studio · ' + cat, name, w, d, { m: 'gear', g, put: true, low: !!g.low, short: name.replace(/^(Soma|Moog|Arturia|Morphor|Vermona|PWM|Polyend \/ Dreadbox|Elektron|Make Noise|Korg|Teenage Engineering|Bastl|Body Synths|Behringer|OXI|Chase Bliss|Waldorf|Intellijel|Universal Audio|iConnectivity|Neumann) /, '').replace(/ \(.*\)$/, ''), ref: g.est ? 'cotes estimées, à vérifier' : '' })),
  ];
  const structure = [
    F('poteau20', 'Structure', 'Poteau 20 × 20', 20, 20, { kind: 'poteau' }), F('poteau30', 'Structure', 'Poteau 30 × 30', 30, 30, { kind: 'poteau' }),
    F('poteaurond', 'Structure', 'Poteau rond Ø 20', 20, 20, { kind: 'poteau', round: true }), F('muret', 'Structure', 'Muret / cloison basse', 120, 10, { kind: 'poteau', h: 100 }), F('gaine', 'Structure', 'Gaine technique 40 × 30', 40, 30, { kind: 'exclusion' }),
    F('poele', 'Structure', 'Poêle / foyer 80 × 60', 80, 60, { kind: 'exclusion' }), F('tremie', 'Structure', 'Trémie / zone sans parquet', 100, 100, { kind: 'exclusion' }),
  ];
  const elec = [
    { id: 'prise', name: 'Prise', g: 'prise' }, { id: 'prise2', name: 'Prise double', g: 'prise2' }, { id: 'prise32', name: 'Prise 32 A (cuisson)', g: 'prise32' },
    { id: 'prisecmd', name: 'Prise commandée', g: 'prisecmd' }, { id: 'rj45', name: 'Prise RJ45', g: 'rj45' }, { id: 'tv', name: 'Prise TV', g: 'tv' }, { id: 'usb', name: 'Prise USB', g: 'usb' },
    { id: 'inter', name: 'Interrupteur', g: 'inter' }, { id: 'vv', name: 'Va-et-vient', g: 'vv' }, { id: 'bp', name: 'Bouton poussoir', g: 'bp' }, { id: 'variateur', name: 'Variateur', g: 'variateur' },
    { id: 'dcl', name: 'Point lumineux plafond', g: 'dcl' }, { id: 'applique', name: 'Applique murale', g: 'applique' }, { id: 'spot', name: 'Spot encastré', g: 'spot' },
    { id: 'eau', name: 'Arrivée d\'eau', g: 'eau' }, { id: 'evac', name: 'Évacuation', g: 'evac' },
    { id: 'tableau', name: 'Tableau électrique', g: 'tableau' }, { id: 'thermostat', name: 'Thermostat', g: 'thermostat' }, { id: 'detecteur', name: 'Détecteur de fumée', g: 'detecteur' }, { id: 'vmc', name: 'Bouche VMC', g: 'vmc' },
  ];
  const elecDefaultH = { eau: 65, evac: 45, prise: 30, prise2: 30, prise32: 12, prisecmd: 30, rj45: 30, tv: 30, usb: 110, inter: 110, vv: 110, bp: 110, variateur: 110, applique: 180, thermostat: 150, tableau: 130 };
  const openings = [
    { id: 'porte', name: 'Porte', w: 830, h: 2040 }, { id: 'porte2', name: 'Porte double', w: 1400, h: 2040 }, { id: 'coulissante', name: 'Porte coulissante', w: 830, h: 2040 },
    { id: 'galandage', name: 'Porte à galandage', w: 830, h: 2040 }, { id: 'passage', name: 'Passage libre', w: 900, h: 2100 },
    { id: 'fenetre', name: 'Fenêtre', w: 1200, h: 1250, sill: 950, widths: [60, 80, 100, 120, 140] }, { id: 'sautdeloup', name: 'Fenêtre saut de loup', w: 1000, h: 600, sill: 1650, well: 500, widths: [60, 80, 100, 120] }, { id: 'porte-fenetre', name: 'Porte-fenêtre', w: 1200, h: 2150, sill: 0, widths: [80, 90, 120, 140] },
    { id: 'baie', name: 'Baie vitrée coulissante', w: 2400, h: 2150, sill: 0, leaves: 2 }, { id: 'garage', name: 'Porte de garage sectionnelle', w: 2400, h: 2000, sill: 0, widths: [240, 250, 300, 400] }, { id: 'fixe', name: 'Châssis fixe', w: 800, h: 1200, sill: 900 },
    { id: 'velux', name: 'Velux (fenêtre de toit)', w: 780, h: 980, sill: 0, sizes: [{ code: 'CK02', w: 550, h: 780 }, { code: 'CK04', w: 550, h: 980 }, { code: 'MK04', w: 780, h: 980 }, { code: 'MK06', w: 780, h: 1180 }, { code: 'MK08', w: 780, h: 1400 }, { code: 'SK06', w: 1140, h: 1180 }, { code: 'UK04', w: 1340, h: 980 }] },
  ];
  /* références de menuiserie : préréglages complets d'une ouverture (type, cotes, allège, vantaux, partie fixe basse en mm) */
  const winRefs = [
    { id: 'f2v-af-200', type: 'fenetre', name: 'Fenêtre 2 vantaux sur allège fixe 200 × 200', short: '2 vantaux + fixe bas · 200 × 200', w: 2000, h: 2000, sill: 150, leaves: 2, fixe: 600 },
    { id: 'f1v-af-120', type: 'fenetre', name: 'Fenêtre 1 vantail sur allège fixe 120 × 200', short: '1 vantail + fixe bas · 120 × 200', w: 1200, h: 2000, sill: 150, leaves: 1, fixe: 600 },
  ];
  /* références de parquet : dimensions et conditionnement relevés sur les fiches fabricant */
  const TANGER = 'https://www.alsaflooring.com/stratifie/chene-tanger/';
  const parquets = [
    { id: 'alsa-allure-909', brand: 'Alsafloor', name: 'Alsafloor Allure · Chêne Tanger 909', short: 'Chêne Tanger · Allure 214 mm', L: 1286, W: 214, T: 10, perBox: 7, m2Box: 1.926, lay: 'flottante', note: 'Stratifié 10 mm, AC6, 4 chanfreins, clic 5G', url: TANGER },
    { id: 'alsa-allurechic-909', brand: 'Alsafloor', name: 'Alsafloor Allure Chic · Chêne Tanger 909', short: 'Chêne Tanger · Allure Chic 172 mm', L: 1286, W: 172, T: 10, perBox: 7, m2Box: 1.548, lay: 'flottante', note: 'Stratifié 10 mm, lame étroite, AC6, 4 chanfreins, clic 5G', url: TANGER },
    { id: 'alsa-solidplus-909', brand: 'Alsafloor', name: 'Alsafloor Solid Plus · Chêne Tanger 909', short: 'Chêne Tanger · Solid Plus 12 mm', L: 1286, W: 214, T: 12, perBox: 6, m2Box: 1.65, lay: 'flottante', note: 'Stratifié 12 mm, AC6, 4 chanfreins, clic 5G', url: TANGER },
  ];
  /* ---------- meubles modélisés : symbole en plan et volumes 3D, dans le repère du meuble ----------
     mm ; u le long de la façade (0 → w), v de l'avant (0) vers le mur (d) ; z depuis le sol.
     Renvoie { outline (contour en plan si ce n'est pas le rectangle), plan: [{ pts, dash }], solids: [{ pts, z0, z1, round }], lines: [[[u,v,z],[u,v,z]]], dash (meuble en hauteur : contour en tirets), h } */
  const ell = (cu, cv, ru, rv, n = 28, a0 = 0, a1 = Math.PI * 2) => { const o = []; for (let k = 0; k < n; k++) { const a = a0 + ((a1 - a0) * k) / (a1 === Math.PI * 2 ? n : n - 1); o.push([cu + Math.cos(a) * ru, cv + Math.sin(a) * rv]); } return o; };
  const rect = (u0, v0, u1, v1) => [[u0, v0], [u1, v0], [u1, v1], [u0, v1]];
  const rrect = (u0, v0, u1, v1, r) => { r = Math.max(1, Math.min(r, (u1 - u0) / 2, (v1 - v0) / 2)); return [].concat(ell(u1 - r, v0 + r, r, r, 5, -Math.PI / 2, 0), ell(u1 - r, v1 - r, r, r, 5, 0, Math.PI / 2), ell(u0 + r, v1 - r, r, r, 5, Math.PI / 2, Math.PI), ell(u0 + r, v0 + r, r, r, 5, Math.PI, Math.PI * 1.5)); };
  const ccw = (P) => { let a = 0; P.forEach((p, k) => { const q = P[(k + 1) % P.length]; a += p[0] * q[1] - q[0] * p[1]; }); return a < 0 ? P.slice().reverse() : P; };
  const seg3 = (pts, z, closed) => { const o = []; for (let k = 0; k < pts.length - (closed ? 0 : 1); k++) { const p = pts[k], q = pts[(k + 1) % pts.length]; o.push([[p[0], p[1], z], [q[0], q[1], z]]); } return o; };
  const legs4 = (M, u0, u1, v0, v1, h, sz = 35, ins = 15) => { for (const [u, v] of [[u0 + ins, v0 + ins], [u1 - ins - sz, v0 + ins], [u1 - ins - sz, v1 - ins - sz], [u0 + ins, v1 - ins - sz]]) M.solids.push({ pts: rect(u, v, u + sz, v + sz), z0: 0, z1: h }); };
  // corps de caisson : flancs, dessus, fond, dos, colonnes de rangées (tiroir t, porte p, ouvert o)
  const block = (M, u0, u1, v0, v1, z0, z1, cols, o = {}) => {
    const th = 18, bk = 6;
    if (o.foot) { M.solids.push({ pts: rect(u0 + 15, v0 + 20, u1 - 15, v1 - 10), z0, z1: z0 + o.foot }); z0 += o.foot; }
    M.solids.push({ pts: rect(u0, v0, u0 + th, v1), z0, z1 }, { pts: rect(u1 - th, v0, u1, v1), z0, z1 });
    const zb = o.noBottom ? z0 : z0 + th, ztp = z1 - th;
    M.solids.push({ pts: rect(u0 + th, v0, u1 - th, v1), z0: ztp, z1, top: true }); if (!o.noBottom) M.solids.push({ pts: rect(u0 + th, v0, u1 - th, v1), z0, z1: zb });
    M.solids.push({ pts: rect(u0 + th, v1 - bk, u1 - th, v1), z0: zb, z1: ztp });
    const iw = u1 - u0 - 2 * th, nc = cols.length, sf = cols.reduce((a, c) => a + (c.f || 1), 0), ih = ztp - zb; let cu = u0 + th;
    cols.forEach((col, ci) => {
      const cw = ((iw - (nc - 1) * th) * (col.f || 1)) / sf, rows = col.rows || [], nr = rows.length, sw = rows.reduce((a, r) => a + r[1], 0) || 1; let z = zb;
      rows.forEach(([t, wt], ri) => {
        const rh = ((ih - (nr - 1) * th) * wt) / sw;
        if (ri) M.solids.push({ pts: rect(cu, v0, cu + cw, v1 - bk), z0: z - th, z1: z });
        if (t === 't' || t === 'p') {
          M.solids.push({ pts: rect(cu + 2, v0, cu + cw - 2, v0 + 16), z0: z + 2, z1: z + rh - 2, fr: true });
          if (t === 't') { const hz = z + rh - Math.min(45, rh / 3), hw = Math.min(60, cw / 4); M.lines.push([[cu + cw / 2 - hw, v0 - 1, hz], [cu + cw / 2 + hw, v0 - 1, hz]]); }
          else { const hu = ci % 2 ? cu + 40 : cu + cw - 40, hz = z + rh / 2, hl = Math.min(60, rh / 4); M.lines.push([[hu, v0 - 1, hz - hl], [hu, v0 - 1, hz + hl]]); }
        }
        z += rh + th;
      });
      if (ci < nc - 1) M.solids.push({ pts: rect(cu + cw, v0, cu + cw + th, v1 - bk), z0: zb, z1: ztp });
      cu += cw + th;
    });
  };
  const ring3 = (pts, z) => pts.map((p, k) => [[p[0], p[1], z], [pts[(k + 1) % pts.length][0], pts[(k + 1) % pts.length][1], z]]);
  // cuvette : arrière droit, avant arrondi (forme en D)
  const bowl = (u0, u1, v0, v1, back) => { const ru = (u1 - u0) / 2, cu = (u0 + u1) / 2, vb = v1 - back; return [[u0, v1], [u0, vb]].concat(ell(cu, vb, ru, vb - v0, 18, Math.PI, Math.PI * 2).slice(1, -1)).concat([[u1, vb], [u1, v1]]); };
  const tap = (cu, v, zt, M) => { M.solids.push({ pts: rect(cu - 15, v - 15, cu + 15, v + 15), z0: zt, z1: zt + 160, mat: 'acier' }, { pts: rect(cu - 12, v - 130, cu + 12, v), z0: zt + 130, z1: zt + 160, mat: 'acier' }); M.plan.push({ pts: ell(cu, v, 22, 22, 12) }); };
  const MODELS = {
    vasque: (w, d, M) => vanity(w, d, M, [w / 2], false),
    vasque2: (w, d, M) => vanity(w, d, M, [w / 4, (3 * w) / 4], false),
    vasqueG: (w, d, M) => vanity(w, d, M, [Math.min(w / 2, 280)], true),
    vasqueD: (w, d, M) => vanity(w, d, M, [Math.max(w / 2, w - 280)], true),
    soho: (w, d, M, it) => soho(w, d, M, it.so || 'c'),
    walkin: (w, d, M, it, sh) => walkin(w, d, M, it, sh),
    vitre: (w, d, M, it, sh) => showerGlass(w, d, M, sh, it),
    neo: (w, d, M, it, sh) => neoBath(w, d, M, sh),
    paxk: (w, d, M, it, sh) => paxFrame(w, d, M, sh, it),
    lastare: (w, d, M, it, sh) => { /* IKEA LASTARE : caisson blanc sur petits pieds, façades pleines (blanc, bleu, jaune), surmeuble de 36 cm, aménagement ALTARLIDEN */
      const c = PL.lastCfg(sh, it), WH = '#f3f2ee', BK = '#e9e8e3', FC = PL.LAST.col.find((x) => x[0] === c.col)[2], t = 18, ft = 10, top = c.ty === 'tiroirs' ? 1000 : ft + c.h * 10, DT = 18, F = c.ty === 'portes' ? DT : 0, zS = c.sur ? top + 360 : top;
      M.h = zS; M.outline = rect(0, 0, w, d); M.decks = [{ pts: rect(0, 0, w, d), z: zS, name: 'dessus', top: true }];
      if (c.ty !== 'tiroirs') for (const [u, v] of [[30, F + 30], [w - 30, F + 30], [30, d - 30], [w - 30, d - 30]]) M.solids.push({ pts: ell(u, v, 12, 12, 10), z0: 0, z1: ft, col: '#d8d8d4', round: true }); /* pieds réglables */
      const box = (z0, z1) => M.solids.push({ pts: rect(0, F, t, d), z0, z1, col: WH }, { pts: rect(w - t, F, w, d), z0, z1, col: WH }, { pts: rect(t, F, w - t, d), z0, z1: z0 + t, col: WH }, { pts: rect(t, F, w - t, d), z0: z1 - t, z1, col: WH }, { pts: rect(t, d - 4, w - t, d), z0: z0 + t, z1: z1 - t, col: BK });
      if (c.ty === 'tiroirs') M.solids.push({ pts: rect(0, 0, t, d), z0: 0, z1: top, col: WH }, { pts: rect(w - t, 0, w, d), z0: 0, z1: top, col: WH }, { pts: rect(t, 0, w - t, d), z0: top - t, z1: top, col: WH }, { pts: rect(t, 26, w - t, 44), z0: 0, z1: 62, col: WH }, { pts: rect(t, 26, w - t, d), z0: 62, z1: 76, col: WH }, { pts: rect(t, d - 4, w - t, d), z0: 76, z1: top - t, col: BK }); /* commode : joues jusqu'au sol, socle en retrait */
      else box(ft, top); if (c.sur) { box(top, zS); M.solids.push({ pts: rect(t + 2, F + 10, w - t - 2, d - 6), z0: top + 170, z1: top + 186, col: WH }); }
      const iz0 = ft + t, iz1 = top - t, sv0 = F + 10, sv1 = d - 6, shelf = (z) => M.solids.push({ pts: rect(t + 2, sv0, w - t - 2, sv1), z0: z, z1: z + 18, col: WH });
      const rod = (z) => M.solids.push({ pts: rect(t, (sv0 + sv1) / 2 - 12, w - t, (sv0 + sv1) / 2 + 12), z0: z - 12, z1: z + 12, col: '#dedfdc', round: true });
      const basket = (z, hb) => { const u0 = t + 8, u1 = w - t - 8, v0 = sv0 + 8, v1 = sv1 - 4; M.solids.push({ pts: rect(u0 - 6, v0 - 6, u1 + 6, v1), z0: z - 6, z1: z, col: '#cfd0cd' }, { pts: rect(u0, v0, u1, v1), holes: [rect(u0 + 5, v0 + 5, u1 - 5, v1 - 5)], z0: z, z1: z + 5, col: '#f0f0ee' }, { pts: rect(u0, v0, u1, v1), holes: [rect(u0 + 5, v0 + 5, u1 - 5, v1 - 5)], z0: z + hb - 8, z1: z + hb, col: '#f0f0ee' });
        for (let k = 1; k < 12; k++) { const u = u0 + ((u1 - u0) * k) / 12; M.lines.push([[u, v0, z], [u, v0, z + hb]]); } M.lines.push([[u0, v0, z], [u0, v0, z + hb]], [[u1, v0, z], [u1, v0, z + hb]]); }; /* corbeille en fil sur rails */
      if (c.ty === 'tiroirs') { const g = 3, za = 80, zb = top - t - 3, hd = (zb - za - 3 * g) / 3.7, hs = hd * 0.7; let z = za; /* 3 tiroirs profonds et 1 tiroir plat en haut, façades entre les joues */
        for (let k = 0; k < 4; k++) { const zh = k === 3 ? hs : hd; M.solids.push({ pts: rect(t + 1.5, 0, w - t - 1.5, DT), z0: z, z1: z + zh, col: FC }, { pts: rect(t + 6, DT, w - t - 6, d - 30), z0: z + 20, z1: z + 24, col: WH }); PL.lastHandle(M, c.poignee, w / 2, z + zh); z += zh + g; } }
      else if (c.h === 200) {
        if (c.am === 'etageres') { for (let k = 1; k <= 4; k++) shelf(iz0 + ((iz1 - iz0) * k) / 5 - 9); }
        else if (c.am === 'penderie') { shelf(iz1 - 330); rod(iz1 - 390); shelf(iz0 + 300); }
        else { shelf(iz1 - 330); rod(iz1 - 390); basket(iz0 + 40, 160); basket(iz0 + 260, 160); }
      } else if (c.am === 'etageres') { shelf(iz0 + (iz1 - iz0) / 3 - 9); shelf(iz0 + (2 * (iz1 - iz0)) / 3 - 9); } else if (c.am === 'penderie') rod(iz1 - 70); else { basket(iz0 + 30, 150); basket(iz0 + 230, 150); }
      M.plan.push({ pts: rect(t, F, w - t, d - 4), dash: c.ty !== 'ouvert' });
      if (c.ty === 'portes') { M.doors = []; const n = w >= 550 ? 2 : 1, L = (w - (n + 1) * 2) / n;
        const leaves = (zd0, zd1, small) => { for (let k = 0; k < n; k++) { const side = n === 2 ? (k === 0 ? 'g' : 'd') : c.ch, u0 = 2 + k * (L + 2), u1 = u0 + L, ex = [], hz = small ? zd0 + 60 : Math.min(zd1 - 300, 1050);
            if (c.poignee === 'bouton') ex.push({ pts: [[L - 46, 0], [L - 26, 0], [L - 26, 24], [L - 46, 24]], z0: hz - 10, z1: hz + 10, col: '#e4e3de' });
            else if (c.poignee === 'clip') ex.push({ pts: [[L - 110, -4], [L - 50, -4], [L - 50, 16], [L - 110, 16]], z0: (small ? zd0 : zd1) - 24, z1: (small ? zd0 : zd1) + (small ? 24 : 6), col: '#e4e3de' }); /* poignée à clipser sur le chant */
            M.doors.push({ side, u0, u1, v: 0, th: DT, z0: zd0, z1: zd1, col: FC, ex });
            if (!small) { const hu = side === 'g' ? u0 : u1, sg = side === 'g' ? 1 : -1, arc = []; for (let j = 0; j <= 12; j++) { const a = (j / 12) * Math.PI / 2; arc.push([hu + sg * Math.cos(a) * L, -Math.sin(a) * L]); } M.plan.push({ pts: arc, open: true, dash: true }, { pts: [[hu, 0], [hu, -L]], open: true, dash: true }); } } };
        leaves(ft + 2, top - 2, false); if (c.sur) leaves(top + 2, zS - 2, true); M.plan.push({ pts: rect(2, 0, w - 2, DT) }); }
    },
    lastcombo: (w, d, M, it, sh) => { /* combinaison LASTARE : commode 4 tiroirs et structure ouverte de 100 cm côte à côte */
      const c = PL.lastComboCfg(sh), Wc = Math.min(w - 200, c.wc * 10), Wo = w - Wc, parts = [[Wc, { ty: 'tiroirs', col: c.col, poignee: c.poignee }], [Wo, { ty: 'ouvert', h: 100, am: c.am }]]; if (c.cote === 'g') parts.reverse();
      let du = 0; M.h = 1010; M.outline = rect(0, 0, w, d);
      for (const [cw, cfg] of parts) { const M2 = { plan: [], solids: [], lines: [], slabs: [], doors: null }; MODELS.lastare(cw, d, M2, { ty: cfg.ty, H: 100 }, { last: cfg });
        const sh2 = (pts) => pts.map(([u, v]) => [u + du, v]); for (const q of M2.solids) M.solids.push(Object.assign({}, q, { pts: sh2(q.pts), holes: q.holes ? q.holes.map(sh2) : q.holes })); for (const l of M2.lines) M.lines.push(l.map(([u, v, z]) => [u + du, v, z])); for (const q of M2.plan) M.plan.push(Object.assign({}, q, { pts: sh2(q.pts) }));
        for (const q of M2.decks || []) (M.decks = M.decks || []).push(Object.assign({}, q, { pts: sh2(q.pts), name: cfg.ty === 'tiroirs' ? 'commode' : 'étagère' })); du += cw; }
    },
    lastbanc: (w, d, M) => { const WH = '#f3f2ee', t = 18, H = 480; M.h = H; /* banc LASTARE : deux joues, plateau, traverse arrière */
      M.solids.push({ pts: rect(0, 0, t, d), z0: 0, z1: H - t, col: WH }, { pts: rect(w - t, 0, w, d), z0: 0, z1: H - t, col: WH }, { pts: rect(0, 0, w, d), z0: H - t, z1: H, col: WH }, { pts: rect(t, d - t, w - t, d), z0: H - 120, z1: H - t, col: WH });
      M.decks = [{ pts: rect(0, 0, w, d), z: H, name: 'assise', top: true }]; M.plan.push({ pts: rect(t, 0, w - t, d - t), dash: true }); },
    lasttable: (w, d, M) => { const WH = '#f3f2ee', t = 18, H = 740; M.h = H; /* table LASTARE : joues, plateau, fond et bandeau avant */
      M.solids.push({ pts: rect(0, 0, t, d), z0: 0, z1: H - t, col: WH }, { pts: rect(w - t, 0, w, d), z0: 0, z1: H - t, col: WH }, { pts: rect(0, 0, w, d), z0: H - t, z1: H, col: WH }, { pts: rect(t, d - t, w - t, d), z0: 300, z1: H - t, col: WH }, { pts: rect(t, 20, w - t, 20 + t), z0: H - 110, z1: H - t, col: WH });
      M.decks = [{ pts: rect(0, 0, w, d), z: H, name: 'plateau', top: true }]; M.plan.push({ pts: rect(t, 0, w - t, d - t), dash: true }); },
    pax150b: (w, d, M, it, sh) => { /* PAX 150 à portes battantes : un caisson de 100 (2 portes) et un de 50 (1 porte), chacun avec son aménagement */
      const c = PL.pax150bCfg(sh), W1 = w * 2 / 3, W2 = w - W1, left100 = c.ord !== '50g'; M.h = c.h === 201 ? 2012 : 2364; M.outline = rect(0, 0, w, d); M.doors = [];
      for (const [cw, du, am, ch] of left100 ? [[W1, 0, c.am100, 'g'], [W2, W1, c.am50, c.ch]] : [[W2, 0, c.am50, c.ch], [W1, W2, c.am100, 'g']]) {
        const M2 = { plan: [], solids: [], lines: [], slabs: [], doors: null }; paxFrame(cw, d, M2, { pax: { h: c.h, col: c.col, am, porte: c.porte, poignee: c.poignee, ch } }, null);
        const sh2 = (pts) => pts.map(([u, v]) => [u + du, v]); for (const q of M2.solids) M.solids.push(Object.assign({}, q, { pts: sh2(q.pts) })); for (const l of M2.lines) M.lines.push(l.map(([u, v, z]) => [u + du, v, z])); for (const q of M2.plan) M.plan.push(Object.assign({}, q, { pts: sh2(q.pts) }));
        for (const q of M2.doors || []) M.doors.push(Object.assign({}, q, { u0: q.u0 + du, u1: q.u1 + du })); }
    },
    pax150: (w, d, M, it, sh) => { /* PAX 150 : deux caissons 75 côte à côte, aménagement propre à chacun, paire de portes coulissantes sur rails (8 cm) qui coulissent l'une devant l'autre en visite */
      const c = PL.pax150Cfg(sh), RD = c.porte === 'sans' ? 0 : 80, cw = w / 2, H = c.h === 201 ? 2012 : 2364; M.h = H; M.outline = rect(0, 0, w, d);
      for (const [k, am] of [[0, c.amG], [1, c.amD]]) { const M2 = { plan: [], solids: [], lines: [], slabs: [] }, du = k * cw, dv = RD - 20; paxFrame(cw, d - RD + 20, M2, { pax: { h: c.h, col: c.col, am, porte: 'sans' } }, null);
        const sh2 = (pts) => pts.map(([u, v]) => [u + du, v + dv]); for (const q of M2.solids) M.solids.push(Object.assign({}, q, { pts: sh2(q.pts) })); for (const l of M2.lines) M.lines.push(l.map(([u, v, z]) => [u + du, v + dv, z])); for (const q of M2.plan) M.plan.push(Object.assign({}, q, { pts: sh2(q.pts) })); }
      if (c.porte === 'sans') return;
      const PR = PL.PAX150.prof.find((x) => x[0] === c.prof)[2], PC = c.porte === 'auli' ? '#cfd8dc' : PL.PAX150.pan.find((x) => x[0] === c.pan)[2], L = cw + 15, zd0 = 15, zd1 = H - 45;
      M.solids.push({ pts: rect(0, 4, w, 76), z0: 0, z1: zd0, col: PR }, { pts: rect(0, 0, w, RD), z0: zd1, z1: H, col: PR }); /* rails bas et haut */
      const door = (a, v0, v1) => { const b = a + L, out = [], P = (pts, z0, z1, col) => out.push({ pts, z0, z1, col }), za0 = zd0 + 45, za1 = zd1 - 30, n = 4, ph = (za1 - za0 - (n - 1) * 10) / n;
        P(rect(a, v0, a + 28, v1), zd0, zd1, PR); P(rect(b - 28, v0, b, v1), zd0, zd1, PR); P(rect(a + 28, v0, b - 28, v1), zd0, za0, PR); P(rect(a + 28, v0, b - 28, v1), za1, zd1, PR);
        for (let k = 0; k < n; k++) { const z = za0 + k * (ph + 10); P(rect(a + 28, v0 + 7, b - 28, v1 - 7), z, z + ph, PC); if (k < n - 1) P(rect(a + 28, v0 + 4, b - 28, v1 - 4), z + ph, z + ph + 10, PR); } /* 4 panneaux dans le cadre */
        return out; };
      M.rack = [];
      for (const [g, a0, a1, v0] of [[1, 0, w - L, 8], [2, w - L, 0, 42]]) { /* porte avant à gauche, porte arrière à droite ; ouverte, chacune passe devant ou derrière l'autre */
        const fix = door(a0, v0, v0 + 23); for (const q of fix) q.rk = true; M.solids.push(...fix);
        M.rack.push({ grp: g, pivot: [a1, v0], off: [a0 - a1, 0, 0], solids: door(a1, v0, v0 + 23) }); }
      M.plan.push({ pts: rect(0, 8, L, 31) }, { pts: rect(w - L, 42, w, 65) }, { pts: [[0, 76], [w, 76]], open: true, dash: true });
    },
    haier: (w, d, M, it, sh) => freezerHaier(w, d, M, sh),
    valberg: (w, d, M, it, sh) => freezerValberg(w, d, M, sh),
    romo: (w, d, M, it, sh) => romoStation(w, d, M, sh),
    romobot: (w, d, M) => { M.h = 98; romoRobot(M, w / 2, d / 2, 0, Math.min(w, d) / 2); M.outline = ell(w / 2, d / 2, w / 2, d / 2, 32); },
    v15: (w, d, M, it, sh) => { const T = PL.V15.find((x) => x[0] === PL.v15Cfg(sh).col); stickVac(w, d, M, { WA: T[2], BO: T[3], AC: T[4], H: 1260, dock: it.dock }); },
    dz30: (w, d, M) => stickVac(w, d, M, { WA: '#2a2b2f', BO: '#33353a', AC: '#6f7279', H: 1106, dock: 'socle' }),
    vseau: (w, d, M, it, sh) => { /* seau Vileda UltraMax : cuve noire évasée, rebord, essoreur rouge à fente sur la moitié avant ; balai debout dans la fente (option) */
      const mop = !(sh && sh.vs && sh.vs.mop === false), BK = '#232427', IN = '#1a1b1d', RD = '#c8102e', DG = '#3a3b3e', MF = '#f3f1ec', H = 300, sv = Math.min(175, d * 0.6), s0 = sv * 0.53, s1 = sv * 0.73;
      M.lofts.push({ a: rrect(30, 25, w - 30, d - 25, 45), b: rrect(0, 0, w, d, 55), za: 14, zb: H - 22, col: BK }, { a: rrect(38, 33, w - 38, d - 33, 40), b: rrect(8, 8, w - 8, d - 8, 48), za: 22, zb: H - 22, in: true, nl: true, col: IN });
      M.solids.push({ pts: rrect(30, 25, w - 30, d - 25, 45), z0: 0, z1: 22, round: true, col: BK }, { pts: rrect(-4, -4, w + 4, d + 4, 58), holes: [rrect(8, 8, w - 8, d - 8, 48)], z0: H - 24, z1: H - 8, round: true, col: BK }); /* fond et rebord */
      M.solids.push({ pts: rrect(14, 14, w - 14, sv, 40), holes: [rect(30, s0, w - 30, s1)], z0: H - 40, z1: H, round: true, col: RD }, { pts: rect(40, s0 - 16, w - 40, s0), z0: H, z1: H + 8, col: DG }, { pts: rect(40, s1, w - 40, s1 + 16), z0: H, z1: H + 8, col: DG }); /* essoreur PowerPress */
      for (const u of [-10, w + 2]) M.solids.push({ pts: rect(u, d / 2 - 20, u + 8, d / 2 + 20), z0: H - 60, z1: H - 20, col: RD }); /* attaches de l'anse */
      M.h = H + 8; M.plan.push({ pts: rect(30, s0, w - 30, s1) }, { pts: rrect(14, 14, w - 14, sv, 40), dash: true });
      if (mop) { const cv = (s0 + s1) / 2, hu = w / 2, ZH = 1450; /* tête glissée à la verticale dans l'essoreur, manche droit */
        M.solids.push({ pts: rect(26, cv - 15, w - 26, cv - 7), z0: 138, z1: 266, col: MF }, { pts: rect(34, cv - 7, w - 34, cv + 7), z0: 145, z1: 262, col: BK }, { pts: rect(60, cv + 7, w - 60, cv + 12), z0: 170, z1: 250, col: RD });
        M.solids.push({ pts: ell(hu, cv, 16, 16, 12), z0: 262, z1: 300, round: true, col: RD }, { pts: ell(hu, cv, 13, 13, 12), z0: 300, z1: 330, round: true, col: DG }, { pts: ell(hu, cv, 11, 11, 12), z0: 330, z1: ZH - 120, round: true, col: DG });
        for (const z of [700, 1075]) M.solids.push({ pts: ell(hu, cv, 12.5, 12.5, 12), z0: z, z1: z + 25, round: true, col: RD }); /* raccords du manche en 3 parties */
        M.solids.push({ pts: ell(hu, cv, 14, 14, 12), z0: ZH - 120, z1: ZH, round: true, col: BK }, { pts: ell(hu, cv, 12, 12, 12), z0: ZH, z1: ZH + 15, round: true, col: RD });
        M.h = ZH + 15; M.plan.push({ pts: ell(hu, cv, 14, 14, 12) }); }
    },
    vbalai: (w, d, M) => { /* balai plat UltraMax posé à plat, manche appuyé contre le mur */
      const RD = '#c8102e', BK = '#232427', DG = '#3a3b3e', MF = '#f3f1ec', hd = Math.min(120, d - 20), hu = w / 2, ZT = 1400, P = (t, r, col, t0, t1) => { const v = (q) => hd / 2 + (d - 12 - hd / 2) * q, z = (q) => 60 + (ZT - 60) * q; M.lofts.push({ a: ell(hu, v(t0), r, r, 10), b: ell(hu, v(t1), r, r, 10), za: z(t0), zb: z(t1), cap: 'up', nl: t !== 0, col }); };
      M.solids.push({ pts: rrect(0, 0, w, hd, 14), z0: 0, z1: 9, round: true, col: MF }, { pts: rrect(10, 8, w - 10, hd - 8, 12), z0: 9, z1: 20, round: true, col: BK }, { pts: rrect(60, 20, w - 60, hd - 20, 20), z0: 20, z1: 28, round: true, col: RD }, { pts: rrect(110, 32, w - 110, hd - 32, 22), z0: 28, z1: 34, round: true, col: BK }, { pts: ell(hu, hd / 2, 16, 16, 12), z0: 34, z1: 60, round: true, col: RD });
      P(0, 11, DG, 0, 0.92); P(1, 12.5, RD, 0.47, 0.49); P(1, 12.5, RD, 0.75, 0.77); P(1, 14, BK, 0.9, 1); /* manche, raccords, poignée */
      M.h = ZT; M.plan.push({ pts: rrect(0, 0, w, hd, 14) }, { pts: [[hu, hd / 2], [hu, d - 12]], open: true, dash: true });
    },
    trep: (w, d, M, it, sh) => { /* table à repasser : plateau en pointe sur housse, repose-fer à grille au bout, pieds en X (tube double + barre) sur patins ; hauteur réglable, repose-fer à droite ou à gauche */
      const c = PL.trepCfg(sh), CV = PL.TREP.find((x) => x[0] === c.col)[2], BK = '#232325', RB = '#141414', TR = '#38393b', WR = '#58595c', H = c.h * 10, cv = d / 2, BL = Math.min(1220, w - 340), BW = Math.min(210, d / 2 - 12), RC = 40; M.h = H;
      const hw = (u, b) => (u < 650 ? b * Math.sqrt(Math.max(0, 1 - Math.pow(1 - u / 650, 2.2))) : u > BL - RC ? b - RC + Math.sqrt(Math.max(0, RC * RC - (u - BL + RC) ** 2)) : b);
      const us = []; for (let k = 0; k <= 16; k++) us.push(650 * (1 - Math.cos((k / 16) * Math.PI / 2))); for (let k = 0; k <= 6; k++) us.push(BL - RC + RC * Math.sin((k / 6) * Math.PI / 2));
      const side = (b, sg, u0, u1) => us.filter((u) => u >= u0 && u <= u1).map((u) => [u, cv + sg * hw(u, b)]);
      const board = (b, u0, u1) => { const top = side(b, 1, u0, u1), bot = side(b, -1, u0, u1).reverse(); if (u0 < 1) bot.pop(); return top.concat(bot); };
      M.solids.push({ pts: board(BW, 0, BL), z0: H - 26, z1: H, round: true, col: CV }, { pts: board(BW - 14, 14, BL - 10), z0: H - 46, z1: H - 26, round: true, col: BK }); /* housse et plateau métal */
      const ru0 = BL - 30, ru1 = w - 6, rv = Math.min(168, BW - RC + 2);
      M.solids.push({ pts: rrect(BL - 20, cv - rv + 18, w - 40, cv + rv - 18, 30), z0: H - 64, z1: H - 44, round: true, col: TR }, { pts: rrect(BL + 40, cv - rv + 50, w - 80, cv + rv - 50, 24), z0: H - 44, z1: H - 40, round: true, col: '#4a4b4e' }); /* repose-fer */
      M.solids.push({ pts: rect(ru0, cv - rv, ru1, cv - rv + 6), z0: H - 14, z1: H - 8, col: WR }, { pts: rect(ru0, cv + rv - 6, ru1, cv + rv), z0: H - 14, z1: H - 8, col: WR }, { pts: rect(ru1, cv - rv, w, cv + rv), z0: H - 14, z1: H - 8, col: WR }, { pts: rect(w - 6, cv - rv, w, cv - rv + 6), z0: H - 52, z1: H - 14, col: WR }, { pts: rect(w - 6, cv + rv - 6, w, cv + rv), z0: H - 52, z1: H - 14, col: WR }); /* grille */
      const L = 1050, zt = H - 48, vz = zt - 18, hx = Math.sqrt(Math.max(0, L * L - vz * vz)), uA = 480, uB = 850, fA = Math.min(w - 40, uA + hx), fB = Math.max(40, uB - hx);
      const leg = (uf, ut, v0, v1) => M.slabs.push({ face: [[uf - 12, 10], [uf + 12, 10], [ut + 12, zt], [ut - 12, zt]], v0, v1, col: BK });
      leg(fA, uA, cv - 56, cv - 36); leg(fA, uA, cv + 36, cv + 56); leg(fB, uB, cv - 16, cv + 16); /* pieds en X */
      const ix = (() => { const a1 = (zt - 18) / (uA - fA), a2 = (zt - 18) / (uB - fB), u = (a1 * fA - a2 * fB) / (a1 - a2); return [u, 18 + a1 * (u - fA)]; })();
      M.slabs.push({ face: ell(ix[0], ix[1], 9, 9, 10), v0: cv - 62, v1: cv + 62, round: true, col: '#6d6e71' }); /* axe */
      for (const ut of [uA, uB]) M.slabs.push({ face: ell(ut, zt - 4, 10, 10, 10), v0: cv - 62, v1: cv + 62, round: true, col: BK });
      for (const uf of [fA, fB]) M.slabs.push({ face: ell(uf, 16, 14, 14, 12), v0: 30, v1: d - 30, round: true, col: BK }, { face: ell(uf, 18, 18, 18, 12), v0: 0, v1: 42, round: true, col: RB }, { face: ell(uf, 18, 18, 18, 12), v0: d - 42, v1: d, round: true, col: RB }); /* patins */
      const top = side(BW, 1, 0, BL), bot = side(BW, -1, 0, BL).reverse(); bot.pop(); M.outline = top.concat([[w, cv + rv], [w, cv - rv]], bot);
      M.plan.push({ pts: rect(BL - 20, cv - rv + 18, w - 40, cv + rv - 18) }); for (const uf of [fA, fB]) M.plan.push({ pts: rect(uf - 15, 0, uf + 15, d), dash: true });
      if (c.side === 'g') mirrorU(M, w);
    },
    pana: (w, d, M, it, sh) => { /* panier PANA ECO : lattes de bambou, liseré brun, sac blanc rabattu sur le bord (2 compartiments au-delà de 50 cm), poignées en corde, couvercle à charnière qui s'ouvre d'un toucher */
      const c = PL.panaCfg(sh), T = PL.PANA.find((x) => x[0] === c.col), B = T[2], TR = T[3], WL = '#f0eee8', RP = '#ece8de', H = (it.H || 630) - 18, sw = 20; M.h = H + 18;
      let seed = 3; const jit = () => { seed = (seed * 9301 + 49297) % 233280; const k = 1 + (seed / 233280 - 0.5) * 0.12; return '#' + [1, 3, 5].map((q) => Math.min(255, Math.round(parseInt(B.slice(q, q + 2), 16) * k)).toString(16).padStart(2, '0')).join(''); };
      for (let u = 0; u < w - 1; u += sw) { const u1 = Math.min(w, u + sw); M.solids.push({ pts: rect(u, 0, u1, 8), z0: 30, z1: H - 70, col: jit() }, { pts: rect(u, d - 8, u1, d), z0: 30, z1: H - 70, col: jit() }); }
      for (let v = 8; v < d - 9; v += sw) { const v1 = Math.min(d - 8, v + sw); M.solids.push({ pts: rect(0, v, 8, v1), z0: 30, z1: H - 70, col: jit() }, { pts: rect(w - 8, v, w, v1), z0: 30, z1: H - 70, col: jit() }); } /* lattes */
      M.solids.push({ pts: rect(-2, -2, w + 2, d + 2), holes: [rect(6, 6, w - 6, d - 6)], z0: 0, z1: 30, col: TR }); for (const [u, v] of [[-2, -2], [w - 12, -2], [-2, d - 12], [w - 12, d - 12]]) M.solids.push({ pts: rect(u, v, u + 14, v + 14), z0: 30, z1: H - 70, col: TR }); /* liseré et angles */
      M.solids.push({ pts: rect(-3, -3, w + 3, d + 3), holes: [rect(4, 4, w - 4, d - 4)], z0: H - 80, z1: H, col: WL }, { pts: rect(8, 8, w - 8, d - 8), z0: 40, z1: 52, col: WL }); /* sac rabattu et fond */
      if (w >= 500) M.solids.push({ pts: rect(w / 2 - 2, 10, w / 2 + 2, d - 10), z0: 60, z1: H - 30, col: WL }); /* séparation des 2 compartiments */
      for (const u of [-14, w + 4]) M.solids.push({ pts: rect(u, d / 2 - 75, u + 10, d / 2 - 63), z0: 400, z1: 480, col: RP }, { pts: rect(u, d / 2 + 63, u + 10, d / 2 + 75), z0: 400, z1: 480, col: RP }, { pts: rect(u, d / 2 - 75, u + 10, d / 2 + 75), z0: 388, z1: 402, col: RP }); /* poignées en corde */
      const lid = [{ pts: rect(-2, -2, w + 2, 10), z0: H, z1: H + 18, col: TR }, { pts: rect(-2, d - 10, w + 2, d + 2), z0: H, z1: H + 18, col: TR }, { pts: rect(-2, 10, 10, d - 10), z0: H, z1: H + 18, col: TR }, { pts: rect(w - 10, 10, w + 2, d - 10), z0: H, z1: H + 18, col: TR }, { pts: rect(10, 10, w - 10, d - 10), z0: H, z1: H + 6, col: B }]; for (let u = 6; u < w - 7; u += sw) lid.push({ pts: rect(u, 4, Math.min(w - 6, u + sw), d - 4), z0: H + 2, z1: H + 19, col: jit() });
      M.rack = [{ solids: lid, tilt: { from: [w / 2, d + 2], dir: [1, 0], z: H + 18, ang: Math.PI / 2 } }];
      for (const q of lid) q.rk = true; M.solids.push(...lid); /* couvercle : pièce animée en visite, posé tel quel ailleurs */
      M.plan.push({ pts: rect(6, 6, w - 6, d - 6) }); if (w >= 500) M.plan.push({ pts: [[w / 2, 10], [w / 2, d - 10]], open: true, dash: true });
    },
    panierl: (w, d, M) => { /* panier à linge 40 × 31 × 50 cm : bac ajouré à rebord, plaque en façade, poignées en sangle sur les petits côtés, 4 roulettes */
      const C = '#eeebe3', DOT = '#7d7f80', H = 500, Z0 = 60, t = 5, S = '#8c8e90'; M.h = H + 60;
      M.solids.push({ pts: rect(4, 4, w - 4, 4 + t), z0: Z0, z1: H - 20, col: C }, { pts: rect(4, d - 4 - t, w - 4, d - 4), z0: Z0, z1: H - 20, col: C }, { pts: rect(4, 4, 4 + t, d - 4), z0: Z0, z1: H - 20, col: C }, { pts: rect(w - 4 - t, 4, w - 4, d - 4), z0: Z0, z1: H - 20, col: C }, { pts: rect(4, 4, w - 4, d - 4), z0: Z0, z1: Z0 + 12, col: C });
      M.solids.push({ pts: rect(0, 0, w, d), holes: [rect(12, 12, w - 12, d - 12)], z0: H - 20, z1: H, col: C }); /* rebord */
      M.slabs.push({ face: rect(w * 0.27, 392, w * 0.73, 440), v0: 1, v1: 4, col: '#f3f1ea' }); /* plaque en façade */
      const dot = (pts, z) => M.solids.push({ pts, z0: z - 4.5, z1: z + 4.5, col: DOT });
      for (let z = Z0 + 40; z <= H - 40; z += 28) { for (let u = 30; u <= w - 30; u += 26) { if (!(z > 380 && z < 452 && u > w * 0.25 && u < w * 0.75)) dot(rect(u - 4.5, 3, u + 4.5, 4.2), z); dot(rect(u - 4.5, d - 4.2, u + 4.5, d - 3), z); }
        for (let v = 30; v <= d - 30; v += 26) { dot(rect(3, v - 4.5, 4.2, v + 4.5), z); dot(rect(w - 4.2, v - 4.5, w - 3, v + 4.5), z); } } /* parois ajourées */
      for (const u of [-6, w + 1]) { M.solids.push({ pts: rect(u, 52, u + 5, 78), z0: H - 60, z1: H + 48, col: S }, { pts: rect(u, d - 78, u + 5, d - 52), z0: H - 60, z1: H + 48, col: S }, { pts: rect(u, 52, u + 5, d - 52), z0: H + 36, z1: H + 60, col: S }); } /* poignées */
      for (const [u, v] of [[32, 30], [w - 32, 30], [32, d - 48], [w - 32, d - 48]]) M.slabs.push({ face: ell(u, 26, 26, 26, 18), v0: v, v1: v + 18, round: true, col: '#e4e2dc' }), M.solids.push({ pts: rect(u - 12, v - 2, u + 12, v + 20), z0: 42, z1: Z0, col: '#d8d6d0' }); /* roulettes */
      M.plan.push({ pts: rect(12, 12, w - 12, d - 12) });
    },
    retract: (w, d, M, it, sh) => { /* étendoir rétractable : boîtier au mur (v = d), barre à crochets sur le mur d'en face (v = 0), fils qui se déroulent d'un toucher en visite 3D */
      const c = PL.retCfg(sh), zc = PL.wallLampZ(sh, it.az0 || 180), col = '#f3f3f1', n = c.fils, HD = 62, hv = d - HD, R = 25, cu = (k) => 40 + (k * (w - 80)) / (n - 1);
      M.h = zc + R; M.fill = false; M.outline = rect(0, 0, w, d);
      const box = [{ pts: rect(15, hv, w, d), z0: zc - R, z1: zc + R, col }, { pts: rect(w - 62, hv - 3, w - 26, hv), z0: zc - 6, z1: zc + 8, col: '#e7a6c6' }]; /* boîtier et bouton de blocage */
      for (const [dz, hw] of [[-20, 15], [-10, 22], [0, 25], [10, 22], [20, 15]]) box.push({ pts: rect(0, d - HD / 2 - hw, 15, d - HD / 2 + hw), z0: zc + dz - 5, z1: zc + dz + 5, col: '#e9e9e7' }); /* molette « push to lock » */
      for (let k = 0; k < n; k++) box.push({ pts: rect(cu(k) - 9, hv - 3, cu(k) + 9, hv), z0: zc - 5, z1: zc + 5, col: '#9a9c9e' }); /* sorties des fils */
      const bar = [{ pts: rect(2, 0, w - 2, 22), z0: zc - 10, z1: zc + 10, col }]; for (let k = 0; k < n; k++) bar.push({ pts: rect(cu(k) - 7, 22, cu(k) + 7, 34), z0: zc - 6, z1: zc + 6, col }); /* barre et crochets */
      M.rack = [{ solids: box, pivot: [w / 2, hv] }, { solids: bar, pivot: [w / 2, 0] }, { solids: Array.from({ length: n }, (_, k) => ({ pts: rect(cu(k) - 2, 30, cu(k) + 2, hv), z0: zc - 2, z1: zc + 2, col: '#fbfbfb' })), stretch: { from: [w / 2, hv], dir: [0, -1] } }]; /* boîtier et barre fixes mais touchables : un toucher déroule ou range les fils */
      for (const q of box.concat(bar)) q.rk = true; M.solids.push(...box, ...bar); /* rk : déjà dans les pièces touchables de la visite */
      M.plan.push({ pts: rect(15, hv, w, d) }, { pts: rect(2, 0, w - 2, 22) }); for (let k = 0; k < n; k++) M.plan.push({ pts: [[cu(k), 34], [cu(k), hv]], open: true, dash: true });
    },
    etendoir: (w, d, M, it, sh) => { /* étendoir mural KROMS : rail et embouts fixes ; bras et barres = pièces animées (dépliage d'un toucher en visite 3D) */
      const col = PL.etdCfg(sh).col === 'noir' ? '#27282b' : '#f2f2f0', zt = PL.wallLampZ(sh, it.az0 || 170), Z0 = zt - 105, RD = 14, HV = d - 40, AL = Math.min(w / 2 - 2, HV), AT = 6, nb = 6;
      M.h = zt; M.fill = false; M.outline = rect(0, 0, w, d);
      const rail = [{ pts: rect(0, d - RD, w, d), z0: Z0, z1: zt, col }, { pts: rect(0, HV, 18, d - RD), z0: Z0, z1: zt, col }, { pts: rect(w - 18, HV, w, d - RD), z0: Z0, z1: zt, col }];
      for (const q of rail) q.rk = true; M.solids.push(...rail);
      M.rack = [{ solids: rail, pivot: [w / 2, d] }, { solids: [{ pts: rect(0, HV - AL, AT, HV), z0: Z0, z1: zt, col }, { pts: rect(AT, HV - AL + 20, AT + 8, HV - 10), z0: Z0 + 6, z1: Z0 + 18, col }], pivot: [0, HV], ang: Math.PI / 2 }, { solids: [{ pts: rect(w - AT, HV - AL, w, HV), z0: Z0, z1: zt, col }, { pts: rect(w - AT - 8, HV - AL + 20, w - AT, HV - 10), z0: Z0 + 6, z1: Z0 + 18, col }], pivot: [w, HV], ang: -Math.PI / 2 }];
      for (let k = 0; k < nb; k++) { const vo = 34 + k * ((HV - 80) / (nb - 1)), zo = Z0 + 14 + k * 13, vc = d - 27, zc = Z0 + 12 + k * 15;
        M.rack.push({ solids: [{ pts: rect(AT + 2, vo - 7, w - AT - 2, vo + 7), z0: zo - 7, z1: zo + 7, col }], pivot: [w / 2, vo], off: [0, vc - vo, zc - zo] }); M.plan.push({ pts: [[AT, vo], [w - AT, vo]], open: true, dash: true }); }
      M.plan.push({ pts: rect(0, d - RD, w, d) }, { pts: rect(0, 0, w, d - RD), dash: true });
    },
    etag5: (w, d, M, it, sh) => { /* étagère Arrocco 50 × 31 × 183 : joues et dessus de 18 mm, socle en retrait de 7,7 cm, 5 cases de 32,9 cm, fond 3 mm */
      const col = PL.etagCfg(sh).col === 'noir' ? '#28292c' : '#f3f3f1', H = 1830, t = 18, P = 77, cs = (H - t - P - t - 4 * t) / 5; M.h = H;
      M.solids.push({ pts: rect(0, 0, t, d), z0: 0, z1: H, col }, { pts: rect(w - t, 0, w, d), z0: 0, z1: H, col }, { pts: rect(t, 0, w - t, d), z0: H - t, z1: H, col }, { pts: rect(t, 22, w - t, 40), z0: 0, z1: P, col }, { pts: rect(t, 0, w - t, d - 6), z0: P, z1: P + t, col }, { pts: rect(t, d - 6, w - t, d - 3), z0: P + t, z1: H - t, col });
      for (let k = 1; k <= 4; k++) { const z0 = P + t + k * cs + (k - 1) * t; M.solids.push({ pts: rect(t, 2, w - t, d - 6), z0, z1: z0 + t, col }); }
      M.plan.push({ pts: rect(t, 0, w - t, d - 6) });
    },
    washer: (w, d, M, it, sh) => laundry(w, d, M, sh, 'bosch'),
    dryer: (w, d, M, it, sh) => laundry(w, d, M, sh, 'aeg'),
    pendel3: (w, d, M, it, sh, env) => pendel3(w, d, M, sh, env),
    cassian: (w, d, M, it, sh) => cassian(w, d, M, sh),
    /* miroir de maquillage LED : panneau blanc de 2 cm, bande LED autour du miroir, loupe ronde en haut à droite ; posé sur un pied de 12 cm ou fixé au mur */
    mirled: (w, d, M, it, sh) => {
      const mur = !!it.mur, H = 460, T = 20, z0 = mur ? PL.wallLampZ(sh, it.az0) - H / 2 : 20, vf = mur ? Math.max(0, d - T) : Math.min(d - T - 25, 70), WH = '#f4f4f2', z1 = z0 + H, LW = '#f8f6f0';
      M.dash = true; M.h = z1; M.fill = !mur;
      if (!mur) M.solids.push({ pts: rrect(8, 0, w - 8, d, 12), z0: 0, z1: 20, col: WH, round: true }); /* pied */
      M.slabs.push({ face: rrect(0, z0, w, z1, 30), v0: vf, v1: vf + T, round: true, col: WH }, { face: rect(44, z0 + 44, w - 44, z1 - 44), v0: vf - 3, v1: vf, mat: 'mirror' });
      M.glow.push({ pts: rect(24, vf - 2, w - 24, vf), z0: z1 - 40, z1: z1 - 24, col: LW, k: 1.5 }, { pts: rect(24, vf - 2, w - 24, vf), z0: z0 + 24, z1: z0 + 40, col: LW, k: 1.5 }, { pts: rect(24, vf - 2, 40, vf), z0: z0 + 40, z1: z1 - 40, col: LW, k: 1.5 }, { pts: rect(w - 40, vf - 2, w - 24, vf), z0: z0 + 40, z1: z1 - 40, col: LW, k: 1.5 }); /* bande LED */
      const lu = w - 44 - 95, lz = z1 - 44 - 80; M.slabs.push({ face: ell(lu, lz, 46, 46, 28), v0: vf - 8, v1: vf - 3, round: true, col: WH }, { face: ell(lu, lz, 40, 40, 28), v0: vf - 10, v1: vf - 8, round: true, mat: 'mirror' }); /* loupe x10 */
      for (const k of [-1, 0, 1]) M.lines.push([[w / 2 + k * 22 - 4, vf - 4, z0 + 60], [w / 2 + k * 22 + 4, vf - 4, z0 + 60]]); /* touches tactiles */
      M.plan.push({ pts: rect(0, vf, w, vf + T) }); M.lamps = [z1 - 32, z0 + 32].map((z) => ({ u: w / 2, v: vf - 25, z, part: 0.5, gain: 1, ns: true })); /* la lumière part de la bande LED, pas du milieu du miroir */
    },
    /* applique MUSIK : barre chromée contre le mur (v = d), 4 douilles et 4 ampoules globe opalines devant ; horizontale au-dessus d'un miroir ou verticale à côté */
    musik: (w, d, M, it, sh) => {
      const V = it.ori === 'v', zc = PL.wallLampZ(sh, it.az0), CH = '#aeb3b9', BD = 37, L = 600, vc = d - 99, uc = w / 2, pos = [0, 1, 2, 3].map((k) => -L / 2 + (L * (k + 0.5)) / 4);
      M.fill = false; M.dash = true; M.h = zc + (V ? L / 2 : 25); M.outline = rect(0, 0, w, d);
      if (V) M.solids.push({ pts: rect(uc - BD / 2, d - 40, uc + BD / 2, d), z0: zc - L / 2, z1: zc + L / 2, col: CH, round: true });
      else M.solids.push({ pts: rect(uc - L / 2, d - 40, uc + L / 2, d), z0: zc - BD / 2, z1: zc + BD / 2, col: CH, round: true }); /* barre */
      for (const p of pos) { const bu = V ? uc : uc + p, bz = V ? zc + p : zc;
        M.slabs.push({ face: ell(bu, bz, 15, 15, 16), v0: d - 77, v1: d - 40, round: true, col: CH }); /* douille */
        M.glow.push({ pts: ell(bu, vc, 14, 14, 18), z0: bz - 22, z1: bz - 14, round: true, col: '#f7f5ef', k: 1.4 }, { pts: ell(bu, vc, 22, 22, 22), z0: bz - 14, z1: bz + 14, round: true, col: '#f7f5ef', k: 1.4 }, { pts: ell(bu, vc, 14, 14, 18), z0: bz + 14, z1: bz + 22, round: true, col: '#f7f5ef', k: 1.4 }); /* ampoule globe */
        M.plan.push({ pts: ell(bu, vc, 22, 22, 18) }); }
      M.plan.push({ pts: V ? rect(uc - BD / 2, d - 77, uc + BD / 2, d) : rect(uc - L / 2, d - 77, uc + L / 2, d) });
      M.lamps = [0, 1].map((k) => ({ u: V ? uc : uc + (k ? L / 4 : -L / 4), v: vc, z: V ? zc + (k ? L / 4 : -L / 4) : zc, part: 0.5, gain: 1 }));
    },
    /* applique Lightess : platine ronde contre le mur (v = d), bras horizontal vers une douille dorée posée sur l'abat-jour cylindrique (ouvert en bas) ;
       az = centre de la platine ; l'abat-jour en lin s'illumine, l'ampoule éclaire surtout vers le bas */
    lightess: (w, d, M, it, sh) => {
      const c = PL.lightessCfg(sh), F = PL.LIGHTESS.find((x) => x[0] === c), MET = F[2], SH = F[3], zc = PL.wallLampZ(sh, it.az0), cu = w / 2, rs = Math.min(60, w / 2, d / 2), cv = rs, zt = zc - 24, zb = zc - 147, rp = Math.min(60, w / 2), TP = 22;
      M.h = zc + rp; M.fill = false; M.dash = true; M.outline = ell(cu, cv, rs, rs, 32);
      M.slabs.push({ face: ell(cu, zc, rp, rp, 28), v0: d - TP, v1: d, round: true, col: MET }); /* platine */
      M.slabs.push({ face: ell(cu - rp * 0.45, zc - rp * 0.68, 10, 10, 14), v0: d - TP - 16, v1: d - TP, round: true, col: MET }); /* bouton du variateur */
      M.slabs.push({ face: ell(cu, zc, 12, 12, 14), v0: d - TP - 22, v1: d - TP, round: true, col: MET }, { face: ell(cu, zc, 7, 7, 12), v0: cv + 20, v1: d - TP - 22, round: true, col: MET }); /* rotule et bras */
      M.solids.push({ pts: ell(cu, cv, 22, 22, 16), z0: zt, z1: zc + 28, round: true, col: MET }); /* douille */
      const ring = ell(cu, cv, rs, rs, 36), inner = ell(cu, cv, rs - 3, rs - 3, 36), cap = { pts: ring, holes: [ell(cu, cv, 22, 22, 16)], z0: zt - 3, z1: zt, col: SH, k: 0.4 }, side = { pts: ring, holes: [inner], z0: zb, z1: zt - 3, round: true, col: SH, k: 0.55 };
      if (c === 'noirnoir') M.solids.push(cap, side); else M.glow.push(side, cap); /* lin : l'abat-jour s'éclaire ; noir : opaque */
      M.glow.push({ pts: ell(cu, cv, rs - 12, rs - 12, 28), z0: zb + 30, z1: zb + 33, round: true, col: '#f6f3ec', k: 1.6 }); /* ampoule vue par-dessous */
      M.lamps = [{ u: cu, v: cv, z: zb + 60, kind: 'point', part: 0.4, ns: true }, { u: cu, v: cv, z: zb + 20, kind: 'spot', dir: -1, angle: 0.8, part: 0.6, gain: 2.2 }]; /* halo diffus sans ombre (la douille ferait une tache au plafond), cône vers le bas */
      M.plan.push({ pts: ring }, { pts: rect(cu - rp, d - TP, cu + rp, d) }, { pts: [[cu, cv + rs], [cu, d - TP]], open: true });
    },
    boho: (w, d, M, it, sh, env) => boho(w, d, M, env),
    rondo: (w, d, M, it, sh, env) => rondo(w, d, M, env, it),
    spotlum: (w, d, M, it, sh, env) => spotLum(w, d, M, env, it),
    fleur5: (w, d, M, it, sh, env) => fleur5(w, d, M, env),
    plante: (w, d, M, it, sh) => plante(w, d, M, it, sh),
    stefania: (w, d, M, it, sh, env) => stefania(w, d, M, env),
    lampe: (w, d, M, it, sh) => lampe(w, d, M, it, sh),
    harper: (w, d, M, it, sh) => harper(w, d, M, sh),
    trevtv: (w, d, M, it) => trevtv(w, d, M, it),
    kingston: (w, d, M, it, sh) => kingston(w, d, M, sh),
    brimcoif: (w, d, M, it, sh) => brimcoif(w, d, M, sh),
    arezzo: (w, d, M, it, sh) => arezzo(w, d, M, sh),
    trevtable: (w, d, M) => trevtable(w, d, M),
    tv: (w, d, M, it, sh) => tvSet(w, d, M, it, sh),
    miroir: (w, d, M) => { M.dash = true; M.h = 2110; M.solids.push({ pts: rect(0, 0, w, d), z0: 1150, z1: 2110 }); M.lines.push([[w / 2, 0, 1150], [w / 2, 0, 2110]]); M.plan.push({ pts: [[w / 2, 0], [w / 2, d]], open: true, dash: true }); },
    colonnesdb: (w, d, M) => { M.h = 1920; M.solids.push({ pts: rect(0, 0, w, d), z0: 0, z1: 1920 }); for (const z of [640, 1280]) M.lines.push([[0, 0, z], [w, 0, z]]); M.plan.push({ pts: [[0, 0], [w, d]], open: true }); },
    colonnelavage: (w, d, M) => { M.h = 1700; M.solids.push({ pts: rect(0, 0, w, d), z0: 0, z1: 1700 }); M.lines.push([[0, -1, 850], [w, -1, 850]]); for (const zc of [430, 1280]) { const c = ell(w / 2, zc, 160, 160, 20); c.forEach((p, k) => { const q = c[(k + 1) % c.length]; M.lines.push([[p[0], -1, p[1]], [q[0], -1, q[1]]]); }); } M.plan.push({ pts: [[0, 0], [w, d]], open: true }, { pts: [[w, 0], [0, d]], open: true }); },
    secheserv: (w, d, M) => { M.h = 1400; M.dash = false; for (const u of [0, w - 30]) M.solids.push({ pts: rect(u, 0, u + 30, d), z0: 200, z1: 1400 }); for (let z = 260; z < 1400; z += 120) M.solids.push({ pts: rect(30, d * 0.3, w - 30, d * 0.7), z0: z, z1: z + 22 }); },
    lavemains: (w, d, M) => { M.h = 900; M.solids.push({ pts: rect(0, 0, w, d), z0: 760, z1: 860 }); const b = ell(w / 2, d * 0.42, w * 0.34, d * 0.3); M.plan.push({ pts: b }); M.lines.push(...ring3(b, 862)); tap(w / 2, d - 40, 860, M); },
    wcsusp: (w, d, M) => { M.outline = bowl(0, w, 0, d, 200); const ins = bowl(60, w - 60, 70, d - 40, 160); M.plan.push({ pts: ins }); M.solids.push({ pts: M.outline, z0: 180, z1: 400 }, { pts: M.outline, z0: 400, z1: 420 }); M.lines.push(...ring3(ins, 421)); M.solids.push({ pts: rect(w / 2 - 120, d - 10, w / 2 + 120, d), z0: 1000, z1: 1150 }); M.h = 420; },
    wcposer: (w, d, M) => { const tk = 180; const B = bowl(0, w, 0, d - tk, 150); M.outline = B.slice(0, B.length - 2).concat([[w, d - tk], [w - 10, d - tk], [w - 10, d], [10, d], [10, d - tk], [0, d - tk]]); const ins = bowl(60, w - 60, 70, d - tk - 30, 120); M.plan.push({ pts: rect(10, d - tk, w - 10, d) }, { pts: ins }); M.solids.push({ pts: bowl(w * 0.22, w * 0.78, 90, d - tk - 20, 100), z0: 0, z1: 300 }, { pts: B, z0: 300, z1: 400 }, { pts: B, z0: 400, z1: 420 }, { pts: rect(10, d - tk, w - 10, d), z0: 380, z1: 800 }); M.lines.push(...ring3(ins, 421)); M.h = 800; },
    wccoffre: (w, d, M) => { const cf = 200, bw = 360, u0 = (w - bw) / 2; M.outline = [[0, d - cf], [u0, d - cf]].concat(bowl(u0, u0 + bw, 0, d - cf, 200).slice(2, -2), [[u0 + bw, d - cf], [w, d - cf], [w, d], [0, d]]); const ins = bowl(u0 + 60, u0 + bw - 60, 70, d - cf - 40, 160); M.plan.push({ pts: [[0, d - cf], [w, d - cf]], open: true }, { pts: ins }); M.solids.push({ pts: rect(0, d - cf, w, d), z0: 0, z1: 1120 }, { pts: bowl(u0, u0 + bw, 0, d - cf, 200), z0: 180, z1: 420 }, { pts: rect(w / 2 - 120, d - cf - 10, w / 2 + 120, d - cf), z0: 860, z1: 1010 }); M.lines.push(...ring3(ins, 421)); M.h = 1120; },
    // Kallax : flancs, dessus et dessous de 4 cm, cloisons et tablettes de 1,5 cm, cases égales (33,5 cm) ; dos ouvert.
    // Debout ou couché (orient) ; le dessus et chaque case sont des étages où poser une machine
    kallax: (w, d, M, it, sh) => {
      const [nc, nr] = PL.kallaxGrid(it, sh), T = 40, t = 15, H = PL.kallaxSize(nr), cw = (w - 2 * T - (nc - 1) * t) / nc, ch = (H - 2 * T - (nr - 1) * t) / nr; M.h = H;
      const U = (c) => T + c * (cw + t), Z = (r) => T + r * (ch + t);
      M.solids.push({ pts: rect(0, 0, T, d), z0: 0, z1: H }, { pts: rect(w - T, 0, w, d), z0: 0, z1: H }, { pts: rect(T, 0, w - T, d), z0: 0, z1: T }, { pts: rect(T, 0, w - T, d), z0: H - T, z1: H });
      for (let r = 1; r < nr; r++) M.solids.push({ pts: rect(T, 0, w - T, d), z0: Z(r) - t, z1: Z(r) });
      for (let r = 0; r < nr; r++) for (let c = 1; c < nc; c++) M.solids.push({ pts: rect(U(c) - t, 0, U(c), d), z0: Z(r), z1: Z(r) + ch });
      for (let c = 1; c < nc; c++) M.plan.push({ pts: [[U(c) - t / 2, 0], [U(c) - t / 2, d]], open: true, dash: true });
      M.plan.push({ pts: [[T, 0], [w - T, 0]], open: true });
      M.decks = [{ pts: rect(0, 0, w, d), z: H, name: 'dessus', top: true, th: T }];
      for (let r = 0; r < nr; r++) for (let c = 0; c < nc; c++) M.decks.push({ pts: rect(U(c), 0, U(c) + cw, d), z: Z(r), name: `case ${r + 1}·${c + 1}`, r, th: r ? t : T });
    },
    billy: (w, d, M, it, sh) => billy(w, d, M, it, sh),
    ivar: (w, d, M, it) => shelf(w, d, M, (it.H || 179) * 10, [1, 5], 0, 20, false, true),
    // BESTÅ banc TV : caisson de 40 cm de profondeur, façades rapportées de 2 cm (une par tranche de 60 cm), ouverture par pression, sans poignée
    besta: (w, d, M) => {
      const H = 390, vf = 20, n = Math.max(1, Math.round(w / 600)), fw = w / n; M.h = H;
      M.solids.push({ pts: rect(0, vf, w, d), z0: 0, z1: H });
      for (let i = 0; i < n; i++) M.solids.push({ pts: rect(i * fw + 1.5, 0, (i + 1) * fw - 1.5, vf), z0: 2, z1: H - 2, fr: true });
      for (let i = 1; i < n; i++) M.lines.push([[i * fw, -1, 2], [i * fw, -1, H - 2]]);
      M.plan.push({ pts: [[0, vf], [w, vf]], open: true });
      M.decks = [{ pts: rect(0, 0, w, d), z: H, name: 'dessus', top: true }];
    },
    // séparateur Tuenra : plinthe, dessus, colonne de 5 cases ouvertes des deux côtés, remplissage au choix dans le reste ; u en miroir quand la colonne est à droite
    tuenra: (w, d, M, it, sh) => {
      const c = PL.tuenraCfg(sh), WD = PL.TUENRA.fin.find((x) => x[0] === c.fin)[2], MET = '#1d1d1f', H = 1900, TT = 25, T = 18, ZB = c.motif === 'lattes' ? 100 : 150, zt = H - TT, CW = Math.min(300, w * 0.45), Wo = w - CW, vc = d / 2; M.h = H;
      const X = (u) => (c.side === 'd' ? w - u : u), R = (u0, u1, v0, v1) => rect(Math.min(X(u0), X(u1)), v0, Math.max(X(u0), X(u1)), v1);
      const box = (u0, u1, v0, v1, z0, z1, col) => M.solids.push({ pts: R(u0, u1, v0, v1), z0, z1, col });
      box(0, w, 0, d, 0, ZB, WD); box(0, w, 0, d, zt, H, WD); box(0, T, 0, d, ZB, zt, WD); box(CW - T, CW, 0, d, ZB, zt, WD); /* plinthe, dessus, joues de la colonne */
      const P = [284, 284, 284, 534, 284], k = (zt - ZB - 4 * T) / P.reduce((a, b) => a + b, 0); let z = ZB; M.decks = [{ pts: rect(0, 0, w, d), z: H, name: 'dessus', top: true, th: TT }];
      P.forEach((ph, i) => { M.decks.push({ pts: R(T, CW - T, 0, d), z, name: `case ${i + 1}`, r: i, th: T }); z += ph * k; if (i < 4) { box(T, CW - T, 0, d, z, z + T, WD); z += T; } });
      M.plan.push({ pts: [[X(CW), 0], [X(CW), d]], open: true });
      if (c.motif === 'tubes') for (let i = 0; i < 7; i++) { const u = X(CW + (Wo * (i + 0.5)) / 7), o = ell(u, vc, 14, 14, 14); M.solids.push({ pts: o, z0: ZB, z1: zt, round: true, col: MET }); M.plan.push({ pts: o }); }
      else if (c.motif === 'cadres') { /* 3 cadres en tube carré de 20 mm : carré en haut, rectangle étroit au milieu relié par deux barrettes, bande en bas */
        const fw = Wo * 0.25, g = (Wo - 3 * fw) / 4, b = 20, fh = zt - ZB, v0 = vc - b / 2, v1 = vc + b / 2, bar = (u0, u1, z0, z1) => box(u0, u1, v0, v1, z0, z1, MET);
        for (let i = 0; i < 3; i++) { const a = CW + g + i * (fw + g), e = a + fw, m = (a + e) / 2, iw = fw * 0.23, zA = ZB + fh * 0.16, zB = ZB + fh * 0.832, zi0 = ZB + fh * 0.28, zi1 = ZB + fh * 0.73;
          bar(a, a + b, ZB, zt); bar(e - b, e, ZB, zt); bar(a + b, e - b, zt - b, zt); bar(a + b, e - b, ZB, ZB + b); bar(a + b, e - b, zA - b / 2, zA + b / 2); bar(a + b, e - b, zB - b / 2, zB + b / 2);
          bar(m - iw, m - iw + b, zi0, zi1); bar(m + iw - b, m + iw, zi0, zi1); bar(m - iw + b, m + iw - b, zi1 - b, zi1); bar(m - iw + b, m + iw - b, zi0, zi0 + b); bar(m - b / 2, m + b / 2, zi1, zB - b / 2); bar(m - b / 2, m + b / 2, zA + b / 2, zi0);
          M.plan.push({ pts: R(a, e, v0, v1) }); } }
      else { /* lattes de 45 × 20, tablette à 70 cm, planche à patères devant (4 crochets noirs) */
        const sw = 45, g = (Wo - 7 * sw) / 7;
        for (let i = 0; i < 7; i++) { const a = CW + g / 2 + i * (sw + g); box(a, a + sw, vc - 10, vc + 10, ZB, zt, WD); M.plan.push({ pts: R(a, a + sw, vc - 10, vc + 10) }); }
        box(CW, w, 15, d - 15, 680, 705, WD); M.decks.push({ pts: R(CW, w, 15, d - 15), z: 705, name: 'tablette', th: 25 });
        const rv = vc - 10; box(CW, w - 20, rv - 18, rv, 1640, 1760, WD);
        for (let i = 0; i < 4; i++) { const u = CW + (Wo * (i + 0.6)) / 4.2; box(u - 12, u + 12, rv - 24, rv - 18, 1665, 1735, MET); box(u - 5, u + 5, rv - 80, rv - 24, 1700, 1712, MET); box(u - 5, u + 5, rv - 92, rv - 80, 1700, 1745, MET); box(u - 5, u + 5, rv - 60, rv - 24, 1650, 1660, MET); box(u - 5, u + 5, rv - 70, rv - 60, 1650, 1680, MET); } } /* planche à patères, crochets doubles */
    },
    murale: (w, d, M) => { M.dash = true; M.h = 1450; M.solids.push({ pts: rect(0, 0, w, d), z0: 1400, z1: 1450 }); },
    // piano d'étude : joues jusqu'au sol, clavier 88 touches, caisse haute de 30 cm, pupitre, couvercle à 1,24 m, 3 pédales
    pianodroit: (w, d, M) => {
      const cw = 55, du = 300; M.h = 1240;
      for (const u of [0, w - cw]) M.solids.push({ pts: rect(u, 0, u + cw, d), z0: 0, z1: 760 }, { pts: rect(u, d - du, u + cw, d), z0: 760, z1: 1220 });
      M.solids.push({ pts: rect(cw, d - 320, w - cw, d), z0: 0, z1: 40 }, { pts: rect(cw, d - 330, w - cw, d), z0: 40, z1: 640 }); // socle et panneau bas
      M.solids.push({ pts: rect(cw, 40, w - cw, d - du), z0: 640, z1: 700 }); // sommier du clavier
      keyboard(M, w, 60, 210, 700);
      M.solids.push({ pts: rect(cw, 210, w - cw, d - du), z0: 700, z1: 800 }, { pts: rect(cw, d - du, w - cw, d), z0: 640, z1: 1220 }); // cylindre et caisse haute
      M.solids.push({ pts: rect(w * 0.24, d - du - 45, w * 0.76, d - du), z0: 840, z1: 858 }, { pts: rect(w * 0.22, d - du - 18, w * 0.78, d - du), z0: 858, z1: 1080 }); // pupitre
      M.solids.push({ pts: rect(0, d - du - 12, w, d), z0: 1220, z1: 1240 }); // couvercle
      for (const k of [-1, 0, 1]) M.solids.push({ pts: rect(w / 2 + k * 65 - 13, d - 430, w / 2 + k * 65 + 13, d - 330), z0: 45, z1: 62 });
      M.plan.push({ pts: [[cw, d - du], [w - cw, d - du]], open: true }, { pts: [[cw, 0], [cw, d - du]], open: true }, { pts: [[w - cw, 0], [w - cw, d - du]], open: true });
    },
    pianonum: (w, d, M) => {
      const sw = 40, db = 230; M.h = 880;
      for (const u of [0, w - sw]) M.solids.push({ pts: rect(u, 0, u + sw, d), z0: 0, z1: 880 });
      M.solids.push({ pts: rect(sw, d - 20, w - sw, d), z0: 120, z1: 650 }, { pts: rect(sw, 0, w - sw, d - db), z0: 640, z1: 700 }, { pts: rect(sw, d - db, w - sw, d), z0: 640, z1: 880 });
      keyboard(M, w, 15, 165, 700);
      M.solids.push({ pts: rect(w * 0.2, d - db + 30, w * 0.8, d - db + 48), z0: 880, z1: 1130 });
      M.solids.push({ pts: rect(w / 2 - 140, d - 200, w / 2 + 140, d - 40), z0: 0, z1: 45 }); for (const k of [-1, 0, 1]) M.solids.push({ pts: rect(w / 2 + k * 65 - 13, d - 300, w / 2 + k * 65 + 13, d - 200), z0: 35, z1: 50 });
      M.plan.push({ pts: [[sw, d - db], [w - sw, d - db]], open: true });
    },
    banquette: (w, d, M) => { M.h = 500; M.solids.push({ pts: rect(0, 0, w, d), z0: 440, z1: 500 }); for (const [u, v] of [[20, 20], [w - 60, 20], [w - 60, d - 60], [20, d - 60]]) M.solids.push({ pts: rect(u, v, u + 40, v + 40), z0: 0, z1: 440 }); M.plan.push({ pts: rect(25, 25, w - 25, d - 25) }); },
    // table basse carrée : pieds carrés aux angles, ceinture large de 8 cm, plateau de verre encastré dans le cadre, tablette basse pleine entre les pieds
    /* lit Emma Original : cadre tapissé aux angles arrondis (parois de 25 mm autour du matelas), pieds ronds en bois, sommier à lattes,
       tête de lit tapissée sur 2 montants noirs fixés au dos du cadre ; la tête de lit est à v = d (contre le mur) */
    emma: (w, d, M, it, sh) => {
      const c = PL.emmaCfg(sh), FAB = PL.EMMA.col.find((x) => x[0] === c.col)[2], WOOD = '#c9a274', POST = '#2a2a2c', SLAT = '#d6b98c', MAT = '#f3f1ec', PIL = '#f7f6f2';
      const HB = 30, D = d - HB, RIM = 25, ZL = 200, ZT = 330, ZS = 290, ZM = ZS + 250, HT = 900, ZH = 500, TH = 50; M.h = HT;
      M.solids.push({ pts: rrect(0, 0, w, D, 30), holes: [rect(RIM, RIM, w - RIM, D - RIM)], z0: ZL, z1: ZT, col: FAB }); /* cadre tapissé */
      const legAt = [[80, 80], [w - 80, 80], [w - 80, D - 80], [80, D - 80]]; if (w >= 1200) legAt.push([w / 2, D / 2]);
      for (const [u, v] of legAt) for (let k = 0; k < 4; k++) M.solids.push({ pts: ell(u, v, 18 + 2 * k, 18 + 2 * k, 14), z0: k * 50, z1: (k + 1) * 50, round: true, col: WOOD }); /* pieds fuselés */
      M.solids.push({ pts: rect(RIM, D / 2 - 30, w - RIM, D / 2 + 30), z0: ZS - 80, z1: ZS - 20, col: POST }); /* traverse centrale */
      if (c.mat) {
        M.solids.push({ pts: rect(RIM + 2, RIM + 2, w - RIM - 2, D - RIM - 2), z0: ZS - 20, z1: ZS, col: SLAT });
        const mt = rrect(RIM + 4, RIM + 4, w - RIM - 4, D - RIM - 4, 45); M.solids.push({ pts: mt, z0: ZS, z1: ZM, round: true, col: MAT }); M.plan.push({ pts: mt });
        const pw = Math.min(700, (w - 2 * RIM - 60) / 2), n = w - 2 * RIM > 1300 ? 2 : 1;
        for (let i = 0; i < n; i++) { const cu = n === 2 ? w / 2 + (i ? 1 : -1) * (pw / 2 + 15) : w / 2, p = rrect(cu - pw / 2, D - RIM - 90 - 450, cu + pw / 2, D - RIM - 90, 90); M.solids.push({ pts: p, z0: ZM, z1: ZM + 100, round: true, col: PIL }); M.plan.push({ pts: p }); }
      } else { /* sommier à lattes de 50 mm, visible sans matelas */
        const n = 28, g = (D - 2 * RIM - n * 50) / (n + 1); for (let i = 0; i < n; i++) { const v = RIM + g + i * (50 + g); M.solids.push({ pts: rect(RIM + 2, v, w - RIM - 2, v + 50), z0: ZS - 20, z1: ZS, col: SLAT }); }
        M.plan.push({ pts: rect(RIM, RIM, w - RIM, D - RIM) }); }
      const pu = [w * 0.22, w * 0.78]; for (const u of pu) M.solids.push({ pts: rect(u - 20, D, u + 20, d - 2), z0: ZL + 20, z1: ZH + 120, col: POST }); /* montants de la tête de lit */
      M.slabs.push({ face: rrect(0, ZH, w, HT, 70), v0: d - TH, v1: d, round: true, col: FAB }); /* tête de lit tapissée, angles arrondis */
      M.plan.push({ pts: rect(0, d - TH, w, d) });
    },
    /* chevet Sklum Walia : caisson aux angles verticaux arrondis (placage chêne), porte vitrée sur toute la partie plate de la façade,
       étagère intérieure, socle arrondi en retrait ; la façade est à v = 0 */
    walia: (w, d, M) => {
      const OAK = '#c09062', IN = '#b38254', H = 480, ZB = 60, T = 18, R = Math.min(90, d / 3, w / 3), DH = 390, z0 = ZB + (H - ZB - DH) / 2, z1 = z0 + DH, st = 45, rl = 45; M.h = H;
      const out = rrect(0, 0, w, d, R), inn = rrect(T, T, w - T, d - T, R - T); M.outline = out;
      const pw = Math.min(w - 80, 470), pd = Math.min(d - 80, 320); M.solids.push({ pts: rrect((w - pw) / 2, (d - pd) / 2, (w + pw) / 2, (d + pd) / 2, 60), z0: 0, z1: ZB, round: true, col: OAK }); /* socle en retrait */
      M.solids.push({ pts: out, z0: ZB, z1: z0, round: true, col: OAK }, { pts: out, z0: z1, z1: H, round: true, col: OAK }); /* fond et dessus */
      M.solids.push({ pts: out.concat(inn.slice().reverse()), z0: z0, z1: z1, col: OAK }); /* flancs arrondis et dos, ouverts sur la porte */
      const zs = (z0 + z1) / 2; M.solids.push({ pts: inn, z0: zs - 9, z1: zs + 9, col: IN }); /* étagère fixe huilée */
      const u0 = R, u1 = w - R; /* porte : cadre en chêne, vitre trempée (lignes) */
      M.solids.push({ pts: rect(u0, 0, u0 + st, T), z0, z1, col: OAK }, { pts: rect(u1 - st, 0, u1, T), z0, z1, col: OAK }, { pts: rect(u0 + st, 0, u1 - st, T), z0, z1: z0 + rl, col: OAK }, { pts: rect(u0 + st, 0, u1 - st, T), z0: z1 - rl, z1, col: OAK });
      const gv = T / 2, ga = u0 + st, gb = u1 - st, gz0 = z0 + rl, gz1 = z1 - rl, iw = gb - ga, ih = gz1 - gz0;
      M.lines.push([[ga, gv, gz0], [gb, gv, gz0]], [[gb, gv, gz0], [gb, gv, gz1]], [[gb, gv, gz1], [ga, gv, gz1]], [[ga, gv, gz1], [ga, gv, gz0]]);
      for (const [a0, b0, a1, b1] of [[0.15, 0.5, 0.4, 0.8], [0.3, 0.38, 0.62, 0.72]]) M.lines.push([[ga + iw * a0, -1, gz0 + ih * b0], [ga + iw * a1, -1, gz0 + ih * b1]]); /* reflets */
      M.plan.push({ pts: [[u0, T], [u1, T]], open: true });
      M.decks = [{ pts: out, z: H, name: 'plateau', top: true }, { pts: inn, z: zs + 9, name: 'étagère', r: 1, th: 18 }];
    },
    basseverre: (w, d, M) => {
      const H = 430, lg = 60, fr = 115, zc = H - 80, zs0 = 45, zs1 = 95; M.h = H;
      for (const [u, v] of [[0, 0], [w - lg, 0], [w - lg, d - lg], [0, d - lg]]) M.solids.push({ pts: rect(u, v, u + lg, v + lg), z0: 0, z1: zc });
      M.solids.push({ pts: rect(0, 0, w, fr), z0: zc, z1: H }, { pts: rect(0, d - fr, w, d), z0: zc, z1: H }, { pts: rect(0, fr, fr, d - fr), z0: zc, z1: H }, { pts: rect(w - fr, fr, w, d - fr), z0: zc, z1: H }); // cadre
      M.solids.push({ pts: rect(lg, lg, w - lg, d - lg), z0: zs0, z1: zs1 }); // tablette basse
      const g = rect(fr - 12, fr - 12, w - fr + 12, d - fr + 12), zg = H - 14; M.lines.push(...ring3(g, zg)); // verre posé en feuillure
      const rf = [[0.3, 0.12, 0.12, 0.3], [0.55, 0.12, 0.12, 0.55]].map(([a, b, c, e]) => [[fr + (w - 2 * fr) * a, fr + (d - 2 * fr) * b, zg], [fr + (w - 2 * fr) * c, fr + (d - 2 * fr) * e, zg]]);
      M.lines.push(...rf);
      M.plan.push({ pts: rect(fr, fr, w - fr, d - fr) }); for (const [a, b] of rf) M.plan.push({ pts: [[a[0], a[1]], [b[0], b[1]]], open: true });
      M.plan.push({ pts: rect(lg, lg, w - lg, d - lg), dash: true }); // tablette sous le verre
      M.decks = [{ pts: rect(lg, lg, w - lg, d - lg), z: zs1, name: 'tablette basse' }, { pts: rect(0, 0, w, d), z: H, name: 'plateau' }];
    },
    gear: (w, d, M, it) => gear(w, d, M, it.g),
    // stand Jaspers 4D-120B : deux flancs inclinés (montant + pied), 4 étages réglables (barre transversale + 2 bras),
    // bras de 60 cm en bas, 40 cm au-dessus ; entre montants 120 cm, h 140, profondeur max 70
    jaspers: (w, d, M, it, sh) => {
      const side = Math.max(20, (w - 1200) / 2), H = 1400, T = PL.jaspersTiers(sh).map((v) => v * 10); M.h = H; M.fill = false;
      const vup = (z) => d - 140 + (120 * z) / H;
      for (const u0 of [0, w - side]) {
        M.solids.push({ pts: rect(u0, 0, u0 + side, d), z0: 0, z1: 35 }); M.plan.push({ pts: rect(u0, 0, u0 + side, d) });
        for (let k = 0; k < 7; k++) { const za = 35 + ((H - 35) * k) / 7, zb = 35 + ((H - 35) * (k + 1)) / 7, vc = vup((za + zb) / 2); M.solids.push({ pts: rect(u0 + 8, vc - 17, u0 + side - 8, vc + 17), z0: za, z1: zb }); }
      }
      M.decks = [];
      T.forEach((z, k) => {
        const L = k === 0 ? 600 : 400, vc = vup(z), v1 = Math.min(d, vc + 20), v0 = Math.max(0, vc - L);
        M.solids.push({ pts: rect(side, vc - 15, w - side, vc + 15), z0: z - 30, z1: z - 2 });
        for (const f of [0.2, 0.8]) { const uc = w * f; M.solids.push({ pts: rect(uc - 14, v0, uc + 14, vc), z0: z - 26, z1: z }); M.plan.push({ pts: rect(uc - 14, v0, uc + 14, vc), dash: k > 0 }); }
        M.plan.push({ pts: [[side, vc], [w - side, vc]], open: true, dash: k > 0 }, { pts: [[side, v0], [w - side, v0]], open: true, dash: true });
        M.decks.push({ pts: rect(side, v0, w - side, v1), z, name: 'étage ' + (k + 1), arm: L });
      });
    },
    // fauteuil Steelcase Please : piètement 5 branches sur roulettes Ø 65, vérin, assise 455 × 460, dossier 425 incliné,
    // accoudoirs 3D, têtière en option ; hauteur d'assise 42 – 52 cm
    please: (w, d, M, it, sh) => {
      const zs = PL.chairSeat(sh) * 10, cu = w / 2, cv = d / 2, R = Math.min(w, d) / 2 - 35, top = zs + 650, head = !!(sh && sh.head);
      M.h = head ? top + 120 : top; M.outline = ell(cu, cv, w / 2, d / 2, 40);
      for (let k = 0; k < 5; k++) {
        const a = Math.PI / 2 + (k * 2 * Math.PI) / 5, D = [Math.cos(a), Math.sin(a)], N = [-D[1], D[0]], at = (r, o) => [cu + D[0] * r + N[0] * o, cv + D[1] * r + N[1] * o];
        M.solids.push({ pts: ccw([at(40, 24), at(R + 10, 15), at(R + 10, -15), at(40, -24)]), z0: 60, z1: 95 }, { pts: ell(cu + D[0] * R, cv + D[1] * R, 28, 28, 12), z0: 0, z1: 60, round: true });
        M.plan.push({ pts: [at(45, 0), at(R, 0)], open: true, dash: true });
      }
      M.solids.push({ pts: ell(cu, cv, 42, 42, 14), z0: 60, z1: 140, round: true }, { pts: ell(cu, cv, 26, 26, 12), z0: 140, z1: zs - 95, round: true });
      M.solids.push({ pts: rect(cu - 110, 200, cu + 110, 480), z0: zs - 95, z1: zs - 55 }, { pts: rrect(cu - 227, 40, cu + 227, 500, 70), z0: zs - 55, z1: zs }); // mécanisme, assise
      M.solids.push({ pts: rect(cu - 30, 470, cu + 30, 560), z0: zs - 95, z1: zs + 200 }); // lame du dossier
      // dossier : coque galbée (bords ramenés vers l'avant), en deux parties : lombaire puis épaules un peu en arrière
      const shell = (vb, hw, cur, th) => { const n = 12, F = [], B = []; for (let k = 0; k <= n; k++) { const x = -hw + (2 * hw * k) / n, v = vb - cur * (x / hw) * (x / hw); F.push([cu + x, v]); B.push([cu + x, v + th]); } return ccw(F.concat(B.reverse())); };
      const lo = shell(530, 195, 30, 38), hi = shell(552, 212, 38, 38), zm = zs + 360, vt = 552;
      M.solids.push({ pts: lo, z0: zs + 120, z1: zm, round: true }, { pts: hi, z0: zm, z1: top, round: true }); M.plan.push({ pts: hi });
      for (const sg of [-1, 1]) {
        const ua = cu + sg * 252; M.solids.push({ pts: rect(Math.min(cu + sg * 150, ua), 255, Math.max(cu + sg * 150, ua), 305), z0: zs - 95, z1: zs - 70 }, { pts: rect(ua - 18, 255, ua + 18, 305), z0: zs - 95, z1: zs + 190 });
        const pad = rrect(ua - 42, 150, ua + 42, 400, 30); M.solids.push({ pts: pad, z0: zs + 190, z1: zs + 215 }); M.plan.push({ pts: pad });
      }
      M.plan.push({ pts: rrect(cu - 227, 40, cu + 227, 500, 70) });
      if (head) { const hp = rrect(cu - 130, vt - 10, cu + 130, vt + 40, 40); M.solids.push({ pts: hp, z0: top - 30, z1: top + 120 }, { pts: rect(cu - 18, vt + 5, cu + 18, vt + 40), z0: top - 60, z1: top - 30 }); M.plan.push({ pts: hp }); }
    },
    // tapis persan : franges aux deux extrémités, bordure (filets + rinceau ondulé), champ avec médaillon central en losange, pendentifs et écoinçons
    persan: (w, d, M) => {
      const Hh = 12, longU = w >= d, L = longU ? w : d, Sd = longU ? d : w, P = (a, b) => (longU ? [a, b] : [b, a]), Pl = (A) => A.map(([a, b]) => P(a, b));
      const fr = Math.max(30, Math.min(80, L * 0.03)), a0 = fr, a1 = L - fr; M.h = Hh;
      const box = (g) => Pl(rect(a0 + g, g, a1 - g, Sd - g)); M.outline = ccw(box(0)); M.solids.push({ pts: ccw(box(0)), z0: 0, z1: Hh });
      const add = (pts, closed = true) => { M.plan.push(closed ? { pts } : { pts, open: true }); M.lines.push(...seg3(pts, Hh + 1, closed)); };
      const g1 = Sd * 0.025, g2 = Sd * 0.045, g3 = Sd * 0.12, g4 = Sd * 0.14; for (const g of [g1, g2, g3, g4]) add(box(g));
      // rinceau ondulé dans la grande bordure
      const gm = (g2 + g3) / 2, A = (g3 - g2) * 0.32, lam = Math.max(60, (g3 - g2) * 1.7);
      const wave = (pa, pb, nrm) => { const len = Math.hypot(pb[0] - pa[0], pb[1] - pa[1]), n = Math.max(2, Math.round(len / (lam / 8))), o = []; for (let k = 0; k <= n; k++) { const t = k / n, sv = A * Math.sin((2 * Math.PI * t * len) / lam); o.push([pa[0] + (pb[0] - pa[0]) * t + nrm[0] * sv, pa[1] + (pb[1] - pa[1]) * t + nrm[1] * sv]); } return Pl(o); };
      add(wave([a0 + gm, gm], [a1 - gm, gm], [0, 1]), false); add(wave([a0 + gm, Sd - gm], [a1 - gm, Sd - gm], [0, -1]), false);
      add(wave([a0 + gm, gm], [a0 + gm, Sd - gm], [1, 0]), false); add(wave([a1 - gm, gm], [a1 - gm, Sd - gm], [-1, 0]), false);
      // champ : médaillon, pendentifs, écoinçons
      const fa0 = a0 + g4, fa1 = a1 - g4, fb0 = g4, fb1 = Sd - g4, Lf = fa1 - fa0, Sf = fb1 - fb0, ca = (fa0 + fa1) / 2, cb = Sd / 2;
      const ra = Math.min(Lf * 0.24, Sf * 0.55), rb = Sf * 0.3;
      add(Pl([[ca - ra, cb], [ca, cb - rb], [ca + ra, cb], [ca, cb + rb]])); add(Pl([[ca - ra * 0.72, cb], [ca, cb - rb * 0.72], [ca + ra * 0.72, cb], [ca, cb + rb * 0.72]]));
      add(Pl(ell(ca, cb, ra * 0.32, rb * 0.32, 24))); add(Pl(ell(ca, cb, ra * 0.14, rb * 0.14, 16)));
      for (const sg of [-1, 1]) { const pa = ca + sg * (ra + Lf * 0.035), q = Lf * 0.03; add(Pl([[pa - q, cb], [pa, cb - q * 0.8], [pa + q, cb], [pa, cb + q * 0.8]])); }
      const ea = Math.min(Lf * 0.16, Sf * 0.3), eb = Sf * 0.24;
      for (const [xa, xb, s0] of [[fa0, fb0, 0], [fa1, fb0, Math.PI / 2], [fa1, fb1, Math.PI], [fa0, fb1, -Math.PI / 2]]) { add(Pl(ell(xa, xb, ea, eb, 10, s0, s0 + Math.PI / 2)), false); add(Pl(ell(xa, xb, ea * 0.6, eb * 0.6, 8, s0, s0 + Math.PI / 2)), false); }
      // franges
      for (let b = 20; b <= Sd - 20; b += 30) for (const [x0, x1] of [[a0, 0], [a1, L]]) { const p = [P(x0, b), P(x1, b)]; M.plan.push({ pts: p, open: true }); M.lines.push([[p[0][0], p[0][1], 2], [p[1][0], p[1][1], 2]]); }
    },
    // caisson générique (chevets, commodes, rangements, étagères) : pieds ou socle, blocs empilés de colonnes,
    // rangées tiroir « t », porte « p » ou ouvertes « o » (hauteurs relatives), dessus utilisable comme étage
    cab: (w, d, M, it) => {
      const c = it.cab, H = c.H * 10, lg = (c.leg || 0) * 10; M.h = H;
      if (c.metal) { // piètement métal fin, plateaux
        for (const [u, v] of [[0, 0], [w - 15, 0], [w - 15, d - 15], [0, d - 15]]) M.solids.push({ pts: rect(u, v, u + 15, v + 15), z0: 0, z1: H });
        const rows = c.rows, sw = rows.reduce((a, r) => a + r[1], 0); let z = 60; M.solids.push({ pts: rect(15, 15, w - 15, d - 15), z0: z, z1: z + 12 });
        for (const r of rows) { z += ((H - 72) * r[1]) / sw; M.solids.push({ pts: rect(z >= H - 15 ? 0 : 15, z >= H - 15 ? 0 : 15, z >= H - 15 ? w : w - 15, z >= H - 15 ? d : d - 15), z0: z - 12, z1: z }); }
      } else {
        if (lg) { if (c.socle) M.solids.push({ pts: rect(25, 25, w - 25, d - 15), z0: 0, z1: lg }); else legs4(M, 0, w, 0, d, lg, 36, 18); if (c.shelf) M.solids.push({ pts: rect(30, 30, w - 30, d - 30), z0: c.shelf * 10, z1: c.shelf * 10 + 15 }); }
        const blocks = c.blocks || [{ h: 1, cols: c.cols || [{ rows: c.rows }] }], sh = blocks.reduce((a, b) => a + b.h, 0); let z = lg;
        blocks.forEach((b, k) => { const bh = ((H - lg) * b.h) / sh; block(M, 0, w, 0, d, z, z + bh, b.cols, { noBottom: k > 0 }); z += bh; });
      }
      M.plan.push({ pts: [[0, 18], [w, 18]], open: true });
      M.decks = [{ pts: rect(0, 0, w, d), z: H, name: 'dessus', top: true }];
    },
    // bureau générique : plateau, appuis à gauche et à droite (pieds, panneau, tréteau, caisson), tiroirs sous plateau, voile de fond
    desk: (w, d, M, it, sh) => {
      const k = it.dk, H = PL.deskHeight(it, sh) * 10, tt = k.top || 25, zt = H - tt; M.h = H;
      M.solids.push({ pts: rect(0, 0, w, d), z0: zt, z1: H, top: true });
      const side = (sp, left) => {
        if (!sp) return 0;
        if (sp.t === 'pied') { const ls = 45, i = 30, u = left ? i : w - i - ls; for (const v of [i, d - i - ls]) { M.solids.push({ pts: rect(u, v, u + ls, v + ls), z0: 0, z1: zt }); M.plan.push({ pts: rect(u, v, u + ls, v + ls), dash: true }); } return i + ls; }
        if (sp.t === 'panneau') { const u = left ? 0 : w - 18; M.solids.push({ pts: rect(u, 0, u + 18, d), z0: 0, z1: zt }); M.plan.push({ pts: rect(u, 0, u + 18, d), dash: true }); return 18; }
        if (sp.t === 'treteau') { const ft = 32, u = left ? 45 : w - 45 - ft; M.solids.push({ pts: rect(u, 25, u + ft, d - 25), z0: 0, z1: 35 }, { pts: rect(u, 40, u + ft, 80), z0: 35, z1: zt }, { pts: rect(u, d - 80, u + ft, d - 40), z0: 35, z1: zt }, { pts: rect(u, 40, u + ft, d - 40), z0: zt - 45, z1: zt }); M.plan.push({ pts: rect(u, 25, u + ft, d - 25), dash: true }); return 45 + ft; }
        if (sp.t === 'caisson') { const cw = sp.w * 10, cd = sp.d ? Math.min(d, sp.d * 10) : d, u0 = left ? 0 : w - cw; block(M, u0, u0 + cw, (d - cd) / 2, (d + cd) / 2, 0, zt, sp.cols || [{ rows: sp.rows }], { foot: 20 }); M.plan.push({ pts: rect(u0, (d - cd) / 2, u0 + cw, (d + cd) / 2), dash: true }); return cw; }
        return 0;
      };
      const a = side(k.L, true), b = side(k.R, false), span = w - a - b;
      if (k.back) M.solids.push({ pts: rect(a, d - 30, w - b, d - 14), z0: zt - k.back * 10, z1: zt });
      for (const [f0, f1] of k.drawer || []) { const u0 = a + span * f0, u1 = a + span * f1; M.solids.push({ pts: rect(u0 + 3, 0, u1 - 3, 16), z0: zt - 105, z1: zt - 4, fr: true }, { pts: rect(u0 + 6, 16, u1 - 6, Math.min(d - 40, 420)), z0: zt - 100, z1: zt - 4 }); M.lines.push([[(u0 + u1) / 2 - 50, -1, zt - 40], [(u0 + u1) / 2 + 50, -1, zt - 40]]); }
      M.decks = [{ pts: rect(0, 0, w, d), z: H, name: 'plateau', top: true }];
    },
    // miroir mural : plaque verticale (rectangle, angles arrondis, bouts ronds ou rond), cadre et reflets ; sens et hauteur de pose réglables
    mir: (w, d, M, it, sh) => {
      const mi = it.mi, Hm = PL.mirrorH(it, sh), z0 = PL.mirrorZ(it, sh), fr = mi.fr || 20, cz = z0 + Hm / 2; M.dash = true; M.h = z0 + Hm;
      const face = (ins) => { const W = w - 2 * ins, Hh = Hm - 2 * ins, u0 = ins, v0 = z0 + ins; if (W < 4 || Hh < 4) return null;
        if (mi.shape === 'round') return ell(w / 2, cz, W / 2, Hh / 2, 40);
        if (mi.shape === 'pill' || mi.shape === 'rrect') return rrect(u0, v0, u0 + W, v0 + Hh, mi.shape === 'pill' ? Math.min(W, Hh) / 2 : Math.max(2, (mi.r || 80) - ins)).map(([a, b]) => [a, b]);
        return rect(u0, v0, u0 + W, v0 + Hh); };
      const out = face(0), inn = face(fr); M.slabs = [{ face: out, v0: 0, v1: d, round: mi.shape !== 'rect' }]; if (inn) M.slabs.push({ face: inn, v0: -3, v1: 0, round: mi.shape !== 'rect', mat: 'mirror' });
      if (inn) { M.lines.push(...inn.map((p, k2) => { const q = inn[(k2 + 1) % inn.length]; return [[p[0], -1, p[1]], [q[0], -1, q[1]]]; }));
        const iw = w - 2 * fr, ih = Hm - 2 * fr; for (const [a0, b0, a1, b1] of [[0.18, 0.55, 0.42, 0.78], [0.3, 0.42, 0.62, 0.72]]) M.lines.push([[fr + iw * a0, -1, z0 + fr + ih * b0], [fr + iw * a1, -1, z0 + fr + ih * b1]]); }
      M.plan.push({ pts: [[0, d / 2], [w, d / 2]], open: true });
      if (sh && sh.halo) { M.halo = { face: out, u0: 0, u1: w, z0, z1: z0 + Hm, v: d, shape: mi.shape, r: mi.r || 80 }; M.lamps = [{ u: w / 2, v: -90, z: cz, kind: 'point', part: 1 }]; } // rétroéclairage LED : halo sur le mur et un peu de lumière devant
    },
    // pied d'enceinte : embase, colonne, plateau 20 × 23 cm ; le plateau monte pour mettre le tweeter à hauteur d'oreille
    pied: (w, d, M, it, sh) => {
      const top = PL.standTop(sh), pw = Math.min(w, 200), pd = Math.min(d, 230), q = rect((w - pw) / 2, (d - pd) / 2, (w + pw) / 2, (d + pd) / 2); M.h = top; M.fill = false;
      M.solids.push({ pts: rect(0, 0, w, d), z0: 0, z1: 15 }, { pts: rect(w / 2 - 30, d / 2 - 30, w / 2 + 30, d / 2 + 30), z0: 15, z1: top - 12 }, { pts: q, z0: top - 12, z1: top });
      M.plan.push({ pts: q, dash: true }, { pts: rect(w / 2 - 30, d / 2 - 30, w / 2 + 30, d / 2 + 30) });
      M.decks = [{ pts: q, z: top, name: 'plateau' }];
    },
    // bureau Idåsen : plateau 160 × 80 (ép. 2,5), deux colonnes télescopiques sur pieds en T, poutre entre les colonnes
    idasen: (w, d, M, it, sh) => {
      const top = PL.deskTop(sh) * 10, t = 25, ui = Math.min(120, w * 0.075); M.h = top;
      M.solids.push({ pts: rect(0, 0, w, d), z0: top - t, z1: top });
      for (const uc of [ui, w - ui]) {
        M.solids.push({ pts: rect(uc - 32, 40, uc + 32, d - 40), z0: 0, z1: 32 }, { pts: rect(uc - 40, d / 2 - 50, uc + 40, d / 2 + 50), z0: 32, z1: top - t - 45 }, { pts: rect(uc - 28, 70, uc + 28, d - 70), z0: top - t - 45, z1: top - t });
        M.plan.push({ pts: rect(uc - 32, 40, uc + 32, d - 40), dash: true });
      }
      M.solids.push({ pts: rect(ui, d / 2 - 35, w - ui, d / 2 + 35), z0: top - t - 95, z1: top - t - 45 });
      M.decks = [{ pts: rect(0, 0, w, d), z: top, name: 'plateau' }];
    },
    // canapé convertible Lindåkra : 206 × 87, assise 43, accoudoir arrondi (7 cm) à gauche, pouf-méridienne à droite sans accoudoir,
    // dossier 67 sur toute la longueur, deux coussins de dossier (87) au-dessus de l'assise, couchage 200 × 80
    lindakra: (w, d, M) => {
      const arm = Math.min(70, w * 0.04), back = 70, seat = 430, top = 670, cush = 870, pu = arm + Math.round(((w - arm) * 1350) / 1990), R = arm; M.h = cush;
      const corner = ell(R, R, R, R, 10, Math.PI, Math.PI * 1.5).slice(1, -1); M.outline = [[0, d], [0, R]].concat(corner, [[R, 0], [w, 0], [w, d]]);
      const armP = [[0, d], [0, R]].concat(corner, [[R, 0], [arm, 0], [arm, d]]); M.solids.push({ pts: armP, z0: 40, z1: top });
      M.solids.push({ pts: rect(arm, d - back, w, d), z0: 40, z1: top }, { pts: rect(arm, 0, pu - 4, d - back), z0: 40, z1: seat }, { pts: rect(pu + 4, 0, w, d - back), z0: 40, z1: seat });
      const mid = (arm + pu) / 2; for (const [a, b] of [[arm + 6, mid - 4], [mid + 4, pu - 6]]) { M.solids.push({ pts: rect(a, d - back - 170, b, d - back), z0: seat, z1: cush }); M.plan.push({ pts: rect(a, d - back - 170, b, d - back) }); }
      M.plan.push({ pts: [[arm, 0], [arm, d - back]], open: true }, { pts: [[arm, d - back], [w, d - back]], open: true }, { pts: [[pu, 0], [pu, d - back]], open: true, dash: true });
    },
    // cuisine : meubles bas (socle en retrait de 5 cm), colonnes, haut, hotte, plan, plaque, évier
    kbas: (w, d, M, it) => {
      M.h = 880; M.solids.push({ pts: rect(0, 50, w, d), z0: 0, z1: 100 }, { pts: rect(0, 0, w, d), z0: 100, z1: 880 });
      const fl = (z) => M.lines.push([[0, -1, z], [w, -1, z]]); M.plan.push({ pts: [[0, 20], [w, 20]], open: true });
      if (it.k === 'tiroirs') { fl(730); fl(430); }
      if (it.k === 'evier') { fl(730); M.lines.push([[w / 2, -1, 100], [w / 2, -1, 730]]); }
      if (it.k === 'lv') { M.plan.push({ pts: [[0, 20], [w, d]], open: true }, { pts: [[w, 20], [0, d]], open: true }); fl(830); }
    },
    kcol: (w, d, M, it) => {
      M.h = 2115; M.solids.push({ pts: rect(0, 50, w, d), z0: 0, z1: 100 }, { pts: rect(0, 0, w, d), z0: 100, z1: 2115 });
      M.plan.push({ pts: [[0, 0], [w, d]], open: true }, { pts: [[w, 0], [0, d]], open: true });
      const fl = (z) => M.lines.push([[0, -1, z], [w, -1, z]]), win = (z0, z1) => { const r = rect(70, z0, w - 70, z1); r.forEach((p, k) => { const q = r[(k + 1) % 4]; M.lines.push([[p[0], -1, p[1]], [q[0], -1, q[1]]]); }); };
      if (it.k === 'frigo') { fl(820); fl(1890); }
      else { fl(880); fl(1475); fl(1855); win(960, 1330); win(1540, 1800); }
    },
    khaut: (w, d, M) => { M.dash = true; M.h = 2115; M.solids.push({ pts: rect(0, 0, w, d), z0: 1465, z1: 2115 }); M.lines.push([[w / 2, -1, 1465], [w / 2, -1, 2115]]); M.plan.push({ pts: [[w / 2, 0], [w / 2, d]], open: true, dash: true }); },
    khotte: (w, d, M) => { M.dash = true; M.h = 2374; const c = rect(w / 2 - 130, d - 220, w / 2 + 130, d); M.solids.push({ pts: rect(0, 0, w, d), z0: 1490, z1: 1560 }, { pts: c, z0: 1560, z1: 2374 }); M.plan.push({ pts: c, dash: true }); },
    kpdt: (w, d, M, it, sh) => { M.fill = false; M.h = 919; const f = PL.pdt(sh); M.solids.push({ pts: rect(0, 0, w, d), z0: 880, z1: 919, col: f.side, tex: f.key }); },
    kplaque: (w, d, M) => { M.h = 925; M.solids.push({ pts: rect(0, 0, w, d), z0: 919, z1: 925 }); for (const [cu, cv, r] of [[w * 0.25, d * 0.3, 95], [w * 0.25, d * 0.72, 95], [w * 0.62, d * 0.5, 120], [w * 0.86, d * 0.5, 75]]) { const c = ell(cu, cv, r, r, 20); M.plan.push({ pts: c }); M.lines.push(...ring3(c, 926)); } },
    kevier: (w, d, M, it) => { const mu = it.k === 'D' ? (u) => w - u : (u) => u; M.h = 921; M.solids.push({ pts: rect(0, 0, w, d), z0: 919, z1: 921 }); const bac = rect(mu(50), 70, mu(w * 0.52), d - 70); M.plan.push({ pts: bac }); M.lines.push(...ring3(bac, 922)); for (let k = 1; k <= 5; k++) { const v = 90 + ((d - 180) * k) / 6; M.plan.push({ pts: [[mu(w * 0.58), v], [mu(w - 50), v]], open: true }); M.lines.push([[mu(w * 0.58), v, 922], [mu(w - 50), v, 922]]); } tap(mu(w * 0.29), d - 35, 921, M); },
    /* chaise haute Mazio : pieds fuselés écartés (en tronçons), ceinture, coussin de 7 cm (dessus à 65,5 cm), repose-pieds en acier à 25 cm,
       pieds arrière prolongés jusqu'à une traverse cintrée qui porte le dossier enveloppant aux bouts arrondis ; le dossier est à v = d */
    mazio: (w, d, M, it, sh) => {
      const c = PL.mazioCfg(sh), FB = PL.MAZIO.find((x) => x[0] === c)[2], WD = '#5b3b27', MET = '#8a7351', cu = w / 2, ZS = 655, ZF = 585, H = 955; M.h = H;
      const leg = (a, b, z0, z1, r0, r1, n = 30) => { for (let i = 0; i < n; i++) { const t = (i + 0.5) / n, u = a[0] + (b[0] - a[0]) * t, v = a[1] + (b[1] - a[1]) * t, r = r0 + (r1 - r0) * t; M.solids.push({ pts: ell(u, v, r, r, 12), z0: z0 + ((z1 - z0) * i) / n, z1: z0 + ((z1 - z0) * (i + 1)) / n + 1, round: true, col: WD, nl: true }); } };
      const fb = [[38, 42], [w - 38, 42]], ft = [[74, 88], [w - 74, 88]], rb = [[38, d - 44], [w - 38, d - 44]], rt = [[74, d - 106], [w - 74, d - 106]], rh = [[88, d - 56], [w - 88, d - 56]];
      for (let k = 0; k < 2; k++) { leg(fb[k], ft[k], 0, ZF - 40, 13, 19); leg(rb[k], rt[k], 0, ZF - 40, 13, 19); leg(rt[k], rh[k], ZF - 40, 790, 19, 16, 18); } /* pieds avant, pieds arrière jusqu'au dossier */
      const lerp = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], tf = 250 / (ZF - 40), F = [lerp(fb[0], ft[0], tf), lerp(fb[1], ft[1], tf), lerp(rb[1], rt[1], tf), lerp(rb[0], rt[0], tf)];
      const bar = (p, q) => { const dx = q[0] - p[0], dy = q[1] - p[1], l = Math.hypot(dx, dy) || 1, nx = (-dy / l) * 8, ny = (dx / l) * 8; M.solids.push({ pts: [[p[0] + nx, p[1] + ny], [q[0] + nx, q[1] + ny], [q[0] - nx, q[1] - ny], [p[0] - nx, p[1] - ny]], z0: 242, z1: 258, mat: 'acier', col: MET }); };
      bar(F[0], F[1]); bar(F[1], F[2]); bar(F[3], F[0]); /* repose-pieds en U */
      const seat = [[cu - 240, 18], [cu + 240, 18], [cu + 215, 470], [cu - 215, 470]], sr = (ins) => { const q = seat.map(([u, v]) => [u + (u < cu ? ins : -ins), v + (v < 200 ? ins : -ins)]); return rrect(Math.min(q[0][0], q[3][0]), q[0][1], Math.max(q[1][0], q[2][0]), q[2][1], 90 - ins); };
      M.solids.push({ pts: rect(70, 85, w - 70, d - 105), z0: ZF - 40, z1: ZF, col: WD }, { pts: sr(0), z0: ZF, z1: ZS - 16, round: true, col: FB }, { pts: sr(16), z0: ZS - 16, z1: ZS, round: true, col: FB }); M.outline = sr(0); /* ceinture et coussin */
      const Rb = 330, vc = d - 30 - Rb, hw = Math.min(235, w / 2 - 15), T = 55, zb = 770, ht = H - zb, rr = ht / 2, zm = zb + rr, hc = hw - rr;
      const at = (u, rad) => [u, vc + Math.sqrt(Math.max(0, rad * rad - (u - cu) * (u - cu)))], band = (ua, ub, r0, r1, n) => { const f = [], b = []; for (let i = 0; i <= n; i++) { const u = ua + ((ub - ua) * i) / n; f.push(at(u, r0)); b.push(at(u, r1)); } return f.concat(b.reverse()); };
      M.solids.push({ pts: band(cu - hw + 30, cu + hw - 30, Rb + 12, Rb + 38, 16), z0: 745, z1: zb, col: WD }); /* traverse cintrée (poignée dessous) */
      M.solids.push({ pts: band(cu - hc, cu + hc, Rb, Rb + T, 18), z0: zb, z1: H, round: true, col: FB }); /* dossier enveloppant */
      for (const sg of [-1, 1]) for (let i = 0; i < 16; i++) { const e0 = (rr * i) / 16, e1 = (rr * (i + 1)) / 16, em = (e0 + e1) / 2, dz = Math.sqrt(Math.max(0, rr * rr - em * em)), u0 = cu + sg * (hc + e0), u1 = cu + sg * (hc + e1);
        M.solids.push({ pts: band(Math.min(u0, u1), Math.max(u0, u1), Rb, Rb + T, 1), z0: zm - dz, z1: zm + dz, col: FB, nl: true }); }
      const arc = Array.from({ length: 15 }, (_, i) => at(cu - hw + (2 * hw * i) / 14, Rb)); M.plan.push({ pts: arc, open: true }, { pts: arc.map((p) => [p[0], p[1] + T]), open: true }, { pts: sr(16) });
    },
    /* chaise Bianca : 4 pieds ronds en carré de 32 cm, ceinture d'assise, coussin rond en bouclé (dessus à 51 cm), pieds arrière prolongés
       jusqu'au dossier cintré de 16 cm aux bouts arrondis, fixé derrière eux ; le dossier est à v = d */
    bianca: (w, d, M, it, sh) => {
      const c = PL.biancaCfg(sh), WD = PL.BIANCA.wood.find((x) => x[0] === c.wood)[2], FB = PL.BIANCA.fab.find((x) => x[0] === c.fab)[2], cu = w / 2, cv = d / 2, k = Math.min(142, w / 2 - 30, d / 2 - 30), r = 18, H = 765;
      const se = (a, b, inset, n = 40) => Array.from({ length: n }, (_, i) => { const t = (i / n) * Math.PI * 2, ct = Math.cos(t), st = Math.sin(t); return [cu + Math.sign(ct) * Math.pow(Math.abs(ct), 2 / 2.6) * (a - inset), cv + Math.sign(st) * Math.pow(Math.abs(st), 2 / 2.6) * (b - inset)]; }); /* coussin en super-ellipse */
      M.h = H; M.outline = se(w / 2, d / 2, 0);
      for (const [du, dv] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) M.solids.push({ pts: ell(cu + du * k, cv + dv * k, r, r, 14), z0: 0, z1: dv > 0 ? 735 : 440, round: true, col: WD });
      const rail = (u0, v0, u1, v1) => M.solids.push({ pts: rect(Math.min(u0, u1), Math.min(v0, v1), Math.max(u0, u1), Math.max(v0, v1)), z0: 375, z1: 440, col: WD });
      rail(cu - k - 11, cv - k, cu - k + 11, cv + k); rail(cu + k - 11, cv - k, cu + k + 11, cv + k); rail(cu - k, cv - k - 11, cu + k, cv - k + 11); rail(cu - k, cv + k - 11, cu + k, cv + k + 11); /* ceinture */
      M.solids.push({ pts: se(w / 2, d / 2, 8), z0: 440, z1: 455, col: WD }, { pts: se(w / 2, d / 2, 0), z0: 455, z1: 495, round: true, col: FB }, { pts: se(w / 2, d / 2, 18), z0: 495, z1: 510, round: true, col: FB }); /* contreplaqué, coussin, bord arrondi */
      const Rb = 600, vi = cv + k + r + 2, vc = vi - Math.sqrt(Rb * Rb - k * k), hw = Math.min(210, w / 2 - 35), rr = 80, zm = H - 80, T = 15; /* dossier : arc de rayon 60 cm derrière les montants */
      const at = (u, rad) => [u, vc + Math.sqrt(rad * rad - (u - cu) * (u - cu))], band = (ua, ub, n) => { const f = [], b = []; for (let i = 0; i <= n; i++) { const u = ua + ((ub - ua) * i) / n; f.push(at(u, Rb)); b.push(at(u, Rb + T)); } return f.concat(b.reverse()); };
      const hc = hw - rr; M.solids.push({ pts: band(cu - hc, cu + hc, 16), z0: zm - rr, z1: zm + rr, round: true, col: WD }); /* partie droite du dossier, d'un seul tenant */
      for (const sg of [-1, 1]) for (let i = 0; i < 16; i++) { const e0 = (rr * i) / 16, e1 = (rr * (i + 1)) / 16, em = (e0 + e1) / 2, dz = Math.sqrt(Math.max(0, rr * rr - em * em)), u0 = cu + sg * (hc + e0), u1 = cu + sg * (hc + e1);
        M.solids.push({ pts: band(Math.min(u0, u1), Math.max(u0, u1), 1), z0: zm - dz, z1: zm + dz, col: WD, nl: true }); } /* bouts arrondis en fines tranches */
      const prof = []; for (let i = 0; i <= 12; i++) { const a = -Math.PI / 2 + (Math.PI * i) / 12; prof.push([cu + hc + rr * Math.cos(a), zm + rr * Math.sin(a)]); } for (let i = 0; i <= 12; i++) { const a = Math.PI / 2 + (Math.PI * i) / 12; prof.push([cu - hc + rr * Math.cos(a), zm + rr * Math.sin(a)]); }
      for (let i = 0; i < prof.length; i++) { const [ua, za] = prof[i], [ub, zb] = prof[(i + 1) % prof.length]; M.lines.push([[ua, at(ua, Rb)[1] - 1, za], [ub, at(ub, Rb)[1] - 1, zb]]); } /* contour du dossier */
      const arc = Array.from({ length: 13 }, (_, i) => { const u = cu - hw + (2 * hw * i) / 12; return [u, vc + Math.sqrt(Rb * Rb - (u - cu) * (u - cu))]; }); M.plan.push({ pts: arc, open: true }, { pts: arc.map(([u, v]) => [u, v + T]).reverse().concat([]), open: true }, { pts: se(w / 2, d / 2, 18) });
    },
    /* Primalight : caisson blanc, façades de 18 mm à joints de 3 mm, poignées barres en métal brossé ; la façade est à v = 0, le dos au mur (v = d) */
    prima: (w, d, M, it, sh) => {
      const WH = '#f0efeb', P = it.pr, hg = sh && sh.hg === 'd' ? 'd' : 'g', T = 18, gap = 3;
      const bar = (cu, hz, vf, L = 128) => { M.solids.push({ pts: rect(cu - L / 2, vf - 34, cu + L / 2, vf - 24), z0: hz - 5, z1: hz + 5, mat: 'acier' }); for (const e of [-1, 1]) M.solids.push({ pts: rect(cu + e * (L / 2 - 8) - 5, vf - 24, cu + e * (L / 2 - 8) + 5, vf), z0: hz - 4, z1: hz + 4, mat: 'acier' }); };
      const front = (u0, u1, z0, z1, vf) => M.solids.push({ pts: rect(u0 + gap / 2, vf, u1 - gap / 2, vf + T), z0: z0 + gap / 2, z1: z1 - gap / 2, col: WH, fr: true });
      const hu = (u0, u1, side) => (side === 'g' ? u0 + (u1 - u0) * 0.28 : u0 + (u1 - u0) * 0.72); /* poignée du côté qui s'ouvre */
      if (P === 'haut60') {
        const z0 = PL.primaHaut(sh), z1 = z0 + 600; M.h = z1; M.dash = true;
        M.solids.push({ pts: rect(0, T, w, d), z0, z1, col: WH }); front(0, w, z0, z1, 0); bar(hu(0, w, hg === 'g' ? 'd' : 'g'), z0 + 55, 0);
        M.plan.push({ pts: [[0, T], [w, T]], open: true, dash: true }); return;
      }
      const vf = P === 'bas40' ? 16 : 0, ZS = 100, ZC = 860; /* socle en retrait de 4 cm, caisson jusqu'à 86 cm */
      M.solids.push({ pts: rect(10, vf + 40, w - 10, d - 10), z0: 0, z1: ZS, col: WH });
      if (P === 'evier80') M.solids.push({ pts: rect(0, vf + T, w, d), holes: [rect(T, vf + T + 2, w - T, d - 20)], z0: ZS, z1: ZC, col: WH }, { pts: rect(T, vf + T + 2, w - T, d - 20), z0: ZS, z1: ZS + T, col: WH }); /* caisson ouvert en haut : le bac de l'évier y descend */
      else M.solids.push({ pts: rect(0, vf + T, w, d), z0: ZS, z1: ZC, col: WH });
      if (P === 'bas40') {
        M.solids.push({ pts: rect(0, 0, w, d), z0: ZC, z1: ZC + 19, col: WH, top: true }); M.h = ZC + 19; /* plan de travail mélaminé */
        const zt = ZC - 140; front(0, w, zt, ZC, vf); front(0, w, ZS, zt, vf); bar(w / 2, zt + 70, vf); bar(hu(0, w, hg === 'g' ? 'd' : 'g'), zt - 60, vf);
        M.decks = [{ pts: rect(0, 0, w, d), z: ZC + 19, name: 'plan de travail', top: true }];
      } else { /* sous-évier : 2 portes, poignées en haut près du milieu ; dessus ouvert (traverses) pour recevoir l'évier */
        front(0, w / 2, ZS, ZC, vf); front(w / 2, w, ZS, ZC, vf); bar(w * 0.38, ZC - 60, vf); bar(w * 0.62, ZC - 60, vf); M.h = ZC;
        M.decks = [{ pts: rect(0, 0, w, d), z: ZC, name: 'dessus', top: true }];
      }
      M.plan.push({ pts: [[0, vf + T], [w, vf + T]], open: true });
    },
    /* évier Primagran Riga : rebord de 19 mm posé sur le meuble (z = 0 au dessus du meuble), bac 74 × 39 × 20 à l'avant, plage arrière de 9 cm
       percée de 5 trous de robinetterie tous les 14 cm (celui du milieu percé), bonde Ø 90, trop-plein au fond du bac */
    riga: (w, d, M, it, sh) => {
      const c = PL.rigaCfg(sh), GR = PL.RIGA.col.find((x) => x[0] === c.col)[2], RT = 19, mg = Math.max(10, (w - 740) / 2), bv0 = 20, bv1 = Math.min(d - 60, bv0 + 390), D = 200, cu = w / 2;
      const inner = rrect(mg, bv0, w - mg, bv1, 18), outer = rrect(mg - 12, bv0 - 12, w - mg + 12, bv1 + 12, 26); M.h = RT;
      M.solids.push({ pts: rect(0, 0, w, d), holes: [inner], z0: 0, z1: RT, col: GR, top: true }, { pts: outer, holes: [inner], z0: RT - D - 15, z1: 0, col: GR }, { pts: inner, z0: RT - D - 15, z1: RT - D, col: GR });
      const vd = bv0 + (bv1 - bv0) * 0.62; M.solids.push({ pts: ell(cu, vd, 45, 45, 20), z0: RT - D, z1: RT - D + 2, mat: 'acier', round: true }, { pts: ell(cu, vd, 30, 30, 16), z0: RT - D + 2, z1: RT - D + 3, col: '#3a3a3c', round: true }); /* bonde */
      M.slabs.push({ face: rrect(cu - 34, RT - 70, cu + 34, RT - 40, 6), v0: bv1 - 3, v1: bv1, mat: 'acier', col: '#b9bbbe' }); /* trop-plein */
      const vt = (bv1 + d) / 2; for (let k = -2; k <= 2; k++) { const q = ell(cu + k * 140, vt, 17, 17, 12); M.lines.push(...ring3(q, RT + 1)); if (!k) M.plan.push({ pts: q }); }
      M.plan.push({ pts: inner }, { pts: ell(cu, vd, 45, 45, 16) });
      if (c.tap !== 'sans') { const TC = c.tap === 'noir' ? { col: '#232325' } : { mat: 'acier' }, R = 105, zc = RT + 300; /* mitigeur col de cygne à douchette */
        M.solids.push(Object.assign({ pts: ell(cu, vt, 24, 24, 16), z0: RT, z1: RT + 60, round: true }, TC), Object.assign({ pts: ell(cu, vt, 15, 15, 14), z0: RT + 60, z1: zc, round: true }, TC));
        for (let k = 1; k <= 30; k++) { const a = (k / 30) * Math.PI, v = vt - R + R * Math.cos(a), z = zc + R * Math.sin(a), hh = 6 + 8 * Math.abs(Math.cos(a)); M.solids.push(Object.assign({ pts: ell(cu, v, 13, 13, 12), z0: z - hh, z1: z + hh, round: true }, TC)); } /* col de cygne en tronçons courts */
        M.solids.push(Object.assign({ pts: ell(cu, vt - 2 * R, 19, 19, 14), z0: zc - 90, z1: zc - 4, round: true }, TC), Object.assign({ pts: rect(cu - 5, vt + 24, cu + 5, vt + 70), z0: RT + 40, z1: RT + 50 }, TC));
        M.plan.push({ pts: ell(cu, vt, 24, 24, 12) }, { pts: [[cu, vt], [cu, vt - 2 * R]], open: true }); M.h = zc + R + 14; }
    },
    kpanneau: (w, d, M, it) => { const [z0, z1] = it.z || [0, 880]; M.h = z1; M.solids.push({ pts: rect(0, 0, w, d), z0, z1 }); },
  };
  // clavier 88 touches (1 220 mm) centré : touches blanches (traits) et 36 noires en relief ; repère des do en plan
  function keyboard(M, w, v0, v1, z) {
    const KW = 1220, ww = KW / 52, u0 = (w - KW) / 2, names = 'ABCDEFG';
    M.solids.push({ pts: rect(u0, v0, u0 + KW, v1), z0: z, z1: z + 20 });
    M.plan.push({ pts: rect(u0, v0, u0 + KW, v1) });
    for (let i = 1; i < 52; i++) { const u = u0 + i * ww; M.lines.push([[u, v0, z + 21], [u, v1, z + 21]]); if (names[i % 7] === 'C') M.plan.push({ pts: [[u, v0], [u, v1]], open: true }); }
    for (let i = 0; i < 51; i++) if ('ACDFG'.includes(names[i % 7])) { const c = u0 + (i + 1) * ww; M.solids.push({ pts: rect(c - 6.5, v1 - 95, c + 6.5, v1), z0: z + 20, z1: z + 32 }); }
  }
  // clavier : n touches blanches entre u0 et u1, noires en relief (départ sur do ou sur fa)
  function keys(M, u0, u1, v0, v1, z, n, start) {
    M.solids.push({ pts: rect(u0, v0, u1, v1), z0: z, z1: z + 14 }); M.plan.push({ pts: rect(u0, v0, u1, v1) });
    const kw = (u1 - u0) / n, pat = start === 'F' ? [1, 1, 1, 0, 1, 1, 0] : [1, 1, 0, 1, 1, 1, 0];
    for (let i = 1; i < n; i++) { const u = u0 + i * kw; M.lines.push([[u, v0, z + 15], [u, v1, z + 15]]); M.plan.push({ pts: [[u, v0], [u, v1]], open: true }); }
    for (let i = 0; i < n - 1; i++) if (pat[i % 7]) { const c = u0 + (i + 1) * kw; M.solids.push({ pts: rect(c - kw * 0.3, v0 + (v1 - v0) * 0.4, c + kw * 0.3, v1), z0: z + 14, z1: z + 24 }); }
  }
  // machine : boîtier aux cotes du fabricant, commandes simplifiées (boutons, écran, pads, clavier, enceintes…)
  function gear(w, d, M, g) {
    if (g.spk) return speaker(w, d, M, g.spk);
    if (g.laptop) { const t = g.laptop; M.h = t + g.screen; M.solids.push({ pts: rect(0, 0, w, d), z0: 0, z1: t }, { pts: rect(0, d - 10, w, d), z0: t, z1: t + g.screen }); const kb = rect(w * 0.1, d * 0.42, w * 0.9, d * 0.9), tp = rect(w * 0.32, d * 0.06, w * 0.68, d * 0.36); M.plan.push({ pts: kb }, { pts: tp }, { pts: [[0, d - 10], [w, d - 10]], open: true }); M.lines.push(...ring3(kb, t + 1), ...ring3(tp, t + 1)); return; }
    if (g.cyl) { M.outline = ell(w / 2, d / 2, w / 2, d / 2, 28); M.solids.push({ pts: M.outline, z0: 0, z1: g.cyl, round: true }); const top = ell(w / 2, d / 2, w * 0.36, d * 0.36, 20); M.plan.push({ pts: top }); M.lines.push(...ring3(top, g.cyl + 1)); M.h = g.cyl; return; }
    if (g.theremin) { // coffret 45 × 16 × 8,5 cm, antenne de volume en boucle à gauche, antenne de hauteur verticale à droite
      const cw = Math.min(w, 450), H = 85, u0 = w - cw; M.h = H + 450; M.solids.push({ pts: rect(u0, 0, w, d), z0: 0, z1: H }, { pts: ell(w - 45, d / 2, 6, 6, 8), z0: H, z1: H + 450, round: true });
      const loop = [[u0, d * 0.32], [70, d * 0.32]].concat(ell(70, d / 2, 70, d * 0.18, 9, -Math.PI / 2, -Math.PI * 1.5)).concat([[70, d * 0.68], [u0, d * 0.68]]);
      for (let k = 0; k < loop.length - 1; k++) M.lines.push([[loop[k][0], loop[k][1], H * 0.55], [loop[k + 1][0], loop[k + 1][1], H * 0.55]]);
      M.outline = rect(0, 0, w, d); M.fill = true; M.plan.push({ pts: loop, open: true }, { pts: [[u0, 0], [u0, d]], open: true }, { pts: ell(w - 45, d / 2, 10, 10, 10) }); return;
    }
    const H = g.h, kh = g.kh != null ? g.kh : 14; let zone = [0, 0, w, d], zAt = () => H;
    if (g.case7u) { // coffret eurorack 7U : deux rangées 3U et une rangée 1U, modules en tranches
      M.solids.push({ pts: rect(0, 0, w, d), z0: 0, z1: H }); M.h = H + 25;
      const rows = [[0.04, 0.45], [0.47, 0.88], [0.9, 0.98]];
      for (const [a, b] of rows) { const q = rect(w * 0.03, d * a, w * 0.97, d * b); M.plan.push({ pts: q }); M.lines.push(...ring3(q, H + 1)); let u = w * 0.03; let k = 0; while (u < w * 0.95) { u += w * (0.035 + ((k * 37) % 5) * 0.012); k++; if (u < w * 0.96) { M.lines.push([[u, d * a, H + 1], [u, d * b, H + 1]]); if (b - a > 0.2) for (let j = 0; j < 3; j++) { const cv = d * (a + (b - a) * (j + 0.5) / 3), cu = u - w * 0.015; M.solids.push({ pts: ell(cu, cv, 6, 6, 6), z0: H, z1: H + 18, round: true }); } } } }
      return;
    }
    if (g.keys) {
      const kd = d * g.keys.d, hf = Math.min(H, g.keys.h);
      M.solids.push({ pts: rect(0, 0, w, kd), z0: 0, z1: hf - 14 }, { pts: rect(0, kd, w, d), z0: 0, z1: H }); M.plan.push({ pts: [[0, kd], [w, kd]], open: true });
      const ku0 = w * g.keys.l, ku1 = w - Math.max(12, w * 0.02); keys(M, ku0, ku1, Math.min(10, kd * 0.08), kd - Math.min(8, kd * 0.06), hf - 14, g.keys.n, g.keys.start);
      if (g.keys.l > 0.06) for (const f of [0.33, 0.67]) { const cu = ku0 * f, q = rect(cu - 9, kd * 0.2, cu + 9, kd * 0.85); M.solids.push({ pts: q, z0: hf - 14, z1: hf + 6 }); M.plan.push({ pts: q }); }
      zone = [0, kd, w, d];
    } else if (g.step) {
      const vs = d * g.step[0], hf = g.step[1]; M.solids.push({ pts: rect(0, 0, w, vs), z0: 0, z1: hf }, { pts: rect(0, vs, w, d), z0: 0, z1: H }); M.plan.push({ pts: [[0, vs], [w, vs]], open: true }); zAt = (v) => (v < vs ? hf : H);
    } else M.solids.push({ pts: rect(0, 0, w, d), z0: 0, z1: H });
    if (g.rack) for (const u of [8, w - 8]) M.lines.push([[u, -1, 6], [u, -1, H - 6]]);
    const [zu0, zv0, zu1, zv1] = zone, ZW = zu1 - zu0, ZD = zv1 - zv0;
    const Z = (a, b, c, e) => [zu0 + ZW * a, zv0 + ZD * c, zu0 + ZW * b, zv0 + ZD * e];
    if (g.scr) { const [a, b, c, e] = Z(...g.scr); const q = rect(a, b, c, e); M.plan.push({ pts: q }); M.lines.push(...ring3(q, zAt((b + e) / 2) + 1)); }
    if (g.pads) { const [cols, rows, ...f] = g.pads; const [a, b, c, e] = Z(...f), cw = (c - a) / cols, ch = (e - b) / rows; for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) { const q = rect(a + i * cw + cw * 0.12, b + j * ch + ch * 0.12, a + (i + 1) * cw - cw * 0.12, b + (j + 1) * ch - ch * 0.12); const z = zAt(b + (j + 0.5) * ch); M.solids.push({ pts: q, z0: z, z1: z + 4 }); if (cols * rows <= 64) M.plan.push({ pts: q }); } }
    if (g.plates) { const [n, a, b, c, e] = g.plates; const u0 = zu0 + ZW * a, u1 = zu0 + ZW * b, v0 = zv0 + ZD * c, v1 = zv0 + ZD * e; const pw = (u1 - u0) / n; for (let i = 0; i < n; i++) { const q = rect(u0 + i * pw + pw * 0.15, v0, u0 + (i + 1) * pw - pw * 0.15, v1); M.solids.push({ pts: q, z0: H, z1: H + 3 }); M.plan.push({ pts: q }); } }
    const dots = (spec, r, hk) => { const [cols, rows, ...f] = spec; const [a, b, c, e] = Z(...f); for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) { const cu = cols > 1 ? a + ((c - a) * i) / (cols - 1) : (a + c) / 2, cv = rows > 1 ? b + ((e - b) * j) / (rows - 1) : (b + e) / 2, z = zAt(cv); const q = ell(cu, cv, r, r, 8); M.solids.push({ pts: q, z0: z, z1: z + hk, round: true }); if (cols * rows <= 40) M.plan.push({ pts: q }); } };
    if (g.k) { const [cols, rows, a, b, c, e] = g.k; const cell = Math.min((ZW * (b - a)) / Math.max(1, cols), (ZD * (e - c)) / Math.max(1, rows)); dots(g.k, g.kr || Math.max(4, Math.min(13, cell * 0.28)), Math.max(kh, 3)); }
    if (g.jacks) dots(g.jacks, 3, 3);
    if (g.sw) for (let i = 0; i < g.sw; i++) { const cu = (w * (i + 0.5)) / g.sw, cv = Math.min(d * 0.2, 30); const q = ell(cu, cv, 9, 9, 8); M.solids.push({ pts: q, z0: zAt(cv), z1: zAt(cv) + 14, round: true }); M.plan.push({ pts: q }); }
    if (g.reel) { const q = ell(w / 2, d * 0.4, w * 0.32, w * 0.32, 18); M.solids.push({ pts: q, z0: H, z1: H + 2, round: true }); M.plan.push({ pts: q }); }
    M.h = H + (g.k ? kh : 0);
  }
  // enceinte : caisson, haut-parleurs dessinés en façade ([u, z, rayon] en fractions de largeur / hauteur)
  function speaker(w, d, M, sp) {
    const H = sp.h; M.h = H + (sp.handle ? 18 : 0); M.solids.push({ pts: rect(0, 0, w, d), z0: 0, z1: H });
    for (const [fu, fz, fr] of sp.drv) { const r = w * fr, c = ell(w * fu, H * fz, r, r, 22); c.forEach((p, k) => { const q = c[(k + 1) % c.length]; M.lines.push([[p[0], -1, p[1]], [q[0], -1, q[1]]]); }); const c2 = ell(w * fu, H * fz, r * 0.45, r * 0.45, 14); c2.forEach((p, k) => { const q = c2[(k + 1) % c2.length]; M.lines.push([[p[0], -1, p[1]], [q[0], -1, q[1]]]); }); }
    if (sp.handle) M.solids.push({ pts: rect(w * 0.15, d * 0.3, w * 0.85, d * 0.7), z0: H, z1: H + 18 });
    M.plan.push({ pts: [[0, Math.min(14, d * 0.2)], [w, Math.min(14, d * 0.2)]], open: true });
  }
  // meuble vasque suspendu : caisson 58 cm accroché à 22 cm, plan 6 cm (vasque intégrée) ou plan 2 cm + vasque à poser
  function vanity(w, d, M, centers, vessel) {
    const z0 = 220, zc = 800, zt = vessel ? 820 : 860; M.h = zt;
    M.solids.push({ pts: rect(15, d - 470, w - 15, d), z0, z1: zc }, { pts: rect(0, 0, w, d), z0: zc, z1: zt, col: vessel ? undefined : '#f4f4f2' }); /* caisson, plan vasque céramique */
    M.lines.push([[15, d - 470, (z0 + zc) / 2], [w - 15, d - 470, (z0 + zc) / 2]]);
    const n = centers.length;
    for (const cu of centers) {
      if (vessel) { const r = Math.min(220, d * 0.44); const b = ell(cu, d * 0.48, r, r, 24); M.plan.push({ pts: b }, { pts: ell(cu, d * 0.48, r - 30, r - 30, 24) }); M.solids.push({ pts: b, z0: zt, z1: zt + 140, round: true }); tap(cu, d - 30, zt, M); continue; }
      const ru = Math.min(n > 1 ? w * 0.17 : w * 0.32, 230), rv = Math.min(d * 0.3, 160); const b = ell(cu, d * 0.44, ru, rv); M.plan.push({ pts: b }); M.lines.push(...ring3(b, zt + 1)); tap(cu, d - 45, zt, M);
    }
  }
  // Cedam Soho : caisson suspendu 2 tiroirs (grand en bas, petit en haut), plan vasque céramique 2 cm, dessus à 90 cm
  // vasque intégrée de 50 cm centrée, à gauche ou à droite (à 8 cm du bord), ou vasque large de 100 cm ; mitigeur derrière la vasque
  function soho(w, d, M, pos) {
    const zt = 900, zc = zt - 20, z0 = zc - 520; M.h = zt;
    block(M, 0, w, 8, d, z0, zc, [{ rows: [['t', 2], ['t', 1]] }]);
    M.solids.push({ pts: rect(0, 0, w, d), z0: zc, z1: zt });
    const bw = pos === 'l' ? Math.min(1000, w - 200) : Math.min(500, w - 160), cu = pos === 'g' ? 80 + bw / 2 : pos === 'd' ? w - 80 - bw / 2 : w / 2;
    const v0 = 60, v1 = Math.max(v0 + 150, d - 120), rim = rrect(cu - bw / 2, v0, cu + bw / 2, v1, 70), cuve = rrect(cu - bw / 2 + 25, v0 + 25, cu + bw / 2 - 25, v1 - 25, 50);
    M.plan.push({ pts: rim }, { pts: cuve }, { pts: ell(cu, (v0 + v1) / 2 + 30, 20, 20, 12) });
    M.lines.push(...ring3(rim, zt + 1), ...ring3(cuve, zt + 1));
    tap(cu, d - 55, zt, M);
  }
  // douche à l'italienne : receveur extra-plat encastré à fleur du carrelage (pentes vers la bonde centrée),
  // vitre fixe de 8 mm et 2 m de haut le long de la façade, profilé contre le mur de côté, barre de maintien vers le mur du fond
  function walkin(w, d, M, it, sh) {
    const H = 2000, L = PL.walkinGlass(it, sh, w), side = PL.walkinSide(sh); M.h = it.wi && it.wi.glass ? H : 0;
    M.solids.push({ pts: rect(0, 0, w, d), z0: 0, z1: 3 });
    const g = 60, cu = w / 2, cv = d / 2, grille = rect(cu - g, cv - g, cu + g, cv + g);
    M.plan.push({ pts: grille });
    for (const [u, v, su, sv] of [[0, 0, -1, -1], [w, 0, 1, -1], [w, d, 1, 1], [0, d, -1, 1]]) { M.plan.push({ pts: [[u, v], [cu + su * g, cv + sv * g]], open: true, dash: true }); M.lines.push([[u, v, 4], [cu + su * g, cv + sv * g, 4]]); }
    M.lines.push(...ring3(grille, 4)); for (let k = 1; k < 6; k++) M.lines.push([[cu - g + 10, cv - g + (2 * g * k) / 6, 4], [cu + g - 10, cv - g + (2 * g * k) / 6, 4]]);
    if (!it.wi || !it.wi.glass) return; // receveur seul : la vitre se pose à part
    const v = 30, u0 = side === 'g' ? 0 : w - L, u1 = side === 'g' ? L : w, uw = side === 'g' ? 0 : w - 20, ub = side === 'g' ? u1 - 80 : u0 + 80, ue = side === 'g' ? u1 : u0;
    M.plan.push({ pts: rect(u0, v - 5, u1, v + 5) }, { pts: [[ub, v + 5], [ub, d]], open: true, dash: true });
    for (const t of [v - 4, v + 4]) M.lines.push([[u0, t, 10], [u1, t, 10]], [[ue, t, 10], [ue, t, H]], [[u0, t, H], [u1, t, H]]);
    M.lines.push([[ue, v - 4, 10], [ue, v + 4, 10]], [[ue, v - 4, H], [ue, v + 4, H]]);
    for (const [a, b, z0, z1] of [[0.22, 0.42, 950, 1350], [0.3, 0.44, 950, 1180]]) M.lines.push([[u0 + (u1 - u0) * a, v - 5, z0], [u0 + (u1 - u0) * b, v - 5, z1]]); // reflets
    M.solids.push({ pts: rect(uw, v - 12, uw + 20, v + 12), z0: 0, z1: H }, { pts: rect(ub - 8, v + 5, ub + 8, d), z0: H - 90, z1: H - 74 });
  }
  // vitre de douche seule : verre 8 mm de 2 m posé au sol (10 mm de jour), profilé mural au bout choisi, barre de maintien en option vers l'arrière (v)
  function showerGlass(w, d, M, sh, it) {
    const g = it && it.vg, H = g ? g.H : 2000, v = d / 2, side = PL.walkinSide(sh), bar = PL.glassBar(sh, it), PW = g ? g.prof : 20, uw = side === 'g' ? 0 : w - PW, ue = side === 'g' ? w : 0; M.h = H;
    const c = g ? PL.bristolCfg(sh) : null, FC = c ? PL.BRISTOL.fin.find((x) => x[0] === c.fin)[2] : null, GC = c ? PL.BRISTOL.verre.find((x) => x[0] === c.verre)[2] : '#dfe9ea';
    for (const t of [v - 4, v + 4]) M.lines.push([[0, t, 10], [w, t, 10]], [[ue, t, 10], [ue, t, H]], [[0, t, H], [w, t, H]]);
    M.lines.push([[ue, v - 4, 10], [ue, v + 4, 10]], [[ue, v - 4, H], [ue, v + 4, H]]);
    for (const [a, b, z0, z1] of [[0.22, 0.42, 950, 1350], [0.3, 0.44, 950, 1180]]) M.lines.push([[w * (side === 'g' ? a : 1 - a), v - 5, z0], [w * (side === 'g' ? b : 1 - b), v - 5, z1]]); // reflets
    const g0 = side === 'g' ? PW : 0, g1 = side === 'g' ? w : w - PW; M.glass.push({ q: [[g0, v, 10], [g1, v, 10], [g1, v, H], [g0, v, H]], col: GC }); /* le verre (transparent en mode Rendu) */
    M.solids.push({ pts: rect(uw, 0, uw + PW, d), z0: 0, z1: H, col: FC }); M.plan.push({ pts: rect(uw, 0, uw + PW, d) });
    if (bar) { const ub = side === 'g' ? w - 80 : 80;
      if (g) { const b = g.bar / 2; M.solids.push({ pts: rect(ub - 12.5, v - 12.5, ub + 12.5, v + 12.5), z0: H - 35, z1: H, col: FC }, { pts: rect(ub - b, v + 12.5, ub + b, v + bar - 25), z0: H - 29, z1: H - 10, col: FC }, { pts: rect(ub - 12.5, v + bar - 25, ub + 12.5, v + bar), z0: H - 32, z1: H - 7, col: FC }); } /* pince sur le verre, barre carrée 19 mm, patte murale */
      else M.solids.push({ pts: rect(ub - 8, v + 4, ub + 8, v + bar), z0: H - 90, z1: H - 74 });
      M.plan.push({ pts: [[ub, d], [ub, v + bar]], open: true, dash: true }); }
  }
  /* baignoire bain-douche Jacob Delafon Néo 170 × 90 : zone de douche 90 cm (pan coupé vers le bain de 70 cm), cuve en pente, dossier incliné ;
     pare-bain Néo 2 volets 111,5 × 140 (verre 6 mm), marchepied en bois glissé dans le retrait côté bain. Cotes relevées sur la vue de dessus du fabricant. */
  /* IKEA PAX : caisson 50 / 75 / 100 × 58 × 201,2 ou 236,4 cm (panneaux 18 mm, socle en retrait), aménagements KOMPLEMENT
     (tablettes, tringles, tiroirs à façade de 16 cm) et portes battantes 49,5 × 195 ou 229 cm (caissons de 50 et 100 seulement),
     posées comme vantaux : elles s'ouvrent et se ferment d'un toucher dans la visite 3D */
  function paxFrame(w, d, M, sh, it) {
    const c = PL.paxCfg(sh, it, w), H = c.h === 201 ? 2012 : 2364, t = 18, DT = 20, F = DT, CC = PL.PAX.col.find((x) => x[0] === c.col)[2], DH = c.h === 201 ? 1950 : 2290, PB = H - DH - 4, iw = w - 2 * t;
    const doors = c.porte !== 'sans' && PL.paxDoorsOK(w), back = d - 8, z0 = PB + t, zT = H - t, deep = d - F > 450;
    M.h = H; M.outline = rect(0, 0, w, d);
    M.solids.push({ pts: rect(0, F, t, d), z0: 0, z1: H, col: CC }, { pts: rect(w - t, F, w, d), z0: 0, z1: H, col: CC }, { pts: rect(t, F, w - t, d), z0: zT, z1: H, col: CC }, { pts: rect(t, F, w - t, d), z0: PB, z1: z0, col: CC }, { pts: rect(t, F + 30, w - t, F + 48), z0: 0, z1: PB, col: CC }, { pts: rect(t, back, w - t, back + 4), z0, z1: zT, col: CC });
    const sv0 = F + 12, sv1 = back - 4, shelf = (z) => M.solids.push({ pts: rect(t + 2, sv0, w - t - 2, sv1), z0: z, z1: z + 16, col: CC });
    const rail = (z) => { if (deep) M.solids.push({ pts: rect(t, (sv0 + sv1) / 2 - 10, w - t, (sv0 + sv1) / 2 + 10), z0: z - 15, z1: z + 15, mat: 'acier' }); else M.solids.push({ pts: rect(w / 2 - 10, sv0 + 20, w / 2 + 10, sv1 - 20), z0: z - 15, z1: z + 15, mat: 'acier' }); };
    const drawers = (n) => { let z = z0 + 30; for (let k = 0; k < n; k++) { M.solids.push({ pts: rect(t + 6, sv0 + 14, w - t - 6, sv1 - 10), z0: z + 20, z1: z + 150, col: CC }, { pts: rect(t + 4, sv0, w - t - 4, sv0 + 14), z0: z, z1: z + 160, col: CC }); M.lines.push([[w / 2 - Math.min(160, iw / 4), sv0 - 0.5, z + 140], [w / 2 + Math.min(160, iw / 4), sv0 - 0.5, z + 140]]); z += 175; } return z; };
    const top = zT - 330 - 16; /* tablette haute : 33 cm de rangement au-dessus */
    if (c.am === 'penderie') { shelf(top); rail(top - 60); shelf(z0 + 300); }
    else if (c.am === 'tiroirs') { const zt = drawers(c.h === 201 ? 3 : 4); shelf(zt + 10); shelf(top); rail(top - 60); }
    else if (c.am === 'double') { const mid = z0 + (top - z0) / 2 + 40; shelf(top); rail(top - 60); shelf(mid); rail(mid - 60); } /* deux tringles superposées */
    else if (c.am === 'tiretag') { const zt = drawers(c.h === 201 ? 2 : 3), n = c.h === 201 ? 3 : 4, step = (zT - zt) / (n + 1); for (let k = 1; k <= n; k++) shelf(zt + step * k - 8); }
    else { const n = c.h === 201 ? 5 : 6, step = (zT - z0) / (n + 1); for (let k = 1; k <= n; k++) shelf(z0 + step * k - 8); }
    M.plan.push({ pts: rect(t, F, w - t, d - 8) });
    if (doors) {
      const DC = c.porte === 'auli' ? '#d9dcde' : CC, gap = 2, n = w >= 900 ? 2 : 1, L = (w - (n + 1) * gap) / n, zd0 = PB + 2, zd1 = PB + 2 + DH;
      M.doors = [];
      for (let k = 0; k < n; k++) {
        const side = n === 2 ? (k === 0 ? 'g' : 'd') : c.ch, u0 = gap + k * (L + gap), u1 = u0 + L, ex = [], hz = Math.min(zd1 - 400, 1200);
        if (c.poignee !== 'sans') ex.push({ pts: [[L - 52, 0], [L - 34, 0], [L - 34, 30], [L - 52, 30]], z0: hz - 150, z1: hz + 150, col: '#b9bcbf' }, { pts: [[L - 50, 0], [L - 36, 0], [L - 36, 14], [L - 50, 14]], z0: hz - 130, z1: hz - 110, col: '#b9bcbf' }, { pts: [[L - 50, 0], [L - 36, 0], [L - 36, 14], [L - 50, 14]], z0: hz + 110, z1: hz + 130, col: '#b9bcbf' }); /* poignée barre et ses pattes */
        if (c.porte === 'bergsbo') for (const [a0, a1, b0, b1] of [[0, 70, zd0, zd1], [L - 70, L, zd0, zd1], [70, L - 70, zd1 - 70, zd1], [70, L - 70, zd0, zd0 + 70], [70, L - 70, zd0 + DH * 0.62 - 35, zd0 + DH * 0.62 + 35]]) ex.push({ pts: [[a0, 0], [a1, 0], [a1, 5], [a0, 5]], z0: b0, z1: b1, col: CC }); /* cadre et traverse en relief */
        if (c.porte === 'auli') ex.push({ pts: [[12, 0], [L - 12, 0], [L - 12, 4], [12, 4]], z0: zd0 + 12, z1: zd1 - 12, mirror: true }); /* miroir */
        M.doors.push({ side, u0, u1, v: 0, th: DT, z0: zd0, z1: zd1, col: DC, ex });
        const hu = side === 'g' ? u0 : u1, sg = side === 'g' ? 1 : -1, arc = []; for (let j = 0; j <= 12; j++) { const a = (j / 12) * Math.PI / 2; arc.push([hu + sg * Math.cos(a) * L, -Math.sin(a) * L]); }
        M.plan.push({ pts: rect(u0, 0, u1, DT) }, { pts: arc, open: true, dash: true }, { pts: [[hu, 0], [hu, -L]], open: true, dash: true }); /* débattement de la porte */
      }
    }
  }
  /* congélateur encastrable Haier UP 55 Série 6 HAUN518EW : 540 × 545 × 1769 mm, Total No Frost, 9 tiroirs en plastique transparent,
     commandes électroniques en haut de la cuve ; porte réversible (vantail animé dans la visite 3D), nue ou habillée d'une façade de meuble */
  function freezerHaier(w, d, M, sh) {
    const c = PL.haierCfg(sh), H = 1769, fac = c.facade !== 'appareil', FT = fac ? 18 : 0, DT = 26 + FT, WH = '#f4f4f2', LI = '#eef0f1', wt = 40, iz0 = 100, iz1 = H - 70, F = DT + 2;
    M.h = H + (fac ? 6 : 0); M.outline = rect(0, 0, w, d);
    M.solids.push({ pts: rect(0, F, wt, d), z0: 20, z1: H, col: WH }, { pts: rect(w - wt, F, w, d), z0: 20, z1: H, col: WH }, { pts: rect(wt, F, w - wt, d), z0: iz1, z1: H, col: WH }, { pts: rect(wt, F, w - wt, d), z0: 20, z1: iz0, col: WH }, { pts: rect(wt, d - 60, w - wt, d), z0: iz0, z1: iz1, col: LI }); /* cuve isolée, ouverte devant */
    for (const [u, v] of [[60, d - 60], [w - 60, d - 60]]) M.solids.push({ pts: ell(u, v, 16, 16, 10), z0: 0, z1: 20, col: '#55575a', round: true });
    M.solids.push({ pts: rect(wt, F, w - wt, F + 40), z0: iz1 - 40, z1: iz1, col: '#e4e6e8' }); M.slabs.push({ face: rect(w / 2 - 70, iz1 - 32, w / 2 + 70, iz1 - 10), v0: F - 1, v1: F, col: '#22303a' }); /* commandes électroniques */
    const n = 9, slot = (iz1 - 50 - iz0) / n; /* 9 tiroirs transparents sur clayettes */
    for (let k = 0; k < n; k++) { const z = iz0 + 8 + k * slot, zt = z + slot - 22;
      M.solids.push({ pts: rect(wt + 2, F + 12, w - wt - 2, d - 64), z0: z - 8, z1: z, col: '#dfe4e7' }, { pts: rect(wt + 10, F + 22, w - wt - 10, d - 70), z0: z, z1: z + 6, col: '#cfd8dd' });
      M.glass.push({ q: [[wt + 8, F + 20, z], [w - wt - 8, F + 20, z], [w - wt - 8, F + 20, zt], [wt + 8, F + 20, zt]], col: '#d6e6ee' }, { q: [[wt + 10, F + 22, z], [wt + 10, d - 70, z], [wt + 10, d - 70, zt - 30], [wt + 10, F + 22, zt - 30]], col: '#d6e6ee' }, { q: [[w - wt - 10, F + 22, z], [w - wt - 10, d - 70, z], [w - wt - 10, d - 70, zt - 30], [w - wt - 10, F + 22, zt - 30]], col: '#d6e6ee' });
      M.solids.push({ pts: rect(w / 2 - 60, F + 14, w / 2 + 60, F + 22), z0: zt - 22, z1: zt - 6, col: '#c3ced4' }); } /* poignée moulée du tiroir */
    const L = w - 4, ex = [], DC = fac ? PL.HAIER.facade.find((x) => x[0] === c.facade)[2] : WH;
    if (fac && c.poignee === 'barre') { const ua = L - 50; ex.push({ pts: [[ua - 9, 0], [ua + 9, 0], [ua + 9, 30], [ua - 9, 30]], z0: 980, z1: 1380, col: '#b9bcbf' }); }
    if (!fac) ex.push({ pts: [[L - 14, 0], [L - 4, 0], [L - 4, 8], [L - 14, 8]], z0: 60, z1: H - 60, col: '#e2e3e1' }); /* joint de porte d'appareil */
    M.doors = [{ side: c.ch, u0: 2, u1: 2 + L, v: 0, th: DT, z0: fac ? 24 : 22, z1: fac ? H + 6 : H - 2, col: DC, ex }];
    const hu = c.ch === 'g' ? 2 : 2 + L, sg = c.ch === 'g' ? 1 : -1, arc = []; for (let j = 0; j <= 12; j++) { const a = (j / 12) * Math.PI / 2; arc.push([hu + sg * Math.cos(a) * L, -Math.sin(a) * L]); }
    M.plan.push({ pts: rect(2, 0, 2 + L, DT) }, { pts: arc, open: true, dash: true }, { pts: [[hu, 0], [hu, -L]], open: true, dash: true }, { pts: rect(wt, F, w - wt, d - 60), dash: true });
  }
  /* congélateur armoire Valberg UF 238 E W625C : 1722 × 595 × 632 mm, 238 L, froid ventilé ; porte réversible animée, intérieur type (tiroirs et abattants) */
  function freezerValberg(w, d, M, sh) {
    const ch = sh && sh.vb && sh.vb.ch === 'g' ? 'g' : 'd', H = 1722, DT = 58, F = DT + 2, WH = '#f5f5f3', LI = '#eef0f1', wt = 45, iz0 = 120, iz1 = H - 80;
    M.h = H; M.outline = rect(0, 0, w, d);
    M.solids.push({ pts: rect(0, F, wt, d), z0: 15, z1: H, col: WH }, { pts: rect(w - wt, F, w, d), z0: 15, z1: H, col: WH }, { pts: rect(wt, F, w - wt, d), z0: iz1, z1: H, col: WH }, { pts: rect(wt, F, w - wt, d), z0: 15, z1: iz0, col: WH }, { pts: rect(wt, d - 70, w - wt, d), z0: iz0, z1: iz1, col: LI });
    for (const [u, v] of [[50, F + 40], [w - 50, F + 40], [50, d - 50], [w - 50, d - 50]]) M.solids.push({ pts: ell(u, v, 16, 16, 10), z0: 0, z1: 15, col: '#5c5e61', round: true });
    const zs = [iz0 + 8]; for (const hh of [190, 190, 190, 250, 250, 190]) zs.push(zs[zs.length - 1] + hh); /* 2 abattants en haut, tiroirs dessous (disposition type) */
    zs.forEach((z, k) => { if (k === zs.length - 1) return; const zt = zs[k + 1] - 14, flap = k >= 4;
      M.solids.push({ pts: rect(wt + 2, F + 10, w - wt - 2, d - 74), z0: z - 8, z1: z, col: '#dde3e6' });
      if (flap) M.glass.push({ q: [[wt + 4, F + 14, z + 10], [w - wt - 4, F + 14, z + 10], [w - wt - 4, F + 14, zt], [wt + 4, F + 14, zt]], col: '#d6e6ee' });
      else { M.solids.push({ pts: rect(wt + 10, F + 22, w - wt - 10, d - 80), z0: z, z1: z + 6, col: '#cfd8dd' }); M.glass.push({ q: [[wt + 8, F + 20, z], [w - wt - 8, F + 20, z], [w - wt - 8, F + 20, zt], [wt + 8, F + 20, zt]], col: '#d6e6ee' }); M.solids.push({ pts: rect(w / 2 - 70, F + 12, w / 2 + 70, F + 20), z0: zt - 26, z1: zt - 8, col: '#c3ced4' }); } });
    const L = w - 4, ua = L - 32, ex = [{ pts: [[ua - 10, 0], [ua + 10, 0], [ua + 10, 34], [ua - 10, 34]], z0: 1000, z1: 1560, col: '#e9eae8' }, { pts: [[ua - 10, 0], [ua + 10, 0], [ua + 10, 12], [ua - 10, 12]], z0: 990, z1: 1010, col: '#d8d9d7' }, { pts: [[ua - 10, 0], [ua + 10, 0], [ua + 10, 12], [ua - 10, 12]], z0: 1550, z1: 1570, col: '#d8d9d7' }]; /* poignée verticale */
    M.doors = [{ side: ch, u0: 2, u1: 2 + L, v: 0, th: DT, z0: 20, z1: H - 4, col: WH, ex }];
    const hu = ch === 'g' ? 2 : 2 + L, sg = ch === 'g' ? 1 : -1, arc = []; for (let j = 0; j <= 12; j++) { const a = (j / 12) * Math.PI / 2; arc.push([hu + sg * Math.cos(a) * L, -Math.sin(a) * L]); }
    M.plan.push({ pts: rect(2, 0, 2 + L, DT) }, { pts: arc, open: true, dash: true }, { pts: [[hu, 0], [hu, -L]], open: true, dash: true });
  }
  /* DJI Romo P : robot Ø 351 × 98 mm (capot transparent), station 425 × 453 × 440 mm à façade arrondie transparente, sur sa plaque de base */
  function romoRobot(M, cu, cv, z, r) {
    M.solids.push({ pts: ell(cu, cv, r - 6, r - 6, 32), z0: z + 12, z1: z + 70, col: '#34373b', round: true }, { pts: ell(cu, cv, r, r, 32), z0: z + 22, z1: z + 62, col: '#5a5e63', round: true }); /* châssis et pare-chocs */
    M.solids.push({ pts: ell(cu, cv, r - 30, r - 30, 28), z0: z + 70, z1: z + 86, col: '#7d8a93', round: true }, { pts: ell(cu, cv - r * 0.15, r * 0.32, r * 0.22, 20), z0: z + 70, z1: z + 92, col: '#2b2e31', round: true }); /* mécanique sous le capot */
    M.solids.push({ pts: ell(cu, cv - r + 26, 40, 9, 12), z0: z + 52, z1: z + 70, col: '#141618', round: true }); /* caméras avant */
    const ring = ell(cu, cv, r - 8, r - 8, 24); for (let k = 0; k < ring.length; k++) { const a = ring[k], b = ring[(k + 1) % ring.length]; M.glass.push({ q: [[a[0], a[1], z + 70], [b[0], b[1], z + 70], [b[0], b[1], z + 98], [a[0], a[1], z + 98]], col: '#dbe6ec' }); } /* capot transparent */
    M.plan.push({ pts: ell(cu, cv, r, r, 32) }, { pts: ell(cu, cv - r + 26, 40, 9, 12) });
  }
  function romoStation(w, d, M, sh) {
    const H = 440, inR = !(sh && sh.romo && sh.romo.robot === false), dk = '#2e3033', lg = '#d6d9dc', fr = 150;
    M.h = H;
    const body = []; for (let k = 0; k <= 8; k++) { const a = Math.PI + (k / 8) * (Math.PI / 2); body.push([fr + Math.cos(a) * fr, fr + Math.sin(a) * fr]); } for (let k = 0; k <= 8; k++) { const a = 1.5 * Math.PI + (k / 8) * (Math.PI / 2); body.push([w - fr + Math.cos(a) * fr, fr + Math.sin(a) * fr]); } body.push([w, d], [0, d]); /* façade arrondie aux angles */
    M.outline = rect(0, 0, w, d);
    M.solids.push({ pts: rect(0, 0, w, d), z0: 0, z1: 12, col: dk }); /* plaque de base */
    M.solids.push({ pts: rect(0, 60, 34, d), z0: 12, z1: 118, col: dk }, { pts: rect(w - 34, 60, w, d), z0: 12, z1: 118, col: dk }, { pts: rect(34, 380, w - 34, d), z0: 12, z1: 118, col: dk }, { pts: body, z0: 118, z1: 134, col: dk }); /* baie d'accueil du robot */
    M.solids.push({ pts: rect(26, 250, w - 26, d - 16), z0: 134, z1: 428, col: '#4a4d52' }, { pts: rect(40, 46, w / 2 - 8, 250), z0: 140, z1: 396, col: '#a9bcc6' }, { pts: rect(w / 2 + 8, 46, w - 40, 250), z0: 140, z1: 380, col: '#8f9aa1' }, { pts: rect(w / 2 - 70, 120, w / 2 + 70, 250), z0: 300, z1: 420, col: '#c8ccd0' }); /* mécanique, réservoirs eau propre (4 L) et sale (3,2 L), sac à poussière */
    M.solids.push({ pts: body, z0: 428, z1: H, col: lg }, { pts: rect(w / 2 - 60, d / 2 - 12, w / 2 + 60, d / 2 + 12), z0: H, z1: H + 6, col: '#b3b7bb' }); /* couvercle et poignée */
    const fb = body.slice(0, 18); for (let k = 0; k < fb.length - 1; k++) { const a = fb[k], b = fb[k + 1]; M.glass.push({ q: [[a[0], a[1], 134], [b[0], b[1], 134], [b[0], b[1], 428], [a[0], a[1], 428]], col: '#dbe6ec' }); } /* façade transparente */
    M.glass.push({ q: [[0, fr, 134], [0, d, 134], [0, d, 428], [0, fr, 428]], col: '#dbe6ec' }, { q: [[w, fr, 134], [w, d, 134], [w, d, 428], [w, fr, 428]], col: '#dbe6ec' });
    M.plan.push({ pts: body });
    if (inR) romoRobot(M, w / 2, 200, 12, 175);
  }
  /* lave-linge Bosch Série 4 WGG04409FR (84,8 × 59,8 × 58,8 cm hors hublot, hublot 32 cm blanc et gris foncé) et sèche-linge AEG Série 9000
     (85 × 59,6 cm, 66,3 cm porte comprise, bandeau et hublot noirs) ; le dessus du lave-linge reçoit le sèche-linge, avec ou sans kit de superposition */
  function laundry(w, d, M, sh, kind) {
    const bosch = kind === 'bosch', H = bosch ? 848 : 850, F = Math.max(0, d - (bosch ? 588 : 613)), WH = '#f5f5f3', cu = w / 2;
    M.solids.push({ pts: rect(0, F, w, d), z0: 12, z1: H, col: WH });
    for (const [u, v] of [[40, F + 40], [w - 40, F + 40], [40, d - 40], [w - 40, d - 40]]) M.solids.push({ pts: ell(u, v, 18, 18, 10), z0: 0, z1: 12, col: '#5c5e61', round: true }); /* pieds réglables */
    M.lines.push([[6, F - 0.5, 75], [w - 6, F - 0.5, 75]], [[6, F - 0.5, 728], [w - 6, F - 0.5, 728]]); /* socle, bandeau */
    if (bosch) {
      M.slabs.push({ face: rect(22, 742, 192, 822), v0: F - 3, v1: F, col: '#f1f1ef' }, { face: ell(300, 782, 33, 33, 28), v0: F - 26, v1: F, round: true, col: '#c4c7ca' }, { face: ell(300, 782, 24, 24, 24), v0: F - 28, v1: F - 26, round: true, col: '#eeeeec' }, { face: rect(392, 756, 566, 808), v0: F - 2, v1: F, col: '#2a2f33' }); /* bac à produits, sélecteur, afficheur */
      M.slabs.push({ face: ell(cu, 452, 232, 232, 44), v0: F - 26, v1: F, round: true, col: '#f4f4f2' }, { face: ell(cu, 452, 196, 196, 40), v0: F - 34, v1: F - 26, round: true, col: '#4b5055' }, { face: ell(cu, 452, 158, 158, 36), v0: F - 42, v1: F - 34, round: true, col: '#384046' }); /* hublot blanc, anneau gris foncé, verre */
      M.lines.push([[w - 140, F - 0.5, 22], [w - 40, F - 0.5, 22]], [[w - 140, F - 0.5, 62], [w - 40, F - 0.5, 62]]); /* trappe du filtre */
      const c = PL.washCfg(sh), K = c.kit === 'tablette' ? 32 : c.kit === 'kit' ? 14 : 0; M.h = H + K;
      if (K) { M.solids.push({ pts: rect(0, F, w, d), z0: H, z1: H + K, col: c.kit === 'tablette' ? '#efefed' : '#d9d9d7' }); if (c.kit === 'tablette') M.slabs.push({ face: rect(cu - 110, H + 9, cu + 110, H + 22), v0: F - 2, v1: F, col: '#c9c9c7' }); } /* kit (tablette coulissante en façade) */
      M.decks = [{ pts: rect(0, F - 70, w, d), z: H + K, name: K ? (c.kit === 'tablette' ? 'kit avec tablette' : 'kit de superposition') : 'dessus', top: true }]; /* un sèche-linge plus profond dépasse un peu à l'avant, comme en vrai */
      M.plan.push({ pts: rect(cu - 232, Math.max(0, F - 42), cu + 232, F) }, { pts: ell(cu, (F + d) / 2, 205, 205, 32) });
    } else {
      M.h = H;
      M.slabs.push({ face: rect(0, 730, w, 846), v0: F - 3, v1: F, col: '#1c1d1f' }, { face: rect(20, 752, 172, 828), v0: F - 6, v1: F - 3, col: '#2b2c2f' }, { face: ell(290, 789, 34, 34, 28), v0: F - 24, v1: F - 3, round: true, col: '#b7babd' }, { face: ell(290, 789, 25, 25, 24), v0: F - 26, v1: F - 24, round: true, col: '#2b2c2f' }, { face: rect(372, 764, 566, 814), v0: F - 4, v1: F - 3, col: '#0f1b22' }); /* bandeau noir : réservoir d'eau, sélecteur chromé, afficheur */
      M.slabs.push({ face: ell(cu, 432, 238, 238, 44), v0: F - 30, v1: F, round: true, col: '#1b1c1e' }, { face: ell(cu, 432, 200, 200, 40), v0: F - 40, v1: F - 30, round: true, col: '#303236' }, { face: ell(cu, 432, 165, 165, 36), v0: F - 48, v1: F - 40, round: true, col: '#3c4146' }); /* hublot noir, anneau effet turbine, verre */
      M.plan.push({ pts: rect(cu - 238, Math.max(0, F - 48), cu + 238, F) }, { pts: ell(cu, (F + d) / 2, 205, 205, 32), dash: true });
    }
  }
  /* habillage de la baignoire Néo : panneaux le long des côtés libres (façade, pan coupé, retrait côté bain, bouts au choix), sous le rebord ;
     carrelage : carreaux un à un (joints de 3 mm, légères nuances de teinte), sinon tablier aluminium laqué blanc */
  function apron(M, P, c, H) {
    const O = [[0, 0], [906, 0], [1033, 200], [1690, 200], [1690, 900], [0, 900]];
    const inset = (pts, t) => { const n = pts.length, L = pts.map((a, i) => { const b = pts[(i + 1) % n], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy); return { p: [a[0] - (dy / l) * t, a[1] + (dx / l) * t], d: [dx / l, dy / l] }; });
      return L.map((e, i) => { const f = L[(i - 1 + n) % n], cr = f.d[0] * e.d[1] - f.d[1] * e.d[0]; if (Math.abs(cr) < 1e-9) return e.p; const t = ((e.p[0] - f.p[0]) * e.d[1] - (e.p[1] - f.p[1]) * e.d[0]) / cr; return [f.p[0] + f.d[0] * t, f.p[1] + f.d[1] * t]; }); };
    const Oo = P(inset(O, 12)), Oi = P(inset(O, 40)), n = Oo.length; let ar = 0; for (let i = 0; i < n; i++) { const a = Oo[i], b = Oo[(i + 1) % n]; ar += a[0] * b[1] - b[0] * a[1]; }
    const free = [0, 1, 2].concat(c.ends === 'bain' || c.ends === 'deux' ? [3] : [], c.ends === 'douche' || c.ends === 'deux' ? [5] : []);
    const tile = c.hab === 'carrelage', T = tile ? PL.NEO.tc.find((x) => x[0] === c.tc) : null, F = tile ? PL.NEO.tf.find((x) => x[0] === c.tf) : null;
    const grout = T ? T[3] : '#efefed', shade = (hex, k) => '#' + [1, 3, 5].map((q) => Math.max(0, Math.min(255, Math.round(parseInt(hex.slice(q, q + 2), 16) * (1 + k))))).map((v) => v.toString(16).padStart(2, '0')).join('');
    let seed = 7; const rnd = () => ((seed = (seed * 9301 + 49297) % 233280) / 233280);
    for (const i of free) {
      const a = Oo[i], b = Oo[(i + 1) % n]; M.solids.push({ pts: [a, b, Oi[(i + 1) % n], Oi[i]], z0: 0, z1: H, col: tile ? grout : '#f1f1ef', nl: tile });
      if (!tile) { M.lines.push([[a[0], a[1], 12], [b[0], b[1], 12]]); continue; } /* tablier : ligne d'ombre au pied */
      const dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy), ux = dx / L, uy = dy / L, sg = ar > 0 ? 1 : -1, nx = uy * sg, ny = -ux * sg, g = 3, tw = F[2], th = F[3];
      for (let s0 = 0; s0 < L - 1; s0 += tw) for (let z0 = 0; z0 < H - 1; z0 += th) {
        const s1 = Math.min(L, s0 + tw), z1 = Math.min(H, z0 + th), p = (s, k) => [a[0] + ux * s + nx * k, a[1] + uy * s + ny * k];
        M.solids.push({ pts: [p(s0 + g / 2, 0), p(s1 - g / 2, 0), p(s1 - g / 2, 5), p(s0 + g / 2, 5)], z0: z0 + g / 2, z1: z1 - g / 2, col: shade(T[2], (rnd() - 0.5) * 0.07) }); /* 5 mm : plus épais que la sonde d'orientation des faces */
      }
    }
  }
  function neoBath(w, d, M, sh) {
    const c = PL.neoCfg(sh), su = w / 1690, sv = d / 900, X = (u) => (c.side === 'd' ? w - u * su : u * su), Y = (v) => v * sv, P = (pts) => pts.map(([u, v]) => [X(u), Y(v)]);
    const box = (u0, u1, v0, v1) => rect(Math.min(X(u0), X(u1)), Y(v0), Math.max(X(u0), X(u1)), Y(v1));
    const WH = c.fin === 'mat' ? '#ecebe7' : '#f7f7f5', ZR = 485, ZB = 120, RT = 18;
    const O = P([[0, 0], [906, 0], [1033, 200], [1690, 200], [1690, 900], [0, 900]]); /* rebord extérieur */
    const T = P([[100, 40], [884, 40], [1011, 240], [1645, 240], [1645, 860], [100, 860]]); /* ouverture de la cuve */
    const BT = P([[196, 96], [848, 96], [981, 305], [1388, 305], [1388, 792], [196, 792]]); /* fond plat (dossier en pente côté bain) */
    const S0 = P([[6, 6], [903, 6], [1030, 206], [1684, 206], [1684, 894], [6, 894]]), S1 = P([[70, 60], [860, 60], [985, 250], [1520, 250], [1520, 885], [70, 885]]); /* coque vue de dehors */
    M.outline = O; M.h = ZR;
    M.solids.push({ pts: O, holes: [T], z0: ZR - RT, z1: ZR, col: WH });
    M.lofts.push({ a: T, b: BT, za: ZR - RT, zb: ZB, in: true, cap: 'up', col: WH });
    if (c.hab === 'nu') { M.lofts.push({ a: S0, b: S1, za: ZR - RT, zb: 100, cap: 'down', col: WH });
      for (const [u, v] of [[240, 170], [800, 170], [240, 780], [800, 780], [1150, 360], [1150, 800], [1430, 360], [1430, 800]]) M.solids.push({ pts: ell(X(u), Y(v), 16, 16, 10), z0: 0, z1: 100, col: '#7b7d80', round: true }); /* pieds réglables */
    } else apron(M, P, c, ZR - RT); /* habillage : carrelage ou tablier aluminium, du sol au rebord */
    M.solids.push({ pts: ell(X(301), Y(456), 40 * su, 40 * sv, 20), z0: ZB, z1: ZB + 3, mat: 'acier', round: true }, { pts: ell(X(301), Y(456), 26 * su, 26 * sv, 16), z0: ZB + 3, z1: ZB + 4, col: '#cfd1d3', round: true }); /* bonde extra-plate Ø 52 */
    for (const [dz, hw] of [[-28, 21], [-14, 32], [0, 35], [14, 32], [28, 21]]) M.solids.push({ pts: box(119, 131, 456 - hw, 456 + hw), z0: 390 + dz - 7, z1: 390 + dz + 7, mat: 'acier' }); /* trop-plein sur la paroi côté douche */
    M.plan.push({ pts: T }, { pts: ell(X(301), Y(456), 26, 26, 14) });
    if (c.pb !== 'sans') { /* pare-bain : volet fixe le long de la douche, volet pivotant sur le pan coupé (fermé) */
      const Hp = 1400, z0 = ZR + 4, z1 = ZR + Hp, K = [X(897), Y(24)], E = [X(1020), Y(218)], A0 = [X(26), Y(22)], A1 = [X(885), Y(22)], noir = c.pb === 'noir', MC = noir ? { col: '#232325' } : { mat: 'acier' };
      M.glass.push({ q: [[A0[0], A0[1], z0], [A1[0], A1[1], z0], [A1[0], A1[1], z1], [A0[0], A0[1], z1]] }, { q: [[K[0], K[1], z0], [E[0], E[1], z0], [E[0], E[1], z1], [K[0], K[1], z1]] });
      const bar2 = (p, q, hw) => { const dx = q[0] - p[0], dy = q[1] - p[1], L = Math.hypot(dx, dy) || 1, nx = (-dy / L) * hw, ny = (dx / L) * hw; return [[p[0] + nx, p[1] + ny], [q[0] + nx, q[1] + ny], [q[0] - nx, q[1] - ny], [p[0] - nx, p[1] - ny]]; };
      M.solids.push(Object.assign({ pts: box(0, 24, 10, 36), z0: ZR, z1: z1 + 10 }, MC)); /* profilé mural */
      if (noir) for (const [p, q] of [[A0, A1], [K, E]]) { M.solids.push({ pts: bar2(p, q, 9), z0: z1 - 18, z1: z1 + 2, col: '#232325' }, { pts: bar2(p, q, 9), z0, z1: z0 + 18, col: '#232325' }); for (const e of [p, q]) M.solids.push({ pts: rect(e[0] - 9, e[1] - 9, e[0] + 9, e[1] + 9), z0, z1: z1 + 2, col: '#232325' }); } /* cadre noir mat */
      for (const zc of [z0 + 180, z1 - 180]) M.solids.push(Object.assign({ pts: rect(K[0] - 22, K[1] - 22, K[0] + 22, K[1] + 22), z0: zc - 30, z1: zc + 30 }, MC)); /* charnières */
      M.plan.push({ pts: [A0, A1], open: true }, { pts: [K, E], open: true }); M.h = z1 + 10;
    }
    if (c.mp) { /* marchepied : plateau à 3 lattes, joues, séparation, fond à lattes (bois huilé) */
      const WD = '#c38d55', uL = (v) => 925 + v * 0.635, sl = (z0, z1) => { for (let k = 0; k < 3; k++) { const a = 4 + k * 64, b = a + 58; M.solids.push({ pts: P([[uL(a), a], [1684, a], [1684, b], [uL(b), b]]), z0, z1, col: WD }); } };
      sl(140, 160); sl(0, 16);
      M.solids.push({ pts: P([[925, 0], [943, 0], [943 + 195 * 0.635, 195], [925 + 195 * 0.635, 195]]), z0: 16, z1: 140, col: WD }, { pts: box(1666, 1684, 0, 195), z0: 16, z1: 140, col: WD }, { pts: box(1331, 1349, 0, 195), z0: 16, z1: 140, col: WD });
      const ST = P([[925, 0], [1684, 0], [1684, 195], [uL(195), 195]]); M.plan.push({ pts: ST, dash: true }); for (const v of [62, 130]) M.plan.push({ pts: P([[uL(v), v], [1684, v]]), open: true, dash: true });
    }
  }
  // suspension 3 lumières : patère (baldaquin) cuivre au plafond, 3 câbles, abat-jour cylindre cuivre Ø 16 × 8 cm
  // coiffé d'un verre clair (diffuseur blanc dedans) ; au plan, symbole de point lumineux (cercle barré) en traits fins
  function pendel3(w, d, M, sh, env) {
    const C = (env && env.ceil) || 2500, zb = PL.pendantBottom(sh, C), r = Math.min(d, w / 3) / 2, cv = d / 2; M.h = 0; M.fill = false; M.dash = true;
    M.outline = rect(0, cv - 35, w, cv + 35);
    M.solids.push({ pts: rect(0, cv - 35, w, cv + 35), z0: C - 40, z1: C });
    for (const cu of [r, w / 2, w - r]) {
      const cup = ell(cu, cv, r, r, 28), glass = ell(cu, cv, r * 0.8, r * 0.8, 24);
      M.plan.push({ pts: cup }, { pts: [[cu - r * 0.7, cv - r * 0.7], [cu + r * 0.7, cv + r * 0.7]], open: true }, { pts: [[cu - r * 0.7, cv + r * 0.7], [cu + r * 0.7, cv - r * 0.7]], open: true });
      M.solids.push({ pts: cup, z0: zb, z1: zb + 80, round: true }, { pts: ell(cu, cv, 20, 20, 12), z0: zb + 115, z1: zb + 130, round: true });
      M.lines.push(...ring3(glass, zb + 115)); for (const k of [0, 6, 12, 18]) M.lines.push([[glass[k][0], glass[k][1], zb + 80], [glass[k][0], glass[k][1], zb + 115]]);
      M.lines.push([[cu, cv, zb + 130], [cu, cv, C - 40]]);
      M.glow.push({ pts: ell(cu, cv, r * 0.82, r * 0.82, 20), z0: zb - 2, z1: zb + 1, round: true, col: '#f6f3ec', k: 1.6 }); // diffuseur au fond de l'abat-jour
    }
    M.lamps = [{ u: w / 2, v: cv, z: zb - 40, kind: 'point', part: 1 }];
  }
  /* ---------- luminaires (luminaire.fr) : M.glow = parties qui s'illuminent (tissu, diffuseur), M.lamps = sources de lumière pour la visite en mode Rendu ---------- */
  PL.lumState = (s) => { const q = (s && s.lum) || {}, it0 = s && s.lib && PL.lib && (PL.lib.furniture || []).find((x) => x.id === s.lib), k = +q.k || (it0 && it0.lum && it0.lum.k) || 2700, i = q.i == null ? 100 : +q.i; return { on: q.on !== false, k: Math.max(2200, Math.min(6500, k)), i: Math.max(1, Math.min(100, i)) }; };
  PL.stefN = (D) => (D < 520 ? 3 : D < 630 ? 5 : 6); // Stefania : 3 lampes Ø 46, 5 lampes Ø 58, 6 lampes Ø 68
  // plans de travail : bois massif lamellé-collé (lamelles de 4 cm) ou finitions unies ; [clé, nom, teinte, veinage, écart entre lamelles, chant]
  PL.PDT = [['chene-clair', 'Chêne clair', '#dcbd92', '#b8935f', 0.05, '#cfae80'], ['chene', 'Chêne naturel', '#c79d6a', '#9c7140', 0.06, '#b88d5a'], ['chene-fume', 'Chêne fumé', '#8f6c4a', '#5e432a', 0.07, '#7f5e40'], ['noyer', 'Noyer', '#7c5639', '#4f3420', 0.08, '#6b4a31'], ['hetre', 'Hêtre', '#dcae80', '#c08e60', 0.04, '#cfa070'], ['acacia', 'Acacia', '#b27b46', '#6e4523', 0.2, '#9c6a3c'], ['blanc', 'Blanc mat', '#efefeb', null, 0, '#e6e6e1'], ['noir', 'Noir mat', '#2b2b2b', null, 0, '#262626'], ['beton', 'Effet béton', '#aaa69e', null, 0, '#9d9991']];
  PL.pdt = (sh) => { const r = PL.PDT.find((x) => x[0] === (sh && sh.pdt)) || PL.PDT[1]; return { key: r[0], name: r[1], top: r[2], grain: r[3], vary: r[4], side: r[5] }; };
  PL.lumNominal = (it, w, d) => (it && it.m === 'rondo' && it.rc ? Math.round((it.lum.lm * Math.min(w, d)) / 450 / 10) * 10 : it && it.m === 'rondo' ? 800 * Math.ceil(Math.min(w, d) / 250 - 0.2) : it && it.m === 'stefania' ? 470 * PL.stefN(Math.min(w, d)) : it && it.m === 'mir' ? 600 : (it && it.lum && it.lum.lm) || 800); // lumens à 100 %
  PL.wallLampZ = (sh, def = 175) => Math.max(300, Math.min(2800, ((sh && +sh.az) || def) * 10)); // centre d'une applique au-dessus du sol (mm)
  PL.bohoH = (D) => Math.round(80 + 0.25 * D); // 280 mm pour Ø 800 ; autres diamètres à l'échelle
  // demi-lune : corde ch le long du mur (v = d), flèche sag vers la pièce
  const halfMoon = (w, d, sag, ch, n = 18) => { const R = (ch * ch / 4 + sag * sag) / (2 * sag), cu = w / 2, cv = d - sag + R, t0 = Math.asin(Math.min(1, ch / 2 / R)); return Array.from({ length: n + 1 }, (_, i) => { const t = -t0 + (2 * t0 * i) / n; return [cu + R * Math.sin(t), cv - R * Math.cos(t)]; }); };
  // applique Lindby Cassian : plâtre blanc en demi-lune sur deux niveaux (32 × 12 × 13 cm), ouverte en haut et en bas : la lumière lèche le mur des deux côtés
  function cassian(w, d, M, sh) {
    const zc = PL.wallLampZ(sh), H = 130, z0 = zc - H / 2, up = halfMoon(w, d, d, w), lo = halfMoon(w, d, d * 0.86, w * 0.9);
    M.h = z0 + H; M.fill = false; M.dash = true; M.outline = up;
    M.solids.push({ pts: lo, z0, z1: z0 + 60, col: '#f3f2ee' }, { pts: up, z0: z0 + 60, z1: z0 + H, col: '#f3f2ee' });
    M.plan.push({ pts: up }, { pts: lo });
    M.glow = [{ pts: halfMoon(w, d, d * 0.62, w * 0.74), z0: z0 + H, z1: z0 + H + 2, col: '#f6f3ec', k: 1.5 }, { pts: halfMoon(w, d, d * 0.55, w * 0.66), z0: z0 - 2, z1: z0, col: '#f6f3ec', k: 1.5 }];
    M.lamps = [{ u: w / 2, v: d - 70, z: z0 + H + 10, kind: 'spot', dir: 1, angle: 0.8, part: 0.5, gain: 3.4 }, { u: w / 2, v: d - 70, z: z0 - 10, kind: 'spot', dir: -1, angle: 0.8, part: 0.5, gain: 3.4 }]; // lumière rasante : le mur s'éclaire en éventail
  }
  const lumCross = (M, cu, cv, r) => M.plan.push({ pts: [[cu - r * 0.7, cv - r * 0.7], [cu + r * 0.7, cv + r * 0.7]], open: true }, { pts: [[cu - r * 0.7, cv + r * 0.7], [cu + r * 0.7, cv - r * 0.7]], open: true });
  // plafonnier Boho beige/jute : tambour de tissu crème au plafond, tambour de jute plus petit dessous, diffuseur blanc au fond
  function boho(w, d, M, env) {
    const C = (env && env.ceil) || 2500, D = Math.min(w, d), H = PL.bohoH(D), cu = w / 2, cv = d / 2, r1 = D / 2, r2 = r1 * 0.74, h1 = H * 0.6; M.h = 0; M.fill = false; M.dash = true;
    M.outline = ell(cu, cv, r1, r1, 40); M.plan.push({ pts: ell(cu, cv, r1, r1, 40) }, { pts: ell(cu, cv, r2, r2, 32), dash: true }); lumCross(M, cu, cv, r2);
    M.glow = [{ pts: ell(cu, cv, r1, r1, 40), z0: C - h1, z1: C, round: true, col: '#ece5d6', k: 0.55 }, { pts: ell(cu, cv, r2, r2, 36), z0: C - H, z1: C - h1, round: true, col: '#b7966b', k: 0.28 },
      { pts: ell(cu, cv, r2 - 12, r2 - 12, 32), z0: C - H - 3, z1: C - H, round: true, col: '#f6f3ec', k: 1.6 }];
    M.lamps = [{ u: cu, v: cv, z: C - H - 35, kind: 'point', part: 1, ns: true }];
  }
  // plafonnier Lindby Stefania : patère bombée noire brossée d'or, bras en volutes avec des feuilles, tulipes de verre blanc couchées vers l'extérieur ;
  // 9,5 cm d'épaisseur sous le plafond ; 3 lampes Ø 46, 5 lampes Ø 58, 6 lampes Ø 68 (hauteur des grands modèles supposée identique)
  function stefania(w, d, M, env) {
    const C = (env && env.ceil) || 2500, D = Math.min(w, d), n = PL.stefN(D), cu = w / 2, cv = d / 2, R = D / 2, GOLD = '#8d6b3c', BODY = '#3b2f27'; M.h = 0; M.fill = false; M.dash = true;
    const P = (r, a) => [cu + r * Math.cos(a), cv + r * Math.sin(a)], rot = (pts, a, c) => pts.map(([x, y]) => [c[0] + x * Math.cos(a) - y * Math.sin(a), c[1] + x * Math.sin(a) + y * Math.cos(a)]);
    M.outline = ell(cu, cv, R, R, 40); M.plan.push({ pts: ell(cu, cv, 65, 65, 20) }); lumCross(M, cu, cv, 65);
    M.solids.push({ pts: ell(cu, cv, 65, 65, 24), z0: C - 30, z1: C, round: true, col: BODY }, { pts: ell(cu, cv, 48, 48, 20), z0: C - 48, z1: C - 30, round: true, col: BODY }, { pts: ell(cu, cv, 12, 12, 10), z0: C - 60, z1: C - 48, round: true, col: GOLD });
    const bar = (pts, z0, z1, wd, col) => { for (let i = 0; i < pts.length - 1; i++) { const [a, b] = [pts[i], pts[i + 1]], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, nx = (-dy / l) * wd / 2, ny = (dx / l) * wd / 2; M.solids.push({ pts: [[a[0] + nx, a[1] + ny], [b[0] + nx, b[1] + ny], [b[0] - nx, b[1] - ny], [a[0] - nx, a[1] - ny]], z0, z1, col }); } };
    const leaf = (c, a) => M.solids.push({ pts: rot(ell(0, 0, 24, 10, 10), a, c), z0: C - 58, z1: C - 52, round: true, col: GOLD });
    for (let k = 0; k < n; k++) {
      const a0 = (2 * Math.PI * k) / n + 0.3, rT = R - 120, arm = Array.from({ length: 10 }, (_, i) => { const t = i / 9; return P(40 + (rT - 40) * t, a0 + 0.38 * Math.sin(Math.PI * t)); });
      bar(arm, C - 58, C - 50, 9, BODY); M.plan.push({ pts: arm, open: true, dash: true });
      const curl = Array.from({ length: 8 }, (_, i) => { const t = i / 7; return P(55 + R * 0.38 * t, a0 - 0.5 - 0.9 * t * t); }); bar(curl, C - 56, C - 51, 6, BODY);
      leaf(P(R * 0.32, a0 + 0.3), a0 + 1.2); leaf(curl[7], a0 - 1.6); leaf(P(R * 0.55, a0 + 0.22), a0 - 0.4);
      // tulipe de verre blanc couchée, ouverte vers l'extérieur (trois tronçons de plus en plus larges)
      const at = a0, base = P(R - 135, at); // la tulipe finit au bord du diamètre
      for (const [r0, len, rr, z0, z1] of [[0, 45, 22, C - 82, C - 48], [40, 50, 33, C - 90, C - 40], [85, 45, 38, C - 95, C - 36]]) M.glow.push({ pts: rot(ell(r0 + len / 2, 0, len / 2, rr, 14), at, base), z0, z1, round: true, col: '#f3f1ec', k: 1.1 });
      M.plan.push({ pts: rot(ell(65, 0, 65, 38, 16), at, base), dash: true });
    }
    M.lamps = [{ u: cu, v: cv, z: C - 85, kind: 'point', part: 1 }];
  }
  // lampes de chevet posées (z = 0 au plateau du support) : pied, tige, abat-jour en tissu, plastique, verre ou opaline qui s'illumine
  const disc = (cu, cv, r, z0, z1, col, n = 20) => ({ pts: ell(cu, cv, r, r, n), z0, z1, round: true, col });
  function lampe(w, d, M, it, sh) {
    const cu = w / 2, cv = d / 2, k = it.lp; M.fill = false; M.outline = ell(cu, cv, Math.min(w, d) / 2, Math.min(w, d) / 2, 28); M.plan.push({ pts: M.outline }); lumCross(M, cu, cv, Math.min(w, d) / 4);
    const S = (q) => M.solids.push(q), Gl = (q, kk, col) => M.glow.push(Object.assign(q, { k: kk, col }));
    if (k === 'arstid') { // pied et tige laiton (ou nickel), abat-jour cylindre en polyester blanc de 22 cm sur 22
      const met = sh && sh.fin === 'nickel' ? '#b9bcbf' : '#b8945a'; M.h = 550;
      S(disc(cu, cv, 75, 0, 14, met)); S(disc(cu, cv, 9, 14, 345, met, 12)); S(disc(cu, cv, 14, 330, 345, met, 12));
      Gl(disc(cu, cv, 110, 330, 550, null, 32), 0.95, '#f2eee6');
      M.lamps = [{ u: cu, v: cv, z: 320, kind: 'spot', dir: -1, angle: 1.05, part: 0.55, gain: 1.6 }, { u: cu, v: cv, z: 560, kind: 'spot', dir: 1, angle: 0.95, part: 0.45, gain: 1.6 }];
    } else if (k === 'lampan') { // pied conique en plastique blanc, abat-jour conique qui s'illumine tout entier
      M.h = 290; S(disc(cu, cv, 65, 0, 40, '#f1f0ec')); S(disc(cu, cv, 48, 40, 80, '#f1f0ec')); S(disc(cu, cv, 30, 80, 115, '#f1f0ec'));
      Gl(disc(cu, cv, 95, 115, 175, null, 28), 1.0, '#f6f3ec'); Gl(disc(cu, cv, 80, 175, 235, null, 26), 1.0, '#f6f3ec'); Gl(disc(cu, cv, 62, 235, 290, null, 24), 1.0, '#f6f3ec');
      M.lamps = [{ u: cu, v: cv, z: 300, kind: 'point', part: 1 }];
    } else if (k === 'nymane') { // pied et dôme en métal blanc, verre dépoli dessus et dessous : la lumière part vers le haut et vers le bas
      M.h = 330; S(disc(cu, cv, 90, 0, 18, '#ecebe7')); S(disc(cu, cv, 9, 18, 200, '#ecebe7', 12)); S(disc(cu, cv, 120, 212, 312, '#ecebe7', 32));
      Gl(disc(cu, cv, 112, 200, 212, null, 30), 1.7, '#f6f4ef'); Gl(disc(cu, cv, 108, 312, 330, null, 30), 1.7, '#f6f4ef');
      M.lamps = [{ u: cu, v: cv, z: 190, kind: 'spot', dir: -1, angle: 1.1, part: 0.5, gain: 1.6 }, { u: cu, v: cv, z: 340, kind: 'spot', dir: 1, angle: 1.1, part: 0.5, gain: 1.6 }];
    } else { // AGATHILDA : pied en marbre noir, chapeau de champignon en opaline
      M.h = 270; S(disc(cu, cv, 34.5, 0, 142, '#2c2b2a', 16)); const R = Math.min(w, d) / 2;
      for (const [z0, z1, f] of [[142, 172, 1], [172, 205, 0.96], [205, 235, 0.84], [235, 256, 0.64], [256, 270, 0.38]]) Gl(disc(cu, cv, R * f, z0, z1, null, 30), 1.2, '#f6f4ef');
      M.lamps = [{ u: cu, v: cv, z: 185, kind: 'point', part: 1 }];
    }
  }
  // plafonnier Rondo (TK Lighting) : tambour de tissu blanc de 13 cm, platine métal au plafond, diffuseur blanc dessous
  /* ---------- plantes : silhouettes simplifiées (tiges en tronçons empilés, feuilles en plaques fines), à l'échelle ---------- */
  const prng = (seed) => { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
  const POTS = { creme: ['#e8dfcc', '#d6c9b0'], terre: ['#b86a45', '#a25a39'], blanc: ['#f1f0ec', '#e2e0da'], noir: ['#2e2e2e', '#262626'], panier: ['#c8a676', '#a98a5c'] };
  PL.POTS = [['creme', 'Céramique crème'], ['terre', 'Terre cuite'], ['blanc', 'Blanc'], ['noir', 'Noir'], ['panier', 'Panier tressé']];
  PL.plantH = (it, sh) => { const hs = it.phs || [it.ph], v = sh && +sh.ph; return (hs.includes(v) ? v : it.ph) * 10; };
  const PROF = { lens: (u) => Math.sin(Math.PI * u), oval: (u) => Math.pow(Math.sin(Math.PI * u), 0.6), heart: (u) => Math.pow(Math.sin(Math.PI * Math.pow(u, 0.75)), 0.55), fiddle: (u) => Math.pow(Math.sin(Math.PI * Math.pow(u, 1.3)), 0.7) * (0.55 + 0.5 * u), spoon: (u) => Math.pow(Math.sin(Math.PI * Math.pow(u, 1.4)), 0.8), petal: (u) => Math.pow(Math.sin(Math.PI * Math.pow(u, 0.8)), 0.7) };
  const leafPts = (x, y, a, L, W, prof, N = 10) => { const up = [], lo = []; for (let i = 0; i <= N; i++) { const u = i / N, h = (W / 2) * Math.max(0.02, prof(u)); up.push([u * L, h]); if (i > 0 && i < N) lo.push([u * L, -h]); } const c = Math.cos(a), s = Math.sin(a); return up.concat(lo.reverse()).map(([p, q]) => [x + p * c - q * s, y + p * s + q * c]); };
  const star = (x, y, ro, ri, n, rot) => { const o = []; for (let k = 0; k < 2 * n; k++) { const a = rot + (k * Math.PI) / n, r = k % 2 ? ri : ro; o.push([x + Math.cos(a) * r, y + Math.sin(a) * r]); } return o; };
  function plante(w, d, M, it, sh) {
    const H = PL.plantH(it, sh), k = H / (it.ph * 10), kp = Math.sqrt(k), cu = w / 2, cv = d / 2, R = Math.min(w, d) / 2;
    const rand = prng([...it.id].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7)), pc = POTS[(sh && sh.pot) || it.pot] || POTS.terre, S = (q) => M.solids.push(Object.assign(q, { nl: true })), TAU = Math.PI * 2;
    M.h = H; M.fill = false; M.outline = ell(cu, cv, R, R, 32); M.plan.push({ pts: ell(cu, cv, R, R, 32), dash: true });
    const cyl = (x, y, r, z0, z1, col, n = 16) => S({ pts: ell(x, y, r, r, n), z0, z1, round: true, col });
    const plate = (pts, z, t, col, holes) => S({ pts, holes, z0: z, z1: z + t, col });
    const pot = (rT, rB, Hp, ribs) => { rT *= kp; rB *= kp; Hp *= kp; const n = ribs ? Math.max(4, Math.round(Hp / 36)) : 4;
      for (let i = 0; i < n; i++) cyl(cu, cv, rB + (rT - rB) * ((i + 0.5) / n) - (ribs && i % 2 ? 3 : 0), (Hp * i) / n, (Hp * (i + 1)) / n, ribs && i % 2 ? pc[1] : pc[0], 28);
      S({ pts: ell(cu, cv, rT + 3, rT + 3, 28), holes: [ell(cu, cv, rT - 9, rT - 9, 28)], z0: Hp - 14, z1: Hp + 2, round: true, col: pc[0] }); cyl(cu, cv, rT - 9, Hp - 40, Hp - 28, '#4a3b2d', 24);
      M.plan.push({ pts: ell(cu, cv, rT + 3, rT + 3, 28) }); return { top: Hp - 28, r: rT - 12 }; };
    // tige en tronçons empilés de p0 à p1 ([x, y, z]) ; r et col peuvent dépendre de la position (f) ou du tronçon (j) ; shape : section autre qu'un rond
    const stem = (p0, p1, r, col, n, shape) => { for (let i = 0; i < n; i++) { const f = (i + 0.5) / n, x = p0[0] + (p1[0] - p0[0]) * f, y = p0[1] + (p1[1] - p0[1]) * f, za = p0[2] + ((p1[2] - p0[2]) * i) / n, zb = p0[2] + ((p1[2] - p0[2]) * (i + 1)) / n, rr = typeof r === 'function' ? r(f) : r;
      S({ pts: shape ? shape(x, y, rr, f) : ell(x, y, rr, rr, 10), z0: Math.min(za, zb), z1: Math.max(za, zb, Math.min(za, zb) + 6), round: !shape, col: typeof col === 'function' ? col(i) : col }); } };
    // feuille inclinée : bandes successives de la base à la pointe, chacune un peu plus haute (slope > 0) ou plus basse (< 0)
    const tilt = (x, y, a, L, W, prof, z, t, slope, col, holes, nb = 6) => { const c = Math.cos(a), sn = Math.sin(a), T = ([p, q]) => [x + p * c - q * sn, y + p * sn + q * c], tb = Math.max(t, (Math.abs(slope) * L) / nb + 1.5); // bandes jointives : pas de jour entre deux marches
      for (let b = 0; b < nb; b++) { const u0 = b / nb, u1 = (b + 1) / nb, up = [], lo = [];
        for (let i = 0; i <= 3; i++) { const u = u0 + ((u1 - u0) * i) / 3, h = (W / 2) * Math.max(0.03, prof(u)); up.push([u * L, h]); lo.push([u * L, -h]); }
        const hs = (holes || []).filter((hp) => { const cx = hp.reduce((m, q) => m + q[0], 0) / hp.length; return cx >= u0 * L && cx < u1 * L; }).map((hp) => hp.map(T));
        plate(up.concat(lo.reverse()).map(T), z + slope * L * ((u0 + u1) / 2) - (slope < 0 ? 0 : tb - t), tb, col, hs.length ? hs : undefined); }
      return leafPts(x, y, a, L, W, prof, 12); };
    const tangLens = (x, y, a, wd, th) => leafPts(x - (Math.cos(a) * wd) / 2, y - (Math.sin(a) * wd) / 2, a, wd, Math.max(4, th), PROF.lens, 8);
    const pl = it.pl;
    if (pl === 'euphorbe') { // euphorbe trigona : colonnes à trois arêtes, petites feuilles en cuillère sur le haut des arêtes, tuteur en bambou
      const p = pot(150, 128, 300, true), z0 = p.top, Ht = H - z0; cyl(cu + 40 * kp, cv - 30 * kp, 6, z0, z0 + Ht * 0.55, '#c9b07a', 8);
      for (let i = 0; i < 14; i++) {
        const a = rand() * TAU, rr = Math.sqrt(rand()) * p.r * 0.7, x0 = cu + Math.cos(a) * rr, y0 = cv + Math.sin(a) * rr, hh = Ht * (i === 0 ? 1 : i === 1 ? 0.92 : 0.36 + rand() * 0.55), lean = (30 + rand() * 70) * k, la = a + (rand() - 0.5) * 0.8;
        const x1 = x0 + Math.cos(la) * lean, y1 = y0 + Math.sin(la) * lean, rot = rand() * 2, rS = (24 + rand() * 12) * kp, n = Math.max(4, Math.round(hh / 150));
        stem([x0, y0, z0], [x1, y1, z0 + hh], (f) => rS * (1 - 0.4 * f), (j) => (j % 2 ? '#41723a' : '#3b6a33'), n, (x, y, r) => star(x, y, r, r * 0.55, 3, rot));
        const nL = Math.round(8 + rand() * 8);
        for (let j = 0; j < nL; j++) { const f = 0.42 + (0.58 * (j + rand() * 0.7)) / nL, zl = z0 + hh * f, xs = x0 + (x1 - x0) * f, ys = y0 + (y1 - y0) * f, aa = rot + Math.floor(rand() * 3) * (TAU / 3) + (rand() - 0.5) * 0.6, r2 = rS * (1 - 0.4 * f);
          tilt(xs + Math.cos(aa) * r2, ys + Math.sin(aa) * r2, aa, (55 + rand() * 22) * kp, (22 + rand() * 8) * kp, PROF.spoon, zl, 3, 0.7, rand() < 0.5 ? '#6e9e4c' : '#7aa85a', null, 4); }
      }
    } else if (pl === 'monstera') { // feuilles en cœur percées, au bout de longs pétioles
      const p = pot(140, 115, 260, false), z0 = p.top;
      for (let i = 0; i < 9; i++) {
        const f = rand(), a = i * 2.4 + rand() * 0.4, L = (300 + 110 * rand()) * k, zl = z0 + (H - z0 - 30) * (0.42 + 0.58 * f), rb = Math.max(40 * k, (R - L - 10) * (1 - 0.55 * f)), bx = cu + Math.cos(a) * rb, by = cv + Math.sin(a) * rb;
        stem([cu + Math.cos(a) * 20 * k, cv + Math.sin(a) * 20 * k, z0], [bx, by, zl], 9 * kp, '#4b7a3a', Math.max(4, Math.round((zl - z0) / 90)));
        const hole = (u, side) => ell(u * L, side * L * 0.2, L * 0.028, L * 0.085, 10);
        const pts = tilt(bx, by, a, L, L * 0.9, PROF.heart, zl, 4, -0.38, i % 2 ? '#2f6a36' : '#2a5e30', [0.3, 0.47, 0.64].flatMap((u) => [hole(u, 1), hole(u, -1)]), 12); M.plan.push({ pts });
      }
    } else if (pl === 'ficus') { // figuier lyre : tronc, grandes feuilles en violon étagées en spirale
      const p = pot(150, 125, 300, false), z0 = p.top, zt = z0 + (H - z0) * 0.5, tx = cu + 20 * k, ty = cv - 10 * k;
      stem([cu, cv, z0], [tx, ty, zt], 17 * kp, '#7b6c58', 5); stem([tx, ty, zt], [cu + 8 * k, cv, H - 160 * k], (f) => 11 * kp * (1 - 0.4 * f), '#6f7a4a', 5);
      for (let i = 0; i < 32; i++) { const f = i / 31, a = i * 2.39996, zl = z0 + (H - z0 - 40) * (0.32 + 0.68 * f) + rand() * 25, L = (210 + 70 * rand()) * k * (1 - 0.22 * f), rb = 25 * k + (1 - f) * 50 * k;
        const bx = cu + 14 * k + Math.cos(a) * rb, by = cv - 5 * k + Math.sin(a) * rb, pts = tilt(bx, by, a + (rand() - 0.5) * 0.4, L, L * 0.62, PROF.fiddle, zl, 4, 0.55 - 0.5 * rand(), i % 2 ? '#3f6f31' : '#4a7d38', null, 9); if (i % 3 === 0) M.plan.push({ pts }); }
    } else if (pl === 'sansevieria') { // feuilles en lame dressées, de plus en plus fines vers la pointe, rayées de vert clair
      const p = pot(100, 85, 200, false), z0 = p.top;
      for (let i = 0; i < 10; i++) { const a = rand() * TAU, rr = rand() * p.r * 0.6, x0 = cu + Math.cos(a) * rr, y0 = cv + Math.sin(a) * rr, hh = (H - z0) * (0.55 + 0.45 * rand()), rot = rand() * Math.PI, lean = rand() * 45 * k, W0 = (55 + rand() * 20) * kp;
        stem([x0, y0, z0], [x0 + Math.cos(a) * lean, y0 + Math.sin(a) * lean, z0 + hh], (f) => W0 * (1 - 0.8 * f * f), (j) => ['#2f5b35', '#4a784c', '#3a6840'][j % 3], 6, (x, y, wd) => tangLens(x, y, rot, wd, wd * 0.16)); }
    } else if (pl === 'zz') { // zamioculcas : tiges arquées garnies de folioles ovales brillantes
      const p = pot(110, 92, 220, true), z0 = p.top;
      for (let i = 0; i < 8; i++) { const a = (i * TAU) / 8 + rand() * 0.5, hh = (H - z0) * (0.6 + 0.4 * rand()), lean = (60 + rand() * 80) * k, x1 = cu + Math.cos(a) * lean, y1 = cv + Math.sin(a) * lean;
        stem([cu + Math.cos(a) * 15 * k, cv + Math.sin(a) * 15 * k, z0], [x1, y1, z0 + hh], (f) => 8 * kp * (1 - 0.4 * f), '#3d5f2c', 6);
        for (let j = 0; j < 6; j++) { const f = 0.3 + (0.7 * j) / 6, xs = cu + (x1 - cu) * f, ys = cv + (y1 - cv) * f, zl = z0 + hh * f;
          for (const sd of [1, -1]) tilt(xs, ys, a + sd * (Math.PI / 2 - 0.5), (60 + rand() * 15) * k, 28 * k, PROF.oval, zl + (sd > 0 ? 0 : 8), 3, 0.35, sd > 0 ? '#2c5a28' : '#386c31', null, 3); }
        plate(leafPts(x1, y1, a, 58 * k, 26 * k, PROF.oval, 8), z0 + hh, 3, '#2c5a28'); }
    } else if (pl === 'aloe') { // rosette de feuilles charnues qui montent puis s'écartent
      const p = pot(100, 80, 170, false), z0 = p.top;
      for (let i = 0; i < 13; i++) { const a = i * 2.4, len = (140 + rand() * 45) * k, zt = z0 + (H - z0) * (0.55 + 0.45 * rand()), W0 = 46 * kp, col = i % 2 ? '#7d9e6a' : '#8fae7b';
        for (let s = 0; s < 6; s++) { const fa = s / 6, fb = (s + 1) / 6, f = (fa + fb) / 2, rr = len * Math.pow(f, 1.6); S({ pts: tangLens(cu + Math.cos(a) * rr, cv + Math.sin(a) * rr, a + Math.PI / 2, W0 * (1 - 0.85 * f), W0 * 0.38 * (1 - 0.7 * f)), z0: z0 + (zt - z0) * Math.sqrt(fa), z1: z0 + (zt - z0) * Math.sqrt(fb), col }); } }
    } else if (pl === 'cierge') { // cactus colonne à côtes, deux bras coudés
      const p = pot(90, 75, 160, false), z0 = p.top, col = (j) => (j % 2 ? '#4f7d40' : '#45713a'), rib = (x, y, r) => star(x, y, r, r * 0.84, 8, 0), r0 = 48 * kp;
      stem([cu, cv, z0], [cu, cv, H - 50 * k], r0, col, 6, rib); stem([cu, cv, H - 50 * k], [cu, cv, H], (f) => r0 * (0.85 - 0.55 * f), col, 2, rib);
      for (const [a, zA, hA] of [[0.4, 0.42, 0.26], [3.5, 0.56, 0.18]]) { const zb = z0 + (H - z0) * zA, ex = cu + Math.cos(a) * 92 * k, ey = cv + Math.sin(a) * 92 * k;
        stem([cu + Math.cos(a) * 40 * k, cv + Math.sin(a) * 40 * k, zb], [ex, ey, zb + 55 * k], 30 * kp, col, 3, rib); stem([ex, ey, zb + 55 * k], [ex, ey, zb + 55 * k + (H - z0) * hA], (f) => 32 * kp * (1 - 0.3 * f * f), col, 4, rib); }
    } else if (pl === 'boule') { // cactus boule doré : sphère à côtes à moitié enterrée, couronne jaune
      const p = pot(105, 88, 110, false), rb = Math.min(R - 12, (H - p.top) / 1.65), zc = H - rb;
      for (let i = 0; i < 9; i++) { const t0 = -0.55 + (i * 2.12) / 9, t1 = -0.55 + ((i + 1) * 2.12) / 9, za = Math.max(p.top, zc + rb * Math.sin(t0)), zb = zc + rb * Math.sin(t1), r = rb * Math.cos((t0 + t1) / 2); if (zb > za + 2) S({ pts: star(cu, cv, r, r * 0.9, 18, 0), z0: za, z1: zb, col: i % 2 ? '#5d8a3e' : '#527d36' }); }
      cyl(cu, cv, rb * 0.22, H - 6, H, '#d8c56a', 18);
    } else if (pl === 'echeveria') { // rosette en coupelle : couronnes de pétales charnus, de plus en plus petites vers le cœur
      const p = pot(70, 55, 60, false), z0 = p.top;
      [[10, 58, 30, 0, '#8fb09d'], [9, 46, 26, 9, '#9cbaa7'], [8, 34, 22, 18, '#a9c4b2'], [6, 22, 16, 27, '#b7cdbd']].forEach(([n, L, W, dz, col], r) => { for (let j = 0; j < n; j++) plate(leafPts(cu, cv, (j * TAU) / n + r * 0.31, L * kp, W * kp, PROF.petal, 8), z0 + dz * kp, 8 * kp, col); });
    } else if (pl === 'crassula') { // arbre de jade : tronc épais, branches, grappes de feuilles rondes et charnues
      const p = pot(100, 85, 170, true), z0 = p.top, zt = z0 + (H - z0) * 0.45; stem([cu, cv, z0], [cu, cv, zt], 20 * kp, '#7a7650', 3);
      for (let b = 0; b < 4; b++) { const a = b * 1.7 + rand(), ex = cu + Math.cos(a) * (60 + rand() * 40) * k, ey = cv + Math.sin(a) * (60 + rand() * 40) * k, ez = z0 + (H - z0) * (0.72 + 0.2 * rand());
        stem([cu, cv, zt], [ex, ey, ez], (f) => 12 * kp * (1 - 0.4 * f), '#6f7148', 4);
        for (let l = 0; l < 10; l++) { const aa = rand() * TAU, rr = rand() * 22 * k; plate(leafPts(ex + Math.cos(aa) * rr, ey + Math.sin(aa) * rr, aa, (32 + rand() * 10) * kp, 23 * kp, PROF.oval, 8), ez - 40 * k + rand() * 70 * k, 9 * kp, l % 2 ? '#4c7d3c' : '#5a8a45'); } }
    } else if (pl === 'haworthia') { // petite rosette de feuilles pointues dressées
      const p = pot(45, 38, 80, false), z0 = p.top;
      for (let i = 0; i < 14; i++) { const a = i * 2.4, len = (26 + rand() * 14) * k, zt = z0 + (H - z0) * (0.6 + 0.4 * rand());
        for (let s = 0; s < 3; s++) { const f = (s + 0.5) / 3, rr = len * f; S({ pts: tangLens(cu + Math.cos(a) * rr, cv + Math.sin(a) * rr, a + Math.PI / 2, 18 * kp * (1 - 0.7 * f), 6 * kp), z0: z0 + ((zt - z0) * s) / 3, z1: z0 + ((zt - z0) * (s + 1)) / 3, col: i % 2 ? '#3f6b45' : '#4d7a52' }); } }
    }
  }
  /* plafonnier LED en feuilles : 5 têtes de deux feuilles ajourées (une grande, une petite) en moulinet autour d'une patère ronde ;
     chaque feuille est un anneau en amande, un peu courbé : cerclage métal blanc et dessous en acrylique qui s'allume */
  function fleur5(w, d, M, env) {
    const C = (env && env.ceil) || 2500, cu = w / 2, cv = d / 2, R = Math.min(w, d) / 2; M.h = 0; M.fill = false; M.dash = true;
    const loop = (L, Wm, bw, bend) => { // anneau dans son repère : x de la base (0) à la pointe (L)
      const N = 30, h = (u) => (Wm / 2) * Math.pow(Math.max(0, Math.sin(Math.PI * Math.pow(Math.min(1, Math.max(0, u)), 0.72))), 0.75), a = bw * 1.1, b = bw * 2.3, o = [], i = [];
      for (let k = 0; k < N; k++) { const t = k / N, c = (1 - Math.cos(2 * Math.PI * t)) / 2, sg = t < 0.5 ? 1 : -1, x = L * c, xi = a + (L - a - b) * c;
        o.push([x, sg * h(x / L) * (sg < 0 ? 0.86 : 1)]); i.push([xi, sg * Math.max(4, h(xi / L) * (sg < 0 ? 0.86 : 1) - bw)]); }
      const bd = (p) => [p[0], p[1] + (bend * p[0] * p[0]) / L]; return { o: o.map(bd), i: i.map(bd).reverse() };
    };
    const heads = [];
    for (let k = 0; k < 5; k++) { const th = (k * 2 * Math.PI) / 5;
      heads.push({ lp: loop(235, 116, 16, 0.22), r0: 50, a0: th, ax: th + 0.32, z0: C - 74, z1: C - 44 });
      heads.push({ lp: loop(172, 88, 14, 0.26), r0: 46, a0: th + 0.62, ax: th + 0.62 + 0.42, z0: C - 80, z1: C - 54 }); }
    const place = (H, p) => { const bx = Math.cos(H.a0) * H.r0, by = Math.sin(H.a0) * H.r0, c = Math.cos(H.ax), s = Math.sin(H.ax); return [bx + p[0] * c - p[1] * s, by + p[0] * s + p[1] * c]; };
    let mr = 1; for (const H of heads) for (const p of H.lp.o) { const q = place(H, p); mr = Math.max(mr, Math.hypot(q[0], q[1])); }
    const sc = (R - 3) / mr, P = (H, p) => { const q = place(H, p); return [cu + q[0] * sc, cv + q[1] * sc]; };
    M.outline = ell(cu, cv, R, R, 40); M.plan.push({ pts: ell(cu, cv, R, R, 40), dash: true }, { pts: ell(cu, cv, 75, 75, 24) });
    M.solids.push({ pts: ell(cu, cv, 75, 75, 32), z0: C - 22, z1: C, round: true, col: '#f1f1ef' }, { pts: ell(cu, cv, 46, 46, 24), z0: C - 70, z1: C - 22, round: true, col: '#ececea' });
    M.glow = [];
    for (const H of heads) {
      const o = H.lp.o.map((p) => P(H, p)), i = H.lp.i.map((p) => P(H, p)); M.plan.push({ pts: o }, { pts: i });
      M.solids.push({ pts: o, holes: [i], z0: H.z0, z1: H.z1, col: '#ececea' }); // cerclage
      M.glow.push({ pts: o, holes: [i], z0: H.z0 - 3, z1: H.z0 + 1, col: '#fbfbf9', k: 1.5 }); // acrylique en dessous
    }
    M.lamps = [{ u: cu, v: cv, z: C - 140, kind: 'point', part: 1, ns: true }];
  }
  function rondo(w, d, M, env, it) {
    const C = (env && env.ceil) || 2500, D = Math.min(w, d), H = 130, cu = w / 2, cv = d / 2, r = D / 2, rc = it && it.rc; M.h = 0; M.fill = false; M.dash = true;
    M.outline = ell(cu, cv, r, r, 40); M.plan.push({ pts: ell(cu, cv, r, r, 40) }, { pts: ell(cu, cv, r - 15, r - 15, 36), dash: true }); lumCross(M, cu, cv, r);
    if (rc) { // liseré caramel en haut et en bas de l'abat-jour, qui déborde un peu du tissu ; il cerne le diffuseur vu d'en dessous
      M.solids.push({ pts: ell(cu, cv, r + 2, r + 2, 44), z0: C - 9, z1: C, round: true, col: rc.trim }, { pts: ell(cu, cv, r + 2, r + 2, 44), z0: C - H - 2, z1: C - H + 7, round: true, col: rc.trim });
      M.glow = [{ pts: ell(cu, cv, r, r, 40), z0: C - H + 7, z1: C - 9, round: true, col: rc.fab, k: 0.42 }, { pts: ell(cu, cv, r - 14, r - 14, 36), z0: C - H - 4, z1: C - H - 2, round: true, col: rc.dif, k: 1.6 }];
      M.lamps = [{ u: cu, v: cv, z: C - H - 40, kind: 'point', part: 1, ns: true }]; return;
    }
    M.solids.push({ pts: ell(cu, cv, r - 6, r - 6, 36), z0: C - 8, z1: C, round: true, col: '#ecebe8' });
    M.glow = [{ pts: ell(cu, cv, r, r, 40), z0: C - H, z1: C - 8, round: true, col: '#f3f2ef', k: 0.55 }, { pts: ell(cu, cv, r - 15, r - 15, 36), z0: C - H - 3, z1: C - H, round: true, col: '#f7f6f3', k: 1.6 }];
    M.lamps = [{ u: cu, v: cv, z: C - H - 40, kind: 'point', part: 1, ns: true }];
  }
  /* spot : collerette plaquée au plafond et lentille qui brille (encastré), ou cylindre vissé dessous (saillie) ; cône de lumière vers le bas */
  function spotLum(w, d, M, env, it) {
    const C = (env && env.ceil) || 2500, o = (it && it.so) || {}, cu = w / 2, cv = d / 2, r = Math.min(w, d) / 2, col = o.col || '#efeeeb', H = o.sail || 0;
    M.h = 0; M.fill = false; M.dash = true; M.outline = ell(cu, cv, r, r, 28);
    M.plan.push({ pts: ell(cu, cv, r, r, 28) }, { pts: ell(cu, cv, r * 0.6, r * 0.6, 20), dash: true }); lumCross(M, cu, cv, r);
    M.solids.push({ pts: ell(cu, cv, r, r, 28), z0: C - (H || 4), z1: C, round: true, col });
    M.glow = [{ pts: ell(cu, cv, r * 0.62, r * 0.62, 20), z0: C - (H || 4) - 2, z1: C - (H || 4), round: true, col: '#fff7ea', k: 1.8 }];
    M.lamps = [{ u: cu, v: cv, z: C - (H || 4) - 25, kind: 'spot', dir: -1, angle: o.a || 0.55, part: 1, gain: 1.6, ns: true }];
  }
  // symétrie gauche-droite d'un modèle (u → w − u), contours remis dans le même sens
  /* aspirateur balai debout (Dyson V15, Dreame Z30) : brosse au sol, tube droit, collecteur transparent, cyclones, moteur couché, poignée et batterie côté mur ;
     support : station murale (mur), Floor Dok Dyson (sol) ou socle Dreame (socle) */
  function stickVac(w, d, M, o) {
    const { WA, BO, AC } = o, DK = '#38393c', GR = '#55575b', dock = o.dock, z0 = dock === 'sol' ? 18 : dock === 'socle' ? 24 : 0, k = o.H - 1260, uc = w / 2, vb = 105, vw = 120;
    const S = (pts, a, b, col, round) => M.solids.push({ pts, z0: z0 + a, z1: z0 + b, col, round: !!round }), C = (cu, cv, r, a, b, col) => S(ell(cu, cv, r, r, 16), a, b, col, true);
    S(rrect(uc - 125, 10, uc + 125, 140, 30), 6, 66, DK, true); S(rrect(uc - 105, 28, uc + 105, 122, 22), 66, 72, BO, true); S(rect(uc - 118, 4, uc + 118, 16), 10, 52, '#cfd6da'); /* brosse, capot, vitre avant */
    C(uc, vw, 24, 66, 112, AC); C(uc, vw, 18, 112, 770 + k, WA); /* rotule et tube */
    C(uc, vb, 56, 770 + k, 800 + k, AC); for (let i = 0; i < 14; i++) { const a0 = (i / 14) * Math.PI * 2, a1 = ((i + 1) / 14) * Math.PI * 2, P = (a) => [uc + 54 * Math.cos(a), vb + 54 * Math.sin(a)]; M.glass.push({ q: [[...P(a0), z0 + 800 + k], [...P(a1), z0 + 800 + k], [...P(a1), z0 + 960 + k], [...P(a0), z0 + 960 + k]], col: '#dfe8ec' }); } /* collecteur transparent */
    C(uc, vb, 30, 800 + k, 960 + k, '#8e9094'); C(uc, vb, 58, 960 + k, 1150 + k, BO); C(uc, vb, 48, 1150 + k, 1172 + k, AC); /* cyclones */
    M.slabs.push({ face: ell(uc, z0 + 1205 + k, 48, 48, 18), v0: 140, v1: 228, round: true, col: BO }, { face: rrect(uc - 30, z0 + 1180 + k, uc + 30, z0 + 1230 + k, 8), v0: 228, v1: 233, col: '#14161a' }); /* moteur et écran */
    C(uc, 205, 18, 960 + k, 1170 + k, GR); S(rect(uc - 10, 180, uc + 10, 190), 1080 + k, 1125 + k, '#c4262e'); S(rrect(uc - 32, 165, uc + 32, 236, 10), 860 + k, 962 + k, DK, true); S(rect(uc - 26, 140, uc + 26, 170), 880 + k, 940 + k, GR); /* poignée, gâchette, batterie */
    if (dock === 'mur') { M.slabs.push({ face: rrect(uc - 35, 760 + k, uc + 35, 985 + k, 12), v0: d - 14, v1: d, round: true, col: '#2c2d30' }, { face: [[uc - 2, 0], [uc + 2, 0], [uc + 2, 760 + k], [uc - 2, 760 + k]], v0: d - 5, v1: d - 1, col: '#1b1b1b' }); S(rect(uc - 27, 170, uc + 27, d - 14), 830 + k, 860 + k, '#2c2d30'); } /* station murale, cordon */
    else if (dock === 'sol') { const AL = '#c9cbcd', WH = '#e8e8e6'; M.solids.push({ pts: rrect(uc - 67, 0, uc + 67, d, 30), z0: 0, z1: 18, round: true, col: WH }, { pts: rrect(uc - 20, d - 42, uc + 20, d - 12, 6), z0: 18, z1: 1050 + k, round: true, col: AL }, { pts: rect(uc - 27, 170, uc + 27, d - 42), z0: z0 + 830 + k, z1: z0 + 860 + k, col: WH });
      for (const [du, z] of [[-34, 420], [34, 420], [-34, 620], [34, 620], [0, 1060 + k]]) M.solids.push({ pts: ell(uc + du, d - 27, 14, 14, 12), z0: z, z1: z + 70, round: true, col: WH }); } /* Floor Dok : socle lesté, mât alu, porte-accessoires */
    else if (dock === 'socle') { const SB = '#26272b'; M.solids.push({ pts: rrect(0, 0, w, d, 40), z0: 0, z1: 24, round: true, col: SB }, { pts: rrect(uc - 34, d - 62, uc + 34, d - 12, 14), z0: 24, z1: 720, round: true, col: SB }, { pts: rect(uc - 14, 140, uc + 14, d - 62), z0: 640, z1: 676, col: SB });
      for (const [du, z, L] of [[-62, 330, 90], [62, 330, 90], [-62, 520, 70], [62, 520, 70]]) M.solids.push({ pts: rrect(uc + du - 22, d - 70, uc + du + 22, d - 22, 10), z0: z, z1: z + L, round: true, col: '#3d3f44' }); } /* socle Dreame : base, colonne, support du tube, accessoires rangés */
    M.h = z0 + o.H; M.plan.push({ pts: rrect(uc - 125, 10, uc + 125, 140, 30) }, { pts: ell(uc, vb, 56, 56, 16) });
  }
  const mirrorU = (M, w) => {
    const f = (p) => [w - p[0], ...p.slice(1)], fl = (P) => P.map(f).reverse();
    if (M.outline) M.outline = fl(M.outline); M.plan.forEach((o) => { o.pts = o.open ? o.pts.map(f) : fl(o.pts); });
    M.solids.forEach((o) => { o.pts = fl(o.pts); }); M.slabs.forEach((o) => { o.face = fl(o.face); }); M.lines = M.lines.map((l) => l.map(f));
  };
  // canapé d'angle Harper : accoudoirs arrondis, 3 coussins d'assise et de dossier, méridienne-coffre devant un bout (à droite par défaut, réversible),
  // couchage gigogne déplié : la banquette tirée vers l'avant comble l'avant, coussins de dossier retirés (140 × 205 entre les accoudoirs) ; pieds noirs
  function harper(w, d, M, sh) {
    const open = !!(sh && sh.lit), AW = 180, D0 = d - 900, BK = 210, ZS = 440, ZA = 640, H = 920, FT = 80, MW = Math.min(950, w * 0.4), ui = AW, uo = w - AW, cw = (uo - ui) / 3; M.h = H;
    const S = (pts, z0, z1) => M.solids.push({ pts, z0, z1 }), L = (u0, z0, u1, z1, r, v0, v1) => M.slabs.push({ face: rrect(u0, z0, u1, z1, r), v0, v1, round: true });
    for (const [u, v] of [[40, D0 + 40], [w - 100, D0 + 40], [40, d - 100], [w - 100, d - 100], [w / 2 - 30, d - 100], [w - MW + 40, 40], [w - 100, 40]]) S(rect(u, v, u + 60, v + 60), 0, FT);
    L(0, FT, AW, ZA, 70, D0, d); L(w - AW, FT, w, ZA, 70, D0, d);
    S(rect(ui, D0 + 20, uo, d - BK), FT, ZS - 140); S(rect(ui, d - BK, uo, d), FT, 700);
    for (let k = 0; k < 3; k++) { const a = ui + k * cw + 4, b = ui + (k + 1) * cw - 4; L(a, ZS - 140, b, ZS, 45, D0 + 10, open ? d - BK : d - BK - 170); if (!open) L(a, ZS - 30, b, H, 75, d - BK - 180, d - BK + 10); }
    S(rect(w - MW, 20, w, D0), FT, ZS - 140); L(w - MW + 4, ZS - 140, w - 4, ZS, 45, 10, D0 + 6);
    M.outline = open ? rect(0, 0, w, d) : [[0, D0], [w - MW, D0], [w - MW, 0], [w, 0], [w, d], [0, d]];
    M.plan.push({ pts: [[AW, D0], [AW, d]], open: true }, { pts: [[w - AW, D0], [w - AW, d]], open: true }, { pts: [[ui, d - BK], [uo, d - BK]], open: true }, { pts: [[w - MW, D0], [w, D0]], open: true, dash: true });
    if (!open) { M.plan.push({ pts: [[ui, d - BK - 180], [uo, d - BK - 180]], open: true, dash: true }); for (let k = 1; k < 3; k++) M.plan.push({ pts: [[ui + k * cw, D0], [ui + k * cw, d - BK]], open: true }); }
    else { S(rect(ui, 20, w - MW, D0 + 10), FT, ZS - 20); M.plan.push({ pts: rect(ui, 0, uo, d - BK), dash: true }); } // banquette tirée : couchage 140 × 205
    if (sh && sh.mer === 'g') mirrorU(M, w);
  }
  PL.harperState = (sh) => ({ mer: sh && sh.mer === 'g' ? 'g' : 'd', lit: !!(sh && sh.lit) });
  // meuble TV Treveris : caisson plaqué chêne à angles adoucis, portes à prise en creux (4 en 240, 3 en 180), pieds ronds de 15 cm reliés deux à deux par une traverse
  function trevtv(w, d, M, it) {
    const H = 450, ZL = 150, th = 18, n = (it.tv && it.tv.doors) || Math.max(2, Math.round(w / 600)), zt = H - 22, zd0 = ZL + th + 2, zd1 = zt - 2, dw = (w - 2 * th) / n; M.h = H;
    for (const u of w > 2000 ? [230, w / 2, w - 230] : [210, w - 210]) { for (const v of [80, d - 80]) M.solids.push({ pts: ell(u, v, 20, 20, 14), z0: 0, z1: ZL, round: true }); M.solids.push({ pts: rect(u - 15, 80, u + 15, d - 80), z0: ZL - 40, z1: ZL - 10 }); }
    const box = rrect(0, 0, w, d, 14); M.outline = box; M.solids.push({ pts: box, z0: ZL, z1: ZL + th }, { pts: box, z0: zt, z1: H });
    M.solids.push({ pts: rect(0, 6, th, d), z0: ZL + th, z1: zt }, { pts: rect(w - th, 6, w, d), z0: ZL + th, z1: zt }, { pts: rect(th, d - 8, w - th, d), z0: ZL + th, z1: zt });
    for (let k = 0; k < n; k++) {
      const a = th + k * dw + 1.5, b = th + (k + 1) * dw - 1.5, c = k % 2 ? a + 70 : b - 70; M.solids.push({ pts: rect(a, 8, b, 26), z0: zd0, z1: zd1 });
      const arc = []; for (let j = 0; j <= 8; j++) { const t = (Math.PI * j) / 8; arc.push([c + 45 * Math.cos(t), 7, zd1 - 22 * Math.sin(t)]); } for (let j = 0; j < 8; j++) M.lines.push([arc[j], arc[j + 1]]); // prise en creux
      if (k) M.lines.push([[a - 1.5, 7, zd0], [a - 1.5, 7, zd1]]);
    }
    M.plan.push({ pts: [[th, 26], [w - th, 26]], open: true }); for (let k = 1; k < n; k++) M.plan.push({ pts: [[th + k * dw, 8], [th + k * dw, 26]], open: true });
    M.decks = [{ pts: rect(0, 0, w, d), z: H, name: 'dessus', top: true, th: 22 }];
  }
  // meuble TV Kingston (Mobistoxx) : caisson de 30 × 33 cm sans poignées, panneaux de 16 mm ; façade en abattants push-to-open (2, ou 1 jusqu'à 140 cm)
  // sous le dessus, qui s'ouvrent vers le bas sur vérins à gaz et restent à plat devant le meuble ; cases intérieures, passe-câbles au dos ;
  // suspendu au mur (dessous à hauteur réglable) ou posé sur ses petits pieds métal (hauteur non donnée par la fiche : 2 cm ici)
  PL.kingState = (sh) => ({ mur: !(sh && sh.kmur === false), z: Math.max(0, Math.min(1500, (sh && sh.kz != null ? +sh.kz : 30) * 10)), open: !!(sh && sh.kop) });
  PL.kingDoors = (w) => (w <= 1500 ? 1 : 2);
  PL.KING_FT = 20;
  PL.arezDoors = (w) => Math.max(2, Math.round((w - 320) / 500));
  // meubles TV suspendus ou sur pieds : hauteur du caisson, des pieds, profondeur des abattants ouverts (mm)
  PL.hungUnit = { kingston: { H: 300, FT: 20, flap: 282, doors: PL.kingDoors }, arezzo: { H: 350, FT: 170, flap: 268, doors: PL.arezDoors } };
  function kingston(w, d, M, sh) {
    const st = PL.kingState(sh), H = 300, T = 16, zb = st.mur ? st.z : PL.KING_FT, zt = zb + H, n = PL.kingDoors(w), nc = Math.max(1, Math.round(w / 750)), dh = H - T - 2, bk = 8; M.h = zt;
    if (!st.mur) for (const u of w > 2000 ? [70, w / 2 - 30, w - 130] : [70, w - 130]) for (const v of [60, d - 90]) M.solids.push({ pts: rect(u, v, u + 60, v + 30), z0: 0, z1: PL.KING_FT, mat: 'acier' });
    M.outline = rect(0, 0, w, d);
    M.solids.push({ pts: rect(0, 0, w, d), z0: zt - T, z1: zt }, { pts: rect(T, T, w - T, d), z0: zb, z1: zb + T }, { pts: rect(0, T, T, d), z0: zb, z1: zt - T }, { pts: rect(w - T, T, w, d), z0: zb, z1: zt - T }, { pts: rect(T, d - bk, w - T, d), z0: zb + T, z1: zt - T });
    const cw = (w - 2 * T - (nc - 1) * T) / nc;
    for (let k = 1; k < nc; k++) { const u = T + k * cw + (k - 1) * T; M.solids.push({ pts: rect(u, T, u + T, d - bk), z0: zb + T, z1: zt - T }); }
    for (let k = 0; k < nc; k++) { const cu = T + k * (cw + T) + cw / 2, zc = zt - T - 45, o = ell(cu, zc, 40, 14, 16); M.lines.push(...o.map((p, j) => [[p[0], d - bk - 1, p[1]], [o[(j + 1) % o.length][0], d - bk - 1, o[(j + 1) % o.length][1]]])); } // passe-câbles
    for (let k = 0; k < n; k++) {
      const a = (k * w) / n + (k ? 1.5 : 0), b = ((k + 1) * w) / n - (k < n - 1 ? 1.5 : 0);
      if (st.open) {
        M.solids.push({ pts: rect(a, -dh, b, 0), z0: zb, z1: zb + T });
        for (const u of [a + 30, b - 30]) M.lines.push([[u, T + 40, zb + T + 170], [u, -dh * 0.45, zb + T]]); // vérins à gaz
      } else M.solids.push({ pts: rect(a, 0, b, T), z0: zb + 1, z1: zt - T - 1.5 });
    }
    if (!st.open) { for (let k = 1; k < n; k++) M.lines.push([[(k * w) / n, -1, zb + 1], [(k * w) / n, -1, zt - T - 1.5]]); M.lines.push([[0, -1, zt - T - 1], [w, -1, zt - T - 1]]); }
    M.plan.push({ pts: [[0, T], [w, T]], open: true }); for (let k = 1; k < n; k++) M.plan.push({ pts: [[(k * w) / n, 0], [(k * w) / n, T]], open: true });
    if (st.open) { M.plan.push({ pts: rect(0, -dh, w, 0), dash: true }); for (let k = 1; k < n; k++) M.plan.push({ pts: [[(k * w) / n, -dh], [(k * w) / n, 0]], open: true, dash: true }); }
    M.decks = [{ pts: rect(0, 0, w, d), z: zt, name: 'dessus', top: true, th: T }];
    for (let k = 0; k < nc; k++) { const u0 = T + k * (cw + T); M.decks.push({ pts: rect(u0, 0, u0 + cw, d), z: zb + T, name: `case ${k + 1}`, r: 0, th: T }); }
  }
  // meuble TV Arezzo (Pier Import) : manguier massif, 280 × 30 × 35 cm ; bouts pleins arrondis vers l'avant (rayon 15 cm), dessus de 25 mm qui déborde un peu,
  // gorge sous le dessus ; entre les bouts, 5 abattants à vérin (ouverts : à plat devant le meuble) et une étagère fixe derrière ;
  // suspendu (dessous à hauteur réglable) ou sur 6 pieds tiges noirs (environ 17 cm, estimés sur la photo : la fiche ne les cote pas)
  function arezzo(w, d, M, sh) {
    const st = PL.kingState(sh), U = PL.hungUnit.arezzo, zb = st.mur ? st.z : U.FT, zt = zb + U.H, R = 150, E = 160, o = 8, T = 25, n = U.doors(w), dh = U.flap, ZR = zt - T - 20, ZD = ZR - 35, mid = zb + 20 + (ZD - zb - 20) / 2 - 9; M.h = zt;
    const fr = (u0, u1, v0, r, a, b) => [[u0, d]].concat(a ? ell(u0 + r, v0 + r, r, r, 10, Math.PI, Math.PI * 1.5) : [[u0, v0]], b ? ell(u1 - r, v0 + r, r, r, 10, Math.PI * 1.5, Math.PI * 2) : [[u1, v0]], [[u1, d]]);
    if (!st.mur) for (const u of [140, w / 2, w - 140]) for (const v of [45, d - 45]) M.solids.push({ pts: ell(u, v, 8, 8, 10), z0: 0, z1: U.FT, round: true, mat: 'noir' });
    M.outline = fr(0, w, 0, R, true, true);
    M.solids.push({ pts: fr(0, w, 0, R, true, true), z0: zt - T, z1: zt }, { pts: fr(o + 12, w - o - 12, o + 12, R - 20, true, true), z0: ZR, z1: zt - T }); // dessus, gorge
    M.solids.push({ pts: fr(o, E, o, R - o, true, false), z0: zb, z1: ZR }, { pts: fr(w - E, w - o, o, R - o, false, true), z0: zb, z1: ZR }); // bouts arrondis
    M.solids.push({ pts: rect(E, o, w - E, d), z0: ZD, z1: ZR }, { pts: rect(E, o + 20, w - E, d), z0: zb, z1: zb + 20 }, { pts: rect(E, d - 15, w - E, d), z0: zb + 20, z1: ZD }, { pts: rect(E, o + 20, w - E, d - 15), z0: mid, z1: mid + 18 });
    const dw = (w - 2 * E) / n;
    for (let k = 1; k < n; k++) { const u = E + k * dw; M.solids.push({ pts: rect(u - 9, o + 20, u + 9, d - 15), z0: zb + 20, z1: ZD }); }
    for (let k = 0; k < n; k++) {
      const a = E + k * dw + 1.5, b = E + (k + 1) * dw - 1.5;
      if (st.open) { M.solids.push({ pts: rect(a, o - dh, b, o), z0: zb, z1: zb + 20 }); M.lines.push([[a + 25, o + 40, zb + 190], [a + 25, o - dh * 0.4, zb + 20]]); }
      else M.solids.push({ pts: rect(a, o, b, o + 20), z0: zb, z1: ZD - 2 });
    }
    if (!st.open) for (let k = 1; k < n; k++) M.lines.push([[E + k * dw, o - 1, zb], [E + k * dw, o - 1, ZD - 2]]);
    M.lines.push([[E, o - 1, zb], [E, o - 1, ZR]], [[w - E, o - 1, zb], [w - E, o - 1, ZR]]);
    M.plan.push({ pts: [[E, o], [E, d]], open: true }, { pts: [[w - E, o], [w - E, d]], open: true }, { pts: [[E, o + 20], [w - E, o + 20]], open: true });
    for (let k = 1; k < n; k++) M.plan.push({ pts: [[E + k * dw, o], [E + k * dw, o + 20]], open: true });
    if (st.open) { M.plan.push({ pts: rect(E, o - dh, w - E, o), dash: true }); for (let k = 1; k < n; k++) M.plan.push({ pts: [[E + k * dw, o - dh], [E + k * dw, o]], open: true, dash: true }); }
    M.decks = [{ pts: rect(0, 0, w, d), z: zt, name: 'dessus', top: true, th: T }, { pts: rect(E, 0, w - E, d), z: zb + 20, name: 'fond', r: 0, th: 20 }, { pts: rect(E, 0, w - E, d), z: mid + 18, name: 'étagère', r: 1, th: 18 }];
  }
  // coiffeuse BRIMNES : deux joues pleines, plateau de 18 mm à 77 cm, ceinture de 12 cm avec un tiroir à gauche et un casier à droite sous un couvercle
  // rabattable (35 cm de large) ; relevé, il montre son miroir et l'intérieur rouge des casiers ; panneau arrière sous la ceinture ; jambes libres sous 65 cm
  function brimcoif(w, d, M, sh) {
    const open = !!(sh && sh.miroir), T = 18, H = 770, ZK = 650, um = w / 2, hb = 60, RED = '#b3262b'; M.h = open ? 1090 : H;
    M.solids.push({ pts: rect(0, 0, T, d), z0: 0, z1: H - T }, { pts: rect(w - T, 0, w, d), z0: 0, z1: H - T }, { pts: rect(T, d - T, w - T, d), z0: 330, z1: H - T }); // joues, fond
    M.solids.push({ pts: rect(T, 0, w - T, d - T), z0: ZK, z1: ZK + 12 }); // fond de ceinture
    M.solids.push({ pts: rect(T + 2, 0, um - 1.5, T), z0: ZK + 14, z1: H - T - 2 }, { pts: rect(um + 1.5, 0, w - T - 2, T), z0: ZK + 14, z1: H - T - 2 }, { pts: rect(um - 6, T, um + 6, d - T), z0: ZK + 12, z1: H - T }); // façades, séparation
    M.lines.push([[um, -1, ZK + 14], [um, -1, H - T - 2]], [[T + 2, -1, ZK + 14], [w - T - 2, -1, ZK + 14]]);
    if (!open) { M.solids.push({ pts: rect(0, 0, w, d), z0: H - T, z1: H }); M.lines.push([[um, 0, H + 1], [um, d - hb, H + 1]], [[um, d - hb, H + 1], [w, d - hb, H + 1]]); }
    else {
      M.solids.push({ pts: rect(0, 0, um, d), z0: H - T, z1: H }, { pts: rect(um, 0, w, T), z0: H - T, z1: H }, { pts: rect(um, d - hb, w, d), z0: H - T, z1: H }); // plateau gauche, chant avant, bande arrière
      M.solids.push({ pts: rect(um + 6, T, w - T, d - T), z0: ZK + 12, z1: ZK + 20, col: RED }); // fond rouge des casiers
      for (const v of [T + 110, T + 220]) M.solids.push({ pts: rect(um + 6, v, w - T, v + 8), z0: ZK + 20, z1: H - T - 10, col: RED });
      const lu0 = um + 4, lu1 = w - 4, v0 = d - hb - T, v1 = d - hb, z1 = H + 320; // couvercle relevé, miroir côté utilisateur
      M.slabs.push({ face: [[lu0, H], [lu1, H], [lu1, z1], [lu0, z1]], v0, v1 }, { face: [[lu0 + 25, H + 25], [lu1 - 25, H + 25], [lu1 - 25, z1 - 25], [lu0 + 25, z1 - 25]], v0: v0 - 2, v1: v0, mat: 'mirror' });
      M.plan.push({ pts: rect(um, v0, w, v1), dash: true });
    }
    M.plan.push({ pts: [[um, 0], [um, d]], open: true, dash: true }, { pts: [[0, T], [w, T]], open: true });
    M.decks = [{ pts: open ? rect(0, 0, um, d) : rect(0, 0, w, d), z: H, name: 'dessus', top: true, th: T }];
  }
  // table extensible Treveris : plateau 3 cm à coins arrondis, ceinture en retrait, pieds ronds fuselés légèrement évasés ;
  // ouverture au centre : 0, 1 ou 2 rallonges de 50 cm (220, 270, 320 cm), joints dessinés sur le plateau
  PL.trevLeaves = (w) => Math.max(0, Math.min(2, Math.round((w - 2200) / 500)));
  function trevtable(w, d, M) {
    const H = 760, T = 30, ZA = H - T - 80, n = PL.trevLeaves(w), half = (w - n * 500) / 2, ai = 70; M.h = H;
    const top = rrect(0, 0, w, d, 110); M.outline = top; M.solids.push({ pts: top, z0: H - T, z1: H });
    M.solids.push({ pts: rect(ai, ai, w - ai, ai + 22), z0: ZA, z1: H - T }, { pts: rect(ai, d - ai - 22, w - ai, d - ai), z0: ZA, z1: H - T }, { pts: rect(ai, ai, ai + 22, d - ai), z0: ZA, z1: H - T }, { pts: rect(w - ai - 22, ai, w - ai, d - ai), z0: ZA, z1: H - T });
    for (const [u, v, su, sv] of [[ai + 45, ai + 45, -1, -1], [w - ai - 45, ai + 45, 1, -1], [w - ai - 45, d - ai - 45, 1, 1], [ai + 45, d - ai - 45, -1, 1]]) {
      const N = 5; for (let k = 0; k < N; k++) { const z1 = H - T - (k * (H - T)) / N, z0 = H - T - ((k + 1) * (H - T)) / N, o = ((k + 0.5) / N) * 45, r = 28 - k * 2.5; M.solids.push({ pts: ell(u + su * o, v + sv * o * 0.6, r, r, 14), z0, z1, round: true }); }
    }
    for (const u of n ? Array.from({ length: n + 1 }, (_, k) => half + k * 500) : [w / 2]) { M.plan.push({ pts: [[u, 0], [u, d]], open: true, dash: true }); M.lines.push([[u, 2, H + 1], [u, d - 2, H + 1]]); }
    M.decks = [{ pts: rect(0, 0, w, d), z: H, name: 'plateau', top: true }];
  }
  // téléviseur : dalle de 3 cm à bords fins ; sur pied (socle central, bas de l'écran à 8 cm du plateau) ou fixé au mur (dalle contre le mur, centre de l'écran à hauteur réglable)
  PL.tvWall = (sh) => !!(sh && sh.tvw);
  PL.tvCenter = (sh) => Math.max(500, Math.min(2200, ((sh && +sh.tvz) || 110) * 10)); // mm
  function tvSet(w, d, M, it, sh) {
    const H = ((it.tvd && it.tvd.H) || w / 17.8) * 10, th = 30, b = 8, wall = PL.tvWall(sh);
    let v0, z0;
    if (wall) { v0 = d - th - 10; z0 = PL.tvCenter(sh) - H / 2; M.dash = true; M.outline = rect(0, v0, w, d); M.solids.push({ pts: rect(w * 0.3, d - 10, w * 0.7, d), z0: z0 + H * 0.2, z1: z0 + H * 0.8 }); } // support mural
    else {
      v0 = d / 2 - th / 2; z0 = 80; const pw = Math.min(420, w * 0.34);
      M.solids.push({ pts: rrect(w / 2 - pw / 2, 15, w / 2 + pw / 2, d - 15, 20), z0: 0, z1: 14 }, { pts: rect(w / 2 - 40, v0 + th, w / 2 + 40, v0 + th + 30), z0: 14, z1: z0 + H * 0.35 });
      M.plan.push({ pts: rrect(w / 2 - pw / 2, 15, w / 2 + pw / 2, d - 15, 20), dash: true });
    }
    M.h = z0 + H; M.solids.push({ pts: rect(0, v0, w, v0 + th), z0, z1: z0 + H });
    M.plan.push({ pts: rect(0, v0, w, v0 + th) });
    const f = v0 - 1, scr = [[b, f, z0 + b], [w - b, f, z0 + b], [w - b, f, z0 + H - b], [b, f, z0 + H - b]]; for (let k = 0; k < 4; k++) M.lines.push([scr[k], scr[(k + 1) % 4]]); // bord de l'écran
  }
  // IKEA BILLY composable : éléments de 40 ou 80 cm côte à côte (chacun ses deux joues de 15 mm), socle de 6 cm, fond, hauteur 106 ou 202 cm,
  // surmeuble de 35 cm en option ; façade par élément : ouverte, portes OXBERG pleines, vitrées ou pleines/vitrées (40 × 192, 2 portes par élément de 80),
  // portes basses (40 × 97) ou tiroir BILLY à roulettes (80 × 28 × 43, éléments de 80 seulement) ; les portes ajoutent 2 cm devant le caisson de 28 cm
  PL.BILLY_F = [['o', 'Ouverte'], ['p', 'Portes pleines'], ['v', 'Portes vitrées'], ['m', 'Portes pleines/vitrées'], ['b', 'Portes basses'], ['t', 'Tiroir à roulettes']];
  PL.BILLY_COL = [['blanc', 'Blanc', '#f2f1ec'], ['chene', 'Motif chêne', '#c9a77c'], ['noyer', 'Brun noyer', '#6b4a34'], ['noir', 'Noir chêne', '#2e2c2a']];
  PL.billyCfg = (it, sh, w) => {
    const src = (sh && sh.by) || (it && it.by) || {}, h = src.h === 106 ? 106 : 202, top = h === 202 && !!src.top, col = PL.BILLY_COL.some((c) => c[0] === src.col) ? src.col : 'blanc';
    let mods = (src.mods || []).map((m) => ({ w: m.w === 40 ? 40 : 80, f: m.f || 'o' }));
    const sum = mods.reduce((a, m) => a + m.w * 10, 0);
    if (!mods.length || (w && Math.abs(sum - w) > 10)) { // largeur changée à la main : éléments de 80 puis 40 recalculés, façades gardées dans l'ordre
      const W = w || 800, n80 = Math.floor((W + 1) / 800), ws = Array(n80).fill(80).concat(W - n80 * 800 >= 300 || !n80 ? [40] : []);
      mods = ws.map((x, k) => ({ w: x, f: (mods[k] || mods[mods.length - 1] || { f: 'o' }).f }));
    }
    for (const m of mods) { if (m.f === 't' && m.w !== 80) m.f = 'o'; if (h === 106 && (m.f === 'm' || m.f === 'b')) m.f = 'p'; }
    return { h, top, col, mods };
  };
  PL.billyDoors = (c) => c.mods.some((m) => /[pvmb]/.test(m.f));
  PL.billyName = (c) => `${PL.billyDoors(c) ? 'BILLY / OXBERG' : 'BILLY'} ${c.mods.reduce((a, m) => a + m.w, 0)} × ${c.h + (c.top ? 35 : 0)}${c.mods.some((m) => m.f === 't') ? ' avec tiroir' : ''} (IKEA)`;
  function billy(w, d, M, it, sh) {
    const c = PL.billyCfg(it, sh, w), T = 15, ZP = 60, H = c.h * 10, Ht = H + (c.top ? 350 : 0), v0 = PL.billyDoors(c) ? 20 : 0, sum = c.mods.reduce((a, m) => a + m.w * 10, 0), k = w / sum, zA = ZP + T, zB = H - T;
    M.h = Ht; M.outline = rect(0, 0, w, d);
    const leaf = (a, b, za, zb, st, hl) => { // porte OXBERG : pleine, vitrée (cadre + verre) ou pleine en bas / vitrée en haut
      const zm = st === 'm' ? za + (zb - za) / 3 : za;
      if (st === 'p') M.solids.push({ pts: rect(a, 1, b, 19), z0: za, z1: zb });
      else {
        if (st === 'm') M.solids.push({ pts: rect(a, 1, b, 19), z0: za, z1: zm }); else M.solids.push({ pts: rect(a + 55, 1, b - 55, 19), z0: za, z1: za + 60 });
        M.solids.push({ pts: rect(a, 1, a + 55, 19), z0: zm, z1: zb }, { pts: rect(b - 55, 1, b, 19), z0: zm, z1: zb }, { pts: rect(a + 55, 1, b - 55, 19), z0: zb - 60, z1: zb });
        const g0 = st === 'm' ? zm : za + 60, g1 = zb - 60, gw = b - a - 110; // reflets sur le verre
        for (const [p, q, y0, y1] of [[0.18, 0.45, 0.5, 0.6], [0.32, 0.55, 0.5, 0.58]]) M.lines.push([[a + 55 + gw * p, 0, g0 + (g1 - g0) * y0], [a + 55 + gw * q, 0, g0 + (g1 - g0) * y1]]);
      }
      if (hl != null) M.lines.push([[hl, 0, za + 40], [hl, 0, za + 120]], [[hl, 0, zb - 120], [hl, 0, zb - 40]]); // charnières (côté)
    };
    let u0 = 0;
    c.mods.forEach((m, i) => {
      const mw = m.w * 10 * k, u1 = u0 + mw, ui = u0 + T, uo = u1 - T;
      M.solids.push({ pts: rect(u0, v0, ui, d), z0: 0, z1: Ht }, { pts: rect(uo, v0, u1, d), z0: 0, z1: Ht }, { pts: rect(ui, v0, uo, v0 + T), z0: 0, z1: ZP }, { pts: rect(ui, v0, uo, d), z0: ZP, z1: zA }, { pts: rect(ui, v0, uo, d), z0: zB, z1: H }, { pts: rect(ui, d - 5, uo, d), z0: zA, z1: Ht - T });
      if (c.top) M.solids.push({ pts: rect(ui, v0, uo, d), z0: Ht - T, z1: Ht });
      const eq = (z0, z1, n) => Array.from({ length: n - 1 }, (_, j) => z0 + ((z1 - z0 + T) * (j + 1)) / n - T);
      const n = c.h === 202 ? 6 : 3, ZT = zA + 450, ZB = 1040;
      const shelves = m.f === 't' ? [ZT].concat(eq(ZT + T, zB, c.h === 202 ? 4 : 2)) : m.f === 'b' ? eq(zA, ZB, 2).concat([ZB], eq(ZB + T, zB, 3)) : eq(zA, zB, n);
      for (const z of shelves) M.solids.push({ pts: rect(ui, v0 + 20, uo, d - 5), z0: z, z1: z + T });
      if (m.f === 't') { // tiroir BILLY : façade blanche, roulettes en bois
        for (const [cu, cv] of [[ui + 70, v0 + 50], [uo - 70, v0 + 50], [ui + 70, d - 60], [uo - 70, d - 60]]) M.solids.push({ pts: ell(cu, cv, 22, 22, 10), z0: zA, z1: zA + 30, round: true, mat: 'bois' });
        M.solids.push({ pts: rect(ui + 3, v0, uo - 3, v0 + 18), z0: zA + 32, z1: zA + 430, mat: 'blanc' }, { pts: rect(ui + 12, v0 + 18, uo - 12, d - 30), z0: zA + 32, z1: zA + 300, mat: 'blanc' });
        const cu = (ui + uo) / 2, gz = zA + 360, gr = ell(cu, gz, 55, 18, 14); M.lines.push(...gr.map((p, j) => [[p[0], v0 - 1, p[1]], [gr[(j + 1) % gr.length][0], v0 - 1, gr[(j + 1) % gr.length][1]]])); // prise découpée
      }
      if (/[pvmb]/.test(m.f)) {
        const za = 70, zb = m.f === 'b' || c.h === 106 ? 1040 : 1990, st = m.f === 'b' ? 'p' : m.f, last = i === c.mods.length - 1 && i > 0;
        const L = m.w === 80 ? [[u0 + 1.5, (u0 + u1) / 2 - 1.5, u0 + 8], [(u0 + u1) / 2 + 1.5, u1 - 1.5, u1 - 8]] : [[u0 + 1.5, u1 - 1.5, last ? u1 - 8 : u0 + 8]];
        for (const [a, b, hl] of L) { leaf(a, b, za, zb, st, hl); if (c.top && m.f !== 'b') leaf(a, b, H + 5, Ht - 5, st === 'p' ? 'p' : 'v', null); }
        M.plan.push({ pts: [[u0, v0], [u1, v0]], open: true }); if (m.w === 80) M.plan.push({ pts: [[(u0 + u1) / 2, 0], [(u0 + u1) / 2, v0]], open: true });
      } else M.plan.push({ pts: [[ui, v0 + 20], [uo, v0 + 20]], open: true, dash: true }); // bord des tablettes, élément ouvert
      if (i) M.plan.push({ pts: [[u0, v0], [u0, d]], open: true });
      u0 = u1;
    });
    M.decks = [{ pts: rect(0, 0, w, d), z: Ht, name: 'dessus', top: true, th: T }];
  }
  // étagère : montants (ou échelles d'angle), tablettes réparties ; grid [colonnes, rangées]
  function shelf(w, d, M, H, grid, t, tin, back, posts) {
    const [cols, rows] = grid; M.h = H; const T = t || tin;
    if (posts) for (const [u, v] of [[0, 0], [w - 34, 0], [0, d - 34], [w - 34, d - 34]]) { M.solids.push({ pts: rect(u, v, u + 34, v + 34), z0: 0, z1: H }); M.plan.push({ pts: rect(u, v, u + 34, v + 34) }); }
    else for (const u of [0, w - T]) M.solids.push({ pts: rect(u, 0, u + T, d), z0: 0, z1: H });
    for (let k = 1; k < cols; k++) { const u = T + ((w - 2 * T) * k) / cols - tin / 2; M.solids.push({ pts: rect(u, 0, u + tin, d), z0: T, z1: H - T }); M.plan.push({ pts: [[u + tin / 2, 0], [u + tin / 2, d]], open: true }); }
    const z0 = posts ? 120 : 0;
    for (let k = 0; k <= rows; k++) { const top = k === rows, bot = k === 0; const th = top || bot ? T : tin; const z = z0 + ((H - z0 - th) * k) / rows; M.solids.push({ pts: rect(posts ? 0 : T, 0, posts ? w : w - T, d), z0: z, z1: z + th }); }
    if (back) M.solids.push({ pts: rect(T, d - 6, w - T, d), z0: 0, z1: H });
    if (!posts) M.plan.push({ pts: [[T, 0], [w - T, 0]], open: true });
  }
  /* ---------- coloris IKEA par gamme, relevés sur ikea.com (fr, be, ch) en novembre 2026 ; éditions limitées laissées de côté.
     [clé, nom, teinte, { top: dessus ou plateau, front: façades }] ; le premier est celui par défaut. Teintes approchées pour l'écran. ---------- */
  const IW = '#f1f0ec', IBN = '#3b312b', ICB = '#dccdb3', IGF = '#55585b', INO = '#2a2a2c';
  PL.IKEA = {
    malm: { n: 'MALM', cols: [['blanc', 'Blanc', IW], ['brun-noir', 'Brun noir', IBN], ['chene-blanchi', 'Plaqué chêne blanchi', '#dccbb0'], ['chene', 'Plaqué chêne', '#c79e6d']] },
    brimnes: { n: 'BRIMNES', cols: [['blanc', 'Blanc', IW], ['noir', 'Noir', INO]] },
    hemnes: { n: 'HEMNES', cols: [['teinte-blanc', 'Teinté blanc', '#ece8df'], ['brun-noir', 'Brun noir', IBN], ['gris-vert', 'Gris-vert / teinté brun clair', '#8b9585', { top: '#b98a5e' }]] },
    idanas: { n: 'IDANÄS', cols: [['brun-fonce', 'Brun foncé teinté', '#4b3527'], ['blanc', 'Blanc', IW]] },
    gursken: { n: 'GURSKEN', cols: [['beige-clair', 'Beige clair', '#d8ccb6']] },
    olderdalen: { n: 'OLDERDALEN', cols: [['gris-vert-pin', 'Gris-vert / pin', '#7d8a78', { top: '#d8b98b' }]] },
    knarrevik: { n: 'KNARREVIK', cols: [['noir', 'Noir', INO]] },
    pax: { n: 'PAX', cols: [['blanc', 'Blanc', IW], ['chene-blanchi', 'Effet chêne blanchi', ICB], ['gris-fonce', 'Gris foncé', IGF], ['gris-beige', 'Gris-beige', '#b7ad9e']], note: 'Couleur du caisson ; les portes PAX se choisissent à part chez IKEA. ' },
    besta: { n: 'BESTÅ', cols: [['blanc', 'Blanc', IW], ['brun-noir', 'Brun noir', IBN], ['chene-blanchi', 'Effet chêne blanchi', ICB], ['gris-fonce', 'Gris foncé', IGF]],
      fronts: [['lappviken-blanc', 'Lappviken blanc', IW], ['lappviken-bn', 'Lappviken brun noir', IBN], ['lappviken-cb', 'Lappviken effet chêne blanchi', ICB], ['lappviken-noyer', 'Lappviken motif noyer', '#6e4b34'], ['lappviken-gf', 'Lappviken gris foncé', IGF],
        ['hedeviken', 'Hedeviken plaqué chêne', '#c49a69'], ['bjorkoviken', 'Björköviken plaqué bouleau', '#d9bf98'], ['bjorkoviken-brun', 'Björköviken brun, placage chêne teinté', '#6a4a35'],
        ['studsviken', 'Studsviken blanc', '#f3f2ee'], ['smeviken', 'Smeviken blanc', '#f0efea'], ['hanviken', 'Hanviken blanc', '#f2f1ed'], ['forvaltare', 'Förvaltare blanc', '#efeee9'],
        ['kallviken-gc', 'Kallviken gris clair effet ciment', '#bab8b2'], ['kallviken-gf', 'Kallviken gris foncé effet ciment', '#5e5d5a'], ['selsviken', 'Selsviken noir brillant', '#151516'], ['bergsviken', 'Bergsviken noir', '#232324']] },
    kallax: { n: 'KALLAX', cols: [['blanc', 'Blanc', IW], ['brun-noir', 'Brun noir', IBN], ['chene-blanchi', 'Effet chêne blanchi', ICB], ['gris-bois', 'Gris / effet bois', '#9a958d'], ['noyer', 'Brun motif noyer', '#6c4a33']] },
    lack: { n: 'LACK', cols: [['blanc', 'Blanc', IW], ['chene-blanchi', 'Effet chêne blanchi', ICB], ['brun-noir', 'Brun noir', IBN], ['bleu-noir', 'Bleu noir', '#2c3340'], ['rouge', 'Rouge', '#a8312c']] },
    godmorgon: { n: 'GODMORGON', cols: [['blanc', 'Blanc', IW], ['blanc-brillant', 'Blanc brillant', '#f8f8f6'], ['gris-brillant', 'Gris brillant', '#a2a4a5'], ['chene-blanchi', 'Effet chêne blanchi', ICB], ['frene-brun', 'Effet frêne teinté brun', '#7c5b43'], ['kasjon-gc', 'Kasjön gris clair', '#cfd0cd'], ['gillburen-gf', 'Gillburen gris foncé', '#5a5d5f']] },
    micke: { n: 'MICKE', cols: [['blanc', 'Blanc', IW], ['brun-noir', 'Brun noir', IBN], ['chene-blanchi', 'Effet chêne blanchi', ICB], ['blanc-anthracite', 'Blanc / anthracite', IW, { front: '#45474a' }], ['anthracite-rouge', 'Anthracite / rouge', '#45474a', { front: '#b0302b' }]] },
    lagkapten: { n: 'LAGKAPTEN / ALEX', cols: [['blanc', 'Blanc', IW], ['chene-blanchi', 'Effet chêne blanchi', ICB], ['cb-blanc', 'Effet chêne blanchi / blanc', IW, { top: ICB }], ['blanc-cb', 'Blanc / effet chêne blanchi', ICB, { top: IW }],
      ['gris-bois', 'Gris / effet bois', '#8f8a82'], ['gris-bois-noir', 'Gris / effet bois noir', '#3a3735'], ['teinte-blanc', 'Teinté blanc / motif chêne blanc', IW, { top: '#e2d7c4' }]], note: 'Le premier nom est celui du plateau LAGKAPTEN, le second celui des caissons ALEX. ' },
    pahl: { n: 'PÅHL', cols: [['blanc', 'Blanc', IW], ['blanc-turquoise', 'Blanc / turquoise', '#5bb2ad', { top: IW }], ['blanc-vert', 'Blanc / vert clair', '#a8c6a0', { top: IW }]] },
    ivar: { n: 'IVAR', cols: [['pin', 'Pin', '#dcbc8c']] },
    nissedal: { n: 'NISSEDAL', cols: [['noir', 'Noir', INO], ['blanc', 'Blanc', IW], ['chene-blanchi', 'Effet chêne blanchi', ICB]], note: 'Couleur du cadre. ' },
    lindbyn: { n: 'LINDBYN', cols: [['noir', 'Noir', INO], ['blanc', 'Blanc', IW]], note: 'Couleur du cadre. ' },
  };
  { const IKMAP = { malm: ['lit140', 'lit160', 'chevet', 'commode3', 'commode6', 'malm-bur'], brimnes: ['brimnes-ch', 'brimnes-coif'], hemnes: ['hemnes-ch', 'hemnes8'], idanas: ['idanas-ch'], gursken: ['gursken-ch'],
      olderdalen: ['olderdalen-ch'], knarrevik: ['knarrevik-ch'], pax: ['pax50', 'pax100', 'pax150', 'pax200'], besta: ['besta'], kallax: ['kallax14', 'kallax2', 'kallax24', 'kallax4', 'kallax24h'], lack: ['lack110', 'lack30'],
      godmorgon: ['vasque60', 'vasque', 'vasque100', 'vasque120', 'vasque120d', 'vasque140d', 'vasqueG100', 'vasqueD100', 'miroir60', 'miroir80', 'colonnesdb'], micke: ['micke105', 'micke73', 'micke142'], lagkapten: ['lagk140', 'lagk200'],
      pahl: ['pahl'], ivar: ['ivar', 'ivar50'], nissedal: ['nissedal40', 'nissedal65', 'nissedal65c'], lindbyn: ['lindbyn60', 'lindbyn40'] };
    for (const [k, ids] of Object.entries(IKMAP)) for (const id of ids) { const it = furniture.find((x) => x.id === id); if (it) it.ik = k; } }
  /* coloris retenu pour un meuble posé : { key, name, body, top, front, fkey, fname } (sh.icol, sh.ifront pour les façades Bestå) */
  PL.ikeaCol = (it, sh) => {
    const F = it && it.ik && PL.IKEA[it.ik]; if (!F) return null;
    const c = F.cols.find((x) => x[0] === (sh && sh.icol)) || F.cols[0], o = c[3] || {}, r = { key: c[0], name: c[1], body: c[2], top: o.top || null, front: o.front || null };
    if (F.fronts) { const f = F.fronts.find((x) => x[0] === (sh && sh.ifront)) || F.fronts[0]; r.front = f[2]; r.fkey = f[0]; r.fname = f[1]; }
    return r;
  };
  PL.ikeaLabel = (it, sh) => { const c = PL.ikeaCol(it, sh); return c ? c.name + (c.fname ? ', façades ' + c.fname : '') : ''; };
  /* séparateur Tuenra : finition, remplissage et côté de la colonne, propres à chaque meuble posé (sh.tn) */
  PL.TUENRA = { fin: [['chene', 'Chêne clair', '#b4834f'], ['fonce', 'Bois foncé', '#5f4130'], ['blanc', 'Blanc', '#f1f0ec']], motif: [['cadres', 'Cadres géométriques'], ['tubes', 'Tubes acier'], ['lattes', 'Lattes et patères']], side: [['g', 'Colonne à gauche'], ['d', 'Colonne à droite']] };
  PL.tuenraCfg = (sh) => { const t = (sh && sh.tn) || {}, ok = (k, v, d) => (PL.TUENRA[k].some((x) => x[0] === v) ? v : d); return { fin: ok('fin', t.fin, 'chene'), motif: ok('motif', t.motif, 'cadres'), side: ok('side', t.side, 'd') }; };
  /* cuisine Primalight : côté des charnières (sh.hg), hauteur de pose du meuble haut (sh.az = bas du meuble, cm) ; évier Riga : coloris et mitigeur (sh.rg) */
  PL.primaHaut = (sh) => Math.max(600, Math.min(2400, ((sh && +sh.az) || 145) * 10));
  PL.RIGA = { col: [['blanc', 'Blanc', '#ecebe6'], ['noir', 'Noir', '#2c2c2e']], tap: [['chrome', 'Mitigeur chromé'], ['noir', 'Mitigeur noir'], ['sans', 'Sans mitigeur']] };
  PL.rigaCfg = (sh) => { const t = (sh && sh.rg) || {}; return { col: PL.RIGA.col.some((x) => x[0] === t.col) ? t.col : 'blanc', tap: PL.RIGA.tap.some((x) => x[0] === t.tap) ? t.tap : 'chrome' }; };
  /* chaise haute Mazio : revêtement (sh.mz) */
  PL.MAZIO = [['beige', 'Beige clair, tissu aspect lin', '#d5cab6'], ['caramel', 'Marron caramel, PU', '#b5844e'], ['noir', "Noir d'encre, PU", '#2b2b2d']];
  PL.mazioCfg = (sh) => (PL.MAZIO.some((x) => x[0] === (sh && sh.mz)) ? sh.mz : 'beige');
  /* chaise Bianca : bois et tissu (sh.bi) */
  PL.BIANCA = { wood: [['naturel', 'Chêne naturel', '#c8955c'], ['fonce', 'Bois foncé', '#6e4a2f']], fab: [['creme', 'Bouclé beige crème', '#e5dfd3'], ['sauge', 'Bouclé vert sauge', '#9ca58b'], ['ble', 'Bouclé brun blé', '#a8865f']] };
  PL.biancaCfg = (sh) => { const t = (sh && sh.bi) || {}, ok = (k, v, d) => (PL.BIANCA[k].some((x) => x[0] === v) ? v : d); return { wood: ok('wood', t.wood, 'naturel'), fab: ok('fab', t.fab, 'creme') }; };
  /* lit Emma Original : coloris du tissu, matelas et oreillers affichés ou non (sh.em) */
  PL.EMMA = { col: [['beige', 'Beige', '#c9bfae'], ['gris', 'Gris foncé', '#4b4b4e']], mat: [['1', 'Avec matelas'], ['0', 'Sommier nu']] };
  PL.emmaCfg = (sh) => { const t = (sh && sh.em) || {}; return { col: PL.EMMA.col.some((x) => x[0] === t.col) ? t.col : 'beige', mat: t.mat !== '0' }; };
  /* applique Lightess : finition (sh.lgt) */
  PL.LIGHTESS = [['dore', 'Doré, abat-jour lin', '#c29a4e', '#e4dac6'], ['noir', 'Noir, abat-jour lin', '#29292c', '#e4dac6'], ['noirnoir', 'Noir, abat-jour noir', '#29292c', '#2d2d30']];
  PL.lightessCfg = (sh) => (PL.LIGHTESS.some((x) => x[0] === (sh && sh.lgt)) ? sh.lgt : 'dore');
  PL.furnModel = (id, w, d, sh, env) => { // env : { ceil } hauteur sous plafond (mm) de la pièce, pour les luminaires suspendus
    const it = furniture.find((x) => x.id === id); if (!it || !it.m || !MODELS[it.m]) return null;
    const M = { outline: null, plan: [], solids: [], slabs: [], lofts: [], glass: [], lines: [], glow: [], lamps: null, dash: false, fill: true, h: 0, decks: null }; MODELS[it.m](w, d, M, it, sh, env);
    const ik = PL.ikeaCol(it, sh); /* coloris IKEA : caisson, dessus et façades (mode Rendu) */
    if (ik) for (const q of M.solids) if (!q.col && !q.mat && !q.tex) q.col = (q.top && ik.top) || (q.fr && ik.front) || ik.body;
    return M;
  };
  /* étages du stand Jaspers (cm, du bas vers le haut) et hauteur du bureau : réglages propres à chaque meuble posé */
  PL.jaspersTiers = (sh) => { const t = sh && Array.isArray(sh.tiers) && sh.tiers.length === 4 ? sh.tiers : [66, 88, 110, 132]; return t.map((v) => Math.max(45, Math.min(136, +v || 0))); };
  // pied d'enceinte : hauteur d'oreille de l'auditeur (cm) et hauteur du tweeter de l'enceinte posée (mm, KH 120 par défaut)
  PL.earHeight = (sh) => Math.max(80, Math.min(180, (sh && +sh.ear) || 120));
  PL.standTop = (sh) => Math.max(300, Math.min(1600, PL.earHeight(sh) * 10 - ((sh && +sh.tw) || 216)));
  // Kallax : grille [colonnes, rangées] debout (it.grid), échangée quand il est couché ; 41,5 cm pour une case, + 35 cm par case
  PL.kallaxGrid = (it, sh) => { const g = (it && it.grid) || [2, 2]; return ((sh && sh.orient) || (it && it.orient) || 'v') === 'h' ? [g[1], g[0]] : [g[0], g[1]]; };
  PL.kallaxSize = (n) => 415 + (n - 1) * 350;
  PL.deskHeight = (it, sh) => { const k = it.dk; return k.Hs && sh && k.Hs.includes(+sh.dh) ? +sh.dh : k.H; };
  // miroir : debout (largeur × hauteur du catalogue) ou couché ; bas du miroir à 30 cm pour un grand, sinon centré à 155 cm
  PL.mirrorHang = (it, sh) => (sh && sh.hang) || 'v';
  PL.mirrorH = (it, sh) => {
    if (it.mi.shape === 'round') return sh && sh.pts && sh.pts.length > 1 ? Math.hypot(sh.pts[1].x - sh.pts[0].x, sh.pts[1].y - sh.pts[0].y) : it.w * 10; // rond : toujours aussi haut que large
    if (sh && +sh.mh > 0) return +sh.mh * 10;
    return (PL.mirrorHang(it, sh) === 'h' ? it.w : it.mi.H) * 10;
  };
  PL.mirrorZ = (it, sh) => { const H = PL.mirrorH(it, sh); const z = sh && sh.mz != null && sh.mz !== '' ? +sh.mz * 10 : H >= 1200 ? 300 : 1550 - H / 2; return Math.max(0, Math.min(2600 - H, z)); };
  // douche à l'italienne : longueur de la vitre (mm, du catalogue ou réglée) et côté (g : vitre à gauche, accès à droite)
  PL.walkinGlass = (it, sh, w) => { const L = ((sh && +sh.vl) || (it.wi && it.wi.glass) || 70) * 10; return Math.max(300, Math.min(w || it.w * 10, L)); };
  // suspension : hauteur du bas des abat-jour au-dessus du sol (cm, 145 par défaut : 70 cm au-dessus d'une table de 75),
  // bornée par le Comfort Lift (2 m au plus sous le plafond, 40 cm au moins) ; rendu en mm
  PL.pendantRange = (C) => [Math.max(300, C - 2000), Math.max(300, C - 400)];
  PL.pendantBottom = (sh, C = 2500) => { const [lo, hi] = PL.pendantRange(C); return Math.max(lo, Math.min(hi, ((sh && +sh.lz) || 145) * 10)); };
  PL.walkinSide = (sh) => (sh && sh.vside === 'd' ? 'd' : 'g');
  PL.glassBar = (sh, it) => { const b = sh && sh.vbar != null ? +sh.vbar : (it && it.vg && it.vg.bar0) || 0; return Math.max(0, Math.min(2000, (b || 0) * 10)); }; // barre de maintien (mm, 0 : sans)
  PL.BRISTOL = { fin: [['or', 'Or brossé', '#c6a467'], ['noir', 'Noir mat', '#262628'], ['gris', 'Gris brossé', '#a3a6a9']], verre: [['clair', 'Transparent', '#e2ecec'], ['fume', 'Gris fumé', '#6b7072']] };
  PL.bristolCfg = (sh) => { const t = (sh && sh.bri) || {}; return { fin: PL.BRISTOL.fin.some((x) => x[0] === t.fin) ? t.fin : 'or', verre: PL.BRISTOL.verre.some((x) => x[0] === t.verre) ? t.verre : 'clair' }; };
  PL.PAX = { col: [['blanc', 'Blanc', '#f1f0ec'], ['chene', 'Effet chêne blanchi', '#dccdb3'], ['gris', 'Gris foncé', '#55585b'], ['beige', 'Gris-beige', '#b7ad9e']], h: [[236, '236,4 cm'], [201, '201,2 cm']],
    am: [['penderie', 'Penderie'], ['double', 'Double penderie'], ['tiroirs', 'Tiroirs + penderie'], ['tiretag', 'Tiroirs + étagères'], ['etageres', 'Étagères']], porte: [['forsand', 'FORSAND lisse'], ['bergsbo', 'BERGSBO à cadre'], ['auli', 'AULI miroir'], ['sans', 'Sans porte']], poignee: [['barre', 'Poignée barre'], ['sans', 'Sans poignée (pousse-lâche)']] };
  PL.paxAmHint = (am, h) => ({ penderie: 'Tablette haute, tringle pour manteaux et robes, tablette à chaussures en bas.', double: 'Deux tringles superposées sous une tablette haute, pour chemises, vestes et pantalons.', tiroirs: `${h === 201 ? 3 : 4} tiroirs à façade de 16 cm, tablette, puis tringle et tablette haute.`, tiretag: `${h === 201 ? 2 : 3} tiroirs, puis ${h === 201 ? 3 : 4} tablettes.`, etageres: `${h === 201 ? 5 : 6} tablettes réparties sur la hauteur.` })[am] || '';
  PL.PAX150 = { porte: [['mehamn', 'MEHAMN panneaux'], ['auli', 'AULI miroir'], ['sans', 'Sans portes']], pan: [['blanc', 'Blanc', '#eeede8'], ['chene', 'Effet chêne', '#cbb18c'], ['noyer', 'Effet noyer', '#6b4a33'], ['gris', 'Gris foncé', '#4e5154'], ['bleu', 'Bleu', '#4f6478']], prof: [['alu', 'Aluminium', '#b9bdc0'], ['blanc', 'Blanc', '#f0efeb'], ['noir', 'Noir', '#2a2a2c']] };
  PL.LAST = { col: [['blanc', 'Blanc', '#f3f2ee'], ['bleu', 'Bleu', '#8eaed0'], ['jaune', 'Jaune', '#f0c63d']], ty: [['portes', 'Avec portes'], ['ouvert', 'Ouvert'], ['tiroirs', 'Commode 4 tiroirs']], am: [['etageres', 'Tablettes'], ['penderie', 'Tringle'], ['corbeilles', 'Corbeilles']], poignee: [['bouton', 'Bouton'], ['clip', 'Poignée à clipser'], ['sans', 'Sans']] };
  PL.lastCfg = (sh, it) => { const t = (sh && sh.last) || {}, ok = (T, v, d0) => (T.some((x) => x[0] === v) ? v : d0), ty = ok(PL.LAST.ty, t.ty, (it && it.ty) || 'portes'), h = ty === 'tiroirs' ? 100 : +(t.h || (it && it.H) || 200) === 100 ? 100 : 200;
    return { ty, h, sur: h === 200 && !!t.sur, am: ok(PL.LAST.am, t.am, (it && it.am) || (h === 200 ? 'penderie' : 'etageres')), col: ok(PL.LAST.col, t.col, 'blanc'), poignee: ok(PL.LAST.poignee, t.poignee, 'bouton'), ch: t.ch === 'd' ? 'd' : 'g' }; };
  PL.lastComboCfg = (sh) => { const t = (sh && sh.lcombo) || {}, ok = (T, v, d0) => (T.some((x) => x[0] === v) ? v : d0);
    return { wc: [40, 60, 80].includes(+t.wc) ? +t.wc : 60, cote: t.cote === 'g' ? 'g' : 'd', am: ok(PL.LAST.am, t.am, 'etageres'), col: ok(PL.LAST.col, t.col, 'blanc'), poignee: ok(PL.LAST.poignee, t.poignee, 'clip') }; };
  PL.lastHandle = (M, k, u, zt) => { if (k === 'bouton') M.solids.push({ pts: ell(u, -12, 10, 12, 10), z0: zt - 60, z1: zt - 40, col: '#e4e3de', round: true }); else if (k === 'clip') M.solids.push({ pts: ell(u, -5, 30, 9, 14), z0: zt - 44, z1: zt + 4, col: '#e8e7e2', round: true }); }; /* bouton, ou poignée à clipser sur le chant haut */
  PL.pax150bCfg = (sh) => { const t = (sh && sh.pax150b) || {}, ok = (T, v, d0) => (T.some((x) => x[0] === v) ? v : d0), ord = t.ord === '50g' ? '50g' : '100g';
    return { h: +t.h === 201 ? 201 : 236, col: ok(PL.PAX.col, t.col, 'blanc'), ord, am100: ok(PL.PAX.am, t.am100, 'tiroirs'), am50: ok(PL.PAX.am, t.am50, 'penderie'), porte: ok(PL.PAX.porte, t.porte, 'forsand'), poignee: ok(PL.PAX.poignee, t.poignee, 'barre'), ch: t.ch === 'g' || t.ch === 'd' ? t.ch : ord === '50g' ? 'g' : 'd' }; };
  PL.pax150Cfg = (sh) => { const t = (sh && sh.pax150) || {}, ok = (T, v, d0) => (T.some((x) => x[0] === v) ? v : d0);
    return { h: +t.h === 201 ? 201 : 236, col: ok(PL.PAX.col, t.col, 'blanc'), amG: ok(PL.PAX.am, t.amG, 'penderie'), amD: ok(PL.PAX.am, t.amD, 'tiroirs'), porte: ok(PL.PAX150.porte, t.porte, 'mehamn'), pan: ok(PL.PAX150.pan, t.pan, 'blanc'), prof: ok(PL.PAX150.prof, t.prof, 'alu') }; };
  PL.paxDoorsOK = (w) => Math.abs(w - 500) < 30 || Math.abs(w - 1000) < 30; /* portes battantes : caissons de 50 et 100 cm seulement */
  PL.paxCfg = (sh, it, w) => { const t = (sh && sh.pax) || {}, ok = (k, v, d0) => (PL.PAX[k].some((x) => x[0] === v) ? v : d0), W = w || (it ? it.w * 10 : 1000);
    return { h: +t.h === 201 ? 201 : 236, col: ok('col', t.col, 'blanc'), am: ok('am', t.am, W >= 900 ? 'tiroirs' : W >= 700 ? 'penderie' : 'etageres'), porte: ok('porte', t.porte, 'forsand'), poignee: ok('poignee', t.poignee, 'barre'), ch: t.ch === 'd' ? 'd' : 'g' }; };
  PL.V15 = [['jaune', 'Jaune / nickel', '#e2b51d', '#a3a5a9', '#e2b51d'], ['or', 'Or', '#c9a35e', '#b9a98c', '#c9a35e'], ['bleu', 'Bleu de Prusse / cuivre', '#b8743f', '#2f3d5a', '#b8743f']];
  PL.v15Cfg = (sh) => ({ col: PL.V15.some((x) => x[0] === (sh && sh.v15 && sh.v15.col)) ? sh.v15.col : 'jaune' });
  PL.TREP = [['beige', 'Beige', '#dbd1bf'], ['gris', 'Gris clair', '#bfc1c3'], ['anthra', 'Anthracite', '#4b4d51']];
  PL.trepCfg = (sh) => { const t = (sh && sh.trep) || {}; return { h: [80, 85, 90, 95, 100].includes(+t.h) ? +t.h : 95, side: t.side === 'g' ? 'g' : 'd', col: PL.TREP.some((x) => x[0] === t.col) ? t.col : 'beige' }; };
  PL.PANA = [['naturel', 'Naturel', '#d6b47b', '#5d3b25'], ['gris', 'Gris', '#8e8d89', '#4f4f4d'], ['noir', 'Noir', '#302e2c', '#1c1c1c'], ['blanc', 'Blanc', '#ebe7dd', '#a39d93'], ['grisclair', 'Gris clair', '#c5c3bd', '#85847f'], ['marron', 'Marron foncé', '#5c4332', '#36261b']];
  PL.panaCfg = (sh) => ({ col: PL.PANA.some((x) => x[0] === (sh && sh.pana && sh.pana.col)) ? sh.pana.col : 'naturel' });
  PL.retCfg = (sh) => ({ fils: sh && sh.ret && +sh.ret.fils === 5 ? 5 : 4 });
  PL.etdCfg = (sh) => ({ col: sh && sh.etd && sh.etd.col === 'noir' ? 'noir' : 'blanc' });
  PL.HAIER = { facade: [['appareil', 'Porte d\'appareil blanche', '#f4f4f2'], ['blanc', 'Façade blanche', '#f2f2f0'], ['gris', 'Façade gris', '#8d9093'], ['chene', 'Façade chêne', '#c9a77c'], ['noir', 'Façade noire', '#2c2c2e']], poignee: [['barre', 'Poignée barre'], ['sans', 'Sans poignée']] };
  PL.haierCfg = (sh) => { const t = (sh && sh.frz) || {}, ok = (k, v, d0) => (PL.HAIER[k].some((x) => x[0] === v) ? v : d0); return { facade: ok('facade', t.facade, 'appareil'), poignee: ok('poignee', t.poignee, 'barre'), ch: t.ch === 'g' ? 'g' : 'd' }; };
  PL.ETAG = { col: [['blanc', 'Blanc', '#f3f3f1'], ['noir', 'Noir', '#28292c']] };
  PL.etagCfg = (sh) => ({ col: sh && sh.etag && sh.etag.col === 'noir' ? 'noir' : 'blanc' });
  PL.WASH = { kit: [['kit', 'Kit de superposition'], ['tablette', 'Kit avec tablette'], ['sans', 'Sans kit']] };
  PL.washCfg = (sh) => { const t = (sh && sh.wash) || {}; return { kit: PL.WASH.kit.some((x) => x[0] === t.kit) ? t.kit : 'kit' }; };
  PL.NEO = { side: [['g', 'Douche à gauche'], ['d', 'Douche à droite']], pb: [['chrome', 'Chromé'], ['noir', 'Noir mat'], ['sans', 'Sans']], fin: [['brillant', 'Blanc brillant'], ['mat', 'Blanc mat']],
    hab: [['nu', 'Coque nue'], ['carrelage', 'Carrelage'], ['alu', 'Tablier alu blanc']], ends: [['aucun', 'Aucun (en niche)'], ['douche', 'Côté douche'], ['bain', 'Côté bain'], ['deux', 'Les deux']],
    tf: [['metro', '7,5 × 30 vertical', 75, 300], ['6030', '60 × 30 horizontal', 600, 300], ['3060', '30 × 60 vertical', 300, 600], ['carre', '10 × 10', 100, 100]],
    tc: [['blanc', 'Blanc', '#f0efea', '#c9c6bf'], ['gris', 'Gris clair', '#c8c7c2', '#a9a7a1'], ['beige', 'Beige', '#d8ccb6', '#b8ad99'], ['sauge', 'Vert sauge', '#a7b59e', '#8e9a86'], ['terracotta', 'Terracotta', '#c27b56', '#d9cfc4'], ['noir', 'Noir', '#2e2e30', '#8b8a87']] };
  PL.neoCfg = (sh) => { const t = (sh && sh.neo) || {}, ok = (k, v, d0) => (PL.NEO[k].some((x) => x[0] === v) ? v : d0); return { side: ok('side', t.side, 'g'), pb: ok('pb', t.pb, 'chrome'), fin: ok('fin', t.fin, 'brillant'), mp: t.mp !== false, hab: ok('hab', t.hab, 'nu'), ends: ok('ends', t.ends, 'aucun'), tf: ok('tf', t.tf, 'metro'), tc: ok('tc', t.tc, 'blanc') }; };
  PL.chairSeat = (sh) => Math.max(42, Math.min(52, (sh && +sh.seat) || 46));
  PL.deskTop = (sh) => Math.max(63, Math.min(127, (sh && +sh.top) || 72));

  /* cuisine du plan Darty, en mm depuis l'angle intérieur : x le long du mur des colonnes (mur 3), y le long du mur de la fenêtre (mur 4).
     back : côté du dos (S = mur 3, W = mur 4, N = côté bar de la presqu'île). Points : mur, distance à l'angle, hauteur (cm), symbole, note. */
  const kitchen = {
    items: [
      ['kbas80', 700, 1500, 0, 580, 'S'], ['kbas120', 1500, 2700, 0, 580, 'S'], ['kfour60', 2700, 3300, 0, 580, 'S'], ['kfrigo60', 3300, 3900, 0, 580, 'S'],
      ['khaut120', 373, 1573, 0, 350, 'S'], ['khotte90', 1680, 2580, 0, 500, 'S'], ['kpdt205', 640, 2690, 0, 600, 'S'], ['kplaque80', 1720, 2520, 40, 560, 'S'],
      ['kjoue61', 0, 610, 634, 650, 'W'], ['klv60', 0, 580, 650, 1250, 'W'], ['ksevier90', 0, 580, 1250, 2150, 'W'], ['kevier100d', 70, 570, 965, 1965, 'W'], ['kpdt220', 0, 640, 0, 2200, 'W'],
      ['kbas120', 693, 1893, 2226, 2806, 'N'], ['kepicier30', 1893, 2193, 2226, 2806, 'N'], ['kbas90', 2193, 3093, 2226, 2806, 'N'], ['kjoue82', 3093, 3109, 2216, 3036, 'N'],
      ['khab135', 0, 1350, 2806, 2822, 'N'], ['khab180', 1293, 3093, 2806, 2822, 'N'], ['kpdt313', 0, 3126, 2206, 3146, 'N'],
    ],
    points: [
      [3, 2130, 230, 'prise', '16 A · hotte'], [3, 3000, 150, 'prise', '16 A · micro-ondes'], [3, 400, 110, 'prise', 'plan de travail'], [3, 1500, 110, 'prise', 'plan de travail'],
      [3, 2130, 65, 'prise32', '32 A · table induction'], [3, 3000, 30, 'prise', '20 A · four'], [3, 3200, 30, 'prise', '20 A · réfrigérateur'],
      [4, 1390, 30, 'prise', '20 A · lave-vaisselle'], [4, 1500, 65, 'eau', 'eau chaude ou froide, avec vanne (mitigeur)'], [4, 1650, 65, 'eau', 'eau chaude ou froide, avec vanne (mitigeur)'],
      [4, 1570, 45, 'evac', 'évacuation PVC Ø 40 (évier)'], [4, 2700, 45, 'prise', '16 A · sortie de fil pour la prise escamotable du plan (câble 4 m)'], [4, 2700, 110, 'prise', 'plan de travail'],
    ],
    window: { at: 600, w: 1900, sill: 1100, h: 1200 },
  };
  PL.lib = { furniture, structure, elec, elecDefaultH, openings, winRefs, parquets, kitchen };
})();
