import { useState } from 'react'
import { motion } from 'motion/react'
import Modale from './Modale'
import Cadeau from './Cadeau'

// 10 petits points dorés répartis en cercle autour du cadeau
const ETINCELLES = Array.from({ length: 10 }, (_, i) => {
  const angle = (i / 10) * 2 * Math.PI
  return { x: Math.cos(angle) * 120, y: Math.sin(angle) * 80 - 20 }
})

// Révélation anti-spoiler en 2 temps :
// 1. « C'est bien toi ? » (les autres ferment les yeux)
// 2. le couvercle se soulève et une étiquette sort du cadeau avec le prénom.
export default function Revelation({ donneur, receveur, couleur, onFermer }) {
  const [revele, setRevele] = useState(false)

  // On prévient le parent si le secret a été vu (pour marquer le cadeau comme ouvert).
  function fermer() {
    onFermer(revele)
  }

  return (
    <Modale titre={`Le cadeau de ${donneur}`} onFermer={fermer}>
      {!revele ? (
        <>
          <Cadeau couleur={couleur} className="mx-auto w-32" />
          <h2 className="mt-3 font-titre text-4xl font-bold">
            C'est bien toi, <span className="text-rouge">{donneur}</span>&nbsp;?
          </h2>
          <p className="mt-2">Les autres, fermez les yeux&nbsp;! Seul {donneur} regarde l'écran.</p>
          <div className="mt-6 flex flex-col items-center gap-3">
            <button autoFocus className="bouton" onClick={() => setRevele(true)}>
              Oui, j'ouvre mon cadeau
            </button>
            <button className="min-h-11 font-bold underline underline-offset-4" onClick={fermer}>
              Non, ce n'est pas moi
            </button>
          </div>
        </>
      ) : (
        <>
          <div className="relative mx-auto mt-44 w-36">
            {ETINCELLES.map((e, i) => (
              <motion.span
                key={i}
                aria-hidden="true"
                className="absolute top-1/3 left-1/2 h-2.5 w-2.5 rounded-full bg-or"
                initial={{ x: 0, y: 0, scale: 0 }}
                animate={{ x: e.x, y: e.y, scale: [0, 1.4, 0] }}
                transition={{ delay: 0.4, duration: 1.1, ease: 'easeOut' }}
              />
            ))}
            {/* La boîte tremble, puis s'ouvre */}
            <motion.div animate={{ rotate: [0, -6, 6, -6, 6, 0] }} transition={{ duration: 0.5 }}>
              <Cadeau couleur={couleur} ouvert />
            </motion.div>
            {/* L'étiquette sort du cadeau en se balançant au bout de sa ficelle */}
            <motion.div
              className="absolute bottom-full left-1/2 w-60"
              style={{ x: '-50%', originY: 1 }}
              initial={{ y: 60, opacity: 0, scale: 0.4 }}
              animate={{ y: 0, opacity: 1, scale: 1, rotate: [0, -6, 4, 0] }}
              transition={{ delay: 0.5, type: 'spring', bounce: 0.45, rotate: { delay: 0.9, duration: 1.2 } }}
            >
              <div className="etiquette bg-brun px-4 py-3 text-creme">
                <p className="font-bold">Tu offres un cadeau à…</p>
                <p className="font-titre text-5xl font-bold break-words">{receveur}</p>
              </div>
              <div className="ficelle" />
            </motion.div>
          </div>
          <p className="mt-6">Retiens bien ce prénom, puis referme avant de passer l'appareil.</p>
          <button autoFocus className="bouton mt-4" onClick={fermer}>
            C'est noté, je referme
          </button>
        </>
      )}
    </Modale>
  )
}
