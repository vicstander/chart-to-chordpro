{
const $ = id => document.getElementById(id);
const EX = "Key: D\nTempo: 72\n\nIntro\nD    G/D    D    Asus4  A\n\nVerse 1\nD     Bm          G        A\nHoly, holy, holy! Lord God Almighty!\nG            D           Em7                A\nEarly in the morning our song shall rise to Thee;\nD     Bm          G            A\nHoly, holy, holy, merciful and mighty!\nD/F#         G                Asus4    A  D\nGod in three Persons, blessed Trinity!\n\n[Tag]  (x2)\nG            A                D\nGod in three Persons, blessed Trinity!\n\nEnding:  D   G/D   D\n\n© Words: Reginald Heber, 1826. Public domain.";
const ids = ['src','style','tr','spell','tab','snap','title','artist','key','tempo','time','ccli','dirs'];
const KEY = 'chart-to-chordpro-v1';
let dirsTouched = false, lastText = '', tm = 0;
const val = e => e.type === 'checkbox' ? e.checked : e.value;
function load() {
  let s = null;
  try { s = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { s = null; }
  if (s && typeof s === 'object') {
    for (const k of ids) if (k in s) { const e = $(k); if (e.type === 'checkbox') e.checked = !!s[k]; else e.value = String(s[k]); }
    dirsTouched = !!s.dirsTouched;
  } else $('src').value = EX;
}
function save() {
  const o = { dirsTouched };
  for (const k of ids) o[k] = val($(k));
  try { localStorage.setItem(KEY, JSON.stringify(o)); } catch (e) {}
}
const esc = s => s.replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
function paint(text, style) {
  return text.split('\n').map(l => {
    if (/^\{.*\}$/.test(l)) return '<span class="d">' + esc(l) + '</span>';
    if (style === 'pco' && l && !l.includes('[') && /[A-Z]/.test(l) && l === l.toUpperCase()) return '<span class="h">' + esc(l) + '</span>';
    return esc(l).replace(/\[([^\]]*)\]/g, '<span class="c">[$1]</span>');
  }).join('\n');
}
function warnings(src, tab) {
  const out = [];
  src.replace(/\r\n?/g, '\n').split('\n').forEach((l, i) => {
    if (!l.trim() || CP.isChordLine(l) || CP.parseHeader(l)) return;
    const toks = l.trim().split(/\s+/);
    if (toks.length < 1) return;
    const bad = toks.filter(t => !CP.isChord(t));
    const good = toks.length - bad.length;
    if (good >= 1 && bad.length && bad.length <= 2 && bad.every(t => /^[A-G]/.test(t) && /^.[^\s]*(?:\d|[A-G])/.test(t) && !/^[A-G][a-z]{2,}$/.test(t)))
      out.push('line ' + (i + 1) + ' (“' + bad.join(' ') + '”)');
  });
  return out;
}
function render() {
  const style = $('style').value;
  const n = parseInt($('tr').value, 10) || 0;
  const info = {};
  for (const k of ['title','artist','key','tempo','time','ccli']) info[k] = $(k).value.trim();
  let r;
  try {
    r = CP.convert($('src').value, { style, tab: parseInt($('tab').value, 10) || 4, snap: $('snap').checked, transpose: n, spelling: $('spell').value, info, directives: $('dirs').checked });
  } catch (e) {
    $('out').textContent = ''; $('found').textContent = 'Something in this chart tripped the converter: ' + e.message; return;
  }
  lastText = r.text;
  $('out').innerHTML = paint(r.text, style);
  const baseKey = info.key || r.found.key || '';
  $('trshow').textContent = n ? (n > 0 ? 'Up ' + n : 'Down ' + (-n)) + (r.key ? ' to ' + r.key : '') : (baseKey ? 'Key of ' + baseKey : '0');
  const lines = $('src').value ? $('src').value.split('\n').length : 0;
  $('incount').textContent = lines ? lines + (lines === 1 ? ' line' : ' lines') : '';
  const names = { key: 'key', capo: 'capo', tempo: 'tempo', time: 'time', ccli: 'CCLI song' };
  const f = Object.keys(r.found).map(k => names[k] + ' ' + r.found[k]);
  const w = warnings($('src').value);
  let msg = '';
  if (f.length) msg += 'Info lines pulled out of the chart: ' + f.join(', ') + '.' + (style === 'pco' && !$('dirs').checked ? ' Put these in the song’s fields in Planning Center. ' : ' ');
  if (w.length) msg += 'Check spacing, these look like chords run together: ' + w.slice(0, 4).join(', ') + (w.length > 4 ? ' and more' : '') + '.';
  $('found').textContent = msg;
  $('dirhint').textContent = style === 'pco'
    ? ($('dirs').checked ? 'Planning Center will print these {…} lines as notes at the top of the chart.' : 'Left out for Planning Center, which prints {…} lines as notes. Use the song’s own fields there.')
    : 'Standard ChordPro apps read {title}, {key}, {tempo} and the rest as song info.';
}
function update() { render(); save(); }
document.addEventListener('input', update);
document.addEventListener('change', e => {
  if (e.target.id === 'dirs' && e.isTrusted) dirsTouched = true;
  if (e.target.id === 'style' && !dirsTouched) $('dirs').checked = $('style').value === 'standard';
  update();
});
const step = d => { const e = $('tr'); let n = (parseInt(e.value, 10) || 0) + d; if (n > 11) n -= 12; if (n < -11) n += 12; e.value = String(n); e.dispatchEvent(new Event('input', { bubbles: true })); };
$('up').addEventListener('click', () => step(1));
$('down').addEventListener('click', () => step(-1));
$('example').addEventListener('click', () => { $('src').value = EX; $('src').dispatchEvent(new Event('input', { bubbles: true })); });
$('clear').addEventListener('click', () => { $('src').value = ''; $('src').dispatchEvent(new Event('input', { bubbles: true })); $('src').focus(); });
function selectOut() { const r = document.createRange(); r.selectNodeContents($('out')); const s = getSelection(); s.removeAllRanges(); s.addRange(r); }
function said(m) { $('copied').textContent = m; clearTimeout(tm); tm = setTimeout(() => { $('copied').textContent = ''; }, 3000); }
$('copy').addEventListener('click', () => {
  const fallback = () => { selectOut(); said('Selected. Press Ctrl+C or ⌘C'); };
  try { navigator.clipboard.writeText(lastText).then(() => said('Copied'), fallback); } catch (e) { fallback(); }
});
load();
render();
}
