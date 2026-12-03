import sys, json, base64, urllib.request, os
def gen(prompt, out, model='gemini-3.1-flash-image', aspect='16:9', refs=()):
    parts=[{'text': prompt}]
    for r in refs:
        parts.append({'inlineData': {'mimeType': ('image/jpeg' if open(r,'rb').read(3)==b'\xff\xd8\xff' else 'image/png'), 'data': base64.b64encode(open(r,'rb').read()).decode()}})
    body={'contents':[{'parts':parts}], 'generationConfig': {'responseModalities': ['IMAGE'], 'imageConfig': {'aspectRatio': aspect}}}
    req=urllib.request.Request(f'https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent', data=json.dumps(body).encode(), headers={'Content-Type':'application/json'})
    try:
        d=json.load(urllib.request.urlopen(req, timeout=180))
    except urllib.error.HTTPError as e:
        print('ERR', e.code, e.read()[:500]); return False
    for p in d.get('candidates',[{}])[0].get('content',{}).get('parts',[]):
        if 'inlineData' in p:
            open(out,'wb').write(base64.b64decode(p['inlineData']['data'])); print('ok', out, p['inlineData']['mimeType']); return True
    print('no image', json.dumps(d)[:500]); return False
if __name__=='__main__':
    gen(sys.argv[1], sys.argv[2], *(sys.argv[3:4] or ['gemini-3.1-flash-image']), *(sys.argv[4:5] or ['16:9']))
