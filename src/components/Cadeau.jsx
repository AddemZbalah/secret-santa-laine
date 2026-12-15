import { motion } from 'motion/react'
import { CADEAU } from '../dessins'
import { FilDeLaine } from './Pelote'

// Un trait de fil de laine qui se dessine (pathLength de 0 à 1), après un certain délai.
function Fil({ d, delai }) {
  return (
    <FilDeLaine
      d={d}
      epaisseur={3.5}
      initial={{ pathLength: 0 }}
      animate={{ pathLength: 1 }}
      transition={{ delay: delai, duration: 0.8, ease: 'easeInOut' }}
    />
  )
}

// Un cadeau en feutrine cousu au fil (SVG).
// ouvert : le couvercle est soulevé et une étoile sort. delai : quand commencer à le coudre.
export default function Cadeau({ couleur, ouvert = false, delai = 0, className = '' }) {
  return (
    <svg viewBox="0 0 120 120" className={`ombre-fil overflow-visible ${className}`} aria-hidden="true">
      {/* L'étoile dorée n'apparaît que si le cadeau est ouvert */}
      {ouvert && (
        <motion.path
          d={CADEAU.etoile}
          fill="var(--color-or)"
          initial={{ scale: 0, y: 30 }}
          animate={{ scale: 1, y: 0 }}
          transition={{ type: 'spring', bounce: 0.5 }}
        />
      )}

      {/* La boîte : la feutrine apparaît, puis le fil fait le tour */}
      <motion.path
        d={CADEAU.boite}
        fill={couleur}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: delai, duration: 0.4 }}
      />
      <Fil d={CADEAU.boite} delai={delai} />
      <Fil d={CADEAU.ruban} delai={delai + 0.4} />

      {/* Le couvercle et le nœud : soulevés et penchés quand le cadeau est ouvert */}
      <motion.g animate={ouvert ? { x: -10, y: -16, rotate: -16 } : { x: 0, y: 0, rotate: 0 }}>
        <motion.path
          d={CADEAU.couvercle}
          fill={couleur}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: delai + 0.2, duration: 0.4 }}
        />
        <Fil d={CADEAU.couvercle} delai={delai + 0.2} />
        <Fil d={CADEAU.rubanCouvercle} delai={delai + 0.4} />
        <Fil d={CADEAU.noeud} delai={delai + 0.6} />
      </motion.g>
    </svg>
  )
}
