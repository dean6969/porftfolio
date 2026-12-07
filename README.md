# Portfolio

Personal site of Edward Nguyen, Senior Data Engineer in Melbourne.
Live at [edwardng.vercel.app](https://edwardng.vercel.app/).

## Stack

Plain HTML, CSS and jQuery. jQuery and the fonts load from a CDN, so there is no build step:
Vercel serves the repository root as a static site on every push to `main`.

## Files

| Path | What it holds |
| --- | --- |
| `index.html` | All content, section by section |
| `style.css` | Design tokens in `:root`, then one block per section, then responsive rules |
| `script.js` | Menu, section highlight, scroll reveals, the lattice that turns around the portrait in the hero, the signal rail beside the roles, pointer effects, stack table role picker, copy email, Melbourne clock |
| `assets/edward-nguyen.jpg` | Portrait used in the hero |
| `assets/Edward_Ng_resume.pdf` | The CV behind every "Download CV" link |
| `assets/og-image.png` | 1200 x 630 image shown when the link is shared |
| `favicon.svg` | Browser tab icon |

The page is readable without JavaScript: `script.js` only adds motion and conveniences.
All animation is switched off for visitors who ask their system for reduced motion.

## Local preview

```bash
python3 -m http.server 5501
```

Then open <http://localhost:5501>.

## Updating

- **CV**: replace `assets/Edward_Ng_resume.pdf` and keep the file name.
- **New role**: copy an `<article class="role">` block in `index.html`, then add a column to the
  "Stack by role" table (one `<col>`, one header cell, one cell per row).
- **Colours and fonts**: change the tokens at the top of `style.css`.
- **Dark tone**: the header, hero, platform band and contact share one dark tone, set by `data-tone` on the
  `<html>` tag in `index.html`: `midnight` (default), `graphite` or `aurora`. Add `?tone=graphite` to the URL
  to preview one without editing the file.
- **Highlighted figures**: wrap a figure in `<b>` inside a role's bullet list and it gets the gold mark.
- **Names on the hero lattice**: the `names` list in the hero section of `script.js`.
