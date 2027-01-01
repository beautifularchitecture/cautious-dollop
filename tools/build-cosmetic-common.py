"""Names seen on at least 25 products in the Open Beauty Facts export (ODbL).

Used only to tell a real ingredient name from a misread one; it says nothing about safety.
Usage: python3 -I tools/build-cosmetic-common.py beauty.csv.gz packages/core/data/cosmetic-common.json
"""
import collections, csv, gzip, json, re, sys
csv.field_size_limit(10**9)
count = collections.Counter()
for row in csv.DictReader(gzip.open(sys.argv[1], 'rt', encoding='utf8', errors='replace'), delimiter='\t', quoting=csv.QUOTE_NONE):
    text = re.sub(r'\([^)]*\)', ' ', row['ingredients_text'] or '').lower()
    names = set()
    for part in re.split(r'[;•·]|,(?!\d)', text):
        for n in part.split('/'):
            n = re.sub(r'\s+', ' ', re.sub(r'[*_]', '', n)).strip(' .')
            if 2 < len(n) < 60 and ':' not in n: names.add(n)
    count.update(names)
json.dump(sorted(n for n, c in count.items() if c >= 25), open(sys.argv[2], 'w', encoding='utf8'), ensure_ascii=False, indent=0)
print(sum(c >= 25 for c in count.values()))
