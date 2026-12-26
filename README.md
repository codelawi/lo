# LO Academy
Designed and developed by **Moath Hijazi**. © 2026 Moath Hijazi. The source documents belong to their owners (INSARAG, UN OCHA); this is an independent training app.

Bilingual (English / Arabic) study and mission app for liaison officers, built with React from the files in `~/Desktop/Work/LIAISON`.

**Open it:** double-click `Open LO Academy.command`. It starts a small server only this computer can reach and opens http://localhost:4180.

- `npm run check` checks that every text has both languages and every source page and link exists
- `npm run build` rebuilds the app into `dist/` (needed after any change)
- `src/content/` holds all lessons, checklists, questions, scenarios and forms. Text format: `English || العربية`
- New or updated PDFs: `python3 -m venv .venv && .venv/bin/pip install pypdfium2 openpyxl xlrd`, then `.venv/bin/python scripts/build_library.py ~/Desktop/Work/LIAISON` and `.venv/bin/python scripts/build_sheets.py`, then build again
- `src/content/levels.js` holds the 36 scenarios in playing order, `src/content/journey.js` the mission map
- `npm run package` checks, builds and makes `lo-academy-site.zip`, ready to unzip into a website folder (domain or subfolder, https needed). It includes a hidden `.htaccess` for Apache hosts
- `npm run package` also makes `lo-academy-audio.zip` with the lesson recordings. Unzip it in the same website folder. The recordings are played online only and never saved with the app. See `narration/README.md`
- **Publishing is automatic:** every push to `main` is checked and built on GitHub (`.github/workflows/publish.yml`), then the finished site goes to the `site` branch, which the hosting publishes. Never edit `site` by hand, and never point the hosting at `main`: it holds the source, not the site
- Progress, forms and log are stored in the browser. Use My log > Backup to keep a copy
- Phone and offline use there need the `dist` folder on an https address
