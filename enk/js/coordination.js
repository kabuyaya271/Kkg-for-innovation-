// Énergie du Nord-Kivu — coordination entre postes : présence, messagerie, demandes d'aide,
// d'assistance, d'accord et de supervision, cellule de crise.
// Prototype sans serveur : les données sont partagées entre les onglets d'un même navigateur
// (localStorage). Ouvrez deux onglets avec deux comptes différents pour dialoguer.
// En production : serveur de messagerie (WebSocket), audio WebRTC à faible débit, SMS de secours.
import { $, $$, esc, noter } from './commun.js';
import { EMPLOYES_DEMO, POSTES, ZONES, zoneNom, SUPERVISION, CONVOQUE_CRISE, TYPES_DEMANDE,
  NATURES_CRISE, POSTES_DE_ZONE, PONT_TELEPHONIQUE } from './config.js';

const CLE = 'enk-coord';
const EN_LIGNE_MS = 25000;
const STATUTS = ['Disponible', 'Occupé', 'En intervention', 'En cellule de crise'];
const NIVEAUX_CRISE = ['', 'Niveau 1 · Vigilance', 'Niveau 2 · Alerte', 'Niveau 3 · Crise'];
const URGENCES = ['Normale', 'Urgente', 'Vitale (danger pour des personnes)'];

let moi = null, lieu = '', surMajExterne = () => {}, minuterie = null;
let sous = 'messages', convActive = null, criseActive = null, typePre = null, objetPre = '';
let signature = '', connus = new Set();

// ---------- Stockage partagé ----------
const vide = () => ({ messages: [], demandes: [], crises: [], presence: {}, lus: {} });
function lire() { try { return { ...vide(), ...JSON.parse(localStorage.getItem(CLE)) }; } catch { return vide(); } }
function modifier(fn, { silencieux = false } = {}) {
  const s = lire(); fn(s);
  s.messages = s.messages.slice(-500);
  localStorage.setItem(CLE, JSON.stringify(s));
  if (!silencieux) surMaj(true);
}
const nouvelId = (p) => p + '-' + (Date.now().toString(36) + Math.random().toString(36).slice(2, 4)).slice(-6).toUpperCase();
const heure = (d) => new Date(d).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
const jourHeure = (d) => new Date(d).toLocaleString('fr-FR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });

// ---------- Personnes, présence, relations entre postes ----------
const emp = (id) => EMPLOYES_DEMO.find((e) => e.id === id) || { id, nom: id, poste: 'stagiaire', zone: '' };
const nom = (id) => (id === 'systeme' ? 'ENK' : emp(id).nom);
const enLigne = (id, s) => { const p = s.presence[id]; return !!p && Date.now() - p.vu < EN_LIGNE_MS; };
const statutDe = (id, s) => (enLigne(id, s) ? s.presence[id].statut : 'Hors ligne');
const point = (id, s) => `<span class="point${enLigne(id, s) ? ' on' : ''}" title="${esc(statutDe(id, s))}"></span>`;
const secoursDe = (z) => (ZONES.find((x) => x.id === z) || {}).secours;
// Zone proche : la même, ou l'une est la zone de secours de l'autre.
const zoneProche = (a, b) => a === b || secoursDe(a) === b || secoursDe(b) === a;

export function superviseursDe(e) {
  return EMPLOYES_DEMO.filter((x) => {
    const r = SUPERVISION[x.poste];
    if (!r || x.id === e.id) return false;
    if (r.postes !== '*' && !r.postes.includes(e.poste)) return false;
    return !r.zone || zoneProche(x.zone, e.zone);
  });
}
const equipe = () => EMPLOYES_DEMO.filter((e) => superviseursDe(e).some((x) => x.id === moi.id));

function destinatairesPour(type) {
  const t = TYPES_DEMANDE.find((x) => x.id === type);
  return EMPLOYES_DEMO.filter((e) => e.id !== moi.id && t.postes.includes(e.poste)
    && (t.portee === 'toutes' || !POSTES_DE_ZONE.includes(e.poste) || zoneProche(e.zone, moi.zone)));
}
function convoquesPour(nature, zones) {
  const n = NATURES_CRISE.find((x) => x.id === nature);
  return EMPLOYES_DEMO.filter((e) => n.postes.includes(e.poste)
    && (!POSTES_DE_ZONE.includes(e.poste) || zones.some((z) => zoneProche(e.zone, z))));
}
const peutConvoquer = () => CONVOQUE_CRISE.includes(moi.poste);
const peutAnnoncer = () => ['direction', 'responsable'].includes(moi.poste) || peutConvoquer();

// ---------- Conversations ----------
const dm = (a, b) => 'dm:' + [a, b].sort().join('|');
function titreConv(c, s) {
  if (c === 'general') return 'Tout ENK · annonces';
  if (c.startsWith('zone:')) return 'Équipe ' + zoneNom(c.slice(5));
  if (c.startsWith('dm:')) return nom(c.slice(3).split('|').find((x) => x !== moi.id) || moi.id);
  if (c.startsWith('dem:')) { const d = s.demandes.find((x) => x.id === c.slice(4)); return `Demande ${c.slice(4)}${d ? ' · ' + d.objet : ''}`; }
  if (c.startsWith('crise:')) { const k = s.crises.find((x) => x.id === c.slice(6)); return `Cellule de crise ${c.slice(6)}${k ? ' · ' + k.titre : ''}`; }
  return c;
}
function convsVisibles(s) {
  const l = new Set(['general', 'zone:' + moi.zone]);
  s.messages.forEach((m) => { if (m.conv.startsWith('dm:') && m.conv.includes(moi.id)) l.add(m.conv); });
  if (convActive?.startsWith('dm:')) l.add(convActive);
  s.demandes.forEach((d) => { if (d.par && (d.de === moi.id || d.par === moi.id || (d.suivis || []).includes(moi.id))) l.add('dem:' + d.id); });
  s.crises.forEach((k) => { if (k.convoques.includes(moi.id)) l.add('crise:' + k.id); });
  const dernier = (c) => s.messages.filter((m) => m.conv === c).at(-1)?.date || '';
  return [...l].sort((a, b) => dernier(b).localeCompare(dernier(a)));
}
const nonLus = (c, s) => { const t = s.lus[moi.id]?.[c] || ''; return s.messages.filter((m) => m.conv === c && m.de !== moi.id && m.date > t).length; };
function peutEcrire(c, s) {
  if (c === 'general') return peutAnnoncer();
  if (c.startsWith('crise:')) return s.crises.find((k) => 'crise:' + k.id === c)?.statut === 'ouverte';
  if (c.startsWith('dem:')) return s.demandes.find((d) => 'dem:' + d.id === c)?.statut !== 'close';
  return true;
}
function envoyer(s, conv, texte, de = moi.id) { s.messages.push({ id: nouvelId('M'), conv, de, texte, date: new Date().toISOString() }); }

// Nombre d'éléments qui attendent une action de ma part (affiché sur le menu).
export function aTraiter() {
  const s = lire();
  const messages = convsVisibles(s).reduce((n, c) => n + nonLus(c, s), 0);
  const demandes = s.demandes.filter((d) => ['en attente', 'escaladée'].includes(d.statut) && d.destinataires.includes(moi.id)).length;
  const crises = s.crises.filter((k) => k.statut === 'ouverte' && k.convoques.includes(moi.id) && !k.reponses[moi.id]).length;
  return messages + demandes + crises;
}
export const presence = (id) => { const s = lire(); return { enLigne: enLigne(id, s), statut: statutDe(id, s) }; };

// ---------- Démarrage, présence, mises à jour entre onglets ----------
export function demarrer(employe, lieuDuJour, surMajCb) {
  moi = employe; lieu = lieuDuJour; surMajExterne = surMajCb;
  const s = lire();
  s.messages.forEach((m) => connus.add(m.id));
  s.demandes.forEach((d) => connus.add(cleDemande(d)));
  battre();
  minuterie = setInterval(() => { battre(); surMaj(false); }, 8000);
  window.addEventListener('storage', (e) => { if (e.key === CLE) surMaj(false); });
  if (!$('#toasts')) document.body.insertAdjacentHTML('beforeend', '<div id="toasts" class="toasts" aria-live="polite"></div>');
  surMaj(true);
}
export function arreter() {
  clearInterval(minuterie);
  if (moi) modifier((s) => { delete s.presence[moi.id]; }, { silencieux: true });
}
function battre(statut) {
  modifier((s) => {
    const p = s.presence[moi.id];
    s.presence[moi.id] = { statut: statut || p?.statut || 'Disponible', lieu, vu: Date.now() };
  }, { silencieux: true });
}
const cleDemande = (d) => `${d.id}|${d.statut}|${d.destinataires.length}`;

function surMaj(force) {
  if (!moi) return;
  const s = lire();
  const sig = JSON.stringify([s.messages.length, s.messages.at(-1)?.id, s.demandes, s.crises,
    Object.keys(s.presence).map((k) => [k, statutDe(k, s)])]);
  if (!force && sig === signature) return;
  signature = sig;
  annoncer(s);
  verifierConvocation(s);
  rendre();
  surMajExterne();
}

// Petites notifications pour ce qui arrive d'un autre poste.
function annoncer(s) {
  const visibles = new Set(convsVisibles(s));
  s.messages.forEach((m) => {
    if (connus.has(m.id)) return;
    connus.add(m.id);
    const ouvert = $('#coord') && sous === 'messages' && convActive === m.conv;
    if (m.de !== moi.id && m.de !== 'systeme' && visibles.has(m.conv) && !ouvert)
      toast(`<strong>${esc(nom(m.de))}</strong> · ${esc(titreConv(m.conv, s))}<br>${esc(m.texte.slice(0, 90))}`, () => allerA('messages', { conv: m.conv }));
  });
  s.demandes.forEach((d) => {
    const k = cleDemande(d);
    if (connus.has(k)) return;
    connus.add(k);
    if (['en attente', 'escaladée'].includes(d.statut) && d.destinataires.includes(moi.id) && d.de !== moi.id)
      toast(`<strong>${d.statut === 'escaladée' ? 'Demande escaladée' : 'Nouvelle demande'}</strong> de ${esc(nom(d.de))}<br>${esc(d.objet)}`, () => allerA('demandes'), d.urgence > 0);
    else if (d.de === moi.id && d.par && d.par !== moi.id)
      toast(`Votre demande « ${esc(d.objet)} » : <strong>${esc(d.statut)}</strong> par ${esc(nom(d.par))}`, () => allerA('demandes'));
  });
}
function toast(html, action, urgent = false) {
  const t = document.createElement('div');
  t.className = 'toast' + (urgent ? ' urgent' : '');
  t.innerHTML = `<div>${html}</div><div class="toast-actions"><button type="button" class="btn lien" data-voir>Voir</button><button type="button" class="btn lien" data-fermer aria-label="Fermer">Fermer</button></div>`;
  $('[data-voir]', t).addEventListener('click', () => { action(); t.remove(); });
  $('[data-fermer]', t).addEventListener('click', () => t.remove());
  $('#toasts').append(t);
  setTimeout(() => t.remove(), urgent ? 30000 : 12000);
}

// Convocation à une cellule de crise : fenêtre impossible à manquer.
function verifierConvocation(s) {
  const k = s.crises.find((x) => x.statut === 'ouverte' && x.convoques.includes(moi.id) && !x.reponses[moi.id]);
  let dlg = $('#convocation');
  if (!k) { if (dlg?.open) dlg.close(); return; }
  if (dlg?.open && dlg.dataset.crise === k.id) return;
  if (!dlg) { document.body.insertAdjacentHTML('beforeend', '<dialog id="convocation" class="convocation" role="alertdialog" aria-labelledby="conv-titre"></dialog>'); dlg = $('#convocation'); }
  dlg.dataset.crise = k.id;
  dlg.innerHTML = `<p class="crise-niveau n${k.niveau}">${esc(NIVEAUX_CRISE[k.niveau])}</p>
    <h2 id="conv-titre">Convocation à une cellule de crise</h2>
    <p><strong>${esc(k.titre)}</strong><br>${esc(NATURES_CRISE.find((n) => n.id === k.nature).nom)} · ${esc(k.zones.map(zoneNom).join(', '))}</p>
    <p class="aide">Convoquée par ${esc(nom(k.animateur))} à ${heure(k.date)}. Pont téléphonique si votre connexion est faible : ${esc(PONT_TELEPHONIQUE)}.</p>
    <div class="champ"><label for="motif-indispo">Si vous ne pouvez pas venir</label><select id="motif-indispo">
      <option>En intervention dangereuse, je rappelle dès que possible</option><option>Réseau trop faible, je passe par le pont téléphonique</option>
      <option>En congé ou en repos</option><option>Autre urgence en cours</option></select></div>
    <div class="actions"><button class="btn" type="button" data-rep="rejoint">Je rejoins la cellule</button>
    <button class="btn clair" type="button" data-rep="indisponible">Je suis indisponible</button></div>`;
  $$('[data-rep]', dlg).forEach((b) => b.addEventListener('click', () => {
    const rep = b.dataset.rep === 'rejoint' ? 'rejoint' : 'indisponible : ' + $('#motif-indispo').value;
    dlg.close();
    modifier((st) => {
      const c = st.crises.find((x) => x.id === k.id);
      c.reponses[moi.id] = rep;
      envoyer(st, 'crise:' + k.id, `${nom(moi.id)} ${rep === 'rejoint' ? 'a rejoint la cellule.' : 'est ' + rep + '.'}`, 'systeme');
      if (rep === 'rejoint') st.presence[moi.id] = { ...st.presence[moi.id], statut: 'En cellule de crise', vu: Date.now() };
    });
    if (rep === 'rejoint') allerA('crise', { crise: k.id });
  }));
  dlg.addEventListener('cancel', (e) => e.preventDefault()); // réponse obligatoire
  if (typeof dlg.showModal === 'function') dlg.showModal(); else dlg.setAttribute('open', '');
}

// ---------- Navigation ----------
let ouvrirVue = () => {};
export function surNavigation(fn) { ouvrirVue = fn; }
export function allerA(onglet, { conv, crise, type, objet } = {}) {
  sous = onglet;
  if (conv) convActive = conv;
  if (crise) criseActive = crise;
  if (type) { typePre = type; objetPre = objet || ''; }
  if ($('#coord')) rendre(); else ouvrirVue('coordination');
}
export function ecrireA(id) { allerA('messages', { conv: dm(moi.id, id) }); }

// ---------- Affichage ----------
export const conteneur = () => '<div id="coord"></div>';
export function monter() { rendre(); }

function rendre() {
  const el = $('#coord');
  if (!el) return;
  // Garder la saisie en cours quand un autre poste met à jour les données.
  const saisies = {};
  $$('input[id], textarea[id], select[id]', el).forEach((c) => { saisies[c.id] = c.type === 'checkbox' ? c.checked : c.value; });
  const focus = document.activeElement?.id, pos = document.activeElement?.selectionStart;
  const s = lire();
  if (sous === 'supervision' && !SUPERVISION[moi.poste]) sous = 'messages';
  el.innerHTML = entete(s) + ({ messages: vueMessages, demandes: vueDemandes, crise: vueCrise, supervision: vueSupervision }[sous])(s);
  Object.entries(saisies).forEach(([id, v]) => { const c = document.getElementById(id); if (c && !c.dataset.neuf) { if (c.type === 'checkbox') c.checked = v; else c.value = v; } });
  if (focus && document.getElementById(focus)) { const f = document.getElementById(focus); f.focus(); try { if (pos != null) f.setSelectionRange(pos, pos); } catch { /* select */ } }
  brancher(el, s);
  const fil = $('.fil', el); if (fil) fil.scrollTop = fil.scrollHeight;
}

function entete(s) {
  const crises = s.crises.filter((k) => k.statut === 'ouverte' && k.convoques.includes(moi.id));
  const n = (o) => {
    if (o === 'messages') return convsVisibles(s).reduce((t, c) => t + nonLus(c, s), 0);
    if (o === 'demandes') return s.demandes.filter((d) => ['en attente', 'escaladée'].includes(d.statut) && d.destinataires.includes(moi.id)).length;
    if (o === 'crise') return crises.length;
    return 0;
  };
  const onglets = [['messages', 'Messages'], ['demandes', "Demandes d'aide et d'accord"], ['crise', 'Cellule de crise'],
    ...(SUPERVISION[moi.poste] ? [['supervision', 'Supervision']] : [])];
  return `<div class="coord-tete"><h1>Coordination et crise</h1>
    <label class="statut">Mon statut <select id="mon-statut" data-neuf="1">${STATUTS.map((x) => `<option${s.presence[moi.id]?.statut === x ? ' selected' : ''}>${x}</option>`).join('')}</select></label></div>
    ${crises.map((k) => `<div class="note alerte crise-bandeau"><span><strong>${esc(NIVEAUX_CRISE[k.niveau])}</strong> · cellule de crise ouverte : ${esc(k.titre)} (${esc(k.zones.map(zoneNom).join(', '))})</span>
      <button class="btn" type="button" data-salle="${k.id}">Ouvrir la salle</button></div>`).join('')}
    <div class="onglets" role="tablist">${onglets.map(([id, t]) => `<button role="tab" type="button" data-onglet="${id}" aria-selected="${sous === id}">${t}${n(id) ? ` <span class="compte">${n(id)}</span>` : ''}</button>`).join('')}</div>`;
}

function fil(conv, s) {
  const msgs = s.messages.filter((m) => m.conv === conv);
  return `<div class="fil" aria-live="polite">${msgs.map((m) => m.de === 'systeme'
    ? `<p class="bulle systeme">${esc(m.texte)} · ${heure(m.date)}</p>`
    : `<div class="bulle${m.de === moi.id ? ' moi' : ''}"><span class="qui">${esc(nom(m.de))} · ${heure(m.date)}</span>${esc(m.texte).replace(/\n/g, '<br>')}</div>`).join('')
    || '<p class="aide">Aucun message pour le moment.</p>'}</div>
    ${peutEcrire(conv, s) ? `<form class="saisie" data-envoi="${esc(conv)}"><label class="sr" for="texte-msg">Votre message</label>
      <textarea id="texte-msg" rows="2" placeholder="Écrire un message (Entrée pour envoyer, Maj+Entrée pour aller à la ligne)"></textarea>
      <button class="btn" type="submit">Envoyer</button></form>`
    : `<p class="aide">${conv === 'general' ? 'Seuls la direction, les responsables et les postes de conduite publient des annonces.' : 'Conversation close : lecture seule.'}</p>`}`;
}

function vueMessages(s) {
  const convs = convsVisibles(s);
  if (!convActive || !convs.includes(convActive)) convActive = convs[0];
  const s2 = s; // lecture marquée sans relancer l'affichage
  modifier((st) => { st.lus[moi.id] = { ...(st.lus[moi.id] || {}), [convActive]: new Date().toISOString() }; }, { silencieux: true });
  const collegues = EMPLOYES_DEMO.filter((e) => e.id !== moi.id);
  return `<div class="coord-grille">
    <div class="carte convs">
      <label class="legende" for="nouveau-dm">Écrire à un collègue</label>
      <div class="ligne"><select id="nouveau-dm">${collegues.map((e) => `<option value="${e.id}">${esc(e.nom)} · ${esc(statutDe(e.id, s2))}</option>`).join('')}</select>
      <button class="btn clair" type="button" id="ouvrir-dm">Ouvrir</button></div>
      <ul>${convs.map((c) => `<li><button type="button" data-conv="${esc(c)}" aria-current="${c === convActive}">
        ${c.startsWith('dm:') ? point(c.slice(3).split('|').find((x) => x !== moi.id), s2) : ''}<span>${esc(titreConv(c, s2))}</span>
        ${nonLus(c, s2) && c !== convActive ? `<span class="compte">${nonLus(c, s2)}</span>` : ''}</button></li>`).join('')}</ul>
    </div>
    <div class="carte conv"><h2>${esc(titreConv(convActive, s2))}</h2>${fil(convActive, s2)}
      <p class="aide">Pas de mots de passe, de données de clients ni de plans du réseau dans la messagerie : utilisez les modules prévus.</p></div>
  </div>`;
}

function ligneDemande(d, s, recue) {
  const t = TYPES_DEMANDE.find((x) => x.id === d.type);
  const ouverte = ['en attente', 'escaladée'].includes(d.statut);
  const prise = d.par && d.par !== moi.id ? ` par ${esc(nom(d.par))}` : d.par ? ' par vous' : '';
  let actions = '';
  if (recue && ouverte) actions = t.mode === 'decision'
    ? `<input id="motif-${d.id}" placeholder="Motif ou condition (obligatoire si refus)"><button class="btn" type="button" data-decider="${d.id}" data-rep="accordée">Accorder</button><button class="btn clair" type="button" data-decider="${d.id}" data-rep="refusée">Refuser</button>`
    : `<button class="btn" type="button" data-prendre="${d.id}">Je m'en charge</button>`;
  if (!recue && ouverte) actions = `<button class="btn clair" type="button" data-escalader="${d.id}">Escalader vers mon superviseur</button><button class="btn lien" type="button" data-clore="${d.id}">Annuler</button>`;
  if (d.statut === 'prise en charge' && (d.de === moi.id || d.par === moi.id)) actions = `<button class="btn clair" type="button" data-discuter="${d.id}">Discuter</button><button class="btn lien" type="button" data-clore="${d.id}">Marquer comme résolue</button>`;
  if (d.type === 'crise' && d.statut === 'accordée' && d.par === moi.id && !s.crises.some((k) => k.demande === d.id)) actions = `<button class="btn" type="button" data-convoquer-depuis="${d.id}">Convoquer la cellule</button>`;
  const enLigneN = d.destinataires.filter((x) => enLigne(x, s)).length;
  return `<li class="demande${d.urgence ? ' urgente' : ''}">
    <div><span class="pastille ${d.statut === 'accordée' || d.statut === 'prise en charge' ? 'ok' : d.statut === 'refusée' ? 'alerte' : d.statut === 'escaladée' ? 'or' : 'bleu'}">${esc(d.statut)}${prise}</span>
      ${d.urgence ? `<span class="pastille alerte">${esc(URGENCES[d.urgence])}</span>` : ''} <span class="aide">${esc(d.id)} · ${jourHeure(d.date)}</span></div>
    <strong>${esc(d.objet)}</strong>
    <span class="aide">${esc(t.nom)} · ${recue ? `de ${esc(nom(d.de))} (${esc(zoneNom(emp(d.de).zone))})` : `envoyée à ${d.destinataires.length} personne(s), ${enLigneN} en ligne`}</span>
    ${d.detail ? `<p>${esc(d.detail)}</p>` : ''}${d.reponse ? `<p class="aide">Réponse : ${esc(d.reponse)}</p>` : ''}
    ${actions ? `<div class="actions">${actions}</div>` : ''}</li>`;
}

function vueDemandes(s) {
  const type = typePre || 'renfort';
  const recues = s.demandes.filter((d) => d.destinataires.includes(moi.id) && d.de !== moi.id).reverse();
  const envoyees = s.demandes.filter((d) => d.de === moi.id).reverse();
  return `<div class="coord-grille">
    <form class="carte" id="form-demande" novalidate><h2>Nouvelle demande</h2>
      <div class="champ"><label for="type-demande">Nature</label><select id="type-demande">${TYPES_DEMANDE.map((t) => `<option value="${t.id}"${t.id === type ? ' selected' : ''}>${esc(t.nom)}</option>`).join('')}</select></div>
      <div class="champ"><label for="objet-demande">Objet</label><input id="objet-demande" maxlength="120" value="${esc(objetPre)}" placeholder="Ex. : transformateur en feu à Kipese, besoin de 2 techniciens"></div>
      <div class="champ"><label for="detail-demande">Précisions (facultatif)</label><textarea id="detail-demande" maxlength="600"></textarea></div>
      <div class="champ"><label for="urgence-demande">Urgence</label><select id="urgence-demande">${URGENCES.map((u, i) => `<option value="${i}">${u}</option>`).join('')}</select></div>
      <p class="aide" id="dest-demande"></p><p id="msg-demande" role="status"></p>
      <button class="btn plein" type="submit">Envoyer la demande</button></form>
    <div class="carte"><h2>Reçues</h2><ul class="demandes">${recues.map((d) => ligneDemande(d, s, true)).join('') || '<li class="aide">Aucune demande reçue.</li>'}</ul>
      <h2 style="margin-top:24px">Envoyées</h2><ul class="demandes">${envoyees.map((d) => ligneDemande(d, s, false)).join('') || '<li class="aide">Aucune demande envoyée.</li>'}</ul></div>
  </div>`;
}

function formCrise(s) {
  const zonesDef = [moi.zone];
  const pre = convoquesPour('reseau', zonesDef);
  return `<form class="carte" id="form-crise" novalidate><h2>Convoquer une cellule de crise</h2>
    <div class="champ"><label for="titre-crise">Situation</label><input id="titre-crise" maxlength="120" value="${esc(objetPre)}" placeholder="Ex. : coupure générale Butembo, poste source hors service"></div>
    <div class="grille" style="gap:12px">
      <div class="champ"><label for="nature-crise">Nature</label><select id="nature-crise">${NATURES_CRISE.map((n) => `<option value="${n.id}">${esc(n.nom)}</option>`).join('')}</select></div>
      <div class="champ"><label for="niveau-crise">Niveau</label><select id="niveau-crise">${[1, 2, 3].map((n) => `<option value="${n}"${n === 2 ? ' selected' : ''}>${NIVEAUX_CRISE[n]}</option>`).join('')}</select></div></div>
    <fieldset><legend class="legende">Zones touchées</legend><div class="choix">${ZONES.map((z) => `<label><input type="checkbox" id="zc-${z.id}" value="${z.id}"${zonesDef.includes(z.id) ? ' checked' : ''}>${esc(z.nom)}</label>`).join('')}</div></fieldset>
    <fieldset><legend class="legende">Personnes convoquées <span class="aide">(proposées selon la nature et les zones, modifiables)</span></legend>
      <div id="liste-convoques" class="convoques">${listeConvoques(pre, s)}</div></fieldset>
    <div class="champ"><label for="odj-crise">Premier message (ordre du jour)</label><textarea id="odj-crise" maxlength="600" placeholder="Ce que l'on sait, ce qu'il faut décider en premier"></textarea></div>
    <p id="msg-crise" role="status"></p>
    <button class="btn plein" type="submit">Convoquer maintenant</button>
    <p class="aide">Les personnes hors ligne reçoivent un SMS avec le numéro du pont téléphonique (simulé).</p></form>`;
}
const listeConvoques = (ids, s) => EMPLOYES_DEMO.map((e) => `<label class="case"><input type="checkbox" id="cv-${e.id}" value="${e.id}"${ids.some((x) => x.id === e.id) || e.id === moi.id ? ' checked' : ''}${e.id === moi.id ? ' disabled' : ''}>
  ${point(e.id, s)} ${esc(e.nom)} <span class="aide">${esc(POSTES[e.poste].nom)} · ${esc(zoneNom(e.zone))}</span></label>`).join('');

function salle(k, s) {
  const anime = k.animateur === moi.id;
  const membre = k.reponses[moi.id] === 'rejoint' || anime;
  const duree = Math.round(((k.fin ? new Date(k.fin) : Date.now()) - new Date(k.date)) / 60000);
  return `<div class="carte salle">
    <div class="ligne-titre"><span class="crise-niveau n${k.niveau}">${esc(NIVEAUX_CRISE[k.niveau])}</span><span class="pastille ${k.statut === 'ouverte' ? 'alerte' : ''}">${k.statut === 'ouverte' ? 'En cours' : 'Close'} · ${duree} min</span></div>
    <h2>${esc(k.titre)}</h2>
    <p class="aide">${esc(NATURES_CRISE.find((n) => n.id === k.nature).nom)} · ${esc(k.zones.map(zoneNom).join(', '))} · animée par ${esc(nom(k.animateur))} · ouverte le ${jourHeure(k.date)}</p>
    ${k.statut === 'ouverte' ? `<div class="note info audio">${k.audio.includes(moi.id)
      ? `Vous êtes dans l'audioconférence (simulée) avec ${k.audio.length - 1} autre(s) personne(s). <button class="btn clair" type="button" data-audio="${k.id}">Quitter l'audio</button>`
      : `Audioconférence : ${k.audio.length} personne(s). Audio seul, adapté aux réseaux faibles ; pont téléphonique : ${esc(PONT_TELEPHONIQUE)}. ${membre ? `<button class="btn" type="button" data-audio="${k.id}">Rejoindre l'audio</button>` : ''}`}</div>` : ''}
    ${k.cr ? `<div class="note ok"><strong>Compte rendu</strong><br>${esc(k.cr).replace(/\n/g, '<br>')}</div>` : ''}
  </div>
  <div class="coord-grille egal">
    <div class="carte"><h2>Participants</h2><div class="tableau"><table><thead><tr><th>Personne</th><th>Réponse</th><th>Présence</th></tr></thead><tbody>
      ${k.convoques.map((id) => `<tr><td>${esc(nom(id))}<br><span class="aide">${esc(POSTES[emp(id).poste].nom)} · ${esc(zoneNom(emp(id).zone))}</span></td>
        <td><span class="pastille ${k.reponses[id] === 'rejoint' ? 'ok' : k.reponses[id] ? 'or' : ''}">${esc(k.reponses[id] || 'en attente')}</span></td>
        <td>${point(id, s)} ${esc(statutDe(id, s))}${k.audio.includes(id) ? ' · en audio' : ''}${k.sms.includes(id) ? '<br><span class="aide">SMS envoyé</span>' : ''}</td></tr>`).join('')}
    </tbody></table></div>
    ${anime && k.statut === 'ouverte' ? `<div class="ligne"><select id="ajout-convoque">${EMPLOYES_DEMO.filter((e) => !k.convoques.includes(e.id)).map((e) => `<option value="${e.id}">${esc(e.nom)}</option>`).join('')}</select><button class="btn clair" type="button" data-ajouter="${k.id}">Convoquer aussi</button></div>` : ''}
    <h2 style="margin-top:24px">Main courante</h2>
    <ol class="main-courante">${k.mainCourante.map((e) => `<li><span class="pastille ${e.type === 'Décision' ? 'ok' : e.type === 'Action' ? 'bleu' : ''}">${esc(e.type)}</span> ${esc(e.texte)}${e.qui ? ` <span class="aide">→ ${esc(nom(e.qui))}</span>` : ''}<br><span class="aide">${heure(e.date)} · ${esc(nom(e.par))}</span></li>`).join('') || '<li class="aide">Rien d’inscrit.</li>'}</ol>
    ${membre && k.statut === 'ouverte' ? `<form id="form-mc" data-crise="${k.id}" novalidate>
      <div class="ligne"><select id="type-mc"><option>Information</option><option>Action</option>${anime ? '<option>Décision</option>' : ''}</select>
      <select id="qui-mc"><option value="">Personne chargée (facultatif)</option>${k.convoques.map((id) => `<option value="${id}">${esc(nom(id))}</option>`).join('')}</select></div>
      <div class="ligne"><input id="texte-mc" maxlength="300" placeholder="Ex. : délestage de Vulamba jusqu'à 18 h"><button class="btn" type="submit">Inscrire</button></div></form>` : ''}
    ${anime && k.statut === 'ouverte' ? `<form id="form-clore" data-crise="${k.id}" novalidate style="margin-top:24px"><div class="champ"><label for="cr-crise">Compte rendu de clôture</label>
      <textarea id="cr-crise" placeholder="Cause, décisions prises, retour à la normale, suites à donner"></textarea></div><p id="msg-clore" role="status"></p>
      <button class="btn clair" type="submit">Clore la cellule de crise</button></form>` : ''}
    </div>
    <div class="carte conv"><h2>Fil de la cellule</h2>${membre || k.statut !== 'ouverte' ? fil('crise:' + k.id, s) : '<p class="aide">Répondez à la convocation pour suivre le fil.</p>'}</div>
  </div>`;
}

function vueCrise(s) {
  const miennes = s.crises.filter((k) => k.convoques.includes(moi.id)).reverse();
  const ouvertes = miennes.filter((k) => k.statut === 'ouverte');
  if (criseActive === 'nouvelle' && !peutConvoquer()) criseActive = null;
  if (!criseActive || (criseActive !== 'nouvelle' && !miennes.some((k) => k.id === criseActive))) criseActive = ouvertes[0]?.id || null;
  const choix = `<div class="ligne crises-liste">${miennes.map((k) => `<button type="button" class="btn ${k.id === criseActive ? '' : 'clair'}" data-salle="${k.id}">${esc(k.id)} · ${k.statut === 'ouverte' ? 'en cours' : 'close'}</button>`).join('')}
    ${peutConvoquer() ? `<button type="button" class="btn or" data-nouvelle-crise>Convoquer une cellule</button>` : ''}</div>`;
  const regle = peutConvoquer()
    ? '<p class="aide">Votre poste peut convoquer une cellule de crise.</p>'
    : `<div class="note info">Votre poste ne convoque pas directement une cellule de crise. Vous pouvez la demander : la direction, les responsables, le centre de conduite et la sécurité informatique la reçoivent. <button type="button" class="btn lien" data-demander-crise>Demander une convocation</button></div>`;
  const k = s.crises.find((x) => x.id === criseActive);
  return choix + regle + (criseActive === 'nouvelle' ? formCrise(s) : k ? salle(k, s)
    : '<div class="carte"><p style="margin:0">Aucune cellule de crise ne vous concerne pour le moment.</p></div>');
}

function vueSupervision(s) {
  const eq = equipe();
  const r = SUPERVISION[moi.poste];
  return `<div class="note info">Vous supervisez : ${r.postes === '*' ? 'tous les postes' : esc(r.postes.map((p) => POSTES[p].nom).join(', '))}${r.zone ? ' de votre zone et de sa zone de secours' : ''}.
    Vous voyez la présence et les demandes de votre équipe, pas le contenu de leurs conversations privées.</div>
    <div class="carte tableau"><table><thead><tr><th>Personne</th><th>Poste · zone</th><th>Présence</th><th>Demandes en cours</th><th></th></tr></thead><tbody>
    ${eq.map((e) => { const enCours = s.demandes.filter((d) => d.de === e.id && ['en attente', 'escaladée', 'prise en charge'].includes(d.statut));
      return `<tr><td>${esc(e.nom)}</td><td>${esc(POSTES[e.poste].nom)} · ${esc(zoneNom(e.zone))}</td><td>${point(e.id, s)} ${esc(statutDe(e.id, s))}${s.presence[e.id] && enLigne(e.id, s) ? `<br><span class="aide">${esc(s.presence[e.id].lieu)}</span>` : ''}</td>
      <td>${enCours.map((d) => `<span class="pastille ${d.statut === 'escaladée' ? 'or' : 'bleu'}">${esc(d.statut)}</span> ${esc(d.objet)}`).join('<br>') || '—'}</td>
      <td><button class="btn lien" type="button" data-ecrire="${e.id}">Écrire</button></td></tr>`; }).join('') || '<tr><td colspan="5">Personne à superviser parmi les comptes de démonstration.</td></tr>'}
    </tbody></table></div>`;
}

// ---------- Actions ----------
function brancher(el, s) {
  $('#mon-statut', el)?.addEventListener('change', (e) => { battre(e.target.value); surMaj(true); });
  $$('[data-onglet]', el).forEach((b) => b.addEventListener('click', () => { sous = b.dataset.onglet; rendre(); }));
  $$('[data-salle]', el).forEach((b) => b.addEventListener('click', () => allerA('crise', { crise: b.dataset.salle })));
  $$('[data-conv]', el).forEach((b) => b.addEventListener('click', () => { convActive = b.dataset.conv; rendre(); }));
  $$('[data-ecrire]', el).forEach((b) => b.addEventListener('click', () => ecrireA(b.dataset.ecrire)));
  $('#ouvrir-dm', el)?.addEventListener('click', () => ecrireA($('#nouveau-dm').value));

  // Envoi d'un message
  $$('form[data-envoi]', el).forEach((f) => {
    const zone = $('textarea', f);
    zone.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); f.requestSubmit(); } });
    f.addEventListener('submit', (e) => {
      e.preventDefault();
      const texte = zone.value.trim(); if (!texte) return;
      zone.value = '';
      modifier((st) => envoyer(st, f.dataset.envoi, texte));
      $('#texte-msg')?.focus();
    });
  });

  // Demandes
  const typeSel = $('#type-demande', el);
  const majDest = () => {
    const d = destinatairesPour(typeSel.value);
    $('#dest-demande').innerHTML = d.length ? 'Sera envoyée à : ' + d.map((e) => `${point(e.id, s)} ${esc(e.nom)}`).join(', ') : 'Aucun destinataire pour cette nature dans votre zone : elle ira à votre superviseur.';
  };
  if (typeSel) { majDest(); typeSel.addEventListener('change', () => { typePre = typeSel.value; majDest(); }); }
  $('#form-demande', el)?.addEventListener('submit', (e) => {
    e.preventDefault();
    const objet = $('#objet-demande').value.trim(), msg = $('#msg-demande');
    if (objet.length < 5) { msg.className = 'erreur'; msg.textContent = "Décrivez l'objet en quelques mots."; return; }
    let dest = destinatairesPour(typeSel.value).map((x) => x.id);
    if (!dest.length) dest = superviseursDe(moi).map((x) => x.id);
    const d = { id: nouvelId('DM'), type: typeSel.value, objet, detail: $('#detail-demande').value.trim(), urgence: +$('#urgence-demande').value,
      de: moi.id, date: new Date().toISOString(), destinataires: dest, statut: 'en attente', suivis: [] };
    $('#objet-demande').value = ''; $('#detail-demande').value = ''; typePre = null; objetPre = '';
    connus.add(cleDemande(d));
    modifier((st) => st.demandes.push(d));
  });
  $$('[data-prendre]', el).forEach((b) => b.addEventListener('click', () => {
    const id = b.dataset.prendre;
    modifier((st) => {
      const d = st.demandes.find((x) => x.id === id);
      if (!['en attente', 'escaladée'].includes(d.statut)) return; // déjà prise par quelqu'un d'autre
      d.statut = 'prise en charge'; d.par = moi.id;
      envoyer(st, 'dem:' + id, `${nom(moi.id)} a pris en charge la demande « ${d.objet} ».`, 'systeme');
    });
    allerA('messages', { conv: 'dem:' + id });
  }));
  $$('[data-decider]', el).forEach((b) => b.addEventListener('click', () => {
    const id = b.dataset.decider, rep = b.dataset.rep, motif = $('#motif-' + id).value.trim();
    if (rep === 'refusée' && !motif) { $('#motif-' + id).focus(); $('#motif-' + id).setAttribute('aria-invalid', 'true'); return; }
    modifier((st) => {
      const d = st.demandes.find((x) => x.id === id);
      if (!['en attente', 'escaladée'].includes(d.statut)) return;
      d.statut = rep; d.par = moi.id; d.reponse = motif;
      envoyer(st, 'dem:' + id, `${nom(moi.id)} : demande ${rep}${motif ? ' — ' + motif : ''}.`, 'systeme');
    });
    noter({ compte: moi.id, espace: 'employes', resultat: 'demande ' + rep, detail: id });
    if (rep === 'accordée' && lire().demandes.find((x) => x.id === id).type === 'crise') convoquerDepuis(id);
  }));
  $$('[data-convoquer-depuis]', el).forEach((b) => b.addEventListener('click', () => convoquerDepuis(b.dataset.convoquerDepuis)));
  $$('[data-escalader]', el).forEach((b) => b.addEventListener('click', () => {
    modifier((st) => {
      const d = st.demandes.find((x) => x.id === b.dataset.escalader);
      let sup = superviseursDe(moi).map((x) => x.id);
      if (!sup.length) sup = EMPLOYES_DEMO.filter((x) => x.poste === 'direction').map((x) => x.id);
      d.destinataires = [...new Set([...d.destinataires, ...sup])];
      d.suivis = [...new Set([...(d.suivis || []), ...sup])];
      d.statut = 'escaladée';
    });
  }));
  $$('[data-clore]', el).forEach((b) => b.addEventListener('click', () => modifier((st) => {
    const d = st.demandes.find((x) => x.id === b.dataset.clore);
    d.statut = 'close';
    envoyer(st, 'dem:' + d.id, `${nom(moi.id)} a clos la demande.`, 'systeme');
  })));
  $$('[data-discuter]', el).forEach((b) => b.addEventListener('click', () => allerA('messages', { conv: 'dem:' + b.dataset.discuter })));
  $('[data-demander-crise]', el)?.addEventListener('click', () => allerA('demandes', { type: 'crise' }));

  // Cellule de crise
  $('[data-nouvelle-crise]', el)?.addEventListener('click', () => { criseActive = 'nouvelle'; rendre(); });
  const fc = $('#form-crise', el);
  if (fc) {
    const zones = () => $$('input[id^="zc-"]', fc).filter((c) => c.checked).map((c) => c.value);
    const maj = () => { $('#liste-convoques').innerHTML = listeConvoques(convoquesPour($('#nature-crise').value, zones()), lire()); };
    $('#nature-crise').addEventListener('change', maj);
    $$('input[id^="zc-"]', fc).forEach((c) => c.addEventListener('change', maj));
    fc.addEventListener('submit', (e) => {
      e.preventDefault();
      const titre = $('#titre-crise').value.trim(), msg = $('#msg-crise');
      if (titre.length < 5) { msg.className = 'erreur'; msg.textContent = 'Décrivez la situation en quelques mots.'; return; }
      if (!zones().length) { msg.className = 'erreur'; msg.textContent = 'Cochez au moins une zone touchée.'; return; }
      const conv = [...new Set([moi.id, ...$$('input[id^="cv-"]', fc).filter((c) => c.checked).map((c) => c.value)])];
      const st0 = lire();
      const k = { id: nouvelId('CR'), titre, nature: $('#nature-crise').value, niveau: +$('#niveau-crise').value, zones: zones(),
        animateur: moi.id, date: new Date().toISOString(), convoques: conv, reponses: { [moi.id]: 'rejoint' }, audio: [], mainCourante: [],
        sms: conv.filter((id) => id !== moi.id && !enLigne(id, st0)), statut: 'ouverte', demande: fc.dataset.demande || null };
      const odj = $('#odj-crise').value.trim();
      criseActive = k.id; objetPre = '';
      modifier((st) => {
        st.crises.push(k);
        envoyer(st, 'crise:' + k.id, `Cellule convoquée par ${nom(moi.id)} : ${conv.length} personne(s).${k.sms.length ? ` SMS envoyé à ${k.sms.length} personne(s) hors ligne.` : ''}`, 'systeme');
        if (odj) envoyer(st, 'crise:' + k.id, odj);
        st.presence[moi.id] = { ...st.presence[moi.id], statut: 'En cellule de crise', vu: Date.now() };
      });
      noter({ compte: moi.id, espace: 'employes', resultat: 'cellule de crise convoquée', detail: `${k.id} · ${k.zones.map(zoneNom).join(', ')}` });
    });
  }
  $$('[data-audio]', el).forEach((b) => b.addEventListener('click', () => modifier((st) => {
    const k = st.crises.find((x) => x.id === b.dataset.audio);
    const dedans = k.audio.includes(moi.id);
    k.audio = dedans ? k.audio.filter((x) => x !== moi.id) : [...k.audio, moi.id];
    envoyer(st, 'crise:' + k.id, `${nom(moi.id)} ${dedans ? "a quitté" : 'a rejoint'} l'audioconférence.`, 'systeme');
  })));
  $$('[data-ajouter]', el).forEach((b) => b.addEventListener('click', () => {
    const id = $('#ajout-convoque').value; if (!id) return;
    modifier((st) => {
      const k = st.crises.find((x) => x.id === b.dataset.ajouter);
      k.convoques.push(id);
      if (!enLigne(id, st)) k.sms.push(id);
      envoyer(st, 'crise:' + k.id, `${nom(id)} a été convoqué(e) par ${nom(moi.id)}.`, 'systeme');
    });
  }));
  $('#form-mc', el)?.addEventListener('submit', (e) => {
    e.preventDefault();
    const texte = $('#texte-mc').value.trim(); if (!texte) return;
    const entree = { type: $('#type-mc').value, texte, qui: $('#qui-mc').value, par: moi.id, date: new Date().toISOString() };
    $('#texte-mc').value = '';
    modifier((st) => {
      const k = st.crises.find((x) => x.id === e.target.dataset.crise);
      k.mainCourante.push(entree);
      envoyer(st, 'crise:' + k.id, `${entree.type} inscrite par ${nom(moi.id)} : ${texte}${entree.qui ? ' → ' + nom(entree.qui) : ''}`, 'systeme');
    });
  });
  $('#form-clore', el)?.addEventListener('submit', (e) => {
    e.preventDefault();
    const cr = $('#cr-crise').value.trim();
    if (cr.length < 10) { $('#msg-clore').className = 'erreur'; $('#msg-clore').textContent = 'Rédigez le compte rendu avant de clore.'; return; }
    modifier((st) => {
      const k = st.crises.find((x) => x.id === e.target.dataset.crise);
      k.statut = 'close'; k.cr = cr; k.fin = new Date().toISOString(); k.audio = [];
      envoyer(st, 'crise:' + k.id, `Cellule close par ${nom(moi.id)}.`, 'systeme');
      Object.values(st.presence).forEach((p) => { if (p.statut === 'En cellule de crise') p.statut = 'Disponible'; });
    });
    noter({ compte: moi.id, espace: 'employes', resultat: 'cellule de crise close', detail: e.target.dataset.crise });
  });
}

function convoquerDepuis(idDemande) {
  const d = lire().demandes.find((x) => x.id === idDemande);
  sous = 'crise'; criseActive = 'nouvelle'; objetPre = d.objet;
  rendre();
  const f = $('#form-crise'); if (f) f.dataset.demande = idDemande;
}
