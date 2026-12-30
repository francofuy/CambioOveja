from PIL import Image, ImageDraw, ImageFont
a=Image.open('out/isla_ok.png').convert('RGB'); b=Image.open('out/mar_ok.png').convert('RGB'); m=Image.open('out/mina.png').convert('RGB'); st=Image.open('out/std.png').convert('RGB')
FB='/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf'; FR='/usr/share/fonts/truetype/liberation/LiberationSans-Regular.ttf'
f1,f2,f0,fs=ImageFont.truetype(FB,21),ImageFont.truetype(FR,17),ImageFont.truetype(FB,38),ImageFont.truetype(FR,20)
W,H=420,296
def rec(im,cx,cy,w): h=w*H/W; return im.crop((int(cx-w/2),int(cy-h/2),int(cx+w/2),int(cy+h/2))).resize((W,H),Image.LANCZOS)
# 12: mitad sin mapeo (Standard), mitad con mapeo (AgX), mismo encuadre
k=st.width/b.width; fila=(1050-1640*520/760)/2
def tono():
    cx,cy,w=960,470,560; con=rec(b,cx,cy,w); h=w*H/W
    sin=st.crop((int((cx-w/2)*k),int((cy-h/2-fila)*k),int((cx+w/2)*k),int((cy+h/2-fila)*k))).resize((W,H),Image.LANCZOS)
    r=con.copy(); r.paste(sin.crop((0,0,W//2,H)),(0,0)); d=ImageDraw.Draw(r); d.line((W//2,0,W//2,H),fill='white',width=3)
    for x,t in((10,'sin'),(W//2+12,'con')): tw=d.textlength(t,font=f2); d.rounded_rectangle((x-4,H-32,x+tw+6,H-7),5,fill=(20,24,30)); d.text((x+1,H-30),t,font=f2,fill='white')
    return r
def etiqueta(d,x,t): tw=d.textlength(t,font=f2); d.rounded_rectangle((x-4,H-32,x+tw+6,H-7),5,fill=(20,24,30)); d.text((x+1,H-30),t,font=f2,fill='white')
def borde():
    r=Image.new('RGB',(W,H),'white'); w2=(W-3)//2; h=205; w=h*w2/H; x0,y0=1335,302
    for i,p_ in enumerate(('out/mar_final2.png','out/mar_ok.png')): r.paste(Image.open(p_).convert('RGB').crop((x0,y0,int(x0+w),y0+h)).resize((w2+(i and W-3-2*w2),H),Image.LANCZOS),(i*(w2+3),0))
    d=ImageDraw.Draw(r); etiqueta(d,10,'sin'); etiqueta(d,w2+15,'con'); return r
C=[(rec(a,820,600,250),'Ruido procedural','Arena con ondas y grano, no un color plano'),
(rec(m,330,330,400),'Mapa de normales','Grietas y relieve fino en la roca'),
(rec(m,310,170,370),'Mapa de rugosidad','Aro de cromo brillante y vagoneta oxidada mate'),
(rec(b,1430,615,250),'Oclusión ambiental','Bajo el alero y en las uniones oscurece'),
(rec(a,520,905,300),'Sombras suaves','Ovejas y árboles bien apoyados en el suelo'),
(rec(b,520,735,300),'Dispersión de luz','La luz atraviesa la tela de la vela'),
(rec(b,1500,770,270),'Reflejo plano','El muelle y su farol se reflejan en el agua'),
(rec(a,640,1080,300),'Cáusticas','Líneas de luz que ondulan bajo el agua'),
(borde(),'Luz de borde','Un filo claro recorta la silueta'),
(rec(b,900,310,560),'Niebla volumétrica','El haz del faro atraviesa la bruma'),
(rec(b,850,500,260),'Brillo emisivo','El horno y las ventanas iluminan su entorno'),
(tono(),'Mapeo de tonos','Sin él se queman las luces; con él se equilibran')]
M,G,T=44,24,66; top=108; S=Image.new('RGB',(2*M+4*W+3*G,top+3*(H+T)+2*G+M-14),(245,242,236)); d=ImageDraw.Draw(S)
d.text((M,34),'Tus 12 efectos, aplicados a la isla',font=f0,fill=(28,32,38))
for i,(im,t,s) in enumerate(C):
    x=M+(i%4)*(W+G); y=top+(i//4)*(H+T+G); S.paste(im,(x,y)); d.text((x,y+H+9),f'{i+1}. {t}',font=f1,fill=(28,32,38)); d.text((x,y+H+36),s,font=f2,fill=(84,88,94))
    assert d.textlength(s,font=f2)<=W,(s,d.textlength(s,font=f2))
S.save('out/lamina.png'); print(S.size)
