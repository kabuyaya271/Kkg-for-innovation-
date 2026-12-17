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
];

export const LANGUES = ['Français', 'Kiswahili', 'Kinande', 'Lingala'];
export const OPERATEURS = ['M-Pesa', 'Orange Money', 'Airtel Money'];
