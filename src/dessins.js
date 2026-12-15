// Les dessins du site, écrits en « chemins SVG » (attribut d).
// Un chemin = une suite d'ordres de dessin : M (aller à), L / H / V (ligne), C / Q (courbe), A (arc de cercle), Z (fermer).
// Les coordonnées sont celles de la viewBox du <svg> qui les affiche.

// Déplace et agrandit un chemin : chaque point (x, y) devient (dx + x * echelle, dy + y * echelle).
// On lit le chemin ordre par ordre ; chaque ordre est suivi d'un nombre fixe de valeurs.
// (Tous nos chemins n'utilisent que des ordres en MAJUSCULES, c'est-à-dire des coordonnées absolues.)
export function placer(chemin, dx, dy, echelle) {
  const morceaux = chemin.match(/[A-Z]|-?[\d.]+/g)
  let resultat = ''
  let ordre = ''
  let valeurs = []
  for (const morceau of morceaux) {
    if (/[A-Z]/.test(morceau)) {
      ordre = morceau
      resultat += ' ' + ordre
      continue
    }
    valeurs.push(Number(morceau))
    // Combien de valeurs pour cet ordre ? H et V : 1, M et L : 2, Q : 4, C : 6, A : 7
    const besoin = { H: 1, V: 1, M: 2, L: 2, Q: 4, C: 6, A: 7 }[ordre]
    if (valeurs.length < besoin) continue
    let nouvelles
    if (ordre === 'H') nouvelles = [dx + valeurs[0] * echelle]
    else if (ordre === 'V') nouvelles = [dy + valeurs[0] * echelle]
    else if (ordre === 'A') {
      // arc : rayon x, rayon y, rotation, 2 options, puis le point d'arrivée
      const [rx, ry, rotation, grand, sens, x, y] = valeurs
      nouvelles = [rx * echelle, ry * echelle, rotation, grand, sens, dx + x * echelle, dy + y * echelle]
    } else {
      // les autres ordres : une suite de points x y
      nouvelles = valeurs.map((v, i) => (i % 2 === 0 ? dx + v * echelle : dy + v * echelle))
    }
    resultat += ' ' + nouvelles.map((n) => Math.round(n * 10) / 10).join(' ')
    valeurs = []
  }
  return resultat.trim()
}

// ---------- Tête du Père Noël (viewBox 0 0 400 400) ----------

// Le fil : UN SEUL trait continu, que la pelote déroule.
// Ordre : arrivée du fil, moustache, barbe festonnée, joue, fourrure du bonnet (boucles), bonnet, pompon, fin du fil.
export const FIL_PERE_NOEL =
  'M 34 392 C 60 340 84 290 114 270 A 9 9 0 1 1 118 252 A 9 9 0 1 1 114 270 C 146 292 184 290 200 268 ' +
  'C 216 290 254 292 286 270 A 9 9 0 1 0 282 252 A 9 9 0 1 0 286 270 C 282 268 276 268 272.4 264.1 ' +
  'Q 290.3 283.4 272 302.1 Q 281 328.4 257.5 336.1 Q 255.9 364.4 231.9 359.6 Q 219.9 384.3 200 368 ' +
  'Q 180.1 384.3 168.1 359.6 Q 144.1 364.4 142.5 336.1 Q 119 328.4 128 302.1 Q 109.7 283.4 127.6 264.1 ' +
  'C 118 250 120 222 126 204 ' +
  'C 157.1 208 155.6 182 140.8 184 C 127.5 186 133.4 210 155.6 204 C 186.7 208 185.2 182 170.4 184 ' +
  'C 157.1 186 163 210 185.2 204 C 216.3 208 214.8 182 200 184 C 186.7 186 192.6 210 214.8 204 ' +
  'C 245.9 208 244.4 182 229.6 184 C 216.3 186 222.2 210 244.4 204 C 275.5 208 274 182 259.2 184 ' +
  'C 245.9 186 251.8 210 274 204 ' +
  'C 270 168 268 142 286 126 A 14 14 0 1 0 314 126 A 14 14 0 1 0 286 126 ' +
  'C 282 100 270 70 236 62 C 186 56 140 120 124 198 C 100 214 70 236 74 272'

// Les morceaux de feutrine, posés SOUS le fil une fois le dessin fini.
export const FEUTRINES_PERE_NOEL = [
  { d: 'M 126 200 C 140 120 186 56 236 62 C 270 70 282 100 286 126 C 268 142 270 168 274 200 Z', couleur: '#c23a32' },
  { d: 'M 126 204 L 274 204 C 282 240 276 262 272.4 264.1 L 127.6 264.1 C 124 262 118 240 126 204 Z', couleur: '#f2cfae' },
  {
    d:
      'M 272.4 264.1 Q 290.3 283.4 272 302.1 Q 281 328.4 257.5 336.1 Q 255.9 364.4 231.9 359.6 Q 219.9 384.3 200 368 ' +
      'Q 180.1 384.3 168.1 359.6 Q 144.1 364.4 142.5 336.1 Q 119 328.4 128 302.1 Q 109.7 283.4 127.6 264.1 ' +
      'C 150 262 250 262 272.4 264.1 Z',
    couleur: '#fbf3e8',
  },
  { d: 'M 126 208 C 112 208 112 184 126 184 L 274 184 C 288 184 288 208 274 208 Z', couleur: '#fbf3e8' },
]

// Petits ronds de feutrine : pompon, yeux, reflets, joues, nez
export const DETAILS_PERE_NOEL = [
  { x: 300, y: 126, r: 13, couleur: '#fbf3e8' },
  { x: 178, y: 230, r: 6, couleur: '#3b2620' },
  { x: 222, y: 230, r: 6, couleur: '#3b2620' },
  { x: 180, y: 228, r: 2, couleur: 'white' },
  { x: 224, y: 228, r: 2, couleur: 'white' },
  { x: 160, y: 250, r: 9, couleur: '#ec9a8c' },
  { x: 240, y: 250, r: 9, couleur: '#ec9a8c' },
  { x: 200, y: 252, r: 8, couleur: '#d0574b' },
]

// ---------- Sapin (viewBox 0 0 120 120) : un seul trait, avec une boule au sommet ----------
export const FIL_SAPIN =
  'M 40 112 H 52 V 104 H 18 L 46 78 H 35 L 52 56 H 43 L 60 30 A 7 7 0 1 1 60 16 A 7 7 0 1 1 60 30 ' +
  'L 77 56 H 68 L 85 78 H 74 L 102 104 H 68 V 112 H 80'

// Feutrine du sapin : le feuillage, le tronc, puis les boules (x, y, couleur)
export const FEUTRINES_SAPIN = {
  feuillage: 'M 18 104 L 46 78 H 35 L 52 56 H 43 L 60 30 L 77 56 H 68 L 85 78 H 74 L 102 104 Z',
  tronc: 'M 52 104 H 68 V 112 H 52 Z',
  boules: [
    [60, 23, '#f0c36d'],
    [52, 70, '#d0574b'],
    [68, 62, '#f0c36d'],
    [44, 94, '#f0c36d'],
    [74, 90, '#d0574b'],
    [60, 86, '#f8eedf'],
  ],
}

// ---------- Cadeau (viewBox 0 0 120 120) ----------

// Le contour d'un cadeau en UN SEUL trait : il part du sol à gauche et revient au sol à droite,
// on peut donc enchaîner plusieurs cadeaux sur une même étagère.
export const FIL_CADEAU =
  'M 0 108 H 22 V 56 H 12 V 40 H 60 C 46 16 24 26 34 38 C 40 44 52 42 60 40 ' +
  'C 68 42 80 44 86 38 C 96 26 74 16 60 40 H 108 V 56 H 98 V 108 H 120'

export const CADEAU = {
  boite: 'M 22 56 H 98 V 104 Q 98 108 94 108 H 26 Q 22 108 22 104 Z',
  couvercle: 'M 16 40 H 104 Q 108 40 108 44 V 52 Q 108 56 104 56 H 16 Q 12 56 12 52 V 44 Q 12 40 16 40 Z',
  ruban: 'M 60 56 V 108',
  rubanCouvercle: 'M 60 40 V 56',
  noeud: 'M 60 40 C 46 16 24 26 34 38 C 40 44 52 42 60 40 C 68 42 80 44 86 38 C 96 26 74 16 60 40',
  etoile: 'M 60 4 L 65 16 L 78 17 L 68 25 L 71 38 L 60 31 L 49 38 L 52 25 L 42 17 L 55 16 Z',
}

// ---------- Cœur (viewBox 0 0 100 100) : part de la pointe et y revient ----------
export const COEUR = 'M 50 90 C 10 60 0 35 20 20 C 35 10 50 22 50 34 C 50 22 65 10 80 20 C 100 35 90 60 50 90'

// ---------- Tissu vert qui pend en haut de l'écran (viewBox 0 0 400 260) ----------
export const DRAPE = {
  tissu:
    'M 0 0 H 400 C 372 26 352 58 318 70 C 282 82 262 112 228 128 C 192 144 178 178 140 196 ' +
    'C 104 212 80 240 40 252 C 26 256 12 258 0 258 Z',
  // Les points de couture suivent le bord, un peu à l'intérieur
  couture:
    'M 382 0 C 356 22 338 46 306 58 C 270 72 248 100 216 114 C 180 130 164 162 128 180 ' +
    'C 92 198 70 224 34 236 C 22 240 10 242 0 242',
}
