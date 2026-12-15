import { useEffect } from 'react'
import { animate } from 'motion/react'

// Défilement « aimanté » de l'histoire.
// L'histoire est découpée en étapes (des nombres entre 0 = début et 1 = fin), une par dessin.
// - Un seul geste (molette, glissement du doigt, flèche du clavier) suffit pour passer à l'étape suivante :
//   c'est nous qui faisons défiler la page, en douceur, jusqu'à la position exacte de cette étape.
//   Pendant ce défilement, le fil a le temps de finir tout le dessin.
// - Si on défile autrement (par exemple avec la barre de défilement), la page est « attirée »
//   vers l'étape la plus proche dès qu'on s'arrête : c'est l'effet aimant.
//
// section : la référence (useRef) de la grande section de l'histoire
// etapes : la liste des étapes, par exemple [0, 0.35, 0.59, 0.82, 1]
// calme : true si l'utilisateur a demandé moins d'animations (on saute directement à l'étape)
export default function useDefilementAimante(section, etapes, calme) {
  useEffect(() => {
    let animation = null // le défilement en cours (null = aucun)
    let dernierCoupDeMolette = 0 // l'heure du dernier événement de molette, en millisecondes
    let gesteDejaUtilise = false // ce geste de molette nous a déjà fait changer d'étape
    let departDuDoigt = null // la hauteur du doigt quand il s'est posé sur l'écran
    let minuteur = null

    // La position de la page (en pixels) qui correspond à une étape
    function positionDe(etape) {
      const debut = section.current.offsetTop
      const longueur = section.current.offsetHeight - window.innerHeight
      return debut + etape * longueur
    }

    // Le numéro de l'étape la plus proche de la position actuelle de la page
    function etapeLaPlusProche() {
      let meilleure = 0
      etapes.forEach((etape, i) => {
        const ecart = Math.abs(positionDe(etape) - window.scrollY)
        if (ecart < Math.abs(positionDe(etapes[meilleure]) - window.scrollY)) meilleure = i
      })
      return meilleure
    }

    // Fait défiler la page en douceur jusqu'à l'étape numéro i
    function allerA(i) {
      const numero = Math.min(etapes.length - 1, Math.max(0, i))
      const cible = positionDe(etapes[numero])
      const distance = Math.abs(cible - window.scrollY)
      if (distance < 2) return
      if (calme) {
        window.scrollTo({ top: cible, behavior: 'instant' })
        return
      }
      // Plus le morceau de l'histoire est long, plus on prend le temps (entre 1,4 et 2 secondes environ).
      // easeOut : ça démarre tout de suite à pleine vitesse, puis ça ralentit en arrivant (comme attiré par un aimant).
      const longueur = section.current.offsetHeight - window.innerHeight
      animation = animate(window.scrollY, cible, {
        duration: 0.9 + 3 * (distance / longueur),
        ease: 'easeOut',
        onUpdate: (y) => window.scrollTo({ top: y, behavior: 'instant' }),
        onComplete: () => (animation = null),
      })
    }

    // Molette ou pavé tactile : un seul geste envoie des dizaines d'événements.
    // On ne réagit qu'au premier ; un nouveau geste commence après 200 ms sans événement.
    function quandMolette(event) {
      if (event.ctrlKey) return // Ctrl + molette = zoom : on laisse faire le navigateur
      event.preventDefault() // on empêche le défilement normal : c'est nous qui défilons
      const maintenant = Date.now()
      if (maintenant - dernierCoupDeMolette > 200) gesteDejaUtilise = false
      dernierCoupDeMolette = maintenant
      if (gesteDejaUtilise || animation || Math.abs(event.deltaY) < 4) return
      gesteDejaUtilise = true
      allerA(etapeLaPlusProche() + Math.sign(event.deltaY))
    }

    // Écran tactile : dès que le doigt a glissé de 30 pixels, on part (sans attendre qu'il se lève)
    function quandDoigtSePose(event) {
      departDuDoigt = event.touches[0].clientY
    }
    function quandDoigtBouge(event) {
      if (event.touches.length !== 1) return // plusieurs doigts (zoom) : on laisse faire le navigateur
      event.preventDefault() // un seul doigt : pas de défilement normal
      if (departDuDoigt === null || animation) return // ce glissement a déjà servi, ou la page défile déjà
      const glissement = departDuDoigt - event.touches[0].clientY // > 0 : le doigt monte, on descend dans l'histoire
      if (Math.abs(glissement) > 30) {
        departDuDoigt = null // un glissement = une seule étape
        allerA(etapeLaPlusProche() + Math.sign(glissement))
      }
    }

    // Clavier : flèches, Page suivante / précédente, Espace, Début, Fin
    function quandTouche(event) {
      if (event.key === ' ' && event.target.closest('button, a, input')) return // Espace sur un bouton = clic
      let direction = 0
      if (['ArrowDown', 'PageDown', ' '].includes(event.key)) direction = 1
      if (['ArrowUp', 'PageUp'].includes(event.key)) direction = -1
      if (event.key === 'Home') direction = -etapes.length
      if (event.key === 'End') direction = etapes.length
      if (direction === 0) return
      event.preventDefault()
      if (!animation) allerA(etapeLaPlusProche() + direction)
    }

    // L'aimant : 250 ms après le dernier mouvement de la page, on va à l'étape la plus proche
    function quandLaPageDefile() {
      clearTimeout(minuteur)
      if (animation) return // c'est nous qui défilons : rien à corriger
      minuteur = setTimeout(() => {
        if (!animation) allerA(etapeLaPlusProche())
      }, 250)
    }

    // passive: false : sinon le navigateur interdit preventDefault() sur la molette et le doigt
    window.addEventListener('wheel', quandMolette, { passive: false })
    window.addEventListener('touchstart', quandDoigtSePose, { passive: true })
    window.addEventListener('touchmove', quandDoigtBouge, { passive: false })
    window.addEventListener('keydown', quandTouche)
    window.addEventListener('scroll', quandLaPageDefile)

    // Nettoyage quand on quitte l'accueil : on retire tous les écouteurs et on arrête le défilement
    return () => {
      window.removeEventListener('wheel', quandMolette)
      window.removeEventListener('touchstart', quandDoigtSePose)
      window.removeEventListener('touchmove', quandDoigtBouge)
      window.removeEventListener('keydown', quandTouche)
      window.removeEventListener('scroll', quandLaPageDefile)
      clearTimeout(minuteur)
      animation?.stop()
    }
  }, [section, etapes, calme])
}
