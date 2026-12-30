# Máscara de esquinas, hoja de muestra y exportación al juego (color y relieve en WebP). Uso: exporta_cartas.py [nombres CARPETA]; sin nada, las del juego básico, de fin/ y fin2/
import sys
from PIL import Image, ImageDraw, ImageFilter
N='madera,lana,trigo,arcilla,mineral,guardia,cuadrilla,hallazgo,acaparador,faro,molino,puente,campanario,feria,ruta,gran_guardia,dorso_recurso,dorso_desarrollo'.split(',')
D='../../recursos/cartas/'; DE=None
if len(sys.argv)>2: N,DE=sys.argv[1].split(','),sys.argv[2]
def mascara(w,h):
    k=4; r=.17/2.5*w*k; m=Image.new('L',(w*k,h*k),0); ImageDraw.Draw(m).rounded_rectangle((k*1.5,k*1.5,w*k-k*1.5,h*k-k*1.5),radius=r,fill=255); return m.resize((w,h),Image.LANCZOS)
def carga(n):
    d=DE or ('fin' if n.startswith('dorso') else 'fin2'); c=Image.open(f'{d}/{n}.png').convert('RGBA'); w,h=c.size; m=mascara(w,h); a=Image.composite(c.getchannel('A'),Image.new('L',(w,h),0),m); from PIL import ImageChops; a=ImageChops.multiply(c.getchannel('A'),m); c.putalpha(a); return c,Image.open(f'{d}/{n}_n.png').convert('RGB')
C={n:carga(n) for n in N}; tot=0; import os
for n,(c,r) in C.items():
    # sangrado: el color se extiende bajo la zona transparente para que no asome un halo al reducir
    f=c.convert('RGB').filter(ImageFilter.GaussianBlur(6)); g=Image.composite(c.convert('RGB'),f,c.getchannel('A').point(lambda v:255 if v>250 else 0)); g=g.convert('RGBA'); g.putalpha(c.getchannel('A'))
    n=n.replace('ñ','n'); g.resize((560,784),Image.LANCZOS).save(D+n+'.webp',quality=86,method=6,alpha_quality=90); r.resize((420,588),Image.LANCZOS).save(D+n+'_n.webp',quality=90,method=6); g.resize((200,280),Image.LANCZOS).save(D+n+'_m.webp',quality=84,method=6)
    tot+=sum(os.path.getsize(D+n+s) for s in('.webp','_n.webp','_m.webp'))
print('peso total de las cartas KB',tot//1024)
if DE: sys.exit()
W=340; H=round(W*1.4); G=34; filas=[N[:5],N[5:9],N[9:14],N[14:19]]; A=5*(W+G)+G; s=Image.new('RGB',(A,4*(H+G)+G),(46,30,25))
for r,f in enumerate(filas):
    x0=(A-(len(f)*(W+G)-G))//2
    for i,n in enumerate(f):
        c=C[n][0].resize((W,H),Image.LANCZOS); x,y=x0+i*(W+G),G+r*(H+G); m=c.getchannel('A'); so=Image.new('L',(W+80,H+80),0); so.paste(m,(40,46)); so=so.filter(ImageFilter.GaussianBlur(13)).point(lambda v:int(v*.62)); s.paste((12,7,5),(x-40,y-40),so); s.paste(c,(x,y),c)
s.save('cartas_en_relieve.png'); print(s.size)
