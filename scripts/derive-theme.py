# Derives the phase tints and accessible ink colours in lib/phaseTheme.ts from
# the eight approved brand colours (docs/MANDEEP_DESIGN_SPEC.md). Run: python3 scripts/derive-theme.py
def h2r(h): h=h.lstrip('#'); return [int(h[i:i+2],16) for i in (0,2,4)]
def r2h(c): return '#%02X%02X%02X'%tuple(max(0,min(255,round(x))) for x in c)
def mix(a,b,t): a,b=h2r(a),h2r(b); return r2h([a[i]*t+b[i]*(1-t) for i in range(3)])  # t = weight of a
def lum(h):
    c=[x/255 for x in h2r(h)]; c=[x/12.92 if x<=.03928 else ((x+.055)/1.055)**2.4 for x in c]
    return .2126*c[0]+.7152*c[1]+.0722*c[2]
def cr(a,b): la,lb=sorted([lum(a),lum(b)],reverse=True); return (la+.05)/(lb+.05)
CREAM='#FDF6F4'; DEEP='#1A0E14'; PLUM='#2E1A24'; BLUSH='#F5E8EE'
P={'menstrual':'#C97B96','follicular':'#D4906A','ovulatory':'#72AA5A','luteal':'#9272C4'}
out={}
for k,c in P.items():
    bg=mix(c,CREAM,0.07); pill=mix(c,CREAM,0.14); soft=mix(c,CREAM,0.24)
    # ink: smallest plum share giving >=4.6 vs soft (worst light surface) and vs white
    t=0
    while True:
        ink=mix(DEEP,c,t)
        if cr(ink,soft)>=4.6 and cr(ink,'#FFFFFF')>=4.6: break
        t+=0.01
    out[k]=dict(bg=bg,accent=c,soft=soft,pill=pill,ink=ink,inkShare=round(t,2))
    print(k,out[k],'ink/soft',round(cr(ink,soft),2),'ink/bg',round(cr(ink,bg),2),'white/ink',round(cr('#FFFFFF',ink),2),'deep/soft',round(cr(DEEP,soft),2),'accent/bg',round(cr(c,bg),2))
m=mix(PLUM,CREAM,0.75); print('muted',m,round(cr(m,CREAM),2),round(cr(m,BLUSH),2))
