import { useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import Pelote from './Pelote'
import { FIL_SAPIN } from '../dessins'

const MINIMUM = 3

// Couleurs de feutrine des étiquettes (tons doux, assez foncés pour bien lire le texte crème)
export const COULEURS_FEUTRE = ['#b8443a', '#4f7152', '#8a6420', '#4e6c8a', '#86506b']

// Couleur choisie à partir du prénom : elle ne change pas quand on supprime quelqu'un.
export function couleurDe(nom) {
  let somme = 0
  for (const lettre of nom) somme += lettre.charCodeAt(0)
  return COULEURS_FEUTRE[somme % COULEURS_FEUTRE.length]
}

export default function Participants({ participants, setParticipants, onLancer }) {
  const [nom, setNom] = useState('')
  const [erreur, setErreur] = useState('')

  // onSubmit : marche avec le bouton ET avec la touche Entrée.
  function ajouter(event) {
    event.preventDefault()
    const nomPropre = nom.trim()

    if (nomPropre === '') {
      setErreur('Le prénom est vide : écris au moins une lettre.')
      return
    }
    // Doublon sans tenir compte des majuscules : « Lucas » = « lucas »
    const existeDeja = participants.some((p) => p.toLowerCase() === nomPropre.toLowerCase())
    if (existeDeja) {
      setErreur(`${nomPropre} est déjà dans la liste.`)
      return
    }

    setParticipants([...participants, nomPropre])
    setNom('')
    setErreur('')
  }

  function supprimer(nomASupprimer) {
    setParticipants(participants.filter((p) => p !== nomASupprimer))
  }

  const manquants = MINIMUM - participants.length

  return (
    <section className="mx-auto flex min-h-svh max-w-2xl flex-col justify-center px-4 pt-24 pb-10">
      <div className="flex items-center justify-center gap-2">
        <svg viewBox="0 0 120 120" className="ombre-fil h-20 w-20 shrink-0 overflow-visible" aria-hidden="true">
          <Pelote chemin={FIL_SAPIN} duree={2.2} epaisseur={3.5} taille={0.4} />
        </svg>
        <h1 className="titre-lumineux text-5xl sm:text-6xl">Qui participe&nbsp;?</h1>
      </div>

      <motion.div
        className="carte mt-6 p-6 sm:p-9"
        initial={{ y: 40, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ delay: 0.2, type: 'spring', bounce: 0.3 }}
      >
        <form onSubmit={ajouter}>
          <label htmlFor="nom" className="font-bold">
            Prénom du participant
          </label>
          <div className="mt-1 flex flex-col gap-3 sm:flex-row">
            <input
              id="nom"
              value={nom}
              onChange={(e) => {
                setNom(e.target.value)
                setErreur('') // on efface l'erreur dès qu'on corrige
              }}
              maxLength={20}
              autoComplete="off"
              placeholder="ex : Léa"
              aria-invalid={erreur ? 'true' : 'false'}
              aria-describedby={erreur ? 'erreur-nom' : undefined}
              className="champ min-w-0 flex-1"
            />
            <button type="submit" className="bouton">
              Ajouter
            </button>
          </div>

          {/* key={erreur} : la petite secousse rejoue à chaque nouvelle erreur */}
          {erreur && (
            <motion.p
              id="erreur-nom"
              key={erreur}
              role="alert"
              className="mt-2 font-bold text-rouge"
              initial={{ x: 0 }}
              animate={{ x: [0, -8, 8, -8, 8, 0] }}
              transition={{ duration: 0.4 }}
            >
              {erreur}
            </motion.p>
          )}
        </form>

        {/* La guirlande : chaque prénom est une étiquette en feutrine accrochée à un fil.
            Elle arrive en se balançant ; quand on la retire, les autres glissent à sa place (layout). */}
        <ul className="guirlande lignes-equilibrees mt-7 flex flex-wrap justify-center gap-y-5">
          <AnimatePresence>
            {participants.map((p) => (
              <motion.li
                key={p}
                layout
                className="px-1.5"
                style={{ originY: 0 }}
                initial={{ rotate: -25, opacity: 0 }}
                animate={{ rotate: 0, opacity: 1 }}
                exit={{ scale: 0, opacity: 0, transition: { duration: 0.2 } }}
                transition={{ type: 'spring', bounce: 0.6 }}
              >
                <div className="ficelle" />
                <div
                  className="etiquette flex items-center gap-1 py-1 pr-1 pl-4 font-bold text-creme"
                  style={{ '--fond': couleurDe(p) }}
                >
                  <span className="max-w-[9rem] truncate">{p}</span>
                  <button
                    onClick={() => supprimer(p)}
                    aria-label={`Retirer ${p}`}
                    className="grid h-10 w-10 place-items-center rounded-full text-2xl leading-none transition hover:bg-black/20"
                  >
                    ×
                  </button>
                </div>
              </motion.li>
            ))}
          </AnimatePresence>
        </ul>
        {participants.length === 0 && (
          <p className="text-center text-brun/70">Aucun prénom accroché pour l'instant.</p>
        )}

        <div className="mt-7 flex flex-col items-center gap-3 border-t-2 border-dashed border-[#e2cdb0] pt-6">
          <p className="font-bold">
            {manquants > 0
              ? `Encore ${manquants} prénom${manquants > 1 ? 's' : ''} à ajouter (minimum ${MINIMUM}).`
              : `${participants.length} participants prêts !`}
          </p>
          <button className="bouton text-xl" onClick={onLancer} disabled={manquants > 0}>
            Lancer le tirage
          </button>
        </div>
      </motion.div>
    </section>
  )
}
