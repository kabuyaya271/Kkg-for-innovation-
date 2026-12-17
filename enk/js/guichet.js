// Énergie du Nord-Kivu — guichet en ligne : demandes d'abonnement et requêtes du service client.
// Prototype : les demandes sont gardées dans le navigateur (localStorage) et partagées avec
// l'intranet ouvert dans le même navigateur. En service réel, elles vont au serveur d'ENK.
import { $, $$, esc, dateFr, envoyerCode, verifierCode, casesCode } from './commun.js';
import { ETAPES_ABONNEMENT, CATEGORIES_REQUETE } from './config.js';

const CLE = 'enk-guichet';
export const lire = () => { try { return { abonnements: [], requetes: [], ...JSON.parse(localStorage.getItem(CLE)) }; } catch { return { abonnements: [], requetes: [] }; } };
const ecrire = (s) => localStorage.setItem(CLE, JSON.stringify(s));
const maintenant = () => new Date().toISOString();
const reference = (p) => `${p}-${new Date().getFullYear().toString().slice(2)}${String(Math.floor(Math.random() * 1e5)).padStart(5, '0')}`;
export const chiffres = (t) => String(t || '').replace(/\D/g, '');
export const telComplet = (t) => '+243' + chiffres(t).slice(-9);
export const telLisible = (t) => chiffres(t).slice(-9).replace(/(\d{2})(\d{3})(\d{4})/, '$1 $2 $3');

export function creerAbonnement(donnees) {
  const s = lire();
  const a = { ref: reference('ABO'), date: maintenant(), etape: 0, statut: 'en cours', messages: [], ...donnees,
    historique: [{ date: maintenant(), texte: 'Demande reçue', par: 'client' }] };
  s.abonnements.push(a); ecrire(s); return a;
}
export function creerRequete(donnees) {
  const s = lire();
  const cat = CATEGORIES_REQUETE.find((c) => c.id === donnees.categorie);
  const r = { ref: reference('REQ'), date: maintenant(), statut: 'Nouvelle', service: 'Service client',
    echeance: new Date(Date.now() + cat.delaiH * 3600000).toISOString(), messages: [], ...donnees,
    historique: [{ date: maintenant(), texte: 'Requête reçue', par: 'client' }] };
  // Une requête anonyme se suit avec un code secret affiché une seule fois.
  if (!r.telephone) r.codeSuivi = String(Math.floor(100000 + Math.random() * 900000));
  s.requetes.push(r); ecrire(s); return r;
}
// Retrouver une demande : référence + numéro de téléphone (ou code de suivi pour une requête anonyme).
export function trouver(ref, cle) {
  const s = lire(), R = String(ref || '').trim().toUpperCase(), c = chiffres(cle);
  const ok = (x) => x.ref === R && ((x.telephone && chiffres(x.telephone).endsWith(c) && c.length >= 9) || (x.codeSuivi && x.codeSuivi === c));
  return s.abonnements.find(ok) || s.requetes.find(ok) || null;
}
export function modifier(ref, fn) {
  const s = lire();
  const x = s.abonnements.find((a) => a.ref === ref) || s.requetes.find((r) => r.ref === ref);
  if (!x) return null;
  fn(x); ecrire(s); return x;
}
export const estAbonnement = (x) => x.ref.startsWith('ABO');

// ---- Vérification du téléphone par code (simulée) ----
// Monte dans `zone` un bouton « Recevoir un code » et les 6 cases ; renvoie une fonction
// qui dit si le numéro saisi dans `champTel` a été vérifié.
export function verificationTelephone(zone, champTel) {
  zone.innerHTML = `<button class="btn clair" type="button" data-envoyer-code>Recevoir un code de vérification</button>
    <p class="aide" data-info-code role="status"></p>
    <div class="code masque" data-cases role="group" aria-label="Code de vérification"></div>
    <button class="btn clair masque" type="button" data-verifier-code>Vérifier le code</button>
    <p data-etat-code role="status"></p>`;
  const lireCode = casesCode($('[data-cases]', zone));
  let verifie = null;
  $('[data-envoyer-code]', zone).addEventListener('click', () => {
    const t = chiffres(champTel.value);
    if (t.length !== 9) { $('[data-etat-code]', zone).className = 'erreur'; $('[data-etat-code]', zone).textContent = 'Saisissez un numéro à 9 chiffres.'; return; }
    envoyerCode(telComplet(t), $('[data-info-code]', zone));
    $('[data-cases]', zone).classList.remove('masque'); $('[data-verifier-code]', zone).classList.remove('masque');
    $('[data-etat-code]', zone).textContent = '';
    $('[data-cases] input', zone).focus();
  });
  $('[data-verifier-code]', zone).addEventListener('click', () => {
    const t = telComplet(champTel.value), err = verifierCode(t, lireCode()), etat = $('[data-etat-code]', zone);
    if (err) { etat.className = 'erreur'; etat.textContent = err; return; }
    verifie = t;
    etat.className = 'note ok'; etat.textContent = `Numéro ${telLisible(t)} vérifié.`;
    $$('[data-cases], [data-verifier-code], [data-envoyer-code], [data-info-code]', zone).forEach((e) => e.classList.add('masque'));
  });
  champTel.addEventListener('input', () => { if (verifie && verifie !== telComplet(champTel.value)) { verifie = null; zone.querySelector('[data-envoyer-code]').classList.remove('masque'); $('[data-etat-code]', zone).textContent = 'Numéro modifié : vérifiez-le à nouveau.'; $('[data-etat-code]', zone).className = 'aide'; } });
  return () => (verifie && verifie === telComplet(champTel.value) ? verifie : null);
}

// ---- Affichage commun du suivi ----
export function frise(a) {
  if (a.statut === 'refusée' || a.statut === 'annulée') return `<p class="note alerte">Demande ${esc(a.statut)}${a.motif ? ' : ' + esc(a.motif) : ''}.</p>`;
  return `<ol class="frise">${ETAPES_ABONNEMENT.map((e, i) => `<li class="${i < a.etape ? 'fait' : i === a.etape ? (a.statut === 'terminée' ? 'fait' : 'encours') : ''}">
    <strong>${esc(e.nom)}</strong>${(a.historique.find((h) => h.etape === i) || (i === 0 && a.historique[0])) ? `<span>${dateFr((a.historique.find((h) => h.etape === i) || a.historique[0]).date)}</span>` : e.delai ? `<span>${esc(e.delai)}</span>` : ''}</li>`).join('')}</ol>`;
}
export function fil(x, vueAgent = false) {
  if (!x.messages.length) return '<p class="aide">Aucun message pour le moment.</p>';
  return `<div class="fil">${x.messages.map((m) => `<div class="bulle${(m.de === 'agent') !== vueAgent ? '' : ' moi'}"><span class="qui">${m.de === 'agent' ? esc(vueAgent ? m.nom : 'ENK · service client') : 'Client'} · ${dateFr(m.date)}</span>${esc(m.texte).replace(/\n/g, '<br>')}</div>`).join('')}</div>`;
}
