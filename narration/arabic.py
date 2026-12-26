"""Vowelled Arabic -> the phonemes of the Piper voice. espeak drops vowels after a shadda and puts stops inside words, so it is not used for Arabic."""
import re
C=dict(zip('بتثجحخدذرزسشصضطظعغفقكلمنه','b t θ dʒ ħ χ d ð r z s ʃ s̪ dˤ t̪ ð ʕ ɣ f q k l m n h'.split()))
EMPH='صضطظ'
TA='h'   # how a final ة sounds before a pause
C.update({x:'ʔ' for x in 'أإءؤئ'})
F,D,K,FN,DN,KN,SH,SK='\u064e\u064f\u0650\u064b\u064c\u064d\u0651\u0652'
VOW={F:'a',D:'u',K:'i',FN:'an',DN:'un',KN:'in'};MARK=set(VOW)|{SH,SK}
FIX=[('هَذ','هَاذ'),('ذَلِك','ذَالِك'),('لَكِن','لَاكِن'),('هَؤُل','هَاؤُل')]
PRE='وفبكل'
class E(list):
    """after ص ض ط ظ the voice expects its dark-vowel mark, a dot"""
def letters(w):
    o=[]
    for c in w:
        if c in MARK:o[-1][1].add(c)
        else:o.append((c,set()))
    return o
def word(w,joined):
    """list of [consonant,vowel]; joined: the word before ends in a vowel and there is no pause"""
    for a,b in FIX:w=w.replace(a,b)
    L=letters(w);S=[];n=len(L);i=0
    def add(c,m,e=False):
        v=next((VOW[x] for x in m if x in VOW),'')
        if SH in m:S.append([c,'',1])
        S.append([c,v]);S[-1]=E(S[-1]) if e else S[-1]
    while i<n:
        c,m=L[i];v=m&set(VOW);bare=not m;nx=L[i+1] if i+1<n else None;pv=S[-1][1] if S else None
        if c=='ا':
            if v:S.append(['ʔ',VOW[next(iter(v))]])
            elif i==0:
                al=nx and nx[0]=='ل'
                if not joined:S.append(['ʔ','a' if al else 'i'])
                else:S.append(['','' if joined else 'a'])
            elif pv and pv.endswith('n') and len(pv)>1:pass
            elif pv in('uː',) and i==n-1:pass
            elif pv=='i':pass
            elif pv=='a' and nx and nx[0]=='ل' and i==1 and L[0][0] in PRE and (not nx[1] or nx[1]=={SK}or nx[1]=={K}) and n>4 and not w.startswith(('كَال',)):pass
            elif pv=='a' and nx and i<=1 and L[0][0] in PRE and (SK in nx[1] or SH in nx[1]) and n>3 and not w.startswith('بَاتّ') and not w.startswith('بَات'+FN):pass
            elif pv=='a':S[-1][1]='aː'
        elif c=='آ':S.append(['ʔ','aː'])
        elif c=='ى':
            if pv=='a':S[-1][1]='aː'
        elif c=='ة':
            if v:S.append(['t',VOW[next(iter(v))]])
            elif TA:S.append([TA,''])
        elif c in'وي':
            g,sv,lv=('w','u','uː') if c=='و' else ('j','i','iː')
            if (bare or m=={SK}) and pv==sv:S[-1][1]=lv
            else:add(g,m)
        elif c=='ل' and not v and nx and SH in nx[1] and i>0 and L[i-1][0] in'ال' and nx[0] in'تثدذرزسشصضطظلن' and i<=3:S.append([C[nx[0]],''])   # sun letter: its shadda already doubles it
        elif c in C:add(C[c],m,c in EMPH)
        else:raise ValueError((w,c))
        i+=1
    return S
STOP={'b','t','d','k','q','t̪'}
def render(S):
    vs=[k for k,s in enumerate(S) if s[1]];st=-1
    if len(vs)>1:
        def heavy(k):
            j=vs.index(k);nxt=vs[j+1] if j+1<len(vs) else len(S)
            return 'ː' in S[k][1] or S[k][1].endswith('n') or nxt-k>(1 if j+1<len(vs) else 2)
        last=vs[-1];tail=len(S)-1-last
        if ('ː' in S[last][1] and tail>=1) or tail>=2:st=last
        elif heavy(vs[-2]) or len(vs)==2:st=vs[-2]
        else:st=vs[-3]
    elif vs:st=vs[0]
    o=''
    for k,s in enumerate(S):
        c,v=s[0],s[1];prev=S[k-1] if k else None
        if len(s)>2:
            if c in STOP:o+=c+'ː';continue
            g={'w':'u','j':'i'}.get(c)
            o+=('' if g and prev and prev[1]==g else g+'' if g else c);continue
        if prev and len(prev)>2 and c in STOP:c=''
        elif c and c in'wj' and prev:
            g={'w':'u','j':'i'}[c]
            if len(prev)>2:c='ː'
            elif v:pass   # a real consonant: muwaDDaf, not muuDDaf
            elif prev[1]==g:c='ː'
            elif prev[1]:c=g
        if isinstance(s,E) and v:v=v[0]+'.'+v[1:]
        o+=c+('ˈ' if k==st and v else '')+v
    return o
def phonemes(t,link=False):
    o='';ends=False
    for tok in re.findall(r'[\u0621-\u0652]+|[،,:؛.؟!]',t):
        if tok in'،,:؛.؟!':
            o=o.rstrip()+{'،':',','؛':',','؟':'?'}.get(tok,tok)+' ';ends=False;continue
        j=ends and tok[0]=='ا' and (len(tok)<2 or tok[1] not in VOW)
        # training labels keep the glottal stop of "al-"; link=True drops it after a vowel
        al=tok[:2]=='ال'
        S=word(tok,j and (link or not al))
        if j and (link or not al):
            o=re.sub('ː $',' ',o);S=[s for s in S if s[0] or s[1]]
        o+=render(S)+' ';ends=bool(S) and bool(S[-1][1]) and S[-1][1][-1]!='n'
    return o.strip()
