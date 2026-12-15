import { useEffect, useRef, useState } from 'react'
import {
  animate,
  motion,
  useMotionValue,
  useMotionValueEvent,
  useReducedMotion,
  useScroll,
  useTransform,
} from 'motion/react'
import Chat from './Chat'
import useDefilementAimante from '../utils/useDefilementAimante'
import { BouleDeLaine, FilDeLaine } from './Pelote'
import {
  CADEAU,
  COEUR,
  DETAILS_PERE_NOEL,
  FEUTRINES_PERE_NOEL,
  FEUTRINES_SAPIN,
  FIL_CADEAU,
  FIL_PERE_NOEL,
  FIL_SAPIN,
  placer,
} from '../dessins'

// ---------- Le monde de l'histoire ----------
// Une grande colonne de 500 unités de large qui descend jusqu'à y = 3000.
// Plus on fait défiler la page, plus la pelote descend et déroule son fil.

// Relie plusieurs dessins : le fil va (en ligne droite) du bout d'un dessin au début du suivant.
function relier(...chemins) {
  return chemins.map((chemin, i) => (i === 0 ? chemin : chemin.replace('M', 'L'))).join(' ')
}

// Les étagères en feutrine sur lesquelles la pelote tombe (y = le dessus de l'étagère)
const ETAGERES = [
  { x: 120, y: 330, largeur: 220, couleur: '#46664a' },
  { x: 50, y: 1080, largeur: 400, couleur: '#8a6420' },
  { x: 30, y: 1680, largeur: 440, couleur: '#46664a' },
  { x: 30, y: 2280, largeur: 440, couleur: '#4e6c8a' },
  { x: 70, y: 2880, largeur: 360, couleur: '#86506b' },
]

// Les morceaux du fil, dans l'ordre. debut / fin : pendant quelle partie du défilement
// (0 = haut de la page, 1 = bas) ce morceau se dessine.
const MORCEAUX = [
  // le chat pousse la pelote : elle roule jusqu'au bord, tombe sur l'étagère du Père Noël et roule sous sa barbe
  { debut: 0.03, fin: 0.17, d: 'M 270 330 H 340 C 365 330 380 360 384 420 L 400 1080 H 108.9' },
  // le Père Noël (le dessin de 400 × 400 réduit à 85 %)
  { debut: 0.17, fin: 0.33, d: placer(FIL_PERE_NOEL, 80, 746.8, 0.85) },
  // chute par la gauche jusqu'à l'étagère des sapins
  { debut: 0.35, fin: 0.43, d: 'M 142.9 978 C 115 1000 75 1080 50 1080 C 30 1080 24 1100 24 1140 L 40 1680 H 89' },
  // trois sapins, reliés par le fil posé sur l'étagère
  {
    debut: 0.43,
    fin: 0.57,
    d: relier(placer(FIL_SAPIN, 37, 1534.4, 1.3), placer(FIL_SAPIN, 124, 1444.8, 2.1), placer(FIL_SAPIN, 307, 1534.4, 1.3)),
  },
  // chute en S jusqu'à l'étagère des cadeaux
  {
    debut: 0.59,
    fin: 0.67,
    d: 'M 411 1680 H 470 C 492 1680 498 1700 498 1740 C 498 1880 260 1900 200 1980 C 150 2050 40 2120 40 2280 H 50',
  },
  // trois cadeaux
  {
    debut: 0.67,
    fin: 0.8,
    d: relier(placer(FIL_CADEAU, 50, 2172, 1), placer(FIL_CADEAU, 170, 2128.8, 1.4), placer(FIL_CADEAU, 338, 2177.4, 0.95)),
  },
  // dernière chute
  { debut: 0.82, fin: 0.89, d: 'M 452 2280 H 470 C 490 2280 496 2300 496 2340 C 496 2600 440 2700 420 2880' },
  // un cœur, puis la pelote s'arrête
  { debut: 0.89, fin: 0.97, d: relier('M 420 2880', placer(COEUR, 160, 2718, 1.8), 'M 170 2880') },
]

// Où se placent les dessins en feutrine (x, y, échelle), et quand ils apparaissent
const SAPINS = [
  [37, 1534.4, 1.3],
  [124, 1444.8, 2.1],
  [307, 1534.4, 1.3],
]
const CADEAUX = [
  [50, 2172, 1, '#b8443a'],
  [170, 2128.8, 1.4, '#4f7152'],
  [338, 2177.4, 0.95, '#8a6420'],
]

// La caméra : la hauteur du monde affichée, chapitre par chapitre
const CAMERA_TEMPS = [0.05, 0.17, 0.35, 0.43, 0.59, 0.67, 0.82, 0.89]
const CAMERA_HAUTEUR = [50, 700, 700, 1330, 1330, 1975, 1975, 2560]

// Les étapes du défilement aimanté : le début, puis le moment où chaque dessin est fini
// (Père Noël, sapins, cadeaux, cœur), feutrine comprise. Un seul geste passe d'une étape à la suivante.
const ETAPES_HISTOIRE = [0, 0.35, 0.59, 0.82, 1]

// ---------- Petits composants ----------

// Une étagère : une bande de feutrine avec sa couture et son ombre
function Etagere({ x, y, largeur, couleur }) {
  return (
    <g>
      <rect x={x} y={y + 7} width={largeur} height={20} rx={10} fill="rgb(40 5 0 / 0.3)" />
      <rect x={x} y={y} width={largeur} height={20} rx={10} fill={couleur} />
      <line
        x1={x + 12}
        y1={y + 10}
        x2={x + largeur - 12}
        y2={y + 10}
        stroke="#f8eedf"
        strokeWidth="2"
        strokeDasharray="6 6"
        opacity="0.6"
      />
    </g>
  )
}

// Un morceau du fil : il se dessine pendant sa partie du défilement.
// guide : une copie invisible du chemin, qui sert à mesurer où placer la pelote.
function Morceau({ morceau, progression, guide }) {
  const longueur = useTransform(progression, [morceau.debut, morceau.fin], [0, 1])
  const visible = useTransform(progression, (p) => (p > morceau.debut ? 1 : 0))
  return (
    <>
      <path ref={guide} d={morceau.d} fill="none" stroke="none" />
      <FilDeLaine d={morceau.d} epaisseur={7} style={{ pathLength: longueur, opacity: visible }} />
    </>
  )
}

// Un groupe de feutrine qui apparaît (en grandissant un peu) à un moment du défilement
function Apparition({ progression, moment, children, ...props }) {
  const opacite = useTransform(progression, [moment, moment + 0.02], [0, 1])
  return (
    <motion.g style={{ opacity: opacite }} {...props}>
      {children}
    </motion.g>
  )
}

// Un texte de l'histoire : il apparaît puis disparaît en fondu selon le défilement
function Chapitre({ progression, debut, fin, large, children }) {
  const opacite = useTransform(progression, [debut - 0.03, debut, fin, fin + 0.03], [0, 1, 1, 0])
  const y = useTransform(opacite, [0, 1], [24, 0])
  const visibilite = useTransform(opacite, (o) => (o > 0.02 ? 'visible' : 'hidden'))
  const place = large
    ? 'inset-y-0 left-0 flex w-1/2 flex-col justify-end px-[6vw] pb-[8svh] text-left'
    : 'inset-x-0 bottom-0 bg-gradient-to-t from-feutre-fonce via-feutre-fonce/90 to-transparent px-6 pt-20 pb-[8svh] text-center'
  return (
    <motion.div className={`absolute ${place}`} style={{ opacity: opacite, y, visibility: visibilite }}>
      {children}
    </motion.div>
  )
}

// Écran large (ordinateur) : le texte à gauche, le dessin à droite. Sinon : le dessin en haut, le texte en bas.
function useEcranLarge() {
  const requete = '(min-aspect-ratio: 7/5)'
  const [large, setLarge] = useState(() => window.matchMedia(requete).matches)
  useEffect(() => {
    const media = window.matchMedia(requete)
    const changer = () => setLarge(media.matches)
    media.addEventListener('change', changer)
    return () => media.removeEventListener('change', changer)
  }, [])
  return large
}

// ---------- Écran 1 : l'histoire ----------
export default function Accueil({ onCommencer }) {
  const large = useEcranLarge()
  const histoire = useRef(null)
  const guides = useRef([]) // les chemins invisibles des morceaux, pour mesurer

  // scrollYProgress : 0 en haut de l'histoire, 1 en bas.
  // Pas besoin de l'adoucir : le défilement aimanté (plus bas) fait déjà défiler la page en douceur.
  const { scrollYProgress } = useScroll({ target: histoire, offset: ['start start', 'end end'] })
  // On en fait une simple copie : sinon Motion confie certaines animations au navigateur (ScrollTimeline),
  // qui refuse nos plages de valeurs (par exemple -0,03 pour faire apparaître le premier texte en fondu).
  const progression = useTransform(() => scrollYProgress.get())

  // Position, taille et rotation de la pelote
  const peloteX = useMotionValue(270)
  const peloteY = useMotionValue(300)
  const taille = useMotionValue(1)
  const tour = useMotionValue(0)

  // Place la pelote au bout du fil, pour une progression p donnée
  function placerPelote(p) {
    // le morceau en cours = le dernier qui a commencé
    let i = 0
    MORCEAUX.forEach((morceau, j) => {
      if (p >= morceau.debut) i = j
    })
    const morceau = MORCEAUX[i]
    const avance = Math.min(1, Math.max(0, (p - morceau.debut) / (morceau.fin - morceau.debut)))
    const chemin = guides.current[i]
    const point = chemin.getPointAtLength(avance * chemin.getTotalLength())
    const t = 1 - 0.4 * p // la pelote rapetisse en se déroulant
    taille.set(t)
    peloteX.set(point.x)
    peloteY.set(point.y - 30 * t) // posée SUR le fil
    tour.set(point.x * 1.9) // quand elle roule vers la droite, elle tourne dans le sens des aiguilles d'une montre
  }
  useMotionValueEvent(progression, 'change', placerPelote)
  // [] : une seule fois, à l'arrivée sur la page (pour poser la pelote à sa place de départ)
  useEffect(() => placerPelote(progression.get()), [])

  // La caméra suit les chapitres, mais garde toujours la pelote à l'écran
  const cameraChapitre = useTransform(progression, CAMERA_TEMPS, CAMERA_HAUTEUR)
  const camera = useTransform(() => {
    const y = peloteY.get()
    return -Math.min(Math.max(cameraChapitre.get(), y - 440), y - 70)
  })

  // ---------- Le chat joue avec la pelote ----------
  // tape : l'angle de la patte du chat (en degrés). Tant qu'on n'a pas commencé à défiler,
  // le chat tapote la pelote toutes les 3 secondes : la patte recule (+14°) puis tape (-14°).
  const tape = useMotionValue(0)
  const [auRepos, setAuRepos] = useState(true)
  const calme = useReducedMotion() // l'utilisateur a demandé moins d'animations
  useDefilementAimante(histoire, ETAPES_HISTOIRE, calme) // un geste = un dessin entier (voir utils/)
  useMotionValueEvent(progression, 'change', (p) => setAuRepos(p < 0.004))
  useEffect(() => {
    if (!auRepos || calme) {
      tape.set(0)
      return
    }
    const boucle = animate(tape, [0, 14, -14, 0], {
      duration: 1.1,
      times: [0, 0.45, 0.6, 1],
      repeat: Infinity,
      repeatDelay: 1.8,
      delay: 2.2, // on attend la fin de l'animation d'entrée
    })
    return () => boucle.stop() // on arrête la boucle dès qu'on défile
  }, [auRepos, calme, tape])
  // Quand la patte tape (angle négatif), la pelote est poussée un peu vers la droite et roule
  const poussee = useTransform(tape, [-14, 0], [9, 0])
  const xPelote = useTransform(() => peloteX.get() + poussee.get())
  const rotationPelote = useTransform(() => tour.get() + poussee.get() * 1.9)

  return (
    <section ref={histoire} className="relative h-[650svh]">
      {/* sticky : la scène reste collée à l'écran pendant qu'on fait défiler l'histoire */}
      <div className="sticky top-0 h-svh overflow-hidden">
        {/* Fil de lecture en haut de l'écran : animation CSS pilotée par le défilement (voir .fil-lecture) */}
        <div className="fil-lecture" aria-hidden="true" />
        <svg
          viewBox={large ? '-540 0 1060 500' : '0 -40 500 900'}
          preserveAspectRatio={large ? 'xMidYMid meet' : 'xMidYMin meet'}
          className="absolute inset-0 h-full w-full overflow-visible"
          aria-hidden="true"
        >
          <motion.g style={{ y: camera }}>
            {/* Animation d'entrée : la première étagère se déplie (scaleX de 0 à 1) */}
            {ETAGERES.map((etagere, i) => (
              <motion.g
                key={i}
                initial={i === 0 ? { scaleX: 0 } : false}
                animate={{ scaleX: 1 }}
                transition={{ duration: 0.6, ease: 'easeOut' }}
              >
                <Etagere {...etagere} />
              </motion.g>
            ))}

            {/* Le chat tricoté, assis sur la première étagère, à gauche de la pelote */}
            <Chat x={212} y={330} progression={progression} tape={tape} />

            {/* La feutrine se pose sous le fil quand un dessin est fini */}
            <Apparition progression={progression} moment={0.33} transform="translate(80 746.8) scale(0.85)">
              {FEUTRINES_PERE_NOEL.map((morceau, i) => (
                <path key={i} d={morceau.d} fill={morceau.couleur} />
              ))}
              {DETAILS_PERE_NOEL.map((rond, i) => (
                <circle key={i} cx={rond.x} cy={rond.y} r={rond.r} fill={rond.couleur} />
              ))}
            </Apparition>
            <Apparition progression={progression} moment={0.57}>
              {SAPINS.map(([x, y, echelle], i) => (
                <g key={i} transform={`translate(${x} ${y}) scale(${echelle})`}>
                  <path d={FEUTRINES_SAPIN.feuillage} fill="#5b8a5a" />
                  <path d={FEUTRINES_SAPIN.tronc} fill="#6b4430" />
                  {FEUTRINES_SAPIN.boules.map(([bx, by, couleur], j) => (
                    <circle key={j} cx={bx} cy={by} r={4} fill={couleur} />
                  ))}
                </g>
              ))}
            </Apparition>
            <Apparition progression={progression} moment={0.8}>
              {CADEAUX.map(([x, y, echelle, couleur], i) => (
                <g key={i} transform={`translate(${x} ${y}) scale(${echelle})`}>
                  <path d={CADEAU.boite} fill={couleur} />
                  <path d={CADEAU.couvercle} fill={couleur} />
                  <rect x="56" y="40" width="8" height="68" fill="#f8eedf" />
                </g>
              ))}
            </Apparition>
            <Apparition progression={progression} moment={0.97} transform="translate(160 2718) scale(1.8)">
              <path d={COEUR} fill="#c23a32" />
            </Apparition>

            {/* Le fil, morceau par morceau */}
            {MORCEAUX.map((morceau, i) => (
              <Morceau
                key={i}
                morceau={morceau}
                progression={progression}
                guide={(element) => (guides.current[i] = element)}
              />
            ))}

            {/* La pelote. Animation d'entrée : elle tombe d'en haut et rebondit sur l'étagère. */}
            <motion.g
              initial={{ y: -600 }}
              animate={{ y: 0 }}
              transition={{ delay: 0.4, type: 'spring', bounce: 0.5, duration: 1.2 }}
            >
              <motion.g style={{ x: xPelote, y: peloteY }}>
                <motion.g style={{ scale: taille, rotate: rotationPelote }}>
                  <BouleDeLaine rayon={30} />
                </motion.g>
              </motion.g>
            </motion.g>
          </motion.g>
        </svg>

        {/* Les textes de l'histoire */}
        <Chapitre progression={progression} debut={0} fin={0.04} large={large}>
          {/* Animation d'entrée : les textes apparaissent l'un après l'autre, le titre s'écrit de gauche à droite
              (on agrandit la zone visible avec clip-path ; les valeurs négatives laissent la place à la lueur) */}
          <motion.p
            className="text-sm font-extrabold tracking-[0.25em] text-or uppercase"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
          >
            Un conte cousu main
          </motion.p>
          <motion.h1
            className="titre-lumineux text-6xl leading-tight min-[380px]:text-7xl sm:text-8xl"
            initial={{ clipPath: 'inset(-30% 100% -30% -10%)' }}
            animate={{ clipPath: 'inset(-30% -10% -30% -10%)' }}
            transition={{ delay: 0.5, duration: 1.4, ease: 'easeInOut' }}
          >
            Secret Santa
          </motion.h1>
          <motion.p
            className="mt-2 max-w-md text-lg text-creme/90"
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 1.4 }}
          >
            Il était une fois une petite pelote de laine qui rêvait d'offrir Noël à tout le monde.
          </motion.p>
          <motion.div
            initial={{ opacity: 0, scale: 0.6 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 1.8, type: 'spring', bounce: 0.5 }}
          >
            <button className="bouton mt-6 text-xl" onClick={onCommencer}>
              Commencer le tirage
            </button>
          </motion.div>
          <motion.p
            className={`mt-5 flex items-center gap-2 font-bold text-or ${large ? '' : 'justify-center'}`}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 2.4 }}
          >
            ou fais défiler pour découvrir l'histoire
            <motion.svg
              viewBox="0 0 24 24"
              className="h-6 w-6"
              animate={{ y: [0, 6, 0] }}
              transition={{ duration: 1.4, repeat: Infinity }}
              aria-hidden="true"
            >
              <path d="M5 9 L12 16 L19 9" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
            </motion.svg>
          </motion.p>
        </Chapitre>

        <Chapitre progression={progression} debut={0.17} fin={0.35} large={large}>
          <p className="font-extrabold tracking-[0.2em] text-or uppercase">Chapitre 1</p>
          <h2 className="titre-lumineux text-4xl min-[380px]:text-5xl sm:text-6xl">Le Père Noël est débordé</h2>
          <p className="mt-3 max-w-md text-lg">
            Cette année, il y a bien trop de cadeaux à préparer. Alors la petite pelote déroule une idée…
          </p>
        </Chapitre>

        <Chapitre progression={progression} debut={0.43} fin={0.59} large={large}>
          <p className="font-extrabold tracking-[0.2em] text-or uppercase">Chapitre 2</p>
          <h2 className="titre-lumineux text-4xl min-[380px]:text-5xl sm:text-6xl">Chacun devient un peu le Père Noël</h2>
          <p className="mt-3 max-w-md text-lg">
            Au pied du sapin, chaque personne prépare un seul cadeau, pour une seule autre personne.
          </p>
        </Chapitre>

        <Chapitre progression={progression} debut={0.67} fin={0.82} large={large}>
          <p className="font-extrabold tracking-[0.2em] text-or uppercase">Chapitre 3</p>
          <h2 className="titre-lumineux text-4xl min-[380px]:text-5xl sm:text-6xl">Chut, c'est un secret</h2>
          <p className="mt-3 max-w-md text-lg">
            Le tirage au sort décide qui offre à qui. Personne ne sait qui lui fera son cadeau… jusqu'au grand jour.
          </p>
        </Chapitre>

        <Chapitre progression={progression} debut={0.92} fin={1} large={large}>
          <h2 className="titre-lumineux text-4xl min-[380px]:text-5xl sm:text-6xl">À toi de tirer le fil</h2>
          <p className="mt-3 max-w-md text-lg">
            Ajoute les prénoms, la pelote s'occupe du tirage. Ensuite, chacun découvre son secret, à son tour.
          </p>
          <div>
            <button className="bouton mt-6 text-xl" onClick={onCommencer}>
              Commencer le tirage
            </button>
          </div>
        </Chapitre>

        {/* Pour ceux qui connaissent déjà l'histoire */}
        <button
          className="absolute top-4 right-4 min-h-11 rounded-full bg-feutre-fonce/60 px-4 font-bold text-creme underline underline-offset-4 backdrop-blur-sm"
          onClick={onCommencer}
        >
          Passer l'histoire
        </button>
      </div>
    </section>
  )
}
