import { motion, useTransform } from 'motion/react'
import imageQueue from '../assets/chat/queue.webp'
import imageCorps from '../assets/chat/corps.webp'
import imageTete from '../assets/chat/tete.webp'
import imagePatte from '../assets/chat/patte.webp'

// Le chat tricoté de l'accueil, rendu avec Blender (voir blender/chat.py).
// Il est fait de 4 calques : 4 images de même taille posées l'une sur l'autre, comme des feuilles transparentes.
// On fait tourner la queue, la tête et la patte, chacune autour de son propre point (pivot).

// Taille des images, en unités du monde de l'histoire (la pelote fait 60 de diamètre)
const LARGEUR = 119
const HAUTEUR = 165

// Les pivots, en fraction de l'image (0 = bord gauche ou haut, 1 = bord droit ou bas).
// Ils viennent du fichier chat.json écrit par Blender (pixels ÷ taille de l'image).
const PIVOT_QUEUE = [0.389, 0.803] // la base de la queue
const PIVOT_TETE = [0.564, 0.476] // le cou
const PIVOT_PATTE = [0.699, 0.571] // l'épaule droite
const SOL = [0.564, 0.981] // le point posé sur l'étagère, entre les pattes avant

// Un calque : une image qui peut tourner autour de son pivot.
// originX / originY : le point de rotation, en fraction de l'image (Motion s'en sert pour transform-origin).
function Calque({ image, pivot = [0.5, 0.5], style, ...props }) {
  return (
    <motion.g style={{ originX: pivot[0], originY: pivot[1], ...style }} {...props}>
      <image href={image} width={LARGEUR} height={HAUTEUR} />
    </motion.g>
  )
}

// x, y : où le chat est assis dans le monde.
// progression : l'avancée du défilement (0 à 1). tape : la petite tape de la patte quand on ne défile pas (en degrés).
export default function Chat({ x, y, progression, tape }) {
  // Au défilement : la patte recule (+12°), puis balaie la pelote vers la droite (-38°) et revient
  const patteDefilement = useTransform(progression, [0, 0.012, 0.032, 0.07], [0, 12, -38, 0])
  const rotationPatte = useTransform(() => patteDefilement.get() + tape.get())

  // La tête suit la pelote qui tombe (elle penche vers la droite), et bouge un peu à chaque tape
  const teteDefilement = useTransform(progression, [0.025, 0.1], [0, 16])
  const rotationTete = useTransform(() => teteDefilement.get() - tape.get() * 0.15)

  return (
    <g transform={`translate(${x - SOL[0] * LARGEUR} ${y - SOL[1] * HAUTEUR})`}>
      {/* Animation d'entrée : le chat apparaît en douceur, juste avant que la pelote tombe */}
      <motion.g initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2, duration: 0.6 }}>
        {/* son ombre sur l'étagère */}
        <ellipse cx={SOL[0] * LARGEUR} cy={SOL[1] * HAUTEUR} rx={52} ry={5} fill="rgb(40 5 0 / 0.3)" />

        {/* La queue remue sans arrêt, doucement */}
        <Calque
          image={imageQueue}
          pivot={PIVOT_QUEUE}
          animate={{ rotate: [0, 7, -4, 0] }}
          transition={{ duration: 3, repeat: Infinity, ease: 'easeInOut' }}
        />
        <Calque image={imageCorps} />
        <Calque image={imageTete} pivot={PIVOT_TETE} style={{ rotate: rotationTete }} />
        <Calque image={imagePatte} pivot={PIVOT_PATTE} style={{ rotate: rotationPatte }} />
      </motion.g>
    </g>
  )
}
