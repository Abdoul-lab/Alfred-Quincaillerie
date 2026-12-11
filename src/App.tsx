import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import Icone from './Icone'
import {
  ARTICLES, CLIENTS, COMPTES_CAISSE, ECRANS, LIBELLE_ROLE, MOUVEMENTS, MOYENS_PAIEMENT, UTILISATEURS,
  fcfa, qte,
  type Article, type Ecran, type NiveauPrix, type TypeMouvement, type Utilisateur,
} from './data'

const SEUIL_REMISE = 5 // % au-delà duquel le gérant doit valider

const lireEcran = (): Ecran | null => {
  const h = window.location.hash.replace('#', '') as Ecran
  return ECRANS.some((e) => e.id === h) ? h : null
}

const lireUtilisateur = (): Utilisateur => {
  const r = new URLSearchParams(window.location.search).get('role')
  return UTILISATEURS.find((u) => u.role === r) ?? UTILISATEURS[1]
}

/** Cellule de tableau qui garde son intitulé quand le tableau devient une liste de cartes sur mobile. */
function C({ l, children, className }: { l: string; children?: ReactNode; className?: string }) {
  return <td data-label={l} className={className}>{children}</td>
}

export default function App() {
  const [utilisateur, setUtilisateur] = useState<Utilisateur>(lireUtilisateur)
  const ecransPermis = ECRANS.filter((e) => e.roles.includes(utilisateur.role))
  const [ecran, setEcranEtat] = useState<Ecran>(() => lireEcran() ?? 'tableau')
  const [message, setMessage] = useState<string | null>(null)

  const setEcran = (e: Ecran) => {
    setEcranEtat(e)
    if (window.location.hash !== `#${e}`) window.history.pushState(null, '', `#${e}`)
    window.scrollTo({ top: 0 })
  }

  useEffect(() => {
    const surRetour = () => { const e = lireEcran(); if (e) setEcranEtat(e) }
    window.addEventListener('popstate', surRetour)
    return () => window.removeEventListener('popstate', surRetour)
  }, [])

  useEffect(() => {
    if (!ecransPermis.some((e) => e.id === ecran)) setEcran(ecransPermis[0].id)
  }, [utilisateur]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!message) return
    const t = setTimeout(() => setMessage(null), 4000)
    return () => clearTimeout(t)
  }, [message])

  const estGerant = utilisateur.role === 'gerant'
  const initiales = utilisateur.nom.replace('M. ', '').slice(0, 1)

  const choixUtilisateur = (
    <select
      aria-label="Connecté en tant que"
      value={utilisateur.nom}
      onChange={(e) => setUtilisateur(UTILISATEURS.find((u) => u.nom === e.target.value)!)}
    >
      {UTILISATEURS.map((u) => (
        <option key={u.nom} value={u.nom}>{u.nom} ({LIBELLE_ROLE[u.role]})</option>
      ))}
    </select>
  )

  return (
    <div className="app">
      <aside className="menu">
        <div className="marque">
          <div className="logo">A</div>
          <div>
            <strong>Quincaillerie Alfred</strong>
            <span>Abidjan · Caisse 1</span>
          </div>
        </div>

        <label className="connecte">
          <span>Connecté en tant que</span>
          <div className="profil">
            <span className="avatar">{initiales}</span>
            {choixUtilisateur}
          </div>
        </label>

        <nav>
          {ecransPermis.map((e) => (
            <button key={e.id} className={e.id === ecran ? 'actif' : ''} onClick={() => setEcran(e.id)}>
              <Icone nom={e.id} />
              {e.libelle}
            </button>
          ))}
        </nav>

        <p className="note">
          Maquette, données d'exemple. Le menu change selon le rôle. Tout mouvement est daté, signé et non effaçable.
        </p>
      </aside>

      <header className="barre-mobile">
        <div className="marque">
          <div className="logo">A</div>
          <strong>Alfred</strong>
        </div>
        <div className="profil">
          <span className="avatar">{initiales}</span>
          {choixUtilisateur}
        </div>
      </header>

      <main key={ecran}>
        {ecran === 'tableau' && <TableauDeBord />}
        {ecran === 'vente' && <Vente utilisateur={utilisateur} notifier={setMessage} />}
        {ecran === 'reception' && <Reception utilisateur={utilisateur} notifier={setMessage} />}
        {ecran === 'stock' && <Stock estGerant={estGerant} peutCompter={utilisateur.role !== 'vendeur' && utilisateur.role !== 'proprietaire'} notifier={setMessage} />}
        {ecran === 'cloture' && <Cloture utilisateur={utilisateur} notifier={setMessage} />}
        {ecran === 'journal' && <Journal />}
      </main>

      <nav className="onglets" style={{ gridTemplateColumns: `repeat(${ecransPermis.length}, 1fr)` }}>
        {ecransPermis.map((e) => (
          <button key={e.id} className={e.id === ecran ? 'actif' : ''} onClick={() => setEcran(e.id)}>
            <Icone nom={e.id} taille={22} />
            <span>{e.court}</span>
          </button>
        ))}
      </nav>

      {message && <div className="toast" role="status">{message}</div>}
    </div>
  )
}

/* ---------- Tableau de bord ---------- */

const CLASSE_TYPE: Record<TypeMouvement, string> = {
  Vente: 'bleu', Crédit: 'jaune', Réception: 'vert', Perte: 'rouge', Caisse: 'gris', Dépense: 'gris', Annulation: 'violet',
}

function Badge({ type }: { type: TypeMouvement }) {
  return <span className={`badge ${CLASSE_TYPE[type]}`}>{type}</span>
}

function Kpi({ icone, ton, titre, valeur, detail }: { icone: string; ton: string; titre: string; valeur: string; detail: string }) {
  return (
    <div className={`kpi ${ton}`}>
      <div className="kpi-tete">
        <span>{titre}</span>
        <span className="pastille"><Icone nom={icone} taille={18} /></span>
      </div>
      <strong>{valeur}</strong>
      <small>{detail}</small>
    </div>
  )
}

function TableauDeBord() {
  const stockBas = ARTICLES.filter((a) => a.stock < a.min)
  return (
    <>
      <p className="surtitre">Jeudi 10 décembre</p>
      <h1>Aujourd'hui</h1>
      <p className="sous-titre">Tout ce qui est entré et sorti depuis l'ouverture.</p>

      <div className="cartes-kpi">
        <Kpi icone="ventes" ton="t-bleu" titre="Ventes du jour" valeur={fcfa(483500)} detail="23 tickets" />
        <Kpi icone="argent" ton="t-vert" titre="Encaissé" valeur={fcfa(408500)} detail="Espèces 264 000 · Mobile Money 144 500" />
        <Kpi icone="credit" ton="t-orange" titre="Crédits accordés" valeur={fcfa(75000)} detail="2 clients" />
        <Kpi icone="alerte" ton="t-rouge" titre="Alertes stock bas" valeur={`${stockBas.length} articles`} detail={stockBas.map((a) => a.nom).join(', ')} />
      </div>

      <h2>Derniers mouvements</h2>
      <div className="tableau cartes-mobile">
        <table>
          <thead>
            <tr><th>Heure</th><th>Type</th><th>Détail</th><th className="num">Montant</th><th>Par</th></tr>
          </thead>
          <tbody>
            {MOUVEMENTS.slice(0, 6).map((m) => (
              <tr key={m.piece}>
                <C l="Heure" className="m-meta">{m.heure}</C>
                <C l="Type" className="m-badge"><Badge type={m.type} /></C>
                <C l="Détail" className="m-titre"><span className="piece">{m.piece}</span> {m.detail}</C>
                <C l="Montant" className="num m-montant">{m.montant}</C>
                <C l="Par" className="m-meta">{m.par}</C>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  )
}

/* ---------- Vente ---------- */

type Ligne = { article: Article; quantite: number }

const LIBELLE_NIVEAU: Record<NiveauPrix, string> = { detail: 'Détail', demiGros: 'Demi-gros', gros: 'Gros' }

function Vente({ utilisateur, notifier }: { utilisateur: Utilisateur; notifier: (m: string) => void }) {
  const [recherche, setRecherche] = useState('')
  const [lignes, setLignes] = useState<Ligne[]>([{ article: ARTICLES[0], quantite: 2 }])
  const [niveau, setNiveau] = useState<NiveauPrix>('detail')
  const [clientId, setClientId] = useState('comptoir')
  const [paiement, setPaiement] = useState<string>('Espèces')
  const [remise, setRemise] = useState(0)
  const [numero, setNumero] = useState(232)

  const articles = ARTICLES.filter((a) => a.nom.toLowerCase().includes(recherche.toLowerCase()))
  const client = CLIENTS.find((c) => c.id === clientId)!
  const sousTotal = lignes.reduce((s, l) => s + l.article.prix[niveau] * l.quantite, 0)
  const montantRemise = Math.round((sousTotal * remise) / 100)
  const total = sousTotal - montantRemise

  const estGerant = utilisateur.role === 'gerant'
  const credit = paiement === 'Crédit client'
  const creditSansClient = credit && clientId === 'comptoir'
  const depassePlafond = credit && !creditSansClient && client.du + total > client.plafond
  const besoinValidation = !estGerant && (credit || remise > SEUIL_REMISE)
  const vendeur = utilisateur.role === 'vendeur'

  const ajouter = (a: Article) =>
    setLignes((ls) => {
      const existe = ls.find((l) => l.article.id === a.id)
      if (existe) return ls.map((l) => (l.article.id === a.id ? { ...l, quantite: l.quantite + a.pas } : l))
      return [...ls, { article: a, quantite: a.pas }]
    })

  const changer = (id: string, sens: 1 | -1) =>
    setLignes((ls) =>
      ls
        .map((l) => (l.article.id === id ? { ...l, quantite: Math.min(l.article.stock, l.quantite + sens * l.article.pas) } : l))
        .filter((l) => l.quantite > 0),
    )

  const valider = () => {
    const piece = credit ? `F-0${numero - 119}` : `T-000${numero}`
    if (besoinValidation) notifier(`${piece} envoyé au gérant pour validation (${credit ? 'crédit' : 'remise'}).`)
    else if (vendeur) notifier(`Ticket T-000${numero} envoyé en caisse pour encaissement.`)
    else notifier(`${piece} validé et imprimé · ${fcfa(total)} · ${paiement}.`)
    setLignes([])
    setRemise(0)
    setNumero((n) => n + 1)
  }

  const bloque = lignes.length === 0 || creditSansClient || depassePlafond
  const refTicket = useRef<HTMLElement>(null)
  const [ticketVisible, setTicketVisible] = useState(false)
  useEffect(() => {
    const el = refTicket.current
    if (!el) return
    const obs = new IntersectionObserver(([e]) => setTicketVisible(e.isIntersecting), { threshold: 0.15 })
    obs.observe(el)
    return () => obs.disconnect()
  }, [])
  const dansTicket = (id: string) => lignes.find((l) => l.article.id === id)?.quantite ?? 0
  const libelleBouton = besoinValidation ? 'Envoyer au gérant pour validation' : vendeur ? 'Envoyer le ticket en caisse' : 'Valider et imprimer le ticket'

  return (
    <>
      <h1>Nouvelle vente</h1>
      <div className="vente-grille">
      <div>
      <label className="champ recherche">
        <span>Rechercher un article ou scanner un code</span>
        <Icone nom="recherche" />
        <input type="search" placeholder="ex. ciment, vis, câble…" value={recherche} onChange={(e) => setRecherche(e.target.value)} />
      </label>

      <div className="segment">
        {(Object.keys(LIBELLE_NIVEAU) as NiveauPrix[]).map((n) => (
          <button key={n} className={n === niveau ? 'actif' : ''} onClick={() => setNiveau(n)}>
            Prix {LIBELLE_NIVEAU[n].toLowerCase()}
          </button>
        ))}
      </div>

      <div className="grille-articles">
        {articles.map((a) => (
          <button key={a.id} className="carte-article" onClick={() => ajouter(a)}>
            <strong>{a.nom}</strong>
            <span className="prix">{fcfa(a.prix[niveau])} <small>/ {a.unite}</small></span>
            <span className={`stock ${a.stock < a.min ? 'rouge-texte' : 'vert-texte'}`}>
              <i style={{ width: `${Math.min(100, (a.stock / (a.min * 2)) * 100)}%` }} />
              {qte(a.stock)} {a.unitePluriel} en stock
            </span>
            {dansTicket(a.id) > 0 && <span className="compteur">{qte(dansTicket(a.id))}</span>}
          </button>
        ))}
        {articles.length === 0 && <p className="vide">Aucun article ne correspond à « {recherche} ».</p>}
      </div>
      </div>

      <section className="ticket" ref={refTicket}>
        <div className="ticket-entete">
          <h2>{credit ? `Facture à crédit F-0${numero - 119}` : `Ticket T-000${numero}`}</h2>
          <select value={clientId} onChange={(e) => setClientId(e.target.value)}>
            {CLIENTS.map((c) => <option key={c.id} value={c.id}>{c.nom}</option>)}
          </select>
        </div>

        {lignes.length === 0 && <p className="vide">Touchez un article pour l'ajouter au ticket.</p>}
        {lignes.map((l) => (
          <div className="ligne" key={l.article.id}>
            <span>{l.article.nom}<small>{fcfa(l.article.prix[niveau])} / {l.article.unite}</small></span>
            <div className="quantite">
              <button onClick={() => changer(l.article.id, -1)} aria-label="Retirer">−</button>
              <span>{qte(l.quantite)}</span>
              <button onClick={() => changer(l.article.id, 1)} aria-label="Ajouter">+</button>
            </div>
            <strong>{fcfa(l.article.prix[niveau] * l.quantite)}</strong>
          </div>
        ))}

        <div className="ligne remise">
          <span>Remise</span>
          <div className="quantite">
            <input type="number" min={0} max={30} value={remise} onChange={(e) => setRemise(Math.max(0, Math.min(30, Number(e.target.value))))} />
            <span>%</span>
          </div>
          <span>{montantRemise ? fcfa(-montantRemise) : '—'}</span>
        </div>

        <div className="total">
          <span>Total</span>
          <strong>{fcfa(total)}</strong>
        </div>

        <span className="etiquette">Moyen de paiement</span>
        <div className="pilules">
          {MOYENS_PAIEMENT.map((p) => (
            <button key={p} className={p === paiement ? 'actif' : ''} onClick={() => setPaiement(p)}>{p}</button>
          ))}
        </div>

        {creditSansClient && <p className="alerte">Choisissez le client à qui accorder le crédit.</p>}
        {credit && !creditSansClient && (
          <p className={depassePlafond ? 'alerte' : 'info'}>
            {client.nom} doit déjà {fcfa(client.du)} sur un plafond de {fcfa(client.plafond)}.
            {depassePlafond ? ' Ce crédit dépasse le plafond.' : ''}
          </p>
        )}
        {remise > SEUIL_REMISE && !estGerant && (
          <p className="info">Remise au-delà de {SEUIL_REMISE} % : le gérant doit la valider.</p>
        )}

        <button className="principal large" disabled={bloque} onClick={valider}>
          {libelleBouton}
        </button>
      </section>
      </div>

      {lignes.length > 0 && !ticketVisible && (
        <div className="barre-total">
          <div>
            <small>{lignes.length} article{lignes.length > 1 ? 's' : ''} · {paiement}</small>
            <strong>{fcfa(total)}</strong>
          </div>
          <button className="principal" onClick={() => refTicket.current?.scrollIntoView({ behavior: 'smooth' })}>
            Voir le ticket
          </button>
        </div>
      )}
    </>
  )
}

/* ---------- Réception ---------- */

const LIGNES_RECEPTION = [
  { article: 'Ciment CPJ 45, sac 50 kg', commande: 100, prix: 4600 },
  { article: 'Fer à béton 10 mm, barre 12 m', commande: 50, prix: 3900 },
  { article: 'Pointes 70 mm, carton 25 kg', commande: 5, prix: 21000 },
]

function Reception({ utilisateur, notifier }: { utilisateur: Utilisateur; notifier: (m: string) => void }) {
  const [recus, setRecus] = useState([100, 48, 5])
  const total = LIGNES_RECEPTION.reduce((s, l, i) => s + l.prix * recus[i], 0)
  const ecarts = LIGNES_RECEPTION.map((l, i) => ({ ...l, ecart: recus[i] - l.commande })).filter((l) => l.ecart !== 0)

  return (
    <>
      <h1>Réception fournisseur BR-0046</h1>
      <p className="sous-titre">Chaque ligne reçue ajoute au stock et crée une dette fournisseur.</p>

      <div className="champs-3">
        <label className="champ"><span>Fournisseur</span><input defaultValue="SOCITEC Abidjan" /></label>
        <label className="champ"><span>N° facture fournisseur</span><input defaultValue="FAC-2026-1187" /></label>
        <label className="champ">
          <span>Reçu par (compte connecté)</span>
          <input value={`${utilisateur.nom} (${LIBELLE_ROLE[utilisateur.role]})`} readOnly className="verrouille" />
        </label>
      </div>

      <div className="tableau cartes-mobile">
        <table>
          <thead>
            <tr><th>Article</th><th className="num">Commandé</th><th className="num">Reçu</th><th className="num">Prix d'achat</th><th className="num">Total</th></tr>
          </thead>
          <tbody>
            {LIGNES_RECEPTION.map((l, i) => (
              <tr key={l.article}>
                <C l="Article" className="m-titre">{l.article}</C>
                <C l="Commandé" className="num">{l.commande}</C>
                <C l="Reçu" className="num">
                  <input
                    type="number" min={0} className={`saisie ${recus[i] !== l.commande ? 'rouge-texte' : ''}`}
                    value={recus[i]}
                    onChange={(e) => setRecus((r) => r.map((v, j) => (j === i ? Math.max(0, Number(e.target.value)) : v)))}
                  />
                </C>
                <C l="Prix d'achat" className="num">{fcfa(l.prix)}</C>
                <C l="Total" className="num gras">{fcfa(l.prix * recus[i])}</C>
              </tr>
            ))}
            <tr className="ligne-total"><C l="" className="m-titre">Total reçu</C><td /><td /><td /><C l="Montant" className="num">{fcfa(total)}</C></tr>
          </tbody>
        </table>
      </div>

      {ecarts.map((l) => (
        <p key={l.article} className="avertissement">
          Écart de {Math.abs(l.ecart)} sur « {l.article} » ({l.ecart < 0 ? 'manquant' : 'en trop'}) signalé au fournisseur ;
          la quantité reçue fait foi pour le stock.
        </p>
      ))}

      <div className="actions">
        <button className="principal" onClick={() => notifier(`BR-0046 validé par ${utilisateur.nom} · stock mis à jour · dette SOCITEC ${fcfa(total)}.`)}>
          Valider la réception
        </button>
        <button className="secondaire" onClick={() => notifier('Photo du bon jointe (simulation).')}>Joindre une photo du bon</button>
      </div>
    </>
  )
}

/* ---------- Stock et inventaire ---------- */

function Stock({ estGerant, peutCompter, notifier }: { estGerant: boolean; peutCompter: boolean; notifier: (m: string) => void }) {
  const [comptes, setComptes] = useState<Record<string, number>>(() =>
    Object.fromEntries(ARTICLES.map((a) => [a.id, a.id === 'ciment' ? 17 : a.id === 'vis440' ? 1180 : a.stock])),
  )

  const valeurEcarts = useMemo(
    () => ARTICLES.reduce((s, a) => s + (comptes[a.id] - a.stock) * a.prixAchat, 0),
    [comptes],
  )

  return (
    <>
      <h1>Stock et inventaire</h1>
      <p className="sous-titre">
        Le stock calculé vient des mouvements.{peutCompter ? " Saisissez le compté : l'écart devient un ajustement validé par le gérant." : ''}
      </p>

      <div className="tableau cartes-mobile">
        <table>
          <thead>
            <tr><th>Article</th><th>Unité</th><th className="num">Calculé</th>{peutCompter && <><th className="num">Compté</th><th className="num">Écart</th></>}<th>État</th></tr>
          </thead>
          <tbody>
            {ARTICLES.map((a) => {
              const ecart = Math.round((comptes[a.id] - a.stock) * 10) / 10
              return (
                <tr key={a.id}>
                  <C l="Article" className="m-titre">{a.nom}</C>
                  <C l="Unité">{a.unite}</C>
                  <C l="Calculé" className="num">{qte(a.stock)}</C>
                  {peutCompter && (
                    <>
                      <C l="Compté" className="num">
                        <input
                          type="number" step={a.pas} min={0} className="saisie" value={comptes[a.id]}
                          onChange={(e) => setComptes((c) => ({ ...c, [a.id]: Math.max(0, Number(e.target.value)) }))}
                        />
                      </C>
                      <C l="Écart" className={`num ${ecart < 0 ? 'rouge-texte gras' : ecart > 0 ? 'vert-texte gras' : ''}`}>
                        {ecart > 0 ? '+' : ecart < 0 ? '−' : ''}{qte(Math.abs(ecart))}
                      </C>
                    </>
                  )}
                  <C l="État" className="m-badge">
                    {peutCompter && ecart !== 0 ? <span className="badge rouge">Écart à expliquer</span>
                      : a.stock < a.min ? <span className={`badge ${a.stock < a.min / 2 ? 'rouge' : 'jaune'}`}>Stock bas (min {qte(a.min)})</span>
                      : <span className="badge vert">OK</span>}
                  </C>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>

      {peutCompter && (
        <>
          <p className="info">Valeur des écarts au prix d'achat : <strong>{fcfa(valeurEcarts)}</strong></p>
          <div className="actions">
            <button className="principal" onClick={() => notifier(estGerant ? 'Ajustements d\'inventaire validés et enregistrés.' : 'Inventaire soumis au gérant.')}>
              {estGerant ? 'Valider les ajustements' : "Soumettre l'inventaire au gérant"}
            </button>
            <button className="secondaire" onClick={() => notifier('Bon de perte créé (simulation), en attente de validation du gérant.')}>
              Déclarer une perte ou casse
            </button>
          </div>
        </>
      )}
    </>
  )
}

/* ---------- Clôture de caisse ---------- */

function Cloture({ utilisateur, notifier }: { utilisateur: Utilisateur; notifier: (m: string) => void }) {
  const [comptes, setComptes] = useState(() => COMPTES_CAISSE.map((c, i) => (i === 0 ? 304500 : c.calcule)))
  const [commentaire, setCommentaire] = useState('')
  const totalCalcule = COMPTES_CAISSE.reduce((s, c) => s + c.calcule, 0)
  const totalCompte = comptes.reduce((s, v) => s + v, 0)
  const ecartTotal = totalCompte - totalCalcule
  const ecartTexte = (n: number) => (n === 0 ? '0' : `${n > 0 ? '+' : ''}${fcfa(n)}`)

  return (
    <>
      <h1>Clôture de caisse du 10 décembre</h1>
      <p className="sous-titre">Comptez chaque moyen de paiement. L'écart est enregistré au nom du caissier ({utilisateur.nom}).</p>

      <div className="tableau cartes-mobile">
        <table>
          <thead><tr><th>Compte</th><th className="num">Calculé</th><th className="num">Compté</th><th className="num">Écart</th></tr></thead>
          <tbody>
            {COMPTES_CAISSE.map((c, i) => {
              const ecart = comptes[i] - c.calcule
              return (
                <tr key={c.compte}>
                  <C l="Compte" className="m-titre">{c.compte}</C>
                  <C l="Calculé" className="num">{fcfa(c.calcule)}</C>
                  <C l="Compté" className="num">
                    <input
                      type="number" step={500} min={0} className="saisie large" value={comptes[i]}
                      onChange={(e) => setComptes((v) => v.map((x, j) => (j === i ? Math.max(0, Number(e.target.value)) : x)))}
                    />
                  </C>
                  <C l="Écart" className={`num ${ecart ? 'rouge-texte gras' : ''}`}>{ecartTexte(ecart)}</C>
                </tr>
              )
            })}
            <tr className="ligne-total">
              <C l="" className="m-titre">Total</C><C l="Calculé" className="num">{fcfa(totalCalcule)}</C><C l="Compté" className="num">{fcfa(totalCompte)}</C>
              <C l="Écart" className={`num ${ecartTotal ? 'rouge-texte' : ''}`}>{ecartTexte(ecartTotal)}</C>
            </tr>
          </tbody>
        </table>
      </div>

      <p className="info">Dépenses du jour déjà déduites : transport 8 000 F (bon BD-0031).</p>

      <label className="champ">
        <span>Commentaire sur l'écart {ecartTotal !== 0 && <em>(obligatoire)</em>}</span>
        <input placeholder="ex. monnaie rendue en trop" value={commentaire} onChange={(e) => setCommentaire(e.target.value)} />
      </label>

      <div className="actions">
        <button
          className="principal" disabled={ecartTotal !== 0 && !commentaire.trim()}
          onClick={() => notifier(`Caisse clôturée par ${utilisateur.nom} · écart ${ecartTexte(ecartTotal)} · envoyé au gérant.`)}
        >
          Clôturer et envoyer au gérant
        </button>
      </div>
    </>
  )
}

/* ---------- Journal ---------- */

function Journal() {
  const [type, setType] = useState('tous')
  const [par, setPar] = useState('tous')
  const types = [...new Set(MOUVEMENTS.map((m) => m.type))]
  const personnes = [...new Set(MOUVEMENTS.map((m) => m.par.split(' (')[0]))]
  const lignes = MOUVEMENTS.filter((m) => (type === 'tous' || m.type === type) && (par === 'tous' || m.par.startsWith(par)))

  return (
    <>
      <h1>Journal des mouvements</h1>
      <p className="sous-titre">L'historique complet. Rien ne s'efface : une erreur se corrige par un mouvement inverse.</p>

      <div className="filtres">
        <label>Période <select><option>aujourd'hui</option><option>7 derniers jours</option><option>ce mois</option></select></label>
        <label>Type
          <select value={type} onChange={(e) => setType(e.target.value)}>
            <option value="tous">tous</option>
            {types.map((t) => <option key={t}>{t}</option>)}
          </select>
        </label>
        <label>Utilisateur
          <select value={par} onChange={(e) => setPar(e.target.value)}>
            <option value="tous">tous</option>
            {personnes.map((p) => <option key={p}>{p}</option>)}
          </select>
        </label>
      </div>

      <div className="tableau cartes-mobile">
        <table>
          <thead>
            <tr><th>Date</th><th>Pièce</th><th>Type</th><th>Article ou compte</th><th className="num">Qté</th><th className="num">Montant</th><th>Par</th></tr>
          </thead>
          <tbody>
            {lignes.map((m) => (
              <tr key={m.piece}>
                <C l="Date" className="m-meta">10/12 {m.heure}</C>
                <C l="Pièce"><span className="piece">{m.piece}</span></C>
                <C l="Type" className="m-badge"><Badge type={m.type} /></C>
                <C l="Article ou compte" className="m-titre">{m.detail}</C>
                <C l="Qté" className="num">{m.qte}</C>
                <C l="Montant" className="num m-montant">{m.montant}</C>
                <C l="Par" className="m-meta">{m.par}</C>
              </tr>
            ))}
            {lignes.length === 0 && <tr><td colSpan={7} className="vide">Aucun mouvement pour ces filtres.</td></tr>}
          </tbody>
        </table>
      </div>
    </>
  )
}
