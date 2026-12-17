// Énergie du Nord-Kivu — décisions sur le personnel : recruter, engager un prestataire, sanctionner,
// suspendre, licencier, muter, promouvoir. Chaque dossier suit un circuit fixé dans config.js
// (ACTES_RH) : celui qui propose ne décide pas seul, les RH contrôlent la procédure, personne ne
// décide pour lui-même, chaque étape est datée, signée et inscrite au journal.
// Prototype : dossiers partagés entre les onglets du navigateur (localStorage).
import { $, $$, esc, dateFr, noter } from './commun.js';
import { EMPLOYES_DEMO, POSTES, zoneNom, ACTES_RH, SEUIL_PRESTATAIRE } from './config.js';
import { superviseursDe } from './coordination.js';

const CLE = 'enk-decisions';
let moi = null, surMajExterne = () => {}, choisi = null, ecoute = false;

const lire = () => { try { return { dossiers: [], delegations: [], ...JSON.parse(localStorage.getItem(CLE)) }; } catch { return { dossiers: [], delegations: [] }; } };
function modifier(fn) { const s = lire(); fn(s); localStorage.setItem(CLE, JSON.stringify(s)); rendre(); surMajExterne(); }
const nouvelId = () => 'RH-' + (Date.now().toString(36) + Math.random().toString(36).slice(2, 4)).slice(-6).toUpperCase();
const emp = (id) => EMPLOYES_DEMO.find((e) => e.id === id);
const nom = (id) => emp(id)?.nom || id;
const acte = (id) => ACTES_RH.find((a) => a.id === id);
const seuil = () => `${SEUIL_PRESTATAIRE.montant} ${SEUIL_PRESTATAIRE.devise}${SEUIL_PRESTATAIRE.aFixer ? ' [à fixer par ENK]' : ''}`;
const aujourdhui = () => new Date().toISOString().slice(0, 10);

// ---------- Règles ----------
const delegation = (id, s) => s.delegations.find((d) => d.a === id && !d.revoquee && d.jusqu >= aujourdhui());
// Personnes qu'un proposeur peut viser : celles qu'il supervise ; jamais lui-même ni la direction
// (le cas d'un membre de la direction relève du conseil d'administration).
const ciblesPossibles = () => EMPLOYES_DEMO.filter((e) => e.id !== moi.id && e.poste !== 'direction'
  && (moi.poste === 'direction' || superviseursDe(e).some((x) => x.id === moi.id)));
const peutProposer = () => ACTES_RH.some((a) => a.proposent.includes(moi.poste));

function postesEtape(d, etape) {
  let p = [...etape.postes];
  if (etape.sousSeuil && d.montant != null && d.montant <= SEUIL_PRESTATAIRE.montant) p = [...p, ...etape.sousSeuil];
  return p;
}
// Pourquoi je ne peux pas agir sur l'étape en cours (null si je peux).
function empechement(d, s) {
  if (d.statut !== 'en cours') return 'dossier terminé';
  const etape = acte(d.acte).circuit[d.etape];
  const postes = postesEtape(d, etape);
  const delegue = postes.includes('direction') && delegation(moi.id, s);
  if (!postes.includes(moi.poste) && !delegue) return 'autre poste';
  if (d.concerne === moi.id) return 'vous êtes la personne concernée';
  if (horsPerimetre(d, s)) return 'agent hors de votre périmètre';
  if (etape.type === 'decision') {
    const propDecide = etape.proposeur || (etape.sousSeuil && postes.includes(moi.poste) && etape.sousSeuil.includes(moi.poste));
    if (d.propose === moi.id && !propDecide) return 'celui qui propose ne décide pas';
    if (d.historique.some((h) => h.par === moi.id && h.type !== 'proposition' && h.type !== 'decision')) return 'vous avez déjà donné un avis sur ce dossier';
  }
  return null;
}
// Un responsable n'intervient que sur les agents qu'il supervise (sauf délégation du directeur général).
const horsPerimetre = (d, s) => moi.poste === 'responsable' && d.concerne && d.propose !== moi.id && !delegation(moi.id, s)
  && !superviseursDe(emp(d.concerne)).some((x) => x.id === moi.id);
const visible = (d, s) => d.propose === moi.id || (d.concerne === moi.id && d.notifie) || (!horsPerimetre(d, s) && d.concerne !== moi.id && (acte(d.acte).circuit.some((e) => postesEtape(d, e).includes(moi.poste))
  || (delegation(moi.id, s) && acte(d.acte).circuit.some((e) => e.postes.includes('direction')))));

export function aTraiter() {
  if (!moi) return 0;
  const s = lire();
  return s.dossiers.filter((d) => !empechement(d, s)).length
    + s.dossiers.filter((d) => d.concerne === moi.id && d.notifie && !d.accuse).length;
}

// Passe les étapes automatiques (notification) et clôt le dossier à la fin du circuit.
function avancer(d) {
  const circuit = acte(d.acte).circuit;
  d.etape += 1;
  while (d.etape < circuit.length && circuit[d.etape].type === 'notification') {
    d.notifie = new Date().toISOString();
    d.historique.push({ index: d.etape, type: 'notification', par: 'systeme', action: "Notifiée à l'agent", date: d.notifie });
    d.etape += 1;
  }
  if (d.etape >= circuit.length) d.statut = d.refuse ? 'refusé' : 'terminé';
}

// ---------- Démarrage ----------
export function demarrer(employe, cb) {
  moi = employe; surMajExterne = cb;
  if (!ecoute) { window.addEventListener('storage', (e) => { if (e.key === CLE) { rendre(); surMajExterne(); } }); ecoute = true; }
}
export const conteneur = () => '<div id="decisions"></div>';
export function monter() { rendre(); }

// ---------- Affichage ----------
function rendre() {
  const el = $('#decisions');
  if (!el) return;
  const saisies = {};
  $$('input[id], textarea[id], select[id]', el).forEach((c) => { saisies[c.id] = c.type === 'checkbox' ? c.checked : c.value; });
  const s = lire();
  const aFaire = s.dossiers.filter((d) => !empechement(d, s));
  const moiConcerne = s.dossiers.filter((d) => d.concerne === moi.id && d.notifie);
  const suivis = s.dossiers.filter((d) => visible(d, s) && !aFaire.includes(d) && d.concerne !== moi.id);
  const deleg = delegation(moi.id, s);
  el.innerHTML = `<h1>Décisions RH</h1>
    <div class="note info">Le site ne donne aucun pouvoir : il fait suivre le circuit prévu par les délégations écrites du directeur général.
      Celui qui propose ne décide pas seul, les RH contrôlent la procédure, personne ne décide pour lui-même ni pour un proche.
      Aucun renvoi n'est possible sans motif écrit, audition de l'agent et décision signée.</div>
    ${deleg ? `<div class="note or">Délégation de pouvoir reçue de ${esc(nom(deleg.de))} jusqu'au ${esc(new Date(deleg.jusqu).toLocaleDateString('fr-FR'))} : vous pouvez prendre les décisions réservées au directeur général. Motif : ${esc(deleg.motif)}</div>` : ''}
    ${choisi && s.dossiers.find((d) => d.id === choisi) ? fiche(s.dossiers.find((d) => d.id === choisi), s) : ''}
    <div class="${peutProposer() ? 'coord-grille' : ''}">
      ${peutProposer() ? `<div>${formulaire()}${moi.poste === 'direction' ? delegations(s) : ''}</div>` : ''}
      <div class="carte">
        <h2>À traiter par vous ${aFaire.length ? `<span class="compte">${aFaire.length}</span>` : ''}</h2>${liste(aFaire, s)}
        ${moiConcerne.length ? `<h2 style="margin-top:24px">Décisions vous concernant</h2>${liste(moiConcerne, s)}` : ''}
        <h2 style="margin-top:24px">Dossiers suivis</h2>${liste(suivis, s)}
      </div>
    </div>
    <p class="aide">Dossiers fictifs. Chaque étape est inscrite au journal de connexion. Les dossiers disciplinaires ne sont visibles que des personnes du circuit et de l'agent concerné, après notification.</p>`;
  Object.entries(saisies).forEach(([id, v]) => { const c = document.getElementById(id); if (c) { if (c.type === 'checkbox') c.checked = v; else c.value = v; } });
  majChampsActe();
  brancher(el);
}

const pastilleStatut = (d) => `<span class="pastille ${d.statut === 'terminé' ? 'ok' : d.statut === 'en cours' ? 'bleu' : d.statut === 'levée' ? 'or' : 'alerte'}">${esc(d.statut)}</span>`;
function liste(ds, s) {
  if (!ds.length) return '<p class="aide">Aucun dossier.</p>';
  return `<ul class="demandes">${ds.slice().reverse().map((d) => { const a = acte(d.acte);
    return `<li class="demande${d.id === choisi ? ' choisi' : ''}"><div>${pastilleStatut(d)} <span class="aide">${esc(d.id)} · ${dateFr(d.date)}</span></div>
      <strong>${esc(a.nom)} · ${esc(d.concerne ? nom(d.concerne) : d.personne)}</strong>
      <span class="aide">${d.statut === 'en cours' ? `Étape en cours : ${esc(a.circuit[d.etape].libelle)}` : 'Circuit terminé'}${empechement(d, s) ? '' : ' · <strong>à vous d’agir</strong>'}</span>
      <div class="actions"><button class="btn clair" type="button" data-ouvrir="${d.id}">Ouvrir le dossier</button></div></li>`; }).join('')}</ul>`;
}

function formulaire() {
  const actes = ACTES_RH.filter((a) => a.proposent.includes(moi.poste));
  return `<form class="carte" id="form-dossier" novalidate><h2>Ouvrir un dossier</h2>
    <div class="champ"><label for="acte">Décision proposée</label><select id="acte">${actes.map((a) => `<option value="${a.id}">${esc(a.nom)}</option>`).join('')}</select></div>
    <div class="champ" id="bloc-agent"><label for="concerne">Agent concerné</label><select id="concerne">${ciblesPossibles().map((e) => `<option value="${e.id}">${esc(e.nom)} · ${esc(POSTES[e.poste].nom)} · ${esc(zoneNom(e.zone))}</option>`).join('')}</select>
      <p class="aide">Seulement les personnes que vous supervisez. Le cas d'un membre de la direction relève du conseil d'administration.</p></div>
    <div class="champ" id="bloc-personne"><label for="personne">Poste à pourvoir ou personne pressentie</label><input id="personne" maxlength="120" placeholder="Ex. : 2 journaliers pour l'élagage, ligne Beni–Mavivi"></div>
    <div class="grille" style="gap:12px" id="bloc-montant">
      <div class="champ"><label for="montant">Montant total (${esc(SEUIL_PRESTATAIRE.devise)})</label><input id="montant" inputmode="decimal"></div>
      <div class="champ"><label for="fin">Fin du contrat</label><input id="fin" type="date"></div></div>
    <p class="aide" id="aide-seuil"></p>
    <div class="champ"><label for="motif">Motif, faits et pièces (obligatoire)</label><textarea id="motif" maxlength="1500" placeholder="Faits datés et vérifiables, pas d'appréciation sur la personne"></textarea></div>
    <p class="aide" id="circuit-prevu"></p><p id="msg-dossier" role="status"></p>
    <button class="btn plein" type="submit">Ouvrir le dossier</button></form>`;
}
function majChampsActe() {
  const sel = $('#acte'); if (!sel) return;
  const a = acte(sel.value);
  $('#bloc-agent').classList.toggle('masque', a.cible !== 'agent');
  $('#bloc-personne').classList.toggle('masque', a.cible !== 'nouveau');
  $('#bloc-montant').classList.toggle('masque', !a.montant);
  $('#aide-seuil').textContent = a.montant ? `Jusqu'à ${seuil()}, le responsable de service décide après l'avis des finances ; au-delà, le directeur général.` : '';
  $('#circuit-prevu').textContent = 'Circuit : ' + [a.immediate ? 'effet immédiat' : 'proposition', ...a.circuit.map((e) => e.libelle)].join(' → ');
}

function delegations(s) {
  const resp = EMPLOYES_DEMO.filter((e) => e.poste === 'responsable');
  const actives = s.delegations.filter((d) => d.de === moi.id && !d.revoquee && d.jusqu >= aujourdhui());
  return `<form class="carte" id="form-delegation" novalidate style="margin-top:20px"><h2>Délégation de pouvoir (intérim)</h2>
    <p class="aide" style="margin-top:0">Pendant votre absence, un responsable peut prendre les décisions réservées au directeur général. La délégation est écrite, datée et limitée.</p>
    <div class="champ"><label for="delegue">Délégué</label><select id="delegue">${resp.map((e) => `<option value="${e.id}">${esc(e.nom)}</option>`).join('')}</select></div>
    <div class="champ"><label for="jusqu">Jusqu'au</label><input id="jusqu" type="date" min="${aujourdhui()}"></div>
    <div class="champ"><label for="motif-deleg">Motif</label><input id="motif-deleg" maxlength="120" placeholder="Ex. : mission à Kinshasa"></div>
    <p id="msg-deleg" role="status"></p><button class="btn clair" type="submit">Signer la délégation</button>
    ${actives.map((d) => `<p class="note or">${esc(nom(d.a))} jusqu'au ${esc(new Date(d.jusqu).toLocaleDateString('fr-FR'))} <button class="btn lien" type="button" data-revoquer="${d.id}">Révoquer</button></p>`).join('')}</form>`;
}

const LIBELLES = {
  avis: [['Favorable', 'Avis favorable'], ['Défavorable', 'Avis défavorable']],
  controle: [['Conforme', 'Procédure conforme'], ['Non conforme', 'Non conforme : classer le dossier']],
  decision: [['Accordée', 'Accorder et signer'], ['Refusée', 'Refuser']],
  confirmation: [['Confirmée', 'Confirmer'], ['Levée', 'Lever la suspension']],
  execution: [['Fait', 'Marquer comme fait']],
};
function fiche(d, s) {
  const a = acte(d.acte), emp1 = empechement(d, s);
  const etape = d.statut === 'en cours' ? a.circuit[d.etape] : null;
  const fait = (i) => d.historique.find((h) => h.index === i);
  const echeance = etape?.delai ? new Date(new Date(d.date).getTime() + etape.delai * 3600000) : null;
  return `<div class="carte dossier" id="fiche-dossier"><div class="ligne-titre">${pastilleStatut(d)} <span class="aide">${esc(d.id)} · ouvert le ${dateFr(d.date)} par ${esc(nom(d.propose))}</span>
      <button class="btn lien" type="button" data-fermer-fiche style="margin-left:auto">Fermer</button></div>
    <h2>${esc(a.nom)} · ${esc(d.concerne ? nom(d.concerne) : d.personne)}</h2>
    ${d.concerne ? `<p class="aide">${esc(POSTES[emp(d.concerne).poste].nom)} · ${esc(zoneNom(emp(d.concerne).zone))}</p>` : ''}
    ${d.montant != null ? `<p>Montant : <strong>${d.montant.toLocaleString('fr-FR')} ${esc(SEUIL_PRESTATAIRE.devise)}</strong>${d.fin ? ` · fin du contrat le ${esc(new Date(d.fin).toLocaleDateString('fr-FR'))}` : ''} · ${d.montant <= SEUIL_PRESTATAIRE.montant ? 'sous le seuil : décision du responsable' : 'au-dessus du seuil : décision du directeur général'}</p>` : ''}
    <p><strong>Motif :</strong> ${esc(d.motif).replace(/\n/g, '<br>')}</p>
    <ol class="circuit">
      <li class="fait"><strong>${a.immediate ? 'Décision immédiate' : 'Proposition'}</strong> · ${esc(nom(d.propose))} · ${dateFr(d.date)}</li>
      ${a.circuit.map((e, i) => { const h = fait(i);
        const etat = h ? 'fait' : d.statut === 'en cours' && i === d.etape ? 'encours' : '';
        return `<li class="${etat}"><strong>${esc(e.libelle)}</strong>${h ? ` · ${esc(h.action)} · ${h.par === 'systeme' ? 'automatique' : esc(nom(h.par))} · ${dateFr(h.date)}${h.commentaire ? `<br><span class="aide">${esc(h.commentaire)}</span>` : ''}` : etat === 'encours' ? ' · <span class="aide">en attente</span>' : ''}</li>`; }).join('')}
    </ol>
    ${echeance ? `<p class="note ${Date.now() > echeance ? 'alerte' : 'or'}">À confirmer avant le ${dateFr(echeance)}${Date.now() > echeance ? ' : délai dépassé, la suspension doit être levée.' : '.'}</p>` : ''}
    ${d.notifie ? `<p class="aide">Notifiée à l'agent le ${dateFr(d.notifie)}${d.accuse ? ` · accusé de réception le ${dateFr(d.accuse)}` : ' · pas encore d’accusé de réception'}.</p>` : ''}
    ${d.reponse ? `<div class="note info"><strong>Réponse écrite de l'agent :</strong><br>${esc(d.reponse).replace(/\n/g, '<br>')}</div>` : ''}
    ${etape && !emp1 ? `<form id="form-etape" data-dossier="${d.id}" novalidate class="etape-form"><h3>${esc(etape.libelle)}</h3>
      ${etape.audition ? `<div class="champ"><label for="audition">Date de l'audition de l'agent (obligatoire pour « conforme »)</label><input id="audition" type="date" max="${aujourdhui()}"></div>` : ''}
      <div class="champ"><label for="commentaire">Commentaire${etape.type === 'decision' || etape.type === 'controle' ? ' (obligatoire en cas de refus)' : ''}</label><textarea id="commentaire" maxlength="800"></textarea></div>
      ${etape.type === 'decision' || etape.type === 'confirmation' ? '<label class="case"><input type="checkbox" id="signature">Je signe cette décision en mon nom (signature simulée)</label>' : ''}
      <p id="msg-etape" role="status"></p>
      <div class="actions">${LIBELLES[etape.type].map(([v, t], i) => `<button class="btn${i ? ' clair' : ''}" type="button" data-agir="${esc(v)}">${esc(t)}</button>`).join('')}</div></form>`
    : etape && emp1 !== 'autre poste' ? `<p class="aide">Vous ne pouvez pas agir sur cette étape : ${esc(emp1)}.</p>` : ''}
    ${d.concerne === moi.id && d.notifie ? `<form id="form-reponse" data-dossier="${d.id}" novalidate class="etape-form"><h3>Votre réponse</h3>
      ${d.accuse ? '' : '<button class="btn" type="button" data-accuser>Accuser réception</button>'}
      <div class="champ" style="margin-top:12px"><label for="reponse">Réponse écrite (facultatif) : vos explications sont jointes au dossier</label><textarea id="reponse" maxlength="1500"></textarea></div>
      <button class="btn clair" type="submit">Joindre ma réponse</button>
      <p class="aide">Vous pouvez aussi vous faire assister par un représentant du personnel.</p></form>` : ''}
  </div>`;
}

// ---------- Actions ----------
function brancher(el) {
  $('#acte', el)?.addEventListener('change', majChampsActe);
  $$('[data-ouvrir]', el).forEach((b) => b.addEventListener('click', () => { choisi = b.dataset.ouvrir; rendre(); $('#fiche-dossier')?.scrollIntoView({ block: 'start' }); }));
  $('[data-fermer-fiche]', el)?.addEventListener('click', () => { choisi = null; rendre(); });

  $('#form-dossier', el)?.addEventListener('submit', (e) => {
    e.preventDefault();
    const a = acte($('#acte').value), msg = $('#msg-dossier');
    const motif = $('#motif').value.trim();
    const erreur = (t) => { msg.className = 'erreur'; msg.textContent = t; };
    if (a.cible === 'agent' && !$('#concerne').value) return erreur('Aucun agent dans votre périmètre.');
    if (a.cible === 'nouveau' && $('#personne').value.trim().length < 3) return erreur('Indiquez le poste ou la personne.');
    const montant = a.montant ? parseFloat($('#montant').value.replace(',', '.')) : null;
    if (a.montant && !(montant > 0)) return erreur('Indiquez le montant total.');
    if (a.montant && !$('#fin').value) return erreur('Indiquez la date de fin du contrat : les accès se fermeront ce jour-là.');
    if (motif.length < 20) return erreur('Décrivez le motif et les faits (au moins une phrase).');
    const d = { id: nouvelId(), acte: a.id, concerne: a.cible === 'agent' ? $('#concerne').value : null, personne: a.cible === 'nouveau' ? $('#personne').value.trim() : null,
      montant, fin: a.montant ? $('#fin').value : null, motif, propose: moi.id, date: new Date().toISOString(), etape: 0, statut: 'en cours',
      historique: [{ type: 'proposition', par: moi.id, action: a.immediate ? 'Décision immédiate' : 'Proposition', date: new Date().toISOString() }] };
    ['motif', 'personne', 'montant', 'fin'].forEach((id) => { $('#' + id).value = ''; });
    choisi = d.id;
    modifier((s) => s.dossiers.push(d));
    noter({ compte: moi.id, espace: 'employes', resultat: 'dossier RH ouvert', detail: `${d.id} · ${a.nom}` });
  });

  $$('#form-etape [data-agir]', el).forEach((b) => b.addEventListener('click', () => {
    const f = $('#form-etape'), id = f.dataset.dossier, v = b.dataset.agir, msg = $('#msg-etape');
    const commentaire = $('#commentaire').value.trim();
    const erreur = (t) => { msg.className = 'erreur'; msg.textContent = t; };
    const s0 = lire(), d0 = s0.dossiers.find((x) => x.id === id);
    if (empechement(d0, s0)) return erreur('Ce dossier a changé entre-temps : rouvrez-le.');
    const etape = acte(d0.acte).circuit[d0.etape];
    const negatif = ['Défavorable', 'Non conforme', 'Refusée', 'Levée'].includes(v);
    if (negatif && ['decision', 'controle', 'confirmation'].includes(etape.type) && commentaire.length < 5) return erreur('Motivez votre réponse dans le commentaire.');
    if (etape.audition && v === 'Conforme' && !$('#audition').value) return erreur("Indiquez la date à laquelle l'agent a été entendu.");
    if ((etape.type === 'decision' || etape.type === 'confirmation') && !$('#signature').checked) return erreur('Cochez la case de signature.');
    modifier((s) => {
      const d = s.dossiers.find((x) => x.id === id);
      d.historique.push({ index: d.etape, type: etape.type, par: moi.id, action: v + (etape.audition && $('#audition')?.value ? ` · agent entendu le ${new Date($('#audition').value).toLocaleDateString('fr-FR')}` : '')
        + (delegation(moi.id, s) && etape.postes.includes('direction') && moi.poste !== 'direction' ? ' · par délégation' : ''), commentaire, date: new Date().toISOString() });
      if (v === 'Non conforme') { d.statut = 'classé'; return; }
      if (v === 'Levée') { d.statut = 'levée'; avancerJusquaNotification(d); return; }
      if (v === 'Refusée') { d.refuse = true; d.statut = 'refusé'; avancerJusquaNotification(d); return; }
      avancer(d);
    });
    noter({ compte: moi.id, espace: 'employes', resultat: 'décision RH : ' + v.toLowerCase(), detail: id });
  }));

  const fr = $('#form-reponse', el);
  $('[data-accuser]', el)?.addEventListener('click', () => modifier((s) => { s.dossiers.find((x) => x.id === fr.dataset.dossier).accuse = new Date().toISOString(); }));
  fr?.addEventListener('submit', (e) => {
    e.preventDefault();
    const t = $('#reponse').value.trim(); if (!t) return;
    $('#reponse').value = '';
    modifier((s) => { const d = s.dossiers.find((x) => x.id === fr.dataset.dossier); d.reponse = t; d.accuse = d.accuse || new Date().toISOString(); });
  });

  $('#form-delegation', el)?.addEventListener('submit', (e) => {
    e.preventDefault();
    const jusqu = $('#jusqu').value, motif = $('#motif-deleg').value.trim(), msg = $('#msg-deleg');
    if (!jusqu || jusqu < aujourdhui()) { msg.className = 'erreur'; msg.textContent = 'Choisissez une date de fin à venir.'; return; }
    if (motif.length < 3) { msg.className = 'erreur'; msg.textContent = 'Indiquez le motif.'; return; }
    const d = { id: nouvelId(), de: moi.id, a: $('#delegue').value, jusqu, motif, date: new Date().toISOString() };
    $('#motif-deleg').value = ''; $('#jusqu').value = '';
    modifier((s) => s.delegations.push(d));
    noter({ compte: moi.id, espace: 'employes', resultat: 'délégation de pouvoir signée', detail: `${nom(d.a)} jusqu'au ${jusqu}` });
  });
  $$('[data-revoquer]', el).forEach((b) => b.addEventListener('click', () => {
    modifier((s) => { s.delegations.find((x) => x.id === b.dataset.revoquer).revoquee = new Date().toISOString(); });
    noter({ compte: moi.id, espace: 'employes', resultat: 'délégation de pouvoir révoquée', detail: b.dataset.revoquer });
  }));
}

// Un refus ou une levée est quand même notifié à l'agent concerné.
function avancerJusquaNotification(d) {
  if (d.concerne && !d.notifie) {
    d.notifie = new Date().toISOString();
    d.historique.push({ type: 'notification', par: 'systeme', action: "Notifiée à l'agent", date: d.notifie });
  }
}
