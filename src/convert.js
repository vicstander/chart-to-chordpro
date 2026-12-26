/* Chords-over-lyrics to ChordPro converter. Pure functions, no DOM. */
const CP = (() => {
  const ROOT = '[A-G](?:#|b|\u266F|\u266D)?';
  const QUAL = '(?:maj|Maj|MAJ|ma|M|min|mi|m|dim|aug|sus|add|alt|no|omit|\u00B0|\u00F8|\u0394|\\+|-|o(?=\\d)|[#b\u266F\u266D](?=\\d)|\\d+|\\([^()\\s]*\\))*';
  const CHORD_RE = new RegExp('^' + ROOT + QUAL + '(?:/' + ROOT + ')?$');
  const NC_RE = /^N\.?C\.?$/i;
  const REPEAT_RE = /^(?:\(?\s*[x\u00D7]\s*\d+\s*\)?|\(?\s*\d+\s*[x\u00D7]\s*\)?|\(?\s*repeat\s*\)?)$/i;
  const SYMBOL_RE = /^(?:\|+|\|:|:\||\|\|:|:\|\||\/+|-+|\.+|%|\*+|\(|\)|>|\u2192|~+)$/;

  // A chord token, optionally wrapped in parentheses: (G), (D/F#)
  function chordCore(tok) {
    let t = tok;
    if (t.startsWith('(') && t.endsWith(')') && t.length > 2) t = t.slice(1, -1);
    else if (t.startsWith('(') && !t.includes(')')) t = t.slice(1);
    else if (t.endsWith(')') && !t.includes('(')) t = t.slice(0, -1);
    return t;
  }
  function isChord(tok) {
    const c = chordCore(tok);
    return CHORD_RE.test(c) || NC_RE.test(c);
  }
  const isRepeat = t => REPEAT_RE.test(t);
  const isSymbol = t => SYMBOL_RE.test(t);

  function tokens(line) {
    const out = [];
    const re = /\S+/g;
    let m;
    while ((m = re.exec(line))) out.push({ t: m[0], col: m.index });
    return out;
  }

  function isChordLine(line) {
    const toks = tokens(line);
    if (!toks.length) return false;
    let chords = 0;
    for (const { t } of toks) {
      if (isChord(t)) chords++;
      else if (!isRepeat(t) && !isSymbol(t)) return false;
    }
    return chords > 0;
  }

  const KW = {
    'verse': 'Verse', 'v': 'Verse', 'chorus': 'Chorus', 'prechorus': 'Pre-Chorus',
    'postchorus': 'Post-Chorus', 'bridge': 'Bridge', 'tag': 'Tag', 'intro': 'Intro',
    'outro': 'Outro', 'interlude': 'Interlude', 'instrumental': 'Instrumental',
    'ending': 'Ending', 'coda': 'Coda', 'refrain': 'Refrain', 'turnaround': 'Turnaround',
    'vamp': 'Vamp', 'hook': 'Hook', 'breakdown': 'Breakdown', 'solo': 'Solo', 'channel': 'Channel'
  };
  const HEAD_START = /^[\[(]?\s*(verse|chorus|pre[- ]?chorus|post[- ]?chorus|bridge|tag|intro|outro|interlude|instrumental|ending|coda|refrain|turnaround|vamp|hook|breakdown|solo|channel|v(?=\d))(?![a-z])\s*(\d+[a-z]?(?![a-z])|(?:iv|v?i{1,3}|v)(?![a-z0-9]))?/i;

  // Returns {label, kind, notes:[], chords:string|null} or null
  function parseHeader(line) {
    let s = line.trim().replace(/^[#*]+\s*/, '').replace(/\s*[*]+$/, '');
    const opener = s[0] === '[' ? ']' : s[0] === '(' ? ')' : null;
    const m = s.match(HEAD_START);
    if (!m) return null;
    const key = m[1].toLowerCase().replace(/[- ]/g, '');
    let num = m[2] || '';
    let rest = s.slice(m[0].length).trim();
    const notes = [];
    let chords = null;
    let closed = !opener;
    for (let guard = 0; rest && guard < 12; guard++) {
      if (!closed && rest[0] === opener) { closed = true; rest = rest.slice(1).trim(); continue; }
      let mm;
      if ((mm = rest.match(/^\(([^()]{1,40})\)/))) { notes.push('(' + mm[1].trim() + ')'); rest = rest.slice(mm[0].length).trim(); continue; }
      if ((mm = rest.match(/^\[([^\[\]]{1,40})\]/)) && closed) { notes.push('(' + mm[1].trim() + ')'); rest = rest.slice(mm[0].length).trim(); continue; }
      if ((mm = rest.match(/^(?:[x\u00D7]\s*\d+|\d+\s*[x\u00D7])(?![a-z0-9])/i))) { notes.push(mm[0].replace(/\s+/g, '').toLowerCase()); rest = rest.slice(mm[0].length).trim(); continue; }
      if ((mm = rest.match(/^(?:-|\u2013|\u2014)\s*/)) && /^(?:-|\u2013|\u2014)\s*(?:\(|[x\u00D7]\s*\d|\d+\s*[x\u00D7]|repeat)/i.test(rest)) { rest = rest.slice(mm[0].length).trim(); continue; }
      if ((mm = rest.match(/^repeat(?![a-z])/i))) { notes.push('(repeat)'); rest = rest.slice(mm[0].length).trim(); continue; }
      if (rest[0] === ':') {
        rest = rest.slice(1).trim();
        if (!rest) break;
        if (isChordLine(rest)) { chords = rest; rest = ''; break; }
        continue;
      }
      if (closed && isChordLine(rest)) { chords = rest; rest = ''; break; }
      return null;
    }
    if (rest) return null;
    if (!closed) return null;
    if (key === 'v' && !num) return null;
    if (/^[ivx]+$/i.test(num)) num = num.toUpperCase();
    const name = KW[key];
    const label = name + (num ? ' ' + num : '');
    const kind = key === 'v' ? 'verse' : key === 'refrain' ? 'chorus' : key;
    return { label, kind, notes, chords };
  }

  const META_RES = [
    ['key', /^key\s*(?::|=|-|of)\s*([A-G][#b\u266F\u266D]?m?(?:\s*(?:major|minor|maj|min))?)\s*$/i],
    ['capo', /^capo\s*[:#=-]?\s*(\d{1,2})(?:\s*(?:st|nd|rd|th)?(?:\s*fret)?)?\s*$/i],
    ['tempo', /^(?:tempo|bpm)\s*[:=-]?\s*(\d{2,3})(?:\s*bpm)?\s*$/i],
    ['tempo', /^(\d{2,3})\s*bpm\s*$/i],
    ['time', /^(?:time(?:\s*signature)?|meter)\s*[:=-]?\s*(\d{1,2}\/\d{1,2})\s*$/i],
    ['ccli', /^ccli\s*(?:song)?\s*(?:#|no\.?|number)?\s*[:#]?\s*(\d{3,9})\s*$/i]
  ];
  function parseMeta(line) {
    const s = line.trim();
    for (const [k, re] of META_RES) {
      const m = s.match(re);
      if (m) return { k, v: m[1].trim() };
    }
    return null;
  }
  const isNoteLine = s => /^(?:\u00A9|\(c\)|copyright\b|ccli\s+licen[sc]e|public domain\b)/i.test(s.trim());

  // ---------- transposition ----------
  const SHARP = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
  const FLAT = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B'];
  const BASE = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
  function noteIndex(n) {
    let i = BASE[n[0]];
    const a = n.slice(1);
    if (a === '#' || a === '\u266F') i++;
    if (a === 'b' || a === '\u266D') i--;
    return (i + 12) % 12;
  }
  const FLAT_MAJOR = new Set([5, 10, 3, 8, 1, 6]); // F Bb Eb Ab Db Gb
  const FLAT_MINOR = new Set([2, 7, 0, 5, 10, 3]); // Dm Gm Cm Fm Bbm Ebm
  function keyInfo(k) {
    const m = String(k || '').trim().match(/^([A-G][#b\u266F\u266D]?)\s*(m(?!aj)|min|minor)?/i);
    if (!m) return null;
    const root = m[1][0].toUpperCase() + m[1].slice(1);
    return { idx: noteIndex(root), minor: !!m[2], flat: /[b\u266D]/.test(root) };
  }
  function prefersFlats(idx, minor) { return minor ? FLAT_MINOR.has(idx) : FLAT_MAJOR.has(idx); }
  function nameOf(idx, flats) { return (flats ? FLAT : SHARP)[((idx % 12) + 12) % 12]; }
  function transposeNote(n, steps, flats) { return nameOf(noteIndex(n) + steps, flats); }
  function transposeChord(tok, steps, flats) {
    if (!steps) return tok;
    const c = chordCore(tok);
    const i = tok.indexOf(c);
    const pre = tok.slice(0, i), post = tok.slice(i + c.length);
    if (NC_RE.test(c)) return tok;
    const m = c.match(/^([A-G][#b\u266F\u266D]?)(.*?)(?:\/([A-G][#b\u266F\u266D]?))?$/);
    if (!m) return tok;
    return pre + transposeNote(m[1], steps, flats) + m[2] + (m[3] ? '/' + transposeNote(m[3], steps, flats) : '') + post;
  }
  function transposeKey(k, steps, flats) {
    const ki = keyInfo(k);
    if (!ki || !steps) return k;
    const m = String(k).trim().match(/^([A-G][#b\u266F\u266D]?)(.*)$/i);
    return nameOf(ki.idx + steps, flats) + m[2];
  }

  // ---------- helpers ----------
  function expandTabs(line, w) {
    if (!line.includes('\t')) return line;
    let out = '';
    for (const ch of line) {
      if (ch === '\t') { const n = w - (out.length % w); out += ' '.repeat(n); }
      else out += ch;
    }
    return out;
  }

  function chordOnlyLine(line, wrap) {
    const toks = tokens(line);
    let out = '', last = null;
    for (const tk of toks) {
      if (last !== null) out += ' '.repeat(Math.max(1, tk.col - last));
      out += isChord(tk.t) ? '[' + wrap(tk.t) + ']' : tk.t;
      last = tk.col + tk.t.length;
    }
    return out;
  }

  function mergeLine(chordLine, lyric, wrap, snap) {
    const toks = tokens(chordLine);
    const L = lyric.replace(/\s+$/, '');
    const inside = [], trailing = [], repeats = [];
    for (const tk of toks) {
      if (isRepeat(tk.t)) { repeats.push(tk.t); continue; }
      let col = tk.col;
      const label = isChord(tk.t) ? wrap(tk.t) : tk.t;
      if (col >= L.length) { trailing.push(label); continue; }
      if (snap) {
        const prev = L[col - 1], cur = L[col];
        if (cur !== ' ' && col > 0 && prev !== ' ' && (col === 1 || L[col - 2] === ' ')) col -= 1;
        else if (cur === ' ' && L[col + 1] && L[col + 1] !== ' ') col += 1;
        if (inside.some(x => x.col === col)) col = tk.col;
      }
      inside.push({ col, label });
    }
    inside.sort((a, b) => a.col - b.col);
    let res = '', pos = 0;
    for (const { col, label } of inside) { res += L.slice(pos, col) + '[' + label + ']'; pos = col; }
    res += L.slice(pos);
    if (trailing.length) res = res.replace(/\s+$/, '') + ' ' + trailing.map(t => '[' + t + ']').join(' ');
    if (repeats.length) res += ' ' + repeats.join(' ');
    // Tidy the start: drop indentation, keep one space between a leading chord and later text.
    const lead = res.match(/^(?:\s*\[[^\]]*\])*\s*/)[0];
    const tidied = lead.replace(/^\s+/, '').replace(/\]\s+\[/g, '] [').replace(/\]\s+$/, '] ');
    const body = res.slice(lead.length);
    res = body ? tidied + body : tidied.trim();
    return res.replace(/\s+$/, '');
  }

  // ---------- main ----------
  function convert(text, opt = {}) {
    const o = Object.assign({ style: 'pco', tab: 4, snap: false, transpose: 0, spelling: 'auto', info: {}, directives: false }, opt);
    const raw = String(text || '').replace(/\r\n?/g, '\n').replace(/\u00A0/g, ' ').split('\n');
    const lines = raw.map(l => expandTabs(l, o.tab).replace(/\s+$/, ''));
    const found = {};
    const items = lines.map((l, i) => {
      if (!l.trim()) return { type: 'blank' };
      if (/^\s*[{]/.test(l)) return { type: 'lyric', text: l.trim() };
      const h = parseHeader(l);
      if (h) return { type: 'header', h };
      if (isChordLine(l)) return { type: 'chord', text: l };
      const meta = parseMeta(l);
      if (meta) { if (!found[meta.k]) found[meta.k] = meta.v; return { type: 'skip' }; }
      if (isNoteLine(l)) return { type: 'note', text: l.trim() };
      return { type: 'lyric', text: l };
    }).filter(x => x.type !== 'skip');

    const info = Object.assign({}, o.info);
    for (const k of ['key', 'capo', 'tempo', 'time', 'ccli']) if (!info[k] && found[k]) info[k] = found[k];

    // transposition spelling
    const steps = ((parseInt(o.transpose, 10) || 0) % 12 + 12) % 12;
    let flats = false;
    if (steps) {
      if (o.spelling === 'flats') flats = true;
      else if (o.spelling === 'sharps') flats = false;
      else {
        let ki = keyInfo(info.key);
        if (!ki) {
          const first = items.find(x => x.type === 'chord') || items.find(x => x.type === 'header' && x.h.chords);
          const tk = first && tokens(first.type === 'chord' ? first.text : first.h.chords).find(t => isChord(t.t) && !NC_RE.test(chordCore(t.t)));
          if (tk) ki = keyInfo(chordCore(tk.t));
        }
        flats = ki ? prefersFlats((ki.idx + steps) % 12, ki.minor) : false;
      }
    }
    const wrap = t => transposeChord(t, steps, flats);
    const outKey = info.key ? transposeKey(info.key, steps, flats) : '';

    const out = [];
    const std = o.style === 'standard';
    let env = null;
    const ENV = { verse: 1, chorus: 1, bridge: 1 };
    const pushBlank = () => { if (out.length && out[out.length - 1] !== '') out.push(''); };
    const closeEnv = () => {
      if (!env) return;
      let j = out.length;
      while (j > 0 && out[j - 1] === '') j--;
      out.splice(j, 0, '{end_of_' + env + '}');
      env = null;
    };
    const note = s => std ? '{comment: ' + s + '}' : '{' + s + '}';

    for (let i = 0; i < items.length; i++) {
      const it = items[i];
      if (it.type === 'blank') { pushBlank(); continue; }
      if (it.type === 'header') {
        const { label, kind, notes, chords } = it.h;
        const full = label + (notes.length ? ' ' + notes.join(' ') : '');
        if (std) {
          closeEnv();
          if (ENV[kind]) { out.push('{start_of_' + kind + ': ' + full + '}'); env = kind; }
          else out.push('{comment: ' + full + '}');
        } else out.push(full.toUpperCase());
        if (chords) out.push(chordOnlyLine(chords, wrap));
        continue;
      }
      if (it.type === 'chord') {
        const next = items[i + 1];
        if (next && next.type === 'lyric') { out.push(mergeLine(it.text, next.text, wrap, o.snap)); i++; }
        else out.push(chordOnlyLine(it.text, wrap));
        continue;
      }
      if (it.type === 'note') { out.push(note(it.text)); continue; }
      out.push(it.text.trim() ? it.text.replace(/^\s+/, '') : '');
    }
    closeEnv();
    while (out.length && out[out.length - 1] === '') out.pop();
    while (out.length && out[0] === '') out.shift();

    const head = [];
    if (o.directives) {
      const d = (k, v) => { if (v !== undefined && v !== null && String(v).trim()) head.push('{' + k + ': ' + String(v).trim() + '}'); };
      d('title', info.title); d('artist', info.artist); d('key', outKey); d('tempo', info.tempo);
      d('time', info.time); d('capo', info.capo); d('ccli', info.ccli);
    }
    const body = out.join('\n');
    return { text: head.length ? head.join('\n') + (body ? '\n\n' + body : '') : body, found, key: outKey, flats };
  }

  return { convert, isChord, isChordLine, parseHeader, transposeChord, keyInfo };
})();
if (typeof module !== 'undefined') module.exports = CP;
