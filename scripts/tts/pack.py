# Join each page's clips into one mp3 per voice, which the pages load in one go:
#   public/voice/{m,f}/<page>.mp3   the clips end to end (still a valid mp3)
#   public/voice/{m,f}/<page>.json  {hash: [byte offset, byte length]}
# pages.json lists which line hashes each page (hub, bike, gen, sub) can speak.
import json, os

HERE = os.path.dirname(os.path.abspath(__file__))
CLIPS = os.path.join(HERE, 'clips')
DEST = os.path.join(HERE, '..', '..', 'public', 'voice')
PAGES = json.load(open(os.path.join(HERE, 'pages.json'), encoding='utf-8'))

for v in ('m', 'f'):
    os.makedirs(os.path.join(DEST, v), exist_ok=True)
    for page, hashes in PAGES.items():
        index, data = {}, bytearray()
        for h in dict.fromkeys(hashes):
            b = open(os.path.join(CLIPS, v, h + '.mp3'), 'rb').read()
            index[h] = [len(data), len(b)]
            data += b
        open(os.path.join(DEST, v, page + '.mp3'), 'wb').write(data)
        with open(os.path.join(DEST, v, page + '.json'), 'w', encoding='utf-8') as f:
            json.dump(index, f, separators=(',', ':'))
        print(v, page, len(index), 'clips', round(len(data) / 1e6, 2), 'MB')
