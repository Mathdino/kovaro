// Extrai todas as chaves t('...') de src/ para src/i18n/chaves.json e lista quantas faltam em cada idioma.
// Rodar: node scripts/i18n-extrair.mjs   (com --faltando grava src/i18n/faltando-<idioma>.json)
import { readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const arquivos = [];
(function anda(d) {
  for (const f of readdirSync(d)) {
    const p = join(d, f);
    if (statSync(p).isDirectory()) { anda(p); } else if (/\.tsx?$/.test(f)) { arquivos.push(p); }
  }
})('src');

const chaves = new Set();
const re = new RegExp("\\bt\\(\\s*'((?:[^'\\\\]|\\\\.)*)'", 'g');
for (const f of arquivos) {
  const s = readFileSync(f, 'utf8');
  let m;
  while ((m = re.exec(s))) { chaves.add(m[1].split("\\'").join("'")); }
}
const lista = [...chaves].sort();
writeFileSync('src/i18n/chaves.json', JSON.stringify(lista, null, 2));
for (const l of ['en', 'es', 'de', 'fr']) {
  const d = JSON.parse(readFileSync(`src/i18n/${l}.json`, 'utf8'));
  const falta = lista.filter((k) => !(k in d));
  console.log(l, 'faltam', falta.length);
  if (process.argv.includes('--faltando')) { writeFileSync(`src/i18n/faltando-${l}.json`, JSON.stringify(falta, null, 2)); }
}
console.log('chaves', lista.length);
