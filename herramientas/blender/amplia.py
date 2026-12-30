# Modelos de las ampliaciones, un archivo por ampliación. Uso: amplia.py GRUPO CARPETA [solo=nombre,nombre]   (GRUPO: mar, murallas, caminos, rumbo, puerto)
# Reutiliza materiales, losetas, vegetación y piezas de exporta.py; escribe GRUPO.json y GRUPO.txt con el mismo formato que modelos.json
import sys, os, json, math, random, time
GRUPO,SAL_=sys.argv[1],sys.argv[2]; SOLO_=next((a[5:].split(',') for a in sys.argv if a.startswith('solo=')),None); sys.argv=['exporta.py',SAL_,'solo=@']
_s=open('exporta.py').read(); exec(_s.split('# ---------- islotes y faro')[0]); exec(_s[_s.index('# ---------- islas con las fichas'):_s.index('# ---------- salida')])
def quiere(n): return SOLO_ is None or any(n.startswith(x) for x in SOLO_)
MODS.clear(); BUF.clear(); NMAT.clear(); INST.clear(); t0=time.time(); AZ=(0,math.pi/3,2*math.pi/3)
nm('nube',(.17,.235,.33),(.36,.43,.52),1.3,rough=(.92,1.),bump=.10,bscale=7,trans=.30,ao=False); nm('rio',(.010,.085,.10),(.030,.17,.19),3,rough=(.05,.20),bump=.35,bscale=22,ao=False); nm('telaA',(.10,.32,.34),(.16,.44,.46),6,rough=(.8,1.),bump=.4,bscale=60,trans=.3,ao=False); nm('telaB',(.58,.16,.10),(.74,.26,.15),6,rough=(.8,1.),bump=.4,bscale=60,trans=.3,ao=False); nm('telaC',(.66,.52,.20),(.82,.68,.32),6,rough=(.8,1.),bump=.4,bscale=60,trans=.3,ao=False)
nm('marmol',(.55,.53,.49),(.78,.76,.71),7,rough=(.25,.55),bump=.35,bscale=22); nm('verdin',(.055,.20,.17),(.11,.33,.28),8,rough=(.4,.75),bump=.5,bscale=30,metal=0); nm('patio',(.40,.33,.24),(.58,.49,.37),9,rough=(.6,.9),bump=.6,bscale=40)
hexd=lambda x,y: max(abs(x*math.cos(a)+y*math.sin(a)) for a in AZ)/.866      # 0 en el centro, 1 en el borde de la loseta
FY=-.36; llano=lambda x,y,a=.25,b=.42: sst(a,b,math.hypot(x,y-FY))              # hueco plano para la ficha del número
def fin_losa(n,hz,L=(),dist=.30,ficha=True):
    INST[n]=list(L); suelta(n,list(col.objects),dist,34,extra=coloca(L))
    MODS[n]['ficha']=round(max([hz(0,FY)]+[hz(.21*math.cos(a*math.pi/6),FY+.21*math.sin(a*math.pi/6)) for a in range(12)]),4) if ficha else 0
def sola(n,me,dist=.08,nr=40,suelo=0,equipo=False): limpia(); [put(x) for x in (me if isinstance(me,(list,tuple)) else [me])]; suelta(n,list(col.objects),dist,nr,suelo=suelo,equipo=equipo)
def tejado(b,c,d,h,m,over=.02): b.roof(c,d,h,m,over)
def casita(b,x,y,z,s=1,g=0,techo='telaB'):   # casa pequeña neutra
    q=B(); q.box((0,0,-.02),(.19,.135,.045),'piedra'); q.box((0,0,.02),(.165,.112,.075),'muro'); q.add([(-.0825,-.056,.095),(-.0825,.056,.095),(-.0825,0,.165),(.0825,-.056,.095),(.0825,.056,.095),(.0825,0,.165)],[(0,2,1),(3,4,5)],'muro'); q.roof((0,0,.09),(.165,.112),.082,techo); q.box((-.04,-.058,.045),(.034,.006,.034),'ventana'); q.box((.04,-.058,.02),(.034,.006,.058),'madera'); mete(b,q,x,y,z,s,g)
def mete(b,q,x,y,z,s=1,g=0):   # copia un acumulador dentro de otro, girado y escalado
    C,S=math.cos(g)*s,math.sin(g)*s; k=len(b.v); b.v+=[(x+p[0]*C-p[1]*S,y+p[0]*S+p[1]*C,z+p[2]*s) for p in q.v]; b.f+=[[i+k for i in f] for f in q.f]
    for f,m in zip(q.f,q.m):
        n=q.names[m]
        if n not in b.names: b.names.append(n)
        b.m.append(b.names.index(n))
def roca_isla(n,r,alto,seed,N=24,m='islote',extra=lambda x,y:0):   # peñón que asoma del mar dentro de la loseta
    zf=lambda x,y: -.12+alto*((1-(math.hypot(x,y)/r)**1.8+.32*fbm(x+seed,y-seed,2.2,4))*(1+.30*fbm(x+seed,y+seed,4.6,4)))+extra(x,y); R0=r*1.5; v=[]
    for i in range(N+1):
        for j in range(N+1): x,y=(i/N*2-1)*R0,(j/N*2-1)*R0; k=max(0,(hexd(x,y)-.80)/.16); v.append((x,y,max(zf(x,y)-.5*k,-.40)))
    f=[(i*(N+1)+j,(i+1)*(N+1)+j,(i+1)*(N+1)+j+1,i*(N+1)+j+1) for i in range(N) for j in range(N)]; f=[q for q in f if max(v[c][2] for c in q)>-.22]; put(mesh('islote',v,f,m)); return zf

# ================= MAR ABIERTO =================
if GRUPO=='mar':
    if quiere('cabo'):   # línea de flotadores que marca por dónde se navega: va en cada borde de agua
        b=B(); b.box((0,0,-.004),(.94,.008,.008),'cuerda')
        for k in range(5): b.cyl((-.395+k*.180,0,.002),.017,.017,.070,'marfil' if k%2 else 'corte1',6,'x')
        sola('cabo',b.mesh('cabo'),.03,16,None)
    if quiere('cabo_c'):   # la misma línea, con los flotadores del color de quien navega por ella: marca su ruta en «Nidos»
        b=B(); b.box((0,0,-.004),(.94,.010,.010),'cuerda')
        for k in range(5): b.cyl((-.405+k*.180,0,.004),.024,.024,.090,'rojo' if k%2==0 else 'marfil',8,'x')
        sola('cabo_c',b.mesh('cabo_c'),.03,16,None,True)
    if quiere('flotador'):   # balsa pequeña con lo que guarda cada orilla de los islotes
        b=B()
        for k in range(5): b.cyl((-.155,-.084+k*.042,.012),.022,.022,.310+.02*(k%2),'tronco' if k%2 else 'madera',7,'x')
        for x in(-.10,.10): b.box((x,0,.032),(.020,.215,.010),'cuerda')
        sola('flotador',b.mesh('flotador'),.05,24,None)
    if quiere('hallazgo'):   # una carta de pie, sin decir cuál es
        b=B(); b.box((0,0,0),(.150,.060,.026),'madera'); b.box((0,0,.024),(.128,.016,.176),'marfil'); b.box((0,0,.036),(.108,.020,.152),'telaA'); q=B(); q.box((0,0,-.030),(.060,.024,.060),'oro'); C=math.cos(math.pi/4); k=len(b.v); b.v+=[((p[0]*C-p[2]*C),p[1],.112+(p[0]*C+p[2]*C)) for p in q.v]; b.f+=[[i+k for i in f] for f in q.f]; ('oro' in b.names) or b.names.append('oro'); b.m+=[b.names.index('oro')]*len(q.f); sola('hallazgo',b.mesh('hallazgo'),.05,32)
    if quiere('corsario'):   # la Oveja Negra: casco oscuro, dos palos y una cara de oveja en la vela
        b=B(); q=B(); me=barco('rojo'); limpia(); o=put(me,s=1.22); k=o.modifiers.new('d','DECIMATE'); k.ratio=.62
        for i,s_ in enumerate(me.materials):
            if s_.name in('madera','muro'): me.materials[i]=M['oscura']
        b.cyl((.125,0,.05),.006,.004,.30,'oscura',6); v=[]; n=6
        for i in range(n+1):
            for j in range(n+1): u,w=i/n*2-1,j/n; v.append((.137+.045*(1-u*u)*math.sin(math.pi*w)**.8,u*(.075-.012*(1-w)),.150+.150*w))
        b.add(v,[(i*(n+1)+j,(i+1)*(n+1)+j,(i+1)*(n+1)+j+1,i*(n+1)+j+1) for i in range(n) for j in range(n)],'vrojo')
        for kx in(1,-1):   # la cara, por las dos caras de la vela mayor
            X=.112 if kx>0 else -.012; Z=.262
            for i in range(9): a=i*2.4; r=.030*math.sqrt(i/9); b.blob((X,r*math.cos(a)*1.25,Z+.012+r*math.sin(a)),.019,'lana',(.45,1,1),amp=.25,sub=1,seed=i)
            b.blob((X+kx*.006,0,Z-.012),.022,'negro',(.55,.85,1.25),amp=0,sub=1)
            for s_ in(-1,1): b.blob((X+kx*.004,s_*.032,Z-.002),.012,'negro',(.5,1.5,.6),amp=0,sub=1); b.blob((X+kx*.017,s_*.009,Z-.006),.0045,'ventana',amp=0,sub=1)
        for i in range(3): b.box((-.09+i*.075,.074,.088),(.030,.030,.020),'oxido'); b.box((-.09+i*.075,-.074,.088),(.030,.030,.020),'oxido')
        put(b.mesh('corsario')); suelta('corsario',list(col.objects),.09,40,equipo=True)
    for i in range(2):   # río de oro
        n=f'losa_oro_{i}'
        if not quiere(n): continue
        random.seed(40+i); g=random.Random(i+3); sg=1 if i==0 else -1; cur=lambda y: sg*(.27-.58*y+.05*math.sin(5*y)); an=.105
        hf=lambda X,Y,x,y,d: .085+(.055*fbm(X+i*5.1,Y,1.7,3)+.055*math.exp(-((abs(x-cur(y))-.27)/.10)**2))*llano(x,y)-.095*(1-sst(an*.55,an*1.5,abs(x-cur(y))))
        limpia(); o,hz=tile('oro',hf,'pasto',0,0,N=26); v=[]; m=26   # agua del río y su salto al mar
        for k in range(m+1): y=.80-1.62*k/m; v+=[(cur(y)-an*1.2,y,.082-.012*k/m),(cur(y)+an*1.2,y,.082-.012*k/m)]
        put(mesh('rio',v,[(2*k,2*k+2,2*k+3,2*k+1) for k in range(m) if hexd(cur(.80-1.62*(k+.5)/m),.80-1.62*(k+.5)/m)<.93],'rio')); b=B()
        for k in range(46):
            y=g.uniform(-.62,.70); s_=g.choice((-1,1)); x=cur(y)+s_*g.uniform(.085,.20)
            if hexd(x,y)<.86 and math.hypot(x,y-FY)>.23: b.blob((x,y,hz(x,y)+.004),g.uniform(.012,.030),'oro' if k%4 else 'piedra',(1,1,.75),amp=.55,sub=1,seed=k)
        for k in range(9): y=g.uniform(-.5,.6); b.blob((cur(y)+g.uniform(-.05,.05),y,.080),g.uniform(.010,.018),'oro',(1,1,.7),amp=.4,sub=1,seed=k+60)
        x,y=-sg*.34,.26; z=hz(x,y); casita(b,x,y,z,1.25,.35*sg,'telaC')   # cabaña y artesa para lavar la arena
        x,y=cur(.12)-sg*.235,.10; z=hz(x,y); b.box((x,y,z),(.06,.26,.030),'madera',.45*sg,1.15); b.box((x,y,z+.026),(.040,.23,.008),'rio',.45*sg)
        for q in(-.09,.09): b.cyl((x-q*math.sin(.45*sg),y+q*math.cos(.45*sg),z-.03),.008,.008,.06,'madera',5)
        b.cyl((-sg*.12,.40,hz(-sg*.12,.40)),.050,.062,.014,'oxido',12); b.cyl((-sg*.12,.40,hz(-sg*.12,.40)+.012),.052,.052,.003,'oro',12); put(b.mesh('mina')); L=[]
        for _ in range(400):
            x,y=g.uniform(-.8,.8),g.uniform(-.85,.85)
            if hexd(x,y)<.84 and abs(x-cur(y))>.26 and math.hypot(x,y-FY)>.42 and not(abs(x)<.30 and y<FY+.1) and math.hypot(x+sg*.34,y-.26)>.24 and all(math.hypot(x-p[1],y-p[2])>.13 for p in L): L.append((g.choice((0,1,2,3)),x,y,hz(x,y)-.004,g.random()*6,g.uniform(.9,1.35)))
            if len(L)>=11: break
        fin_losa(n,hz,L)
    if quiere('losa_niebla'):   # banco de niebla: nubes que tapan el mar
        limpia(); b=B(); g=random.Random(11); P=[]; n=20   # una sola piel suave: la union redondeada de unas cuantas bolas anchas
        for k in range(900):
            x,y=g.uniform(-.8,.8),g.uniform(-.85,.85); r=g.uniform(.17,.34)
            if hexd(x,y)+r*.80<.99 and all(math.hypot(x-p[0],y-p[1])>.60*min(r,p[2])+.09 for p in P): P.append((x,y,r))
            if len(P)>=22: break
        def alto(x,y):
            d=1-hexd(x,y); q=min(1,max(0,d/.42)); q=q*q*(3-2*q); L=[-.02+.07*q]+[(.02+.055*(k%3))*q+.86*math.sqrt(max(0,r*r-(x-a)**2-(y-c)**2)) for k,(a,c,r) in enumerate(P)]; m=max(L); return .013*math.log(sum(math.exp((v-m)/.013) for v in L))+m
        V=[];F=[];id_={}
        for i in range(-n,n+1):
            for j in range(-n,n+1):
                if abs(i+j)<=n: x,y=.985*(j+i/2)*2/math.sqrt(3)/n*.866,.985*1.5*i/n*.6667; a,c=(j+i/2)/n,(i*.8660254)/n; x,y=.985*(-c),.985*a; id_[(i,j)]=len(V); V.append((x,y,max(-.02,alto(x,y))))
        for (i,j) in id_:
            for t in(((i,j),(i,j+1),(i+1,j)),((i,j+1),(i+1,j+1),(i+1,j))):
                if all(q in id_ for q in t): f=tuple(id_[q] for q in t); A,C,D=(V[q] for q in f); F.append(f if (C[0]-A[0])*(D[1]-A[1])-(C[1]-A[1])*(D[0]-A[0])>0 else f[::-1])
        b.add(V,F,'nube')
        put(b.mesh('niebla',True)); suelta('losa_niebla_0',list(col.objects),.25,34); MODS['losa_niebla_0']['ficha']=0; INST['losa_niebla_0']=[]
    if quiere('losa_islote'):   # peñón con un faro apagado
        limpia(); zf=roca_isla('islote',.60,.34,3.3); b=B(); fx,fy_=.06,.12; z=zf(fx,fy_)-.02
        b.cyl((fx,fy_,z-.12),.17,.135,.16,'piedra',12)
        for k in range(4): b.cyl((fx,fy_,z+.04+k*.115),.100-.011*k,.100-.011*(k+1),.115,'muro' if k%2==0 else 'telaA',14)
        b.cyl((fx,fy_,z+.50),.082,.082,.018,'piedra',14)
        for k in range(6): a=k*math.pi/3; b.cyl((fx+.072*math.cos(a),fy_+.072*math.sin(a),z+.518),.004,.004,.035,'cromo',4)
        b.box((fx,fy_-.098,z+.05),(.036,.014,.070),'madera'); b.box((fx,fy_-.080,z+.31),(.022,.012,.030),'oscura')
        for k in range(16): a=k*2.4; r=.30+.018*k; b.blob((r*math.cos(a),r*math.sin(a),max(zf(r*math.cos(a),r*math.sin(a)),-.05)),.03+.035*random.random(),'piedra',(1,1,.7),amp=.5,sub=1,seed=k)
        for k in range(5): b.box((-.02+k*.055,-.30-k*.045,.015),(.05,.13,.014),'madera',-.7)   # embarcadero
        put(b.mesh('faro')); L=[]; g=random.Random(3)
        for _ in range(200):
            x,y=g.uniform(-.5,.5),g.uniform(-.5,.5); zz=zf(x,y)
            if zz>.08 and math.hypot(x-fx,y-fy_)>.20 and all(math.hypot(x-p[1],y-p[2])>.12 for p in L): L.append((g.choice((0,1,2)),x,y,zz-.01,g.random()*6,g.uniform(.8,1.1)))
            if len(L)>=6: break
        fin_losa('losa_islote_0',lambda x,y:max(0,zf(x,y)),L,ficha=False); LIN=(round(fx,3),round(fy_,3),round(z+.518,4)); MODS['losa_islote_0']['luz']=LIN
    for i in(0,1):   # linterna del faro: apagada y encendida
        if quiere('linterna'): b=B(); b.cyl((0,0,0),.036,.036,.062,'ventana' if i else 'oscura',10); [b.cyl((.045*math.cos(k*math.pi/3),.045*math.sin(k*math.pi/3),0),.0035,.0035,.066,'cromo',4) for k in range(6)]; b.cyl((0,0,.062),.062,.004,.060,'telaA',12); b.blob((0,0,.126),.010,'oro',amp=0,sub=1); sola(f'linterna_{i}',b.mesh('linterna'),.06,32,None)
    if quiere('cofre'):
        b=B(); b.box((0,0,0),(.120,.080,.050),'madera',0,1.04); v=[]; n=7
        for x in(-.063,.063): v+=[(x,.042*math.cos(math.pi*k/(n-1)),.050+.034*math.sin(math.pi*k/(n-1))) for k in range(n)]
        b.add(v,[(k,k+1,n+k+1,n+k) for k in range(n-1)]+[tuple(range(n)),tuple(range(2*n-1,n-1,-1))],'madera')
        for x in(-.050,0,.050):
            v=[]
            for q in(-.008,.008): v+=[(x+q,.0455*math.cos(math.pi*k/(n-1)),.050+.0375*math.sin(math.pi*k/(n-1))) for k in range(n)]
            b.add(v,[(k,k+1,n+k+1,n+k) for k in range(n-1)],'oro'); b.box((x,0,.0),(.016,.088,.051),'oro',0,1.02)
        b.box((0,-.045,.036),(.022,.008,.024),'oro'); sola('cofre',b.mesh('cofre'),.06,40)
    if quiere('losa_telar'):   # islote de talleres: uno mira al norte y otro al sur, cada uno con su casa, su número y sitio para los rollos
        limpia(); PL=((0,.40),(0,-.40),(.46,.26),(.46,-.26)); plano=lambda x,y: min(sst(.24,.42,math.hypot(x-a,y-c)) for a,c in PL); hf=lambda X,Y,x,y,d: .055+.045*fbm(X+4,Y+2,1.4,3)*plano(x,y)-.20*sst(.66,.98,hexd(x,y)+.08*fbm(X,Y,2.4,3)); o,hz=tile('telar',hf,'pasto',0,0,N=24); b=B()
        casita(b,-.47,.27,hz(-.47,.27),1.30,.18,'telaA'); casita(b,-.47,-.25,hz(-.47,-.25),1.30,-.16,'telaB'); x,y,e=.0,.0,.62; z=hz(x,y); q=B()
        for s_ in(-1,1): q.box((s_*.17,0,-.03),(.026,.034,.38),'madera'); q.box((s_*.17,-.01,-.02),(.030,.17,.022),'madera')
        q.box((0,0,.335),(.42,.030,.026),'madera'); q.cyl((-.17,-.02,.10),.020,.020,.34,'corte1',8,'x'); v=[]; n=10
        for k in range(n+1): w=k/n; v+=[(-.145,-.018-.016*math.sin(w*3.1),.33-.215*w),(.145,-.018-.016*math.sin(w*3.1),.33-.215*w)]
        for a,c,m in((0,3,'telaB'),(3,5,'lana'),(5,8,'telaA'),(8,10,'telaC')): q.add(v[2*a:2*c+2],[(2*k,2*k+1,2*k+3,2*k+2) for k in range(c-a)],m)
        mete(b,q,x,y,z,e,0)
        for u,w in((.46,.26),(.46,-.26)): zz=hz(u,w); b.box((u,w,zz-.012),(.30,.21,.020),'madera'); [b.box((u+s_*.10,w,zz+.004),(.016,.19,.012),'tronco') for s_ in(-1,1)]   # tarima de los rollos
        for k,(u,w) in enumerate(((-.70,.02),(-.64,-.05),(.70,.02))): b.blob((u,w,hz(u,w)+.028),.042,'lana',(1,1,.9),amp=.3,sub=1,seed=k)
        put(b.mesh('telar')); L=[(6,-.30,.52,hz(-.30,.52),.4,1.2),(6,-.28,-.56,hz(-.28,-.56),2.1,1.15),(3,.34,.56,hz(.34,.56),0,1.0),(4,.32,-.56,hz(.32,-.56),1,1.0)]; fin_losa('losa_telar_0',hz,L); MODS['losa_telar_0']['ficha']=round(max(max(hz(a+.21*math.cos(k*math.pi/6),c+.21*math.sin(k*math.pi/6)) for k in range(12)) for a,c in PL[:2]),4)
    if quiere('rollo'):   # rollo de tela
        b=B(); b.cyl((-.052,0,.026),.026,.026,.104,'telaB',10,'x'); b.cyl((-.060,0,.026),.012,.012,.120,'corte1',7,'x'); b.box((.0,-.026,.004),(.100,.010,.030),'telaC'); sola('rollo',b.mesh('rollo'),.05,32)
    if quiere('guarida'):   # torre de troncos de un nido, con su bandera negra y un paño del color de quien tiene que tomarla
        b=B(); n=9; g=random.Random(5)
        for k in range(n): a=2*math.pi*k/n+.35; b.cyl((.118*math.cos(a),.118*math.sin(a),-.10),.036,.031,.43+.025*(k%2),'tronco',7); b.cyl((.118*math.cos(a),.118*math.sin(a),.33+.025*(k%2)),.031,.002,.050,'corte2',7)
        b.cyl((0,0,.245),.118,.118,.020,'madera',14); b.cyl((0,0,.26),.009,.006,.42,'madera',6); b.box((0,-.146,.0),(.066,.018,.105),'oscura')
        v=[]
        for i in range(6): t=i/5; w=.006*math.sin(t*5); v+=[(-.052,-.158-.010*t+w,.305-.165*t),(.052,-.158-.010*t+w,.305-.165*t)]
        b.add(v,[(2*i,2*i+1,2*i+3,2*i+2) for i in range(5)],'vrojo'); b.cyl((0,-.156,.306),.006,.006,.128,'madera',6,'x')
        v=[]; n=8
        for i in range(n+1): t=i/n; w=.024*math.sin(t*6)*t; v+=[(.008+.25*t,w,.590+.080*(1-.35*t)),(.008+.25*t,w,.590-.080*(1-.35*t))]
        b.add(v,[(2*i,2*i+2,2*i+3,2*i+1) for i in range(n)],'negro')
        for k in range(9): a=k*.72+.2; r=.185+.02*g.random(); b.blob((r*math.cos(a),r*math.sin(a),.0),.028+.022*g.random(),'roca2',(1,1,.75),amp=.5,sub=1,seed=k)
        sola('guarida',b.mesh('guarida'),.08,40,0,True)
    if quiere('empalizada'):   # barricada de estacas: cada nido tiene tres
        b=B(); g=random.Random(2)
        for k in range(7): a=(k-3)*.052; h=.15+g.uniform(-.015,.02); b.cyl((a,.012*(k%2),-.06),.026,.023,h+.06,'tronco',6); b.cyl((a,.012*(k%2),h),.023,.001,.045,'corte1',6)
        b.box((0,-.024,.045),(.38,.016,.022),'madera',.03); b.box((0,-.024,.105),(.38,.016,.022),'madera',-.03); sola('empalizada',b.mesh('empalizada'),.06,36,None)
    if quiere('poste'):   # banderín que señala un cruce: el estrecho, el yermo y la escala de cada ruta
        b=B(); b.cyl((0,0,-.02),.066,.056,.045,'piedra',9); b.cyl((0,0,.025),.046,.040,.022,'marmol',9); b.cyl((0,0,.045),.0095,.007,.40,'madera',7); b.blob((0,0,.452),.014,'oro',amp=0,sub=1); v=[]; n=7
        for i in range(n+1): t=i/n; w=.016*math.sin(t*6.2)*t; v+=[(.008+.215*t,w,.375+.062*(1-.96*t)),(.008+.215*t,w,.375-.062*(1-.96*t))]
        b.add(v,[(2*i,2*i+2,2*i+3,2*i+1) for i in range(n)],'vrojo'); sola('poste',b.mesh('poste'),.05,36,0,True)
    if quiere('armas'):   # lo que lleva de más un barco de guerra: escudos en las bordas, espolón y gallardete. Va en el mismo sitio que el barco
        b=B(); an=lambda t: .062*max(.02,(1-abs(t)**2.6))
        for s_ in(-1,1):
            for k in range(5): x=-.118+k*.056; y=s_*(an(x/.19)+.004); z=.050+.045*(x/.19)**2; b.cyl((x,y-.005 if s_>0 else y-.005,z),.027,.027,.010,'oro' if k%2==0 else 'marfil',12,'y'); b.cyl((x,y+s_*.004-.004,z),.011,.011,.010,'rojo',8,'y')
        b.cyl((.170,0,.068),.017,.002,.085,'cromo',8,'x'); b.cyl((0,0,.35),.005,.004,.085,'madera',6); v=[]; n=8
        for i in range(n+1): t=i/n; w=.020*math.sin(t*7)*t; v+=[(-.004-.235*t,w,.418+.030*(1-.92*t)),(-.004-.235*t,w,.418-.030*(1-.92*t))]
        b.add(v,[(2*i,2*i+2,2*i+3,2*i+1) for i in range(n)],'oro'); sola('armas',b.mesh('armas'),.04,28,None,True)
    # ---------- grandes obras: cada una en cuatro niveles que se apilan ----------
    def obra(n,k,f):
        if quiere('obra_'+n): b=B(); f(b); sola(f'obra_{n}_{k}',b.mesh('obra'),.10,36,None)
    col_=lambda b,x,y,z,r,h,m='marmol': (b.box((x,y,z),(r*2.8,r*2.8,.010),m),b.cyl((x,y,z+.010),r,r*.86,h-.022,m,8),b.box((x,y,z+h-.012),(r*2.8,r*2.8,.012),m))
    def anillo(b,r,z,h,n,m='marmol',rc=.012): [col_(b,r*math.cos(2*math.pi*i/n),r*math.sin(2*math.pi*i/n),z,rc,h,m) for i in range(n)]
    # Gran Fanal: torre de tambores con hoguera
    obra('fanal',1,lambda b:(b.box((0,0,-.03),(.40,.40,.05),'piedra'),b.box((0,0,.02),(.32,.32,.13),'marmol',0,.94),[b.box((q*.10,-.158,.05),(.030,.008,.060),'oscura') for q in(-1,0,1)],b.box((0,0,.15),(.34,.34,.018),'piedra')))
    obra('fanal',2,lambda b:(b.cyl((0,0,.168),.130,.112,.15,'marmol',8),b.cyl((0,0,.318),.128,.128,.016,'piedra',8),[b.box((.122*math.cos(a),.122*math.sin(a),.225),(.010,.024,.045),'ventana',a) for a in(-1.57,-2.6,-.55,.8)]))
    obra('fanal',3,lambda b:(b.cyl((0,0,.334),.092,.078,.13,'marmol',12),b.cyl((0,0,.464),.094,.094,.014,'piedra',12),anillo(b,.070,.478,.075,7,'marmol',.008)))
    obra('fanal',4,lambda b:(b.cyl((0,0,.478),.036,.050,.030,'oro',10),b.blob((0,0,.530),.032,'brasa',(1,1,1.3),amp=.5,sub=1),b.cyl((0,0,.553),.092,.004,.080,'verdin',12),b.blob((0,0,.640),.014,'oro',amp=0,sub=1)))
    # Acueducto: dos pisos de arcos y el canal
    def arcos(b,z,h,n,w,L,y0=0):
        for i in range(n+1): x=-L/2+L*i/n; b.box((x,y0,z),(w*.42,.075,h),'piedra')
        for i in range(n):
            x=-L/2+L*(i+.5)/n; r=L/n/2-w*.21; v=[]; m=8
            for y in(-.036,.036):
                v+=[(x-r*math.cos(math.pi*k/m),y0+y,z+h-r*1.02+r*math.sin(math.pi*k/m)) for k in range(m+1)]+[(x-r*math.cos(math.pi*k/m),y0+y,z+h) for k in range(m+1)]
            s_=m+1; b.add(v,[(k,k+1,s_+k+1,s_+k) for k in range(m)]+[(2*s_+k,3*s_+k,3*s_+k+1,2*s_+k+1) for k in range(m)]+[(k,2*s_+k,2*s_+k+1,k+1) for k in range(m)],'piedra')
        b.box((0,y0,z+h),(L+w*.5,.088,.016),'patio')
    def chorro(b):   # el agua que cae del canal a la pila
        n=9; v=[]
        for y in(0,-.012):
            for i in range(n+1): s_=i/n; w=.030+.012*s_; v+=[(-w,y-.036-.085*min(1,s_*2.2)**.7,.352-.326*s_**1.7),(w,y-.036-.085*min(1,s_*2.2)**.7,.352-.326*s_**1.7)]
        k=2*n+2; b.add(v,[(k+2*i,k+2*i+1,k+2*i+3,k+2*i+2) for i in range(n)]+[(2*i,2*i+2,2*i+3,2*i+1) for i in range(n)]+[(2*i,k+2*i,k+2*i+2,2*i+2) for i in range(n)]+[(2*i+1,2*i+3,k+2*i+3,k+2*i+1) for i in range(n)],'rio')
        for i in range(7): a=i*.9; b.blob((.046*math.cos(a),-.127+.030*math.sin(a),.030),.013,'marfil',(1,1,.7),amp=.3,sub=1,seed=i)
    obra('acueducto',1,lambda b:(b.box((0,0,-.03),(.46,.17,.045),'roca2'),arcos(b,.012,.17,2,.09,.40)))
    obra('acueducto',2,lambda b:arcos(b,.198,.12,4,.055,.40))
    obra('acueducto',3,lambda b:(b.box((0,-.030,.334),(.43,.014,.030),'patio'),b.box((0,.030,.334),(.43,.014,.030),'patio'),b.box((0,0,.334),(.42,.048,.014),'rio')))
    obra('acueducto',4,lambda b:([(b.box((q*.215,0,.0),(.075,.115,.42),'marmol',0,.92),b.box((q*.215,0,.42),(.095,.135,.014),'piedra'),b.cyl((q*.215,0,.434),.058,.002,.080,'verdin',4)) for q in(-1,1)],chorro(b),b.cyl((0,-.125,-.02),.098,.090,.045,'piedra',14),b.cyl((0,-.125,.0245),.074,.074,.004,'rio',14)))
    # Jardines: terrazas escalonadas con plantas y agua
    def terraza(b,z,l,h,seed):
        g=random.Random(seed); b.box((0,0,z),(l,l,h),'ladrillo',0,.95); b.box((0,0,z+h),(l*1.0,l*1.0,.012),'patio')
        for k in range(int(l*46)):
            a=g.uniform(0,2*math.pi); q=l*.45/max(abs(math.cos(a)),abs(math.sin(a))); b.blob((q*math.cos(a),q*math.sin(a),z+h+.012),g.uniform(.018,.030),g.choice(('hoja1','hoja2','hoja2','hoja3')),(1,1,.9),amp=.5,sub=1,seed=k)
        for q in(-1,1): b.box((q*l*.25,-l*.478,z+.01),(.03,.010,h*.62),'oscura')
    obra('jardines',1,lambda b:(b.box((0,0,-.03),(.44,.44,.04),'piedra'),terraza(b,.01,.38,.095,1)))
    obra('jardines',2,lambda b:terraza(b,.117,.28,.090,2)); obra('jardines',3,lambda b:terraza(b,.219,.19,.085,3))
    obra('jardines',4,lambda b:(anillo(b,.050,.316,.085,6,'marmol',.007),b.cyl((0,0,.401),.076,.076,.012,'marmol',12),b.blob((0,0,.410),.062,'verdin',(1,1,.8),amp=0,sub=2),b.blob((0,0,.466),.010,'oro',amp=0,sub=1),[b.box((0,-.197+k*.049,.106-.0*k+k*.102),(.030,.052,.006),'rio') for k in range(3)]))
    # Mirador: observatorio con cúpula y catalejo
    obra('mirador',1,lambda b:(b.cyl((0,0,-.03),.215,.205,.05,'roca2',14),b.cyl((0,0,.02),.180,.172,.10,'piedra',14),[b.box((0,-.20-k*.022,.055-k*.026),(.09,.030,.020),'patio') for k in range(3)],b.box((0,-.176,.025),(.050,.014,.075),'madera')))
    obra('mirador',2,lambda b:(b.cyl((0,0,.12),.188,.188,.014,'marmol',14),b.cyl((0,0,.134),.110,.110,.125,'muro',12),anillo(b,.160,.134,.125,10,'marmol',.010),b.cyl((0,0,.259),.188,.188,.016,'marmol',14)))
    obra('mirador',3,lambda b:(b.cyl((0,0,.275),.128,.128,.055,'muro',14),torno(b,[(.136,.330),(.134,.365),(.118,.405),(.090,.440),(.050,.462),(.001,.470)],(0,0,0),'verdin',16)))
    obra('mirador',4,lambda b:(cil(b,(0,-.055,.40),(0,-.235,.545),.030,.040,'oro',10),cil(b,(0,-.225,.537),(0,-.240,.549),.046,.046,'oscura',10),b.blob((0,0,.476),.014,'oro',amp=0,sub=1),[b.box((.132*math.cos(a),.132*math.sin(a),.288),(.010,.022,.030),'ventana',a) for a in(-2.3,-.85,.6,2.2)]))
    # Gran Lonja: salón de columnas con torre del reloj
    obra('lonja',1,lambda b:([b.box((0,0,-.03+k*.018),(.46-k*.03,.32-k*.03,.018),'piedra') for k in range(3)],b.box((0,.03,.024),(.36,.17,.13),'muro'),[b.box((q*.10,-.057,.03),(.046,.010,.085),'madera') for q in(-1,1)]))
    obra('lonja',2,lambda b:([col_(b,-.17+k*.068,-.105,.024,.0115,.135) for k in range(6)],b.box((0,.0,.159),(.42,.27,.020),'marmol')))
    obra('lonja',3,lambda b:(b.roof((0,0,.176),(.40,.25),.105,'telaA',.018),b.add([(-.20,-.125,.180),(-.20,.125,.180),(-.20,0,.283),(.20,-.125,.180),(.20,.125,.180),(.20,0,.283)],[(0,2,1),(3,4,5)],'muro'),[b.box((-.12+k*.12,-.115,.196),(.030,.012,.022),'ventana') for k in range(3)]))
    obra('lonja',4,lambda b:(b.box((0,.02,.24),(.090,.090,.21),'muro',0,.94),b.box((0,.02,.45),(.105,.105,.014),'piedra'),b.cyl((0,.02,.464),.070,.002,.105,'telaB',4),b.blob((0,.02,.575),.010,'oro',amp=0,sub=1),b.cyl((0,-.024,.395),.030,.030,.008,'marfil',14,'y'),b.box((0,-.032,.395),(.005,.004,.022),'num'),b.box((.008,-.032,.392),(.018,.004,.005),'num')))
    if quiere('letrero'): pass

# ================= MURALLAS =================
if GRUPO=='murallas':
    nm('telaD',(.27,.050,.19),(.42,.12,.31),6,rough=(.8,1.),bump=.4,bscale=60,trans=.3,ao=False); nm('dadoR',(.40,.018,.014),(.56,.040,.026),7,bump=.25,rough=(.22,.42)); nm('lobo',(.050,.055,.066),(.115,.120,.135),9,rough=(.7,.95),bump=.7,bscale=46)
    nm('esmT',(.030,.17,.18),(.050,.25,.26),5,rough=(.12,.30),coat=.6); nm('esmL',(.20,.030,.135),(.29,.055,.20),5,rough=(.12,.30),coat=.6); nm('esmC',(.50,.30,.045),(.64,.41,.080),5,rough=(.12,.30),coat=.6); PISTA=('telaA','telaD','telaC')
    disco=lambda b,x,y,z,r,g,m,n=10: b.cyl((x,y,z),r,r,g,m,n,'y')
    def caballete(b,P,m): b.add(P,[tuple(range(len(P)))],m)
    # Guardias: carneros con casco. Uno, dos o tres clavos de oro en la peana; despiertos, de pie y con el farol encendido
    def guardia(n,a):
        b=B(); w=B(); zc=.103 if a else .076; hz_=zc+(.062 if a else .044); hy=-.034 if a else -.050
        b.cyl((0,0,0),.078,.073,.022,'rojo',14); b.cyl((0,0,.022),.062,.060,.005,'piedra',12)
        for k in range(n): t=-math.pi/2+(k-(n-1)/2)*.46; b.blob((.072*math.cos(t),.072*math.sin(t),.021),.0150,'oro',amp=0,sub=1)
        if a: [b.cyl((q*.021,-.002,.026),.012,.013,.044,'negro',6) for q in(-1,1)]
        else: [cil(b,(q*.022,-.020,.040),(q*.034,-.066,.032),.013,.011,'negro',6) for q in(-1,1)]
        w.blob((0,.004,zc),.050,'lana',(1.02,.90,1.05),amp=.26,fr=11,sub=2,seed=n)
        for k in range(5): t=k*1.257; w.blob((.026*math.cos(t),hy+.022+.012*math.sin(t),hz_+.018),.017,'lana',amp=.3,sub=1,seed=k)
        b.blob((0,hy,hz_-(.004 if a else .010)),.0265,'negro',(.80,.95,1.20) if a else (.80,1.12,1.0),amp=0,sub=2)
        for q in(-1,1):
            if a: b.blob((q*.0100,hy-.0225,hz_+.002),.0058,'marfil',amp=0,sub=1)
            else: b.box((q*.0105,hy-.0255,hz_-.010),(.010,.004,.0030),'marfil')
            P=[]
            for i in range(11): u=i/10; t=math.pi*.62+u*math.pi*1.62; r=.030*(1-.42*u)*(1+.08*n); P.append((q*(.022+.020*u),hy+.018-r*math.cos(t)*.95,hz_+.006+r*math.sin(t)))
            tubo_(b,P,lambda u:.0105*(1-.68*u)*(1+.06*n),'marfil' if n<3 else 'oro',6)
        casco=('madera','cromo','oro')[n-1]; torno(b,[(.0315,.0),(.0305,.012),(.024,.026),(.011,.035),(.001,.037)],(0,hy+.006,hz_+.013),casco,10); b.cyl((0,hy+.006,hz_+.010),.0350,.0350,.005,casco,10)
        if n>1:   # cresta y, en el mayor, penacho
            for i in range(6): t=math.pi*(.10+.80*i/5); b.box((0,hy+.006-.030*math.cos(t),hz_+.013+.034*math.sin(t)),(.010,.014,.016+.010*(n-2)),'rojo')
            torno(b,[(.050,.0),(.047,.020),(.038,.040)],(0,.0,zc-.014),'cromo' if n==2 else 'oro',10)
        if n>2:   # capa
            v=[]; m=6
            for i in range(m+1):
                for j in range(5): u,h=i/m*2-1,j/4; v.append((u*(.034+.030*h),.036+.030*h+.006*math.sin(i*2.2)*h-.018*u*u,zc+.040-h*(zc+.010)))
            b.add(v,[(i*5+j,(i+1)*5+j,(i+1)*5+j+1,i*5+j+1) for i in range(m) for j in range(4)],'vrojo')
        e=.034+.006*n; sx,sy,sz=(-.050,-.040,zc-.016) if a else (-.056,-.054,.062)   # escudo del color de cada cual
        disco(b,sx,sy-.010,sz,e,.012,'rojo',12); disco(b,sx,sy-.013,sz,e*.42,.004,('madera','cromo','oro')[n-1],8); [b.box((sx+(e-.004)*math.cos(t),sy-.012,sz+(e-.004)*math.sin(t)-.004),(.008,.006,.008),'oro') for t in[k*math.pi/4 for k in range(8)]]
        if a:   # lanza en alto con el farol encendido
            L=.215+.018*n; b.cyl((.060,-.026,.022),.0062,.0052,L,'madera',6); b.cyl((.060,-.026,.022+L),.012,.001,.040,'cromo',6); z=L-.020
            cil(b,(.060,-.026,z+.022),(.088,-.036,z+.022),.0035,.0035,'cromo',5); b.cyl((.088,-.036,z-.022),.0145,.0145,.030,'brasa',7); b.cyl((.088,-.036,z+.008),.0185,.003,.013,'cromo',7); b.cyl((.088,-.036,z-.027),.0170,.0170,.005,'cromo',7)
            if n>1: m=5; v=[]; [v.extend([(.066+.070*i/m,-.024+.008*math.sin(i*1.6)*i/m,.022+L-.004-.004*i),(.066+.070*i/m,-.024+.008*math.sin(i*1.6)*i/m,.022+L-.044+.010*i*(1 if n==2 else .5))]) for i in range(m+1)]; b.add(v,[(2*i,2*i+2,2*i+3,2*i+1) for i in range(m)],'vrojo')
        else:   # lanza en el suelo y farol apagado
            cil(b,(.052,.058,.034),(.078,-.105,.030),.0062,.0052,'madera',6); cil(b,(.078,-.105,.030),(.084,-.142,.029),.011,.001,'cromo',6); b.cyl((.066,-.034,.027),.0145,.0145,.028,'oscura',7); b.cyl((.066,-.034,.055),.0180,.003,.012,'cromo',7)
        return b,w
    for n in(1,2,3):
        for a in(0,1):
            if quiere('guardia'): b,w=guardia(n,a); limpia(); put(b.mesh('g')); put(w.mesh('w',True)); suelta(f'guardia_{n}_{a}',list(col.objects),.08,44,suelo=0,equipo=True)
    if quiere('muralla'):   # cerca de piedra que rodea una ciudad
        b=B(); X,Y,h=.218,.166,.062
        for q in(-1,1):
            b.box((0,q*Y,-.03),(2*X,.034,h+.03),'piedra'); b.box((q*X,0,-.03),(.034,2*Y,h+.03),'piedra')
            for k in range(7): b.box((-X+.056+k*(2*X-.112)/6,q*Y,h),(.030,.036,.020),'piedra',0,.94)
            for k in range(4): b.box((q*X,-Y+.066+k*(2*Y-.132)/3,h),(.036,.030,.020),'piedra',0,.94)
            for r in(-1,1): b.cyl((q*X,r*Y,-.03),.040,.034,h+.070,'piedra',9); b.cyl((q*X,r*Y,h+.040),.040,.040,.012,'piedra',9); b.cyl((q*X,r*Y,h+.052),.038,.002,.052,'rojo',9)
        b.box((0,-Y-.014,-.02),(.070,.016,.066),'madera'); b.box((0,-Y-.018,.046),(.086,.018,.014),'piedra'); [b.box((q*.060,-Y-.019,.018),(.024,.006,.034),'rojo') for q in(-1,1)]
        sola('muralla',b.mesh('muralla'),.10,40,-.02,True)
    # Monumentos: sustituyen a la ciudad de quien llega al nivel 4
    def bandera_m(b,x,y,z,h=.10,w=.07):
        b.cyl((x,y,z),.0035,.003,h,'cromo',5); v=[]; n=5
        for i in range(n+1): t=i/n; k=.010*math.sin(t*5)*t; v+=[(x+w*t,y+k,z+h),(x+w*t,y+k,z+h-.040+.010*t)]
        b.add(v,[(2*i,2*i+2,2*i+3,2*i+1) for i in range(n)],'vrojo')
    def paño(b,x,y,z,w,h,m): b.box((x,y,z-h),(w,.006,h),m); b.add([(x-w/2,y-.003,z-h),(x+w/2,y-.003,z-h),(x,y-.003,z-h-.018)],[(0,2,1)],m)
    columna=lambda b,x,y,z,h,r=.009,m='marmol':(b.box((x,y,z),(r*2.7,r*2.7,.008),m),b.cyl((x,y,z+.008),r,r*.86,h-.018,m,7),b.box((x,y,z+h-.010),(r*2.8,r*2.8,.010),m))
    if quiere('monumento'):   # 0: observatorio
        b=B(); b.box((0,0,-.02),(.36,.24,.045),'piedra'); b.cyl((.035,0,.025),.125,.120,.024,'marmol',14); b.cyl((.035,0,.049),.104,.100,.105,'muro',14); b.cyl((.035,0,.154),.118,.118,.016,'marmol',14); b.cyl((.035,0,.170),.107,.107,.016,'rojo',14)
        for k in range(8): t=-math.pi/2+(k-3.5)*.40; columna(b,.035+.113*math.cos(t),.113*math.sin(t),.049,.105)
        torno(b,[(.103,.186),(.101,.212),(.090,.244),(.068,.270),(.036,.286),(.001,.291)],(.035,0,0),'verdin',14); b.box((.035,-.052,.196),(.040,.110,.074),'oscura',0,.55); cil(b,(.035,-.040,.226),(.062,-.172,.330),.022,.028,'oro',9); cil(b,(.061,-.166,.325),(.065,-.186,.341),.034,.034,'oscura',9); b.blob((.035,0,.294),.012,'oro',amp=0,sub=1)
        b.cyl((-.115,.010,.0),.050,.044,.265,'piedra',10); b.cyl((-.115,.010,.265),.055,.055,.016,'piedra',10); b.cyl((-.115,.010,.281),.054,.002,.092,'rojo',10); bandera_m(b,-.115,.010,.365,.085); [b.box((-.115+.046*math.cos(t),.010+.046*math.sin(t),z),(.016,.016,.030),'ventana',t) for t,z in((-1.9,.09),(-1.2,.19),(.3,.16))]
        b.box((.035,-.104,.049),(.036,.012,.062),'madera'); paño(b,-.010,-.126,.150,.026,.052,'telaA'); paño(b,.080,-.126,.150,.026,.052,'telaA'); [b.box((.035,-.128-k*.018,.018-k*.012),(.070,.022,.014),'patio') for k in range(3)]
        limpia(); put(b.mesh('m0')); suelta('monumento_0',list(col.objects),.12,46,suelo=0,equipo=True)
        b=B(); b.box((0,0,-.02),(.38,.25,.045),'patio'); [b.box((q*.150,0,.025),(.030,.200,.120),'ladrillo') for q in(-1,1)]; b.box((0,.075,.025),(.300,.030,.120),'ladrillo')   # 1: gran mercado
        for k in range(6): columna(b,-.135+k*.054,-.094,.025,.120)
        b.box((0,0,.145),(.345,.222,.014),'marmol')
        for k,(x,m) in enumerate(((-.115,'rojo'),(0,'rojo'),(.115,'rojo'))):   # tres cubiertas de lona a listas
            T=(x,0,.262 if k==1 else .232); R_=[(x+u*.055,w_*.108,.159) for u,w_ in((-1,-1),(0,-1),(1,-1),(1,0),(1,1),(0,1),(-1,1),(-1,0))]
            for i in range(8): b.add([R_[i],R_[(i+1)%8],T],[(0,1,2)],'vrojo' if i%2 else 'lana')
            b.blob((T[0],0,T[2]+.004),.009,'oro',amp=0,sub=1)
        b.box((0,.080,.140),(.070,.060,.190),'ladrillo',0,.92); b.box((0,.080,.330),(.078,.068,.012),'marmol'); b.cyl((0,.080,.342),.050,.002,.078,'rojo',4); disco(b,0,.044,.290,.024,.008,'marfil',12); b.box((0,.041,.290),(.004,.004,.018),'num'); b.box((.006,.041,.288),(.014,.004,.004),'num'); bandera_m(b,0,.080,.412,.075)
        for x,m in((-.100,'telaD'),(0,'telaC'),(.100,'telaD')):   # puestos al frente
            b.box((x,-.134,.0),(.064,.030,.040),'madera'); b.add([(x-.040,-.108,.108),(x+.040,-.108,.108),(x+.040,-.168,.082),(x-.040,-.168,.082)],[(0,3,2,1)],m); [b.cyl((x+q*.036,-.162,.0),.003,.003,.084,'madera',4) for q in(-1,1)]; [b.blob((x-.020+i*.020,-.134,.046),.011,('oro','telaB','lana')[i],amp=.2,sub=1) for i in range(3)]
        limpia(); put(b.mesh('m1')); suelta('monumento_1',list(col.objects),.12,46,suelo=0,equipo=True)
        b=B(); b.box((0,.010,-.02),(.38,.24,.045),'piedra'); b.box((0,.025,.025),(.250,.130,.150),'muro'); b.box((0,.025,.175),(.268,.148,.014),'marmol'); [b.box((0,-.070-k*.020,.018-k*.006),(.130-.0*k,.024,.016),'marmol') for k in range(4)]   # 2: palacio
        for k in range(4): columna(b,-.054+k*.036,-.058,.030,.128,.0085)
        b.add([(-.074,-.074,.160),(.074,-.074,.160),(0,-.074,.206),(-.074,-.030,.160),(.074,-.030,.160),(0,-.030,.206)],[(0,1,2),(1,4,5,2),(3,0,2,5),(4,3,5)],'marmol'); b.box((0,-.052,.152),(.160,.050,.010),'marmol')
        b.cyl((0,.035,.189),.066,.062,.050,'muro',12); [b.box((.063*math.cos(t),.035+.063*math.sin(t),.200),(.008,.016,.026),'ventana',t) for t in(-2.3,-1.57,-.85)]; torno(b,[(.070,.239),(.068,.262),(.056,.288),(.034,.306),(.012,.316),(.006,.336),(.001,.350)],(0,.035,0),'oro',14)
        for q in(-1,1):
            b.box((q*.148,.025,.0),(.076,.104,.235),'muro',0,.95); b.box((q*.148,.025,.235),(.086,.114,.012),'marmol'); b.cyl((q*.148,.025,.247),.060,.002,.110,'rojo',4); bandera_m(b,q*.148,.025,.345,.070,.055); [b.box((q*.148,-.028,z),(.020,.006,.030),'ventana') for z in(.070,.140)]; paño(b,q*.100,-.044,.160,.024,.070,'telaC')
        b.box((0,-.042,.030),(.034,.010,.070),'madera'); limpia(); put(b.mesh('m2')); suelta('monumento_2',list(col.objects),.12,46,suelo=0,equipo=True)
    if quiere('flota'):   # la nave de los lobos: casco bajo y largo, remos, vela a listas y cabeza de lobo
        b=B(); w=B(); N_=14; v=[]
        for i in range(N_+1):
            t=i/N_*2-1; a=.088*max(0,1-abs(t)**2.4)**.75+.003; c_=.074+.105*abs(t)**3; q=-.030+.085*abs(t)**3.2; v+=[(t*.34,s_*a*k,z) for s_,k,z in((-1,1,c_),(-1,.90,(c_+q)*.52),(-1,.50,q+.010),(1,0,q),(1,.50,q+.010),(1,.90,(c_+q)*.52),(1,1,c_))]
        b.add(v,[(i*7+j,(i+1)*7+j,(i+1)*7+j+1,i*7+j+1) for i in range(N_) for j in range(6)],'oscura'); D_=[]
        for i in range(2,N_-1): t=i/N_*2-1; a=.080*max(0,1-abs(t)**2.4)**.75; D_+=[(t*.34,-a,.046),(t*.34,a,.046)]
        b.add(D_,[(2*i,2*i+2,2*i+3,2*i+1) for i in range(len(D_)//2-1)],'madera')
        for s_ in(-1,1):   # borda, escudos y remos
            tubo_(b,[((i/N_*2-1)*.34,s_*(.088*max(0,1-abs(i/N_*2-1)**2.4)**.75+.003),.076+.105*abs(i/N_*2-1)**3) for i in range(N_+1)],.0065,'madera',5)
            for k in range(6): x=-.165+k*.062; y=s_*(.090*max(0,1-abs(x/.34)**2.4)**.75+.004); b.cyl((x,y-.004,.064),.023,.023,.008,('oxido','cromo','telaB')[k%3],9,'y'); b.cyl((x,y+s_*.007-.003,.064),.008,.008,.006,'cromo',6,'y'); cil(b,(x+.020,y*.8,.060),(x-.050,y+s_*.115,-.045),.0045,.0045,'madera',4); cil(b,(x-.050,y+s_*.115,-.045),(x-.066,y+s_*.142,-.070),.011,.008,'madera',4)
        tubo_(b,[(.315,0,.150),(.352,0,.195),(.366,0,.245),(.372,0,.285)],lambda u:.024-.006*u,'oscura',7); tubo_(b,[(-.315,0,.150),(-.360,0,.200),(-.372,0,.262),(-.345,0,.306),(-.310,0,.300),(-.306,0,.272)],lambda u:.022-.015*u,'oscura',6)
        w.blob((.372,0,.300),.036,'lobo',(1.05,.95,.90),amp=.25,sub=2,seed=2); w.blob((.412,0,.288),.022,'lobo',(1.35,.80,.72),amp=.12,sub=1,seed=3); b.blob((.441,0,.294),.0075,'num',amp=0,sub=1)
        for s_ in(-1,1): b.add([(.352,s_*.012,.322),(.372,s_*.030,.318),(.350,s_*.034,.310),(.354,s_*.026,.372)],[(0,1,3),(1,2,3),(2,0,3),(0,2,1)],'lobo'); b.blob((.397,s_*.020,.310),.0072,'brasa',amp=0,sub=1); b.add([(.405,s_*.012,.276),(.432,s_*.008,.278),(.420,s_*.010,.260)],[(0,1,2),(0,2,1)],'marfil')
        b.cyl((-.010,0,.040),.011,.008,.440,'madera',7); cil(b,(-.010,-.160,.430),(-.010,.160,.430),.0075,.0075,'madera',6); n=8; v=[]
        for i in range(n+1):
            for j in range(6): u,h=i/n*2-1,j/5; v.append((.000+.062*(1-u*u*.7)*math.sin(math.pi*h)**.8,u*(.152+.012*h),.428-.250*h))
        for k in range(n): b.add(v[k*6:(k+2)*6],[(j,6+j,7+j,j+1) for j in range(5)],'telaB' if k%2 else 'lana')
        b.cyl((-.010,0,.480),.003,.003,.050,'cromo',4); b.add([(-.010,0,.528),(-.010,0,.488),(-.090,.012,.506)],[(0,1,2),(0,2,1)],'negro'); disco(b,.066,0,.300,.0,.0,'negro',4) if False else None
        for y in(-.045,.040): b.box((-.200,y,.046),(.050,.045,.036),'oxido')
        limpia(); put(b.mesh('f')); put(w.mesh('w',True)); suelta('flota',list(col.objects),.10,40)
    for i in(0,1):   # boyas que marcan lo cerca que está la flota
        if quiere('boya'):
            b=B(); b.cyl((0,0,-.075),.052,.060,.085,'oxido',9); b.cyl((0,0,-.030),.0635,.0635,.018,'marfil',9); [cil(b,(.036*math.cos(t),.036*math.sin(t),.010),(.012*math.cos(t),.012*math.sin(t),.110),.0045,.0045,'cromo',4) for t in(0,2.09,4.19)]; b.cyl((0,0,.108),.020,.020,.030,'brasa' if i else 'oscura',8); b.cyl((0,0,.138),.026,.003,.020,'oxido',8); sola(f'boya_{i}',b.mesh('boya'),.08,32,None)
    if quiere('tenderete'):   # puesto de lona con el color de quien lo tiene
        b=B(); b.box((0,-.030,.0),(.190,.050,.066),'madera'); b.box((0,-.030,.066),(.206,.064,.008),'corte1'); [b.cyl((x,y,0),.0055,.005,h,'madera',5) for x in(-.100,.100) for y,h in((-.070,.170),(.066,.205))]; n=7
        for k in range(n): x0,x1=-.116+k*.232/n,-.116+(k+1)*.232/n; b.add([(x0,.084,.212),(x1,.084,.212),(x1,-.088,.168),(x0,-.088,.168),(x0,-.090,.144),((x0+x1)/2,-.090,.134),(x1,-.090,.144)],[(0,3,2,1),(3,4,5,6,2)],'vrojo' if k%2==0 else 'lana')
        b.cyl((-.070,-.030,.074),.013,.013,.040,'telaD',8,'x'); b.cyl((-.064,-.012,.082),.011,.011,.036,'telaA',8,'x'); [b.cyl((.000+k*.004,-.032,.074+k*.006),.014,.014,.006,'oro',9) for k in range(3)]; [b.box((.058,-.030+.004*k,.074+k*.008),(.040,.030,.007),'marfil',.2*k) for k in range(3)]
        b.blob((-.062,.040,.022),.034,'cuerda',(1,1,1.0),amp=.25,sub=1); b.box((.050,.040,.0),(.060,.055,.048),'madera',.2); [b.blob((.036+.018*k,.040,.052),.013,'telaC',amp=.2,sub=1,seed=k) for k in range(3)]
        b.cyl((.100,.066,.205),.0035,.003,.110,'cromo',5); b.add([(.103,.066,.312),(.103,.066,.268),(.176,.072,.290)],[(0,1,2),(0,2,1)],'vrojo'); sola('tenderete',b.mesh('tenderete'),.10,40,0,True)
    # Dados: el rojo, que abre las puertas, y el de sucesos, con tres lobos y tres puertas de color
    def caras_dado(b,dibuja):
        C_={1:((0,0,1),(1,0,0),(0,1,0)),6:((0,0,-1),(1,0,0),(0,-1,0)),2:((0,-1,0),(1,0,0),(0,0,1)),5:((0,1,0),(-1,0,0),(0,0,1)),3:((1,0,0),(0,1,0),(0,0,1)),4:((-1,0,0),(0,-1,0),(0,0,1))}
        for n,(z,x,y) in C_.items(): z,x,y=Vector(z),Vector(x),Vector(y); dibuja(n,lambda P,m,alto=.0045:b.add([tuple(z*(.5+alto)+x*u+y*v) for u,v in P],[tuple(range(len(P)))],m))
    if quiere('dado_rojo'):
        q=dado_l(); [o.data.materials.__setitem__(i,M[{'dado':'dadoR','num':'marfil','numr':'marfil'}[m.name]]) for o in q for i,m in enumerate(o.data.materials)]; suelta('dado_rojo',q,.25,40,suelo=-.5,ao_min=.35)
    if quiere('dado_suceso'):
        q=dado_l()[:1]; [bpy.data.objects.remove(o) for o in list(col.objects) if o not in q]; b=B()
        def dibuja(n,cara_):
            if n in(1,3,5):   # lobo de frente
                L_=[(-.27,.33),(-.12,.17),(0,.20),(.12,.17),(.27,.33),(.26,.04),(.14,-.12),(.075,-.31),(-.075,-.31),(-.14,-.12),(-.26,.04)]
                for i in range(len(L_)): cara_([(0,0),L_[(i+1)%11],L_[i]],'num')
                for s_ in(-1,1): cara_([(s_*.055,.015),(s_*.150,.075),(s_*.135,.000)][::s_],'numr',.009)
                cara_([(-.045,-.245),(.045,-.245),(0,-.300)][::-1],'marfil',.009)
            else:
                m=PISTA[(2,4,6).index(n)]; R4=lambda a,c,d,e:[(a,d),(c,d),(c,e),(a,e)]
                for P in(R4(-.28,-.13,-.30,.14),R4(.13,.28,-.30,.14),R4(-.28,.28,.14,.24),R4(-.28,-.16,.24,.34),R4(-.06,.06,.24,.34),R4(.16,.28,.24,.34),[(-.13,.02),(-.09,.10),(-.13,.14)],[(-.09,.10),(0,.135),(0,.14),(-.13,.14)],[(.09,.10),(.13,.02),(.13,.14)],[(0,.135),(.09,.10),(.13,.14),(0,.14)]): cara_(P,m)
        caras_dado(b,dibuja); q.append(put(b.mesh('dib'))); suelta('dado_suceso',q,.25,40,suelo=-.5,ao_min=.35)
    if quiere('muelle_guardia'):   # muelle de mi isla para los guardias y las murallas
        limpia(); g_=random.Random(5); b=B(); tablas(b,-.70,.70,-.62,.66,.080,g_); b.box((.060,.02,.074),(.040,1.24,.022),'rojo'); b.cyl((-.600,.560,.080),.050,.050,.105,'oxido',10); b.cyl((-.600,.560,.185),.042,.042,.004,'madera',10); [cil(b,(-.700+.0*k,.10+.13*k,.080),(-.640,.10+.13*k,.52),.010,.008,'madera',6) for k in range(3)]; [cil(b,(-.640,.10+.13*k,.52),(-.634,.10+.13*k,.58),.018,.002,'cromo',6) for k in range(3)]
        put(b.mesh('mg')); suelta('muelle_guardia',list(col.objects),.20,40,equipo=True)
    if quiere('balsa_mazos'):   # la balsa de los dados con sitio para tres mazos
        limpia(); b=B(); R0=.80; n=13; g_=random.Random(3)
        for i in range(n): x=-R0+(i+.5)*2*R0/n; L_=2*math.sqrt(max(.02,R0*R0-x*x))*.97; b.box((x,0,.020+g_.uniform(-.003,.003)),(2*R0/n*.93,L_,.030),'madera')
        for y in(-.42,.42): b.box((0,y,-.012),(1.38,.08,.030),'tronco')
        tubo_(b,[(R0*.985*math.cos(2*math.pi*i/40),R0*.985*math.sin(2*math.pi*i/40),.066) for i in range(40)],.036,'cuerda',7,True)
        for k in range(6): a=.52+k*math.pi/3; b.cyl((.90*math.cos(a),.90*math.sin(a),-.12),.080,.080,.20,'oxido',10); b.cyl((.90*math.cos(a),.90*math.sin(a),.080),.066,.066,.003,'madera',10)
        w_,h_,cy=.330,.465,-.295
        for q,m in((-1,'esmT'),(0,'esmL'),(1,'esmC')):
            x=q*.372; b.box((x,cy,.048),(w_,h_,.008),'oscura')
            for s_ in(-1,1): b.box((x+s_*(w_/2+.007),cy,.044),(.016,h_+.030,.034),m); b.box((x,cy+s_*(h_/2+.007),.044),(w_,.016,.034),m)
        put(b.mesh('balsa')); suelta('balsa_mazos',list(col.objects),.10,40)
    # Reversos en relieve de las tres clases de cartas de ciudad
    def dorso_m(k):
        esm=('esmT','esmL','esmC')[k]; R=lambda d,n=2: rr(d,1.,1.4,.11,n,0,.70); b=B(); P=R(0); lazos(b,[(P,.022),(P,-.016),(R(.025),-.030),(R(.085),-.030),(R(.10),-.012)],'oro'); lazos(b,[(P[::-1],.022)],'oscura',True); lazos(b,[(R(.098),-.008),(R(.100),-.013)],esm,True)
        if k==0:   # rueda dentada
            G=[]; n=10
            for i in range(n): t=2*math.pi*i/n; G+=[(.235*math.cos(t+q),.70+.235*math.sin(t+q)) if j in(0,3) else (.300*math.cos(t+q),.70+.300*math.sin(t+q)) for j,q in enumerate((-.20,-.13,.13,.20))]
            lazos(b,[(G,-.010),(G,-.050),([(x*.46,.70+(z-.70)*.46) for x,z in G],-.050),([(x*.44,.70+(z-.70)*.44) for x,z in G],-.012)],'oro')
        elif k==1:   # ovillo
            elip_(b,(0,-.030,.70),(.235,.060,.235),'lana',0,2); [tubo_(b,[(.236*math.cos(t)*math.cos(a)-.10*math.sin(t)*math.sin(a),-.032-.062*abs(math.cos(t*.5)),.70+.236*math.cos(t)*math.sin(a)+.10*math.sin(t)*math.cos(a)) for t in[math.pi*j/7 for j in range(8)]],.013,'cuerda',4) for a in(.4,1.45,2.5)]; tubo_(b,[(.16,-.03,.52),(.24,-.03,.44),(.18,-.03,.38),(.05,-.03,.40)],.013,'lana',4)
        else:   # corona
            G=[(-.25,.56),(.25,.56),(.30,.88),(.14,.74),(0,.94),(-.14,.74),(-.30,.88)]; lazos(b,[(G,-.010),(G,-.045),([(x*.93,.70+(z-.70)*.93) for x,z in G],-.055)],'oro',True); [b.blob((x,-.050,z+.012),.030,'oro',amp=0,sub=1) for x,z in((.30,.88),(0,.94),(-.30,.88))]; [b.blob((x,-.060,.62),.028,m,(1,.6,1),amp=0,sub=1) for x,m in((-.14,'telaA'),(0,'rojo_') if False else (0,'telaB'),(.14,'telaD'))]
        return b.mesh('dorso')
    for k in range(3):
        if quiere('dorso_c'): limpia(); put(dorso_m(k)); suelta(f'dorso_c{k}',list(col.objects),.10,36,ao_min=.35)

if GRUPO=='caminos': exec(open('amplia_caminos.py').read())
if GRUPO=='rumbo': exec(open('amplia_rumbo.py').read())
if GRUPO=='puerto': exec(open('amplia_puerto.py').read())

# ---------- salida ----------
os.makedirs(SAL_,exist_ok=True); ins={}
while len(BUF)%4: BUF.append(0)
for k,L in INST.items():
    if k not in MODS: continue
    a=np.array(L,float).reshape(-1,6); q=np.zeros((len(a),6),'<i2')
    if len(a): q[:,0]=a[:,0]; q[:,1:4]=np.round(a[:,1:4]*8192); q[:,4]=np.round(a[:,4]%6.28318*5000); q[:,5]=np.round(a[:,5]*8192)
    ins[k]=[len(BUF),len(a),8192]; BUF.extend(q.tobytes())
f3=lambda v:[round(float(x),4) for x in v]
MAT=[dict(n=m,c1=f3(REG[m]['c1']),c2=f3(REG[m]['c2']),e=round(REG[m]['scale'],3),r=f3(REG[m]['rough']),b=REG[m]['bump'],be=REG[m]['bscale'],m=REG[m]['metal'],t=REG[m]['trans'],em=f3([x*REG[m]['es'] for x in REG[m]['emit']]),q=REG[m]['coat']) for m in NMAT]
json.dump(dict(materiales=MAT,modelos=MODS,instancias=ins),open(f'{SAL_}/{GRUPO}.json','w'),separators=(',',':')); open(f'{SAL_}/{GRUPO}.txt','wb').write(__import__('base64').b64encode(bytes(BUF)))
print(GRUPO,len(BUF)//1024,'KB',sum(m['i'][1]//3 for m in MODS.values()),'triangulos',round(time.time()-t0),'s')
