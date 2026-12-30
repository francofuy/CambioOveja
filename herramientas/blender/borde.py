# luz de borde: filo frio, de ancho casi constante, en las siluetas que tienen fondo mas lejano hacia el lado de la luz trasera
from PIL import Image, ImageFilter
import numpy as np, sys
def rim(npz,esc,wmin,wmax,umbral,lejos):
    d=np.load(npz); z=d['z']; m=d['m'].astype('float32'); H,W=z.shape; ux,uy=.72,-.69
    an=np.clip(esc/np.maximum(z,.1),wmin,wmax); ac=np.zeros_like(z)
    for i in range(1,int(wmax)+1):
        dx,dy=round(ux*i),round(uy*i); q=np.full_like(z,-1)                      # profundidad del pixel desplazado hacia la luz
        q[max(0,-dy):H-max(0,dy),max(0,-dx):W-max(0,dx)]=z[max(0,dy):H+min(0,dy),max(0,dx):W+min(0,dx)]
        t=np.clip((q-z-umbral)/(umbral*1.5),0,1); ac+=t*(i<=an)
    r=(ac/an)**.8*m*np.exp(-np.maximum(z-lejos,0)/5)
    im=Image.fromarray((np.clip(r,0,1)*255).astype('uint8')).resize((W//2,H//2),Image.BOX); return im
def comp(base,npz,off,k,out,desenfoque,**p):
    a=np.asarray(Image.open(base).convert('RGB')).astype(float)/255; r=np.asarray(rim(npz,**p).filter(ImageFilter.GaussianBlur(desenfoque))).astype(float)[off:off+a.shape[0]]/255
    assert r.shape==a.shape[:2],(r.shape,a.shape); c=np.array([.80,.91,1.]); q=1-(1-a)*(1-np.clip(r*k,0,1)[...,None]*c)
    Image.fromarray((q*255).round().clip(0,255).astype('uint8')).save(out); print(out,'pixeles que suben mas de 8/255:',round(100*((q-a).mean(2)>8/255).mean(),1),'%')
comp('out/isla_final2.png','out/pi.npz',30,.80,'out/isla_ok.png',.45,esc=100,wmin=4,wmax=9,umbral=.05,lejos=17)
comp('out/mar_final2.png','out/pc.npz',70,.85,'out/mar_ok.png',.7,esc=62,wmin=5,wmax=16,umbral=.06,lejos=11)
