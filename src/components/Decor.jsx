import { DRAPE } from '../dessins'

// Un morceau de tissu vert qui pend, avec sa couture rouge (SVG).
function Drape({ className }) {
  return (
    <svg viewBox="0 0 400 260" className={`drape absolute top-0 ombre-fil ${className}`}>
      <path d={DRAPE.tissu} fill="var(--color-sapin)" />
      <path
        d={DRAPE.couture}
        fill="none"
        stroke="var(--color-rouge)"
        strokeWidth="3"
        strokeDasharray="7 7"
        strokeLinecap="round"
      />
    </svg>
  )
}

// 24 paillettes placées « au hasard », mais toujours au même endroit (petite formule avec des modulos).
const PAILLETTES = Array.from({ length: 24 }, (_, i) => ({
  x: (i * 41) % 100,
  y: 20 + ((i * 67) % 80),
  taille: 6 + (i % 4) * 4,
  delai: (i % 7) * 1.3,
}))

// Fond commun à tous les écrans : feutrine rouge, lumière dorée, paillettes et deux tissus verts.
export default function Decor() {
  return (
    <div className="fond-feutre fixed inset-0 -z-10 overflow-hidden" aria-hidden="true">
      {PAILLETTES.map((p, i) => (
        <span
          key={i}
          className="paillette"
          style={{ left: `${p.x}%`, top: `${p.y}%`, width: p.taille, height: p.taille, animationDelay: `${p.delai}s` }}
        />
      ))}
      <Drape className="left-0 w-[46vw] max-w-[430px]" />
      {/* Le même tissu, retourné comme dans un miroir (-scale-x-100) pour le coin droit */}
      <div className="absolute top-0 right-0 w-[34vw] max-w-[320px] -scale-x-100">
        <Drape className="left-0 w-full" />
      </div>
    </div>
  )
}
