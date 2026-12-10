// Inlines every pack and lesson file listed in PACKS into index.html so the
// app works where relative fetches are blocked (e.g. some artifact viewers).
// Usage: node study-system/packs/embed.js   (run after rebuilding any pack)
const fs = require('fs'), path = require('path');
const dir = path.join(__dirname, '..'), file = path.join(dir, 'index.html');
let html = fs.readFileSync(file, 'utf8');
const packsSrc = html.match(/const PACKS=(\[.*?\]);/)[1];
const files = [...packsSrc.matchAll(/(?:f|l):'(packs\/[^']+\.json)'/g)].map(m => m[1]);
const blocks = files.map(f => {
  const json = JSON.stringify(JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')))
    .replace(/</g, '\\u003c').split(String.fromCharCode(0x2028)).join('\\u2028').split(String.fromCharCode(0x2029)).join('\\u2029');
  return `<script type="application/json" id="pd-${f}">${json}</script>`;
});
const re = /<!--PACKDATA-->[\s\S]*?<!--\/PACKDATA-->/;
if (!re.test(html)) throw new Error('PACKDATA markers missing');
html = html.replace(re, () => `<!--PACKDATA-->${blocks.join('\n')}<!--/PACKDATA-->`);
fs.writeFileSync(file, html);
console.log('embedded', files.length, 'files,', Math.round(html.length / 1024), 'KB');
