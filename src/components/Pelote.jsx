import { useEffect, useRef } from 'react'
import { animate, motion, useMotionValue, useMotionValueEvent, useReducedMotion, useTransform } from 'motion/react'
import imagePelote from '../assets/pelote.webp'

// La pelote de laine (image rendue avec Blender, voir blender/pelote.py), centrée sur le point (0, 0).
export function BouleDeLaine({ rayon = 22 }) {
  return <image href={imagePelote} x={-rayon} y={-rayon} width={rayon * 2} height={rayon * 2} />
}

// Le motif « laine torsadée » : des rayures en biais, comme les brins d'un fil tordu.
// Il est défini une seule fois (dans App) ; les fils l'utilisent avec stroke="url(#laine)".
export function MotifLaine() {
  return (
    <svg width="0" height="0" className="absolute" aria-hidden="true">
      <defs>
        <pattern id="laine" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(40)">
          <rect width="5" height="5" fill="#f1e2c6" />
          <rect width="1.8" height="5" fill="#c9ae85" />
          <rect x="2.7" width="0.9" height="5" fill="#fffaf0" />
        </pattern>
      </defs>
    </svg>
  )
}

// Un fil de laine : une ombre décalée + le fil torsadé par-dessus.
// Les props d'animation (style, initial, animate, transition) sont données aux deux traits.
export function FilDeLaine({ d, epaisseur = 6, ...animation }) {
  const trait = { d, fill: 'none', strokeWidth: epaisseur, strokeLinecap: 'round', strokeLinejoin: 'round' }
  return (
    <g>
      <motion.path {...trait} {...animation} stroke="rgb(45 6 4 / 0.35)" transform="translate(1.5 2.5)" />
      <motion.path {...trait} {...animation} stroke="url(#laine)" />
    </g>
  )
}

// La pelote tombe, puis roule le long du chemin en déroulant son fil : le fil dessine le chemin.
// Ce composant se place DANS un <svg> : c'est le <svg> parent qui choisit la taille (viewBox).
export default function Pelote({ chemin, duree = 4, retard = 0, epaisseur = 5, taille = 1, onFini }) {
  const guide = useRef(null) // copie invisible du chemin : elle sert à mesurer
  const avance = useMotionValue(0) // 0 = rien n'est dessiné, 1 = tout le dessin
  const x = useMotionValue(0)
  const y = useMotionValue(0)
  const tour = useMotionValue(0)
  const echelle = useTransform(avance, [0, 1], [taille, taille * 0.6]) // la pelote rapetisse en se déroulant
  const filVisible = useTransform(avance, (v) => (v > 0 ? 1 : 0))
  const calme = useReducedMotion()

  // Place la pelote au bout du fil : on demande au chemin SVG le point situé à la bonne distance.
  // La pelote est posée SUR le bout du fil (on la remonte de son rayon).
  function placer(v) {
    const longueur = guide.current.getTotalLength()
    const point = guide.current.getPointAtLength(v * longueur)
    x.set(point.x)
    y.set(point.y - 22 * echelle.get())
    tour.set(v * longueur * 2) // elle tourne sur elle-même en roulant
  }

  // À chaque image de l'animation, « avance » change : on déplace la pelote.
  useMotionValueEvent(avance, 'change', placer)

  useEffect(() => {
    placer(0)
    if (calme) {
      // Moins d'animations demandé : le dessin apparaît directement.
      avance.set(1)
      onFini?.()
      return
    }
    let annule = false
    // On attend que la pelote soit tombée (1 s), puis le fil se déroule.
    const animation = animate(avance, 1, { duration: duree, delay: retard + 1, ease: 'easeInOut' })
    animation.then(() => {
      if (!annule) onFini?.()
    })
    // Nettoyage : si le composant disparaît, on arrête l'animation.
    return () => {
      annule = true
      animation.stop()
    }
  }, []) // [] : l'animation ne se lance qu'une fois, à l'apparition du composant

  return (
    <g>
      <path ref={guide} d={chemin} fill="none" stroke="none" />

      {/* Le fil : pathLength va de 0 à 1, le trait se dessine petit à petit */}
      <FilDeLaine d={chemin} epaisseur={epaisseur} style={{ pathLength: avance, opacity: filVisible }} />

      {/* La pelote : elle tombe d'en haut en rebondissant, puis suit le bout du fil */}
      <motion.g
        initial={{ y: -700 }}
        animate={{ y: 0 }}
        transition={{ delay: retard, type: 'spring', bounce: 0.45, duration: 1 }}
      >
        <motion.g style={{ x, y, scale: echelle, rotate: tour }}>
          <BouleDeLaine />
        </motion.g>
      </motion.g>
    </g>
  )
}
