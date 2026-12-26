"""Makes the lesson audio. Setup: see README.md. python make.py <voices folder> <out folder> [module/lesson ...]
ar-*.txt: Arabic script (vowelled; {RDC} = pronunciation table, <text> = English voice, | = pause). en.txt: English lines that differ from the screen"""
import json,re,sys,os,wave,subprocess,numpy as np
from piper_tts import PiperVoice,SynthesisConfig
H=os.path.dirname(os.path.abspath(__file__));M,OUT,*ONLY=sys.argv[1:];SR=22050
sys.path.insert(0,H);import arabic,tempfile
q=tempfile.mktemp('.json');subprocess.run(['node',H+'/parts.mjs',q],check=True);U=json.load(open(q));os.remove(q)
def script(*fs):
    N={};k=None
    for f in fs:
        for l in open(f'{H}/{f}',encoding='utf-8'):
            l=l.rstrip('\n')
            if l[:1]=='@':k=l[1:];N[k]={}
            elif l:i,t=l.split(' ',1);N[k][int(i)]=t
    return N
AR=script('ar-1.txt','ar-2.txt','ar-3.txt');EN=script('en.txt')
for k in U:assert sorted(AR[k])==list(range(len(U[k]))),k
SAY_AR=dict(RDC='آرْ دِي سِي',UCC='يُو سِي سِي',SCC='إِسْ سِي سِي',LEMA='لِيمَا',VOSOCC='فُوسُوكْ',OSOCC='أُوسُوكْ',UNDAC='يُونْدَاكْ',INSARAG='إِنْسَارَاغْ',OCHA='أُوتْشَا',USAR='يُوسَارْ',ICMS='آيْ سِي إِمْ إِسْ',GPS='جِي بِي إِسْ',ASR='أَيْ إِسْ آرْ',EXCON='إِكْسْكُونْ',ERS='إِي آرْ إِسْ',BoO='قَاعِدَةِ العَمَلِيَّات',BSAFE='بِي سِيفْ',GDACS='جِيدَاكْسْ',IATA='أَيَاتَا',IEC='آيْ إِي سِي',IER='آيْ إِي آرْ',IMTST='آيْ إِمْ تِي إِسْ تِي',IMWG='آيْ إِمْ دَبِلْيُو جِي',QR='كْيُو آرْ',UNOSAT='يُونُوسَاتْ')
P=lambda x:f'[[{x}]]'
SAY_EN=[(r'\b[Tt]riage\b',P('tɹiːˈɑːʒ')),(r'\bVOSOCC\b',P('vˈoʊsɑːk')),(r'\bOSOCC\b',P('ˈoʊsɑːk')),(r'\bUNDAC\b',P('ˈʌndæk')),(r'\bINSARAG\b',P('ˈɪnsɚɹˌæɡ')),(r'\bOCHA\b',P('ˈoʊtʃə')),(r'\bUSAR\b',P('jˈuːsɑːɹ')),(r'\bLEMA\b',P('lˈiːmə')),(r'\bEXCON\b',P('ˈɛkskɑːn')),(r'\bGDACS\b',P('dʒˈiːdæks')),(r'\bUNOSAT\b',P('jˈuːnoʊsˌæt')),(r'\bBSAFE\b','B safe'),(r'\bBoOs\b','bases of operations'),(r'\bBoO\b','base of operations'),(r'\bASR(\d)',r'ASR level \1'),(r'\bASR\b',P('ˌeɪ ˌɛs ˈɑːɹ')),(r'\bSurvey123\b','Survey one two three'),(r'\bArcGIS\b','Arc G I S'),(r'\bHUB\b','Hub'),(r'\bTEAM\b','team'),(r'\bLO\b','liaison officer'),(r'\bCtrl\b','Control'),
 (r'\b(RDC|UCC|SCC)s\b',lambda m:' '.join(m[1])+'s'),(r'\bSIM\b','sim'),(r'\b(RDC|UCC|SCC|ICMS|ERS|GPS|QA|QR|IEC|IER|IMTST|IMWG|UN|ID|IT)\b',lambda m:' '.join(m[1])),(r'\bIDs\b','I Ds'),
 (r'2026','twenty twenty-six'),(r'(\d+)-(\d+)',r'\1 to \2'),(r' / ',' and '),(r'’',"'"),(r'[“”]',''),(r'…',','),(r' × ',' by ')]
def en(t):
    for a,b in SAY_EN:t=re.sub(a,b,t)
    return t
V={l:PiperVoice.load(f'{M}/{n}.onnx') for l,n in dict(ar='ar_JO-clartts-medium',en='en_US-ljspeech-high').items()}
def trim(x):
    # soft first and last letters are very quiet, so keep a margin around the voice
    e=np.flatnonzero(np.abs(x)>.004);return x[max(0,e[0]-1300):e[-1]+2600] if len(e) else x[:0]
gap=lambda s:np.zeros(int(SR*s))
def raw(l,t,ls):
    if not re.search(r'\w',t):return np.zeros(0)
    o=[]
    for s in re.findall(r'[^.؟?!]+[.؟?!]*',t.strip()) if l=='ar' else [t.strip()]:
        if not re.search(r'\w',s):continue
        for c in V[l].synthesize('[['+arabic.phonemes(s)+']]' if l=='ar' else s,SynthesisConfig(length_scale=ls,noise_scale=.3 if l=='ar' else None)):
            x=trim(np.frombuffer(c.audio_int16_bytes,np.int16)/32768)
            if len(x):o+=[x,gap(.34)]
    x=np.concatenate(o[:-1]) if o else np.zeros(0)
    loud=np.abs(x)>.02
    return x*min(.11/np.sqrt((x[loud]**2).mean()),.97/np.abs(x).max()) if loud.any() else x
def tone(fs,d,v):
    n=np.arange(int(SR*d))/SR;return sum(np.sin(2*np.pi*f*n) for f in fs)*np.exp(-n*(5/d))*np.minimum(1,n*200)*v/len(fs)
CHIME=np.concatenate([tone([523,1046],.16,.10),tone([784,1568],.5,.10)]);SOFT=tone([659,1318],.4,.08);TICK=tone([880],.09,.05)
def say(l,t,ls):
    o=[]
    for i,part in enumerate(t.split('|')):
        if i:o.append(gap(.5))
        if l=='en':
            t2=en(part.strip())
            if t2:o.append(raw('en',t2 if t2[-1] in '.?!:' else t2+'.',ls))
            continue
        part=re.sub(r'\{(\w+)\}',lambda m:SAY_AR[m[1]],part)
        for j,s in enumerate(re.split(r'<([^>]*)>',part)):
            if j%2:o+=[gap(.12),raw('en',en(s),ls*1.05),gap(.16)]
            else:o.append(raw('ar',s,ls))
    return np.concatenate(o)
ORD=dict(ar='أَوَّلًا ثَانِيًا ثَالِثًا رَابِعًا خَامِسًا سَادِسًا سَابِعًا ثَامِنًا تَاسِعًا عَاشِرًا'.split(),en='First Second Third Fourth Fifth Sixth Seventh Eighth Ninth Tenth'.split())
LAB=dict(ar=dict(note='مُلَاحَظَة.',warn='تَحْذِير.'),en=dict(note='Note.',warn='Warning.'))
def lesson(k,l):
    o=[gap(.2)]
    for i,(kind,*c) in enumerate(U[k]):
        t=AR[k][i] if l=='ar' else EN.get(k,{}).get(i) or ' | '.join(x.split(' || ')[0].strip() for x in c)
        b=1.0 if l=='ar' else 1.04
        if kind=='title':o+=[CHIME,gap(.15),say(l,t,b*1.18),gap(.95)]
        elif kind in('h','side'):o+=[gap(.55),SOFT,say(l,t,b*1.14),gap(.7)]
        elif kind[:2]=='ul':o+=[TICK,gap(.12),say(l,t,b*1.04),gap(.5)]
        elif kind[:2]=='ol':o+=[say(l,ORD[l][int(kind[2:])-1]+'.',b*1.08),gap(.28),say(l,t,b*1.04),gap(.55)]
        elif kind in LAB[l]:o+=[gap(.35),say(l,LAB[l][kind],b*1.15),gap(.35),say(l,t,b*1.07),gap(.6)]
        elif kind in('card','tr'):
            if '|' in t:a,z=t.split('|',1)
            else:
                m=re.match(r'(<[^>]*>)(.*)',t);a,z=m.groups() if m else (None,t)
            o+=[TICK,gap(.12)]
            if a:o+=[say(l,a,b*1.12),gap(.42)]
            o+=[say(l,z,b*1.04),gap(.65)]
        else:o+=[say(l,t,b*1.05),gap(.7)]
    return np.concatenate(o)
if __name__=='__main__':
    tot=0;L={}
    for k in ONLY or U:
        for l in('ar','en'):
            x=lesson(k,l);os.makedirs(f'{OUT}/{l}',exist_ok=True);f=f"{OUT}/{l}/{k.replace('/','-')}"
            with wave.open(f+'.wav','wb') as w:w.setnchannels(1);w.setsampwidth(2);w.setframerate(SR);w.writeframes((np.clip(x,-1,1)*32767).astype('<i2').tobytes())
            subprocess.run(['/usr/bin/afconvert','-f','m4af','-d','aac','-b','48000',f+'.wav',f+'.m4a'],check=True)
            if not ONLY:os.remove(f+'.wav')
            tot+=len(x)/SR;L.setdefault(k,[]).append(round(len(x)/SR));print(l,k,round(len(x)/SR),'s',flush=True)
    print('total min',round(tot/60,1))
    if not ONLY:
        import hashlib;h=hashlib.sha1()
        for l in('ar','en'):
            for k in U:h.update(open(f"{OUT}/{l}/{k.replace('/','-')}.m4a",'rb').read())
        json.dump(dict(v=h.hexdigest()[:8],len=L),open(H+'/../src/content/audio.json','w'),separators=(',',':'))
