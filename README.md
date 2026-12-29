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
| `assets/css/tokens.css` | Colour, type, spacing and motion for the whole site. Start here to change the look. |
| `assets/css/site.css` | Page styles |
| `assets/css/kept.css` | The glass navbar and Daena's avatar and chat, kept from the previous site |
| `assets/js/site.js` | Navbar, avatar and chat answers, demo form |
| `assets/js/home.js` | The job on the home page, the departments drawing, the modes |
| `assets/js/deck.js` | Pitch deck keys and buttons |
| `videos/`, `assets/js/video-player.js` | The two videos and their player (one fix: a first visit no longer starts silent) |
| `llms.txt` `llms-full.txt` | The same facts, for AI assistants |

The header and footer are repeated in every page. Change them in all of them.

What changed in December 2026 and why: `docs/REBUILD-2026-12.md`.

## Writing

Say what works today, in plain words. No number, customer, patent or result goes on the site without a source.
