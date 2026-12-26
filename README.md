# Chart to ChordPro

A one-page tool that turns song charts written with chords on the line above the lyrics into ChordPro, with each chord in square brackets at its exact place in the words. The output is set up to paste cleanly into Planning Center Services.

Everything runs in the browser. There is no server, no sign-in and no outside calls apart from loading two Google Fonts.

## Use it

Open `index.html` in any browser, paste a chart into the left pane, and press **Copy** on the right.

- **Output style:** *Planning Center* writes section headings in capitals (`VERSE 1`), which is how Planning Center spots sections. *Standard ChordPro* writes `{start_of_verse}` / `{end_of_verse}` blocks for verses, choruses and bridges, and `{comment: ...}` for other sections.
- **Transpose:** moves every chord, slash bass included, by half steps. Sharps or flats follow the target key, or you can force one.
- **Song info:** title, artist, key, tempo, time and CCLI song number, written as `{directive}` lines when turned on. They are off by default for Planning Center, which prints `{...}` lines as notes; use the song's own fields there instead.
- **Tab width** and an optional nudge for chords that sit one letter off the start of a word.

### Pasting into Planning Center

1. Keep the style on **Planning Center** and press **Copy**.
2. In Services, open the song's arrangement, edit its lyrics and chords, and paste.
3. Put the title, key, tempo and CCLI number in the song's own fields.

## What it recognizes

- **Chord lines:** every word on the line is a chord, a bar or slash mark, or a repeat like `x2`. Lyrics such as "Am I" or "A song" stay lyrics.
- **Chords:** sharps, flats, slash chords, `sus`, `add9`, `maj7`, `m7b5`, `dim`, `aug`, `°`, `ø`, `(b9)`, `N.C.`, and chords in parentheses.
- **Headings:** Verse, Chorus, Pre-Chorus, Post-Chorus, Bridge, Tag, Intro, Outro, Interlude, Instrumental, Ending, Refrain and more, with numbers, brackets, colons, `x2` or a note in parentheses. `Intro: G D Em C` becomes a heading and a chord line.
- **Info lines:** `Key: G`, `Capo 2`, `Tempo 72`, `Time: 6/8` and `CCLI Song # 1234567` are taken out of the body and used as song info. Copyright lines become notes.

## Known limits

- A lyric line made only of chord-like words, such as a line that is just "A", is read as chords.
- Chords that run past the end of a lyric line are added after the last word, separated by spaces.
- Chords are placed by column, so charts typed in a proportional font may need the nudge option or a hand fix.
- Transposing respells every chord in one system (sharps or flats) chosen from the key.

## Project layout

| Path | What it is |
| --- | --- |
| `index.html` | The finished page, self-contained. |
| `src/convert.js` | The converter, as pure functions with no page code. Works in Node too. |
| `src/ui.js` | The page script: wiring, copy button, warnings, saved settings. |
| `src/page.html` | The page template: markup, styles and a build marker. |
| `build.js` | Puts `convert.js` and `ui.js` into the template to make `index.html`. |
| `tests/test.js` | 24 test charts and chord-name checks. |

After changing anything in `src/`, rebuild and test:

```sh
node build.js
node tests/test.js
```

Test charts and the built-in example use only original lines or public-domain hymn texts.
