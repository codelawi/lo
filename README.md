# LO Academy
Bilingual (English / Arabic) study and mission app for liaison officers, built with React from the files in `~/Desktop/Work/LIAISON`.

**Open it:** double-click `Open LO Academy.command`. It starts a small server only this computer can reach and opens http://localhost:4180.

- `npm run check` checks that every text has both languages and every source page and link exists
- `npm run build` rebuilds the app into `dist/` (needed after any change)
- `src/content/` holds all lessons, checklists, questions, scenarios and forms. Text format: `English || العربية`
- New or updated PDFs: `python3 -m venv .venv && .venv/bin/pip install pypdfium2`, then `.venv/bin/python scripts/build_library.py ~/Desktop/Work/LIAISON`, then build again
- `src/content/levels.js` holds the 36 scenarios in playing order, `src/content/journey.js` the mission map
- `npm run package` checks, builds and makes `lo-academy-site.zip`, ready to unzip into a website folder (domain or subfolder, https needed). It includes a hidden `.htaccess` for Apache hosts
- Progress, forms and log are stored in the browser. Use My log > Backup to keep a copy
- Phone and offline use there need the `dist` folder on an https address

**Source documents:** `public/library/` and `public/pages.json` are not in this repository. Rebuild them from your own copies with `scripts/build_library.py` before `npm run build`; without them, document pages and file search do not work.
