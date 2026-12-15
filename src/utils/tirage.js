// Mélange une liste au hasard (algorithme de Fisher-Yates).
export function melanger(liste) {
  const copie = [...liste]
  for (let i = copie.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[copie[i], copie[j]] = [copie[j], copie[i]]
  }
  return copie
}

// Tirage au sort : on mélange les noms, puis chacun offre un cadeau au suivant.
// Le dernier offre au premier, comme une ronde.
// Avec au moins 3 personnes, personne ne peut tomber sur lui-même.
export function faireTirage(participants) {
  const ordre = melanger(participants)
  const paires = ordre.map((nom, i) => ({
    donneur: nom,
    receveur: ordre[(i + 1) % ordre.length],
  }))
  // On remet les paires dans l'ordre de saisie : sinon l'ordre d'affichage des cadeaux
  // trahirait le tirage (chacun offrirait au suivant de la liste).
  return participants.map((nom) => paires.find((paire) => paire.donneur === nom))
}
