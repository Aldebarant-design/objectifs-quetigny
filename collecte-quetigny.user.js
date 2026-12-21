// ==UserScript==
// @name         Objectifs Quetigny : collecte Swappy automatique
// @namespace    cigusto-quetigny
// @version      1.1
// @description  Vérifie la Vigie toutes les 15 secondes et transmet les chiffres de Quetigny après un changement de CA ou de tickets.
// @match        https://swappyv2.cigusto.com/*
// @run-at       document-idle
// @grant        none
// @downloadURL  https://aldebarant-design.github.io/objectifs-quetigny/collecte-quetigny.user.js
// @updateURL    https://aldebarant-design.github.io/objectifs-quetigny/collecte-quetigny.user.js
// ==/UserScript==
// La clé d'envoi n'est PAS dans ce fichier : elle est rangée dans ce Chrome (localStorage « cigusto_jeton » de swappyv2).
(function () {
'use strict';
if (window.top !== window.self || window.__cigAuto) return;
window.__cigAuto = true;
const pad = n => String(n).padStart(2, '0');
const iso = d => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
const r2 = v => v == null ? 0 : Math.round(v * 100) / 100;
async function q(ep, ds, extra) {
    const [y, m] = ds.split('-').map(Number);
    const filters = Object.assign({periodType: 'daily', comparisonType: 'equi-dates', displayType: 'list', listType: 'pos', startDate: ds, endDate: ds, year: y, month: m, weekNumber: 1, selectedPosGroupIds: [], selectedRegionId: -1, selectedPosId: -1, selectedSalesmanId: -1, comparableMode: false, integratedMode: false, affiliatedMode: false, partnerMode: false}, extra || {});
    const r = await fetch('/watcher-new/api/v1/data/' + ep, {method: 'POST', signal: AbortSignal.timeout(20000), headers: {'Content-Type': 'application/json'}, body: JSON.stringify({filters})});
    if (!r.ok) throw new Error('Vigie indisponible');
    const entries = (await r.json()).data?.entries;
    if (!entries || typeof entries !== 'object') throw new Error('Réponse Swappy incomplète');
    return entries;
}
// Avant le premier ticket, Quetigny peut être absent du rapport.
function signature(ds, w) {
  const ca = w._267?.CA_TTC?.N, tk = w._267?.TICKETS?.N;
  if ([ca, tk].some(v => v == null || String(v).trim() === '' || !Number.isFinite(+v))) return null;
  return [ds, r2(ca), +tk].join('/');
}
window.__collect = async (DAYS, probe) => {
  const now = new Date();
  let days = DAYS;
  if (!days) { days = []; for (let d = 1; d <= now.getDate(); d++) days.push(iso(new Date(now.getFullYear(), now.getMonth(), d))); }
  function row(w, s, withN1) {
    w = w || {}; s = s || {};
    const o = {ca: r2(w.CA_TTC?.N), tk: r2(w.TICKETS?.N), mg: r2(w.MARGIN?.N), mv: r2(w.MARGIN?.VALUE_N), rem: r2(w.REMISE?.VALUE_TOTAL),
      art: r2(s.ARTICLES?.N), m10: r2(s.ML10?.N), m50: r2(s.ML50?.N), cf: r2(s.CONFORT?.N), gm: r2(s.GMINI?.N), fsf: r2(s.MULTI_PAYMENTS?.N), me: r2(s.METHOD_PRIMO_HARD?.N)};
    if (withN1) { o.n1 = r2(w.CA_TTC?.N1); o.obj = r2(w.CA_TTC?.OBJ); }
    return o;
  }
  // Guelte IDV : gu = rémunération € (ALL.N), idv = CA TTC par couleur [Rouge 0,5 %, Jaune 0,8 %, Vert 1,3 %, Bleu 2,2 %, Gris 1,8 %]
  const idv = e => e ? {gu: r2(e.ALL?.N), idv: [1, 2, 3, 4, 5].map(i => r2(e['IDV' + i]?.CA_TTC))} : {gu: 0, idv: [0, 0, 0, 0, 0]};
  const out = {};
  for (const ds of days) {
    const sm = {listType: 'salesman', selectedPosId: 267};
    const w = probe?.ds === ds ? probe.w : await q('watch', ds);
    if (!signature(ds, w)) continue;
    const [s, ws, ss, iv, ivs] = await Promise.all([q('strategy', ds), q('watch', ds, sm), q('strategy', ds, sm), q('idv', ds), q('idv', ds, sm)]);
    const day = {pos: Object.assign(row(w._267, s._267, true), idv(iv._267)), v: {}};
    const ids = new Set([...Object.keys(ws), ...Object.keys(ss)]);
    for (const k of ids) { const e = Object.assign(row(ws[k], ss[k]), idv(ivs[k])); if (e.ca || e.tk) { e.nom = (ws[k]?.INFOS?.NAME || ss[k]?.INFOS?.NAME || k); day.v[k.replace('_', 'id')] = e; } }
    // Garde-fou : l'API vendeur renvoie parfois tout le réseau ; ne garder que les vendeurs présents au journal des ventes du magasin 267.
    {
      const [y, m] = ds.split('-').map(Number);
      const response = await fetch('/sale/journal/api/v1/sale-journal/267', {method: 'POST', signal: AbortSignal.timeout(20000), headers: {'Content-Type': 'application/json'}, body: JSON.stringify({page: 1, nbRow: 1000, filters: {start: ds, end: ds, typeFilter: 'daily', year: y, month: m, week: 1, checkout: 'null', user: 'null', typePayment: 'null', utile: 'null'}, sort: {col: 'orderDate', dir: true}, useCache: false})});
      if (!response.ok) throw new Error('Journal indisponible');
      const jr = await response.json();
      if (!Array.isArray(jr.items) || (!jr.items.length && (day.pos.tk || day.pos.ca))) throw new Error('Journal incomplet');
      if (!jr.items.length) day.v = {};
      const noms = new Set((jr.items || []).map(i => (i.originOrderSalesmanName || '').toLowerCase()));
      if (noms.size) for (const k of Object.keys(day.v)) { const e = day.v[k]; if (k === 'id0' ? e.ca > day.pos.ca : !noms.has((e.nom || '').toLowerCase())) delete day.v[k]; }
      // Vendeur qui a aussi vendu dans un autre magasin (ex. Joséphine à Toison d'Or) : la Vigie donne son total réseau ; on le remplace par ses ventes du journal 267.
      const jt = {}; const hh = Array(12).fill(0);
      for (const i of (jr.items || [])) { const n = (i.originOrderSalesmanName || '').toLowerCase(); const t = jt[n] = jt[n] || {ca: 0, ht: 0, mg: 0, art: 0, tk: 0}; t.ca += +i.orderTotalAmountWithTaxes || 0; const hm = String(i.orderDate || '').match(/ (\d{2}):/); if (hm) { const hi = Math.min(11, Math.max(0, +hm[1] - 9)); t.hh = t.hh || Array(12).fill(0); t.hh[hi] += +i.orderTotalAmountWithTaxes || 0; hh[hi] += +i.orderTotalAmountWithTaxes || 0; } t.ht += +i.orderTotalAmount || 0; t.mg += +i.orderCommercialMargin || 0; t.art += +i.nbArticles || 0; t.tk++; }
      for (const k of Object.keys(day.v)) { const e = day.v[k], t = jt[(e.nom || '').toLowerCase()]; if (k !== 'id0' && t && e.ca > t.ca + 1) { const f = t.ca / (e.ca || 1); Object.assign(e, {ca: r2(t.ca), tk: t.tk, art: t.art, mv: r2(t.mg), mg: t.ht ? r2(t.mg / t.ht * 100) : 0, rem: r2(e.rem * f), gu: r2(e.gu * f), idv: e.idv.map(x => r2(x * f)), m10: 0, m50: 0, cf: 0, gm: 0, fsf: 0, me: 0, approx: true}); } }
      // Ventes heure par heure (CA TTC de 9h à 20h, index 0 = 9h) pour la courbe de la journée.
      // Le total magasin suit le réel de la Vigie, y compris en cas de remboursement.
      if (jr.items.length) { day.pos.hh = hh.map(r2); for (const k of Object.keys(day.v)) { const t = jt[(day.v[k].nom || '').toLowerCase()]; if (t && t.hh) day.v[k].hh = t.hh.map(r2); if (t && t.ca > (day.v[k].ca || 0)) { day.v[k].ca = r2(t.ca); day.v[k].tk = t.tk; } } }
    }
    out[ds] = day;
  }
  window.__suivi = {gen: new Date().toISOString(), days: out};
  return JSON.stringify(window.__suivi);
};

const U = 'https://script.google.com/macros/s/AKfycbxLdNbuco0MjNkfsxMGUN34y_OCLrLeyIB53Ozug7XpGji8cHfiAokQ-leNS1dt_MIJEQ/exec';
const TAB = Math.random().toString(36).slice(2);
const tok = () => localStorage.getItem('cigusto_jeton') || '';
const LOG = window.__liveLog = [];
const log = s => { LOG.push(new Date().toLocaleTimeString('fr-FR') + ' ' + s); if (LOG.length > 40) LOG.shift(); };

// Un seul onglet Swappy fait le travail (les autres attendent).
function leader() {
  let l = {}; try { l = JSON.parse(localStorage.getItem('cigusto_leader') || '{}'); } catch (e) {}
  const n = Date.now();
  if (!l.id || l.id === TAB || n - (l.ts || 0) > 300000) { localStorage.setItem('cigusto_leader', JSON.stringify({id: TAB, ts: n})); return true; }
  return false;
}

window.__push = async (T) => {
  const S = window.__suivi;
  const ops = Object.entries(S.days).map(([d, x]) => ({op: 'set', path: 'jours/' + d, data: {d, pos: x.pos, v: x.v}}));
  ops.push({op: 'merge', path: 'meta/info', data: {gen: S.gen, auto: 'tampermonkey'}});
  await fetch(U, {method: 'POST', mode: 'no-cors', signal: AbortSignal.timeout(30000), headers: {'Content-Type': 'text/plain'}, body: JSON.stringify({token: T, ops})});
  const o = (await fetch(U, {method: 'POST', signal: AbortSignal.timeout(30000), headers: {'Content-Type': 'text/plain'}, body: JSON.stringify({token: T, read: true})}).then(r => r.json())).r;
  if (!o) throw new Error('clé refusée');
  return o['meta/info'] && o['meta/info'].gen === S.gen;
};

// Petit voyant en bas à gauche de Swappy.
const badge = document.createElement('div');
badge.style.cssText = 'position:fixed;left:8px;bottom:8px;z-index:2147483647;font:12px/1.3 sans-serif;background:#1b1513;color:#f4efe9;border:1px solid #6b4b33;border-radius:10px;padding:5px 9px;opacity:.85;cursor:pointer;max-width:320px';
badge.title = 'Objectifs Quetigny 1.1 · Vigie toutes les 15 s · Cliquer pour le journal';
badge.onclick = () => { badge.dataset.open = badge.dataset.open ? '' : '1'; paint(); };
let state = {c: '#999', t: 'démarrage…'};
function paint() { badge.innerHTML = '<span style="color:' + state.c + '">●</span> Objectifs : ' + state.t + (badge.dataset.open ? '<div style="margin-top:4px;white-space:pre-wrap;font-size:11px;color:#c9b9a6">' + LOG.slice(-10).join('\n') + '</div>' : ''); }
const set = (c, t) => { state = {c, t}; paint(); };
(document.body || document.documentElement).appendChild(badge); paint();

const POLL = 15000;
let confirmed = null, lastFull = +(localStorage.getItem('cigusto_full') || 0), busy = false;
let retryAt = 0, failures = 0;
async function tick() {
  if (busy || Date.now() < retryAt) return;
  if (!tok()) { set('#e11d2e', 'clé de collecte manquante dans ce Chrome'); return; }
  if (!leader()) { set('#999', 'un autre onglet Swappy s\'en occupe'); return; }
  const d = new Date(), h = d.getHours();
  if (h < 9 || h >= 21) { set('#999', 'en pause (9h-21h)'); return; }
  busy = true;
  try {
    const ds = iso(d), w = await q('watch', ds), current = signature(ds, w);
    if (!current) { set('#f0a020', 'en attente des chiffres de Quetigny'); return; }
    // Priorité au ticket du jour. Le rattrapage des jours précédents peut attendre le tour suivant.
    const full = current === confirmed && Date.now() - lastFull > 55 * 60000 && d.getMinutes() >= 10;
    if (!full && current === confirmed) {
      set('#3dbb6a', 'Vigie vérifiée à ' + d.toLocaleTimeString('fr-FR'));
      return;
    }
    const days = [ds];
    if (full) { const y = new Date(d); y.setDate(y.getDate() - 1); days.unshift(iso(y)); if (h === 10) { const y2 = new Date(d); y2.setDate(y2.getDate() - 2); days.unshift(iso(y2)); } }
    await window.__collect(days, {ds, w});
    const ok = await window.__push(tok());
    if (!ok) throw new Error('Envoi non confirmé');
    confirmed = current;
    failures = 0;
    if (full) { lastFull = Date.now(); localStorage.setItem('cigusto_full', String(lastFull)); }
    log(full ? 'collecte complète confirmée' : 'chiffres du jour confirmés');
    set('#3dbb6a', 'envoi confirmé à ' + new Date().toLocaleTimeString('fr-FR'));
  } catch {
    confirmed = null;
    retryAt = Date.now() + Math.min(POLL * 2 ** failures++, 120000);
    log('échec de synchronisation');
    set('#e11d2e', 'vérifier la connexion Swappy · nouvel essai automatique');
  } finally { busy = false; }
}
window.__live = setInterval(tick, POLL);
document.addEventListener('visibilitychange', () => { if (!document.hidden) tick(); });
window.addEventListener('online', () => { retryAt = 0; tick(); });
window.__liveTok = 'tampermonkey';
setTimeout(tick, 4000);
})();
