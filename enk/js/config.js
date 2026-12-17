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
];

// Ordre des niveaux : documents, rh, finances, clients, interventions, tableaux, plans, journaux.
const m = (perimetre, ...n) => ({ perimetre, niveaux: Object.fromEntries(MODULES.map((x, i) => [x.id, n[i]])) });
export const POSTES = {
  direction:   { nom: 'Direction générale et comité de direction', ...m('Tous les sites', 3, 1, 3, 1, 1, 1, 1, 0) },
  responsable: { nom: 'Responsable de service', ...m('Sa direction', 3, 1, 3, 3, 3, 1, 1, 0) },
  finances:    { nom: 'Agent finances et achats', ...m('Tous les sites', 2, 0, 2, 0, 0, 1, 0, 0) },
  rh:          { nom: 'Agent RH', ...m('Tous les sites', 2, 2, 0, 0, 0, 0, 0, 0) },
  securite:    { nom: 'Équipe sécurité informatique', ...m('Tous les sites', 1, 0, 0, 0, 0, 0, 0, 4) },
  clientele:   { nom: "Agent clientèle et centre d'appels", ...m('Son site', 2, 0, 0, 2, 2, 0, 0, 0) },
  releveur:    { nom: 'Releveur et agent de recouvrement', ...m('Ses missions', 1, 0, 0, 1, 2, 0, 0, 0) },
  technicien:  { nom: 'Technicien réseau', ...m('Ses missions', 1, 0, 0, 0, 2, 0, 1, 0) },
  operateur:   { nom: 'Opérateur de centrale et du centre de conduite', ...m('Son site', 1, 0, 0, 0, 2, 1, 1, 0) },
  ingenieur:   { nom: 'Ingénieur études et réseau', ...m('Sa direction', 2, 0, 0, 0, 1, 1, 2, 0) },
  stagiaire:   { nom: 'Stagiaire et prestataire', ...m('Son équipe', 1, 0, 0, 0, 0, 0, 0, 0) },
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
