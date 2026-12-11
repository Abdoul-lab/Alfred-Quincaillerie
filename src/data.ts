// Données d'exemple de la maquette. Aucune donnée réelle.

export type Role = 'vendeur' | 'caissier' | 'magasinier' | 'gerant' | 'proprietaire'

export type Utilisateur = { nom: string; role: Role }

export const UTILISATEURS: Utilisateur[] = [
  { nom: 'Moussa', role: 'vendeur' },
  { nom: 'Koffi', role: 'caissier' },
  { nom: 'Awa', role: 'magasinier' },
  { nom: 'M. Kouassi', role: 'gerant' },
  { nom: 'Alfred', role: 'proprietaire' },
]

export const LIBELLE_ROLE: Record<Role, string> = {
  vendeur: 'vendeur',
  caissier: 'caissier',
  magasinier: 'magasinier',
  gerant: 'gérant',
  proprietaire: 'propriétaire',
}

export type Ecran = 'tableau' | 'vente' | 'reception' | 'stock' | 'cloture' | 'journal'

export const ECRANS: { id: Ecran; libelle: string; court: string; roles: Role[] }[] = [
  { id: 'tableau', libelle: 'Tableau de bord', court: 'Accueil', roles: ['caissier', 'gerant', 'proprietaire'] },
  { id: 'vente', libelle: 'Vente', court: 'Vente', roles: ['vendeur', 'caissier', 'gerant'] },
  { id: 'reception', libelle: 'Réception', court: 'Réception', roles: ['magasinier', 'gerant'] },
  { id: 'stock', libelle: 'Stock et inventaire', court: 'Stock', roles: ['vendeur', 'magasinier', 'gerant', 'proprietaire'] },
  { id: 'cloture', libelle: 'Clôture de caisse', court: 'Caisse', roles: ['caissier', 'gerant'] },
  { id: 'journal', libelle: 'Journal des mouvements', court: 'Journal', roles: ['gerant', 'proprietaire'] },
]

export type NiveauPrix = 'detail' | 'demiGros' | 'gros'

export type Article = {
  id: string
  nom: string
  unite: string
  unitePluriel: string
  prix: Record<NiveauPrix, number>
  prixAchat: number
  stock: number
  min: number
  pas: number // quantité minimale vendable (0,5 m de câble, etc.)
}

export const ARTICLES: Article[] = [
  { id: 'ciment', nom: 'Ciment CPJ 45', unite: 'sac', unitePluriel: 'sacs', prix: { detail: 5500, demiGros: 5300, gros: 5100 }, prixAchat: 4600, stock: 18, min: 30, pas: 1 },
  { id: 'fer10', nom: 'Fer à béton 10 mm', unite: 'barre', unitePluriel: 'barres', prix: { detail: 4500, demiGros: 4350, gros: 4200 }, prixAchat: 3900, stock: 96, min: 40, pas: 1 },
  { id: 'cable25', nom: 'Câble électrique 2,5 mm²', unite: 'mètre', unitePluriel: 'm', prix: { detail: 350, demiGros: 330, gros: 300 }, prixAchat: 240, stock: 142.5, min: 200, pas: 0.5 },
  { id: 'vis440', nom: 'Vis à bois 4×40', unite: 'pièce', unitePluriel: 'pièces', prix: { detail: 25, demiGros: 20, gros: 18 }, prixAchat: 12, stock: 1240, min: 500, pas: 1 },
  { id: 'tole3', nom: 'Tôle bac alu 3 m', unite: 'pièce', unitePluriel: 'pièces', prix: { detail: 9500, demiGros: 9200, gros: 8900 }, prixAchat: 8100, stock: 64, min: 20, pas: 1 },
  { id: 'peinture20', nom: 'Peinture à eau blanche 20 L', unite: 'seau', unitePluriel: 'seaux', prix: { detail: 28000, demiGros: 27000, gros: 26000 }, prixAchat: 22500, stock: 12, min: 5, pas: 1 },
  { id: 'pointes70', nom: 'Pointes 70 mm', unite: 'kg', unitePluriel: 'kg', prix: { detail: 1100, demiGros: 1000, gros: 950 }, prixAchat: 840, stock: 8.5, min: 25, pas: 0.5 },
]

export type Client = { id: string; nom: string; plafond: number; du: number }

export const CLIENTS: Client[] = [
  { id: 'comptoir', nom: 'Client comptoir', plafond: 0, du: 0 },
  { id: 'bamba', nom: 'Entreprise Bamba BTP', plafond: 500000, du: 145000 },
  { id: 'traore', nom: 'Traoré Construction', plafond: 300000, du: 30000 },
  { id: 'yao', nom: 'Yao Électricité', plafond: 150000, du: 0 },
]

export type TypeMouvement = 'Vente' | 'Crédit' | 'Réception' | 'Perte' | 'Caisse' | 'Dépense' | 'Annulation'

export type Mouvement = {
  heure: string
  piece: string
  type: TypeMouvement
  detail: string
  qte: string
  montant: string
  par: string
}

// Du plus récent au plus ancien.
export const MOUVEMENTS: Mouvement[] = [
  { heure: '10:42', piece: 'T-000231', type: 'Vente', detail: 'Ciment CPJ 45', qte: '−2', montant: '+11 000 F', par: 'Koffi' },
  { heure: '10:20', piece: 'AV-0004', type: 'Annulation', detail: 'Annule T-000229 (erreur de saisie)', qte: '+1', montant: '−3 500 F', par: 'M. Kouassi (gérant)' },
  { heure: '10:15', piece: 'BR-0045', type: 'Réception', detail: 'Tôle bac alu 3 m · SOCITEC', qte: '+40', montant: '324 000 F dû', par: 'Awa' },
  { heure: '09:58', piece: 'F-0112', type: 'Crédit', detail: 'Bamba BTP · fer 10 mm', qte: '−10', montant: '45 000 F dû', par: 'Koffi (validé gérant)' },
  { heure: '09:40', piece: 'BD-0031', type: 'Dépense', detail: 'Caisse espèces · transport', qte: '—', montant: '−8 000 F', par: 'Koffi' },
  { heure: '09:30', piece: 'BP-0009', type: 'Perte', detail: 'Ciment CPJ 45 · sac percé', qte: '−1', montant: '−4 600 F (coût)', par: 'Awa (validé gérant)' },
  { heure: '08:05', piece: 'OC-0210', type: 'Caisse', detail: 'Ouverture, fond de caisse compté', qte: '—', montant: '50 000 F', par: 'Koffi' },
]

export const COMPTES_CAISSE: { compte: string; calcule: number }[] = [
  { compte: 'Espèces (fond 50 000 inclus)', calcule: 306000 },
  { compte: 'Orange Money', calcule: 62000 },
  { compte: 'MTN MoMo', calcule: 35500 },
  { compte: 'Moov Money', calcule: 12000 },
  { compte: 'Wave', calcule: 35000 },
]

export const MOYENS_PAIEMENT = ['Espèces', 'Orange Money', 'MTN MoMo', 'Moov Money', 'Wave', 'Crédit client'] as const

export const fcfa = (n: number) =>
  `${n < 0 ? '−' : ''}${Math.round(Math.abs(n)).toLocaleString('fr-FR').replace(/ | /g, ' ')} F`

export const qte = (n: number) => n.toLocaleString('fr-FR').replace(/ | /g, ' ')
