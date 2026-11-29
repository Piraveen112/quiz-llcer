// Convertit les résumés Markdown de resumes/*.md en données pour l'appli
// (HTML du résumé + plan pour la carte mentale + texte pour la recherche).
// Format attendu d'un fichier :
// ---
// id: cm8-sula-postlude
// title: CM8 — Sula : postlude
// module: m9
// date: 2026-11-25
// duration: 2 h 05
// ---
// ## Titre de partie ...
const fs = require('fs'), path = require('path');

const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
function inline(s) {
  return esc(s)
    .replace(/`([^`]+)`/g, '<code>$1</code>')
    .replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>')
    .replace(/(^|[^*])\*([^*\s][^*]*)\*/g, '$1<i>$2</i>')
    .replace(/(^|\W)_([^_]+)_(?=\W|$)/g, '$1<i>$2</i>');
}

function render(md) {
  const lines = md.replace(/\r/g, '').split('\n');
  const out = [], outline = [];
  let para = [], list = null, quote = [], table = [];
  const flushPara = () => { if (para.length) { out.push('<p>' + inline(para.join(' ')) + '</p>'); para = []; } };
  const flushQuote = () => { if (quote.length) { out.push('<blockquote>' + inline(quote.join(' ')) + '</blockquote>'); quote = []; } };
  const flushTable = () => {
    if (!table.length) return;
    const rows = table.filter(r => !/^\|?\s*:?-{2,}/.test(r)).map(r => r.replace(/^\||\|$/g, '').split('|').map(c => inline(c.trim())));
    out.push('<table>' + rows.map((r, i) => '<tr>' + r.map(c => i ? `<td>${c}</td>` : `<th>${c}</th>`).join('') + '</tr>').join('') + '</table>');
    table = [];
  };
  const flushList = () => {
    if (!list) return;
    const build = items => {
      let html = '', i = 0;
      while (i < items.length) {
        const it = items[i], kids = [];
        let j = i + 1;
        while (j < items.length && items[j].depth > it.depth) { kids.push(items[j]); j++; }
        html += '<li>' + inline(it.text) + (kids.length ? wrap(kids) : '') + '</li>';
        i = j;
      }
      return html;
    };
    const wrap = items => { const tag = items[0].ord ? 'ol' : 'ul'; return `<${tag}>` + build(items) + `</${tag}>`; };
    out.push(wrap(list)); list = null;
  };
  const flushAll = () => { flushPara(); flushQuote(); flushTable(); flushList(); };
  const node = { 2: null, 3: null };

  for (const raw of lines) {
    const line = raw.replace(/\s+$/, '');
    let m;
    if (!line.trim()) { flushAll(); continue; }
    if ((m = line.match(/^(#{1,4})\s+(.*)$/))) {
      flushAll();
      const lvl = Math.max(2, m[1].length), text = m[2].replace(/\*\*/g, '');
      out.push(`<h${lvl}>${inline(m[2])}</h${lvl}>`);
      const n = { t: text.replace(/[*_`]/g, ''), c: [] };
      if (lvl === 2) { outline.push(n); node[2] = n; node[3] = null; }
      else if (lvl === 3) { (node[2] ? node[2].c : outline).push(n); node[3] = n; }
      else { (node[3] || node[2] || { c: outline }).c.push(n); }
      continue;
    }
    if (/^(-{3,}|\*{3,})$/.test(line.trim())) { flushAll(); out.push('<hr>'); continue; }
    if ((m = line.match(/^>\s?(.*)$/))) { flushPara(); flushList(); flushTable(); quote.push(m[1]); continue; }
    if (/^\s*\|.*\|\s*$/.test(line)) { flushPara(); flushList(); flushQuote(); table.push(line.trim()); continue; }
    if ((m = line.match(/^(\s*)([-*+]|\d+[.)])\s+(.*)$/))) {
      flushPara(); flushQuote(); flushTable();
      (list = list || []).push({ depth: Math.floor(m[1].replace(/\t/g, '  ').length / 2), ord: /\d/.test(m[2]), text: m[3] });
      continue;
    }
    if (list && /^\s{2,}\S/.test(raw)) { list[list.length - 1].text += ' ' + line.trim(); continue; }
    flushQuote(); flushList(); flushTable();
    para.push(line.trim());
  }
  flushAll();
  return { html: out.join('\n'), outline };
}

function loadSummaries(dir) {
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir).filter(f => f.endsWith('.md')).map(f => {
    const src = fs.readFileSync(path.join(dir, f), 'utf8').replace(/^﻿/, '');
    const fm = src.match(/^---\s*\n([\s\S]*?)\n---\s*\n?/);
    const meta = {};
    if (fm) fm[1].split('\n').forEach(l => { const m = l.match(/^(\w+)\s*:\s*(.*)$/); if (m) meta[m[1]] = m[2].trim().replace(/^["']|["']$/g, ''); });
    const body = fm ? src.slice(fm[0].length) : src;
    const { html, outline } = render(body);
    const text = body.replace(/[#>*_`|-]/g, ' ').replace(/\s+/g, ' ').trim();
    return {
      id: meta.id || f.replace(/\.md$/, ''), title: meta.title || f.replace(/\.md$/, ''), m: meta.module || '',
      date: meta.date || '', duration: meta.duration || '', words: text.split(' ').length, html, outline, text
    };
  });
}

module.exports = { loadSummaries, render };
if (require.main === module) {
  const s = loadSummaries(path.join(__dirname, '..', 'resumes'));
  console.log(s.map(x => `${x.id} : ${x.words} mots, ${x.outline.length} parties`).join('\n') || 'Aucun résumé.');
}
