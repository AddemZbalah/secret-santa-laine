import { motion } from 'motion/react'
import { BouleDeLaine } from './Pelote'

const ETAPES = [
  { ecran: 'accueil', nom: 'Accueil' },
  { ecran: 'participants', nom: 'Participants' },
  { ecran: 'tirage', nom: 'Tirage' },
]

// Le « fil d'Ariane » : les 3 étapes du site reliées par un fil de laine.
// La pelote se pose sur l'étape en cours ; layoutId lui permet de glisser d'une étape à l'autre.
// On peut cliquer sur une étape déjà passée pour y revenir (mais pas sauter en avant :
// pour aller au tirage, il faut passer par le bouton « Lancer le tirage »).
export default function FilAriane({ ecran, onAller }) {
  const numeroActuel = ETAPES.findIndex((etape) => etape.ecran === ecran)

  return (
    <nav aria-label="Étapes" className="absolute top-4 left-1/2 z-10 -translate-x-1/2">
      {/* Le fil qui relie les étapes (il se place par rapport à la nav, qui est en « absolute ») */}
      <div className="absolute top-4 right-8 left-8 border-t-[3px] border-dashed border-laine/60" />
      <ol className="relative flex gap-8 sm:gap-14">
        {ETAPES.map((etape, i) => {
          const actuelle = i === numeroActuel
          const contenu = (
            <>
              <span className="grid h-8 w-8 place-items-center">
                {actuelle ? (
                  <motion.svg layoutId="pelote-ariane" viewBox="-24 -24 48 48" className="h-8 w-8">
                    <BouleDeLaine />
                  </motion.svg>
                ) : (
                  <span className="h-3 w-3 rounded-full bg-laine" />
                )}
              </span>
              <span className="mt-1 text-xs font-bold tracking-wide text-creme/90 uppercase">{etape.nom}</span>
            </>
          )
          return (
            <li key={etape.ecran} aria-current={actuelle ? 'step' : undefined}>
              {i < numeroActuel ? (
                // Étape déjà passée : un bouton pour y revenir
                <button
                  className="flex min-h-11 flex-col items-center rounded-lg transition hover:scale-110"
                  onClick={() => onAller(etape.ecran)}
                >
                  {contenu}
                </button>
              ) : (
                <div className="flex min-h-11 flex-col items-center">{contenu}</div>
              )}
            </li>
          )
        })}
      </ol>
    </nav>
  )
}
