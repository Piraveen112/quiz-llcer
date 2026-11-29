// Construit l'appli à partir de index.html + data.js :
//  - Quiz-LLCER.html : fichier unique (version claude.ai avec correction par Claude)
//  - docs/ : appli installable (PWA) publiée sur GitHub Pages
const fs = require('fs'), path = require('path');
const dir = __dirname;
const build = new Date().toLocaleString('fr-FR', { dateStyle: 'short', timeStyle: 'short', timeZone: 'Europe/Paris' });
const html = fs.readFileSync(path.join(dir, 'index.html'), 'utf8');
const data = fs.readFileSync(path.join(dir, 'data.js'), 'utf8');
const summaries = require('./outils/resumes.js').loadSummaries(path.join(dir, 'resumes'));
const single = html.replace('<script src="data.js"></script>', () => '<script>\n' + data + '\n</script>')
                   .replace('"__BUILD__"', () => JSON.stringify(build))
                   .replace('/*SUMMARIES*/[]', () => JSON.stringify(summaries).replace(/<\/script/gi, '<\\/script'));
// 1) version claude.ai : sans les balises PWA (manifest, icônes)
fs.writeFileSync(path.join(dir, 'Quiz-LLCER.html'), single.replace(/<!--PWA-->[\s\S]*?<!--\/PWA-->/, ''));
// 2) appli installable
const docs = path.join(dir, 'docs');
fs.mkdirSync(docs, { recursive: true });
fs.writeFileSync(path.join(docs, 'index.html'), single);
fs.writeFileSync(path.join(docs, 'sw.js'), fs.readFileSync(path.join(dir, 'sw.js'), 'utf8').replace(/__BUILD__/g, Date.now().toString(36)));
fs.copyFileSync(path.join(dir, 'manifest.webmanifest'), path.join(docs, 'manifest.webmanifest'));
for (const f of ['icon-192.png', 'icon-512.png', 'icon-maskable.png']) fs.copyFileSync(path.join(dir, 'assets', f), path.join(docs, f));
fs.writeFileSync(path.join(docs, '.nojekyll'), '');
const n = (data.match(/\bid:"/g) || []).length;
console.log(`Build ${build} : ${n} questions, ${summaries.length} résumés -> Quiz-LLCER.html + docs/`);
