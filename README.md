# daena.mas-ai.co

The website for Daena, made by MAS-AI Technologies Inc. Plain HTML, CSS and JavaScript on GitHub Pages. There is no build step.

**Merging to `main` publishes the site.** There are no automatic tests, so look at every page first.

## See it on your computer

    python3 -m http.server 8000

Then open http://localhost:8000.

## Where things are

| File | What it holds |
|---|---|
| `index.html` | Home |
| `docs.html` `whats-new.html` `origin.html` `funding.html` `pitch-deck.html` | The other pages |
| `terms-of-service.html` `privacy-policy.html` | Legal text. Change the wording only with the owner. |
| `assets/story/` | The scroll film (pictures packed in `wide-*.json` for screens and `tall-*.json` for phones), the clip for each section, `film.mp4` |
| `assets/css/site.css` `assets/js/site.js` | Look and menu of the other pages, taken from the home page. The home page holds its own. |
| `assets/art/` | Stills from the film, used on the other pages and the deck |
| `assets/daena-guide.js` | Daena, the page guide. Each page holds her prepared answers in a block with the id `daena-guide`. |
| `videos/` | The two films on the home page |
| `llms.txt` `llms-full.txt` | The same facts, for AI assistants |

The header and footer are repeated in every page. Change them in all of them.

What changed in December 2026 and why: `docs/REBUILD-2026-12.md`.

## Writing

Say what works today, in plain words. No number, customer, patent or result goes on the site without a source.
