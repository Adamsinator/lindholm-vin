// Lists every text storage.js translates: the literals inside _t(...) calls and the nouns given to pl(...).
// Run `node tools/storage-i18n-keys.js` to print them; i18n-test uses keys() to check each dictionary is complete.
const fs = require('fs'), path = require('path');
function keys(src = fs.readFileSync(path.join(__dirname, '..', 'storage.js'), 'utf8')) {
  const out = new Set(), nouns = new Set();
  // the argument text of a call starting at src[i]=='(' up to its closing paren; returns [args[], end]
  function call(i) {
    let depth = 0, cur = '', args = [], j = i;
    for (; j < src.length; j++) {
      const c = src[j];
      if (c === "'" || c === '"' || c === '`') { // copy a whole string or template, nested ${} included
        let k = j + 1, d = 0;
        while (k < src.length) {
          if (src[k] === '\\') { k += 2; continue }
          if (c === '`' && src[k] === '$' && src[k + 1] === '{') { d++; k += 2; continue }
          if (c === '`' && d && src[k] === '}') { d--; k++; continue }
          if (!d && src[k] === c) break;
          k++;
        }
        cur += src.slice(j, k + 1); j = k; continue;
      }
      if ('([{'.includes(c)) { depth++; if (depth === 1) continue }
      if (')]}'.includes(c)) { depth--; if (depth === 0) { args.push(cur); return [args, j] } }
      if (c === ',' && depth === 1) { args.push(cur); cur = ''; continue }
      cur += c;
    }
    return [args, j];
  }
  const lits = s => { const r = []; s.replace(/'((?:\\.|[^'\\])*)'|"((?:\\.|[^"\\])*)"/g, (m, a, b) => { r.push((a ?? b).replace(/\\'/g, "'").replace(/\\"/g, '"')) }); return r };
  const re = /(?<![\w.$])(_t|pl)\(/g; let m;
  while ((m = re.exec(src))) {
    const [args] = call(m.index + m[1].length);
    if (m[1] === '_t') { if (args[0] && !/^\s*[a-z]\s*$/.test(args[0])) lits(args[0]).forEach(k => out.add(k)) }
    else { const n = lits(args[1] || '').filter(k => k && !/[=!]==\s*$/.test(args[1].split("'" + k + "'")[0])); n.forEach(k => { nouns.add(k); if (!args[2]) nouns.add(k + 's') }); lits(args[2] || '').filter(k => !/[=!]==\s*$/.test(args[2].split("'" + k + "'")[0])).forEach(k => nouns.add(k)) }
  }
  // the setup cards' number fields: num('field','Label',...)
  src.replace(/num\('\w+','([^']+)'/g, (x, k) => out.add(k));
  // tags kept in English in the data and shown through tagN
  (src.match(/const TAG0=\[([^\]]*)\]/) || ['', ''])[1].replace(/'([^']*)'/g, (x, k) => out.add(k));
  // literals compared against or passed as ids inside _t(...) are not texts
  ['bin', 'shelf', 'case', 'grid', 'fridge', 'rack', 'cellar', 'niche', 'k', 'w', 'd', 'h', 'a', 'dr', 's', ''].forEach(k => out.delete(k));
  nouns.forEach(k => out.add(k));
  ['m', 'k'].forEach(k => out.add(k)); // krS's million and thousand suffixes
  return [...out].sort();
}
module.exports = { keys };
if (require.main === module) console.log(keys().join('\n'));
