"""The expert template (DREAMS_Assessment_Engine_Template.xlsx) -> engine JSON.

  python3 scripts/template_to_config.py TEMPLATE.xlsx OUT.json VERSION            the config only (Settings, Standards, Measures,
                                                                                  Unit_Map, Menu), for engine_config
  python3 scripts/template_to_config.py TEMPLATE.xlsx OUT.json NAME --fixture     a test fixture: the worked example's
                                                                                  inputs + every computed value
For --fixture, recalculate the workbook first (LibreOffice), so the computed values are stored in the file.
Needs openpyxl."""
import json, sys, datetime as dt, openpyxl
src, out, name = sys.argv[1], sys.argv[2], sys.argv[3]
FIXTURE = '--fixture' in sys.argv[4:]
wb = openpyxl.load_workbook(src, data_only=True)
D = lambda v: v.date().isoformat() if isinstance(v, dt.datetime) else (v.isoformat() if isinstance(v, dt.date) else v)
st = wb['Settings']; S = {}; hol = []
for r in st.iter_rows(min_row=5, values_only=True):
    if r[0] and r[0] not in ('AsOf', 'Tomorrow', 'UnitStart') and r[2] is not None and isinstance(r[0], str) and r[0][0].isupper() and ' ' not in r[0]: S[r[0]] = r[2]
    if r[1] and r[2] is not None and isinstance(r[2], (dt.date, dt.datetime)) and r[0] is None: hol.append(D(r[2]))
S['NoRespCounts'] = S['NoRespCounts'] == 'Yes'
asof = D(st['C5'].value)
stds = []
for r in wb['Standards'].iter_rows(min_row=5, values_only=True):   # until the first blank code (the note row below the table)
    if not r[0] or ' ' in str(r[0]).strip(): break
    stds.append({'code': r[0], 'prereq': r[4] or None, 'kind': 'Observation' if r[3] == 'Observation' else 'Skill', 'target': (r[10] or None) if len(r) > 10 else None})
# Measures: id, part, standard, target language, modes allowed, kind (Dec 8: kindergarten master list)
measures = [{'id': r[0], 'part': r[1], 'standard': r[2], 'target': r[13], 'modes': [m.strip() for m in (r[14] or '').split(',') if m.strip()], 'kind': r[15] or 'Skill'}
            for r in wb['Measures'].iter_rows(min_row=5, values_only=True) if r[0] and len(r) > 15 and r[13]]
um = [{'date': D(r[1]), 'main': r[2], 'others': [x.strip() for x in (r[3] or '').split(',') if x.strip()]} for r in wb['Unit_Map'].iter_rows(min_row=5, values_only=True) if r[1]]
menu = [{'stage': r[1], 'reason': r[2], 'part': r[3], 'options': [x for x in r[4:7] if x]} for r in wb['Menu'].iter_rows(min_row=5, values_only=True) if r[1]]
roster = [{'child': r[0], 'responseMode': r[1], 'present': r[2] == 'Y', 'lowCheckins': r[3]} for r in wb['Roster'].iter_rows(min_row=5, values_only=True) if r[0]]
obs = []
for r in wb['Observations'].iter_rows(min_row=2, values_only=True):
    if not r[0]: continue
    obs.append({'seq': r[0], 'date': D(r[1]), 'child': r[2], 'standard': r[3], 'level': r[4], 'part': r[5], 'measure': r[6], 'checkType': r[7],
                'outcome': r[8], 'reason': r[9], 'support': r[10], 'language': r[11], 'scoredBy': r[12], 'mode': r[13]})
cs = wb['Child_Status']; hdr = [c.value for c in cs[4]]
rows, changes = [], []
for r in cs.iter_rows(min_row=5, values_only=True):
    if not r[0] or not str(r[0]).startswith('Child'): continue
    x = dict(zip(hdr, r))
    if x['Change running since']: changes.append({'child': x['Child'], 'standard': x['Standard'], 'level': x['Level'], 'since': D(x['Change running since']), 'option': 1})
    rows.append({'child': x['Child'], 'standard': x['Standard'], 'level': x['Level'], 'stage': x['Stage'], 'low': x['Independent rate: low end'],
                 'high': x['Accuracy (recent): high end'], 'watch': x['Watch'] == 'Watch', 'coverage': x['Coverage'] or '', 'evidence': x['Evidence'],
                 'evidenceAge': x['Evidence age'] or '', 'changeCheck': x['Change check'] or '', 'action': x['Action type'] or '',
                 'tomorrow': x['Tomorrow'] or '', 'nextStep': x['Next step'] or '', 'why': x['Why (numbers)'], 'current': x['Current level'] == 'Yes',
                 'prereqStatus': x['Prerequisite status']})
kids = [{'child': r[0], 'dailyCoverage': r[6] or '', 'access': r[7] or '', 'wellbeing': r[8] or '', 'focus': None if r[11] in (None, '') else r[11] == 'Yes'}
        for r in wb['Roster'].iter_rows(min_row=5, values_only=True) if r[0]]
cls = [{'standard': r[0], 'counts': dict(zip(['Not enough evidence', 'Not yet', 'Acquiring', 'Independent', 'Generalized', 'Maintained'], r[1:7])), 'decision': r[13]}
       for r in wb['Class_Summary'].iter_rows(min_row=5, max_row=7, values_only=True) if r[0]]
checks = [r[3] for r in wb['Nightly_Checks'].iter_rows(min_row=5, values_only=True) if r[0]]
if not FIXTURE:
    json.dump({'version': name, 'settings': S, 'holidays': hol, 'standards': stds, 'measures': measures, 'unitMap': um, 'menu': menu}, open(out, 'w'), indent=1, ensure_ascii=False)
    print('config', name, 'settings', len(S), 'standards', len(stds), 'measures', len(measures), 'unit days', len(um), 'menu rows', len(menu)); sys.exit()
fx = {'name': name, 'source': 'DREAMS_Assessment_Engine_Template.xlsx (worked example, fictional children), recalculated by LibreOffice',
      'input': {'asOf': asof, 'obs': obs, 'roster': roster, 'changes': changes,
                'config': {'version': 'template-2026-12-08', 'settings': S, 'holidays': hol, 'standards': stds, 'measures': measures, 'unitMap': um, 'menu': menu}},
      'expected': {'tomorrow': D(st['C6'].value), 'rows': rows, 'children': kids, 'classLines': cls, 'checks': checks}}
json.dump(fx, open(out, 'w'), indent=1)
print(name, len(obs), 'obs', len(rows), 'rows', 'settings', len(S), 'holidays', hol)
