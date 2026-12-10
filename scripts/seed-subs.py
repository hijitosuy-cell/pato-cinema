# Subtítulos en español para Pato TV (y la Cinemateca libre), traducidos SIN conexión con el
# traductor libre Argos / OPUS-MT (inglés → español). Así se ven en español en cualquier
# celular, PC o tele, sin depender del navegador.
#
#  - Si el Internet Archive trae subtítulos en español, se usan tal cual.
#  - Si los trae en inglés (hechos por personas o automáticos), se traducen.
#  - Pato TV se queda SOLO con lo que se puede ver en español (audio en español o subtítulos).
#
# Requisitos: pip install argostranslate  (y el paquete en→es instalado)
# Uso: python scripts/seed-subs.py            (Pato TV)
#      python scripts/seed-subs.py ids.txt    (además, identificadores del Archive, uno por línea)
import json, os, re, sys, time, urllib.request, urllib.parse
import ctranslate2, sentencepiece as spm

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'public', 'seed', 'subs')
CH = os.path.join(ROOT, 'public', 'seed', 'tv', 'channels.json')
UA = {'User-Agent': 'PatoCinemaSeed/1.0 (personal, non-commercial)'}
os.makedirs(OUT, exist_ok=True)

MODEL = os.path.join(os.path.expanduser('~'), '.local', 'share', 'argos-translate', 'packages', 'en_es')
sp = spm.SentencePieceProcessor(model_file=os.path.join(MODEL, 'sentencepiece.model'))
tr = ctranslate2.Translator(os.path.join(MODEL, 'model'), device='cpu', intra_threads=os.cpu_count() or 4)

def get(url, tries=4):
    for a in range(tries):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=40) as r:
                return r.read()
        except Exception:
            time.sleep(3 * (a + 1))
    return None

ES = re.compile(r'(^|[._\-\s(])(es|spa|esp|spanish|espa[nñ]ol|castellano|latino)([._\-\s)]|$)', re.I)
TS = re.compile(r'(\d{1,2}:)?(\d{1,2}):(\d{2})[,.](\d{1,3})')

def ts(m):
    h = int((m.group(1) or '0:')[:-1]); mi = int(m.group(2)); s = int(m.group(3)); ms = int(m.group(4).ljust(3, '0'))
    return h * 3600 + mi * 60 + s + ms / 1000

def fmt(t):
    h = int(t // 3600); m = int(t % 3600 // 60); s = t % 60
    return f'{h:02d}:{m:02d}:{s:06.3f}'

def parse(txt):
    cues = []
    for block in re.split(r'\n\s*\n', txt.replace('\r', '')):
        lines = [l for l in block.split('\n') if l.strip()]
        idx = next((i for i, l in enumerate(lines) if '-->' in l), -1)
        if idx < 0: continue
        a, _, b = lines[idx].partition('-->')
        ma, mb = TS.search(a), TS.search(b)
        if not ma or not mb: continue
        text = ' '.join(re.sub(r'<[^>]+>|\{[^}]+\}', '', l).strip() for l in lines[idx + 1:]).strip()
        if re.sub(r'[\W_]+', '', text): cues.append([ts(ma), ts(mb), text])
    return cues

def translate(texts):
    out = []
    for i in range(0, len(texts), 64):
        part = texts[i:i + 64]
        toks = [sp.encode(t[:400], out_type=str) for t in part]
        res = tr.translate_batch(toks, max_batch_size=64, beam_size=2)
        out += [sp.decode(r.hypotheses[0]) for r in res]
    return out

def wrap(t, n=42):
    if len(t) <= n: return t
    cut = t.rfind(' ', 0, len(t) // 2 + 10)
    return t[:cut] + '\n' + t[cut + 1:] if cut > 0 else t

def make(ia):
    dst = os.path.join(OUT, ia + '.vtt')
    if os.path.exists(dst): return json.load(open(dst + '.json', encoding='utf8')) if os.path.exists(dst + '.json') else {'kind': 'sub'}
    raw = get(f'https://archive.org/metadata/{urllib.parse.quote(ia)}')
    if not raw: return None
    files = [f['name'] for f in json.loads(raw).get('files', []) if re.search(r'\.(srt|vtt)$', f['name'], re.I)]
    if not files: return None
    real = [f for f in files if '.asr.' not in f.lower()]
    es = next((f for f in real if ES.search(f)), None)
    pick = es or (real[0] if real else files[0])
    body = get(f'https://archive.org/download/{urllib.parse.quote(ia)}/{urllib.parse.quote(pick)}')
    if not body: return None
    cues = parse(body.decode('utf-8', 'replace'))
    if len(cues) < 8: return None
    if not es:
        tx = translate([c[2] for c in cues])
        for c, t in zip(cues, tx): c[2] = t
    kind = 'es' if es else ('asr' if '.asr.' in pick.lower() else 'tr')
    note = {'es': 'Subtítulos en español', 'tr': 'Subtítulos traducidos al español', 'asr': 'Subtítulos automáticos traducidos al español (aproximados)'}[kind]
    with open(dst, 'w', encoding='utf8') as f:
        f.write(f'WEBVTT\n\nNOTE {note}\n\n')
        for a, b, t in cues: f.write(f'{fmt(a)} --> {fmt(b)}\n{wrap(t)}\n\n')
    meta = {'kind': kind}
    json.dump(meta, open(dst + '.json', 'w', encoding='utf8'))
    return meta

PER_CHANNEL = 16  # programas en español por canal (unas 20 horas de emisión)

def safe(ia):
    try: return make(ia)
    except Exception as e:
        print('  fallo', ia, e, flush=True); return None

if __name__ == '__main__':
    from concurrent.futures import ThreadPoolExecutor
    # con una lista de identificadores solo se hacen esas obras (Pato TV ya no se toca: tiene canales en vivo)
    chans = [] if len(sys.argv) > 1 else json.load(open(CH, encoding='utf8'))
    extra = [l.strip() for l in open(sys.argv[1], encoding='utf8') if l.strip()] if len(sys.argv) > 1 else []
    t0 = time.time()
    with ThreadPoolExecutor(6) as pool:
        for ch in chans:
            keep = []
            items = ch['items']
            for i in range(0, len(items), 6):
                if len(keep) >= PER_CHANNEL: break
                part = items[i:i + 6]
                for it, m in zip(part, pool.map(lambda x: safe(x['iaId']), part)):
                    if m: it['es'] = m['kind']
                    elif ch['key'] == 'espanol': it['es'] = 'audio'
                    if it.get('es') and len(keep) < PER_CHANNEL: keep.append(it)
            print(f"Canal {ch['n']} {ch['name']}: {len(keep)} en español  ({int(time.time() - t0)} s)", flush=True)
            ch['items'] = keep
        chans = [c for c in chans if len(c['items']) >= 5]
        if chans: json.dump(chans, open(CH, 'w', encoding='utf8'), ensure_ascii=False)
        print(f'Pato TV: {len(chans)} canales en español', flush=True)
        n = 0
        for m in pool.map(safe, extra):
            n += 1
            if n % 20 == 0: print(f'Cinemateca: {n}/{len(extra)} ({int(time.time() - t0)} s)', flush=True)
    idx = sorted(f[:-4] for f in os.listdir(OUT) if f.endswith('.vtt'))
    json.dump(idx, open(os.path.join(OUT, 'index.json'), 'w', encoding='utf8'))
    print(f'Hecho: {len(chans)} canales en español, {len(idx)} obras con subtítulos en español', flush=True)
