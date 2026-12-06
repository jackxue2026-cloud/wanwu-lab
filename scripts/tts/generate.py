# Generate one mp3 per voice line with Microsoft Edge's read-aloud voices (edge-tts), into clips/{m,f}/<hash>.mp3.
#   m = 云希 YunxiNeural (male), f = 晓晓 XiaoxiaoNeural (female)
# Needs: python3 -m pip install edge-tts. Existing clips are kept, so it only makes what is missing.
# Note: edge-tts uses an unofficial endpoint; fine for family use, switch to Azure Speech for anything public.
import asyncio, json, os, sys
import edge_tts

HERE = os.path.dirname(os.path.abspath(__file__))
LINES = json.load(open(os.path.join(HERE, 'lines.json'), encoding='utf-8'))  # [[hash, text], ...]
VOICES = {'m': 'zh-CN-YunxiNeural', 'f': 'zh-CN-XiaoxiaoNeural'}
OUT = os.path.join(HERE, 'clips')
PROXY = os.environ.get('HTTPS_PROXY')
sem = asyncio.Semaphore(4)

async def one(v, h, text):
    f = os.path.join(OUT, v, h + '.mp3')
    if os.path.exists(f) and os.path.getsize(f) > 500:
        return 0
    async with sem:
        for k in range(4):
            try:
                await edge_tts.Communicate(text, VOICES[v], rate='-6%', proxy=PROXY).save(f)
                return 1
            except Exception as e:
                print('retry', v, h, e, file=sys.stderr)
                await asyncio.sleep(2 + k * 2)
        raise RuntimeError('failed: ' + text)

async def main():
    for v in VOICES:
        os.makedirs(os.path.join(OUT, v), exist_ok=True)
    made = await asyncio.gather(*[one(v, h, t) for v in VOICES for h, t in LINES])
    print('generated', sum(made), 'of', len(made))

asyncio.run(main())
