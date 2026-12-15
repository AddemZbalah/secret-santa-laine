import { motion } from 'motion/react'
import { BouleDeLaine } from './Pelote'

const ETAPES = [
  { ecran: 'accueil', nom: 'Accueil' },
  { ecran: 'participants', nom: 'Participants' },
  { ecran: 'tirage', nom: 'Tirage' },
]

// Le « fil d'Ariane » : les 3 étapes du site reliées par un fil de laine.
// La pelote se pose sur l'étape en cours ; layoutId lui permet de glisser d'une étape à l'autre.
export default function FilAriane({ ecran }) {
  return (
    <nav aria-label="Étapes" className="absolute top-4 left-1/2 z-10 -translate-x-1/2">
      {/* Le fil qui relie les étapes (il se place par rapport à la nav, qui est en « absolute ») */}
      <div className="absolute top-4 right-8 left-8 border-t-[3px] border-dashed border-laine/60" />
      <ol className="relative flex gap-8 sm:gap-14">
        {ETAPES.map((etape) => (
          <li
            key={etape.ecran}
            className="relative flex flex-col items-center"
            aria-current={etape.ecran === ecran ? 'step' : undefined}
          >
            <div className="grid h-8 w-8 place-items-center">
              {etape.ecran === ecran ? (
                <motion.svg layoutId="pelote-ariane" viewBox="-24 -24 48 48" className="h-8 w-8">
                  <BouleDeLaine />
                </motion.svg>
              ) : (
                <span className="h-3 w-3 rounded-full bg-laine" />
              )}
            </div>
            <span className="mt-1 text-xs font-bold tracking-wide text-creme/90 uppercase">{etape.nom}</span>
          </li>
        ))}
      </ol>
    </nav>
  )
}
