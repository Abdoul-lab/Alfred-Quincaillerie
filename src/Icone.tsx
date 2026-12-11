// Petites icônes au trait (24×24), sans dépendance.
const CHEMINS: Record<string, string> = {
  tableau: 'M3 13h8V3H3v10zm0 8h8v-6H3v6zm10 0h8V11h-8v10zm0-18v6h8V3h-8z',
  vente: 'M6 6h15l-1.5 9h-12L6 6zm0 0L5 3H2m6 18a1 1 0 100-2 1 1 0 000 2zm10 0a1 1 0 100-2 1 1 0 000 2z',
  reception: 'M3 7l9-4 9 4v10l-9 4-9-4V7zm0 0l9 4 9-4M12 11v10',
  stock: 'M4 4h16v4H4V4zm1 4v12h14V8M9 12h6',
  cloture: 'M3 6h18v12H3V6zm0 4h18M7 15h3',
  journal: 'M6 3h12v18H6V3zm3 5h6M9 12h6M9 16h4',
  argent: 'M3 7h18v10H3V7zm9 7a2 2 0 100-4 2 2 0 000 4z',
  credit: 'M12 3v18M17 7H9.5a2.5 2.5 0 000 5h5a2.5 2.5 0 010 5H6',
  alerte: 'M12 4l9 16H3l9-16zm0 6v4m0 3v.5',
  ventes: 'M4 19V9m6 10V5m6 14v-7m4 7H2',
  recherche: 'M11 18a7 7 0 100-14 7 7 0 000 14zm5-2l4 4',
  utilisateur: 'M12 12a4 4 0 100-8 4 4 0 000 8zm-7 9a7 7 0 0114 0',
}

export default function Icone({ nom, taille = 20 }: { nom: string; taille?: number }) {
  return (
    <svg width={taille} height={taille} viewBox="0 0 24 24" fill="none" stroke="currentColor"
      strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={CHEMINS[nom]} />
    </svg>
  )
}
