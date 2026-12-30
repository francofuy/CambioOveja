# Modelos de «Caminos y mareas»: losas, ríos, puentes, mulas, mastines, lobos, carros y fichas. Lo ejecuta amplia.py con GRUPO=caminos
nm('sal',(.70,.70,.68),(.93,.93,.90),9,rough=(.35,.70),bump=.5,bscale=50); nm('junco',(.20,.25,.07),(.40,.43,.14),10,rough=(.6,.9),bump=.4,bscale=40,trans=.3,ao=False); nm('limo',(.055,.075,.030),(.135,.150,.065),6,rough=(.35,.85),bump=.6,bscale=24)
nm('pelaje',(.30,.17,.08),(.52,.33,.17),9,rough=(.7,.95),bump=.6,bscale=46); nm('mulo',(.13,.09,.070),(.26,.19,.145),9,rough=(.7,.95),bump=.6,bscale=46); nm('lobo',(.050,.055,.066),(.115,.120,.135),9,rough=(.7,.95),bump=.7,bscale=46); nm('queso',(.72,.45,.09),(.90,.64,.20),8,rough=(.45,.70),bump=.3,bscale=30)
nm('plata',(.42,.47,.50),(.72,.76,.78),12,rough=(.16,.40),metal=.5,bump=.4,bscale=70); nm('doblon',(.72,.42,.07),(.98,.70,.20),10,rough=(.22,.46),metal=.35,bump=.25,bscale=40); nm('telaD',(.27,.050,.19),(.42,.12,.31),6,rough=(.8,1.),bump=.4,bscale=60,trans=.3,ao=False); nm('paja',(.42,.29,.09),(.62,.46,.18),14,rough=(.7,.95),bump=.9,bscale=60)
H2=math.pi/2; HJ=B()
def doble(V,F,m,q=None,e=.0014):   # hoja fina con dos caras algo separadas: así no se pelean por el mismo sitio
    N=[Vector((0,0,0)) for _ in V]
    for f in F: a,c,d=(Vector(V[i]) for i in f[:3]); k=(c-a).cross(d-a); [N[i].__iadd__(k) for i in f]
    N=[k.normalized()*e if k.length>1e-9 else k for k in N]; q=HJ if q is None else q; q.add([tuple(Vector(v)+k) for v,k in zip(V,N)],F,m); q.add([tuple(Vector(v)-k) for v,k in zip(V,N)],[tuple(f)[::-1] for f in F],m)
def finas():   # las hojas acumuladas, con sus normales tal como se dibujaron
    global HJ
    if not HJ.f: return []
    me=HJ.mesh('hojas'); me['ok']=1; HJ=B(); return [me]
def juncos(b,x,y,z,n,seed,h=.13,r=.045):   # mata de juncos, alguno con espadaña
    g=random.Random(seed)
    for k in range(n):
        a=g.random()*6.28; q=r*math.sqrt(g.random()); X,Y=x+q*math.cos(a),y+q*math.sin(a); H=h*g.uniform(.65,1.15); dx,dy=g.uniform(-.022,.022),g.uniform(-.022,.022); w=.0046
        b.add([(X-w,Y,z-.02),(X+w,Y,z-.02),(X,Y+w*1.3,z-.02),(X+dx,Y+dy,z+H)],[(0,1,3),(1,2,3),(2,0,3)],'junco')
        if k%4==0: b.cyl((X+dx*.8,Y+dy*.8,z+H*.70),.0078,.0078,.036,'corte2',5)
def charco(b,x,y,z,r,seed,m='rio',n=18):   # lámina de agua de borde irregular
    g=random.Random(seed); f=[g.random()*6 for _ in range(3)]; R=lambda a:r*(1+.13*math.sin(2*a+f[0])+.09*math.sin(3*a+f[1])+.05*math.sin(5*a+f[2])); P=[(x,y,z+.002)]+[(x+k*R(2*math.pi*i/n)*math.cos(2*math.pi*i/n),y+k*R(2*math.pi*i/n)*math.sin(2*math.pi*i/n),z) for k in(.55,1) for i in range(n)]
    b.add(P,[(0,1+i,1+(i+1)%n) for i in range(n)]+[(1+i,1+n+i,1+n+(i+1)%n,1+(i+1)%n) for i in range(n)],m)
def pez_(b,x,y,z,s=1,g=0,m='plata',lado=0):   # pez; lado=1, tumbado
    q=B(); sq=(1.75,.62,.88) if not lado else (1.75,.90,.42); q.blob((0,0,0),.034,m,sq,amp=0,sub=2); T=[(-.050,0,.002),(-.088,.026 if lado else 0,.030 if not lado else .003),(-.076,0,.002),(-.088,-.026 if lado else 0,-.030 if not lado else .003)]; q.add([(p[0],p[1]+d,p[2]+(d if lado else 0)) for d in(-.003,.003) for p in T],[(0,1,2),(0,2,3),(4,6,5),(4,7,6)],m)
    for s_ in((1,) if lado else (-1,1)): q.blob((.040,0 if lado else s_*.016,.013 if lado else .006),.0058,'num',amp=0,sub=1)
    q.add([(.012,0,.026 if not lado else .010),(-.020,0 if not lado else .034,.044 if not lado else .006),(-.024,0,.024 if not lado else .008)],[(0,1,2),(0,2,1)],'telaA'); mete(b,q,x,y,z,s,g)
def bote_(b,x,y,z,s=1,g=0,m='madera'):   # bote de remos
    q=B(); n=8; v=[]
    for i in range(n+1): t=i/n*2-1; a=.050*max(0,1-abs(t)**2.2)**.8+.003; h=.040+.016*t*t; v+=[(t*.115,-a,h),(t*.115,-a*.62,.004+.012*t*t),(t*.115,a*.62,.004+.012*t*t),(t*.115,a,h)]
    q.add(v,[(i*4+j,(i+1)*4+j,(i+1)*4+j+1,i*4+j+1) for i in range(n) for j in range(3)],m); q.add(v,[(i*4+j+1,(i+1)*4+j+1,(i+1)*4+j,i*4+j) for i in range(n) for j in range(3)],'oscura')
    for X in(-.045,.020): q.box((X,0,.030),(.020,.092,.006),'corte1')
    cil(q,(-.010,-.090,.044),(.018,.030,.046),.004,.004,'corte1',5); mete(b,q,x,y,z,s,g)
def cono_sal(b,x,y,z,r,h,seed): b.cyl((x,y,z-.01),r,r*.62,h*.45,'sal',11); b.blob((x,y,z+h*.44),r*.60,'sal',(1,1,.95),amp=.22,sub=1,seed=seed)
def farolillo(b,x,y,z,h,s=1): b.cyl((x,y,z),.006*s,.005*s,h,'madera',5); b.cyl((x,y,z+h),.016*s,.016*s,.026*s,'ventana',6); b.cyl((x,y,z+h+.026*s),.021*s,.003*s,.014*s,'oxido',6)
def pinta_losa(m,hf,N=24): limpia(); return tile(m,hf,m,0,0,N=N)
def hojas(hz,L): return [(k,x,y,hz(x,y)-.004,a,s) for k,x,y,a,s in L]

# ---------- losas ----------
if quiere('losa_lago'):   # la laguna: bote, embarcadero, patos y un letrero con sus cuatro números
    rl=lambda a:.505+.055*math.sin(2*a+.5)+.045*math.sin(3*a+1.7)-.115*math.exp(-(((a+H2+math.pi)%(2*math.pi)-math.pi)/.62)**2); dl=lambda x,y:math.hypot(x,y)/rl(math.atan2(y,x)); en=lambda x,y:sst(1.16,.80,dl(x,y))
    o,hz=pinta_losa('pasto',lambda X,Y,x,y,d:(.020+.050*fbm(X+3,Y+8,1.8,3))*(1-en(x,y))-.175*en(x,y),26); b=B(); n=40; P=[(0,0,.0685)]+[(k*rl(a)*1.07*math.cos(a),k*rl(a)*1.07*math.sin(a),.067) for k in(.35,.7,1) for a in[2*math.pi*i/n for i in range(n)]]
    b.add(P,[(0,1+i,1+(i+1)%n) for i in range(n)]+[(1+r*n+i,1+(r+1)*n+i,1+(r+1)*n+(i+1)%n,1+r*n+(i+1)%n) for r in range(2) for i in range(n)],'rio')
    for k in range(6): t=k/5; b.box((.42-.20*t,-.36+.22*t,.098),(.066,.105,.012),'madera',-.83+H2)   # embarcadero
    for t,s_ in((.05,1),(.05,-1),(.95,1),(.95,-1)): b.cyl((.42-.20*t+s_*.036,-.36+.22*t+s_*.034,-.05),.010,.009,.185,'madera',6)
    bote_(b,.08,.02,.060,1.25,2.5,'oxido')
    for x,y,a in((-.20,.16,.5),(-.29,.07,2.1),(-.10,.27,-1)):   # patos
        q=B(); q.blob((0,0,.014),.021,'lana',(1.45,.95,.80),amp=.1,sub=1); q.blob((.026,0,.040),.0125,'lana',amp=0,sub=1); q.blob((.040,0,.037),.006,'queso',(1.4,.9,.5),amp=0,sub=1); q.add([(-.024,0,.014),(-.046,.008,.032),(-.046,-.008,.032)],[(0,1,2),(0,2,1)],'lana'); mete(b,q,x,y,.066,1,a)
    g=random.Random(4)
    for k in range(9): a=-.35+k*.74; r=rl(a)*g.uniform(.96,1.06); -1.95<((a+math.pi)%(2*math.pi)-math.pi)<-1.0 or juncos(b,r*math.cos(a),r*math.sin(a),.070,g.randint(7,12),k,.15)
    for k in range(9): a=g.uniform(1.2,3.6); r=rl(a)*g.uniform(.60,.86); x,y=r*math.cos(a),r*math.sin(a); b.cyl((x,y,.069),.026,.026,.004,'hoja2',7); k%3==0 and b.blob((x,y,.080),.011,'telaD',(1,1,.8),amp=.5,sub=1,seed=k)
    for k in range(16): a=g.random()*6.28; r=rl(a)*g.uniform(1.0,1.12); b.blob((r*math.cos(a),r*math.sin(a),.074),g.uniform(.012,.030),'piedra',(1,1,.7),amp=.5,sub=1,seed=k)
    for s_ in(-1,1): b.cyl((s_*.25,-.625,.05),.011,.010,.135,'madera',6)
    put(b.mesh('lago')); t=B(); t.box((0,0,-.010),(.60,.150,.018),'oscura'); t.box((0,.076,-.012),(.62,.012,.026),'madera'); t.box((0,-.076,-.012),(.62,.012,.026),'madera'); put(t.mesh('tabla'),(0,-.625,.165),rx=.66)
    for s_,x in(('2',-.225),('3',-.105),('11',.040),('12',.205)): o_=numero(s_,x,0,0,.125,'marfil'); o_.rotation_euler=(.66,0,0); o_.location=(x,-.625-.012*math.sin(.66),.165+.012*math.cos(.66))
    L=hojas(hz,[(3,-.58,.36,0,1.2),(4,-.62,.02,1,1.05),(3,.60,.20,2,1.15),(0,.44,.56,1,1.1),(0,.30,.66,2,1.25),(1,.16,.72,0,1.0),(4,-.34,.62,3,1.1),(3,-.62,-.28,4,.95),(0,.64,-.14,5,.9)]); fin_losa('losa_lago_0',hz,L,ficha=False)
if quiere('losa_marisma'):   # donde el río llega al mar: barro, charcos y juncos
    CH=[(-.36,.32,.155),(.35,.38,.165),(.47,-.17,.130),(-.47,-.20,.145),(.05,-.57,.135),(-.02,.66,.115)]; hueco=lambda x,y:max(sst(r*1.45,r*.70,math.hypot(x-a,y-c)) for a,c,r in CH)
    o,hz=pinta_losa('limo',lambda X,Y,x,y,d:-.004+.050*fbm(X+1,Y+4,2.4,4)*(1-hueco(x,y))-.085*hueco(x,y),26); b=B(); g=random.Random(8)
    for k,(x,y,r) in enumerate(CH):
        charco(b,x,y,.072,r*1.22,k)
        for i in range(3): a=g.random()*6.28; juncos(b,x+r*1.12*math.cos(a),y+r*1.12*math.sin(a),.078,g.randint(8,13),k*5+i,g.uniform(.12,.19),.055)
        for i in range(3): a=g.random()*6.28; q=r*g.uniform(.2,.7); b.cyl((x+q*math.cos(a),y+q*math.sin(a),.074),.022,.022,.004,'hoja2',7)
    for k in range(26): x,y=g.uniform(-.75,.75),g.uniform(-.8,.8); hexd(x,y)<.86 and hueco(x,y)<.2 and b.blob((x,y,hz(x,y)),g.uniform(.02,.05),('hoja2','junco')[k%2],(1.2,1.2,.6),amp=.6,sub=1,seed=k)
    q=B(); q.blob((0,0,.112),.030,'lana',(1.55,.80,.85),amp=.1,sub=1); q.blob((-.030,0,.110),.020,'plata',(1.6,.7,.7),amp=.1,sub=1); [q.cyl((s_*.004+.004,s_*.010,0),.0030,.0030,.092,'queso',4) for s_ in(-1,1)]; tubo_(q,[(.034,0,.120),(.060,0,.140),(.050,0,.172),(.056,0,.200),(.070,0,.212)],.0085,'lana',5); q.blob((.074,0,.214),.0130,'lana',(1.3,.9,.9),amp=0,sub=1); cil(q,(.084,0,.213),(.128,0,.200),.0048,.0010,'queso',5); q.add([(.062,0,.222),(.030,.003,.226),(.050,0,.214)],[(0,1,2),(0,2,1)],'negro')
    mete(b,q,-.30,.24,.070,1.25,-.6); mete(b,q,.52,.30,.072,1.05,2.6); put(b.mesh('marisma')); fin_losa('losa_marisma_0',hz,hojas(hz,[(4,.62,.10,0,.9),(3,-.62,.14,1,1.0),(4,-.20,.60,2,.95),(3,.24,-.34,3,.8)]),ficha=False)
if quiere('losa_salina'):   # la salina: balsas de evaporación, montones de sal y molino de agua
    BAL=[(-.42,-.04,.24,.20),(-.15,-.04,.24,.20),(-.42,-.28,.24,.20),(-.15,-.28,.24,.20),(.15,-.40,.26,.18),(.44,.36,.22,.20),(.18,.36,.22,.20)]; bal=lambda x,y:max(sst(.012,-.018,max(abs(x-a)-w/2,abs(y-c)-h/2)) for a,c,w,h in BAL)
    o,hz=pinta_losa('patio',lambda X,Y,x,y,d:.014*fbm(X+2,Y+6,2.2,3)-.030*bal(x,y),30); b=B(); g=random.Random(6)
    for k,(x,y,w,h) in enumerate(BAL):
        seca=k in(1,5); b.box((x,y,.050),(w-.012,h-.012,.030 if seca else .026),'sal' if seca else 'rio')
        for s_ in(-1,1): b.box((x+s_*(w/2+.004),y,.075),(.020,h+.028,.036),'sal',0,.8); b.box((x,y+s_*(h/2+.004),.075),(w+.010,.020,.036),'sal',0,.8)
        if not seca: [b.blob((x+g.uniform(-w,w)*.38,y+g.uniform(-h,h)*.38,.077),g.uniform(.008,.016),'sal',(1.3,1.3,.4),amp=.4,sub=1,seed=i+k*9) for i in range(5)]
    for k,(x,y,r,h) in enumerate(((.42,-.10,.125,.17),(.60,.04,.085,.11),(.30,.08,.080,.10),(.52,-.27,.075,.095),(-.15,.50,.085,.11),(-.02,.60,.060,.08),(-.16,-.04,.050,.055),(.45,.36,.045,.05))): cono_sal(b,x,y,hz(x,y),r,h,k)
    x,y=-.40,.40; z=hz(x,y)   # molino que sube el agua
    b.cyl((x,y,z-.03),.115,.108,.05,'piedra',12); b.cyl((x,y,z+.02),.090,.066,.235,'muro',12); b.cyl((x,y,z+.255),.084,.004,.095,'telaA',12); b.box((x,y-.088,z+.02),(.040,.014,.074),'madera'); b.box((x+.030,y-.076,z+.150),(.022,.010,.026),'ventana')
    q=B(); h_=B(); q.cyl((0,-.020,0),.016,.016,.040,'oscura',8,'y')
    for k in range(4):
        a=k*H2+.42; C,S=math.cos(a),math.sin(a); R_=lambda u,w:(u*C-w*S,-.016,u*S+w*C); doble([R_(.015,-.004),R_(.195,-.004),R_(.195,.004),R_(.015,.004)],[(0,1,2,3)],'madera',h_); doble([(p[0],p[1]-.004,p[2]) for p in(R_(.045,.004),R_(.190,.004),R_(.190,.052),R_(.045,.044))],[(0,1,2,3)],'lana',h_)
    mete(b,q,x,y-.085,z+.232,1.05); mete(HJ,h_,x,y-.085,z+.232,1.05); q=B(); q.box((0,0,.030),(.115,.070,.030),'madera',0,1.12); q.blob((0,0,.062),.034,'sal',(1.35,.85,.70),amp=.2,sub=1); [q.cyl((0,s_*.044-.005,.028),.028,.028,.010,'oscura',10,'y') for s_ in(-1,1)]; [cil(q,(.055,s_*.026,.040),(.140,s_*.026,.030),.0050,.0045,'madera',5) for s_ in(-1,1)]
    mete(b,q,.20,-.16,hz(.20,-.16),1.15,.6); mete(b,q,.00,.18,hz(0,.18),1.0,2.6); [farolillo(b,x,y,hz(x,y),.12) for x,y in((-.005,-.52),(.62,-.22),(-.64,.14))]
    for x,y,a in((.33,.20,.5),(.36,.24,.9)): cil(b,(x,y,hz(x,y)),(x+.10*math.cos(a),y+.10*math.sin(a),hz(x,y)+.115),.0045,.004,'corte1',5)
    put(b.mesh('salina')); [put(x) for x in finas()]; fin_losa('losa_salina_0',hz,hojas(hz,[(4,-.64,-.12,0,.7),(3,-.05,.76,1,.75)]),ficha=False)
if quiere('losa_fortin'):   # el fortín de los mastines: cerca de troncos, casetas, torre con campana y hoguera
    alt=lambda x,y:sst(.60,.44,math.hypot(x,y)); o,hz=pinta_losa('pasto',lambda X,Y,x,y,d:.035*fbm(X+7,Y+2,2.0,3)*(1-alt(x,y))+.130*alt(x,y)+.012*fbm(X,Y,6,2),26); b=B(); g=random.Random(9); n=34
    for k in range(n):
        a=2*math.pi*k/n+.05; puerta=any(abs((a-p+math.pi)%(2*math.pi)-math.pi)<.20 for p in(-H2,math.pi/6,5*math.pi/6))
        if puerta: continue
        x,y=.445*math.cos(a),.445*math.sin(a); h=.150+g.uniform(-.012,.020); b.cyl((x,y,hz(x,y)-.03),.036,.033,h+.03,'tronco',7); b.cyl((x,y,hz(x,y)+h),.033,.002,.050,'corte1',7)
    for p in(-H2,math.pi/6,5*math.pi/6):   # tres portones abiertos con farol
        for s_ in(-1,1): a=p+s_*.215; x,y=.445*math.cos(a),.445*math.sin(a); b.cyl((x,y,hz(x,y)-.03),.040,.036,.25,'tronco',8); b.cyl((x,y,hz(x,y)+.22),.024,.024,.030,'ventana',7); b.cyl((x,y,hz(x,y)+.25),.034,.003,.022,'oxido',7)
        for r in(.56,.68,.79): x,y=r*math.cos(p),r*math.sin(p); b.box((x,y,hz(x,y)-.012),(.085,.120,.018),'adoquin',p)
    z=hz(0,.10); b.box((0,.12,z-.02),(.200,.200,.05),'piedra'); b.box((0,.12,z+.03),(.165,.165,.215),'piedra',0,.90); b.box((0,.12,z+.245),(.200,.200,.018),'madera'); [b.box((s_*.078,.12+r*.078,z+.263),(.018,.018,.085),'madera') for s_ in(-1,1) for r in(-1,1)]
    b.cyl((0,.12,z+.285),.036,.018,.040,'oro',10); b.cyl((0,.12,z+.325),.018,.004,.014,'oro',10); b.cyl((0,.12,z+.346),.155,.004,.095,'telaB',4); b.blob((0,.12,z+.446),.011,'oro',amp=0,sub=1); b.box((0,.034,z+.03),(.048,.014,.085),'oscura'); b.box((0,.040,z+.150),(.026,.010,.034),'ventana')
    for x,y,a in((-.255,.12,.5),(.255,.12,-.5),(-.235,-.13,1.0),(.235,-.13,-1.0)):   # casetas
        q=B(); q.box((0,0,0),(.110,.115,.070),'madera'); q.add([(-.055,-.0575,.070),(.055,-.0575,.070),(0,-.0575,.118),(-.055,.0575,.070),(.055,.0575,.070),(0,.0575,.118)],[(0,1,2),(4,3,5)],'madera'); h_=B(); [doble([(s_*.068,-.072,.058),(s_*.068,.072,.058),(0,.072,.128),(0,-.072,.128)],[(0,1,2,3)],'telaA',h_,.003) for s_ in(-1,1)]; mete(HJ,h_,x,y,hz(x,y)-.006,1.0,a); q.cyl((0,-.0590,.026),.024,.024,.004,'negro',10,'y'); q.box((0,-.0600,0),(.048,.004,.028),'negro'); mete(b,q,x,y,hz(x,y)-.006,1.0,a)
    z=hz(0,-.17); [b.blob((.055*math.cos(k*.9),-.17+.055*math.sin(k*.9),z),.018,'piedra',(1,1,.8),amp=.4,sub=1,seed=k) for k in range(7)]; [cil(b,(.032*math.cos(k*2.1),-.17+.032*math.sin(k*2.1),z),(0,-.17,z+.062),.010,.007,'tronco',5) for k in range(3)]; b.blob((0,-.17,z+.024),.026,'brasa',(1,1,1.25),amp=.6,sub=1)
    [b.blob((.10+.022*k,-.215+.012*(k%2),hz(.1,-.215)+.006),.010,'marfil',(1.8,.6,.6),amp=.1,sub=1) for k in range(3)]; b.cyl((-.105,-.215,hz(-.1,-.215)),.030,.036,.018,'oxido',9); b.cyl((-.105,-.215,hz(-.1,-.215)+.014),.031,.031,.003,'rio',9)
    put(b.mesh('fortin')); [put(x) for x in finas()]; fin_losa('losa_fortin_0',hz,hojas(hz,[(0,-.60,.34,0,1.1),(1,-.66,.10,1,.95),(0,.62,.32,2,1.05),(3,.66,-.12,3,.95),(0,-.16,.72,4,1.0),(1,.12,.74,5,1.15),(4,-.62,-.24,0,.9),(3,.34,-.62,1,.75),(4,-.36,-.62,2,.8)]),ficha=False)
# Lugares de encargo: plaza en el centro, sendas hacia las esquinas (aparte) y el edificio en el lado +x
def lugar(n,f,L,N=24):
    o,hz=pinta_losa('pasto',lambda X,Y,x,y,d:.016*fbm(X+len(n),Y+3,2.4,3)*sst(.18,.36,math.hypot(x,y)),N); b=B(); g=random.Random(len(n)*3)
    for r,m in((.215,'piedra'),(.196,'adoquin')): b.cyl((0,0,.070),r,r,.044 if m=='piedra' else .050,m,20)
    for k in range(14): a=k*.449; b.box((.115*math.cos(a),.115*math.sin(a),.119),(.040,.026,.0035),'piedra',a)
    f(b,hz,g); put(b.mesh(n)); [put(x) for x in finas()]; fin_losa(f'losa_{n}_0',hz,hojas(hz,L),ficha=False)
def f_feria(b,hz,g):   # carpa a listas, dos puestos y farolillos
    x,y=.55,0; z=hz(x,y)-.01; n=14; R_=.215; b.cyl((x,y,z),R_+.02,R_+.02,.018,'patio',18)
    for i in range(n):
        a0,a1=2*math.pi*i/n,2*math.pi*(i+1)/n; m='telaB' if i%2 else 'lana'; p=lambda r,a,h:(x+r*math.cos(a),y+r*math.sin(a),z+h)
        b.add([p(R_*.93,a0,.015),p(R_*.93,a1,.015),p(R_,a1,.130),p(R_,a0,.130)],[(0,1,2,3)],m); b.add([p(R_*1.10,a0,.128),p(R_*1.10,a1,.128),p(R_*.46,a1,.245),p(R_*.46,a0,.245)],[(0,1,2,3)],m); b.add([p(R_*.46,a0,.245),p(R_*.46,a1,.245),p(.004,a0,.360)],[(0,1,2)],m); b.add([p(R_*1.10,a0,.128),p(R_*1.10,a1,.128),p(R_*1.09,(a0+a1)/2,.096)],[(0,2,1)],m)
    b.cyl((x,y,z+.345),.006,.005,.095,'madera',5); doble([(x,y,z+.440),(x,y,z+.390),(x+.085,y+.012,z+.415)],[(0,1,2)],'telaC'); b.box((x-R_*.95,y,z+.014),(.014,.082,.098),'oscura')
    for X,Y,a,m in((.34,.38,2.2,'telaA'),(.34,-.38,.95,'telaC')):   # puestos
        q=B(); q.box((0,0,0),(.130,.052,.050),'madera'); [q.cyl((s_*.062,r*.034,0),.005,.005,.112+.018*(r>0),'madera',4) for s_ in(-1,1) for r in(-1,1)]; h_=B(); [doble([(-.078+k*.0312,-.058,.102),(-.078+(k+1)*.0312,-.058,.102),(-.078+(k+1)*.0312,.050,.134),(-.078+k*.0312,.050,.134)],[(0,1,2,3)],m if k%2 else 'lana',h_,.002) for k in range(5)]; mete(HJ,h_,X,Y,hz(X,Y),1.05,a); [q.blob((-.040+.026*k,0,.056),.013,('telaB','queso','hoja2','oro')[k],amp=.1,sub=1,seed=k) for k in range(4)]; mete(b,q,X,Y,hz(X,Y),1.05,a)
    P=[(.30,.235),(.30,-.235),(.76,.30),(.76,-.30)]
    for X,Y in P: b.cyl((X,Y,hz(X,Y)),.008,.007,.24,'madera',6); b.blob((X,Y,hz(X,Y)+.245),.012,'oro',amp=0,sub=1)
    for A,C in((P[0],P[2]),(P[1],P[3]),(P[0],P[1])):
        Q=[(A[0]+(C[0]-A[0])*t,A[1]+(C[1]-A[1])*t,.335-.20*t*(1-t)) for t in[i/8 for i in range(9)]]; tubo_(b,Q,.0028,'cuerda',4); [b.blob((q_[0],q_[1],q_[2]-.012),.0125,'ventana',amp=0,sub=1) for q_ in Q[1:-1]]
def f_queseria(b,hz,g):   # casa de piedra con un queso en el tejado, ruedas de queso, cántaras y prensa
    x,y=.58,.02; z=hz(x,y)-.02; b.box((x,y,z),(.215,.330,.04),'piedra'); b.box((x,y,z+.035),(.190,.300,.125),'muro'); q=B(); q.add([(-.150,-.095,0),(-.150,.095,0),(-.150,0,.105),(.150,-.095,0),(.150,.095,0),(.150,0,.105)],[(0,2,1),(3,4,5)],'muro'); q.roof((0,0,-.006),(.300,.190),.112,'telaC',.026); mete(b,q,x,y,z+.160,1,H2)
    b.box((x-.097,y-.060,z+.035),(.008,.062,.092),'madera'); [b.box((x-.097,y+t,z+.085),(.008,.040,.040),'ventana') for t in(.035,.105)]; b.box((x+.03,y+.085,z+.17),(.045,.045,.140),'piedra'); b.box((x+.03,y+.085,z+.310),(.030,.030,.006),'brasa')
    rueda_q=lambda X,Y,Z,r,h:(b.cyl((X,Y,Z),r,r,h,'queso',14),b.cyl((X,Y,Z+h*.30),r*1.03,r*1.03,h*.40,'telaB',14))
    b.box((x-.020,y-.155,z+.275),(.012,.012,.050),'madera'); b.cyl((x-.020,y-.185,z+.355),.052,.052,.036,'queso',14,'y'); b.add([(x-.020,y-.1866,z+.355),(x+.026,y-.1866,z+.372),(x+.012,y-.1866,z+.402)],[(0,1,2),(0,2,1)],'oscura')
    for X,Y,k in((.36,-.30,3),(.45,-.36,2),(.33,.40,2),(.43,.42,3)): [rueda_q(X+.004*i,Y,hz(X,Y)+i*.034,.052,.031) for i in range(k)]
    for X,Y in((.40,.26),(.345,.29),(.375,.335)): Z=hz(X,Y); b.cyl((X,Y,Z),.021,.021,.048,'cromo',9); b.cyl((X,Y,Z+.048),.021,.011,.016,'cromo',9); b.cyl((X,Y,Z+.064),.013,.013,.007,'cromo',9)
    X,Y=.37,-.16; Z=hz(X,Y); b.box((X,Y,Z),(.085,.125,.040),'madera'); [b.box((X,Y+s_*.050,Z+.04),(.014,.014,.085),'madera') for s_ in(-1,1)]; b.box((X,Y,Z+.120),(.018,.130,.018),'madera'); b.cyl((X,Y,Z+.04),.034,.034,.028,'queso',12); b.cyl((X,Y,Z+.070),.030,.030,.010,'corte1',12); b.cyl((X,Y,Z+.080),.007,.007,.075,'cromo',6)
    for k in range(6): a=.72+k*.10; X,Y=.70*math.cos(a),.70*math.sin(a); b.cyl((X,Y,hz(X,Y)-.02),.008,.007,.078,'madera',5)
def f_batan(b,hz,g):   # molino de telas con rueda de agua, tinas de color y paños al sol
    x,y=.56,.05; z=hz(x,y)-.02; b.box((x,y,z),(.230,.290,.05),'piedra'); b.box((x,y,z+.045),(.200,.255,.115),'ladrillo'); q=B(); q.add([(-.1275,-.100,0),(-.1275,.100,0),(-.1275,0,.115),(.1275,-.100,0),(.1275,.100,0),(.1275,0,.115)],[(0,2,1),(3,4,5)],'madera'); q.roof((0,0,-.006),(.255,.200),.122,'telaA',.028); mete(b,q,x,y,z+.160,1,H2); b.box((x-.102,y+.055,z+.045),(.008,.060,.090),'madera'); b.box((x-.102,y-.055,z+.085),(.008,.046,.040),'ventana')
    X,Y,Z=x+.02,y+.182,z+.105; R_=.135   # rueda de palas
    for s_ in(0,.050): tubo_(b,[(X+R_*math.cos(2*math.pi*i/16),Y+s_,Z+R_*math.sin(2*math.pi*i/16)) for i in range(16)],.009,'madera',5,True); [cil(b,(X,Y+s_,Z),(X+R_*math.cos(k*math.pi/4),Y+s_,Z+R_*math.sin(k*math.pi/4)),.006,.005,'madera',4) for k in range(8)]
    for k in range(12): a=k*math.pi/6; C,S=math.cos(a),math.sin(a); doble([(X+r*C,Y+w,Z+r*S) for r,w in((.100,-.004),(.156,-.004),(.156,.054),(.100,.054))],[(0,1,2,3)],'corte1',None,.003)
    b.cyl((X,Y-.02,Z),.014,.014,.10,'oscura',7,'y'); charco(b,X,Y+.03,hz(X,Y)+.008,.150,3)
    for X,Y,m in((.35,-.20,'telaD'),(.44,-.29,'telaB'),(.335,-.33,'telaA')): Z=hz(X,Y); b.cyl((X,Y,Z),.052,.060,.060,'madera',12); b.cyl((X,Y,Z+.026),.0605,.0605,.010,'oxido',12); b.cyl((X,Y,Z+.054),.053,.053,.004,m,12)
    for (x0,y0,x1,y1),M_ in(((.28,.36,.44,.56),('telaD','telaC')),((.62,-.22,.50,-.46),('telaA','telaB'))):   # tendales
        for p in((x0,y0),(x1,y1)): b.cyl((p[0],p[1],hz(*p)-.02),.008,.007,.21,'madera',5)
        for k in range(2): t0_,t1_=.08+k*.46,.46+k*.46; P=[(x0+(x1-x0)*t,y0+(y1-y0)*t) for t in(t0_,t1_)]; z0=hz(*P[0])+.180; doble([(*P[0],z0),(*P[1],z0),(P[1][0]+.012,P[1][1]-.012,z0-.135),(P[0][0]+.012,P[0][1]-.012,z0-.135)],[(0,1,2,3)],M_[k])
if quiere('losa_feria'): lugar('feria',f_feria,[(3,-.50,.26,0,.95),(4,-.56,-.20,1,.9),(6,-.36,-.42,2,1.2),(3,.0,.70,3,.9),(4,.04,-.66,4,.85)])
if quiere('losa_queseria'): lugar('queseria',f_queseria,[(6,-.44,.26,0,1.3),(6,-.54,-.14,1.5,1.25),(6,-.30,-.42,4,1.3),(3,-.62,.12,2,.9),(4,.02,.70,3,.95),(3,.06,-.68,1,.9)])
if quiere('losa_batan'): lugar('batan',f_batan,[(4,-.50,.26,0,1.0),(3,-.58,-.16,2,.95),(4,-.30,-.46,3,.85),(6,-.42,.02,1,1.2),(3,.02,.70,5,.9),(4,.05,-.68,4,.85)])
if quiere('senda'):   # senda de tierra del centro de un lugar a una esquina
    b=B(); g=random.Random(5); n=9; v=[]
    for i in range(n+1): t=i/n; x=.17+.75*t; w=.062+.007*math.sin(i*2.1); q=-.006*math.sin(i*1.3); v+=[(x,q-w,.085),(x,q-w*.72,.117),(x,q+w*.72,.117),(x,q+w,.085)]
    b.add(v,[(i*4+j,(i+1)*4+j,(i+1)*4+j+1,i*4+j+1) for i in range(n) for j in range(3)],'patio'); [b.blob((g.uniform(.20,.90),s_*g.uniform(.050,.068),.110),g.uniform(.009,.016),'piedra',(1,1,.7),amp=.4,sub=1,seed=k) for k in range(10) for s_ in(-1,1)]; sola('senda',b.mesh('senda',True),.06,32,.06)

# ---------- ríos ----------
def cauce_(b,P,seed,ancho=lambda t:1,alto=lambda t:0,cana=True,piedras=26):   # orillas con guijarros y lámina de agua a lo largo de un eje
    g=random.Random(seed); m=len(P); V=[]; W=[]; T=[]
    for i,(x,y) in enumerate(P):
        a,c=P[max(0,i-1)],P[min(m-1,i+1)]; dx,dy=c[0]-a[0],c[1]-a[1]; L=math.hypot(dx,dy); nx,ny=-dy/L,dx/L; t=i/(m-1); k=ancho(t); h=alto(t); T.append((x,y,nx,ny,k,h)); f=1+.05*math.sin(i*1.9+seed)*math.sin(math.pi*t)
        V.append([(x+nx*u*k*f,y+ny*u*k*f,z+h) for u,z in((-.212,-.040),(-.186,.066),(-.150,.098),(-.118,.094),(-.092,.060))]+[(x+nx*u*k*f,y+ny*u*k*f,z+h) for u,z in((.092,.060),(.118,.094),(.150,.098),(.186,.066),(.212,-.040))]); W.append([(x+nx*u*k,y+ny*u*k,z+h) for u,z in((-.106,.0745),(0,.0775),(.106,.0745))])
    for S_ in(0,5): b.add([p for q in V for p in q[S_:S_+5]],[(i*5+j,(i+1)*5+j,(i+1)*5+j+1,i*5+j+1) for i in range(m-1) for j in range(4)],'tierra')
    b.add([p for q in W for p in q],[(i*3+j,(i+1)*3+j,(i+1)*3+j+1,i*3+j+1) for i in range(m-1) for j in range(2)],'rio')
    for k in range(piedras): i=g.randint(0,m-1); x,y,nx,ny,q,h=T[i]; s_=g.choice((-1,1)); u=s_*g.uniform(.098,.150)*q; b.blob((x+nx*u+g.uniform(-.04,.04)*ny,y+ny*u-g.uniform(-.04,.04)*nx,.094+h),g.uniform(.010,.026),'piedra',(1,1,.72),amp=.45,sub=1,seed=k)
    for k in range(5 if cana else 0): i=g.randint(1,m-2); x,y,nx,ny,q,h=T[i]; u=g.choice((-1,1))*.140*q; juncos(b,x+nx*u,y+ny*u,.096+h,6,k+seed*7,.095,.028)
    for k in range(4): i=g.randint(1,m-2); x,y,nx,ny,q,h=T[i]; u=g.uniform(-.05,.05); b.blob((x+nx*u,y+ny*u,.076+h),g.uniform(.010,.018),'piedra',(1.2,1.2,.7),amp=.4,sub=1,seed=k+40)
AP=.8700
if quiere('rio_recto'): b=B(); cauce_(b,[(-AP+2*AP*i/14,.018*math.sin(math.pi*2*i/14)) for i in range(15)],2); sola('rio_recto',b.mesh('rio'),.10,36,None)
if quiere('rio_curva'): b=B(); cauce_(b,[(-.866+1.5*math.cos(a),-1.5+1.5*math.sin(a)) for a in[math.radians(90.2-60.4*i/13) for i in range(14)]],5); sola('rio_curva',b.mesh('rio'),.10,36,None)
if quiere('rio_fuente'):   # manantial entre peñas
    b=B(); cauce_(b,[(.02+(AP-.02)*i/8,.012*math.sin(i*1.1)) for i in range(9)],7,piedras=16); charco(b,0,0,.0790,.150,4); n=11
    for k in range(n): a=.42+k*(2*math.pi-.84)/(n-1); r=.168; b.blob((r*math.cos(a),r*math.sin(a),.086),.044+.014*(k%3),'piedra',(1,1,.85),amp=.45,sub=1,seed=k)
    for k,(x,y,r) in enumerate(((-.150,.0,.085),(-.125,.085,.066),(-.130,-.085,.062),(-.185,.050,.070))): b.blob((x,y,.115+.02*(k%2)),r,'roca2',(1,1,1.15),amp=.5,sub=2,seed=k+3)
    b.add([(-.105,-.028,.182),(-.105,.028,.182),(-.062,-.034,.170),(-.062,.034,.170),(-.040,-.040,.080),(-.040,.040,.080)],[(0,2,3,1),(2,4,5,3)],'rio'); [b.blob((-.030+.022*math.cos(k*1.3),.036*math.sin(k*1.7),.082),.012,'lana',(1,1,.6),amp=.4,sub=1,seed=k) for k in range(6)]; juncos(b,.05,.165,.095,9,3,.12); juncos(b,.07,-.170,.095,7,4,.10); sola('rio_fuente',b.mesh('rio'),.12,36,None)
if quiere('rio_boca'):   # el río cae al mar
    b=B(); cauce_(b,[(-.03+.30*i/7,0) for i in range(8)],9,lambda t:1+.42*t*t,lambda t:-.012*t-.112*t**2.2,False,20); [b.blob((.23+.05*math.cos(k*2.2),.11*math.sin(k*1.9),-.030),.022,'lana',(1.4,1.4,.4),amp=.5,sub=1,seed=k) for k in range(7)]; sola('rio_boca',b.mesh('rio'),.10,32,None)
if quiere('puente'):   # puente de piedra con pretiles del color de quien lo levanta
    b=B(); n=14; X=[-.31+.62*i/n for i in range(n+1)]; zt=lambda x:.006+.086*(1-(x/.31)**2)**.85 if abs(x)<.31 else .006; za=lambda x:-.055+(.118*math.sqrt(1-(x/.142)**2) if abs(x)<.142 else 0)
    for s_ in(-1,1): v=[(x,s_*.050,zt(x)) for x in X]+[(x,s_*.050,min(za(x),zt(x)-.014)) for x in X]; b.add(v,[(i,i+1,n+2+i,n+1+i) if s_>0 else (n+1+i,n+2+i,i+1,i) for i in range(n)],'piedra')
    v=[(x,s_*.050,min(za(x),zt(x)-.014)) for x in X for s_ in(-1,1)]; b.add(v,[(2*i+1,2*i+3,2*i+2,2*i) for i in range(n)],'piedra')
    for i in range(13): x=-.288+i*.048; b.box((x,0,zt(x)-.004),(.043,.094,.012),'madera',.02*((i*5)%3-1))
    for s_ in(-1,1):
        for i in range(8): x0,x1=-.306+i*.0765,-.306+(i+1)*.0765-.004; z0,z1=zt(x0),zt(x1); y=s_*.057; v=[(x,y+w,z+h) for x,z in((x0,z0),(x1,z1)) for w,h in((-.010,-.016),(.010,-.016),(.010,.030),(-.010,.030))]; b.add(v,[(0,1,2,3),(7,6,5,4),(0,4,5,1),(1,5,6,2),(2,6,7,3),(3,7,4,0)],'rojo')
        for x in(-.300,.300): b.box((x,s_*.057,-.03),(.030,.032,.085),'piedra',0,.86); b.cyl((x,s_*.057,.055),.0110,.0110,.018,'ventana',6); b.cyl((x,s_*.057,.073),.0150,.002,.012,'oxido',6)
    sola('puente',b.mesh('puente'),.08,40,None,True)

# ---------- fichas de isla ----------
if quiere('real'):   # moneda con cabeza de carnero
    b=B(); torno(b,[(.001,.0085),(.038,.0085),(.040,.0125),(.047,.0125),(.049,.0095),(.049,.0025),(.047,.0),(.001,.0)],(0,0,0),'doblon',18); b.blob((0,-.004,.0095),.013,'doblon',(.85,1.15,.45),amp=0,sub=1); [tubo_(b,[(s_*(.008+.013*math.sin(t)),.010-.016*math.cos(t)*.9,.0105) for t in(0,.8,1.6,2.4,3.2,4.0)],.0036,'doblon',4) for s_ in(-1,1)]; sola('real',b.mesh('real'),.03,32,0)
if quiere('pez'):   # ficha de pesca: un pez sobre una tablilla
    b=B(); b.cyl((0,0,0),.074,.074,.014,'madera',14); b.cyl((0,0,.014),.066,.066,.003,'corte1',14); pez_(b,.004,0,.030,.92,.5,'plata',1); sola('pez',b.mesh('pez'),.04,36,0)
if quiere('zueco'):   # zueco viejo que salió en la red
    b=B(); n=10; v=[]
    for i in range(n+1):
        t=i/n; x=-.075+.165*t; w=.030+.010*math.sin(math.pi*min(1,t*1.15))-.020*max(0,t-.82)/.18; h=.030+.022*math.exp(-((t-.62)/.20)**2)+.018*max(0,t-.88)/.12; z0=.0+.022*max(0,t-.80)/.20
        v+=[(x,-w,z0+.004),(x,-w*1.02,z0+h*.55),(x,-w*.55,z0+h),(x,w*.55,z0+h),(x,w*1.02,z0+h*.55),(x,w,z0+.004)]
    b.add(v,[(i*6+j,(i+1)*6+j,(i+1)*6+(j+1)%6,i*6+(j+1)%6) for i in range(n) for j in range(6)]+[(5,4,3,2,1,0),tuple(range(n*6,n*6+6))],'corte1'); b.blob((-.036,0,.030),.027,'oscura',(1.15,.72,.55),amp=0,sub=2); b.add([(-.010,-.018,.051),(.010,-.020,.056),(.012,.020,.056),(-.008,.018,.051)],[(0,1,2,3)],'telaB'); juncos(b,.055,.010,.045,4,2,.05,.012); sola('zueco',b.mesh('zueco',True),.05,36,0)
if quiere('arca'):   # arca abierta: la bolsa más llena
    b=B(); b.box((0,0,0),(.130,.088,.052),'madera',0,1.04); [b.box((x,0,-.001),(.014,.095,.056),'oro',0,1.03) for x in(-.050,.050)]; [b.blob((.044*math.cos(k*2.4)*math.sqrt(k/18),.028*math.sin(k*2.4)*math.sqrt(k/18),.054+.012*(1-k/18)),.0125,'oro',(1,1,.55),amp=.2,sub=1,seed=k) for k in range(18)]; n=7
    q=B(); v=[(x,.044*math.cos(math.pi*k/(n-1)),.034*math.sin(math.pi*k/(n-1))) for x in(-.066,.066) for k in range(n)]; q.add(v,[(k,k+1,n+k+1,n+k) for k in range(n-1)]+[(n+k,n+k+1,k+1,k) for k in range(n-1)]+[tuple(range(n)),tuple(range(2*n-1,n-1,-1))],'madera'); C,S=math.cos(1.25),math.sin(1.25); q.v=[(x,.046+(y-.046)*C+z*S*0+(-z*S),.054-(y-.046)*S*-1*-1+z*C) for x,y,z in q.v]; mete(b,q,0,0,0); b.box((0,-.049,.030),(.024,.008,.024),'oro'); sola('arca',b.mesh('arca'),.06,40,0)
if quiere('escudilla'):   # escudilla vacía: la bolsa más floja
    b=B(); torno(b,[(.001,.012),(.030,.014),(.052,.040),(.057,.046),(.062,.044),(.058,.030),(.036,.002),(.001,.0)],(0,0,0),'corte2',16); b.cyl((0,0,.0125),.030,.030,.002,'oscura',12); cil(b,(.018,-.010,.022),(.092,-.036,.062),.0050,.0045,'corte1',5); b.blob((.014,-.008,.020),.013,'corte1',(1.4,.9,.4),amp=0,sub=1); b.box((-.050,.012,.016),(.006,.026,.020),'telaB',.25); sola('escudilla',b.mesh('escudilla'),.05,36,0)
if quiere('vale'):   # ficha de trato, para la mesa de dos
    b=B(); b.cyl((0,0,0),.050,.050,.012,'corte1',8); b.cyl((0,0,.012),.040,.040,.003,'rojo',8); b.box((0,0,.015),(.040,.012,.004),'marfil',.6); b.box((0,0,.015),(.040,.012,.004),'marfil',-.6); sola('vale',b.mesh('vale'),.03,28,0,True)
if quiere('ancla'):   # señorío del muelle
    b=B(); b.cyl((0,0,0),.070,.062,.022,'piedra',12); cil(b,(0,0,.022),(0,0,.190),.011,.009,'cromo',8); tubo_(b,[(.022*math.cos(t),0,.208+.022*math.sin(t)) for t in[2*math.pi*k/10 for k in range(10)]],.0065,'cromo',5,True); cil(b,(-.046,0,.160),(.046,0,.160),.0075,.0075,'madera',6); tubo_(b,[(.066*math.sin(t),0,.106-.066*math.cos(t)) for t in(-1.35,-.9,-.45,0,.45,.9,1.35)],.0100,'cromo',6); [b.add([(s_*.064,-.004,.092),(s_*.088,0,.112),(s_*.052,0,.128),(s_*.064,.010,.108)],[(0,1,2),(2,1,3),(0,3,1),(0,2,3)],'cromo') for s_ in(-1,1)]; tubo_(b,[(.020*math.cos(t*2.2),.016+.012*math.sin(t*2.2),.200-.016*t) for t in range(10)],.0050,'cuerda',5); sola('ancla',b.mesh('ancla'),.06,40,0)
if quiere('escombro'):   # tramo roto por el temblor
    b=B(); g=random.Random(3); [b.blob((g.uniform(-.20,.20),g.uniform(-.055,.055),.012),g.uniform(.014,.036),('piedra','tierra','adoquin')[k%3],(1,1,.75),amp=.55,sub=1,seed=k) for k in range(20)]
    for x in(-.085,.085): b.box((x,0,0),(.016,.016,.098),'madera',.1)
    for z,a in((.048,.05),(.080,-.05)): [b.box((-.105+.042*k+.021,0,z+(-.105+.042*k)*a),(.042,.012,.020),'telaB' if k%2 else 'lana') for k in range(5)]
    sola('escombro',b.mesh('escombro'),.07,36,0)

# ---------- pesca ----------
if quiere('banco'):   # corro de corchos con red y peces; en medio va la ficha del número. +y mira a mar abierto
    b=B(); R_=.345; n=26; tubo_(b,[(R_*math.cos(2*math.pi*i/n),R_*math.sin(2*math.pi*i/n),.004+.006*math.sin(i*1.7)) for i in range(n)],.0075,'cuerda',5,True)
    for k in range(9): a=2*math.pi*k/9+.2; b.cyl((R_*math.cos(a),R_*math.sin(a),-.018),.030,.030,.040,'telaB' if k%3==0 else 'corte1',8); b.cyl((R_*math.cos(a),R_*math.sin(a),.022),.030,.012,.012,'telaB' if k%3==0 else 'corte1',8)
    b.cyl((0,0,-.030),.205,.205,.042,'madera',18); tubo_(b,[(.205*math.cos(2*math.pi*i/20),.205*math.sin(2*math.pi*i/20),.006) for i in range(20)],.013,'cuerda',5,True)
    for x,y,a,z in((.27,.135,2.2,.040),(-.285,.105,.7,.032),(.02,.292,3.4,.048),(-.225,-.165,-.4,.026)): pez_(b,x,y,z,1.05,a); b.cyl((x,y,.0),.046,.052,.004,'lana',9)
    for x,y in((.30,-.17),(-.30,-.17)): b.cyl((x,y,-.05),.010,.008,.22,'madera',6); b.blob((x,y,.176),.013,'oxido',amp=0,sub=1)
    sola('banco',b.mesh('banco'),.10,36,None)

# ---------- animales ----------
if quiere('mula'):   # mula cargada de sal, a lo largo de un borde
    b=B(); w=B(); w.blob((0,0,.108),.050,'mulo',(1.50,.86,.94),amp=.10,sub=2,seed=1); cil(w,(.058,0,.122),(.098,0,.170),.028,.019,'mulo',8); w.blob((.114,0,.178),.023,'mulo',(1.45,.82,.92),amp=0,sub=1); b.blob((.141,0,.170),.0140,'marfil',(1.05,1,.9),amp=0,sub=1)
    for s_ in(-1,1): cil(w,(.100,s_*.011,.190),(.088,s_*.021,.243),.0085,.0020,'mulo',5); b.blob((.122,s_*.0165,.186),.0040,'num',amp=0,sub=1)
    for x in(-.052,.050):
        for s_ in(-1,1): w.cyl((x,s_*.027,.012),.0085,.0110,.078,'mulo',6); b.cyl((x,s_*.027,.0),.0105,.0095,.014,'negro',6)
    cil(w,(-.072,0,.118),(-.094,0,.072),.0075,.0045,'mulo',5); b.blob((-.096,0,.062),.0115,'negro',(1,1,1.5),amp=.2,sub=1); [b.box((.078+.010*k,0,.150+.012*k),(.012,.008,.020),'negro') for k in range(4)]
    b.box((-.004,0,.140),(.074,.070,.016),'telaB',0,.86); b.box((-.004,0,.151),(.082,.022,.010),'cuerda')
    for s_ in(-1,1): b.blob((-.004,s_*.058,.112),.036,'sal',(1.10,.72,1.08),amp=.16,sub=2,seed=3+s_); b.cyl((-.004,s_*.052,.146),.013,.010,.014,'cuerda',6); tubo_(b,[(-.004+.042*math.cos(t),s_*.062,.112+.038*math.sin(t)) for t in[2*math.pi*k/9 for k in range(9)]],.0032,'cuerda',4,True)
    b.blob((-.006,0,.170),.028,'sal',(1.2,.95,.72),amp=.18,sub=1,seed=9); tubo_(b,[(.128,.0,.160),(.110,.022,.150),(.070,.026,.150),(.030,.012,.158)],.0034,'cuerda',4); limpia(); put(b.mesh('m')); put(w.mesh('w',True)); suelta('mula',list(col.objects),.08,42,suelo=0)
if quiere('mastin'):   # mastín con manto del color de su dueño, sobre una peana
    b=B(); w=B(); b.cyl((0,0,0),.080,.075,.022,'rojo',14); b.cyl((0,0,.022),.063,.061,.005,'piedra',12)
    w.blob((0,.016,.090),.040,'pelaje',(.92,1.34,.92),amp=.12,sub=2,seed=1); w.blob((0,-.026,.096),.035,'pelaje',(.98,.90,1.10),amp=.10,sub=2,seed=2); w.blob((0,-.058,.140),.0300,'pelaje',(1,1,.95),amp=.05,sub=2,seed=3); b.blob((0,-.087,.128),.0175,'negro',(1.05,1.15,.85),amp=0,sub=1); b.blob((0,-.103,.134),.0062,'num',amp=0,sub=1)
    for s_ in(-1,1):
        b.blob((s_*.0295,-.050,.140),.0155,'oscura',(.50,.85,1.35),amp=0,sub=1); b.blob((s_*.0110,-.0845,.149),.0045,'marfil',amp=0,sub=1); b.blob((s_*.0112,-.0885,.149),.0026,'num',amp=0,sub=1)
        w.cyl((s_*.021,-.034,.026),.0125,.0135,.050,'pelaje',7); w.cyl((s_*.022,.052,.026),.0125,.0150,.050,'pelaje',7); b.blob((s_*.021,-.041,.031),.0135,'marfil',(1,1.3,.65),amp=0,sub=1); b.blob((s_*.022,.045,.031),.0135,'marfil',(1,1.3,.65),amp=0,sub=1)
    b.blob((0,-.048,.093),.021,'marfil',(.9,.7,1.35),amp=.15,sub=1); tubo_(w,[(0,.066,.102),(0,.088,.122),(0,.092,.148),(0,.080,.164)],lambda u:.0100-.0050*u,'pelaje',6); m=7; v=[]   # manto
    for i in range(m+1):
        for j in range(5): t=-1.45+2.9*i/m; y=-.012+.078*j/4; r=.0445+.004*math.sin(j*1.4)-.005*(j==4); v.append((r*math.sin(t)*1.02,y,.090+r*math.cos(t)*.98))
    doble(v,[(i*5+j,i*5+j+1,(i+1)*5+j+1,(i+1)*5+j) for i in range(m) for j in range(4)],'rojo'); tubo_(b,[(.0465*math.sin(t),.064,.090+.0455*math.cos(t)) for t in[-1.45+2.9*k/8 for k in range(9)]],.0038,'oro',4)
    tubo_(b,[(.0315*math.cos(t),-.040+.012*math.sin(t),.116+.010*math.sin(t)) for t in[2*math.pi*k/12 for k in range(12)]],.0062,'oro',5,True); [b.cyl((.0350*math.cos(t),-.040+.0350*math.sin(t)*.42,.116+.010*math.sin(t)),.0050,.0005,.012,'cromo',4) for t in[2*math.pi*k/7 for k in range(7)]]
    limpia(); put(b.mesh('m')); [put(x) for x in finas()]; put(w.mesh('w',True)); suelta('mastin',list(col.objects),.08,44,suelo=0,equipo=True)
if quiere('lobo'):   # lobo al acecho, con ojos de brasa
    b=B(); w=B(); w.blob((0,.026,.076),.034,'lobo',(.92,1.55,.98),amp=.18,sub=2,seed=1); w.blob((0,-.018,.088),.034,'lobo',(1.04,1.0,1.06),amp=.24,sub=2,seed=2); w.blob((0,-.052,.106),.0255,'lobo',(1.05,1.0,.92),amp=.10,sub=2,seed=3); w.blob((0,-.078,.096),.0130,'lobo',(.95,1.65,.80),amp=0,sub=1); b.blob((0,-.098,.099),.0050,'num',amp=0,sub=1); b.box((0,-.080,.0835),(.013,.030,.0035),'marfil')
    for s_ in(-1,1):
        w.add([(s_*.006,-.046,.126),(s_*.022,-.050,.120),(s_*.014,-.034,.118),(s_*.019,-.046,.158)],[(0,1,3),(1,2,3),(2,0,3),(0,2,1)],'lobo'); b.blob((s_*.0100,-.0735,.1105),.0052,'brasa',amp=0,sub=1)
        w.cyl((s_*.019,-.026,.0),.0085,.0120,.070,'lobo',6); w.cyl((s_*.018,.062,.0),.0085,.0125,.062,'lobo',6); b.blob((s_*.019,-.032,.006),.0100,'negro',(1,1.4,.6),amp=0,sub=1); b.blob((s_*.018,.056,.006),.0100,'negro',(1,1.4,.6),amp=0,sub=1)
    tubo_(w,[(0,.074,.082),(0,.102,.072),(0,.126,.054),(0,.140,.044)],lambda u:.0150-.0090*u,'lobo',6); [w.blob((0,-.010+.022*k,.112-.004*k),.0130,'lobo',(.8,1.1,1.1),amp=.7,sub=1,seed=k) for k in range(4)]; limpia(); put(b.mesh('m')); put(w.mesh('w',True)); suelta('lobo',list(col.objects),.08,42,suelo=0)
if quiere('estandarte'):   # losa tomada por la manada
    b=B(); b.cyl((0,0,-.03),.010,.008,.42,'tronco',6); b.cyl((0,0,.0),.034,.026,.020,'roca2',8); cil(b,(-.012,0,.372),(.170,0,.372),.0055,.0050,'tronco',5); n=6; v=[]
    for i in range(n+1): x=.012+.146*i/n; w=.010*math.sin(i*1.5); v+=[(x,w,.368),(x,w*1.6,.262),(x,w*2.0,.196+(.030 if i%2 else 0))]
    doble(v,[(i*3+j+1,(i+1)*3+j+1,(i+1)*3+j,i*3+j) for i in range(n) for j in range(2)],'negro')
    for s_ in(-1,1): b.add([(.085+s_*.012,-.022,.318),(.085+s_*.034,-.022,.330),(.085+s_*.030,-.022,.308)],[(0,1,2),(0,2,1)],'brasa')
    b.add([(.060,-.022,.262),(.072,-.022,.286),(.084,-.022,.262),(.096,-.022,.286),(.110,-.022,.262)],[(0,1,2),(2,3,4),(0,2,1),(2,4,3)],'marfil'); b.blob((0,0,.394),.012,'marfil',amp=.2,sub=1); sola('estandarte',[b.mesh('estandarte')]+finas(),.08,36,0)

# ---------- carros ----------
def carnero_(b,w,x,y,s=1):   # carnero de tiro; mira a +x
    q=B(); u=B(); u.blob((0,0,.052),.030,'lana',(1.45,.95,1.0),amp=.28,fr=11,sub=2,seed=int(y*90)); q.blob((.050,0,.066),.0165,'negro',(1.25,.85,1.0),amp=0,sub=1); [q.cyl((X,s_*.015,0),.0060,.0060,.034,'negro',5) for X in(-.022,.022) for s_ in(-1,1)]
    for s_ in(-1,1): tubo_(q,[(.044-.016*math.sin(t),s_*(.012+.010*t/4.5),.074+.014*math.cos(t)) for t in(0,.9,1.8,2.7,3.6,4.5)],lambda k:.0058-.0034*k,'marfil',5)
    q.box((.018,0,.040),(.012,.062,.042),'cuerda'); mete(b,q,x,y,0,s); mete(w,u,x,y,0,s)
def carro_(n):
    b=B(); w=B(); L=.200+.010*n; b.box((-.030,0,.046),(L,.104,.034),'madera',0,1.10); [b.box((-.030,s_*.0585,.060),(L*1.02,.010,.026),'rojo') for s_ in(-1,1)]; b.box((-.030-L*.53,0,.052),(.010,.108,.036),'rojo')
    for x in(-.030-L*.32,-.030+L*.32):
        b.cyl((x,-.066,.038),.006,.006,.132,'oscura',6,'y')
        for s_ in(-1,1): y=s_*.068-.005; b.cyl((x,y,.038),.038,.038,.010,'oscura',12,'y'); b.cyl((x,y-.001,.038),.029,.029,.012,'corte1',12,'y'); b.cyl((x,y-.003,.038),.010,.010,.016,'oro' if n>3 else 'cromo',7,'y'); [b.box((x+.019*math.cos(t),s_*.0745,.038+.019*math.sin(t)-.002),(.006,.004,.006),'oscura') for t in[k*math.pi/3 for k in range(6)]]
    [cil(b,(-.030+L*.5,s_*.030,.056),(.150 if n<4 else .160,s_*.026,.050),.0055,.0045,'madera',5) for s_ in(-1,1)]
    if n<4: carnero_(b,w,.132,0,1.02)
    else: carnero_(b,w,.140,.034,.98); carnero_(b,w,.140,-.034,.98)
    if n>1:   # toldo
        m=8; k_=4; X0,X1=-.030-L*.46,-.030+L*.34; v=[]
        for i in range(k_+1):
            for j in range(m+1): t=math.pi*j/m; r=.0565+.0025*math.cos(i*math.pi); x=X0+(X1-X0)*i/k_; v.append((x,r*math.cos(t)*1.02,.082+r*math.sin(t)*1.16))
        F_=[(i*(m+1)+j,(i+1)*(m+1)+j,(i+1)*(m+1)+j+1,i*(m+1)+j+1) for i in range(k_) for j in range(m)]; doble(v,F_,'rojo'); [tubo_(b,[(X0+(X1-X0)*i/k_,.0585*math.cos(math.pi*j/8)*1.02,.082+.0585*math.sin(math.pi*j/8)*1.16) for j in range(9)],.0042,'lana' if n<5 else 'oro',4) for i in(0,2,4)]
        b.add([(X0+.004,y,z) for y,z in[(.050*math.cos(math.pi*j/8),.082+.050*math.sin(math.pi*j/8)*1.16) for j in range(9)]],[tuple(range(9)),tuple(range(8,-1,-1))],'oscura')
    else: b.box((-.070,0,.080),(.075,.080,.030),'paja',.05); [b.cyl((x,s_*.050,.075),.0045,.004,.040,'madera',4) for x in(-.120,-.030,.055) for s_ in(-1,1)]
    if n>2: b.cyl((-.030+L*.52,.050,.078),.0045,.004,.072,'madera',5); b.cyl((-.030+L*.52,.050,.128),.0125,.0125,.024,'ventana',6); b.cyl((-.030+L*.52,.050,.152),.0165,.002,.012,'oxido',6)
    if n>3: b.cyl((-.030-L*.46,-.0,.140),.0042,.0035,.105,'cromo',5); m=5; v=[]; [v.extend([(-.030-L*.46-.082*i/m,.007*math.sin(i*1.5)*i/m,.242),(-.030-L*.46-.082*i/m,.007*math.sin(i*1.5)*i/m,.200+.0035*i)]) for i in range(m+1)]; doble(v,[(2*i,2*i+2,2*i+3,2*i+1) for i in range(m)],'rojo')
    if n>4: [b.blob((-.030+(k-2)*.044,0,.156),.0085,'oro',amp=0,sub=1) for k in range(5)]; [b.box((-.030,s_*.0645,.066),(L*1.02,.003,.008),'oro') for s_ in(-1,1)]
    return b,w
for n in(1,2,3,4,5):
    if quiere('carro'): b,w=carro_(n); limpia(); put(b.mesh('c')); [put(x) for x in finas()]; put(w.mesh('w',True)); suelta(f'carro_{n}',list(col.objects),.08,42,suelo=0,equipo=True)
# Mercancías: van en la trasera del carro o apiladas donde se entregan
if quiere('carga'):
    b=B(); [(b.cyl((0,.0+.003*k,.026*k),.036,.036,.023,'queso',12),b.cyl((0,.003*k,.026*k+.007),.0372,.0372,.009,'telaB',12)) for k in range(2)]; sola('carga_queso',b.mesh('c'),.05,32,0)
    b=B(); [b.cyl((-.036,y,z),.018,.018,.072,m,9,'x') for y,z,m in((-.020,.018,'telaD'),(.020,.018,'telaA'),(0,.050,'telaC'))]; tubo_(b,[(0,.040*math.cos(t),.033+.036*math.sin(t)) for t in[2*math.pi*k/10 for k in range(10)]],.0036,'cuerda',4,True); sola('carga_manta',b.mesh('c'),.05,32,0)
    b=B(); b.blob((0,0,.036),.038,'sal',(1.0,.92,.98),amp=.20,sub=2,seed=2); b.cyl((0,0,.066),.014,.011,.012,'cuerda',7); b.blob((0,0,.084),.013,'sal',(1.2,1.2,.7),amp=.4,sub=1); sola('carga_sal',b.mesh('c',True),.05,32,0)
    b=B(); b.cyl((0,0,0),.030,.035,.034,'corte2',11); b.cyl((0,0,.034),.035,.030,.034,'corte2',11); [b.cyl((0,0,z),.0362,.0362,.007,'cromo',11) for z in(.010,.050)]; b.cyl((0,0,.066),.027,.027,.004,'telaD',11); b.blob((.026,-.024,.034),.0085,'telaD',(1,.6,2.2),amp=.2,sub=1); sola('carga_tinte',b.mesh('c'),.05,32,0)
if quiere('muelle_camino'):   # muelle de mi isla para lo que trae cada escenario
    limpia(); g_=random.Random(5); b=B(); tablas(b,-.70,.70,-.62,.66,.080,g_); b.box((.060,.02,.074),(.040,1.24,.022),'rojo'); b.cyl((-.600,.560,.080),.050,.050,.105,'oxido',10); b.cyl((-.600,.560,.185),.042,.042,.004,'madera',10); farolillo(b,.62,.58,.080,.26,1.5); put(b.mesh('mg')); suelta('muelle_camino',list(col.objects),.20,40,equipo=True)
