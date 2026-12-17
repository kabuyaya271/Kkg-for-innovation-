// Énergie du Nord-Kivu — tarif du kWh en dollars et bureau de change (CDF ↔ USD).
// Prototype : le tarif validé est gardé dans le navigateur (localStorage) ; en service réel,
// il vient du serveur et chaque changement est daté, signé et archivé.
import { TARIF_DEFAUT } from './config.js';

const CLE = 'enk-tarif';
const lire = () => { try { return JSON.parse(localStorage.getItem(CLE)) || {}; } catch { return {}; } };
const ecrire = (s) => localStorage.setItem(CLE, JSON.stringify(s));

export function tarif() {
  const a = lire().actif || {};
  return { ...TARIF_DEFAUT, ...a, operateurs: { ...TARIF_DEFAUT.operateurs, ...(a.operateurs || {}) } };
}
export const proposition = () => lire().propose || null;
export const historique = () => lire().historique || [];

// Les finances proposent ; une autre personne de niveau Validation applique.
export function proposer(valeurs, par, motif) {
  const s = lire(); s.propose = { ...valeurs, par, motif, date: new Date().toISOString() }; ecrire(s);
}
export function trancher(valider, par) {
  const s = lire(); const p = s.propose; if (!p) return;
  if (valider) {
    const { par: auteur, motif, date, ...valeurs } = p;
    s.actif = { ...valeurs, maj: new Date().toISOString().slice(0, 10) };
  }
  s.historique = [{ ...p, decision: valider ? 'validé' : 'rejeté', decidePar: par, decideLe: new Date().toISOString() }, ...(s.historique || [])].slice(0, 50);
  delete s.propose; ecrire(s);
}

// ---- Formats et calculs ----
export const fmtUsd = (n) => n.toLocaleString('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' USD';
export const fmtCdf = (n) => Math.round(n).toLocaleString('fr-FR') + ' CDF';
export const fmtKwh = (n) => n.toLocaleString('fr-FR', { minimumFractionDigits: 1, maximumFractionDigits: 1 }) + ' kWh';
export const fmtTaux = (n) => `${Math.round(n).toLocaleString('fr-FR')} CDF = 1 USD`;
export const fmtPct = (x) => `${(x * 100).toLocaleString('fr-FR', { maximumFractionDigits: 1 })} %`;
export const fmtPrix = (t) => `${t.prixKwhUsd.toLocaleString('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 3 })} USD le kWh hors TVA${t.tva ? ` (TVA ${fmtPct(t.tva)})` : ''}${t.categorie ? ` · tarif ${t.categorie}` : ''}${t.prixAConfirmer ? ' [tarif à confirmer par ENK]' : ''}`;

// Montant payé (en USD ou en CDF) → dollars, part hors taxe, TVA, kWh et équivalent en francs.
// Comme sur le reçu ENK : le montant encaissé est TTC ; la TVA est retirée avant de compter les kWh.
export function calculer(montant, devise, t = tarif()) {
  const usd = devise === 'CDF' ? montant / t.tauxEnk : montant;
  const ht = Math.round((usd / (1 + (t.tva || 0))) * 100) / 100;
  const tva = Math.round((usd - ht) * 100) / 100;
  return { usd, cdf: usd * t.tauxEnk, ht, tva, kwh: Math.round((ht / t.prixKwhUsd) * 10) / 10 };
}

// Conseil de change selon le réseau choisi pour payer. Pour changer des francs en dollars,
// le taux le plus bas (moins de francs pour 1 USD) est le plus avantageux.
export function conseil(operateur, devise, usd, t = tarif()) {
  const op = t.operateurs[operateur];
  const enk = fmtTaux(t.tauxEnk);
  const ou = `dans le menu de l'application ${operateur} ou chez un agent ${operateur}`;
  const comparer = () => {
    if (!op) return `Comparez avec le taux du bureau de change ${operateur}, affiché ${ou}.`;
    const ecart = Math.abs(usd * op - usd * t.tauxEnk);
    if (op < t.tauxEnk) return `Le bureau de change ${operateur} est plus avantageux aujourd'hui (${fmtTaux(op)}) : changez d'abord vos francs en dollars ${ou}, puis payez en dollars. Vous économisez environ ${fmtCdf(ecart)}.`;
    if (op > t.tauxEnk) return `Le bureau de change ENK est plus avantageux que celui ${/^[aeiou]/i.test(operateur) ? "d'" : 'de '}${operateur} (${fmtTaux(op)}) : payez directement en francs, ENK fait la conversion. Vous économisez environ ${fmtCdf(ecart)}.`;
    return `${operateur} applique le même taux qu'ENK (${fmtTaux(op)}).`;
  };
  if (devise === 'CDF') return `Vous payez en francs : ENK les convertit au taux de son bureau de change (${enk}), soit ${fmtCdf(usd * t.tauxEnk)} pour ${fmtUsd(usd)}. ${comparer()}`;
  return `Votre portefeuille ${operateur} doit contenir au moins ${fmtUsd(usd)}. S'il ne contient que des francs, vous pouvez les changer en dollars au bureau de change ${operateur} (${op ? fmtTaux(op) : `taux affiché ${ou}`}) ou payer directement en francs au taux ENK (${enk}). ${op ? comparer() : ''}`.trim();
}
