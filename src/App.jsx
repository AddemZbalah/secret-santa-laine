import { useEffect, useState } from 'react'
import { AnimatePresence, MotionConfig, motion } from 'motion/react'
import Decor from './components/Decor'
import FilAriane from './components/FilAriane'
import { MotifLaine } from './components/Pelote'
import Accueil from './components/Accueil'
import Participants from './components/Participants'
import Tirage from './components/Tirage'
import { faireTirage } from './utils/tirage'

const CLE_STOCKAGE = 'secret-santa-laine'

// Relit la partie sauvegardée (bonus localStorage). Renvoie {} s'il n'y a rien.
function lireSauvegarde() {
  try {
    return JSON.parse(localStorage.getItem(CLE_STOCKAGE)) || {}
  } catch {
    return {}
  }
}

export default function App() {
  const [sauvegarde] = useState(lireSauvegarde)
  // 'accueil' | 'participants' | 'tirage'. Si la sauvegarde parle du tirage mais n'en contient pas
  // (données incomplètes), on repart de la saisie des participants.
  const [ecran, setEcran] = useState(
    sauvegarde.ecran === 'tirage' && !sauvegarde.tirage?.length ? 'participants' : sauvegarde.ecran || 'accueil',
  )
  const [participants, setParticipants] = useState(sauvegarde.participants || [])
  const [tirage, setTirage] = useState(sauvegarde.tirage || []) // [{ donneur, receveur }]
  const [vus, setVus] = useState(sauvegarde.vus || []) // prénoms de ceux qui ont ouvert leur cadeau
  const [numeroTirage, setNumeroTirage] = useState(0) // change à chaque tirage : les cadeaux se recousent

  // À chaque changement, on sauvegarde la partie dans le navigateur.
  useEffect(() => {
    localStorage.setItem(CLE_STOCKAGE, JSON.stringify({ ecran, participants, tirage, vus }))
  }, [ecran, participants, tirage, vus])

  function lancerTirage() {
    setTirage(faireTirage(participants))
    setVus([])
    setNumeroTirage(numeroTirage + 1)
    setEcran('tirage')
  }

  function marquerCommeVu(nom) {
    if (!vus.includes(nom)) setVus([...vus, nom])
  }

  function recommencer() {
    setParticipants([])
    setTirage([])
    setVus([])
    setEcran('accueil')
  }

  return (
    // reducedMotion="user" : les animations se calment si l'utilisateur l'a demandé dans son système.
    <MotionConfig reducedMotion="user">
      <Decor />
      <MotifLaine />
      {ecran !== 'accueil' && <FilAriane ecran={ecran} onAller={setEcran} />}

      <main>
        {/* mode="wait" : l'ancien écran disparaît avant que le nouveau arrive.
            onExitComplete : le nouvel écran commence en haut de la page. */}
        <AnimatePresence mode="wait" onExitComplete={() => window.scrollTo(0, 0)}>
          <motion.div
            key={ecran === 'tirage' ? `tirage-${numeroTirage}` : ecran}
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            transition={{ duration: 0.45 }}
          >
            {ecran === 'accueil' && <Accueil onCommencer={() => setEcran('participants')} />}

            {ecran === 'participants' && (
              <Participants participants={participants} setParticipants={setParticipants} onLancer={lancerTirage} />
            )}

            {ecran === 'tirage' && (
              <Tirage
                tirage={tirage}
                vus={vus}
                onVu={marquerCommeVu}
                onRefaire={lancerTirage}
                onModifier={() => setEcran('participants')}
                onRecommencer={recommencer}
              />
            )}
          </motion.div>
        </AnimatePresence>
      </main>
    </MotionConfig>
  )
}
