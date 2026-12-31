# Pasa las páginas del PDF de la guía a WebP para el lector del juego, varias a la vez
import glob, os, subprocess
from concurrent.futures import ProcessPoolExecutor
from PIL import Image
R=os.path.dirname(os.path.dirname(os.path.abspath(__file__))); T=R+'/herramientas/guia/pag'; os.makedirs(T,exist_ok=True)
def pasa(n):
    subprocess.run(['pdftoppm','-r','236','-png','-singlefile','-f',str(n),'-l',str(n),R+'/herramientas/guia/guia.pdf',f'{T}/{n}'],check=True); f=f'{T}/{n}.png'; d=f'{R}/recursos/guia/p{n:02d}.webp'
    Image.open(f).convert('RGB').resize((1000,1500),Image.LANCZOS).save(d,quality=80,method=6); os.remove(f); return os.path.getsize(d)
if __name__=='__main__':
    n=next(int(l.split()[1]) for l in subprocess.run(['pdfinfo',R+'/herramientas/guia/guia.pdf'],capture_output=True,text=True).stdout.splitlines() if l.startswith('Pages'))
    with ProcessPoolExecutor(4) as x: t=sum(x.map(pasa,range(1,n+1)))
    os.rmdir(T); print(n,'páginas en imagen:',round(t/1024),'KB')
