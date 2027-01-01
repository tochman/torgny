# The guidebook and the films for writers (US-0214)

Everything that `/skribenter` shows from `public/guide/` is made here. The finished files are kept in the repository, so neither the site, the tests nor CI needs the tools below.

| Here | Becomes |
|---|---|
| `guide.html` | The guidebook's text and layout, one `<section class="p">` for each page |
| `capture.cy.ts`, `capture.sh` | The pictures of the tool in `shots/`, with made-up people |
| `script.md`, `subtitles-en.md` | The words of the films: what the voice says, and the English subtitles |
| `voice/` | The voice, one file for each picture in a film (`2-4.mp3` is film 2, picture 4), and `timing.json` with the start and end of each sentence |
| `films.py` | The films, their still pictures and their subtitles |

Needed: Node 22, Google Chrome, and for pictures and films also Python 3, `ffmpeg` and `cwebp`. `npm ci` must have been run. Run everything from the root of the project. The variable `CHROME` names another Chrome than the one in macOS's folder for programs.

## When something has changed

`src/guide/guide.test.ts` fails when a label, a limit, a time or an e-mail in the guidebook is no longer the same as in the code, and when `src/components/guideFiles.ts` gives the wrong size or length. It cannot see pictures, films or other sentences, so look through them too when the writer's pages change.

1. **The guidebook.** Change `guide.html`, and the date on its first page. Then:

   ```sh
   sh docs/guide/build.sh
   ```

   Look at every page: a page that is too full is cut, not continued. The page numbers in the table of contents are written by hand and tested.

2. **The pictures.** All are taken again in about a minute:

   ```sh
   sh docs/guide/capture.sh
   ```

   Then build the guidebook and the films again. If the layout has changed, the numbers that crop and mark a picture must change too: `style="--x…"` in `guide.html`, and the views and rings in `films.py`.

3. **A film.** Change its views in `films.py`, or its words, and make only that film:

   ```sh
   python3 docs/guide/films.py 3
   ```

   It takes about a minute, and prints the length and the size. If the Swedish words change, the voice for that picture must be made again as well, with its sentences in `timing.json`. The voice is Malin from ElevenLabs ("Malin - Professional Swedish Narration", voice `zyfJspwEDo0sxPeFmtsn`, model `eleven_multilingual_v2`, standard settings, one take); it costs about one credit for each character, so make only the pieces that changed. Nothing here calls ElevenLabs.

4. **The page.** Set the size and the lengths in `src/components/guideFiles.ts` and run the test:

   ```sh
   npx vitest run src/guide
   ```

A new label in the guidebook is marked with `data-t` and its key, a number with `data-n` and its name in the test, and an e-mail with `data-mail`.
