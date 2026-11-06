// Vérifie data.js : syntaxe, identifiants uniques, réponses valides, champs obligatoires.
const fs = require('fs'), path = require('path');
const src = fs.readFileSync(path.join(__dirname, '..', 'data.js'), 'utf8');
let D;
try { D = new Function(src + '; return {MODULES, SHEETS, LEXICON, QUESTIONS};')(); }
catch (e) { console.error('ERREUR de syntaxe dans data.js :', e.message); process.exit(1); }
const errs = [], ids = new Set(), mods = new Set(D.MODULES.map(m => m.id));
for (const q of D.QUESTIONS) {
  if (ids.has(q.id)) errs.push('id en double : ' + q.id); ids.add(q.id);
  if (!mods.has(q.m)) errs.push(q.id + ' : module inconnu ' + q.m);
  if (!q.q) errs.push(q.id + ' : question vide');
  if (q.t === 'mcq' && !(Array.isArray(q.o) && q.o.length >= 2 && q.a >= 0 && q.a < q.o.length)) errs.push(q.id + ' : options/réponse invalides');
  if (q.t === 'tf' && typeof q.a !== 'boolean') errs.push(q.id + ' : réponse vrai/faux invalide');
  if (q.t === 'fill' && !(Array.isArray(q.a) && q.a.length)) errs.push(q.id + ' : réponses acceptées manquantes');
  if (q.t !== 'essay' && (!q.e || !q.s)) errs.push(q.id + ' : explication e/s manquante');
  if (q.t === 'essay' && !(Array.isArray(q.k) && q.k.length && q.model)) errs.push(q.id + ' : grille k ou corrigé manquant');
  if (!['mcq', 'tf', 'fill', 'essay'].includes(q.t)) errs.push(q.id + ' : type inconnu ' + q.t);
}
for (const m of D.MODULES) if (!D.SHEETS[m.id]) errs.push('fiche manquante pour ' + m.id);
if (errs.length) { console.error(errs.join('\n')); process.exit(1); }
console.log(`OK : ${D.MODULES.length} chapitres, ${D.QUESTIONS.length} questions, ${D.LEXICON.length} flashcards.`);
