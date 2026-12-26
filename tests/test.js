const CP = require('../src/convert.js');
// Build a chord line that puts each chord exactly over an anchor word in the lyric.
function over(lyric, pairs, tail = '') {
  let line = '', from = 0;
  for (const [ch, word] of pairs) {
    const col = lyric.indexOf(word, from); if (col < 0) throw new Error('anchor ' + word);
    line = line.padEnd(col) + ch; from = col + 1;
    if (line.length > col + ch.length) throw new Error('overlap ' + ch);
  }
  return line + tail + '\n' + lyric;
}
let fail = 0;
function check(name, input, expected, opt) {
  const got = CP.convert(input, opt).text;
  if (got !== expected) {
    fail++;
    console.log('FAIL: ' + name + '\n--- got ---\n' + got + '\n--- expected ---\n' + expected + '\n');
  } else console.log('ok   ' + name);
}

// 1. Basic alignment, public-domain hymn (Amazing Grace, 1779)
check('basic alignment',
'Verse 1\n' + over('Amazing grace, how sweet the sound', [['G','Amazing'],['G7','how'],['C','sound']], '         G'),
`VERSE 1
[G]Amazing grace, [G7]how sweet the [C]sound [G]`);

// 2. Chords past end of lyric, tabs
check('tabs and chords past end',
"Chorus:\n\tD\t\tA/C#\tBm   G   A\n\tHoly, holy, holy",
`CHORUS
[D]Holy, ho[A/C#]ly, holy [Bm] [G] [A]`);

// 3. Chord-only lines (intro with x2, bars, instrumental)
check('chord-only lines',
`Intro
| G  /  D/F#  / | Em7  /  Cadd9 / |  x2

Instrumental:
G   Dsus4   D`,
`INTRO
| [G]  /  [D/F#]  / | [Em7]  /  [Cadd9] / |  x2

INSTRUMENTAL
[G]   [Dsus4]   [D]`);

// 4. Lyrics with words that look like chords
check('lyric words like chords',
over('Am I the one you call', [['Em','the'],['C','call']]) + '\n' + over('A song of morning rises', [['D','of'],['G','es']]),
`Am I [Em]the one you [C]call
A song [D]of morning ris[G]es`);

// 5. Header variants with brackets, colons, repeat marks and chords after the colon
check('header variants',
`[Verse 2]
(Chorus x2)
Pre-Chorus:
BRIDGE 2 (softly)
Intro: G  D  Em  C
V1:
Tag - x3
Chorus of the angels sing`,
`VERSE 2
CHORUS X2
PRE-CHORUS
BRIDGE 2 (SOFTLY)
INTRO
[G]  [D]  [Em]  [C]
VERSE 1
TAG X3
Chorus of the angels sing`);

// 6. Extensions, sharps, flats, slash chords
check('extensions',
`Bbmaj7   F#m7b5   C#dim7  Eaug  Gsus2  Abadd9  E/G#  A7(b9)  Bø7  C°`,
`[Bbmaj7]   [F#m7b5]   [C#dim7]  [Eaug]  [Gsus2]  [Abadd9]  [E/G#]  [A7(b9)]  [Bø7]  [C°]`);

// 7. Misaligned spacing and indentation, blank lines kept between sections, extra blanks collapsed
check('indent and blanks',
`   Verse 1:

    C                  F
    Be still my heart, the night is long



 Chorus
G
Rest`,
`VERSE 1

[C]Be still my heart, [F]the night is long

CHORUS
[G]Rest`);

// 8. Chord before the lyric starts, and lyric indented further than the chord
check('pickup chord',
`D
     and I will rise`,
`[D] and I will rise`);

// 9. Chord-only line right before a header and at end of file
check('chord-only before header',
`G          D
Light upon the hill
C   G

Outro
Em  C  G`,
`[G]Light upon [D]the hill
[C]   [G]

OUTRO
[Em]  [C]  [G]`);

// 10. Transpose G -> A with sharps, key directive, slash chord bass
check('transpose up 2',
`G      D/F#     Em
Holy, holy, holy`,
`{title: Holy Holy}
{key: A}

[A]Holy, h[E/G#]oly, holy [F#m]`,
  { transpose: 2, directives: true, info: { title: 'Holy Holy', key: 'G' } });

// 11. Transpose G -> F should spell with flats
check('transpose to flat key',
over('Come thou fount', [['G','Come'],['C','thou'],['D','fount']], '        Em'),
`[F]Come [Bb]thou [C]fount [Dm]`,
  { transpose: -2 });

// 12. Metadata lines lifted from the chart; copyright line becomes a note
check('metadata lines',
`Key: E
Capo 2
Tempo: 72
Verse 1
E
Words
© Public Domain`,
`{title: Song}
{key: E}
{tempo: 72}
{capo: 2}

{start_of_verse: Verse 1}
[E]Words
{comment: © Public Domain}
{end_of_verse}`,
  { style: 'standard', directives: true, info: { title: 'Song' } });

// 13. Standard ChordPro environments close before blank lines
check('standard environments',
`Verse 1
G
One
Chorus
C
Two
Intro
D`,
`{start_of_verse: Verse 1}
[G]One
{end_of_verse}
{start_of_chorus: Chorus}
[C]Two
{end_of_chorus}
{comment: Intro}
[D]`, { style: 'standard' });

// 14. Snap option fixes chords one column off
check('snap to word start',
`  G        C
Amazing grace`,
`Am[G]azing gra[C]ce`);
check('snap on',
` G     C
Amazing grace`,
`[G]Amazing [C]grace`, { snap: true });

// 15. Lines that are mostly chord-like words but are lyrics
check('lyric A alone stays lyric when it has other words',
`C         G
Be all in all`,
`[C]Be all in [G]all`);

// 16. Already-ChordPro lines pass through
check('pass-through',
`[G]Already [C]done
{comment: note}`,
`[G]Already [C]done
{comment: note}`);

// 17. Windows line endings and N.C.
check('crlf and N.C.',
"G        N.C.\r\nStand and sing\r\n",
`[G]Stand and[N.C.] sing`);

// 18. Parenthesized chords and repeat markers over lyrics
check('paren chords',
`G       (D)        x2
Sing it again`,
`[G]Sing it [(D)]again x2`);

// 19. Repeat markers in lyric lines remain
check('lyric repeat',
`Holy, holy (x2)`, `Holy, holy (x2)`);

// 20. Transpose with parenthesized chords
check('transpose parens',
`C   (G)  Am7/G
Grace`,
`[D]Grac[(A)]e [Bm7/A]`, { transpose: 2 });


// 21. More header shapes
check('more headers',
`**Chorus**
[Pre Chorus]
Bridge (x4)
Verse 1 (x2):
CHORUS 2
Interlude: | G | D |
Tag, you're it
Ending of the day`,
`CHORUS
PRE-CHORUS
BRIDGE (X4)
VERSE 1 (X2)
CHORUS 2
INTERLUDE
| [G] | [D] |
Tag, you're it
Ending of the day`);

// 22. Two chord lines in a row, then lyric merges with the second
check('two chord lines',
`G  D
C         G
O worship the King`,
`[G]  [D]
[C]O worship [G]the King`);

// 23. Key line variants
check('key variants', `Key - Bb\nCCLI Song # 1234567\nBb\nHi`, `{key: Bb}\n{ccli: 1234567}\n\n[Bb]Hi`, { directives: true });

// 24. Token checks
const yes = ['A','Am','Bb','F#m7b5','Cmaj7','Dsus4','Gadd9','E/G#','Ebmaj9','C#dim','Eaug','A7(b9)','N.C.','(G)','Bø7','Fm6','G5','Asus2/C#','D2/F#'];
const no = ['Go','Do','Bad','Ebb','Add','Dim','I','Be','Amen','C.','A-men','Cab','Em,'];
for (const t of yes) if (!CP.isChord(t)) { fail++; console.log('FAIL chord ' + t); }
for (const t of no) if (CP.isChord(t)) { fail++; console.log('FAIL not chord ' + t); }
console.log(fail ? fail + ' failing' : 'all passed (with extras)');
