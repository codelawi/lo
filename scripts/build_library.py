"""Copies the LIAISON files into public/library and builds the page-by-page search index.
Run:  python3 -m venv .venv && .venv/bin/pip install pypdfium2
      .venv/bin/python scripts/build_library.py ~/Desktop/Work/LIAISON"""
import sys, os, re, json, shutil
import pypdfium2 as P
src = os.path.expanduser(sys.argv[1]); root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
out = os.path.join(root, 'public', 'library'); os.makedirs(out, exist_ok=True)
NOISE = re.compile(r'^\s*(\d+|United Nations Office for the Coord.*|www\.unocha\.org|INSARAG Guidelines 2026\s*[-–].*|Guide - ICMS.*|ICMS - .*Guide \(Final.*)\s*$')
FIXED = {'ICMS_UCC.pdf':'icms-ucc','ICMS_RDC.pdf':'icms-rdc','ICMS_TEAM.pdf':'icms-team','ICMS_EXCON.pdf':'icms-excon','INSARAG UC Handbook 2022.pdf':'uc'}
docs, pages = [], []
for r, _, fs in os.walk(src):
    for f in sorted(fs):
        ext = f.rsplit('.', 1)[-1].lower()
        if ext not in ('pdf', 'xls', 'xlsx') or f.startswith('.'): continue
        stem = f.rsplit('.', 1)[0]
        m = re.match(r'Appendix (\d)\.(\d+)', stem); v = re.match(r'[Vv]olume (\d)$', stem)
        if f in FIXED: i, g = FIXED[f], ('handbook' if FIXED[f] == 'uc' else 'icms')
        elif 'Arabic_Summary' in f: i, g = 'ar-' + stem.split('_')[1].lower(), 'arabic'
        elif m: i, g = f'a{m[1]}-{m[2]}', 'v' + m[1]
        elif v: i, g = 'v' + v[1], 'v' + v[1]
        elif f.startswith('VOSOCC'): i, g = 'vo', 'handbook'
        else: i, g = re.sub(r'\W+', '-', stem.lower()), 'other'
        st = 'void' if 'VOID' in f else 'wip' if 'progress' in f else 'empty' if i == 'a3-1' else ''
        shutil.copyfile(os.path.join(r, f), os.path.join(out, f'{i}.{ext}'))
        n = 0
        if ext == 'pdf':
            d = P.PdfDocument(os.path.join(r, f)); n = len(d)
            if g != 'arabic':  # text inside the Arabic PDFs is stored in visual order, so it cannot be searched
                for k in range(n):
                    t = d[k].get_textpage().get_text_range().replace('\r', '').replace('\ufffe', '')
                    t = ' '.join(x.strip() for x in t.split('\n') if x.strip() and not NOISE.match(x))
                    if len(t) > 40 and not t.startswith('Abbreviations BoO'): pages.append([i, k + 1, t])
        title = re.sub(r'\s*-?\s*(Work in progress|VOID)$', '', stem).replace('_', ' ')
        docs.append(dict(id=i, g=g, t=title[0].upper() + title[1:], ext=ext, n=n, st=st, kb=round(os.path.getsize(os.path.join(r, f)) / 1024)))
key = lambda d: [int(x) if x.isdigit() else x for x in re.split(r'(\d+)', d['id'])]
docs.sort(key=lambda d: (d['g'], not re.match(r'v\d$', d['id']), str(d['id'][0]), [x if isinstance(x, int) else 0 for x in key(d)]))
json.dump(docs, open(os.path.join(root, 'src/content/docs.json'), 'w'), indent=0)
json.dump(pages, open(os.path.join(root, 'public/pages.json'), 'w'), ensure_ascii=False)
print(len(docs), 'files', len(pages), 'searchable pages'); assert len({d['id'] for d in docs}) == len(docs)
