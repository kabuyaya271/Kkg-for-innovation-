// Base des abonnés — DÉMONSTRATION. Personnes et compteurs fictifs, générés à l'identique
// à chaque chargement. En production, cette base vit sur le serveur d'ENK : le navigateur
// n'en reçoit jamais la liste, seulement la réponse à une recherche autorisée.

const PRENOMS = ['Kambale', 'Kavira', 'Muhindo', 'Masika', 'Paluku', 'Kahindo', 'Mumbere', 'Kasereka', 'Mbusa', 'Katungu', 'Vahwere', 'Kasika', 'Musavuli', 'Kavugho', 'Siviri', 'Mathe'];
const NOMS = ['Kakule', 'Malonga', 'Vihamba', 'Syauswa', 'Kisaka', 'Mughanda', 'Kalwaghe', 'Muyisa', 'Kataliko', 'Mbalire', 'Sikuli', 'Kamate'];
const QUARTIERS = {
  butembo: ['Kimemi', 'Vulamba', 'Bulengera', 'Mususa'],
  'beni-ville': ['Mulekera', 'Beu', 'Bungulu', 'Ruwenzori'],
  lubero: ['Lubero centre', 'Kipese', 'Kirumba', 'Musienene'],
  'beni-territoire': ['Oicha', 'Mangina', 'Mavivi', 'Kalunguta'],
};
const PREFIXE = { butembo: '04-118', 'beni-ville': '04-221', lubero: '04-305', 'beni-territoire': '04-412' };

// Générateur pseudo-aléatoire à graine fixe : la même base à chaque visite.
let graine = 20261217;
const alea = (n) => { // mulberry32
  graine = (graine + 0x6D2B79F5) | 0;
  let t = Math.imul(graine ^ (graine >>> 15), 1 | graine);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return Math.floor((((t ^ (t >>> 14)) >>> 0) / 4294967296) * n);
};

export const ABONNES = [];
const zones = Object.keys(QUARTIERS);
for (let i = 0; i < 120; i++) {
  const zone = zones[i % 4];
  ABONNES.push({
    id: 'CLI-' + String(10001 + i),
    nom: `${PRENOMS[alea(PRENOMS.length)]} ${NOMS[alea(NOMS.length)]}`,
    telephone: '+2439' + String(10000000 + alea(89999999)),
    zone,
    quartier: QUARTIERS[zone][alea(4)],
    compteurs: [{ id: `${PREFIXE[zone]}-${String(1000 + alea(9000))}`, nom: 'Maison', solde: (alea(800) / 10) }],
  });
}
// Quelques abonnés ont un deuxième compteur (commerce).
ABONNES.filter((_, i) => i % 9 === 0).forEach((a) => a.compteurs.push({ id: `${PREFIXE[a.zone]}-${String(1000 + alea(9000))}`, nom: 'Commerce', solde: alea(400) / 10 }));
// Abonné de démonstration avec un numéro facile à retenir.
ABONNES[0].telephone = '+243812345678';

const sansAccent = (t) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const chiffres = (t) => t.replace(/\D/g, '');

// Numéros rattachés après coup (abonné qui a changé de téléphone). En service réel, la demande
// attend qu'un agent vérifie le contrat ou la pièce d'identité ; ici elle est acceptée tout de suite.
const CLE_RATTACH = 'enk-rattachements';
const rattachements = () => { try { return JSON.parse(localStorage.getItem(CLE_RATTACH)) || {}; } catch { return {}; } };
export const parTelephone = (tel) => ABONNES.find((a) => a.telephone === tel)
  || ABONNES.find((a) => a.id === rattachements()[tel]) || null;
export function rattacher(tel, compteur, nomDeclare) {
  const t = parCompteur(compteur);
  if (!t) return null;
  const r = rattachements(); r[tel] = t.abonne.id;
  localStorage.setItem(CLE_RATTACH, JSON.stringify(r));
  return { ...t, nomDeclare };
}
// Exemples affichés sur la page de connexion (démonstration uniquement).
export const EXEMPLES = [0, 5, 10].map((i) => ({ telephone: ABONNES[i].telephone, compteur: ABONNES[i].compteurs[0].id, zone: ABONNES[i].zone }));
export const parCompteur = (num) => {
  const n = chiffres(num);
  for (const a of ABONNES) { const c = a.compteurs.find((x) => chiffres(x.id) === n); if (c) return { abonne: a, compteur: c }; }
  return null;
};

// Recherche au fil de la frappe (intranet uniquement) : nom, numéro de client,
// de compteur ou de téléphone. `zones` limite au périmètre de l'agent (null = toutes).
export function rechercher(texte, zonesAutorisees = null, max = 8) {
  const q = sansAccent(texte.trim());
  if (q.length < 2) return [];
  const qc = chiffres(q);
  return ABONNES.filter((a) => !zonesAutorisees || zonesAutorisees.includes(a.zone)).filter((a) =>
    sansAccent(a.nom).split(' ').some((m) => m.startsWith(q)) || sansAccent(a.nom).startsWith(q)
    || a.id.toLowerCase().includes(q)
    || (qc.length >= 3 && (a.compteurs.some((c) => chiffres(c.id).includes(qc)) || chiffres(a.telephone).includes(qc))),
  ).slice(0, max);
}
