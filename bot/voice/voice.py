"""Kurdish voice for every article. Runs by itself on GitHub (see .github/workflows/voice.yml).

For each p/<id>.html without a recording, or whose text has changed, it makes audio/<id>.mp3
with the free Vekol voice and puts the listen button in the page.
On your own computer:  python3 bot/voice/voice.py        (needs model.onnx in this folder, and ffmpeg)
"""
import sys,re,json,os,subprocess,hashlib
from multiprocessing import Pool
from pathlib import Path
HERE=Path(__file__).resolve().parent;ROOT=HERE.parent.parent;OUT=ROOT/'audio';LIST=OUT/'list.json'
sys.path.insert(0,str(HERE))
import numpy as np, onnxruntime as ort
import lxml.html as LH
_o=ort.InferenceSession
def _S(*a,**k):
    so=ort.SessionOptions();so.intra_op_num_threads=1;so.inter_op_num_threads=1;return _o(*a,sess_options=so,**k)
ort.InferenceSession=_S
import vekol_tts as V
KU='\u0600-\u06ff'
def clean(t):
    t=re.sub('[هھ]\u200c','ە',t)                       # the old way of typing ە
    t=t.replace('ي','ی').replace('ى','ی').replace('\u200c','').replace('\u200f','').replace('\u200e','').replace('\xa0',' ').translate(V._DIG)
    t=re.sub(r'https?://\S+|www\.\S+|\S+@\S+','',t)
    t=re.sub(r'\([^()]*[A-Za-z][^()]*\)','',t)          # (English name) after a Kurdish one
    t=re.sub(r'(?<=\d)[,٬](?=\d{3})','',t)
    t=re.sub(r'(\d+)\s*[-–]\s*(\d+)',r'\1 تا \2',t)
    t=re.sub(r'(\d+)[.٫](\d+)',lambda m:f"{m[1]} پۆینت {' '.join('سفر' for _ in range(len(m[2])-len(m[2].lstrip('0'))))} {int(m[2]) if int(m[2]) else ''}",t)
    t=re.sub(r'[%٪]\s*(\d[^\s]*( پۆینت +\d+)?)',r'لە سەدا \1',t);t=re.sub(r'(\d+( پۆینت +\d+)?)\s*[%٪]',r'لە سەدا \1',t)
    t=re.sub(r"[A-Za-z\u0370-\u03ff][\w'’.\-]*",' ',t)
    t=t.replace('؟','؟ ').replace('"','').replace('«','').replace('»','').replace("'",'')
    t=re.sub(r'\s-\s|[–—]','، ',t);t=t.replace('-',' ')
    t=re.sub(rf'[^{KU}0-9\s.!:,؛]',' ',t)
    t=re.sub(r'([.!؟:،؛,])(\s*[.!؟:،؛,])+',r'\1',t)
    return re.sub(r'\s+',' ',t).strip(' ،,:؛')
def paras(i):
    d=LH.fromstring((ROOT/f'p/{i}.html').read_bytes(),parser=LH.HTMLParser(encoding='utf8'))
    h=next(x for x in d.iter('h1') if 'entry-title' in (x.get('class') or '')).text_content()
    e=next(x for x in d.iter('div') if x.get('class')=='entry-inner')
    for x in list(e.iter()):
        if not isinstance(x.tag,str):continue
        c=x.get('class') or ''
        if x.tag in('iframe','video','audio','table','figure','small','script','style') or re.search(r'\bwm|embed|lost-img|wp-caption-text|btn|lost-file|credits',c):x.drop_tree()
        elif x.tag in('br','p','div','li','h2','h3','h4','h5','tr','blockquote'):x.tail='\n'+(x.tail or '');x.text='\n'+(x.text or '')
    P=[clean(l) for l in e.text_content().split('\n')]
    return [clean(h)]+[p for p in P if len(re.findall(f'[{KU}]',p))>2]
def chunks(p):
    for s in re.split(r'(?<=[.!؟:])\s+|(?<=[؟!])',p):
        for c in V._split_long(s.strip(),90) if s and s.strip() else []:
            while len(c)>170:                            # sentences typed without any commas
                k=c.rfind(' و ',60,150);k=k if k>0 else c.rfind(' ',60,140);k=k if k>0 else 140
                yield c[:k].strip()+'.';c=c[k:].strip()
            if re.search(f'[{KU}0-9]',c): yield c
def key(P): return hashlib.sha1('\n'.join(P).encode()).hexdigest()[:12]
def button(i,n):
    return (f'<div class="p4say" data-src="../audio/{i}.mp3" data-n="{n}"><button type="button" class="p4play"><i class="fa fa-play" aria-hidden="true"></i> <span>گوێ بگرە</span></button><span class="p4time">{n//60}:{n%60:02d}</span>'
            f'<div class="p4more" hidden><input type="range" min="0" max="{n}" value="0" step="1" aria-label="شوێنی دەنگەکە"><button type="button" class="p4rate" aria-label="خێرایی">1×</button></div>'
            '<small>دەنگی ژیریی دەستکرد: <a href="https://vekol.krd" target="_blank" rel="noopener">Vekol</a></small></div>')
def make(i):
    try:
        P=[];gap=lambda s:np.zeros(int(s*V.SR),np.float32)
        for p in paras(i):
            for c in chunks(p): P+=[V._synth_one(c).astype(np.float32),gap(.38 if c[-1] in '.؟!' else .16)]
            P.append(gap(.45))
        w=np.concatenate(P);w=np.clip(w/(np.percentile(np.abs(w),99.9)*1.12),-1,1);tmp=OUT/f'.{i}.part.mp3'
        subprocess.run(['ffmpeg','-loglevel','error','-y','-f','s16le','-ar',str(V.SR),'-ac','1','-i','-','-codec:a','libmp3lame','-b:a','32k','-metadata','artist=Physic4Kurd / Vekol TTS (Revge), CC BY-NC 4.0',str(tmp)],input=(w*32767).astype('<i2').tobytes(),check=True)
        tmp.rename(OUT/f'{i}.mp3');print('recorded',i,round(len(w)/V.SR),'s',flush=True);return i,True
    except Exception as e: print('FAILED',i,repr(e)[:300],flush=True);return i,False
def main():
    OUT.mkdir(exist_ok=True);L=json.loads(LIST.read_text()) if LIST.exists() else {};todo=[];keys={}
    for f in sorted((ROOT/'p').glob('*.html')):
        if not f.stem.isdigit(): continue
        i=int(f.stem);P=paras(i)
        if sum(map(len,P))<250: continue                     # only a picture, a video or a link
        keys[i]=key(P)
        if L.get(str(i))!=keys[i] or not (OUT/f'{i}.mp3').exists(): todo.append(i)
    print(len(keys),'articles,',len(todo),'to record')
    with Pool(os.cpu_count()) as pool:
        for i,ok in pool.imap_unordered(make,todo[::-1]):
            if ok: L[str(i)]=keys[i];LIST.write_text(json.dumps(L,indent=0,sort_keys=True))
    n=0
    for i in keys:
        f=ROOT/f'p/{i}.html';m=OUT/f'{i}.mp3'
        if not m.exists(): continue
        s=f.read_text(encoding='utf8');b=button(i,round(m.stat().st_size/4000))
        if b in s: continue
        s=re.sub(r'<div class="p4say".*?</small></div>','',s,flags=re.S);t=re.sub(r'(<p class="post-byline">.*?</p>)',lambda x:x[1]+b,s,count=1,flags=re.S)
        if t!=s: f.write_text(t,encoding='utf8');n+=1
    print(n,'pages got the button')
if __name__=='__main__': main()
