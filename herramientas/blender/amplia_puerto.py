# El barco que hace los cambios en los puertos y los fardos que lleva: uno por recurso y por género. Lo ejecuta amplia.py con GRUPO=puerto
_c=open('amplia_caminos.py').read(); exec(_c.split('# ---------- losas ----------')[0])
nm('espuma',(.72,.80,.80),(.93,.97,.96),14,rough=(.55,.9),bump=.6,bscale=40,ao=False); nm('papel',(.70,.60,.42),(.88,.79,.60),11,rough=(.6,.9),bump=.3,bscale=50)
def guarda(n,b,dist=.05): limpia(); put(b.mesh(n)); [put(x) for x in finas()]; suelta(n,list(col.objects),dist,44,suelo=0)
def aspa(b,x,r,z,m='cuerda',n=12,sq=1.):   # cuerda alrededor de un fardo, en el plano yz
    tubo_(b,[(x,r*math.cos(t),z+r*sq*math.sin(t)) for t in[2*math.pi*i/n for i in range(n)]],.0042,m,5,True)

# ---------- el barco ----------
if quiere('mercante'):   # coca panzuda: casco a tingladillo, cubierta despejada a proa para la carga, toldo a popa y vela a franjas con la oveja
    b=B(); n=19; k=9; L=.235; an=lambda t:.092*max(.03,(1-abs(t)**(2.5 if t<0 else 2.2))); bo=lambda t:.066+.050*t*t+.018*sst(.72,1,t)+.012*sst(-.6,-1,t); T=[i/(n-1)*2-1 for i in range(n)]; hd=lambda t:.110+.012*t*t
    for a_,z_,m in((0,3,'madera'),(3,5,'oscura'),(5,8,'madera')):   # tres bandas de tablas
        b.add([(t*L,-an(t)*math.cos(math.pi*j/16),bo(t)-hd(t)*math.sin(math.pi*j/16)**.62) for t in T for j in range(k)],[(i*k+j,(i+1)*k+j,(i+1)*k+j+1,i*k+j+1) for i in range(n-1) for j in range(a_,z_)],m)
        b.add([(t*L,an(t)*math.cos(math.pi*j/16),bo(t)-hd(t)*math.sin(math.pi*j/16)**.62) for t in T for j in range(k)],[(i*k+j,i*k+j+1,(i+1)*k+j+1,(i+1)*k+j) for i in range(n-1) for j in range(a_,z_)],m)
    CB=.052; X=[t for t in T if abs(t)<.93]   # cubierta de tablas claras
    for q in range(7):
        u0,u1=-1+2*q/7+.03,-1+2*(q+1)/7-.03; b.add([(t*L,u*max(.004,an(t)-.006),CB+.0008*(q%2)) for t in X for u in(u0,u1)],[(2*i,2*i+2,2*i+3,2*i+1) for i in range(len(X)-1)],'corte1' if q%2 else 'corte2')
    for s_ in(-1,1): b.add([p for t in X for p in((t*L,s_*max(.004,an(t)-.005),CB-.002),(t*L,s_*max(.004,an(t)-.004),bo(t)-.002))],[(2*i,2*i+2,2*i+3,2*i+1) if s_>0 else (2*i,2*i+1,2*i+3,2*i+2) for i in range(len(X)-1)],'corte2')
    for s_ in(-1,1):   # regala clara y cinta verde mar
        for dz,h_,e,m in((-.004,.012,.0075,'marfil'),(-.034,.017,.0060,'telaA')):
            v=[]
            for t in T: w=an(t)*(1 if dz>-.02 else .985); z=bo(t)+dz; v+=[(t*L*1.012,s_*(w+e),z),(t*L*1.012,s_*(w+e),z+h_),(t*L*1.012,s_*max(.001,w-.006),z+h_),(t*L*1.012,s_*max(.001,w-.006),z)]
            b.add(v,[(4*i+j,4*i+4+j,4*i+4+(j+1)%4,4*i+(j+1)%4) for i in range(n-1) for j in range(4)],m)
    b.box((.070,0,CB),(.108,.096,.0075),'oscura'); b.box((.070,0,CB+.0060),(.092,.080,.0035),'tronco')   # brazola de la bodega
    b.box((-.168,0,CB),(.094,.120,.030),'madera',0,.98); b.box((-.168,0,CB+.030),(.104,.130,.006),'corte1'); b.box((-.1205,0,CB+.002),(.004,.030,.027),'oscura')   # alcázar
    for s_ in(-1,1): [b.cyl((x,s_*.057,CB+.036),.0032,.0028,.082,'madera',6) for x in(-.212,-.126)]
    for q in range(8):   # toldo a franjas, algo combado
        x0,x1=-.222+.0135*q,-.222+.0135*(q+1); z=lambda y:CB+.120+.022*(1-(y/.070)**2); Y=[-.072,-.048,-.024,0,.024,.048,.072]
        doble([(x,y,z(y)) for y in Y for x in(x0,x1)],[(2*i,2*i+1,2*i+3,2*i+2) for i in range(6)],'telaB' if q%2 else 'lana'); [doble([(x0,s_*.072,z(.072)),(x1,s_*.072,z(.072)),((x0+x1)/2,s_*.075,z(.072)-.013)],[(0,1,2)],'telaB' if q%2 else 'lana') for s_ in(-1,1)]
    b.box((-.2335,0,CB+.036),(.006,.010,.066),'madera'); b.cyl((-.2335,0,CB+.100),.0095,.0095,.019,'ventana',7); b.cyl((-.2335,0,CB+.119),.0135,.0010,.011,'cromo',7); b.cyl((-.2335,0,CB+.096),.0120,.0120,.004,'cromo',7)   # farol de popa
    b.box((-.243,0,-.030),(.012,.011,.100),'oscura')   # timón
    cil(b,(.196,0,.112),(.292,0,.158),.0068,.0036,'madera',6); b.blob((.249,0,.112),.0150,'lana',(1.1,.9,.95),amp=.35,fr=9,sub=2,seed=3); b.blob((.263,0,.108),.0095,'negro',(1.15,.75,1),amp=0,sub=2); [b.blob((.256,s_*.0125,.113),.0060,'negro',(.7,1.3,.45),amp=0,sub=1) for s_ in(-1,1)]   # mascarón de oveja
    MX=-.050; b.cyl((MX,0,CB),.0085,.0055,.350,'madera',8); b.cyl((MX,0,CB+.286),.0215,.0180,.020,'oscura',10); b.cyl((MX,0,CB+.304),.0225,.0225,.004,'corte1',10); b.cyl((MX+.006,-.118,CB+.262),.0050,.0050,.236,'madera',6,'y')   # mástil con cofa y verga
    nx,nz=12,9; V=[]; Z0,Z1=CB+.066,CB+.260; bul=lambda u,w:MX+.012+.074*(1-abs(u)**2.2)*math.sin(math.pi*(w*.86+.07))**.75; an_=lambda w:.112-.010*math.sin(math.pi*w)
    for i in range(nx+1):
        for j in range(nz+1): u,w=i/nx*2-1,j/nz; V.append((bul(u,w),u*an_(w),Z0+(Z1-Z0)*w+.012*(1-u*u)*(1-w)))
    for q in range(6): b.add(V,[(i*(nz+1)+j,(i+1)*(nz+1)+j,(i+1)*(nz+1)+j+1,i*(nz+1)+j+1) for i in range(2*q,2*q+2) for j in range(nz)],'lana' if q%2 else 'telaA')
    def en_vela(y,z,r,m,sx=1.,sz=1.,e=.0025):   # insignia cosida a las dos caras de la vela
        for s_ in(1,-1):
            c=[(y,z)]+[(y+r*sx*math.cos(2*math.pi*i/14),z+r*sz*math.sin(2*math.pi*i/14)) for i in range(14)]; b.add([(bul(p/an_((h-Z0)/(Z1-Z0)),(h-Z0)/(Z1-Z0))+s_*e,p,h) for p,h in c],[(0,1+i,1+(i+1)%14) if s_>0 else (0,1+(i+1)%14,1+i) for i in range(14)],m)
    ZM=(Z0+Z1)/2+.006
    for a_ in range(9): en_vela(.031*math.cos(a_*.698),ZM+.012+.027*math.sin(a_*.698),.0165,'marfil',e=.0030)
    en_vela(0,ZM+.012,.032,'marfil',e=.0036); en_vela(0,ZM-.002,.0195,'negro',.82,1.12,.0050); [en_vela(s_*.0265,ZM+.007,.0110,'negro',1.15,.55,.0044) for s_ in(-1,1)]; [en_vela(s_*.0072,ZM+.004,.0038,'marfil',e=.0066) for s_ in(-1,1)]
    for s_ in(-1,1): cil(b,(MX,0,CB+.284),(MX-.030,s_*.086,.075),.0014,.0014,'cuerda',4); cil(b,(MX,0,CB+.284),(MX+.040,s_*.086,.072),.0014,.0014,'cuerda',4); cil(b,(MX+.010,s_*.110,Z0+.004),(MX-.060,s_*.074,.080),.0012,.0012,'cuerda',4)
    cil(b,(MX,0,CB+.330),(.284,0,.154),.0014,.0014,'cuerda',4); doble([(MX,0,CB+.398),(MX,0,CB+.362),(MX-.030,.004,CB+.387),(MX-.074,-.004,CB+.374)],[(0,1,2),(0,2,3)],'telaB')
    b.cyl((.158,-.030,CB),.0125,.0125,.024,'oxido',9); b.cyl((.158,-.030,CB+.024),.0105,.0105,.002,'madera',9); tubo_(b,[(.163+.015*math.cos(t),.026+.015*math.sin(t),CB+.006) for t in[2*math.pi*i/10 for i in range(10)]],.0048,'cuerda',4,True)
    limpia(); me=b.mesh('mercante'); s_=[b.names.index(x) for x in('lana','telaA','madera','oscura') if x in b.names]; me.polygons.foreach_set('use_smooth',[p in s_ for p in b.m]); put(me); [put(x) for x in finas()]; suelta('mercante',list(col.objects),.08,44)

# ---------- la carga: cada fardo cabe en 0,075 x 0,060 ----------
def sobre(b): b.box((0,0,0),(.076,.062,.006),'madera'); [b.box((x,0,.006),(.012,.062,.003),'corte2') for x in(-.028,0,.028)]   # palé
if quiere('fardo_madera'):
    b=B()
    for y,z in((-.0185,.0160),(.0185,.0160),(0,.0470)): b.cyl((-.044,y,z),.0172,.0166,.088,'tronco',11,'x'); [b.cyl((x,y,z),.0150,.0145,.0014,'corte1',11,'x') for x in(-.0450,.0436)]; [b.cyl((x,y,z),.0085,.0080,.0022,'corte2',9,'x') for x in(-.0455,.0434)]
    [tubo_(b,[(x,-.038,.013),(x,-.0215,.052),(x,0,.0665),(x,.0215,.052),(x,.038,.013)],.0034,'cuerda',5) for x in(-.022,.022)]; guarda('fardo_madera',b)
if quiere('fardo_lana'):   # bala de lana, con mechones que se escapan
    b=B(); R_=random.Random(5)
    for i in range(4):
        for j in range(3):
            for q in range(2): b.blob((-.0270+.0180*i+R_.uniform(-.002,.002),-.0190+.0190*j,.0165+.0215*q),.0152,'lana',(1,1,1.02),amp=.35,fr=9,sub=2 if q else 1,seed=i*9+j*3+q)
    [tubo_(b,[(x,-.0355,.004),(x,-.0365,.030),(x,-.0270,.0525),(x,.0270,.0525),(x,.0365,.030),(x,.0355,.004)],.0036,'telaB',5) for x in(-.0170,.0170)]; guarda('fardo_lana',b)
if quiere('fardo_trigo'):   # gavilla atada, de pie
    b=B(); R_=random.Random(8)
    for i in range(30):
        a=i*2.4; r=math.sqrt((i+.4)/30); p=(.021*r*math.cos(a),.021*r*math.sin(a),0); c=(p[0]*.55,p[1]*.55,.034); q=(p[0]*1.75+R_.uniform(-.002,.002),p[1]*1.75,.074+R_.uniform(-.006,.006)-.010*r); cil(b,p,c,.0024,.0020,'paja',4); cil(b,c,q,.0020,.0017,'espiga',4); d=Vector(q)-Vector(c); d.normalize()
        for g in range(3): e=Vector(q)+d*(g*.0066); b.blob(tuple(e),.0046,'espiga',(1,1,1.5),amp=0,sub=1)
    tubo_(b,[(.0150*math.cos(t),.0150*math.sin(t),.035) for t in[2*math.pi*i/10 for i in range(10)]],.0044,'telaB',5,True); guarda('fardo_trigo',b)
if quiere('fardo_arcilla'):   # ladrillos apilados en aspa
    b=B(); sobre(b)
    for z in range(3):
        for q in range(3): (b.box((0,-.0190+.0190*q,.0095+.0165*z),(.0660,.0165,.0148),'ladrillo',(q-1)*.03) if z%2==0 else b.box((-.0220+.0220*q,0,.0095+.0165*z),(.0190,.0560,.0148),'ladrillo',(q-1)*.04))
    b.box((.006,-.002,.0592),(.0400,.0180,.0140),'ladrillo',.5); guarda('fardo_arcilla',b)
if quiere('fardo_mineral'):   # caja de tablas con mineral
    b=B(); R_=random.Random(3); b.box((0,0,0),(.070,.056,.030),'madera',0,1.06); [b.box((s_*.0345,0,.0005),(.0050,.0625,.0330),'corte2',0,1.02) for s_ in(-1,1)]; [b.box((0,s_*.0290,.012),(.0720,.0032,.0070),'corte1') for s_ in(-1,1)]
    [b.blob((-.0225+.0150*(i%4)+R_.uniform(-.003,.003),-.0150+.0150*(i//4),.0330+.004*(i%2)),.0125,'monte' if i%3 else 'cromo',(1.1,1,.95),amp=.60,fr=7,sub=1,seed=i) for i in range(12)]; b.blob((.002,.002,.0480),.0160,'cromo',(1.1,.95,1),amp=.60,fr=7,sub=1,seed=31); b.blob((-.016,-.005,.0450),.0110,'monte',(1,1,1),amp=.6,sub=1,seed=12); guarda('fardo_mineral',b)
if quiere('fardo_papel'):   # pliegos en rollo, atados
    b=B()
    for y,z in((-.0180,.0125),(0,.0125),(.0180,.0125),(-.0090,.0290),(.0090,.0290),(0,.0455)): b.cyl((-.036,y,z),.0095,.0095,.072,'papel',10,'x'); [b.cyl((x,y,z),.0045,.0045,.0014,'corte2',7,'x') for x in(-.0368,.0355)]
    [tubo_(b,[(x,-.0290,.008),(x,-.0185,.034),(x,0,.0580),(x,.0185,.034),(x,.0290,.008)],.0030,'telaB',5) for x in(-.020,.020)]; guarda('fardo_papel',b)
if quiere('fardo_tela'):   # tres piezas de paño
    b=B()
    for y,z,m in((-.0180,.0165,'telaA'),(.0180,.0165,'telaD'),(0,.0465,'telaC')): b.cyl((-.036,y,z),.0165,.0165,.072,m,14,'x'); b.cyl((-.043,y,z),.0045,.0045,.086,'corte1',7,'x'); [tubo_(b,[(x,y+.0105*math.cos(t),z+.0105*math.sin(t)) for t in[2*math.pi*i/9 for i in range(9)]],.0013,'lana',4,True) for x in(-.0366,.0366)]
    guarda('fardo_tela',b)
if quiere('fardo_moneda'):   # cofre abierto con monedas
    b=B(); R_=random.Random(6); b.box((0,0,0),(.064,.046,.030),'madera',0,1.04); [b.box((x,0,-.0004),(.0060,.0500,.0320),'oro',0,1.03) for x in(-.0235,.0235)]; b.box((0,-.0245,.014),(.0120,.0040,.0120),'oro')
    n=7; tapa=[(.0255+.0235*(1-math.cos(math.pi*i/(n-1)))*.5,.0320+.0310*math.sin(math.pi*i/(n-1))*1.0+.010*i/(n-1)) for i in range(n)]; [b.add([(x,y,z) for x in(-.0335,.0335) for y,z in tapa]+[(x,y+.004,z+.003) for x in(-.0335,.0335) for y,z in tapa],[(i,i+1,n+i+1,n+i) for i in range(n-1)]+[(2*n+i,3*n+i,3*n+i+1,2*n+i+1) for i in range(n-1)],'madera')]
    for i in range(20): b.cyl((R_.uniform(-.022,.022),R_.uniform(-.014,.014),.0290+.0010*i+R_.uniform(0,.002)),.0088,.0088,.0024,'doblon',9)
    guarda('fardo_moneda',b)
if quiere('espuma'):   # copo de espuma: la estela se hace con varios que encogen
    b=B(); n=16; r=[.034*(1+.16*math.sin(3*2*math.pi*i/n+1)+.10*math.sin(5*2*math.pi*i/n)) for i in range(n)]; P=[(k*r[i]*math.cos(2*math.pi*i/n),k*r[i]*math.sin(2*math.pi*i/n),z) for k,z in((1,0),(.72,.0042),(.36,.0062)) for i in range(n)]+[(0,0,.0066)]; b.add(P,[(j*n+i,j*n+(i+1)%n,(j+1)*n+(i+1)%n,(j+1)*n+i) for j in range(2) for i in range(n)]+[(2*n+i,2*n+(i+1)%n,3*n) for i in range(n)],'espuma'); limpia(); me=b.mesh('espuma'); me.polygons.foreach_set('use_smooth',[True]*len(me.polygons)); put(me); suelta('espuma',list(col.objects),.05,30)
