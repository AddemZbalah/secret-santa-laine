import { useState } from 'react'
import { motion } from 'motion/react'
import Modale from './Modale'

// Remet les paires dans l'ordre de la ronde : Léa offre à Hugo, Hugo offre à Inès...
// (le tirage forme une seule boucle : en suivant le fil, on revient au premier prénom)
function ordreDeLaRonde(tirage) {
  const ronde = [tirage[0]]
  while (ronde.length < tirage.length) {
    const dernier = ronde[ronde.length - 1]
    ronde.push(tirage.find((paire) => paire.donneur === dernier.receveur))
  }
  return ronde
}

// Vue organisateur, protégée par une confirmation pour éviter les spoilers.
export default function Recapitulatif({ tirage, onFermer }) {
  const [confirme, setConfirme] = useState(false)

  if (!confirme) {
    return (
      <Modale titre="Confirmation" onFermer={onFermer}>
        <h2 className="font-titre text-5xl font-bold text-rouge">Êtes-vous sûr&nbsp;?</h2>
        <p className="mt-3 text-lg">Attention aux spoilers&nbsp;! Tous les secrets vont s'afficher d'un coup.</p>
        <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:justify-center">
          <button autoFocus className="bouton bouton-creme" onClick={onFermer}>
            Non, retour
          </button>
          <button className="bouton" onClick={() => setConfirme(true)}>
            Oui, afficher
          </button>
        </div>
      </Modale>
    )
  }

  return (
    <Modale titre="Récapitulatif complet" onFermer={onFermer}>
      <h2 className="font-titre text-4xl font-bold">Le fil du tirage</h2>
      <p className="mt-1 text-brun/75">Suis le fil : chacun offre un cadeau au prénom suivant.</p>
      {/* Un fil rouge vertical relie les prénoms (bordure en pointillés à gauche de la liste) */}
      <ul className="mt-5 ml-3 space-y-3 border-l-4 border-dotted border-rouge pl-5 text-left">
        {ordreDeLaRonde(tirage).map((paire, i) => (
          <motion.li
            key={paire.donneur}
            className="text-lg"
            initial={{ x: -20, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            transition={{ delay: i * 0.07 }}
          >
            <strong>{paire.donneur}</strong> <span className="text-brun/75">offre à</span>{' '}
            <strong className="text-rouge">{paire.receveur}</strong>
          </motion.li>
        ))}
      </ul>
      <button autoFocus className="bouton mt-7" onClick={onFermer}>
        Fermer
      </button>
    </Modale>
  )
}
