"""Turns the Excel files in public/library into simple tables the app can show without Excel.
Needs openpyxl and xlrd. Run: .venv/bin/python scripts/build_sheets.py"""
import glob, html, json, os, warnings
import openpyxl, xlrd
warnings.filterwarnings('ignore')
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); out = os.path.join(root, 'public', 'sheets'); os.makedirs(out, exist_ok=True)
def text(v):
    if v is None: return ''
    if isinstance(v, float) and v.is_integer(): v = int(v)
    if hasattr(v, 'strftime'): v = v.strftime('%Y-%m-%d')
    return str(v).strip()
def table(cells, bold, merges):  # cells {(r,c): text}; merges (r1,r2,c1,c2), ends excluded
    cells = {k: v for k, v in cells.items() if v}
    if not cells: return ''
    rows = sorted({r for r, _ in cells}); cols = sorted({c for _, c in cells}); span, hide = {}, set()
    for a, b, c, d in merges:
        R = [r for r in rows if a <= r < b]; C = [x for x in cols if c <= x < d]
        if not R or not C or (a, c) not in cells: continue
        span[(a, c)] = (len(R), len(C)); hide |= {(r, x) for r in R for x in C} - {(a, c)}
    h = ''
    under = {r + k for (r, _), (n, _) in span.items() for k in range(n) if n > 1}
    for r in rows:
        h += '<tr>'
        only = [c for c in cols if (r, c) in cells and (r, c) not in hide]
        if len(only) == 1 and r not in under:  # a heading: let it use the whole width
            t = html.escape(cells[(r, only[0])]).replace('\n', '<br>'); h += f'<td colspan="{len(cols)}">' + (f'<b>{t}</b>' if (r, only[0]) in bold else t) + '</td></tr>'; continue
        for c in cols:
            if (r, c) in hide: continue
            rs, cs = span.get((r, c), (1, 1)); at = (f' rowspan="{rs}"' if rs > 1 else '') + (f' colspan="{cs}"' if cs > 1 else ''); t = html.escape(cells.get((r, c), '')).replace('\n', '<br>')
            h += f'<td{at}>' + (f'<b>{t}</b>' if t and (r, c) in bold else t) + '</td>'
        h += '</tr>'
    return '<table><tbody>' + h + '</tbody></table>'
for f in sorted(glob.glob(os.path.join(root, 'public/library/*.xls*'))):
    S = []
    if f.endswith('x'):
        for s in openpyxl.load_workbook(f, data_only=True):
            if s.sheet_state != 'visible': continue
            cells = {(c.row, c.column): text(c.value) for row in s.iter_rows() for c in row}; bold = {(c.row, c.column) for row in s.iter_rows() for c in row if c.font and c.font.b}
            S.append([s.title, table(cells, bold, [(m.min_row, m.max_row + 1, m.min_col, m.max_col + 1) for m in s.merged_cells.ranges])])
    else:
        w = xlrd.open_workbook(f, formatting_info=True)
        for s in w.sheets():
            if s.visibility: continue
            cells, bold = {}, set()
            for r in range(s.nrows):
                for c in range(s.row_len(r)):
                    x = s.cell(r, c); v = xlrd.xldate_as_datetime(x.value, w.datemode) if x.ctype == 3 else '' if x.ctype == 5 else x.value
                    cells[(r, c)] = text(v)
                    if w.font_list[w.xf_list[x.xf_index].font_index].bold: bold.add((r, c))
            S.append([s.name, table(cells, bold, s.merged_cells)])
    S = [x for x in S if x[1]]; i = os.path.basename(f).split('.')[0]; assert S, f
    json.dump(S, open(os.path.join(out, i + '.json'), 'w'), ensure_ascii=False); print(i, [(n, h.count('<tr>')) for n, h in S])
