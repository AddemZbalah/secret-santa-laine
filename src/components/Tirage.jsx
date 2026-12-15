import { useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import Cadeau from './Cadeau'
import Revelation from './Revelation'
import Recapitulatif from './Recapitulatif'
import Modale from './Modale'
import { BouleDeLaine } from './Pelote'
import { couleurDe } from './Participants'

// Les 2 actions qui effacent quelque chose demandent une confirmation (dans une fenêtre animée)
const CONFIRMATIONS = {
  refaire: {
    titre: 'Refaire le tirage ?',
    texte: 'Chacun aura un nouveau secret. Les cadeaux déjà ouverts seront refermés.',
    bouton: 'Oui, refaire',
  },
  recommencer: {
    titre: 'Tout recommencer ?',
    texte: 'Tous les prénoms et le tirage seront effacés.',
    bouton: 'Oui, tout effacer',
  },
}

export default function Tirage({ tirage, vus, onVu, onRefaire, onModifier, onRecommencer }) {
  const [paireOuverte, setPaireOuverte] = useState(null) // { donneur, receveur, couleur } en cours de révélation
  const [recapOuvert, setRecapOuvert] = useState(false)
  const [confirmation, setConfirmation] = useState(null) // 'refaire', 'recommencer' ou null

  // L'utilisateur a confirmé : on lance l'action demandée
  function confirmer() {
    setConfirmation(null)
    if (confirmation === 'refaire') onRefaire()
    else onRecommencer()
  }

  function fermerRevelation(aEteVu) {
    if (aEteVu) onVu(paireOuverte.donneur)
    setPaireOuverte(null)
  }

  const progression = vus.length / tirage.length // entre 0 et 1
  const message =
    vus.length === tirage.length
      ? 'Tout le monde a ouvert son cadeau. Joyeux Noël !'
      : 'Chacun son tour : clique sur le cadeau à ton prénom. Les autres, fermez les yeux !'

  return (
    <section className="mx-auto max-w-5xl px-4 pt-24 pb-12">
      <div className="text-center">
        <h1 className="titre-lumineux text-5xl sm:text-6xl">À chacun son cadeau</h1>
        {/* aria-live : le lecteur d'écran annonce le nouveau message */}
        <p className="mx-auto mt-3 max-w-xl text-lg" aria-live="polite">
          {message}
        </p>

        {/* Progression : la pelote roule et déroule son fil à chaque cadeau ouvert */}
        <div className="mx-auto mt-6 max-w-md px-4">
          <div className="relative h-8">
            <div className="absolute top-1/2 right-0 left-0 -translate-y-1/2 border-t-[3px] border-dashed border-laine/40" />
            <motion.div
              className="absolute top-1/2 left-0 h-1 w-full origin-left -translate-y-1/2 rounded-full bg-laine"
              initial={{ scaleX: 0 }}
              animate={{ scaleX: progression }}
              transition={{ type: 'spring', bounce: 0.2, duration: 1 }}
            />
            <motion.svg
              viewBox="-24 -24 48 48"
              className="absolute top-0 h-8 w-8 -translate-x-1/2"
              initial={{ left: '0%', rotate: 0 }}
              animate={{ left: `${progression * 100}%`, rotate: progression * 720 }}
              transition={{ type: 'spring', bounce: 0.2, duration: 1 }}
              aria-hidden="true"
            >
              <BouleDeLaine />
            </motion.svg>
          </div>
          <p className="mt-1 font-bold">
            {vus.length} cadeau{vus.length > 1 ? 'x' : ''} ouvert{vus.length > 1 ? 's' : ''} sur {tirage.length}
          </p>
        </div>
      </div>

      {/* Les cadeaux se cousent l'un après l'autre (delai qui augmente), posés sur des étagères en feutrine.
          Pas d'espace entre les cases : leurs morceaux d'étagère se touchent et forment une seule étagère par ligne. */}
      <ul className="lignes-equilibrees mt-12 flex flex-wrap justify-center gap-y-10">
        {tirage.map((paire, i) => {
          const couleur = couleurDe(paire.donneur) // même couleur que son étiquette à l'écran précédent
          const ouvert = vus.includes(paire.donneur)
          return (
            <li key={paire.donneur} className="w-40 sm:w-48">
              <motion.button
                className="flex w-full flex-col items-center"
                onClick={() => setPaireOuverte({ ...paire, couleur })}
                aria-label={`${paire.donneur} : ${ouvert ? 'revoir mon secret' : 'ouvrir mon cadeau'}`}
                whileHover={{ y: -4 }}
                whileTap={{ scale: 0.95 }}
              >
                <Cadeau couleur={couleur} ouvert={ouvert} delai={0.3 + i * 0.25} className="-mb-3 w-28 sm:w-32" />
                <span className="etagere" />
                {/* L'étiquette pend sous l'étagère, au bout de sa ficelle */}
                <span className="ficelle" />
                <span
                  className="etiquette max-w-[90%] truncate px-4 py-1.5 text-lg font-bold text-creme"
                  style={{ '--fond': couleur }}
                >
                  {paire.donneur}
                </span>
                <span className="mt-1 text-sm font-bold text-creme/85">{ouvert ? 'Déjà ouvert' : 'À ouvrir'}</span>
              </motion.button>
            </li>
          )
        })}
      </ul>

      <div className="mt-12 flex flex-wrap items-center justify-center gap-4">
        <button className="bouton bouton-creme" onClick={() => setRecapOuvert(true)}>
          Voir le récapitulatif complet
        </button>
        <button className="bouton bouton-creme" onClick={() => setConfirmation('refaire')}>
          Refaire le tirage
        </button>
        <button className="bouton bouton-creme" onClick={onModifier}>
          Modifier les participants
        </button>
        <button
          className="min-h-11 px-2 font-bold text-creme underline underline-offset-4"
          onClick={() => setConfirmation('recommencer')}
        >
          Tout recommencer
        </button>
      </div>

      {/* AnimatePresence : permet l'animation de sortie des fenêtres */}
      <AnimatePresence>
        {paireOuverte && <Revelation key="revelation" {...paireOuverte} onFermer={fermerRevelation} />}
        {recapOuvert && <Recapitulatif key="recap" tirage={tirage} onFermer={() => setRecapOuvert(false)} />}
        {confirmation && (
          <Modale key="confirmation" titre="Confirmation" onFermer={() => setConfirmation(null)}>
            <h2 className="font-titre text-4xl font-bold text-rouge">{CONFIRMATIONS[confirmation].titre}</h2>
            <p className="mt-3 text-lg">{CONFIRMATIONS[confirmation].texte}</p>
            <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:justify-center">
              {/* Le bouton prudent a le focus : Entrée ne détruit rien par erreur */}
              <button autoFocus className="bouton bouton-creme" onClick={() => setConfirmation(null)}>
                Non, annuler
              </button>
              <button className="bouton" onClick={confirmer}>
                {CONFIRMATIONS[confirmation].bouton}
              </button>
            </div>
          </Modale>
        )}
      </AnimatePresence>
    </section>
  )
}
