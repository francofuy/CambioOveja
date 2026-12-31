# Pasa las ilustraciones a JPEG y recorta, para cada efecto, la zona donde más se nota
# (solo rehace lo que encuentra en la carpeta; lo demás se queda como estaba)
import json, os, sys   # uso: python guia-fotos.py carpeta-con-las-capturas/
import numpy as np
from PIL import Image, ImageDraw
A=os.path.dirname(os.path.abspath(__file__)); S=os.path.join(sys.argv[1],''); D=A+'/guia/ilus/'; hay=lambda *n:all(os.path.exists(S+x) for x in n)
for n in ['portada','cruces','inicio','dados','cobro','donde','puerto','ladron','ruta','corte','ganar','noche']:
    if not hay(n+'.png',n+'.json'): continue
    a=Image.open(S+n+'.png').convert('RGB'); a.save(D+n+'.jpg',quality=82); j=json.load(open(S+n+'.json')); json.dump({k:j[k] for k in ('w','h','H','V','B','vH','ab')},open(D+n+'.json','w'))
# ampliaciones (l_), mezclas (x_), mapas del mar (m_) y grandes obras (o_)
for f in sorted(os.listdir(S)):
    n=f[:-4]
    if not f.endswith('.png') or n[:2] not in ('l_','x_','m_','o_'): continue
    a=Image.open(S+f).convert('RGB')
    if n[:2]=='m_' and n!='m_grande': w,h=a.size; a=a.crop((int(w*.03),int(h*.10),int(w*.97),int(h*.955)))   # sin las islas de las esquinas
    k=dict(l_=2000,x_=760,m_=520,o_=420)[n[:2]] if n!='m_grande' else 2000
    if a.width>k: a=a.resize((k,round(a.height*k/a.width)),Image.LANCZOS)
    a.save(D+n+'.jpg',quality=82)
    if n[0]=='l' or n=='m_grande': j=json.load(open(S+n+'.json')); json.dump({k:j[k] for k in ('w','h','H','V','B','vH','ab')},open(D+n+'.json','w'))
# terrenos sueltos, recortados del tablero visto desde arriba
if hay('isla.png','isla.json'):
    a=Image.open(S+'isla.png').convert('RGB'); j=json.load(open(S+'isla.json')); k=a.width/j['w']
    for t,h in dict(bosque=10,pasto=9,trigal=13,cerro=4,monte=14,desierto=7).items():
        v=[j['V'][i] for i in j['vH'][h]]; x=[p[0]*k for p in v]; y=[p[1]*k for p in v]; m=26
        a.crop((int(min(x))-4,int(min(y))-m,int(max(x))+4,int(max(y))+4)).save(D+t+'.jpg',quality=85)
# una ficha en la mano, camino de su sitio
if hay('mano.png','mano.json'): a=Image.open(S+'mano.png').convert('RGB'); a.save(D+'mano.jpg',quality=86); json.dump(json.load(open(S+'mano.json')),open(D+'mano.json','w'))
if hay('pantalla.json'): json.dump(json.load(open(S+'pantalla.json')),open(D+'pantalla.json','w'))
# efectos: ventana de 4:3 con más diferencia, y que se vea también en la mitad "sin"
W,H=640,328; FIJO={2:(60,190,790),6:(85,440,840),8:(360,570,640)}; hoja=Image.new('RGB',(4*W+30,3*H+20))
for i in range(12):
    if not hay(f'fx{i+1}a.png',f'fx{i+1}b.png'): continue
    A_,B_=[Image.open(f'{S}fx{i+1}{l}.png').convert('RGB') for l in 'ab']; d=np.abs(np.asarray(A_,float)-np.asarray(B_,float)).sum(2); d=np.minimum(d,160)
    c=d.cumsum(0).cumsum(1); c=np.pad(c,((1,0),(1,0))); m=None
    for y in range(0,960-H+1,20):
        for x in range(0,1280-W+1,20):
            f=lambda u,v:c[y+H,v]-c[y,v]-c[y+H,u]+c[y,u]; l,r=f(x,x+W//2),f(x+W//2,x+W); s=min(l,r)*1.6+(l+r)*.2
            if m is None or s>m[0]: m=(s,x,y)
    _,x,y=m; e=1
    if i in FIJO: x,y,w=FIJO[i]; e=w/W
    q=(x,y,int(x+W*e),int(y+H*e)); a,b=[I.crop(q).resize((W,H),Image.LANCZOS) for I in (A_,B_)]; t=a.copy(); mask=Image.new('L',(W,H),0); g=ImageDraw.Draw(mask); g.polygon([(W*.56,0),(W,0),(W,H),(W*.44,H)],fill=255); t.paste(b,(0,0),mask); g=ImageDraw.Draw(t); g.line([(W*.56,0),(W*.44,H)],fill=(255,255,255),width=5)
    t.save(D+f'fx{i+1}.jpg',quality=82); hoja.paste(t,((i%4)*(W+10),(i//4)*(H+10)))
hoja.save(S+'hojafx.png')
# cartas, tapa y pantallas para el PDF: JPEG sin transparencia (las esquinas las recorta el HTML)
R=A+'/../recursos/'
for f in sorted(os.listdir(R+'cartas')):
    if f.endswith(('_n.webp','_m.webp')): continue
    a=Image.open(R+'cartas/'+f).convert('RGBA').resize((420,588),Image.LANCZOS); p=np.asarray(a.convert('RGB'))[20:-20,3:12].reshape(-1,3).mean(0).astype(int); b=Image.new('RGB',a.size,tuple(int(x) for x in p)); b.paste(a,(0,0),a); b.save(D+'c_'+f[:-5]+'.jpg',quality=86)
if hay('portada.png'):
  t=Image.open(S+'portada.png').convert('RGB'); l=Image.open(R+'iconos/logo.webp').convert('RGBA'); w=int(t.width*.80); l=l.resize((w,int(w*l.height/l.width)),Image.LANCZOS); t.paste(l,((t.width-w)//2,int(t.height*.045)),l); t.save(D+'tapa.jpg',quality=88)
for n,k in (('pantalla',780),('trato',760),('puno',1100),('mando',1100),('tele',2000)):
    if not hay(n+'.png'): continue
    a=Image.open(S+n+'.png').convert('RGB'); a=a.resize((k,round(a.height*k/a.width)),Image.LANCZOS); a.save(D+n+'.jpg',quality=88)
    if n=='tele': json.dump({'w':a.width,'h':a.height},open(D+n+'.json','w'))
