# Secret Santa – Cousu main

Application de tirage au sort « Secret Santa » dans une ambiance de laine et de feutrine, aux couleurs douces et chaudes.
L'accueil est une histoire qu'on déroule en faisant défiler la page : un chat tricoté joue avec une pelote de laine et la pousse ;
elle tombe d'étagère en étagère
et son fil dessine le Père Noël, des sapins, des cadeaux puis un cœur. On ajoute ensuite les prénoms, comme des étiquettes
accrochées à une guirlande, puis chacun ouvre son cadeau cousu au fil pour découvrir en secret à qui il offre quelque chose.

- **Démo en ligne :** https://addemzbalah.github.io/secret-santa-laine/
- **Réalisé par :** à compléter

## Lancer le projet

```bash
npm install
npm run dev      # serveur de développement
npm run build    # version de production dans dist/
```

## Technologies

- **React + Vite**
- **Tailwind CSS** pour la mise en page, plus quelques classes maison dans `src/index.css` (`.carte`, `.bouton`, `.etiquette`, `.champ`)
- **Motion** (`motion/react`) pour les animations
- **Polices** Dancing Script (titres manuscrits) et Nunito (texte), via `@fontsource-variable`
- **SVG** pour tous les dessins (fil, feutrine, étagères)
- **Blender** pour les seules images du site : la pelote de laine (`blender/pelote.py`) et le chat tricoté (`blender/chat.py`)

## Organisation du code

```
src/
├── main.jsx                  point d'entrée, charge les polices et le CSS
├── index.css                 thème (couleurs, polices), feutrine, coutures, animations CSS
├── App.jsx                   état global, sauvegarde, changement d'écran
├── dessins.js                les dessins en chemins SVG + la fonction placer() qui les déplace / agrandit
├── assets/pelote.webp        la pelote de laine rendue avec Blender
├── assets/chat/              le chat tricoté rendu avec Blender, en 4 calques (queue, corps, tête, patte)
├── utils/tirage.js           mélange + tirage au sort
├── utils/useDefilementAimante.js  le défilement aimanté de l'histoire (un geste = un dessin)
└── components/
    ├── Decor.jsx             fond commun : feutrine rouge, lumière dorée, paillettes, tissus verts
    ├── Pelote.jsx            la pelote, le fil de laine torsadé, et la pelote qui dessine toute seule
    ├── FilAriane.jsx         les 3 étapes reliées par un fil, la pelote sur l'étape en cours (on peut revenir en arrière)
    ├── Accueil.jsx           écran 1 : l'histoire au défilement (étagères, fil, chapitres)
    ├── Chat.jsx              le chat tricoté : 4 calques qui tournent chacun autour de leur pivot
    ├── Participants.jsx      écran 2 : ajout, validation, suppression (guirlande d'étiquettes)
    ├── Tirage.jsx            écran 3 : un cadeau cousu par participant, progression
    ├── Cadeau.jsx            un cadeau en SVG : la feutrine apparaît, le fil fait le tour
    ├── Revelation.jsx        révélation anti-spoiler (le couvercle se soulève, l'étiquette sort)
    ├── Recapitulatif.jsx     vue organisateur protégée
    └── Modale.jsx            fenêtre réutilisable (Échap, clic sur le fond, piège à focus)
blender/pelote.py             script Blender qui fabrique l'image de la pelote
blender/chat.py               script Blender qui fabrique les 4 calques du chat (+ chat.json : tailles et pivots)
```

## Fonctionnement

- **État :** `App.jsx` garde les états avec `useState` : l'écran affiché, la liste des participants, le tirage et les prénoms de ceux qui ont déjà ouvert leur cadeau. Les composants reçoivent ces données et des fonctions en props.
- **Validation :** un prénom vide ou déjà présent est refusé. La comparaison ignore les majuscules (« Lucas » = « lucas »). Le formulaire utilise `onSubmit` : Entrée et le bouton font la même chose. Le message d'erreur disparaît dès qu'on recommence à écrire. Le tirage est bloqué tant qu'il y a moins de 3 participants.
- **Tirage :** on mélange la liste (algorithme de Fisher-Yates), puis chacun offre au suivant et le dernier au premier. Personne ne peut donc tomber sur lui-même. Les paires sont remises dans l'ordre de saisie : sinon l'ordre des cadeaux à l'écran trahirait le tirage.
- **Anti-spoiler :** chaque participant clique sur le cadeau à son prénom et confirme « C'est bien toi ? ». Le couvercle se soulève et une étiquette sort avec le prénom. On referme avant de passer l'appareil.
- **Récapitulatif :** protégé par « Êtes-vous sûr ? Attention aux spoilers ! ». Les paires sont affichées dans l'ordre de la ronde (Léa → Hugo → Inès → … → Léa), reliées par un fil rouge.
- **Confirmations :** « Refaire le tirage » et « Tout recommencer » ouvrent une fenêtre animée (« Refaire le tirage ? », « Tout recommencer ? »). Le bouton « Non, annuler » a le focus : Entrée ne détruit rien par erreur.
- **Navigation :** le fil d'Ariane en haut des écrans 2 et 3 permet de revenir à une étape passée. On ne peut pas sauter en avant : le tirage se lance seulement avec « Lancer le tirage ».
- **Accessibilité des fenêtres :** la touche Tab reste dans la fenêtre (piège à focus), et à la fermeture le focus revient sur l'élément qui l'avait ouverte.
- **Sauvegarde (bonus) :** un `useEffect` enregistre l'état dans le `localStorage` à chaque changement. Au chargement, on relit cette sauvegarde.

## L'histoire au défilement (écran 1)

- La section fait 6,5 écrans de haut. À l'intérieur, une scène `sticky` reste collée à l'écran pendant qu'on fait défiler.
- `useScroll` donne `scrollYProgress` : 0 en haut de l'histoire, 1 en bas. Le texte de chaque chapitre est en bas de l'écran.
- Le monde est une grande colonne SVG (500 unités de large, 3 000 de haut) avec 5 étagères en feutrine.
- Le fil est coupé en **morceaux** (tableau `MORCEAUX`). Chacun a un `debut` et une `fin` : il se dessine pendant cette partie du défilement (`pathLength` de 0 à 1 avec `useTransform`).
- La pelote est posée au bout du fil : `getPointAtLength()` donne le point du chemin situé à la bonne distance. Elle tourne selon sa position x (elle roule) et rapetisse au fil de l'histoire.
- **Défilement aimanté** (`utils/useDefilementAimante.js`) : l'histoire est découpée en 5 étapes (début, Père Noël, sapins, cadeaux, cœur). Un seul geste (molette, glissement du doigt, flèche du clavier) suffit : on bloque le défilement normal (`preventDefault`) et on fait défiler la page nous-mêmes jusqu'à l'étape suivante avec `animate()` de Motion. Le dessin a donc le temps de se finir. Si on défile autrement (barre de défilement), la page est attirée vers l'étape la plus proche dès qu'on s'arrête.
- La **caméra** déplace tout le monde vers le haut, chapitre par chapitre, en gardant la pelote à l'écran.
- Les dessins (Père Noël, sapin, cadeau, cœur) sont dessinés une fois dans `dessins.js`. La fonction `placer()` les déplace et les agrandit pour les poser sur les étagères.
- Quand un dessin est fini, sa feutrine (bonnet, barbe, feuillage, boîtes…) apparaît sous le fil.
- Sur ordinateur, le texte est à gauche et le dessin à droite ; sur téléphone, le dessin est en haut et le texte en bas.
- **Le chat :** il est assis sur la première étagère. Tant qu'on ne défile pas, il tapote la pelote toutes les 3 secondes (`animate()` en boucle sur la valeur `tape`, qui fait tourner la patte et pousse un peu la pelote). Au premier défilement, sa patte recule puis balaie la pelote, qui roule et tombe ; sa tête penche pour la regarder tomber.
- **Animation d'entrée :** à l'arrivée, la première étagère se déroule, le chat apparaît, la pelote tombe du haut de l'écran, puis le titre s'écrit (`clip-path` animé par Motion), suivi du texte et du bouton « Commencer le tirage ».
- Le bouton principal est donc visible tout de suite ; « Passer l'histoire » (en haut à droite) et le bouton du dernier chapitre mènent aussi aux participants.

## La laine

- **La pelote** est une image rendue avec Blender : des brins enroulés en bandes croisées autour d'une boule, chaque brin étant fait de 2 fils torsadés.
- **Le fil** utilise un motif SVG de rayures en biais (`<pattern id="laine">`), comme les brins d'un fil tordu, avec une ombre décalée en dessous.
- Sur l'écran des participants, la petite pelote dessine un sapin toute seule (animation de 0 à 1 avec `animate()`).

## Le chat tricoté (Blender)

- Un amigurumi est fait de morceaux tricotés en rond puis cousus ensemble. Le script fait pareil : des boules déformées (tête, corps, cuisses, oreilles) et des tubes (pattes, queue).
- **Les mailles :** les coordonnées UV sont comptées en mailles (u = colonne, v = rang). Dans chaque maille, des nœuds de shader dessinent un V qui sert de relief. Chaque maille reçoit une seule couleur : beige, rayure grise ou tache rousse.
- **Les calques :** la queue, le corps, la tête et la patte droite sont rendus chacun seuls, sur fond transparent, avec la même caméra. Sur le site, on superpose les 4 images (`Chat.jsx`).
- **Les pivots :** Blender calcule où tombent la base de la queue, le cou et l'épaule sur l'image (`chat.json`). Motion fait tourner chaque calque autour de ce point (`originX` / `originY`).

## La feutrine en CSS

- **Grain du tissu :** un petit SVG de bruit (`feTurbulence`) écrit directement dans le CSS (variable `--grain`), posé par-dessus les couleurs.
- **Coutures :** un contour en pointillés placé à l'intérieur de l'élément (`outline: 2px dashed` + `outline-offset` négatif).
- **Guirlande :** chaque étiquette a une ligne rouge en haut ; posées côte à côte, ces lignes forment un seul fil.

## Animations

| Où | Animation | Outil |
| --- | --- | --- |
| Accueil (arrivée) | l'étagère se déroule, le chat apparaît, la pelote tombe, le titre s'écrit, le texte et le bouton arrivent l'un après l'autre | Motion (`initial` / `animate`, `transition.delay`) |
| Accueil (chat) | la queue remue ; la patte tapote la pelote en boucle ; au défilement, elle la pousse hors de l'étagère et la tête la suit | Motion (`animate()` en boucle, `useTransform`) |
| Accueil | au défilement : la pelote tombe d'étagère en étagère, roule et dessine ; la caméra suit ; la feutrine se pose ; les chapitres apparaissent en fondu | Motion (`useScroll`, `useTransform`, `pathLength`) |
| Fond | paillettes dorées qui montent, tissus verts qui se balancent | CSS `@keyframes` |
| Changement d'écran | fondu (`AnimatePresence mode="wait"`) ; la pelote du fil d'Ariane glisse d'une étape à l'autre (`layoutId`) | Motion |
| Participants | la pelote dessine un sapin ; l'étiquette arrive en se balançant, disparaît, les autres se replacent (`layout`) ; secousse du message d'erreur | Motion |
| Tirage | les cadeaux se cousent l'un après l'autre sur leur étagère (`pathLength`) ; la pelote de progression roule à chaque cadeau ouvert | Motion |
| Révélation | la boîte tremble, le couvercle se soulève, une étoile sort, étincelles, l'étiquette se balance | Motion |
| Récapitulatif | les lignes arrivent une par une | Motion |
| Fenêtres (révélation, récapitulatif, confirmations) | le fond s'assombrit, la fenêtre arrive avec un ressort et repart en rétrécissant | Motion (`AnimatePresence`) |
| Boutons | le bouton monte au survol, s'enfonce quand on appuie | CSS |

Si l'utilisateur a demandé moins d'animations dans son système : `MotionConfig reducedMotion="user"` calme Motion, le chat ne tapote plus la pelote (`useReducedMotion`), la pelote du sapin affiche directement son dessin (l'histoire, elle, ne bouge que si l'utilisateur fait défiler), et `@media (prefers-reduced-motion: reduce)` arrête les animations CSS.

## Cadeau : CSS Wrapped 2026

Trois nouveautés de [CSS Wrapped 2026](https://developer.chrome.com/blog/css-wrapped-2026) sont utilisées dans `src/index.css`. Ce sont des **améliorations progressives** : un navigateur qui ne les connaît pas affiche simplement la version classique.

| Nouveauté | Où | Effet |
| --- | --- | --- |
| `flex-wrap: balance` | classe `.lignes-equilibrees` (guirlande des participants, étagères du tirage) | les éléments sont répartis de façon égale entre les lignes : pas d'étiquette seule sur la dernière ligne |
| `contrast-color()` | `.etiquette`, dans un `@supports` | le navigateur choisit seul le texte blanc ou noir le plus lisible sur la couleur de feutrine (variable `--fond`) |
| `animation-timeline: scroll(root)` | `.fil-lecture`, en haut de l'histoire | un fil de laine s'allonge avec le défilement, en CSS pur (sans JavaScript) |

Les animations principales restent pilotées par Motion, comme le demande le sujet ; ces ajouts CSS sont des bonus.

## Déploiement (GitHub Pages)

1. Pousser le projet sur GitHub, branche `main`.
2. Dans *Settings → Pages*, choisir *Source : GitHub Actions*.
3. Le fichier `.github/workflows/deploy.yml` construit et publie le site à chaque push.
