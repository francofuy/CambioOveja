# Modelos de «Rumbo incierto»: calas y filones, aldeas, Consulado del Mar, barcos con bodega, atarazanas, familias, tripulaciones y carga. Lo ejecuta amplia.py con GRUPO=rumbo
_c=open('amplia_caminos.py').read(); exec(_c.split('# ---------- losas ----------')[0]); _a=open('amplia.py').read()
nm('lomo',(.022,.055,.105),(.060,.135,.215),11,rough=(.14,.36),metal=.3,bump=.35,bscale=60,coat=.4); nm('ambar',(.60,.20,.015),(.98,.56,.09),9,rough=(.10,.28),bump=.25,bscale=30,coat=.7,emit=(1,.42,.07),es=.30); nm('piel',(.50,.27,.15),(.74,.46,.29),7,rough=(.5,.8),bump=.2)
def trozo(t,ini,fin): return t[t.index(ini):t.index(fin,t.index(ini)+5)]
def de_mar(*L):   # modelos que ya existen en «Mar abierto»: van también aquí para no tener que descargar los dos paquetes
    global GRUPO,SOLO_
    g,s=GRUPO,SOLO_; GRUPO,SOLO_='mar',[x for x in L if s is None or any(x.startswith(y) for y in s)]; exec(trozo(_a,"if GRUPO=='mar':",'# ================= MURALLAS'),globals()) if SOLO_ else None; GRUPO,SOLO_=g,s
de_mar('cabo','corsario','losa_niebla'); exec(trozo(_c,"if quiere('real'):","if quiere('pez'):")); exec(trozo(_c,"if quiere('muelle_camino'):","\n    limpia")+_c[_c.index("\n    limpia",_c.index("if quiere('muelle_camino'):")):])
def inclina(q,a):   # gira un acumulador alrededor del eje y (levanta la proa)
    C,S=math.cos(a),math.sin(a); q.v=[(p[0]*C-p[2]*S,p[1],p[0]*S+p[2]*C) for p in q.v]; return q

# ---------- gente y carga ----------
def persona_(b,x,y,z,s=1,g=0,ropa='rojo',cabeza='cuerda',lleva=None):   # figura de madera torneada
    q=B(); torno(q,[(.0255,0),(.0270,.008),(.0205,.034),(.0125,.058),(.0085,.066)],(0,0,0),ropa,11); q.blob((0,0,.078),.0148,'piel',(1,1,1.06),amp=0,sub=2)
    if cabeza=='cuerda': q.cyl((0,0,.0835),.0270,.0230,.0035,'cuerda',12); q.cyl((0,0,.0865),.0145,.0110,.0115,'cuerda',10)      # sombrero de paja
    elif cabeza: q.blob((0,.0022,.0825),.0162,cabeza,(1.02,1.02,.86),amp=0,sub=2); q.blob((0,.0165,.0745),.0062,cabeza,(1,1.3,.8),amp=0,sub=1)   # pañuelo anudado
    [q.blob((s_*.0055,-.0140,.0795),.0021,'num',amp=0,sub=1) for s_ in(-1,1)]; [cil(q,(s_*.0125,-.001,.056),(s_*.0215,-.013,.034),.0060,.0048,ropa,6) for s_ in(-1,1)]; [q.blob((s_*.0222,-.0145,.0325),.0052,'piel',amp=0,sub=1) for s_ in(-1,1)]
    if lleva: lleva(q)
    mete(b,q,x,y,z,s,g)
def bulto(n,b,dist=.05): limpia(); put(b.mesh(n)); [put(x) for x in finas()]; suelta(n,list(col.objects),dist,44,suelo=0,equipo=True)
if quiere('familia'):   # una familia con lo puesto: ocupa toda la bodega
    b=B(); b.box((0,0,0),(.150,.078,.009),'corte1',0,.96); persona_(b,-.036,-.004,.009,1.12,-.15,'rojo','cuerda'); persona_(b,.014,.006,.009,1.02,.12,'rojo','lana'); persona_(b,.0,-.027,.009,.62,.0,'marfil','telaC')
    b.blob((.053,.004,.030),.0215,'cuerda',(1,.95,1.05),amp=.22,sub=2,seed=3); b.cyl((.053,.004,.048),.0085,.0110,.0085,'cuerda',7); b.cyl((.054,-.024,.009),.0125,.0125,.020,'telaB',9,'x'); b.box((-.064,.022,.009),(.020,.026,.024),'madera'); b.box((-.064,.022,.033),(.022,.028,.004),'rojo'); bulto('familia',b)
if quiere('tripulacion'):   # una tripulación: marinero con remo y catalejo
    b=B(); b.cyl((0,0,0),.0335,.0320,.009,'rojo',14); remo=lambda q:(cil(q,(.0235,-.0150,-.002),(.0290,-.0090,.112),.0030,.0030,'madera',5),q.box((.0296,-.0086,.108),(.0048,.0180,.030),'corte1'),torno(q,[(.0262,.016),(.0248,.019),(.0232,.0245),(.0236,.0270)],(0,0,0),'lana',11),torno(q,[(.0212,.032),(.0205,.0345),(.0185,.0400),(.0186,.0425)],(0,0,0),'lana',11))
    persona_(b,0,0,.009,1.22,.1,'oscura','rojo',remo); bulto('tripulacion',b,.045)
def atun_(b,x,y,z,s=1,g=0,a=0):   # atún: lomo oscuro, vientre de plata y pinnulas amarillas
    q=B(); q.blob((0,0,-.002),.0385,'plata',(1.95,.76,.88),amp=0,sub=2); q.blob((0,0,.0055),.0385,'lomo',(1.93,.74,.86),amp=0,sub=2)
    q.add([(-.066,.0045,0),(-.112,0,.040),(-.092,0,.002),(-.112,0,-.034),(-.066,-.0045,0)],[(0,2,1),(4,1,2),(0,3,2),(4,2,3)],'lomo'); q.add([(.010,.003,.032),(-.014,0,.064),(-.022,.003,.031),(.010,-.003,.032),(-.022,-.003,.031)],[(0,1,2),(3,4,1)],'lomo'); q.add([(-.018,.003,-.030),(-.040,0,-.056),(-.040,.003,-.024),(-.018,-.003,-.030),(-.040,-.003,-.024)],[(0,2,1),(3,1,4)],'doblon')
    [q.add([(-.034-.010*k,.0018,.0235-.0032*k),(-.041-.010*k,0,.0335-.0036*k),(-.041-.010*k,.0018,.0215-.0032*k),(-.034-.010*k,-.0018,.0235-.0032*k),(-.041-.010*k,-.0018,.0215-.0032*k)],[(0,1,2),(3,4,1)],'doblon') for k in range(3)]
    for s_ in(-1,1): q.blob((.0540,s_*.0168,.0055),.0058,'marfil',amp=0,sub=1); q.blob((.0555,s_*.0196,.0058),.0036,'num',amp=0,sub=1); q.add([(.024,s_*.0270,.000),(-.014,s_*.0440,-.010),(-.004,s_*.0265,-.006)],[(0,1,2),(0,2,1)],'lomo')
    mete(b,inclina(q,a) if a else q,x,y,z,s,g)
if quiere('atun'):   # un atún sobre su parihuela, con hielo
    b=B(); [b.box((0,s_*.0290,.010),(.150,.0075,.0085),'madera') for s_ in(-1,1)]; [b.box((x,0,.0165),(.0130,.076,.0055),'corte1') for x in(-.055,-.018,.018,.055)]; [b.box((x,s_*.029,0),(.0085,.0085,.012),'madera') for x in(-.050,.050) for s_ in(-1,1)]
    g_=random.Random(4); [b.blob((g_.uniform(-.055,.055),g_.uniform(-.026,.026),.024),.0085,'sal',(1.1,1,.7),amp=.6,sub=1,seed=k) for k in range(16)]; atun_(b,-.002,0,.0545,.90,.05); tubo_(b,[(.020,-.034,.022),(.018,-.026,.070),(.018,0,.0885),(.018,.026,.070),(.020,.034,.022)],.0032,'cuerda',5); bulto('atun',b)
if quiere('ambar'):   # cofrecillo con ámbar
    b=B(); b.box((0,0,0),(.058,.046,.026),'oscura',0,1.05); [b.box((s_*.0285,0,-.0005),(.0050,.050,.0285),'oro',0,1.03) for s_ in(-1,1)]; b.box((0,-.0245,.012),(.0100,.0045,.0110),'oro'); g_=random.Random(7)
    [b.blob((g_.uniform(-.019,.019),g_.uniform(-.014,.014),.0290+.004*(k%2)),g_.uniform(.0095,.0135),'ambar',(1.15,1,.85),amp=.35,sub=1,seed=k) for k in range(6)]; b.blob((-.002,.001,.044),.0165,'ambar',(1.1,.95,1),amp=.25,sub=2,seed=9); bulto('ambar',b,.035)

# ---------- barcos y atarazanas ----------
if quiere('nave'):   # barco de carga: castillo y vela latina a popa, bodega abierta a proa (+x)
    b=B(); n=17; k=9; L=.215; an=lambda t:.080*max(.03,(1-abs(t)**2.9)); bo=lambda t:.060+.038*t*t+.022*sst(-.45,-.72,t)+.020*sst(.70,1,t); T=[i/(n-1)*2-1 for i in range(n)]
    b.add([(t*L,-an(t)*math.cos(math.pi*j/(k-1)),bo(t)-(.094+.018*t*t)*math.sin(math.pi*j/(k-1))**.7) for t in T for j in range(k)],[(i*k+j,(i+1)*k+j,(i+1)*k+j+1,i*k+j+1) for i in range(n-1) for j in range(k-1)],'madera')
    X=[t for t in T if t>=-.30]; b.add([(t*L,s_*max(.004,an(t)-.007),.018) for t in X for s_ in(-1,1)],[(2*i,2*i+2,2*i+3,2*i+1) for i in range(len(X)-1)],'tronco')   # suelo de la bodega y costados por dentro
    for s_ in(-1,1): b.add([p for t in X for p in((t*L,s_*max(.004,an(t)-.007),.018),(t*L,s_*max(.005,an(t)-.005),bo(t)-.004))],[(2*i,2*i+2,2*i+3,2*i+1) for i in range(len(X)-1)],'corte2')
    [b.box((.004+k_*.044,0,.0190),(.0080,.104-.006*k_*k_,.0040),'madera') for k_ in range(4)]
    for s_ in(-1,1):   # cinta del color de cada cual y verduguillo claro
        for dz,h_,e,m in((-.012,.020,.0070,'rojo'),(-.034,.010,.0060,'marfil')):
            v=[]
            for t in T: w=an(t)*(1 if dz>-.02 else .97); z=bo(t)+dz; v+=[(t*L*1.012,s_*(w+e),z),(t*L*1.012,s_*(w+e),z+h_),(t*L*1.012,s_*(w-.004),z+h_),(t*L*1.012,s_*(w-.004),z)]
            b.add(v,[(4*i+j,4*i+4+j,4*i+4+(j+1)%4,4*i+(j+1)%4) for i in range(n-1) for j in range(4)],m)
    b.box((-.140,0,.040),(.112,.118,.050),'madera',0,1.04); b.box((-.140,0,.090),(.122,.128,.007),'corte1'); b.box((-.0835,0,.046),(.0040,.034,.038),'oscura'); [b.box((-.0830,s_*.038,.062),(.0040,.017,.016),'ventana') for s_ in(-1,1)]; [b.box((-.1985,s_*.026,.064),(.0040,.020,.018),'ventana') for s_ in(-1,1)]   # castillo de popa
    for s_ in(-1,1): b.box((-.140,s_*.0610,.111),(.122,.0065,.0065),'rojo'); [b.cyl((x,s_*.0610,.096),.0030,.0030,.017,'madera',5) for x in(-.196,-.160,-.122,-.086)]
    b.box((-.1985,0,.111),(.0065,.124,.0065),'rojo'); b.cyl((-.194,0,.097),.0034,.0030,.050,'cromo',5); b.cyl((-.194,0,.147),.0085,.0085,.017,'ventana',7); b.cyl((-.194,0,.164),.0120,.0010,.0100,'cromo',7); tubo_(b,[(-.158+.016*math.cos(t),0,.117+.016*math.sin(t)) for t in[2*math.pi*i/10 for i in range(10)]],.0028,'oscura',4,True)
    cil(b,(.192,0,.092),(.272,0,.132),.0062,.0036,'madera',6); b.cyl((-.066,0,.018),.0078,.0052,.335,'madera',8); F,P=(.128,0,.176),(-.196,0,.398); cil(b,F,P,.0052,.0034,'madera',6); b.cyl((-.066,0,.353),.0100,.0100,.0070,'corte1',7)   # mástil y entena
    m=9; v=[]; C_=(-.190,0,.156); w=B()
    for i in range(m+1):
        for j in range(m+1-i): u,q=i/m,j/m; r=1-u-q; h_=.056*(27*max(0,u*q*r))**.62; v.append((F[0]*r+P[0]*u+C_[0]*q,h_,F[2]*r+P[2]*u+C_[2]*q-.004))
    id_=lambda i,j:i*(m+1)-i*(i-1)//2+j; F_=[(id_(i,j),id_(i+1,j),id_(i,j+1)) for i in range(m) for j in range(m-i)]+[(id_(i+1,j),id_(i+1,j+1),id_(i,j+1)) for i in range(m) for j in range(m-i-1)]; franja=lambda f:3<sum(m-v_[0]-v_[1] for v_ in f)/3<4
    IJ=[(i,j) for i in range(m+1) for j in range(m+1-i)]; b.add(v,[f for f in F_ if not franja([IJ[q] for q in f])],'vrojo'); b.add([(p[0],p[1],p[2]) for p in v],[f for f in F_ if franja([IJ[q] for q in f])],'lana'); cil(b,(-.194,0,.112),C_,.0016,.0016,'cuerda',4)
    doble([(-.066,0,.392),(-.066,0,.364),(-.018,.006,.378)],[(0,1,2)],'rojo'); b.cyl((-.066,0,.350),.0026,.0022,.046,'cromo',5); [cil(b,(-.066,0,.345),(-.075,s_*.074,.074),.0014,.0014,'cuerda',4) for s_ in(-1,1)]; b.cyl((.176,.0,.074),.0095,.0095,.0120,'oscura',8)
    limpia(); me=b.mesh('nave'); k_=[b.names.index(x) for x in('vrojo','lana')]; me.polygons.foreach_set('use_smooth',[p in k_ for p in b.m]); put(me); [put(x) for x in finas()]; suelta('nave',list(col.objects),.08,44,equipo=True)
if quiere('atarazana'):   # dos naves con arco donde se construyen barcos, y un muelle delante para la carga
    b=B(); c='rojo'; b.box((0,.030,-.02),(.345,.215,.045),'piedra'); Y0,Y1=-.058,.122
    for s_ in(-1,1):
        x=s_*.080; b.box((x,(Y0+Y1)/2,.022),(.148,Y1-Y0,.090),'muro'); [b.add([(x-.074,y,.112),(x+.074,y,.112),(x,y,.190)],[(0,1,2) if y<0 else (0,2,1)],'muro') for y in(Y0,Y1)]
        for d in(-1,1):   # tejas en tres hileras
            for k in range(3): x0=x+d*(.0845-k*.0285); z0=.098+k*.0300; b.add([(x0,Y0-.012,z0),(x0,Y1+.012,z0),(x0-d*.032,Y1+.012,z0+.032),(x0-d*.032,Y0-.012,z0+.032),(x0,Y0-.012,z0+.016),(x0,Y1+.012,z0+.016),(x0-d*.032,Y1+.012,z0+.042),(x0-d*.032,Y0-.012,z0+.042)],[(4,5,6,7),(0,1,5,4),(0,4,7,3),(1,2,6,5),(3,2,1,0)],c)
        b.box((x,(Y0+Y1)/2,.199),(.020,Y1-Y0+.030,.013),c); a_=[(.050*math.cos(t),.074+.056*math.sin(t)) for t in[math.pi*i/10 for i in range(11)]]; P=[(.050,.022)]+a_+[(-.050,.022)]; b.add([(x+p,Y0-.0016,z) for p,z in P],[tuple(range(len(P)))],'negro'); tubo_(b,[(x+p*1.10,Y0-.003,.022+(z-.022)*1.07) for p,z in P],.0088,'piedra',5)
        b.box((x,Y1+.0015,.050),(.030,.004,.040),'ventana'); b.box((s_*.1555,.030,.055),(.0040,.034,.034),'ventana')
    q=B(); m=7; v=[]   # proa de un barco a medio hacer, asomando por el arco de la izquierda
    for i in range(m): t=i/(m-1); w=.036*(1-t**2.2)+.002; v+=[(-w,-.070*t,.064+.020*t*t),(0,-.062*t,.008+.024*t*t),(w,-.070*t,.064+.020*t*t)]
    q.add(v,[(3*i+j,3*i+3+j,3*i+4+j,3*i+1+j) for i in range(m-1) for j in(0,1)],'corte1'); q.add(v,[(3*i+2,3*i+5,3*i+3,3*i) for i in range(m-1)],'tronco'); [tubo_(q,[(s_*(.037*(1-t**2.2)+.003),-.071*t,.064+.020*t*t) for t in(0,.25,.5,.75,1)],.0042,c,4) for s_ in(-1,1)]; mete(b,q,-.080,Y0+.012,.022,1.0)
    b.box((.080,Y0-.004,.028),(.030,.006,.040),'madera'); b.box((.080,Y0-.0045,.074),(.052,.004,.0055),'oro'); b.blob((.080,Y0-.0040,.150),.0125,'ventana',(1,.35,1),amp=0,sub=1)
    b.cyl((.156,.108,.01),.040,.036,.205,'piedra',12); b.cyl((.156,.108,.215),.045,.045,.016,'piedra',12); b.cyl((.156,.108,.231),.046,.002,.092,c,12); b.cyl((.156,.108,.315),.0026,.0026,.076,'cromo',5); [b.box((.156+.0385*math.cos(a),.108+.0385*math.sin(a),.150),(.016,.016,.030),'ventana',a) for a in(-1.57,-.3,2.8)]; v=[]; m=6   # torre de vigía
    for i in range(m+1): X=.156+.013*i; w=.008*math.sin(i*1.3)*i/m; v+=[(X,.108+w,.390),(X,.108+w,.354+.0028*i)]
    b.add(v,[(2*i,2*i+2,2*i+3,2*i+1) for i in range(m)],'v'+c)
    [b.box((-.150+k*.0375,-.142,.002),(.0355,.128,.020),'madera',.02*((k*5)%3-1)) for k in range(9)]; b.box((0,-.208,-.004),(.350,.012,.026),c); [b.cyl((x,-.205,-.07),.0125,.0115,.110,'tronco',7) for x in(-.162,-.055,.055,.162)]; [b.cyl((x,-.205,.040),.0100,.0100,.0020,'corte1',7) for x in(-.162,-.055,.055,.162)]
    b.cyl((-.166,-.082,.02),.0070,.0060,.190,'madera',6); cil(b,(-.168,-.076,.196),(-.110,-.150,.224),.0050,.0040,'madera',5); cil(b,(-.166,-.082,.120),(-.138,-.115,.207),.0036,.0036,'madera',4); cil(b,(-.111,-.149,.224),(-.111,-.149,.150),.0016,.0016,'cuerda',4); tubo_(b,[(-.111+.006*math.cos(t),-.149,.143+.007*math.sin(t)) for t in(-2.6,-1.6,-.6,.4,1.4)],.0022,'cromo',4)   # grúa
    limpia(); put(b.mesh('atarazana')); suelta('atarazana',list(col.objects),.12,48,suelo=0,equipo=True)

# ---------- losas ----------
FONDO=((-.62,.18,.21,.34),(-.50,.42,.24,.46),(-.26,.58,.23,.52),(.02,.63,.25,.60),(.30,.57,.23,.50),(.52,.40,.24,.42),(.63,.16,.20,.30),(-.38,.64,.16,.30),(.40,.66,.15,.30))   # farallones en media luna: los mismos con la cala cerrada y con el filón abierto
def farallon(b,m='roca2'): [b.blob((x,y,.04+h*.32),r,m,(1.05,1.0,h/r*.80),amp=.55,fr=5,sub=2,seed=int(x*70+y*31)) for x,y,r,h in FONDO if hexd(x,y)+r*.62<1.02 or b.blob((x*.92,y*.92,.04+h*.30),r*.85,m,(1.05,1.0,h/r*.80),amp=.55,fr=5,sub=2,seed=int(x*70+y*31))]
def suelo_cala(n,ficha): return pinta_losa('desierto',lambda X,Y,x,y,d:(.018+.045*fbm(X+4,Y+7,1.9,3)+.090*sst(.05,.52,y+.12*abs(x)))*(llano(x,y) if ficha else 1)-(0 if ficha else .110*sst(.31,.14,math.hypot((x+.02)*.80,y+.52))),26)
def barril(b,x,y,z,s=1,m='madera',tapa='corte1'): torno(b,[(.026*s,0),(.032*s,.024*s),(.032*s,.034*s),(.026*s,.058*s),(.001,.058*s)],(x,y,z),m,9); b.cyl((x,y,z+.0585*s),.022*s,.022*s,.002,tapa,8); [b.cyl((x,y,z+q*s),.0318*s,.0318*s,.005*s,'cromo',9) for q in(.012,.040)]
if quiere('losa_cala'):   # guarida de corsarios: poza con un bote varado, tiendas negras, hoguera y una bandera con la oveja
    o,hz=suelo_cala('cala',False); b=B(); w=B(); g=random.Random(5); farallon(w); n=22; b.add([(-.02,-.52,.0665)]+[(-.02+k*.285*1.25*math.cos(a)*(1+.07*math.sin(3*a+1)),-.52+k*.285*math.sin(a)*(1+.07*math.sin(3*a+1)),.0655) for k in(.5,1) for a in[2*math.pi*i/n for i in range(n)] ],[(0,1+i,1+(i+1)%n) for i in range(n)]+[(1+i,1+n+i,1+n+(i+1)%n,1+(i+1)%n) for i in range(n)],'rio')
    b.blob((.02,.345,.170),.112,'negro',(1.05,.45,1.20),amp=.12,sub=2,seed=3); [b.blob((.02+.130*math.cos(t),.302,.110+.172*math.sin(t)),.040,'roca2',(1,1,1),amp=.6,sub=1,seed=k) for k,t in enumerate([math.pi*i/8 for i in range(9)])]; [b.blob((.02+q*.032,.292,.185),.0085,'brasa',amp=0,sub=1) for q in(-1,1)]   # cueva con dos ojos
    for x,y,a,s in((-.42,.10,.35,1.15),(.43,.06,-.5,1.05)):   # tiendas
        z=hz(x,y)-.004; q=B(); h_=B(); q.cyl((0,-.085,0),.0050,.0045,.168,'madera',5); q.cyl((0,.085,0),.0050,.0045,.168,'madera',5); [doble([(s_*.090,-.080,.004),(s_*.090,.080,.004),(0,.086,.160),(0,-.086,.160)],[(0,1,2,3)],'negro',h_,.002) for s_ in(-1,1)]; q.add([(-.078,.082,.004),(.078,.082,.004),(0,.084,.152)],[(0,2,1),(0,1,2)],'oscura'); [cil(q,(s_*.090,yy,.006),(s_*.128,yy*1.15,0),.0018,.0018,'cuerda',4) for s_ in(-1,1) for yy in(-.080,.080)]; q.box((0,.0,.002),(.060,.110,.010),'telaB'); mete(b,q,x,y,z,s,a); mete(HJ,h_,x,y,z,s,a)
    bote_(b,.24,-.43,.070,1.35,.55,'oscura'); x,y=-.05,-.02; z=hz(x,y); [b.blob((x+.056*math.cos(k*.9),y+.056*math.sin(k*.9),z+.004),.017,'piedra',(1,1,.8),amp=.4,sub=1,seed=k) for k in range(7)]; [cil(b,(x+.032*math.cos(k*2.1),y+.032*math.sin(k*2.1),z),(x,y,z+.064),.010,.007,'tronco',5) for k in range(3)]; b.blob((x,y,z+.026),.028,'brasa',(1,1,1.3),amp=.6,sub=1)
    x,y=-.21,.26; z=hz(x,y); b.cyl((x,y,z-.03),.010,.007,.62,'tronco',6); b.blob((x,y,z+.60),.014,'marfil',amp=.2,sub=1); cil(b,(x-.012,y,z+.560),(x+.250,y,z+.560),.0058,.0050,'tronco',5); m=7; v=[]   # bandera negra con cara de oveja
    for i in range(m+1): X=x+.014+.226*i/m; W=y+.014*math.sin(i*1.35); v+=[(X,W,z+.555),(X,W+.002,z+.470),(X,W+.004,z+.382+(.032 if i%2 else 0))]
    doble(v,[(i*3+j+1,(i+1)*3+j+1,(i+1)*3+j,i*3+j) for i in range(m) for j in(0,1)],'negro'); fx,fz=x+.127,z+.480; [b.blob((fx+.030*math.cos(t),y-.022,fz+.024+.020*math.sin(t)),.0165,'lana',(1,.35,1),amp=.2,sub=1,seed=k) for k,t in enumerate([math.pi*i/6 for i in range(7)])]; b.blob((fx,y-.025,fz-.002),.0225,'marfil',(.82,.32,1.12),amp=0,sub=2); [b.blob((fx+s_*.0085,y-.0335,fz+.002),.0052,'num',(1,.5,1),amp=0,sub=1) for s_ in(-1,1)]
    [barril(b,x,y,hz(x,y)-.004,1.15) for x,y in((.20,.22),(.275,.19),(.26,.27))]; barril(b,-.62,-.12,hz(-.62,-.12)-.004,1.1); b.box((.60,-.13,hz(.60,-.13)-.004),(.095,.066,.050),'madera',.4); [b.blob((.60+.012*k-.012,-.13,hz(.6,-.13)+.048),.014,'oro',(1.2,1.1,.6),amp=.3,sub=1,seed=k) for k in range(3)]
    for k in range(18): x,y=g.uniform(-.8,.8),g.uniform(-.8,.35); hexd(x,y)<.90 and math.hypot(x+.02,y+.30)>.50 and b.blob((x,y,hz(x,y)),g.uniform(.014,.034),'roca2',(1,1,.7),amp=.5,sub=1,seed=k)
    put(w.mesh('farallon')); put(b.mesh('cala')); [put(x) for x in finas()]; fin_losa('losa_cala_0',hz,hojas(hz,[(1,-.66,-.02,0,.80),(0,.67,-.02,1,.75)]),ficha=False)
if quiere('losa_filon'):   # la misma cala, ya sin corsarios: boca de mina, vetas de oro, vagoneta y sitio para el número
    o,hz=suelo_cala('filon',True); b=B(); w=B(); g=random.Random(8); farallon(w); x,y=.02,.352; z=hz(x,y)-.01; b.box((x,y+.030,z),(.170,.060,.205),'negro'); [b.box((x+s_*.092,y-.006,z-.01),(.026,.030,.235),'tronco') for s_ in(-1,1)]; b.box((x,y-.006,z+.215),(.235,.034,.030),'tronco'); b.cyl((x,y-.030,z+.178),.0030,.0030,.040,'cromo',5); b.cyl((x,y-.030,z+.146),.0125,.0125,.032,'ventana',7); b.cyl((x,y-.030,z+.176),.0170,.0030,.012,'cromo',7)
    for k in range(64):   # vetas sobre los farallones
        i=k%len(FONDO); fx,fy_,r,h=FONDO[i]; a=g.uniform(-2.6,-.5); u=g.uniform(.05,.95); X,Y,Z=fx*.96+r*1.02*math.cos(a)*math.sqrt(max(0,1-(u*.9)**2)),fy_*.96+r*.98*math.sin(a)*math.sqrt(max(0,1-(u*.9)**2)),.04+h*.32+h*.80*u*.9-h*.05; b.blob((X,Y,max(Z,.09)),g.uniform(.016,.034),'oro',(1.3,1,.8),amp=.6,sub=1,seed=k)
    for s_ in(-1,1): cil(b,(x+s_*.030,y-.02,z+.012),(-.36+s_*.026,-.02+s_*.030,hz(-.36,-.02)+.006),.0050,.0050,'cromo',5)
    [b.box((x+(-.38)*t,y-.02-.352*t,hz(x-.38*t,y-.02-.352*t)-.004),(.095,.018,.010),'madera',-2.39+H2) for t in(.10,.25,.40,.55,.70,.85)]; X,Y=x-.38*.62,y-.02-.352*.62; Z=hz(X,Y)+.010; q=B(); q.box((0,0,.018),(.105,.072,.050),'oxido',0,1.22); [q.cyl((s*.032,r*.034-.004,.014),.014,.014,.008,'oscura',9,'y') for s in(-1,1) for r in(-1,1)]; [q.blob((g.uniform(-.036,.036),g.uniform(-.022,.022),.070),.019,'oro' if k%3 else 'piedra',(1.1,1,.85),amp=.5,sub=1,seed=k) for k in range(9)]; mete(b,q,X,Y,Z,1.15,-2.39)
    x,y=.44,.05; z=hz(x,y); b.box((x,y,z-.02),(.200,.130,.030),'madera',-.3); [b.cyl((x+q*.085*math.cos(-.3)-r*.050*math.sin(-.3),y+q*.085*math.sin(-.3)+r*.050*math.cos(-.3),z),.0060,.0055,.130,'tronco',5) for q in(-1,1) for r in(-1,1)]; h_=B(); doble([(-.115,-.078,.122),(.115,-.078,.122),(.115,.078,.150),(-.115,.078,.150)],[(0,1,2,3)],'telaC',h_,.003); mete(HJ,h_,x,y,z,1,-.3); b.box((x,y,z+.010),(.120,.060,.034),'corte1',-.3); [b.blob((x-.030+.030*k,y+.010-.010*k,z+.048),.014,'oro',(1.2,1.1,.7),amp=.3,sub=1,seed=k) for k in range(3)]
    for x,y,a in((-.60,.06,.5),(.27,.18,.9)): cil(b,(x,y,hz(x,y)-.01),(x+.05*math.cos(a),y+.05*math.sin(a),hz(x,y)+.115),.0050,.0045,'corte1',5); cil(b,(x+.05*math.cos(a)-.040,y+.05*math.sin(a),hz(x,y)+.095),(x+.05*math.cos(a)+.040,y+.05*math.sin(a),hz(x,y)+.103),.0048,.0030,'cromo',5)
    for k in range(26): x,y=g.uniform(-.8,.8),g.uniform(-.82,.3); hexd(x,y)<.90 and math.hypot(x,y-FY)>.27 and b.blob((x,y,hz(x,y)),g.uniform(.012,.030),'oro' if k%4==0 else 'roca2',(1,1,.7),amp=.5,sub=1,seed=k)
    put(w.mesh('farallon')); put(b.mesh('filon')); [put(x) for x in finas()]; fin_losa('losa_filon_0',hz,hojas(hz,[(1,-.67,-.10,0,.80),(0,.68,-.08,1,.80),(4,-.58,-.46,2,.75)]))
def gajo(b,P,m,e=.0045):   # panel con algo de grueso: cerrado, para que la luz caiga por el lado bueno
    V_=[Vector(p) for p in P]; k=(V_[1]-V_[0]).cross(V_[2]-V_[0]).normalized()*e; n=len(P); b.add([tuple(v) for v in V_]+[tuple(v-k) for v in V_],[tuple(range(n)),tuple(range(2*n-1,n-1,-1))]+[(i,i+n,(i+1)%n+n,(i+1)%n) for i in range(n)],m)
def casona(b,x,y,z,s,g,techo):   # casa redonda con techo de telas y farolillo en la punta
    q=B(); h_=B(); q.cyl((0,0,-.02),.108,.102,.050,'piedra',16); torno(q,[(.088,.03),(.092,.07),(.088,.128)],(0,0,0),'muro',16); n=12; R=lambda r,a,h:(r*math.cos(a),r*math.sin(a),h)
    for i in range(n): a,c=2*math.pi*i/n,2*math.pi*(i+1)/n; mm=techo if i%2 else 'lana'; gajo(q,[R(.128,a,.112),R(.128,c,.112),R(.070,c,.178),R(.070,a,.178)],mm); gajo(q,[R(.070,a,.178),R(.070,c,.178),R(.012,c,.262),R(.012,a,.262)],mm); gajo(q,[R(.129,a,.113),R(.127,(a+c)/2,.086),R(.129,c,.113)],mm,.0030)
    q.cyl((0,0,.255),.006,.005,.045,'madera',5); q.cyl((0,0,.298),.017,.017,.026,'ventana',8); q.cyl((0,0,.324),.024,.002,.018,'oxido',8); q.box((0,-.090,.030),(.040,.010,.066),'madera'); [q.box((.090*math.cos(a),.090*math.sin(a),.066),(.012,.030,.030),'ventana',a) for a in(-.75,-2.39,.6,2.5)]; mete(b,q,x,y,z,s,g)
if quiere('losa_aldea'):   # la aldea de las linternas: plaza, casas redondas y guirnaldas de luces
    o,hz=pinta_losa('pasto',lambda X,Y,x,y,d:(.030+.060*fbm(X+9,Y+3,1.7,3))*sst(.30,.62,math.hypot(x,(y+.16)*.92)),26); b=B(); g=random.Random(11); b.cyl((0,-.13,.078),.292,.286,.034,'piedra',26); b.cyl((0,-.13,.112),.270,.270,.0040,'patio',26); [b.box((.165*math.cos(a),-.13+.165*math.sin(a),.1165),(.052,.030,.0028),'adoquin',a) for a in[k*2*math.pi/16 for k in range(16)]]
    for x,y,s,a,m in((-.44,.27,1.28,.45,'telaA'),(.0,.46,1.50,0,'telaD'),(.44,.27,1.28,-.45,'telaC'),(-.60,-.05,.92,.9,'telaC'),(.60,-.05,.92,-.9,'telaA')): casona(b,x,y,hz(x,y)-.006,s,a,m)
    P=[(-.30,.09),(.30,.09),(.315,-.36),(-.315,-.36)]; [b.cyl((x,y,hz(x,y)-.02),.0095,.0080,.330,'madera',6) for x,y in P]; [b.blob((x,y,hz(x,y)+.315),.0130,'oro',amp=0,sub=1) for x,y in P]
    for i,j in((0,1),(1,2),(3,0)):   # guirnaldas
        A,D=P[i],P[j]; za,zd=hz(*A)+.300,hz(*D)+.300; pt=lambda t:(A[0]+(D[0]-A[0])*t,A[1]+(D[1]-A[1])*t,za+(zd-za)*t-.30*t*(1-t)); tubo_(b,[pt(k/8) for k in range(9)],.0022,'cuerda',4)
        for k in range(1,6): X,Y,Z=pt(k/6); b.cyl((X,Y,Z-.030),.0125,.0125,.021,'ventana',7); b.cyl((X,Y,Z-.009),.0150,.0050,.0070,('telaB','telaA','telaD')[k%3],7)
    for x,y,a in((-.17,.16,.3),(.18,.17,-.4)): q=B(); q.box((0,0,0),(.120,.050,.042),'madera'); [q.cyl((s_*.054,r*.028,0),.0045,.0045,.100+.016*(r>0),'madera',4) for s_ in(-1,1) for r in(-1,1)]; h_=B(); doble([(-.070,-.050,.092),(.070,-.050,.092),(.070,.044,.122),(-.070,.044,.122)],[(0,1,2,3)],'telaB' if a>0 else 'telaD',h_,.002); [q.blob((-.036+.024*k,0,.048),.012,('ambar','queso','telaB')[k%3],amp=.2,sub=1,seed=k) for k in range(4)]; mete(b,q,x,y,hz(x,y)-.004,1.15,a); mete(HJ,h_,x,y,hz(x,y)-.004,1.15,a)
    [b.blob((x,y,hz(x,y)+.012),g.uniform(.026,.040),'hoja2',(1.2,1.1,.8),amp=.5,sub=1,seed=k) for k,(x,y) in enumerate(((-.30,.36),(.30,.38),(-.70,.16),(.70,.16),(-.46,-.52),(.47,-.52)))]; put(b.mesh('aldea')); [put(x) for x in finas()]
    fin_losa('losa_aldea_0',hz,hojas(hz,[(3,-.22,.68,0,.95),(4,.24,.68,1,.95),(3,-.66,.40,2,.80),(4,.67,.42,0,.80),(0,-.02,.80,1,.85)]),ficha=False)
if quiere('losa_consulado'):   # el Consulado del Mar: lonja redonda con cúpula verde y seis embarcaderos, uno hacia cada esquina
    limpia(); b=B(); w=B(); g=random.Random(3); [w.blob((.47*math.cos(a)*(1+.05*(k%3)),.47*math.sin(a)*(1+.05*(k%3)),-.03),.115+.02*(k%2),'piedra',(1,1,.80),amp=.5,sub=1,seed=k) for k,a in enumerate([2*math.pi*k/17 for k in range(17)])]; b.cyl((0,0,-.14),.50,.475,.205,'piedra',30); b.cyl((0,0,.065),.455,.455,.010,'patio',30); [b.box((.41*math.cos(a),.41*math.sin(a),.0745),(.085,.018,.0030),'adoquin',a) for a in[2*math.pi*k/24 for k in range(24)]]
    for k in range(6):   # embarcaderos hacia las esquinas de la losa
        a=math.pi/6+k*math.pi/3; C,S=math.cos(a),math.sin(a); [b.box((r*C,r*S,.044),(.058,.120,.016),'madera',a+.015*((r*90)%3-1)) for r in[.50+.064*i for i in range(6)]]
        for r in(.58,.80): [b.cyl((r*C-q*.062*S,r*S+q*.062*C,-.10),.014,.012,.210,'tronco',7) for q in(-1,1)]
        farolillo(b,.835*C-.060*S,.835*S+.060*C,.050,.105,1.5)
    b.cyl((0,.02,.075),.285,.275,.034,'marmol',28); b.cyl((0,.02,.109),.215,.215,.165,'muro',28); [b.cyl((.250*math.cos(a),.02+.250*math.sin(a),.109),.0135,.0110,.150,'marmol',8) for a in[2*math.pi*k/16+.196 for k in range(16)]]; torno(b,[(.215,.259),(.282,.259),(.290,.272),(.290,.288),(.215,.300)],(0,.02,0),'marmol',32)
    for k in range(12): a=2*math.pi*k/12; b.box((.2155*math.cos(a),.02+.2155*math.sin(a),.150),(.0060,.036,.074),'ventana',a)
    b.cyl((0,.02,.292),.190,.186,.052,'muro',26); [b.box((.1885*math.cos(a),.02+.1885*math.sin(a),.306),(.0060,.030,.026),'ventana',a) for a in[2*math.pi*k/10+.31 for k in range(10)]]; torno(b,[(.200,.342),(.196,.372),(.178,.418),(.140,.462),(.085,.492),(.036,.502)],(0,.02,0),'verdin',28); [tubo_(b,[(r*1.012*math.cos(a),.02+r*1.012*math.sin(a),z+.002) for r,z in((.200,.342),(.196,.372),(.178,.418),(.140,.462),(.085,.492),(.036,.502))],.0050,'oro',4) for a in[2*math.pi*k/8 for k in range(8)]]
    b.cyl((0,.02,.500),.042,.040,.012,'marmol',12); b.cyl((0,.02,.512),.028,.028,.052,'ventana',10); [b.cyl((.033*math.cos(a),.02+.033*math.sin(a),.512),.0040,.0040,.052,'marmol',5) for a in[2*math.pi*k/6 for k in range(6)]]; torno(b,[(.042,.564),(.030,.586),(.010,.604),(.004,.640)],(0,.02,0),'verdin',12); b.blob((0,.02,.650),.0135,'oro',amp=0,sub=1)
    b.box((0,-.268,.075),(.130,.070,.034),'marmol'); b.box((0,-.198,.109),(.062,.014,.104),'oscura'); [b.cyl((s_*.052,-.285,.109),.0110,.0095,.132,'marmol',8) for s_ in(-1,1)]; b.add([(-.078,-.302,.241),(.078,-.302,.241),(0,-.302,.288),(-.078,-.190,.241),(.078,-.190,.241),(0,-.190,.288)],[(0,1,2),(3,5,4),(0,2,5,3),(1,4,5,2),(0,3,4,1)],'marmol'); [b.blob((0,-.306,.258),.0125,'oro',(1.6,.4,.8),amp=0,sub=1)]
    for x,y,s in((-.34,-.12,1.25),(-.38,-.05,1.15),(-.31,-.20,1.1),(.33,.25,1.2),(-.29,.29,1.15)): barril(b,x,y,.075,s)
    for x,y,a in((.36,-.10,.3),(.31,-.20,.8)): b.box((x,y,.075),(.088,.066,.046),'madera',a); [b.blob((x+.020*(k-1),y+.006*(k%2),.124),.0155,'ambar' if a<.5 else 'plata',(1.3,.8,.7),amp=.3,sub=1,seed=k) for k in range(3)]
    x,y=.02,-.40; b.cyl((x+.20,y+.04,.075),.0090,.0080,.200,'madera',6); cil(b,(x+.13,y+.04,.268),(x+.27,y+.04,.268),.0050,.0050,'cromo',5); [(cil(b,(x+.20+s_*.066,y+.04,.268),(x+.20+s_*.066,y+.04,.170),.0014,.0014,'cuerda',4),b.cyl((x+.20+s_*.066,y+.04,.160),.030,.034,.009,'oro',10)) for s_ in(-1,1)]; b.blob((x+.266,y+.04,.177),.016,'ambar',(1.2,1,.8),amp=.3,sub=1)   # balanza
    put(w.mesh('rocas')); put(b.mesh('consulado')); [put(x) for x in finas()]; fin_losa('losa_consulado_0',lambda x,y:.075,[(6,-.10,-.38,.075,.5,1.0),(6,-.40,.10,.075,2.4,.95)],ficha=False)

# ---------- en el mar ----------
if quiere('cardumen'):   # un banco de atunes que salta, con espuma y dos gaviotas
    b=B(); w=B(); g=random.Random(2); [w.blob((r*math.cos(a),r*math.sin(a),.002),g.uniform(.018,.034),'sal',(1.5,1.2,.26),amp=.5,sub=1,seed=k) for k,(a,r) in enumerate([(g.uniform(0,6.28),g.uniform(.10,.40)) for _ in range(34)])]
    for x,y,z,s,a,i in((-.20,-.06,.095,1.75,.35,.55),(.13,-.17,.075,1.55,-.25,-.42),(.03,.14,.115,1.85,.10,.10),(.31,.07,.055,1.40,.55,.75),(-.33,.17,.045,1.35,-.35,-.60)): atun_(b,x,y,z,s,a,i)
    for x,y,z,a in((-.10,.34,.34,.6),(.26,.32,.42,-.4)): q=B(); q.blob((0,0,0),.017,'lana',(1.7,.8,.8),amp=0,sub=1); q.blob((.030,0,.006),.0095,'lana',amp=0,sub=1); q.blob((.041,0,.004),.0045,'queso',(1.6,.8,.7),amp=0,sub=1); h_=B(); [doble([(.012,0,.004),(-.012,0,.004),(-.020,s_*.052,.030),(.006,s_*.050,.032),(-.034,s_*.094,.012)],[(0,1,2,3),(3,2,4)] if s_>0 else [(3,2,1,0),(4,2,3)],'lana',h_,.0012) for s_ in(-1,1)]; mete(b,q,x,y,z,1.35,a); mete(HJ,h_,x,y,z,1.35,a)
    limpia(); put(w.mesh('espuma',True)); put(b.mesh('cardumen')); [put(x) for x in finas()]; suelta('cardumen',list(col.objects),.08,40)
PT={1:((0,0),),2:((-.5,.5),(.5,-.5)),3:((-.55,.55),(0,0),(.55,-.55)),4:((-.5,-.5),(.5,.5),(-.5,.5),(.5,-.5)),5:((-.55,-.55),(.55,.55),(0,0),(-.55,.55),(.55,-.55)),6:((-.5,-.6),(-.5,0),(-.5,.6),(.5,-.6),(.5,0),(.5,.6))}
for n in range(1,7):   # boya con la cara del dado que trae los atunes a ese caladero
    if quiere('boya_d'):
        b=B(); b.cyl((0,0,-.05),.112,.118,.060,'corte1',16); b.cyl((0,0,.010),.118,.104,.022,'telaA',16); b.box((0,0,.024),(.150,.150,.120),'corte2',0,.97); [b.cyl((x*.050,y*.050,.1432),.0165,.0165,.0032,'marfil',9) for x,y in PT[n]]; m={1:2,2:3,3:1,4:1,5:3,6:2}[n]
        [(b.cyl((x*.050,-.0765,.084+y*.040),.0140,.0140,.0040,'marfil',8,'y')) for x,y in PT[n]]; tubo_(b,[(.118*math.cos(t),.118*math.sin(t),.004) for t in[2*math.pi*i/16 for i in range(16)]],.0070,'cuerda',4,True); limpia(); put(b.mesh('boya')); suelta(f'boya_d{n}',list(col.objects),.05,34)

# ---------- señales de lo que enseña cada aldea, y gallardetes de los encargos ----------
if quiere('senal'):
    b=B(); b.cyl((0,0,0),.036,.030,.016,'piedra',10); b.cyl((0,0,.012),.0062,.0050,.215,'cromo',6); [cil(b,(-.052*C,-.052*S,.158),(.052*C,.052*S,.158),.0026,.0026,'cromo',5) for C,S in((1,0),(0,1))]; [b.blob((.052*C,.052*S,.158),.0065,'oro',amp=0,sub=1) for C,S in((1,0),(-1,0),(0,1),(0,-1))]; doble([(-.070,0,.232),(-.044,0,.258),(-.030,0,.236),(.050,0,.238),(.050,0,.254),(.086,0,.230),(.050,0,.206),(.050,0,.222),(-.030,0,.224),(-.044,0,.202)],[(0,2,1),(0,9,8,2),(8,7,3,2),(6,5,4)],'oro',None,.0035); sola('senal_viento',[b.mesh('v')]+finas(),.05,34,0)
    b=B(); b.box((0,.0,.020),(.120,.046,.022),'madera',.0); [(b.cyl((s_*.034,r*.030-.005,.024),.0240,.0240,.010,'oscura',10,'y'),b.cyl((s_*.034,r*.030-.006,.024),.0080,.0080,.012,'cromo',6,'y')) for s_ in(-1,1) for r in(-1,1)]; torno_=[(.0010,-.070),(.0200,-.066),(.0225,-.040),(.0190,.010),(.0165,.070),(.0205,.074),(.0205,.084),(.0115,.084),(.0105,.040)]; q=B(); torno(q,torno_,(0,0,0),'oxido',11); q.v=[(p[2],p[1],p[0]) for p in q.v]; q.f=[f[::-1] for f in q.f]; mete(b,inclina(q,.22),.004,0,.066,1.05); [b.blob((-.070+.0*k+.024*(k%2),-.050+.012*(k//2),.012+.017*(k==2)),.0125,'num',amp=0,sub=1) for k in range(3)]; sola('senal_polvora',b.mesh('c'),.05,34,0)
    b=B(); b.cyl((0,0,0),.036,.030,.016,'piedra',10); b.cyl((0,0,.012),.0065,.0055,.172,'oro',7); cil(b,(-.064,0,.176),(.064,0,.176),.0038,.0038,'oro',6); b.blob((0,0,.192),.0095,'oro',amp=0,sub=1)
    for s_ in(-1,1): [cil(b,(s_*.064,0,.174),(s_*.064+.024*math.cos(t),.024*math.sin(t),.100),.0010,.0010,'cuerda',3) for t in(.5,2.6,4.7)]; b.cyl((s_*.064,0,.092),.0200,.0290,.0085,'oro',10)
    b.cyl((-.064,0,.1005),.0130,.0130,.0055,'doblon',9); b.cyl((-.062,.003,.106),.0130,.0130,.0055,'doblon',9); b.blob((.064,0,.110),.0145,'lana',(1.2,1,.85),amp=.3,sub=1); sola('senal_trueque',b.mesh('b'),.05,34,0)
for k,m,o in(('calas','negro',0),('almadraba','telaA',1),('ambar','telaC',2)):
    if not quiere('gallardete'): continue
    b=B(); b.cyl((0,0,0),.056,.050,.016,'corte1',14); b.cyl((0,0,.016),.040,.034,.010,'oro',14); b.cyl((0,0,.022),.0058,.0046,.268,'madera',6); b.blob((0,0,.296),.0110,'oro',amp=0,sub=1); n=8; v=[]
    for i in range(n+1): t=i/n; X=.006+.176*t; Y=.011*math.sin(t*6.6)*(.3+t); h_=.052*(1-.55*t); v+=[(X,Y,.236+h_),(X,Y,.236-h_+(.030 if i==n else 0)*0)]
    v[2*n]=(v[2*n][0],v[2*n][1],.236+.030); v[2*n+1]=(v[2*n+1][0],v[2*n+1][1],.236-.030); v.append((.140,v[2*n-3][1],.236)); doble(v,[(2*i,2*i+2,2*i+3,2*i+1) for i in range(n-1)]+[(2*(n-1),2*n,2*n+2),(2*(n-1),2*n+2,2*(n-1)+1),(2*(n-1)+1,2*n+2,2*n+1)],m)
    ex=.056; b.cyl((ex,-.0100,.238),.0300,.0300,.0060,'oro',14,'y'); b.cyl((ex,-.0125,.238),.0250,.0250,.0060,'marfil' if o!=2 else 'oscura',14,'y'); y0=-.0165
    if o==0: b.blob((ex,y0,.236),.0125,'negro',(.85,.45,1.15),amp=0,sub=1); [b.blob((ex+.013*math.cos(t),y0,.245+.007*math.sin(t)),.0075,'negro',(1,.4,1),amp=0,sub=1) for t in(0,.8,1.6,2.4,3.14)]
    if o==1: q=B(); atun_(q,0,0,0,.24,0); mete(b,q,ex,y0,.238,1,0)
    if o==2: b.blob((ex,y0,.234),.0130,'ambar',(1,.55,1.1),amp=.1,sub=1); b.cyl((ex,y0,.243),.0085,.0010,.0150,'ambar',7)
    sola('gallardete_'+k,[b.mesh('g')]+finas(),.05,36,0)
