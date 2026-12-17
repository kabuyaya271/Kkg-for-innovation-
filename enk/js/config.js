// Énergie du Nord-Kivu — configuration du prototype (source de vérité).
// Les coordonnées marquées « verifie: false » viennent d'une recherche faite par un
// assistant IA : les faire confirmer par ENK avant toute mise en ligne.

export const SOCIETE = {
  nom: 'Énergie du Nord-Kivu',
  sigle: 'ENK',
  slogan: "L'électricité pour tous !",
  siege: { ville: 'Butembo', adresse: '[ADRESSE DU SIÈGE]' },
};

export const BUREAUX = [
  { nom: 'Siège principal', ville: 'Butembo', telephones: ['+243 995 918 488'],
    precision: 'Guichets de proximité, dont celui de Nziapanda', verifie: false },
  { nom: 'Bureau secondaire', ville: 'Beni', telephones: ['+243 973 011 202', '+243 974 574 360'],
    precision: 'Repère : FFX3+H3W, Beni', verifie: false },
];

export const ZONES = [
  { id: 'butembo', nom: 'Butembo', nature: 'Ville', secours: 'lubero' },
  { id: 'beni-ville', nom: 'Beni ville', nature: 'Ville', secours: 'beni-territoire' },
  { id: 'lubero', nom: 'Lubero', nature: 'Territoire', secours: 'butembo' },
  { id: 'beni-territoire', nom: 'Beni territoire', nature: 'Territoire', secours: 'beni-ville' },
];

export const zoneNom = (id) => (ZONES.find((z) => z.id === id) || { nom: id }).nom;

// Modules de l'intranet et niveaux d'accès (document « Habilitations par poste »).
export const NIVEAUX = ['Aucun', 'Consultation', 'Saisie', 'Validation', 'Administration'];
export const MODULES = [
  { id: 'documents', nom: 'Documents de service' },
  { id: 'rh', nom: 'RH et paie' },
  { id: 'finances', nom: 'Finances et achats' },
  { id: 'clients', nom: 'Dossiers clients' },
  { id: 'interventions', nom: 'Interventions terrain' },
  { id: 'tableaux', nom: 'Tableaux de bord' },
  { id: 'plans', nom: 'Plans du réseau' },
  { id: 'journaux', nom: 'Journaux de connexion' },
  { id: 'guichet', nom: 'Service client et abonnements' },
];

// Ordre des niveaux : documents, rh, finances, clients, interventions, tableaux, plans, journaux, guichet.
const m = (perimetre, ...n) => ({ perimetre, niveaux: Object.fromEntries(MODULES.map((x, i) => [x.id, n[i]])) });
export const POSTES = {
  direction:   { nom: 'Direction générale et comité de direction', ...m('Tous les sites', 3, 1, 3, 1, 1, 1, 1, 0, 1) },
  responsable: { nom: 'Responsable de service', ...m('Sa direction', 3, 1, 3, 3, 3, 1, 1, 0, 3) },
  finances:    { nom: 'Agent finances et achats', ...m('Tous les sites', 2, 0, 2, 0, 0, 1, 0, 0, 1) },
  rh:          { nom: 'Agent RH', ...m('Tous les sites', 2, 2, 0, 0, 0, 0, 0, 0, 0) },
  securite:    { nom: 'Équipe sécurité informatique', ...m('Tous les sites', 1, 0, 0, 0, 0, 0, 0, 4, 0) },
  clientele:   { nom: "Agent clientèle et centre d'appels", ...m('Son site', 2, 0, 0, 2, 2, 0, 0, 0, 2) },
  releveur:    { nom: 'Releveur et agent de recouvrement', ...m('Ses missions', 1, 0, 0, 1, 2, 0, 0, 0, 1) },
  technicien:  { nom: 'Technicien réseau', ...m('Ses missions', 1, 0, 0, 0, 2, 0, 1, 0, 1) },
  operateur:   { nom: 'Opérateur de centrale et du centre de conduite', ...m('Son site', 1, 0, 0, 0, 2, 1, 1, 0, 0) },
  ingenieur:   { nom: 'Ingénieur études et réseau', ...m('Sa direction', 2, 0, 0, 0, 1, 1, 2, 0, 1) },
  stagiaire:   { nom: 'Stagiaire et prestataire', ...m('Son équipe', 1, 0, 0, 0, 0, 0, 0, 0, 0) },
};

// Comptes de démonstration (mot de passe commun : « demo »). Personnes fictives.
export const EMPLOYES_DEMO = [
  { id: 'EMP-0101', nom: 'Directrice générale (démo)', poste: 'direction', zone: 'butembo' },
  { id: 'EMP-0412', nom: 'Agent clientèle (démo)', poste: 'clientele', zone: 'butembo' },
  { id: 'EMP-0520', nom: 'Technicien réseau (démo)', poste: 'technicien', zone: 'lubero' },
  { id: 'EMP-0633', nom: 'Agent RH (démo)', poste: 'rh', zone: 'butembo' },
  { id: 'EMP-0007', nom: 'Sécurité informatique (démo)', poste: 'securite', zone: 'beni-ville' },
  { id: 'EMP-0215', nom: 'Responsable exploitation (démo)', poste: 'responsable', zone: 'beni-ville' },
  { id: 'EMP-0330', nom: 'Opérateur centre de conduite (démo)', poste: 'operateur', zone: 'butembo' },
  { id: 'EMP-0748', nom: 'Ingénieur réseau (démo)', poste: 'ingenieur', zone: 'butembo' },
  { id: 'EMP-0561', nom: 'Technicien réseau Beni (démo)', poste: 'technicien', zone: 'beni-ville' },
  { id: 'EMP-0880', nom: 'Agent finances (démo)', poste: 'finances', zone: 'butembo' },
];

// ---- Coordination entre postes : dialogue, demandes d'aide, supervision, cellule de crise ----

// Qui supervise qui. Le superviseur voit la présence et les demandes de son équipe,
// jamais le contenu des conversations privées. « zone » : limité à sa zone et à sa zone de secours.
export const SUPERVISION = {
  direction:   { postes: '*', zone: false },
  responsable: { postes: ['clientele', 'releveur', 'technicien', 'operateur', 'ingenieur', 'stagiaire'], zone: false },
  operateur:   { postes: ['technicien'], zone: true },
  ingenieur:   { postes: ['stagiaire'], zone: false },
};

// Postes autorisés à convoquer une cellule de crise. Les autres peuvent demander qu'elle soit convoquée.
export const CONVOQUE_CRISE = ['direction', 'responsable', 'operateur', 'securite'];

// Natures de demande et postes qui les reçoivent. portee : 'zone' (sa zone + zone de secours) ou 'toutes'.
// mode : 'prise' (le premier qui accepte s'en charge) ou 'decision' (accord ou refus motivé).
export const TYPES_DEMANDE = [
  { id: 'renfort', nom: 'Renfort sur le terrain', postes: ['technicien', 'operateur'], portee: 'zone', mode: 'prise' },
  { id: 'avis', nom: 'Avis technique', postes: ['ingenieur', 'operateur'], portee: 'toutes', mode: 'prise' },
  { id: 'informatique', nom: 'Assistance informatique', postes: ['securite'], portee: 'toutes', mode: 'prise' },
  { id: 'client', nom: 'Aide sur un dossier client', postes: ['clientele', 'responsable'], portee: 'zone', mode: 'prise' },
  { id: 'accord', nom: "Demande d'accord (coupure programmée, dépense urgente, dérogation)", postes: ['responsable', 'direction'], portee: 'toutes', mode: 'decision' },
  { id: 'supervision', nom: 'Demande de supervision (faire vérifier ou accompagner mon travail)', postes: ['responsable', 'operateur', 'ingenieur'], portee: 'zone', mode: 'prise' },
  { id: 'crise', nom: "Demande de convocation d'une cellule de crise", postes: CONVOQUE_CRISE, portee: 'toutes', mode: 'decision' },
];

// Natures de crise et postes convoqués d'office. Les postes « de zone » ne sont convoqués
// que si leur zone (ou leur zone de secours) est touchée.
export const NATURES_CRISE = [
  { id: 'reseau', nom: 'Panne majeure du réseau', postes: ['direction', 'responsable', 'operateur', 'ingenieur', 'technicien', 'clientele'] },
  { id: 'cyber', nom: 'Incident de sécurité informatique', postes: ['direction', 'securite', 'responsable'] },
  { id: 'personnes', nom: 'Sécurité des personnes et des installations', postes: ['direction', 'responsable', 'operateur', 'rh', 'technicien'] },
  { id: 'communication', nom: 'Communication de crise (clients, autorités, presse)', postes: ['direction', 'responsable', 'clientele'] },
];
export const POSTES_DE_ZONE = ['clientele', 'releveur', 'technicien', 'operateur', 'stagiaire'];
export const PONT_TELEPHONIQUE = '[NUMÉRO DU PONT TÉLÉPHONIQUE]';

export const LANGUES = ['Français', 'Kiswahili', 'Kinande', 'Lingala'];
export const OPERATEURS = ['M-Pesa', 'Orange Money', 'Airtel Money'];


// ---- Pouvoirs de décision sur le personnel (document « Habilitations par poste », partie Pouvoirs) ----
// Une habilitation donne accès à des informations ; un pouvoir engage ENK et la personne concernée.
// Les pouvoirs viennent des statuts et des délégations écrites du directeur général : le site fait
// seulement respecter le circuit et en garde la trace. Valeurs entre crochets : à fixer par ENK.
export const SEUIL_PRESTATAIRE = { montant: 500, devise: 'USD', aFixer: true };
export const DELAI_CONFIRMATION_H = 48; // suspension de précaution : à confirmer avec un juriste

// Étapes : avis (favorable / défavorable), controle (conforme / non conforme : dossier classé),
// decision (accordé / refusé), confirmation (confirmée / levée), notification (automatique : l'agent
// est informé et peut répondre par écrit), execution (fait).
const E = (type, postes, libelle, opts = {}) => ({ type, postes, libelle, ...opts });
const NOTIF = E('notification', [], "Notification écrite à l'agent (droit de réponse)");
const PROPOSENT = ['responsable', 'direction'];
export const ACTES_RH = [
  { id: 'recrutement', nom: 'Recruter un agent', cible: 'nouveau', proposent: PROPOSENT, circuit: [
    E('controle', ['rh'], 'Organisation et contrôle du recrutement (RH)'),
    E('avis', ['finances'], 'Avis sur le budget (finances)'),
    E('decision', ['direction'], 'Décision et signature du contrat (directeur général)'),
    E('execution', ['rh'], 'Dossier du personnel et compte intranet (RH)')] },
  { id: 'prestataire', nom: 'Engager un journalier, un stagiaire ou un prestataire', cible: 'nouveau', montant: true, proposent: PROPOSENT, circuit: [
    E('avis', ['finances'], 'Budget et mise en concurrence (finances)'),
    E('decision', ['direction'], 'Décision', { sousSeuil: ['responsable'] }),
    E('execution', ['rh'], 'Contrat et accès temporaire, fermé à la fin du contrat (RH)')] },
  { id: 'avertissement', nom: 'Avertissement ou blâme', cible: 'agent', proposent: PROPOSENT, circuit: [
    E('controle', ['rh'], 'Contrôle de la procédure (RH)'),
    E('decision', ['responsable', 'direction'], 'Décision du responsable hiérarchique', { proposeur: true }),
    NOTIF] },
  { id: 'suspension', nom: 'Suspension de précaution (danger, fraude, vol de courant)', cible: 'agent', immediate: true, proposent: PROPOSENT, circuit: [
    E('execution', ['securite'], 'Suspension des accès informatiques (sécurité informatique)'),
    NOTIF,
    E('confirmation', ['direction'], `Confirmation par le directeur général sous ${DELAI_CONFIRMATION_H} h`, { delai: DELAI_CONFIRMATION_H }),
    E('controle', ['rh'], 'Contrôle de la procédure (RH)')] },
  { id: 'miseapied', nom: 'Mise à pied disciplinaire', cible: 'agent', proposent: PROPOSENT, circuit: [
    E('controle', ['rh'], "Audition de l'agent et contrôle de la procédure (RH)", { audition: true }),
    E('decision', ['direction'], 'Décision (directeur général)'),
    NOTIF,
    E('execution', ['rh'], 'Application sur la paie (RH)')] },
  { id: 'licenciement', nom: 'Licenciement', cible: 'agent', proposent: PROPOSENT, circuit: [
    E('controle', ['rh'], "Instruction : motif écrit, entretien avec l'agent, préavis (RH)", { audition: true }),
    E('avis', ['rh'], 'Avis juridique (juriste, saisi par les RH)'),
    E('avis', ['finances'], 'Décompte final (finances)'),
    E('decision', ['direction'], 'Décision et signature (directeur général)'),
    NOTIF,
    E('execution', ['securite'], 'Fermeture des accès le dernier jour (sécurité informatique)'),
    E('execution', ['rh'], 'Solde de tout compte et certificat de travail (RH)')] },
  { id: 'mutation', nom: 'Mutation ou changement de zone', cible: 'agent', proposent: PROPOSENT, circuit: [
    E('avis', ['rh'], 'Avis (RH)'),
    E('decision', ['direction'], 'Décision (directeur général)'),
    NOTIF] },
  { id: 'promotion', nom: 'Promotion ou augmentation', cible: 'agent', proposent: PROPOSENT, circuit: [
    E('avis', ['rh'], 'Avis (RH)'),
    E('avis', ['finances'], 'Avis sur le budget (finances)'),
    E('decision', ['direction'], 'Décision (directeur général)'),
    NOTIF,
    E('execution', ['rh'], 'Mise à jour de la paie (RH)')] },
];

// ---- Tarif et bureau de change ----
// Le kWh est vendu en dollars. Le client paie en dollars, ou en francs convertis au taux du
// bureau de change ENK. Les finances proposent un nouveau tarif ou un nouveau taux, la direction
// (ou un responsable) le valide : voir le module « Finances et achats » de l'intranet.
// Taux des opérateurs : null tant que les finances ne les ont pas relevés.
// Prix et TVA relevés sur un reçu CashPower ENK du 16/12/2026 (tarif Ménage monophasé) :
// 30,00 $ encaissés = 25,86 $ hors taxe à 0,33 $/kWh (78,4 kWh) + 4,14 $ de TVA à 16 %.
// Les autres catégories (triphasé, commerce, industrie) restent à confirmer par ENK.
export const TARIF_DEFAUT = {
  prixKwhUsd: 0.33, // hors TVA
  tva: 0.16,
  categorie: 'Ménage monophasé',
  prixAConfirmer: false,
  tauxEnk: 2500, // CDF pour 1 USD
  operateurs: { 'M-Pesa': null, 'Orange Money': null, 'Airtel Money': null },
  maj: '2026-12-17',
};
// Bordereau de recharge : présentation copiée sur le ticket ENK (système CashPower).
// SGC (groupe d'alimentation), TI (indice tarifaire) et KRN (révision de clé) sont propres à chaque
// compteur : valeurs du ticket modèle en démonstration, à lire dans la base des compteurs en service réel.
export const BORDEREAU = { sgc: '600601', ti: '01', krn: '2', systeme: 'CASHPOWER', tarifCourt: 'Menage Mono' };


// ---- Demandes d'abonnement et service client ----
export const TYPES_ABONNEMENT = [
  { id: 'domestique', nom: 'Domestique', aide: 'Maison, appartement' },
  { id: 'commercial', nom: 'Commerce ou atelier', aide: 'Boutique, salon, menuiserie, moulin' },
  { id: 'institution', nom: 'Institution', aide: 'École, centre de santé, église, ONG' },
  { id: 'industriel', nom: 'Industrie', aide: 'Usine, gros consommateur, triphasé' },
];
// Étapes d'une demande d'abonnement, dans l'ordre. Délais indicatifs à confirmer par ENK.
export const ETAPES_ABONNEMENT = [
  { nom: 'Demande reçue', delai: '' },
  { nom: 'Visite technique', delai: 'sous [5] jours ouvrables' },
  { nom: 'Devis envoyé', delai: 'sous [2] jours après la visite' },
  { nom: 'Frais payés', delai: 'par le client, via les canaux officiels ENK' },
  { nom: 'Compteur posé', delai: 'sous [10] jours après le paiement' },
  { nom: 'Mis en service', delai: 'le jour de la pose' },
];
export const FRAIS_RACCORDEMENT = '[FRAIS À CONFIRMER PAR ENK] : fixés par devis après la visite technique, selon la distance au poteau et le type de compteur.';

// Catégories du service client. delaiH : délai de première réponse, à valider par ENK.
// anonyme : la personne peut écrire sans laisser son nom ni son numéro.
export const CATEGORIES_REQUETE = [
  { id: 'credit', nom: 'Crédit payé mais code non reçu', delaiH: 4, prioritaire: true },
  { id: 'aide', nom: "Demande d'aide", aide: 'Recharger, lire mon compteur, utiliser le site', delaiH: 24 },
  { id: 'compteur', nom: 'Problème de compteur', aide: 'Code refusé, écran éteint, compteur bloqué', delaiH: 48 },
  { id: 'coupure', nom: 'Coupures fréquentes ou courant faible', delaiH: 48 },
  { id: 'facturation', nom: 'Tarif, paiement ou remboursement', delaiH: 72 },
  { id: 'reclamation', nom: 'Réclamation sur un agent ou un service', delaiH: 72 },
  { id: 'fraude', nom: 'Fraude ou branchement illégal', aide: 'Vous pouvez rester anonyme', delaiH: 72, anonyme: true },
  { id: 'suggestion', nom: 'Suggestion', aide: 'Une idée pour améliorer nos services', delaiH: 120, anonyme: true },
  { id: 'compliment', nom: 'Remerciement', delaiH: 120, anonyme: true },
  { id: 'autre', nom: 'Autre préoccupation', delaiH: 72 },
];
export const STATUTS_REQUETE = ['Nouvelle', 'En cours', 'En attente de votre réponse', 'Résolue', 'Close'];
export const SERVICES_INTERNES = ['Service client', 'Technique', 'Facturation et finances', 'Sécurité et fraude', 'Direction'];
