// Énergie du Nord-Kivu — traitement des demandes d'abonnement et des requêtes du service client
// dans l'intranet. Un agent ne voit que les demandes de sa zone (sauf périmètre « Tous les sites »
// ou « Sa direction »). Niveau Consultation : lecture ; Saisie : traitement ; Validation : refus
// d'une demande d'abonnement et réaffectation. Les numéros sont masqués, leur affichage est tracé.
import { $, $$, esc, dateFr, noter, masquer } from './commun.js';
import { zoneNom, TYPES_ABONNEMENT, ETAPES_ABONNEMENT, CATEGORIES_REQUETE, STATUTS_REQUETE, SERVICES_INTERNES } from './config.js';
import { lire, modifier, frise, fil, telLisible } from './guichet.js';
import { tarif, fmtUsd, fmtCdf } from './tarif.js';

let ctx = null, onglet = 'requetes', filtre = 'ouvertes', choisi = null, ecoute = false, surMaj = () => {};

const zonesDe = (c) => (['Tous les sites', 'Sa direction'].includes(c.poste.perimetre) ? null : [c.emp.zone]);
const dansZone = (x, c) => { const z = zonesDe(c); return !z || z.includes(x.zone); };
const cat = (id) => CATEGORIES_REQUETE.find((c) => c.id === id);
const enRetard = (r) => ['Nouvelle', 'En cours'].includes(r.statut) && !r.messages.some((m) => m.de === 'agent') && Date.now() > new Date(r.echeance);
const ouverte = (x) => (x.ref.startsWith('ABO') ? x.statut === 'en cours' : !['Résolue', 'Close'].includes(x.statut));

export function aTraiter(c) {
  if (!c || c.niveau('guichet') < 2) return 0;
  const s = lire();
  return s.requetes.filter((r) => dansZone(r, c) && (r.statut === 'Nouvelle' || enRetard(r))).length
    + s.abonnements.filter((a) => dansZone(a, c) && a.statut === 'en cours' && a.etape === 0).length;
}
export function demarrer(cb) {
  surMaj = cb;
  if (!ecoute) { window.addEventListener('storage', (e) => { if (e.key === 'enk-guichet') { rendre(); surMaj(); } }); ecoute = true; }
}
export const conteneur = () => '<div id="guichet"></div>';
export function monter(c) { ctx = c; rendre(); }
function maj(ref, fn, journal) {
  $$('#fiche textarea, #fiche input').forEach((c) => { c.value = ''; }); // saisie envoyée : ne pas la remettre
  modifier(ref, fn);
  if (journal) noter({ compte: ctx.emp.id, espace: 'employes', resultat: journal, detail: ref });
  rendre(); surMaj();
}

function rendre() {
  const el = $('#guichet'); if (!el || !ctx) return;
  const brouillons = {}; $$('textarea[id], input[id], select[id]', el).forEach((c) => { brouillons[c.id] = c.type === 'checkbox' ? c.checked : c.value; });
  const s = lire(), n = ctx.niveau('guichet'), z = zonesDe(ctx);
  const req = s.requetes.filter((r) => dansZone(r, ctx) && (filtre === 'toutes' || ouverte(r)))
    .sort((a, b) => (cat(b.categorie).prioritaire ? 1 : 0) - (cat(a.categorie).prioritaire ? 1 : 0) || a.echeance.localeCompare(b.echeance));
  const abo = s.abonnements.filter((a) => dansZone(a, ctx) && (filtre === 'toutes' || ouverte(a))).sort((a, b) => a.date.localeCompare(b.date));
  const nNouv = s.requetes.filter((r) => dansZone(r, ctx) && r.statut === 'Nouvelle').length;
  const nAbo = s.abonnements.filter((a) => dansZone(a, ctx) && a.statut === 'en cours' && a.etape === 0).length;
  const x = choisi && (s.requetes.find((r) => r.ref === choisi) || s.abonnements.find((a) => a.ref === choisi));
  el.innerHTML = `<h1>Service client et abonnements</h1>
    <p>Demandes de ${z ? esc(z.map(zoneNom).join(', ')) : 'toutes les zones'} · votre niveau permet ${n >= 3 ? 'de traiter, refuser et réaffecter' : n >= 2 ? 'de traiter' : 'de consulter'}.</p>
    <div class="onglets" role="tablist">
      <button role="tab" type="button" data-onglet="requetes" aria-selected="${onglet === 'requetes'}">Requêtes${nNouv ? ` <span class="compte">${nNouv}</span>` : ''}</button>
      <button role="tab" type="button" data-onglet="abonnements" aria-selected="${onglet === 'abonnements'}">Demandes d'abonnement${nAbo ? ` <span class="compte">${nAbo}</span>` : ''}</button>
    </div>
    <div class="ligne"><label class="statut">Afficher <select id="filtre" data-neuf="1"><option value="ouvertes"${filtre === 'ouvertes' ? ' selected' : ''}>En cours</option><option value="toutes"${filtre === 'toutes' ? ' selected' : ''}>Toutes</option></select></label></div>
    ${x ? (x.ref.startsWith('ABO') ? ficheAbo(x, n) : ficheReq(x, n)) : ''}
    <div class="carte tableau">${onglet === 'requetes' ? tableReq(req) : tableAbo(abo)}</div>
    <p class="aide">Demandes déposées sur les pages publiques de ce navigateur (démonstration). Le numéro du demandeur est masqué ; son affichage est inscrit au journal.</p>`;
  Object.entries(brouillons).forEach(([id, v]) => { const c = document.getElementById(id); if (c && !c.dataset.neuf) { if (c.type === 'checkbox') c.checked = v; else c.value = v; } });
  brancher(el, x, n);
}

const pastilleReq = (r) => `<span class="pastille ${r.statut === 'Nouvelle' ? 'alerte' : r.statut === 'Résolue' || r.statut === 'Close' ? 'ok' : r.statut === 'En attente de votre réponse' ? 'or' : 'bleu'}">${esc(r.statut === 'En attente de votre réponse' ? 'En attente du client' : r.statut)}</span>`;
function tableReq(l) {
  if (!l.length) return '<p class="aide" style="margin:0">Aucune requête.</p>';
  return `<table><thead><tr><th>Référence</th><th>Catégorie</th><th>Objet</th><th>Zone</th><th>Statut</th><th>Réponse attendue</th><th></th></tr></thead><tbody>${l.map((r) => `<tr${r.ref === choisi ? ' class="choisi"' : ''}>
    <td>${esc(r.ref)}${cat(r.categorie).prioritaire ? ' <span class="pastille alerte">priorité</span>' : ''}</td><td>${esc(cat(r.categorie).nom)}</td><td>${esc(r.objet)}</td><td>${esc(zoneNom(r.zone))}</td>
    <td>${pastilleReq(r)}${r.agent ? `<br><span class="aide">${esc(r.agentNom)}</span>` : ''}</td><td${enRetard(r) ? ' class="retard"' : ''}>${dateFr(r.echeance)}${enRetard(r) ? '<br><strong>en retard</strong>' : ''}</td>
    <td><button class="btn lien" type="button" data-ouvrir="${esc(r.ref)}">Ouvrir</button></td></tr>`).join('')}</tbody></table>`;
}
function tableAbo(l) {
  if (!l.length) return '<p class="aide" style="margin:0">Aucune demande d\'abonnement.</p>';
  return `<table><thead><tr><th>Référence</th><th>Déposée</th><th>Type</th><th>Lieu</th><th>Étape</th><th></th></tr></thead><tbody>${l.map((a) => `<tr${a.ref === choisi ? ' class="choisi"' : ''}>
    <td>${esc(a.ref)}</td><td>${dateFr(a.date)}</td><td>${esc(TYPES_ABONNEMENT.find((t) => t.id === a.type).nom)} · ${esc(a.phase)}</td><td>${esc(a.quartier)}, ${esc(zoneNom(a.zone))}</td>
    <td><span class="pastille ${a.statut === 'terminée' ? 'ok' : a.statut === 'en cours' ? (a.etape === 0 ? 'alerte' : 'bleu') : 'alerte'}">${esc(a.statut === 'en cours' ? ETAPES_ABONNEMENT[a.etape].nom : a.statut)}</span></td>
    <td><button class="btn lien" type="button" data-ouvrir="${esc(a.ref)}">Ouvrir</button></td></tr>`).join('')}</tbody></table>`;
}

const contact = (x) => x.telephone ? `<span id="tel-dem">${esc(masquer(x.telephone))}</span> <button class="btn lien" type="button" id="voir-tel">Afficher</button>` : '<em>anonyme</em>';
function ficheReq(r, n) {
  const c = cat(r.categorie);
  return `<div class="carte dossier" id="fiche"><div class="ligne-titre">${pastilleReq(r)} <strong>${esc(r.ref)}</strong> <span class="aide">${esc(c.nom)} · ${dateFr(r.date)} · ${esc(zoneNom(r.zone))}</span>
      <button class="btn lien" type="button" data-fermer style="margin-left:auto">Fermer</button></div>
    <h2>${esc(r.objet)}</h2>
    <p>${esc(r.message).replace(/\n/g, '<br>')}</p>
    <p class="aide">${r.nom ? esc(r.nom) + ' · ' : ''}Téléphone : ${contact(r)} · réponse souhaitée : ${esc(r.canal)}${r.compteur ? ` · compteur ${esc(r.compteur)}` : ''}${r.pieceJointe ? ` · pièce jointe : ${esc(r.pieceJointe)}` : ''}</p>
    <p class="aide">Service : <strong>${esc(r.service)}</strong>${r.agent ? ` · suivie par ${esc(r.agentNom)}` : ''} · réponse attendue avant le ${dateFr(r.echeance)}${r.note ? ` · note du client : ${'★'.repeat(r.note)}` : ''}</p>
    <h3>Échanges avec le client</h3>${fil(r, true)}
    ${(r.notes || []).length ? `<h3>Notes internes</h3><ul class="liste">${r.notes.map((m) => `<li>${esc(m.texte)} <span class="aide">· ${esc(m.nom)} · ${dateFr(m.date)}</span></li>`).join('')}</ul>` : ''}
    ${n >= 2 && r.statut !== 'Close' ? `<div class="etape-form">
      ${!r.agent ? `<button class="btn" type="button" id="prendre">Prendre en charge</button>` : ''}
      <div class="champ" style="margin-top:12px"><label for="reponse">Réponse au client</label><textarea id="reponse" rows="3" placeholder="Visible par le client dans son suivi${r.telephone && r.canal !== 'En ligne seulement' ? ' et envoyée ' + esc(r.canal.toLowerCase()) : ''}"></textarea></div>
      <div class="actions"><button class="btn" type="button" data-repondre="En cours">Envoyer</button>
        <button class="btn clair" type="button" data-repondre="En attente de votre réponse">Envoyer et attendre le client</button>
        <button class="btn clair" type="button" data-repondre="Résolue">Envoyer et marquer résolue</button></div>
      <div class="ligne" style="margin-top:16px"><select id="service">${SERVICES_INTERNES.map((sv) => `<option${sv === r.service ? ' selected' : ''}>${esc(sv)}</option>`).join('')}</select>
        <input id="note-interne" placeholder="Note interne (non visible du client)"><button class="btn clair" type="button" id="transmettre">Transmettre / noter</button></div>
      <p id="msg-fiche" role="status"></p></div>` : ''}
  </div>`;
}
// Lien GPS : coordonnées forcées en nombres, pour qu'aucune valeur stockée ne puisse injecter
// de code dans l'attribut href (defense contre une donnee falsifiee dans le navigateur).
function lienPosition(pos) {
  const lat = Number(pos && pos.lat), lon = Number(pos && pos.lon);
  if (!Number.isFinite(lat) || !Number.isFinite(lon)) return '';
  return ` · <a href="https://www.openstreetmap.org/?mlat=${lat}&mlon=${lon}#map=18/${lat}/${lon}" target="_blank" rel="noopener noreferrer">position GPS</a>`;
}
function ficheAbo(a, n) {
  const t = tarif();
  const e = a.etape, enCours = a.statut === 'en cours';
  const action = !enCours || n < 2 ? '' : [
    `<div class="champ"><label for="date-visite">Date de la visite technique</label><input id="date-visite" type="date" min="${new Date().toISOString().slice(0, 10)}"></div><button class="btn" type="button" data-etape="1">Planifier la visite et prévenir le client</button>`,
    `<div class="champ"><label for="montant-devis">Montant du devis (USD)</label><input id="montant-devis" type="number" min="1" step="any" inputmode="decimal"><span class="aide" id="devis-cdf"></span></div><button class="btn" type="button" data-etape="2">Visite faite : envoyer le devis</button>`,
    `<p class="aide">Vérifiez le paiement dans le système de caisse avant de confirmer.</p><button class="btn" type="button" data-etape="3">Confirmer le paiement des frais</button>`,
    `<div class="champ"><label for="num-compteur">Numéro du compteur posé</label><input id="num-compteur" inputmode="numeric" maxlength="11" placeholder="04-118-0000"></div><button class="btn" type="button" data-etape="4">Compteur posé</button>`,
    `<button class="btn" type="button" data-etape="5">Mettre en service</button>`,
  ][e] || '';
  return `<div class="carte dossier" id="fiche"><div class="ligne-titre"><strong>${esc(a.ref)}</strong> <span class="aide">déposée le ${dateFr(a.date)}</span>
      <button class="btn lien" type="button" data-fermer style="margin-left:auto">Fermer</button></div>
    <h2>${esc(TYPES_ABONNEMENT.find((x) => x.id === a.type).nom)} · ${esc(a.phase)}</h2>
    <div class="tableau"><table><tbody>
      <tr><th>Demandeur</th><td>${a.organisation ? esc(a.organisation) + ' · ' : ''}${esc(a.nom)} · ${contact(a)}${a.email ? ' · ' + esc(a.email) : ''} · ${esc(a.langue)}</td></tr>
      <tr><th>Lieu</th><td>${esc(a.quartier)}, ${esc(zoneNom(a.zone))}${a.adresse ? ' · ' + esc(a.adresse) : ''}<br>${esc(a.repere)}${lienPosition(a.position)}</td></tr>
      <tr><th>Raccordement</th><td>Poteau : ${esc(a.distance)} · ${esc(a.occupation)}${a.occupation === 'Locataire' ? ' (accord du propriétaire à vérifier)' : ''}</td></tr>
      <tr><th>Appareils</th><td>${(a.appareils || []).length ? esc(a.appareils.join(', ')) : '—'}</td></tr>
      ${a.devis != null ? `<tr><th>Devis</th><td>${esc(fmtUsd(a.devis))} (${esc(fmtCdf(a.devis * t.tauxEnk))})</td></tr>` : ''}
      ${a.compteur ? `<tr><th>Compteur</th><td>${esc(a.compteur)}</td></tr>` : ''}
    </tbody></table></div>
    ${frise(a)}
    <h3>Messages</h3>${fil(a, true)}
    ${enCours && n >= 2 ? `<div class="etape-form"><h3>Étape suivante</h3>${action}
      <div class="champ" style="margin-top:16px"><label for="reponse">Message au demandeur</label><textarea id="reponse" rows="2"></textarea></div>
      <div class="actions"><button class="btn clair" type="button" id="envoyer-msg">Envoyer le message</button>
      ${n >= 3 ? `<input id="motif-refus" placeholder="Motif du refus (obligatoire)"><button class="btn clair" type="button" id="refuser">Refuser la demande</button>` : ''}</div>
      <p id="msg-fiche" role="status"></p></div>` : ''}
  </div>`;
}

function brancher(el, x, n) {
  $$('[data-onglet]', el).forEach((b) => b.addEventListener('click', () => { onglet = b.dataset.onglet; choisi = null; rendre(); }));
  $('#filtre', el).addEventListener('change', (e) => { filtre = e.target.value; rendre(); });
  $$('[data-ouvrir]', el).forEach((b) => b.addEventListener('click', () => {
    choisi = b.dataset.ouvrir; noter({ compte: ctx.emp.id, espace: 'employes', resultat: 'demande client ouverte', detail: choisi });
    rendre(); $('#fiche')?.scrollIntoView({ block: 'start' });
  }));
  if (!x) return;
  $('[data-fermer]', el)?.addEventListener('click', () => { choisi = null; rendre(); });
  $('#voir-tel', el)?.addEventListener('click', (e) => { noter({ compte: ctx.emp.id, espace: 'employes', resultat: 'téléphone demandeur affiché', detail: x.ref }); $('#tel-dem').textContent = '+243 ' + telLisible(x.telephone); e.target.remove(); });
  const msg = (t) => { const m = $('#msg-fiche'); if (m) { m.className = 'erreur'; m.textContent = t; } };
  const moi = { de: 'agent', nom: ctx.emp.nom };
  const ici = () => new Date().toISOString();

  // Requêtes
  $('#prendre', el)?.addEventListener('click', () => maj(x.ref, (r) => { r.agent = ctx.emp.id; r.agentNom = ctx.emp.nom; if (r.statut === 'Nouvelle') r.statut = 'En cours'; r.historique.push({ date: ici(), texte: 'Prise en charge', par: ctx.emp.id }); }, 'requête prise en charge'));
  $$('[data-repondre]', el).forEach((b) => b.addEventListener('click', () => {
    const texte = $('#reponse').value.trim();
    if (texte.length < 5) return msg('Écrivez la réponse au client.');
    const statut = b.dataset.repondre;
    maj(x.ref, (r) => {
      r.messages.push({ ...moi, texte, date: ici() });
      if (!r.agent) { r.agent = ctx.emp.id; r.agentNom = ctx.emp.nom; }
      r.statut = statut; r.historique.push({ date: ici(), texte: `Réponse envoyée · ${statut}`, par: ctx.emp.id });
    }, 'réponse au client');
    $('#reponse') && ($('#reponse').value = '');
  }));
  $('#transmettre', el)?.addEventListener('click', () => {
    const service = $('#service').value, note = $('#note-interne').value.trim();
    if (service === x.service && !note) return msg('Choisissez un autre service ou écrivez une note.');
    maj(x.ref, (r) => {
      if (service !== r.service) { r.historique.push({ date: ici(), texte: `Transmise : ${r.service} → ${service}`, par: ctx.emp.id }); r.service = service; }
      if (note) (r.notes = r.notes || []).push({ texte: (service !== x.service ? `[${service}] ` : '') + note, nom: ctx.emp.nom, date: ici() });
    }, 'requête transmise');
  });

  // Abonnements
  $('#montant-devis', el)?.addEventListener('input', (e) => { const v = Number(e.target.value); $('#devis-cdf').textContent = v > 0 ? `soit ${fmtCdf(v * tarif().tauxEnk)} au taux ENK` : ''; });
  $('#num-compteur', el)?.addEventListener('input', (e) => { const d = e.target.value.replace(/\D/g, '').slice(0, 9); e.target.value = [d.slice(0, 2), d.slice(2, 5), d.slice(5)].filter(Boolean).join('-'); });
  $$('[data-etape]', el).forEach((b) => b.addEventListener('click', () => {
    const cible = +b.dataset.etape, extra = $('#reponse').value.trim();
    let texteClient = '', champs = {};
    if (cible === 1) { const d = $('#date-visite').value; if (!d) return msg('Choisissez la date de la visite.'); champs.visite = d; texteClient = `Votre visite technique est prévue le ${new Date(d).toLocaleDateString('fr-FR')}. Préparez votre pièce d'identité et votre titre de propriété ou contrat de bail.`; }
    if (cible === 2) { const v = Number($('#montant-devis').value); if (!(v > 0)) return msg('Indiquez le montant du devis.'); champs.devis = v; texteClient = `Votre devis est prêt : ${fmtUsd(v)} (${fmtCdf(v * tarif().tauxEnk)} au taux ENK). Payez uniquement par les canaux officiels d'ENK.`; }
    if (cible === 3) texteClient = 'Nous avons bien reçu le paiement des frais. La pose du compteur va être programmée.';
    if (cible === 4) { const c = $('#num-compteur').value; if (c.replace(/\D/g, '').length !== 9) return msg('Indiquez les 9 chiffres du compteur.'); champs.compteur = c; texteClient = `Votre compteur ${c} est posé.`; }
    if (cible === 5) texteClient = 'Votre installation est en service. Bienvenue chez ENK ! Achetez du crédit depuis l’espace client.';
    maj(x.ref, (a) => {
      Object.assign(a, champs);
      a.etape = cible; if (cible === 5) a.statut = 'terminée';
      a.historique.push({ etape: cible, date: ici(), texte: ETAPES_ABONNEMENT[cible].nom, par: ctx.emp.id });
      a.messages.push({ ...moi, texte: texteClient + (extra ? '\n' + extra : ''), date: ici() });
    }, `abonnement : ${ETAPES_ABONNEMENT[cible].nom.toLowerCase()}`);
  }));
  $('#envoyer-msg', el)?.addEventListener('click', () => {
    const texte = $('#reponse').value.trim(); if (texte.length < 5) return msg('Écrivez le message.');
    maj(x.ref, (a) => a.messages.push({ ...moi, texte, date: ici() }), 'message au demandeur');
  });
  $('#refuser', el)?.addEventListener('click', () => {
    const motif = $('#motif-refus').value.trim(); if (motif.length < 5) return msg('Indiquez le motif du refus.');
    maj(x.ref, (a) => { a.statut = 'refusée'; a.motif = motif; a.historique.push({ date: ici(), texte: 'Refusée', par: ctx.emp.id }); a.messages.push({ ...moi, texte: `Votre demande ne peut pas être acceptée : ${motif}. Vous pouvez nous contacter au service client.`, date: ici() }); }, 'abonnement refusé');
  });
}
