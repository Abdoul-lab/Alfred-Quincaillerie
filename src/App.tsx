import { useEffect, useMemo, useState } from 'react'
import {
  ARTICLES, CLIENTS, COMPTES_CAISSE, ECRANS, LIBELLE_ROLE, MOUVEMENTS, MOYENS_PAIEMENT, UTILISATEURS,
  fcfa, qte,
  type Article, type Ecran, type NiveauPrix, type TypeMouvement, type Utilisateur,
} from './data'

const SEUIL_REMISE = 5 // % au-delà duquel le gérant doit valider

export default function App() {
  const [utilisateur, setUtilisateur] = useState<Utilisateur>(UTILISATEURS[1])
  const ecransPermis = ECRANS.filter((e) => e.roles.includes(utilisateur.role))
  const [ecran, setEcran] = useState<Ecran>('tableau')
  const [message, setMessage] = useState<string | null>(null)

  useEffect(() => {
    if (!ecransPermis.some((e) => e.id === ecran)) setEcran(ecransPermis[0].id)
  }, [utilisateur]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!message) return
    const t = setTimeout(() => setMessage(null), 4000)
    return () => clearTimeout(t)
  }, [message])

  const estGerant = utilisateur.role === 'gerant'

  return (
    <div className="app">
      <aside className="menu">
        <div className="marque">
          <strong>Quincaillerie Alfred</strong>
          <span>Abidjan · Caisse 1</span>
        </div>

        <label className="connecte">
          <span>Connecté en tant que</span>
          <select
            value={utilisateur.nom}
            onChange={(e) => setUtilisateur(UTILISATEURS.find((u) => u.nom === e.target.value)!)}
          >
            {UTILISATEURS.map((u) => (
              <option key={u.nom} value={u.nom}>
                {u.nom} ({LIBELLE_ROLE[u.role]})
              </option>
            ))}
          </select>
        </label>

        <nav>
          {ecransPermis.map((e) => (
            <button key={e.id} className={e.id === ecran ? 'actif' : ''} onClick={() => setEcran(e.id)}>
              {e.libelle}
            </button>
          ))}
        </nav>

        <p className="note">
          Maquette, données d'exemple. Le menu change selon le rôle. Tout mouvement est daté, signé et non effaçable.
        </p>
      </aside>

      <main>
        {ecran === 'tableau' && <TableauDeBord />}
        {ecran === 'vente' && <Vente utilisateur={utilisateur} notifier={setMessage} />}
        {ecran === 'reception' && <Reception utilisateur={utilisateur} notifier={setMessage} />}
        {ecran === 'stock' && <Stock estGerant={estGerant} peutCompter={utilisateur.role !== 'vendeur' && utilisateur.role !== 'proprietaire'} notifier={setMessage} />}
        {ecran === 'cloture' && <Cloture utilisateur={utilisateur} notifier={setMessage} />}
        {ecran === 'journal' && <Journal />}
      </main>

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

function TableauDeBord() {
  const stockBas = ARTICLES.filter((a) => a.stock < a.min)
  return (
    <>
      <h1>Aujourd'hui, jeudi 10 décembre</h1>
      <p className="sous-titre">Tout ce qui est entré et sorti depuis l'ouverture.</p>

      <div className="cartes-kpi">
        <div className="kpi">
          <span>Ventes du jour</span>
          <strong>{fcfa(483500)}</strong>
          <small>23 tickets</small>
        </div>
        <div className="kpi">
          <span>Encaissé</span>
          <strong>{fcfa(408500)}</strong>
          <small>Espèces 264 000 · Mobile Money 144 500</small>
        </div>
        <div className="kpi">
          <span>Crédits accordés</span>
          <strong className="orange">{fcfa(75000)}</strong>
          <small>2 clients</small>
        </div>
        <div className="kpi">
          <span>Alertes stock bas</span>
          <strong className="rouge-texte">{stockBas.length} articles</strong>
          <small>{stockBas.map((a) => a.nom).join(', ')}</small>
        </div>
      </div>

      <h2>Derniers mouvements</h2>
      <div className="tableau">
        <table>
          <thead>
            <tr><th>Heure</th><th>Type</th><th>Détail</th><th>Montant</th><th>Par</th></tr>
          </thead>
          <tbody>
            {MOUVEMENTS.slice(0, 6).map((m) => (
              <tr key={m.piece}>
                <td>{m.heure}</td>
                <td><Badge type={m.type} /></td>
                <td>{m.piece} · {m.detail}</td>
                <td>{m.montant}</td>
                <td>{m.par}</td>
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

  return (
    <>
      <h1>Nouvelle vente</h1>
      <label className="champ">
        <span>Rechercher un article ou scanner un code</span>
        <input placeholder="ex. ciment, vis, câble…" value={recherche} onChange={(e) => setRecherche(e.target.value)} />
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
            <strong>{a.nom} ({a.unite})</strong>
            <span>{fcfa(a.prix[niveau])}</span>
            <span className={a.stock < a.min ? 'rouge-texte' : 'vert-texte'}>
              En stock : {qte(a.stock)} {a.unitePluriel}
            </span>
          </button>
        ))}
      </div>

      <section className="ticket">
        <div className="ticket-entete">
          <h2>{credit ? `Facture à crédit F-0${numero - 119}` : `Ticket T-000${numero}`}</h2>
          <select value={clientId} onChange={(e) => setClientId(e.target.value)}>
            {CLIENTS.map((c) => <option key={c.id} value={c.id}>{c.nom}</option>)}
          </select>
        </div>

        {lignes.length === 0 && <p className="vide">Touchez un article pour l'ajouter au ticket.</p>}
        {lignes.map((l) => (
          <div className="ligne" key={l.article.id}>
            <span>{l.article.nom} ({l.article.unite})</span>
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
          {besoinValidation ? 'Envoyer au gérant pour validation' : vendeur ? 'Envoyer le ticket en caisse' : 'Valider et imprimer le ticket'}
        </button>
      </section>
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

      <div className="tableau">
        <table>
          <thead>
            <tr><th>Article</th><th>Commandé</th><th>Reçu</th><th>Prix d'achat</th><th>Total</th></tr>
          </thead>
          <tbody>
            {LIGNES_RECEPTION.map((l, i) => (
              <tr key={l.article}>
                <td>{l.article}</td>
                <td>{l.commande}</td>
                <td>
                  <input
                    type="number" min={0} className={`saisie ${recus[i] !== l.commande ? 'rouge-texte' : ''}`}
                    value={recus[i]}
                    onChange={(e) => setRecus((r) => r.map((v, j) => (j === i ? Math.max(0, Number(e.target.value)) : v)))}
                  />
                </td>
                <td>{fcfa(l.prix)}</td>
                <td>{fcfa(l.prix * recus[i])}</td>
              </tr>
            ))}
            <tr className="ligne-total"><td>Total reçu</td><td /><td /><td /><td>{fcfa(total)}</td></tr>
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

      <div className="tableau">
        <table>
          <thead>
            <tr><th>Article</th><th>Unité</th><th>Calculé</th>{peutCompter && <><th>Compté</th><th>Écart</th></>}<th>État</th></tr>
          </thead>
          <tbody>
            {ARTICLES.map((a) => {
              const ecart = Math.round((comptes[a.id] - a.stock) * 10) / 10
              return (
                <tr key={a.id}>
                  <td>{a.nom}</td>
                  <td>{a.unite}</td>
                  <td>{qte(a.stock)}</td>
                  {peutCompter && (
                    <>
                      <td>
                        <input
                          type="number" step={a.pas} min={0} className="saisie" value={comptes[a.id]}
                          onChange={(e) => setComptes((c) => ({ ...c, [a.id]: Math.max(0, Number(e.target.value)) }))}
                        />
                      </td>
                      <td className={ecart < 0 ? 'rouge-texte gras' : ecart > 0 ? 'vert-texte gras' : ''}>
                        {ecart > 0 ? '+' : ecart < 0 ? '−' : ''}{qte(Math.abs(ecart))}
                      </td>
                    </>
                  )}
                  <td>
                    {peutCompter && ecart !== 0 ? <span className="badge rouge">Écart à expliquer</span>
                      : a.stock < a.min ? <span className={`badge ${a.stock < a.min / 2 ? 'rouge' : 'jaune'}`}>Stock bas (min {qte(a.min)})</span>
                      : <span className="badge vert">OK</span>}
                  </td>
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

      <div className="tableau">
        <table>
          <thead><tr><th>Compte</th><th>Calculé</th><th>Compté</th><th>Écart</th></tr></thead>
          <tbody>
            {COMPTES_CAISSE.map((c, i) => {
              const ecart = comptes[i] - c.calcule
              return (
                <tr key={c.compte}>
                  <td>{c.compte}</td>
                  <td>{fcfa(c.calcule)}</td>
                  <td>
                    <input
                      type="number" step={500} min={0} className="saisie large" value={comptes[i]}
                      onChange={(e) => setComptes((v) => v.map((x, j) => (j === i ? Math.max(0, Number(e.target.value)) : x)))}
                    />
                  </td>
                  <td className={ecart ? 'rouge-texte gras' : ''}>{ecartTexte(ecart)}</td>
                </tr>
              )
            })}
            <tr className="ligne-total">
              <td>Total</td><td>{fcfa(totalCalcule)}</td><td>{fcfa(totalCompte)}</td>
              <td className={ecartTotal ? 'rouge-texte' : ''}>{ecartTexte(ecartTotal)}</td>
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

      <div className="tableau">
        <table>
          <thead>
            <tr><th>Date</th><th>Pièce</th><th>Type</th><th>Article ou compte</th><th>Qté</th><th>Montant</th><th>Par</th></tr>
          </thead>
          <tbody>
            {lignes.map((m) => (
              <tr key={m.piece}>
                <td>10/12 {m.heure}</td>
                <td>{m.piece}</td>
                <td><Badge type={m.type} /></td>
                <td>{m.detail}</td>
                <td>{m.qte}</td>
                <td>{m.montant}</td>
                <td>{m.par}</td>
              </tr>
            ))}
            {lignes.length === 0 && <tr><td colSpan={7} className="vide">Aucun mouvement pour ces filtres.</td></tr>}
          </tbody>
        </table>
      </div>
    </>
  )
}
