import { useEffect } from 'react'
import { motion } from 'motion/react'

// Fenêtre par-dessus la page. Échap ou clic sur le fond sombre la ferme.
export default function Modale({ titre, onFermer, children }) {
  useEffect(() => {
    function quandToucheAppuyee(event) {
      if (event.key === 'Escape') onFermer()
    }
    window.addEventListener('keydown', quandToucheAppuyee)
    // Nettoyage : on retire l'écouteur quand la fenêtre disparaît.
    return () => window.removeEventListener('keydown', quandToucheAppuyee)
  }, [onFermer])

  return (
    <motion.div
      className="fixed inset-0 z-20 grid place-items-center overflow-y-auto bg-[#2a0806]/75 p-4 backdrop-blur-sm"
      onClick={onFermer}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
    >
      <motion.div
        role="dialog"
        aria-modal="true"
        aria-label={titre}
        className="carte w-full max-w-md p-7 text-center"
        // stopPropagation : un clic DANS la fenêtre ne doit pas la fermer
        onClick={(event) => event.stopPropagation()}
        initial={{ scale: 0.6, y: 40 }}
        animate={{ scale: 1, y: 0 }}
        exit={{ scale: 0.6, opacity: 0 }}
        transition={{ type: 'spring', bounce: 0.35 }}
      >
        {children}
      </motion.div>
    </motion.div>
  )
}
