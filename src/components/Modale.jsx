import { useEffect, useRef, useState } from 'react'
import { motion } from 'motion/react'

// Fenêtre par-dessus la page. Échap ou clic sur le fond sombre la ferme.
// Accessibilité : la touche Tab reste dans la fenêtre (« piège à focus »), et à la fermeture
// le focus revient sur l'élément qui l'avait ouverte (par exemple le cadeau cliqué).
export default function Modale({ titre, onFermer, children }) {
  const fenetre = useRef(null)

  // L'élément qui avait le focus avant l'ouverture (lu pendant le premier rendu, avant que autoFocus
  // ne déplace le focus dans la fenêtre). On le lui rend quand la fenêtre disparaît.
  const [elementAvant] = useState(() => document.activeElement)
  useEffect(() => () => elementAvant?.focus(), [elementAvant])

  useEffect(() => {
    function quandToucheAppuyee(event) {
      if (event.key === 'Escape') onFermer()

      // Piège à focus : depuis le dernier bouton, Tab revient au premier (et Maj + Tab fait l'inverse)
      if (event.key === 'Tab') {
        const elements = fenetre.current.querySelectorAll('button, a[href], input')
        const premier = elements[0]
        const dernier = elements[elements.length - 1]
        if (!fenetre.current.contains(document.activeElement)) {
          event.preventDefault() // le focus était sorti de la fenêtre : on le ramène dedans
          premier.focus()
        } else if (event.shiftKey && document.activeElement === premier) {
          event.preventDefault()
          dernier.focus()
        } else if (!event.shiftKey && document.activeElement === dernier) {
          event.preventDefault()
          premier.focus()
        }
      }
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
        ref={fenetre}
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
