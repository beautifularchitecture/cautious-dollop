"""Build packages/core/data/additives.json from the Open Food Facts additives taxonomy (ODbL).

Usage: python3 -I tools/build-additives.py additives.txt packages/core/data/additives.json
Takes identity, English names, purposes and the EFSA exposure finding. Our own ratings live in
packages/core/src/additive-ratings.ts.
"""
import json, re, sys
src, out = sys.argv[1:3]
res = {}
for block in re.split(r'\n\s*\n', open(src, encoding='utf8').read()):
    props, names = {}, None
    for line in block.split('\n'):
        if line.startswith('#'): continue
        m = re.match(r'(en|xx): (.+)', line)
        if m and (m[1] == 'en' or names is None):
            names = [n.strip() for n in m[2].split(',')]; continue
        m = re.match(r'([a-z_]+):en: ?(.*)', line)
        if m: props[m[1]] = m[2].strip()
    if not names or not re.match(r'^E\d', names[0]): continue
    code = names[0]
    syn = [n for n in names[1:] if not re.match(r'^(E|INS|ins)?\s?\d', n)]
    item = {'code': code, 'name': syn[0] if syn else code}
    if len(syn) > 1: item['also'] = syn[1:]
    cls = [c.strip().replace('en:', '').replace('-', ' ') for c in props.get('additives_classes', '').split(',') if c.strip()]
    if cls: item['purpose'] = cls
    risk = props.get('efsa_evaluation_overexposure_risk', '').replace('en:', '')
    if risk: item['risk'] = risk
    if props.get('efsa_evaluation'):
        item['efsa'] = {'title': props['efsa_evaluation'], 'year': props.get('efsa_evaluation_date', '')[:4]}
        url = props.get('efsa_evaluation_url', '')
        if url.startswith('http'): item['efsa']['url'] = url
    res[code.lower()] = item
json.dump(res, open(out, 'w', encoding='utf8'), ensure_ascii=False, indent=0, sort_keys=True)
print(len(res), 'additives')
