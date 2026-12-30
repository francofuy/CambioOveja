# Reparte la lámina de interfaz.py en recursos/interfaz. Uso: python interfaz-corta.py PALETA lamina.png carpeta
import sys, numpy as np
from PIL import Image
P,F,D=sys.argv[1:4]; A=np.asarray(Image.open(F).convert('RGBA')).astype(float)/255; A[...,:3]*=A[...,3:]   # con la transparencia ya aplicada, para fundir sin halos
def caja(x0,y0,x1,y1): return A[int(y0*2):int(y1*2),int(x0*2):int(x1*2)].copy()
def guarda(a,n,q=84): a=a.copy(); a[...,:3]/=np.maximum(a[...,3:],1e-4); Image.fromarray(np.clip(a*255+.5,0,255).astype('uint8'),'RGBA').save(f'{D}/{n}.webp',quality=q,method=6)
def cose(a,n,eje):   # los últimos n píxeles se funden con los primeros: el trozo que queda se repite sin junta
    a=np.moveaxis(a,eje,0); L=len(a)-n; f=np.linspace(0,1,n).reshape(-1,1,1); m=a[:L].copy(); m[:n]=a[:n]*f+a[L:]*(1-f); return np.moveaxis(m,0,eje)
f=cose(cose(caja(60,262,60+288,262+288),64,1),64,0); f[...,3]=1; guarda(f,f'pano_{P}',80)
# Marco de nueve trozos: esquinas de 25 y lados de k puntadas (de 11 en 11). Por dentro se desvanece sobre el paño, que va debajo
def marco(x,y,k,relleno):
    c,t,L=25,11*k,182; ini=c+11*3; M=np.zeros(((2*c+t)*2,)*2+(4,)); q=c*2; T=t*2; b=11*2
    for sx,ox in((0,x),(1,x+L-c)):
        for sy,oy in((0,y),(1,y+L-c)): M[sy*(q+T):sy*(q+T)+q,sx*(q+T):sx*(q+T)+q]=caja(ox,oy,ox+c,oy+c)
    M[:q,q:q+T]=cose(caja(x+ini,y,x+ini+t+11,y+c),b,1); M[q+T:,q:q+T]=cose(caja(x+ini,y+L-c,x+ini+t+11,y+L),b,1); M[q:q+T,:q]=cose(caja(x,y+ini,x+c,y+ini+t+11),b,0); M[q:q+T,q+T:]=cose(caja(x+L-c,y+ini,x+L,y+ini+t+11),b,0)
    n=len(M); M[q:q+T,q:q+T]=0
    e=np.minimum(np.arange(n),n-1-np.arange(n))/2.; d=np.minimum(e[:,None],e[None,:]); M*=np.clip((21-d)/8,0,1)[...,None]; return M
guarda(marco(20,20,4,0),f'marco_{P}',88)
for k,x in(('pano',20),('si',222),('no',424),('op',626)): guarda(marco(x,20,1,1),f'orla_{k}_{P}',88)
for k,x in(('si',222),('no',424),('op',626)): f=caja(x+30,50,x+30+112,162); f=cose(cose(f,48,1),48,0); f[...,3]=1; guarda(f,f'pano_{k}_{P}',80)
if P=='brasa':
    guarda(caja(423,235,477,289),'boton',90)
    for i,k in enumerate(('rojo','azul','crema','teja')): x=450+i*76; guarda(caja(x-28,331,x+28,393),f'insignia_{k}',90)
