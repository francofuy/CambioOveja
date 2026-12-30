# Pasa las páginas del PDF de la guía a WebP para el lector del juego
import glob, os, subprocess, sys
from PIL import Image
R=os.path.dirname(os.path.dirname(os.path.abspath(__file__))); T=R+'/herramientas/guia/pag'
subprocess.run(['pdftoppm','-r','236','-png',R+'/herramientas/guia/guia.pdf',T+'/p'],check=True); t=0
for f in sorted(glob.glob(T+'/p-*.png')):
    d=f"{R}/recursos/guia/p{f[-6:-4]}.webp"; Image.open(f).convert('RGB').resize((1000,1500),Image.LANCZOS).save(d,quality=80,method=6); t+=os.path.getsize(d); os.remove(f)
os.rmdir(T); print('páginas en imagen:',round(t/1024),'KB')
