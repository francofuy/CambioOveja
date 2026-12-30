# Cartas de «Murallas»: tres géneros y los tres mazos de cartas de ciudad, cada uno con su esmalte. Se ejecuta detrás de escenas_cartas.py
for n_,a_,b_ in(('T',(.008,.11,.12),(.02,.23,.24)),('L',(.13,.012,.085),(.27,.03,.17)),('C',(.30,.155,.015),(.50,.28,.035))):
    nm('esm'+n_,a_,b_,3,rough=(.08,.3),coat=.6,bump=.15); nm('placa'+n_,tuple(x*.55 for x in a_),tuple(x*.52 for x in b_),5,rough=(.50,.80),bump=.4)
nm('papelM',(.78,.67,.48),(.95,.86,.68),6,bump=.35,bscale=30,rough=(.75,.95),trans=.2); nm('tinta',(.10,.055,.035),(.17,.10,.06),5,rough=(.6,.9)); nm('telaT',(.02,.23,.25),(.05,.36,.37),6,rough=(.8,1.),bump=.5,bscale=55,trans=.3); nm('telaL',(.28,.045,.19),(.44,.11,.32),6,rough=(.8,1.),bump=.5,bscale=55,trans=.3); nm('telaC',(.66,.42,.10),(.86,.60,.20),6,rough=(.8,1.),bump=.5,bscale=55,trans=.3); nm('cera',(.45,.02,.02),(.62,.05,.04),5,rough=(.15,.35),coat=.4,bump=.2); nm('cuero',(.20,.085,.035),(.34,.155,.065),8,rough=(.45,.75),bump=.6,bscale=26)
def giro(P,c,a): C,S=math.cos(a),math.sin(a); return [(c[0]+(x-c[0])*C-(z-c[1])*S,c[1]+(x-c[0])*S+(z-c[1])*C) for x,z in P]
def rueda_(b,c,r,m='oro',n=10,h=.05,ojo=.36):
    G=[]; I=[]
    for i in range(n):
        for a,q in((-.21,.80),(-.13,1),(.13,1),(.21,.80)): t=2*math.pi*i/n+a+.16; G.append((c[0]+q*r*math.cos(t),c[2]+q*r*math.sin(t))); I.append((c[0]+ojo*r*math.cos(t),c[2]+ojo*r*math.sin(t)))
    k=(c[0],c[2]); lazos(b,[(I,c[1]+h),(G,c[1]+h),(G,c[1]-h*.6),(esc(G,.95,k),c[1]-h),(esc(I,1.55,k),c[1]-h),(esc(I,1.40,k),c[1]-h*.5),(esc(I,1.18,k),c[1]-h*.5),(esc(I,1.10,k),c[1]-h*1.1),(I,c[1]-h*1.1),(I,c[1]+h)],m)
def corona_(b,c,s=1,m='oro'):
    P=[(c[0]+x*s,c[2]+z*s) for x,z in((-.25,-.17),(.25,-.17),(.32,.19),(.155,.03),(0,.27),(-.155,.03),(-.32,.19))]; k=(c[0],c[2]); lazos(b,[(P,c[1]+.05*s),(P,c[1]-.03*s),(esc(P,.92,k),c[1]-.06*s)],m,True); caja(b,(c[0],c[1]-.05*s,c[2]-.135*s),(.50*s,.05*s,.055*s),m)
    for x,z in((-.32,.19),(0,.27),(.32,.19)): elip(b,(c[0]+x*s,c[1]-.02*s,c[2]+z*s+.02*s),(.040*s,.035*s,.040*s),m,0,2)
    for x,q in((-.15,'esmT'),(0,'rojo'),(.15,'esmL')): elip(b,(c[0]+x*s,c[1]-.07*s,c[2]-.035*s),(.035*s,.022*s,.045*s),q,0,2)
def moneda_(b,c,r,a=0,oveja=False,plano=0):   # de canto (plano=1, tumbada) o de frente
    x,y,z=c
    if plano: cil(b,(x,y,z),(x,y,z+r*.30),r,r,'oro',20); cil(b,(x,y,z+r*.30),(x,y,z+r*.34),r*.80,r*.78,'oro',20); return
    P=[(x+r*math.cos(t),z+r*math.sin(t)) for t in[2*math.pi*i/28 for i in range(28)]]; lazos(b,[(P,y+r*.12),(P,y-r*.10),(esc(P,.94),y-r*.16),(esc(P,.84),y-r*.16),(esc(P,.80),y-r*.09)],'oro'); lazos(b,[(esc(P,.82),y-r*.05),(esc(P,.80),y-r*.10)],'oro',True)
    if oveja: cabeza_oveja(b,(x,y-r*.14,z+.02*r),r*1.25)
def montones_(b,L,y0=-.30,s=.13):
    R=random.Random(4)
    for x,y,n in L:
        for k in range(n): moneda_(b,(x+R.uniform(-.010,.010),y0+y+R.uniform(-.010,.010),L0+k*s*.34),s,0,False,1)
L0=1.10
def rollo_(b,c,s,m,l=1.,a=0):   # rollo de tela tumbado, con la punta suelta
    x,y,z=c; C,S=math.cos(a)*l*s,math.sin(a)*l*s; cil(b,(x-C,y,z-S),(x+C,y,z+S),.20*s,.20*s,m,22)
    for q in(-1,1): cil(b,(x+q*C*.99,y,z+q*S*.99),(x+q*C*1.05,y,z+q*S*1.05),.055*s,.055*s,'corte1',12); [tubo(b,[(x+q*(C*1.005),y+rr2*math.cos(t),z+q*S+rr2*math.sin(t)) for t in[2*math.pi*i/16 for i in range(16)]],.010*s,m,5,True) for rr2 in(.10*s,.155*s)]
def pergamino_(b,x,y,z0,z1,w,lineas=True,sello=False,m='papelM'):
    n=12; v=[]
    for i in range(n+1):
        for j in range(7): u,h=i/n,j/6*2-1; v.append((x+h*w,y+.030*math.sin(u*math.pi)+.012*math.sin(h*4+u*5),z0+(z1-z0)*u))
    b.add(v,[(i*7+j,(i+1)*7+j,(i+1)*7+j+1,i*7+j+1) for i in range(n) for j in range(6)],m)
    for z in(z0,z1): cil(b,(x-w*1.04,y-.045,z),(x+w*1.04,y-.045,z),.062,.062,m,18); [cil(b,(x+q*w*1.04,y-.045,z),(x+q*(w*1.04+.07),y-.045,z),.034,.034,'oro',12) for q in(-1,1)]
    if lineas: R=random.Random(8); [caja(b,(x-w*.80+l*.5+(0),y-.035,z1-.20-k*.115),(l,.010,.022),'tinta') for k,l in enumerate([w*R.uniform(1.05,1.6) for _ in range(int((z1-z0-.42)/.115))])]
    if sello: cil(b,(x+w*.52,y-.03,z0+.26),(x+w*.52,y-.085,z0+.26),.115,.105,'cera',20); elip(b,(x+w*.52,y-.085,z0+.26),(.062,.02,.062),'cera',0,2); [caja(b,(x+w*.52+q*.045,y-.03,z0+.10),(.045,.012,.20),'rojo',q*.18) for q in(-1,1)]
def cabeza_carnero(b,c,s=1,casco='cromo',cresta='rojo',ojos=True):
    x,y,z=c
    for k in range(20): a=k*2.4; r=.26*math.sqrt(k/20); elip(b,(x+r*math.cos(a)*s*1.1,y+.02*s,z+(-.02+r*math.sin(a))*s),(.115*s,.11*s,.115*s),'lana',0,2,.45,9,k)
    elip(b,(x,y-.15*s,z-.12*s),(.150*s,.12*s,.215*s),'negro',0,3)
    for q in(-1,1):
        P=[(x+q*(.20+.09*u)*s,y-(.05+.16*math.sin(u*3.0))*s,0) for u in[0]]; P=[(x+q*(.19+.21*math.sin(.4+u*4.6)*(1-.35*u)+.04)*s,y-.06*s-.10*u*s,z+(.06+.21*math.cos(.4+u*4.6)*(1-.35*u))*s) for u in[i/16 for i in range(17)]]; tubo(b,P,lambda u:s*.068*(1-.72*u),'corte1',10)
        if ojos: elip(b,(x+q*.060*s,y-.255*s,z-.055*s),(.036*s,.022*s,.040*s),'marfil',0,2); elip(b,(x+q*.053*s,y-.276*s,z-.060*s),(.016*s,.011*s,.019*s),'num',0,2)
        else: tubo(b,[(x+q*(.030+.060*u)*s,y-.258*s,z+(-.055-.018*math.sin(u*math.pi))*s) for u in[i/6 for i in range(7)]],.008*s,'marfil',5)
    torno(b,[(.225*s,0),(.220*s,.07*s),(.175*s,.17*s),(.085*s,.24*s),(.01,.255*s)],(x,y-.03*s,z+.055*s),casco,28,.95); torno(b,[(.215*s,-.01*s),(.248*s,.01*s),(.248*s,.045*s),(.215*s,.06*s)],(x,y-.03*s,z+.045*s),casco,28,.95); caja(b,(x,y-.255*s,z+.03*s),(.045*s,.03*s,.15*s),casco)
    if cresta:
        for i in range(11): t=math.pi*(-.02+.60*i/10); elip(b,(x,y-.03*s-.225*s*math.cos(t),z+.10*s+.245*s*math.sin(t)),(.040*s,.055*s,.075*s),cresta,0,2,.2,8,i)
ICON.update({'taller':lambda b,c,s:rueda_(b,(c[0],c[1],c[2]),.27*s,'oro',8,.045),'lonja':lambda b,c,s:ovillo_(b,(c[0],c[1]-.02,c[2]),.235*s),'concejo':lambda b,c,s:corona_(b,(c[0],c[1],c[2]-.03*s),.80*s),
'papel':lambda b,c,s:pergamino_(b,c[0],c[1],c[2]-.20*s,c[2]+.20*s,.17*s,False),'paño':lambda b,c,s:rollo_(b,(c[0],c[1],c[2]),.95*s,'telaL',.26,.25),'moneda':lambda b,c,s:moneda_(b,(c[0],c[1],c[2]),.25*s)})
def marco_g(f):   # marcos de los géneros: rollos de papel, trenza de tela, monedas
    b=B(); lazos(b,[(rr(0),.55),(rr(0),-.03),(rr(.03),-.07),(rr(.14),-.07),(rr(.17),-.04),(rr(.175),.56)],{'papel':'oscura','paño':'cuerda','moneda':'oscura'}[f]); pon(b,'marco',True); b=B()
    if f=='papel':
        L,p=camino_borde(.088,.225)
        for x,z,a in L: d=Vector((math.cos(a),0,math.sin(a)))*p*.42; c=Vector((x,-.075,z)); cil(b,c-d,c+d,.066,.066,'papelM',12); cil(b,c-d*.10,c+d*.10,.071,.071,'cera',12)
    if f=='paño':
        L,p=camino_borde(.088,.075); C3=('telaL','telaT','telaC')
        for k,(x,z,a) in enumerate(L): q=(-1,0,1)[k%3]; elip(b,(x-q*.026*math.sin(a),-.075-.020*(k%2),z+q*.026*math.cos(a)),(.078,.052,.046),C3[k%3],a+q*.45,2)
    if f=='moneda':
        L,p=camino_borde(.088,.118)
        for k,(x,z,a) in enumerate(L): cil(b,(x,-.05,z),(x-.012,-.085-.012*(k%2),z),.074,.074,'oro',18); cil(b,(x-.012,-.085-.012*(k%2),z),(x-.012,-.094-.012*(k%2),z),.052,.050,'oro',18)
    pon(b,'adorno',f=='paño',0 if f=='paño' else .008)
def carta_c(g,t,sub,punto=False): cl='TLC'[g]; marco('punto' if punto else 'oscuro'); titulo(t,sub,'placa'+cl); emblema(('taller','lonja','concejo')[g],'esm'+cl,'oro')
def punto_luz(p,e=9,c=(1,.62,.30),r=.06): d=bpy.data.lights.new('p','POINT'); d.energy=e; d.color=c; d.shadow_soft_size=r; o=bpy.data.objects.new('p',d); o.location=p; o.visible_camera=False; col.objects.link(o)
def mesa_(z=1.42,m='madera'):   # tablero visto de frente
    b=B(); [caja(b,(-.885+k*.354,-.05,z-.05),(.342,1.0,.10),m) for k in range(6)]; caja(b,(0,-.53,z-.15),(2.12,.05,.11),'oscura'); caja(b,(0,-.45,(z+.77)/2),(2.12,.05,z-1.17),'oscura'); pon(b,'mesa',False,.012)
def pared_(m='muro',y=.40,vigas=True):
    b=B(); b.add([(-1.3,y,.6),(1.3,y,.6),(1.3,y,3.45),(-1.3,y,3.45)],[(0,1,2,3)],m)
    if vigas: caja(b,(0,y-.05,2.98),(2.6,.12,.13),'oscura'); [caja(b,(x,y-.04,2.0),(.12,.10,2.6),'oscura') for x in(-.98,.98)]
    pon(b,'pared',False,.01)
def c_papel():
    cielo([(0,(1.,.74,.46)),(.5,(.70,.80,.76)),(1,(.24,.44,.50))]); marco_g('papel'); titulo('Papel'); emblema('papel'); colina('hojab',.47,lambda x:2.0+.16*math.sin(x*2.1+1)); g=rampa('bosque',.52,1.62); arboles(g,((.98,.22,3.2,4.2,'hojab'),(.72,.34,3.8,4.8,'hojac'))); b=B()
    for k in range(7): caja(b,(-.02+.015*(k%3-1),-.22,.76+k*.060),(1.50-.03*k,.62,.050),'papelM',.012*(k%3-1))
    pon(b,'pila',False,.010); b=B(); pergamino_(b,-.10,-.10,1.34,2.72,.52,False); pon(b,'rollo',True); b=B(); c=(-.10,-.155,2.10); rueda_(b,(-.10,-.13,2.18),.27,'tinta',9,.012,.40); [caja(b,(-.10,-.125,z),(w,.010,.024),'tinta') for z,w in((1.62,.70),(1.73,.56),(2.54,.62))]; pon(b)
    b=B(); torno(b,[(.13,0),(.165,.05),(.17,.13),(.12,.20),(.075,.23),(.085,.27),(.10,.28)],(.62,-.40,1.18),'esmT',24); pon(b,'tintero',True); b=B(); P=[(.62+.36*u*u+.02*u,-.42-.06*u,1.42+1.15*u) for u in[i/14 for i in range(15)]]; tubo(b,P,lambda u:.016*(1-.6*u),'marfil',6)
    for i in range(3,15):
        p=Vector(P[i]); d=(Vector(P[min(i+1,14)])-Vector(P[i-1])).normalized(); n=Vector((d.z,0,-d.x))
        for q in(-1,1): l=.20*math.sin(math.pi*min(1,(i-2)/12.5))**.7*(1 if q>0 else .72); w=p+n*q*l+d*.10; b.add([tuple(p-d*.055),tuple(p+d*.055),tuple(w+d*.05),tuple(w-d*.02)],[(0,1,2,3) if q<0 else (3,2,1,0)],'lana')
    pon(b,'pluma',True)
def c_paño():
    cielo([(0,(1.,.76,.60)),(.5,(.80,.70,.76)),(1,(.34,.30,.52))]); marco_g('paño'); titulo('Paño'); emblema('paño'); colina('hojab',.47,lambda x:1.8+.16*math.sin(x*2.1+2)); b=B()
    for k,(x0,w,m,z1,f) in enumerate(((-.62,.44,'telaT',2.86,0),(.02,.46,'telaL',2.98,1.3),(.66,.44,'telaC',2.86,2.4))):   # tres telas colgadas
        n,h=16,14; v=[(x0+w*(i/n*2-1)*(1+.10*(1-j/h)),.12+.055*math.sin(i*1.35+f)*(1-.35*j/h)-.03*math.cos(j*.35),1.30+(z1-1.30)*j/h-.05*math.sin(i*1.35+f)*(j==0)) for i in range(n+1) for j in range(h+1)]; b.add(v,[(i*(h+1)+j,(i+1)*(h+1)+j,(i+1)*(h+1)+j+1,i*(h+1)+j+1) for i in range(n) for j in range(h)],m)
    pon(b,'telas',True); b=B(); cil(b,(-1.2,.10,2.92),(1.2,.10,2.92),.040,.040,'madera',12); pon(b); b=B(); rollo_(b,(-.40,-.30,.98),1.15,'telaL',.52); rollo_(b,(.45,-.32,.98),1.15,'telaC',.50); rollo_(b,(.04,-.34,1.37),1.12,'telaT',.62); pon(b,'rollos',True); b=B(); ovillo_(b,(.72,-.44,1.44),.17); pon(b,'ovillo',True)
    b=B(); [cil(b,(-.86+q*.02,-.50,1.24),(-.62-q*.10,-.52,1.74),.020,.012,'cromo',8) for q in(0,1)]; [tubo(b,[(-.88+q*.09+.055*math.cos(t),-.50,1.20+.075*math.sin(t)) for t in[2*math.pi*i/14 for i in range(14)]],.016,'cera',6,True) for q in(0,1)]; pon(b,'tijeras')
def c_moneda():
    cielo([(0,(1.,.62,.30)),(.5,(.62,.44,.46)),(1,(.14,.16,.32))]); marco_g('moneda'); titulo('Moneda'); emblema('moneda'); rampa('monteC',.60,1.1,.05,.50,lambda x,t:1.5*max(0,1-math.hypot(x-.2,(t-.9)*.9)/1.2)**1.1*(1.1-.6*abs(noise.fractal(Vector((x*2,t*2,3)),.9,2.1,6)))); b=B(); moneda_(b,(.02,-.16,2.00),.66,0,True); pon(b,'gran',True); b=B(); globals()['L0']=.80
    montones_(b,((-.80,.05,7),(-.54,-.10,10),(-.27,.0,5),(-.04,-.14,7),(.24,.0,9),(.50,-.12,6),(.78,.02,11),(-.66,.26,12),(.66,.26,14)),-.30,.135); R=random.Random(3); [cil(b,(x,-.44,.80),(x+.03,-.50,.80+.0),.0,.0,'oro',4) for x in()]; pon(b,'montones',False,.006); b=B()
    for k in range(9): x=R.uniform(-.85,.85); a=R.uniform(-.6,.6); moneda_(b,(x,-.46-R.uniform(0,.06),.86+R.uniform(0,.10)),.105)
    pon(b,'sueltas',True); rampa('pizarra',.60,1.02,-.10,.30); b=B(); [estrella_(b,(x,-.30,z),s,'estrella',-.02,4) for x,z,s in((-.40,2.50,.10),(.52,2.56,.12),(.62,1.60,.07))]; pon(b)
def c_andamios():
    cielo([(0,(1.,.78,.50)),(.5,(.72,.82,.82)),(1,(.24,.48,.62))]); carta_c(0,'Andamios','Tu próxima mejora cuesta|un género menos'); nubes(((.62,3.02,.9),)); colina('hojab',.48,lambda x:1.75+.1*math.sin(x*2)); rampa('pasto',.88,1.45,-.12,.42); b=B()
    for f in range(6):
        for i in range(6-(f>3)*2): x=-.36+i*.20+(f%2)*.05; (f<4 or i<3) and caja(b,(x+.02,.10,1.52+f*.150),(.190,.40,.138),'ladrillo' if (i+f)%5 else 'muro')
    caja(b,(.14,.09,1.44),(1.24,.50,.10),'piedra'); caja(b,(.12,-.115,1.62),(.17,.05,.30),'oscura'); pon(b,'obra',False,.012); b=B()
    for x in(-.62,.14,.88): cil(b,(x,-.26,1.20),(x,-.26,2.86),.028,.026,'madera',10); cil(b,(x,.02,1.30),(x,.02,2.80),.024,.022,'madera',10)
    for z in(1.74,2.26,2.76): [caja(b,(.13,-.30+k*.13,z),(1.72,.11,.035),'corte1') for k in range(3)]; cil(b,(-.70,-.30,z+.26 if z<2.7 else z),(.96,-.30,z+.26 if z<2.7 else z),.018,.018,'madera',8)
    for p,q in(((-.62,1.24),(.14,1.74)),((.88,1.76),(.14,2.26))): cil(b,(p[0],-.31,p[1]),(q[0],-.31,q[1]),.016,.016,'madera',8)
    for k in range(9): u=k/8; caja(b,(.66,-.40+.03*u,1.16+u*.60),(.22,.03,.028),'madera')
    [cil(b,(.55+q*.22,-.42,1.10),(.55+q*.22,-.36,1.86),.018,.018,'madera',8) for q in(0,1)]; pon(b,'andamio'); b=B(); cil(b,(-.62,-.30,2.76),(-.98,-.34,2.98),.022,.022,'madera',8); cil(b,(-.93,-.38,2.94),(-.93,-.33,2.94),.070,.070,'oxido',18); tubo(b,[(-.93,-.36,2.88),(-.93,-.36,2.20)],.010,'cuerda',6); torno(b,[(.085,0),(.115,.16),(.118,.19),(.10,.19)],(-.93,-.36,1.92),'madera',18); tubo(b,[(-.93+.11*math.cos(t),-.36,2.10+.11*math.sin(t)) for t in[math.pi*i/10 for i in range(11)]],.009,'cromo',5); [elip(b,(-.93+x,-.36,2.12),(.055,.055,.05),'mortero',0,1,.3,6,k) for k,x in enumerate((-.05,.0,.05))]; ladrillo_(b,(-.30,-.28,2.35),.50,.0); ladrillo_(b,(-.28,-.28,2.48),.50,.1); pon(b,'polea')
def c_cosecha():
    cielo([(0,(1.,.62,.28)),(.5,(1.,.80,.48)),(1,(.40,.56,.66))]); carta_c(0,'Cosecha','Dos de trigo por cada|trigal que toques'); colina('hojab',.48,lambda x:2.15+.14*math.sin(x*2.2+.6)); g=rampa('trigo',.86,2.02,-.12,.45); mt_=mata(); random.seed(4)
    for k in range(300): t=random.uniform(.30,1); x=random.uniform(-1.14,1.14); p=g(x,t); put(mt_,(p[0],p[1],p[2]-.02),random.random()*6,random.uniform(2.6,3.6))
    b=B(); A=[(-.72,1.50),(.62,1.50),(.78,1.98),(-.84,1.98)]
    for k in range(4): z=1.52+k*.120; w=.70+.03*k; caja(b,(-.04,-.52,z),(2*w,.04,.105),'madera')
    [caja(b,(x,-.55,1.72),(.05,.03,.52),'oscura') for x in(-.60,-.04,.52)]; caja(b,(-.04,-.20,1.47),(1.40,.64,.05),'madera'); [caja(b,(q*.72-.04,-.20,1.74),(.04,.62,.50),'madera',q*-.10) for q in(-1,1)]; cil(b,(.62,-.30,1.52),(1.14,-.40,1.32),.030,.026,'madera',10); pon(b,'carro',False,.008); b=B()
    for x in(-.44,.38):
        R_=[(x+.27*math.cos(t),-.60,1.36+.27*math.sin(t)) for t in[2*math.pi*i/26 for i in range(26)]]; tubo(b,R_,.035,'oxido',8,True); cil(b,(x,-.66,1.36),(x,-.55,1.36),.060,.060,'madera',14); [cil(b,(x,-.60,1.36),(x+.25*math.cos(a),-.60,1.36+.25*math.sin(a)),.017,.017,'madera',6) for a in[k*math.pi/4 for k in range(8)]]
    pon(b,'ruedas'); b=B(); R=random.Random(5)
    for x0,s_ in((-.56,.92),(-.02,1.12),(.48,.92)):   # tres gavillas atadas
        for k in range(15): u=(k-7)/7; espiga_(b,(x0+u*.085,-.30+.05*(k%3),1.90),(x0+u*.235*s_,-.32+.06*(k%3),2.36+.34*s_*(1-.32*u*u)),.012,7,.044)
        torno(b,[(.10,0),(.115,.03),(.115,.07),(.10,.10)],(x0,-.26,2.06),'cuerda',16)
    pon(b,'carga',True)
def c_peones():
    cielo([(0,(1.,.72,.44)),(.5,(.66,.80,.82)),(1,(.20,.44,.60))]); carta_c(0,'Peones','Construye dos caminos|sin pagar nada'); nubes(((-.20,3.02,.8),)); colina('hojab',.48,lambda x:2.38+.16*math.sin(x*2.6+2)); g=rampa('pasto',.86,2.26,-.10,.46,lambda x,t:.05*fbm(x,t,2)); b=B(); senda(b,g,lambda t:-.30+.85*t*t+.1*math.sin(t*5),lambda t:.66*(1-.70*t)); pon(b,'senda')
    for x,t,s in((-1.0,.55,3.6),(.98,.40,3.8),(.10,.96,2.0)): arbol(random.choice((0,3)),g(x,t),s)
    b=B(); A=[(-.22,1.52),(.50,1.52),(.74,1.98),(-.34,1.98)]; lazos(b,[(A,-.18),(A,-.56),(esc(A,.95),-.585)],'oxido',True); [cil(b,(.62,-.52+q*.30,1.72),(-.98,-.60+q*.34,1.98),.028,.030,'madera',10) for q in(0,1)]; tubo(b,[(.56+.19*math.cos(t),-.40,1.36+.19*math.sin(t)) for t in[2*math.pi*i/22 for i in range(22)]],.034,'oscura',8,True); [cil(b,(.56,-.40,1.36),(.56+.18*math.cos(a),-.40,1.36+.18*math.sin(a)),.014,.014,'madera',6) for a in[k*math.pi/3 for k in range(6)]]; cil(b,(.56,-.52,1.36),(.56,-.28,1.36),.030,.030,'cromo',10); cil(b,(-.20,-.54,1.60),(-.24,-.54,1.18),.026,.026,'madera',8); pon(b,'carretilla',False,.006)
    b=B(); R=random.Random(6); [elip(b,(R.uniform(-.22,.60),-.38+R.uniform(-.12,.12),1.98+R.uniform(0,.24)),[R.uniform(.09,.15)]*3,'adoquin',R.random()*3,1,.5,7,k) for k in range(20)]; pon(b,'piedras'); b=B(); pico_(b,(.20,-.62,1.62),(-.52,-.62,2.72),1.15); pala_(b,(-.86,-.40,2.78),(-.80,-.40,1.60),1.05); pon(b,'aperos',True)
def c_albanil():
    cielo([(0,(1.,.74,.48)),(.5,(.76,.80,.78)),(1,(.28,.46,.60))]); carta_c(0,'Albañil','Levanta una muralla|sin pagar nada'); nubes(((.60,3.0,.9),)); colina('hojab',.48,lambda x:1.9+.1*math.sin(x*2+1)); b=B(); R=random.Random(7)
    for f in range(7):
        n=8-max(0,f-2)
        for i in range(n): x=-1.16+i*.34+(f%2)*.17; caja(b,(x,.12+R.uniform(-.02,.02),1.22+f*.185),(.325,.42,.172),'piedra')
        f<6 and caja(b,(-1.24+.17*n,.12,1.22+f*.185+.092),(.34*n,.36,.018),'mortero')
    [caja(b,(-1.04+k*.40,.12,2.60),(.22,.42,.20),'piedra') for k in range(2)]; pon(b,'muro',False,.020); b=B()
    for x,z,a in((.52,1.21,.0),(.92,1.22,.05),(.70,1.40,-.04)): ladrillo_(b,(x,-.40,z),.98,a)
    pon(b,'ladrillos',False,.012); b=B(); c=(.06,-.46,2.02); P=giro([(-.05,1.40),(.17,1.98),(.06,2.10),(-.16,2.10),(-.27,1.98)],(-.05,2.0),-.75); lazos(b,[(P,-.50),(P,-.53),(esc(P,.90),-.55)],'cromo',True); tubo(b,[(u,-.52,z) for u,z in giro([(-.05,2.08),(-.05,2.20),(-.05,2.26)],(-.05,2.0),-.75)],.022,'cromo',8); q=giro([(-.05,2.26),(-.05,2.60)],(-.05,2.0),-.75); cil(b,(q[0][0],-.56,q[0][1]),(q[1][0],-.56,q[1][1]),.058,.050,'madera',14); elip(b,(q[1][0],-.56,q[1][1]),(.056,.056,.056),'madera',0,2); pon(b,'paleta',False,.006)
    b=B(); torno(b,[(.19,0),(.255,.34),(.265,.38),(.235,.38),(.225,.32)],(-.62,-.38,1.14),'madera',24); [torno(b,[(.0+r,0),(.0+r+.014,.02),(.0+r,.04)],(-.62,-.38,z),'oxido',24) for r,z in((.205,1.20),(.245,1.42))]; elip(b,(-.62,-.38,1.49),(.23,.23,.09),'mortero',0,3,.25,5); tubo(b,[(-.62+.25*math.cos(t),-.38,1.52+.26*math.sin(t)) for t in[math.pi*i/14 for i in range(15)]],.014,'cromo',6); pon(b,'cubo',True)
def c_forja():
    cielo([(0,(.60,.22,.10)),(.5,(.20,.10,.11)),(1,(.05,.045,.07))],.8); carta_c(0,'Forja','Asciende gratis|a dos guardias'); pared_('piedra',.42,False); b=B(); X0=-.50; A=[(X0+.36*math.cos(t),2.34+.36*math.sin(t)) for t in[math.pi*i/16 for i in range(17)]]+[(X0-.36,1.72),(X0+.36,1.72)]; lazos(b,[(esc(A,1.26),.30),(esc(A,1.26),.16),(A,.16),(A,.36)],'ladrillo'); pon(b,'hogar',False,.01); b=B(); lazos(b,[(A,.38),(A,.37)],'oscura',True); R=random.Random(2); pon(b); b=B()
    for k in range(9): x=X0+R.uniform(-.24,.24); h=R.uniform(.22,.52); cil(b,(x,.30,1.74),(x+R.uniform(-.06,.06),.26,1.74+h),.080,.004,'brasa',7)
    pon(b,'llamas',True); b=B(); Y=[(-.62,1.98),(.44,1.98),(.80,1.90),(.44,1.76),(.24,1.70),(.20,1.52),(.36,1.40),(-.36,1.40),(-.20,1.52),(-.24,1.72),(-.62,1.80)]; lazos(b,[(Y,-.10),(Y,-.44),(esc(Y,.95,(0,1.72)),-.47)],'pizarra',True); caja(b,(0,-.26,1.98),(1.02,.36,.03),'cromo'); caja(b,(0,-.26,1.22),(.72,.52,.36),'madera'); pon(b,'yunque',False,.016)
    b=B(); torno(b,[(.215,0),(.210,.08),(.165,.19),(.080,.265),(.01,.28)],(.06,-.26,2.02),'oro',28); [elip(b,(.06,-.26-.215*math.cos(t),2.05+.245*math.sin(t)),(.038,.055,.075),'rojo',0,2,.2,8,i) for i,t in enumerate([math.pi*(-.02+.60*k/10) for k in range(11)])]; torno(b,[(.205,-.01),(.240,.01),(.240,.045),(.205,.06)],(.06,-.26,2.02),'cromo',28); caja(b,(.06,-.49,2.02),(.045,.03,.12),'cromo'); pon(b,'casco',True); b=B(); p,q=Vector((.98,-.46,1.86)),Vector((.62,-.46,2.72)); cil(b,p,q,.036,.032,'madera',12); d=(q-p).normalized(); n=Vector((d.z,0,-d.x)); cil(b,q-n*.22,q+n*.26,.105,.105,'cromo',8); cil(b,q-n*.25,q-n*.22,.120,.110,'oxido',8); pon(b,'martillo',False,.008)
    b=B(); [cil(b,(.06,-.50,2.32),(.06+.42*math.cos(a)*r,-.52,2.32+.42*math.sin(a)*r),.010,.001,'estrella',5) for a,r in[(R.uniform(.2,2.9),R.uniform(.7,1.5)) for _ in range(16)]]; pon(b); punto_luz((-.46,-.12,2.05),16,(1,.42,.14)); punto_luz((1.7,-1.2,3.1),24,(1,.72,.46),.1)
def c_trucado():
    cielo([(0,(.30,.12,.10)),(1,(.06,.05,.09))],.7); carta_c(0,'Dados trucados','Antes de tirar, elige lo|que marcan los dos dados'); pared_('oscura',.42,False); mesa_(1.42,'madera'); nm('dadoR',(.42,.020,.016),(.60,.045,.030),7,bump=.25,rough=(.18,.38),coat=.4); nm('dadoB',(.78,.70,.56),(.95,.89,.76),7,bump=.25,rough=(.22,.42))
    def dado(c,s,a,m,pu,cara,lado,arr):
        me=bpy.data.meshes.new('d'); b=B(); b.box((0,0,-.5),(1,1,1),m); me=b.mesh('d'); o=bpy.data.objects.new('d',me); o.location=c; o.scale=(s,s,s); o.rotation_euler=(-.42,0,a) if False else (0,0,a); o.rotation_mode='XYZ'; col.objects.link(o); k=o.modifiers.new('b','BEVEL'); k.width=.12; k.segments=4; [setattr(p,'use_smooth',True) for p in me.polygons]
        U={1:[(0,0)],2:[(-1,1),(1,-1)],3:[(-1,1),(0,0),(1,-1)],4:[(-1,1),(1,1),(-1,-1),(1,-1)],5:[(-1,1),(1,1),(0,0),(-1,-1),(1,-1)],6:[(-1,1),(-1,0),(-1,-1),(1,1),(1,0),(1,-1)]}; Z=Matrix.Rotation(a,3,'Z'); b=B()
        for n,(z,x,y) in((cara,((0,-1,0),(1,0,0),(0,0,1))),(lado,((1,0,0),(0,1,0),(0,0,1))),(arr,((0,0,1),(1,0,0),(0,1,0)))):
            z,x,y=Z@Vector(z),Z@Vector(x),Z@Vector(y)
            for u,v in U[n]: q=Vector(c)+(z*.498+x*u*.24+y*v*.24)*s; cil(b,q,q+z*.010*s,.098*s,.094*s,pu,16)
        pon(b)
    dado((-.30,-.05,1.84),.80,.50,'dadoR','marfil',6,3,5); dado((.58,-.22,1.66),.46,-.35,'dadoB','num',1,2,4); b=B(); c=(-.02,-.62,2.34); A=[(c[0]+.40*math.cos(t),c[2]+.40*math.sin(t)) for t in[2*math.pi*i/36 for i in range(36)]]; lazos(b,[(A,-.58),(A,-.68),(esc(A,.88),-.70),(esc(A,.86),-.60)],'oro'); cil(b,(.27,-.63,2.05),(.70,-.66,1.60),.045,.055,'madera',12); cil(b,(.25,-.63,2.07),(.31,-.63,2.01),.055,.055,'oro',12); pon(b,'lupa',True)
    b=B(); [estrella_(b,(x,-.70,z),s,'estrella',-.02,4) for x,z,s in((-.16,2.50,.13),(.16,2.24,.07),(-.72,2.60,.09))]; caja(b,(.0,0,0),(0,0,0),'oro'); pon(b); b=B(); [moneda_(b,(x,-.46,1.42),.115,0,False,1) for x in(.92,)]; moneda_(b,(.84,-.40,1.46),.115,0,False,1); pon(b); punto_luz((-1.7,-1.1,3.1),34,(1,.66,.36),.12)
def libro(b,c,w,h,m,a=0): x,y,z=c; caja(b,(x,y,z+h/2),(w,.30,h),m,a); caja(b,(x,y-.152,z+h*.80),(w*1.02,.010,h*.05),'oro',a); caja(b,(x,y-.152,z+h*.22),(w*1.02,.010,h*.05),'oro',a)
def c_biblioteca():
    cielo([(0,(.40,.20,.12)),(1,(.10,.06,.07))],.8); carta_c(0,'Biblioteca','1 punto de victoria',True); pared_('oscura',.42,False); b=B(); [caja(b,(0,.18,z),(2.3,.44,.055),'madera') for z in(1.62,2.18,2.74)]; [caja(b,(x,.18,2.2),(.06,.44,2.3),'madera') for x in(-1.06,1.06,.0)]; pon(b,'estante',False,.01); b=B(); R=random.Random(9); C6=('esmT','esmL','esmC','rojo','cuero','pizarra')
    for z in(1.65,2.21,2.77):
        x=-1.01
        while x<.98:
            w=R.uniform(.062,.115)
            if -.05<x+w and x<.05: x=.05; continue
            if R.random()<.10: x+=.10; continue
            libro(b,(x+w/2,.14,z),w*.94,R.uniform(.34,.46),R.choice(C6),R.choice((0,0,0,.05))); x+=w
    pon(b,'libros',False,.008); mesa_(1.36); b=B(); n=9
    for q in(-1,1):   # libro abierto
        v=[(q*(.03+.56*i/n),-.62+.42*j,1.44+.10*math.sin(math.pi*min(1,i/n*1.15)*.62+.25)*(1-.55*i/n)+.03*j+.34*j) for i in range(n+1) for j in range(2)]; b.add(v,[(2*i,2*i+2,2*i+3,2*i+1) for i in range(n)],'papelM')
        [b.add([(q*(.10+.02),-.60+.42*u-.006,1.525+.34*u+.03),(q*.46,-.60+.42*u-.006,1.495+.34*u+.03),(q*.46,-.60+.42*(u+.035)-.006,1.495+.34*(u+.035)+.03),(q*.12,-.60+.42*(u+.035)-.006,1.525+.34*(u+.035)+.03)],[(0,1,2,3)],'tinta') for u in[.12+.125*k for k in range(7)]]
    pon(b,'abierto',True); b=B(); caja(b,(0,-.42,1.40),(1.28,.46,.05),'cuero'); farol_(b,(-.80,-.36,1.60),1.15); libro(b,(.86,-.30,1.42),.10,.40,'rojo'); pon(b); punto_luz((-.80,-.62,1.62),10)
def c_tenderete():
    cielo([(0,(1.,.76,.52)),(.5,(.86,.80,.78)),(1,(.40,.52,.68))]); carta_c(1,'Tenderete','Ponlo en un terreno tuyo:|1 punto y cambios 2:1'); colina('hojab',.48,lambda x:1.95+.12*math.sin(x*2)); rampa('adoquin',.88,1.45,-.12,.42); b=B(); n=8
    for k in range(n):
        x0,x1=-.98+k*1.96/n,-.98+(k+1)*1.96/n; m='telaL' if k%2==0 else 'lana'; T_=[(x0*.90,.24,2.92),(x1*.90,.24,2.92),(x1,-.44,2.52),(x0,-.44,2.52)]; b.add(T_,[(0,3,2,1)],m); A=[(x0,2.52),(x1,2.52)]+[((x0+x1)/2+(x1-x0)/2*math.cos(t),2.41+.085*-math.sin(t)) for t in[math.pi*i/8 for i in range(9)]]; b.add([(p[0],-.445,p[1]) for p in A],[tuple(range(len(A)))[::-1]],m)
    pon(b,'toldo'); b=B(); [cil(b,(x,y,1.10),(x,y,z),.030,.028,'madera',10) for x in(-.90,.90) for y,z in((-.40,2.54),(.22,2.90))]; caja(b,(0,-.34,1.40),(1.80,.44,.60),'madera'); [caja(b,(x,-.575,1.40),(.035,.02,.60),'oscura') for x in(-.60,-.20,.20,.60)]; caja(b,(0,-.36,1.72),(1.94,.54,.055),'corte1'); pon(b,'puesto',False,.010); b=B(); rollo_(b,(-.62,-.30,1.86),.72,'telaT',.32); rollo_(b,(-.56,-.32,2.04),.60,'telaL',.30); ovillo_(b,(-.16,-.40,1.87),.125); ovillo_(b,(.02,-.30,1.86),.105); pon(b,'telas',True)
    b=B(); globals()['L0']=1.75; montones_(b,((.22,-.12,6),(.34,-.02,9),(.20,.06,4)),-.34,.070); [caja(b,(.66,-.36,1.77+k*.030),(.30,.22,.026),'papelM',0) for k in range(5)]; torno(b,[(.055,0),(.075,.10),(.040,.17),(.050,.20)],(.84,-.44,1.92),'esmC',18); tubo(b,[(.02,-.36,2.44),(.02,-.36,2.36)],.008,'cuerda',5); farol_(b,(.02,-.36,2.20),.62); pon(b,'género'); punto_luz((.02,-.55,2.22),5)
def c_mercado():
    cielo([(0,(1.,.80,.56)),(.5,(.80,.80,.86)),(1,(.34,.44,.64))]); carta_c(1,'Mercado','Este turno cambias a 2:1|la carta que elijas'); colina('hojab',.48,lambda x:1.8+.1*math.sin(x*3)); b=B(); [carpa(b,(x,.24,z),r,h,'telaL' if k%2 else 'telaT','lana') for k,(x,z,r,h) in enumerate(((-.78,1.98,.40,.46),(.84,1.94,.42,.50),(.06,2.16,.34,.42)))]; pon(b,'carpas'); mesa_(1.44); b=B(); cil(b,(0,-.36,1.44),(0,-.36,1.52),.26,.22,'oro',28); cil(b,(0,-.36,1.52),(0,-.36,2.76),.045,.032,'oro',16); elip(b,(0,-.36,2.82),(.07,.07,.07),'oro',0,3); a=.13; p,q=(-.66,2.62+.10),(.66,2.62-.10); cil(b,(p[0],-.36,p[1]),(q[0],-.36,q[1]),.030,.030,'oro',12); cil(b,(0,-.42,2.62),(0,-.30,2.62),.075,.075,'oro',18)
    for x,z in(p,q):
        z0=z-.70; torno(b,[(.01,-.10),(.16,-.075),(.265,-.02),(.290,.02),(.268,.02),(.15,-.04),(.01,-.06)],(x,-.36,z0),'oro',30); [cil(b,(x,-.36,z),(x+.27*math.cos(t),-.36+.27*math.sin(t),z0+.02),.007,.007,'cromo',5) for t in(.5,2.6,4.71)]
    pon(b,'balanza',True); b=B(); z0=p[1]-.70; ladrillo_(b,(p[0],-.40,z0+.04),.50,.06); b2=q[1]-.70; tronco_(b,(q[0]-.09,-.44,b2+.06),.085,.30,4); tronco_(b,(q[0]+.09,-.44,b2+.06),.085,.30,4); tronco_(b,(q[0],-.44,b2+.20),.085,.30,4); pon(b,'pesas'); b=B(); [espiga_(b,(.86+.02*k,-.46,1.46),(.84+.05*k,-.46,1.96),.010,5,.036) for k in range(3)]; globals()['L0']=1.44; montones_(b,((-.90,-.14,5),(-.76,-.20,3)),-.34,.085); pon(b)
def c_aduana():
    cielo([(0,(1.,.68,.44)),(.5,(.70,.72,.80)),(1,(.24,.36,.56))]); carta_c(1,'Aduana','Nombra un género: cada|persona te da uno'); nubes(((-.35,3.02,.8),)); colina('agua_c',.47,lambda x:2.06+.01*math.sin(x*30)); g=rampa('adoquin',.88,1.62,-.12,.42); b=B()
    caja(b,(.66,.10,2.02),(.74,.50,1.02),'muro'); caja(b,(.66,-.165,1.86),(.24,.04,.70),'madera'); caja(b,(.42,-.165,2.24),(.17,.03,.22),'ventana'); caja(b,(.90,-.165,2.24),(.17,.03,.22),'ventana'); [caja(b,(.66+q*.37,.0,2.02),(.07,.58,1.04),'oscura') for q in(-1,1)]; P=[(.18,2.52),(1.14,2.52),(.66,2.98)]; lazos(b,[(P,.42),(P,-.24),(esc(P,.96),-.26)],'teja',True); pon(b,'caseta',False,.012)
    b=B(); caja(b,(.22,-.34,1.62),(.15,.15,.86),'piedra'); elip(b,(.22,-.34,2.08),(.085,.085,.085),'oro',0,2); a=.30; o=(.22,1.86)
    for k in range(9): p,q=[(o[0]-u*math.cos(a),o[1]+u*math.sin(a)) for u in(.04+k*.145,.04+(k+1)*.145)]; cil(b,(p[0],-.44,p[1]),(q[0],-.44,q[1]),.050,.048,'cera' if k%2 else 'lana',14)
    cil(b,(.22,-.44,1.86),(.46,-.44,1.79),.075,.090,'oxido',12); pon(b,'barrera',False,.006); b=B(); caja(b,(-.52,-.42,1.33),(.62,.36,.34),'madera'); [caja(b,(x,-.42,1.33),(.06,.39,.36),'oxido') for x in(-.74,-.30)]; pon(b,'arca',False,.010); b=B(); R=random.Random(3)
    for k in range(12): moneda_(b,(-.52+R.uniform(-.24,.24),-.44+R.uniform(-.08,.1),1.50+R.uniform(0,.08)),.075,0,False,1)
    pon(b); b=B(); libro(b,(-.05,-.50,1.16),.26,.36,'esmL',-.12); pergamino_(b,-.90,-.30,1.42,1.92,.16,True); pon(b)
def bolsa_(b,c,s,m='cuero'): torno(b,[(.01,-.02),(.20*s,.0),(.31*s,.10*s),(.33*s,.24*s),(.25*s,.42*s),(.12*s,.52*s),(.10*s,.55*s),(.16*s,.66*s),(.20*s,.70*s),(.12*s,.66*s),(.05*s,.56*s)],c,m,26,.85); tubo(b,[(c[0]+.115*s*math.cos(t),c[1]+.10*s*math.sin(t),c[2]+.535*s) for t in[2*math.pi*i/16 for i in range(16)]],.020*s,'oro',6,True)
def c_contrato():
    cielo([(0,(.46,.24,.14)),(1,(.10,.06,.08))],.8); carta_c(1,'Contrato','Ofrece un recurso a cada|persona por un género'); pared_('oscura',.42); mesa_(1.40); b=B(); pergamino_(b,-.36,-.02,1.52,2.78,.46,True,True); pon(b,'contrato',True); b=B(); bolsa_(b,(.52,-.30,1.40),1.12); pon(b,'bolsa',True); b=B(); globals()['L0']=1.40; montones_(b,((.98,-.12,5),(.86,-.24,3),(.10,-.22,4),(-.04,-.14,2)),-.34,.092); caja(b,(.55,-.585,1.68),(.0,.0,.0),'oro'); pon(b); b=B(); moneda_(b,(.52,-.62,1.70),.115); torno(b,[(.10,0),(.125,.05),(.12,.12),(.07,.16),(.08,.19)],(-.84,-.44,1.40),'esmL',20); tubo(b,[(-.84,-.44,1.56),(-.74,-.46,1.98),(-.56,-.48,2.30)],lambda u:.012*(1-.5*u),'marfil',6); pon(b,'t',True)
    b=B(); P=[(-.84+.10*u+.18*u*u,-.44-.04*u,1.56+.74*u) for u in[i/10 for i in range(11)]]
    for i in range(3,11):
        p=Vector(P[i]); [b.add([tuple(p),tuple(p+Vector((.02,0,.07))),tuple(p+Vector((q*.12*math.sin(math.pi*(i-2)/9),0,.12))),tuple(p+Vector((q*.11*math.sin(math.pi*(i-2)/9),0,.05)))],[(0,1,2,3) if q<0 else (3,2,1,0)],'lana') for q in(-1,1)]
    farol_(b,(.0,-.02,2.40),.0001); pon(b,'pluma',True); punto_luz((-1.7,-1.2,3.1),34,(1,.70,.42),.10)
def naipe_(b,c,s,a,m='esmA'):
    x,y,z=c; P=lambda d:giro(rr(d,.62*s,.86*s,.07*s,5,x,z),(x,z),a); lazos(b,[(P(0),y+.012),(P(0),y-.012),(P(.022*s),y-.020),(P(.055*s),y-.020),(P(.062*s),y-.010)],'cromo'); lazos(b,[(P(.058*s),y-.004),(P(.060*s),y-.011)],m,True); H=giro(hexa(.17*s,x,z),(x,z),a); lazos(b,[(H,y-.008),(H,y-.030),(esc(H,.80),y-.034)],'oro',True)
def c_socio():
    cielo([(0,(1.,.60,.44)),(.5,(.50,.34,.50)),(1,(.13,.11,.28))]); carta_c(1,'Socio','Mira la mano de quien|te gana y toma 2 cartas'); b=B(); [naipe_(b,(-.52+.52*k,.16-.035*k,2.34-.10*abs(k-1)),1.02,.34-.34*k,'esmalteA') for k in range(3)]; pon(b,'cartas'); b=B()
    for x,m in((-.27,'oro'),(.27,'cromo')): tubo(b,[(x+.36*math.cos(t),-.36+(.075 if m=='oro' else -.075)*math.sin(t*1+(.0 if m=='oro' else math.pi))*1.0,1.74+.36*math.sin(t)) for t in[2*math.pi*i/40 for i in range(40)]],.070,m,14,True)
    pon(b,'aros',True); b=B(); globals()['L0']=1.12; montones_(b,((-.88,.0,4),(-.70,-.12,2),(.88,.0,5),(.70,-.12,3)),-.26,.10); g=rampa('pizarra',.90,1.18,-.14,.30); pon(b); b=B(); [estrella_(b,(x,-.46,z),s,'estrella',-.02,4) for x,z,s in((-.46,2.06,.10),(.55,2.02,.08),(.0,1.44,.07))]; pon(b)
def c_campana():
    cielo([(0,(1.,.56,.30)),(.5,(.66,.44,.52)),(1,(.13,.15,.34))]); carta_c(2,'Campana','Despierta a todos|tus guardias'); b=B(); A=[(.86*math.cos(t),2.30+.86*math.sin(t)) for t in[math.pi*i/20 for i in range(21)]]+[(-.86,1.0),(.86,1.0)]; O=[(1.35*math.cos(t),2.30+1.25*math.sin(t)) for t in[math.pi*i/20 for i in range(21)]]+[(-1.35,1.0),(1.35,1.0)]; lazos(b,[(O,.10),(A,.10),(A,.44)],'piedra'); dovelas(b,0,2.30,.98,.04,.12,.10,13); pon(b,'arco',False,.0); b=B(); caja(b,(0,.02,2.98),(1.9,.20,.15),'madera'); [caja(b,(q*.20,.02,2.88),(.05,.24,.18),'oxido') for q in(-1,1)]; pon(b,'yugo',False,.012)
    b=B(); a=.24; C_=Matrix.Translation(Vector((0,-.12,2.86)))@Matrix.Rotation(a,4,'Y')@Matrix.Translation(Vector((0,.12,-2.86))); torno(b,[(.07,2.80),(.16,2.76),(.24,2.66),(.28,2.46),(.33,2.18),(.44,1.94),(.56,1.80),(.575,1.75),(.54,1.72),(.46,1.76),(.38,1.88)],(0,-.12,0),'bronce',44); [torno(b,[(r,z),(r+.020,z+.018),(r,z+.036)],(0,-.12,0),'oro',44) for r,z in((.268,2.50),(.448,1.90),(.545,1.79))]; tubo(b,[(.085*math.cos(t),-.12,2.86+.075*math.sin(t)) for t in[2*math.pi*i/18 for i in range(18)]],.028,'bronce',8,True); cil(b,(0,-.12,2.30),(-.10,-.12,1.70),.022,.026,'oxido',10); elip(b,(-.12,-.12,1.62),(.105,.105,.105),'oxido',0,3); b.v=[tuple(C_@Vector(p)) for p in b.v]; pon(b,'campana',True); b=B(); cabeza_oveja(b,tuple(C_@Vector((0,-.44,2.16))),.0001)
    for q in(-1,1):
        for k in range(3): r=.78+k*.13; tubo(b,[(-.18+q*r*math.cos(t),-.30,1.92+r*math.sin(t)*.8) for t in[-.42+.84*i/12+(.0) for i in range(13)]],.014-.002*k,'estrella',6)
    pon(b,'ondas',True)
def c_destierro():
    cielo([(0,(1.,.52,.22)),(.5,(1.,.70,.40)),(1,(.36,.30,.50))]); carta_c(2,'Destierro','Mueve al ladrón y toma|una carta de cada vecino'); nm('sol',(1,.8,.4),(1,.85,.5),3,emit=(1,.62,.26),es=2.6,ao=False); b=B(); elip(b,(-.40,.50,2.46),(.46,.02,.46),'sol',0,3); pon(b,'sol',True); colina('cerroO',.47,lambda x:2.02+.16*math.sin(x*2.4+.4)+.05*math.sin(x*7)); g=rampa('desierto',.90,2.00,-.14,.44,lambda x,t:.05*math.sin(x*11+t*10+fbm(x,t,2)*3)+.10*math.sin(x*2.4+t*4)+.05*fbm(x,t,1.6))
    b=B(); R=random.Random(4); [elip(b,(g(x,t)[0],g(x,t)[1]-.004,g(x,t)[2]+.004),(.030,.016,.012),'cerroO',.3,1) for x,t in[(-.62+.78*k/9+.045*(k%2),.02+.055*k) for k in range(10)]]; pon(b,'huellas'); p=g(.28,.52); b=B(); s=1.0; torno(b,[(.30,0),(.27,.28),(.20,.62),(.155,.78),(.19,.86),(.195,.97),(.14,1.10),(.06,1.20),(.01,1.23)],(p[0],p[1]-.05,p[2]-.04),'negro',30,.8); elip(b,(p[0]+.02,p[1]-.19,p[2]+.90),(.095,.06,.11),'num',0,3); [elip(b,(p[0]+.02+q*.042,p[1]-.245,p[2]+.91),(.017,.010,.022),'ventana',0,2) for q in(-1,1)]; pon(b,'ladron',True); b=B(); tubo(b,[(p[0]-.18,p[1]-.16,p[2]+.60),(p[0]-.34,p[1]-.22,p[2]+.74),(p[0]-.60,p[1]-.10,p[2]+1.16)],lambda u:.030-.010*u,'madera',8); elip(b,(p[0]-.66,p[1]-.10,p[2]+1.02),(.17,.15,.17),'rojo',0,3,.2,6); [elip(b,(p[0]-.60+q*.06,p[1]-.10,p[2]+1.20),(.05,.03,.035),'rojo',q*.5,2) for q in(-1,1)]; pon(b,'hatillo',True)
    b=B(); cil(b,(.86,-.36,1.12),(.86,-.36,2.16),.038,.032,'madera',10); P=[(.44,1.92),(1.02,1.92),(1.02,2.12),(.44,2.12),(.32,2.02)]; lazos(b,[(P,-.38),(P,-.42),(esc(P,.93),-.44)],'corte1',True); [caja(b,(x,-.45,2.02),(w,.01,.026),'tinta') for x,w in((.62,.26),(.86,.14))]; pon(b,'poste',False,.006); b=B()
    for x,t,h in((-.86,.30,.62),(-.98,.72,.34)): q=g(x,t); cil(b,q,(q[0],q[1],q[2]+h),.085,.075,'hoja2',14); elip(b,(q[0],q[1],q[2]+h),(.075,.075,.075),'hoja2',0,2); tubo(b,[(q[0]+.02,q[1],q[2]+h*.40),(q[0]+.20,q[1],q[2]+h*.42),(q[0]+.22,q[1],q[2]+h*.80)],.045,'hoja2',10); elip(b,(q[0]+.22,q[1],q[2]+h*.80),(.045,.045,.045),'hoja2',0,2)
    pon(b,'cactos',True)
def c_soborno():
    cielo([(0,(.34,.24,.40)),(.45,(.12,.12,.26)),(1,(.02,.03,.08))]); carta_c(2,'Soborno','Un guardia ajeno se va|y entra otro en tu bando'); b=B(); R=random.Random(5); [elip(b,(R.uniform(-1.05,1.05),.50,R.uniform(2.5,3.3)),(r,.004,r),'estrella',0,1) for r in[R.uniform(.006,.014) for _ in range(30)]]; pon(b); muralla(.34,.95,2.10); b=B(); lanza(b,(.98,-.06,1.05),(.72,-.06,2.96)); pon(b); b=B(); cabeza_carnero(b,(-.22,-.20,2.12),1.25,'cromo','rojo',True); pon(b,'guardia',True); b=B()
    [estrella_(b,(x,-.46,z),s,'estrella',-.02,4) for x,z,s in((.62,2.02,.10),(.14,1.86,.06),(.80,1.72,.06))]; pon(b); b=B(); bolsa_(b,(.42,-.46,1.16),.98); pon(b,'bolsa',True); b=B(); moneda_(b,(.42,-.76,1.42),.12); globals()['L0']=1.16; montones_(b,((-.10,-.06,3),(-.32,.0,2),(.90,.0,4)),-.44,.095); pon(b,'m',True); b=B(); farol_(b,(-.86,-.30,1.52),1.15); pon(b); punto_luz((-.80,-.62,1.55),12)
def c_chisme():
    cielo([(0,(.30,.14,.08)),(1,(.07,.05,.05))],.7); carta_c(2,'Chisme','Mira las cartas de ciudad|de alguien y toma una'); b=B(); [caja(b,(-.96+k*.39,.10,2.2),(.375,.20,2.5),'madera') for k in range(6)]; [caja(b,(0,-.02,z),(2.4,.06,.16),'oxido') for z in(2.94,1.36)]; [elip(b,(-.96+k*.39,-.06,z),(.045,.035,.045),'cromo',0,2) for k in range(6) for z in(2.94,1.36)]; pon(b,'puerta',False,.014)
    b=B(); c=(0,2.14); P=[(c[0]+x,c[1]+z) for x,z in((-.44,-.60),(.44,-.60),(.52,-.2),(.52,.42),(.30,.66),(0,.74),(-.30,.66),(-.52,.42),(-.52,-.2))]; lazos(b,[(P,.0),(P,-.10),(esc(P,.93,c),-.14)],'oro',True); K=[(c[0]+.20*math.sin(t),c[1]+.12+.20*math.cos(t)) for t in[-2.55+5.10*i/20 for i in range(21)]]+[(c[0]+.17,c[1]-.40),(c[0]-.17,c[1]-.40)]; lazos(b,[(esc(K,1.22,c),-.13),(esc(K,1.16,c),-.19),(K,-.19)],'oxido'); pon(b,'placa',True); b=B(); lazos(b,[(K,-.150),(K,-.151)],'ventana',True); pon(b); b=B(); elip(b,(0,-.17,2.24),(.150,.05,.105),'marfil',0,3); elip(b,(.02,-.215,2.24),(.062,.02,.066),'esmT',0,3); elip(b,(.02,-.232,2.24),(.030,.012,.034),'num',0,2); elip(b,(-.005,-.240,2.262),(.010,.006,.010),'marfil',0,1); pon(b,'ojo',True)
    b=B(); [elip(b,(c[0]+x,-.16,c[1]+z),(.040,.030,.040),'oxido',0,2) for x,z in((-.38,.40),(.38,.40),(-.36,-.44),(.36,-.44))]; naipe_(b,(.70,-.34,1.40),.92,-.36,'esmC'); naipe_(b,(-.72,-.30,1.36),.88,.30,'esmT'); naipe_(b,(-.44,-.38,1.24),.88,.06,'esmL'); pon(b,'cartas'); punto_luz((1.7,-1.2,2.9),30,(1,.70,.36),.10)
def c_fuero():
    cielo([(0,(1.,.72,.42)),(.5,(.70,.46,.40)),(1,(.24,.12,.22))]); carta_c(2,'Fuero','1 punto de victoria',True); b=B(); n=18; v=[(-1.15+2.3*i/n,.30+.06*math.sin(i*1.3),z) for i in range(n+1) for z in(.9,3.4)]; b.add(v,[(2*i,2*i+2,2*i+3,2*i+1) for i in range(n)],'telaL'); pon(b,'cortina',True); b=B(); pergamino_(b,0,-.12,1.20,2.62,.66,True,True); pon(b,'fuero',True); b=B(); corona_(b,(0,-.30,2.78),1.15); pon(b,'corona',False,.008); b=B(); [cil(b,(q*.94,-.20,1.0),(q*.94,-.20,2.30),.050,.045,'oro',14) for q in(-1,1)]; [elip(b,(q*.94,-.20,2.36),(.085,.085,.085),'oro',0,3) for q in(-1,1)]; pon(b,'bastones',True)
def ficha_(c,r,n,m='num'):   # ficha de número, de madera clara, de frente
    x,y,z=c; P=[(x+r*math.cos(q),z+r*math.sin(q)) for q in[2*math.pi*i/40 for i in range(40)]]; k=(x,z); b=B(); lazos(b,[(P,y+.07),(P,y-.03),(esc(P,.95,k),y-.060),(esc(P,.86,k),y-.060),(esc(P,.82,k),y-.036)],'corte1'); lazos(b,[(esc(P,.84,k),y-.028),(esc(P,.82,k),y-.038)],'marfil',True); pon(b,'ficha',True); texto(n,x,y-.050,z+.07*r,r*1.18,m,None,.012,.004)
    q=6-abs(7-int(n)); b=B(); [cil(b,(x+(i-(q-1)/2)*r*.17,y-.036,z-.56*r),(x+(i-(q-1)/2)*r*.17,y-.050,z-.56*r),r*.058,r*.052,m,12) for i in range(q)]; pon(b)
def flecha_(b,P,r,m,k=2.6):   # tubo con punta en el último punto
    a,z=Vector(P[-2]),Vector(P[-1]); d=(z-a).normalized(); tubo(b,P,r,m,12); cil(b,z-d*.01,z+d*r*k*2.0,r*k,.002,m,16)
def c_lindes():
    cielo([(0,(1.,.78,.52)),(.5,(.70,.82,.84)),(1,(.22,.46,.62))]); carta_c(0,'Lindes','Cambia de sitio|dos números del tablero'); nubes(((.50,3.08,.8),)); colina('hojab',.48,lambda x:2.02+.14*math.sin(x*2.2+1)); g=rampa('pasto',.86,1.92,-.12,.45); b=B()
    E=[g(x,.80) for x in(-1.06,-.54,.0,.54,1.06)]; [cil(b,q,(q[0],q[1],q[2]+.34),.030,.026,'madera',9) for q in E]; [tubo(b,[(p[0]+(q[0]-p[0])*u,p[1],p[2]+.29+(q[2]-p[2])*u-.05*math.sin(math.pi*u)) for u in[i/8 for i in range(9)]],.011,'cuerda',6) for p,q in zip(E,E[1:])]; pon(b,'linde')
    b=B()
    for x in(-.58,.58): cil(b,(x,-.20,1.02),(x,-.20,1.72),.066,.058,'madera',12); caja(b,(x,-.22,1.10),(.34,.26,.18),'piedra')
    pon(b,'mojones',False,.014); ficha_((-.58,-.30,2.02),.43,'4'); ficha_((.58,-.30,2.02),.43,'9'); b=B(); A=lambda u,s:(s*-.50*math.cos(u),-.44,2.02+s*(.36+.40*math.sin(u))); [flecha_(b,[A(.30+2.10*i/18,s) for i in range(19)],.042,'cera') for s in(1,-1)]; pon(b,'flechas',True)
def c_planos():
    cielo([(0,(.42,.24,.14)),(1,(.10,.07,.08))],.8); carta_c(0,'Planos','Un poblado pasa a ciudad|por 2 mineral y 1 trigo'); pared_('oscura',.42,False); mesa_(1.20); nm('planoA',(.012,.075,.20),(.035,.15,.32),5,rough=(.70,.95),bump=.3,bscale=30); b=B(); pergamino_(b,-.02,-.06,1.36,3.02,.84,False,False,'planoA'); pon(b,'plano',True)
    b=B(); l=lambda *q:[cil(b,(x0,-.100,z0),(x1,-.100,z1),.011,.011,'marfil',6) for x0,z0,x1,z1 in q]
    l((-.60,1.62,.56,1.62),(-.46,1.62,-.46,2.42),(-.10,1.62,-.10,2.42),(-.52,2.42,-.04,2.42),(-.52,2.42,-.28,2.80),(-.04,2.42,-.28,2.80),(-.28,2.80,-.28,2.90),(-.10,2.06,.42,2.06),(.42,1.62,.42,2.06),(-.10,2.06,.16,2.32),(.48,2.02,.16,2.32),(.06,1.62,.06,1.84),(.24,1.62,.24,1.84),(.06,1.84,.24,1.84))
    [tubo(b,[(cx+r*math.cos(q),-.100,cz+r*math.sin(q)) for q in[2*math.pi*i/20 for i in range(20)]],.009,'marfil',6,True) for cx,cz,r in((-.28,2.20,.075),(-.28,1.90,.075))]; l((.58,1.62,.58,2.32),(.54,1.62,.62,1.62),(.54,2.32,.62,2.32),(-.46,1.50,.42,1.50),(-.46,1.46,-.46,1.54),(.42,1.46,.42,1.54)); [l((x,2.62,x+.0001,2.86),(.20,2.62+.08*k,.60,2.62+.08*k)) for k,x in enumerate((.20,.33,.47,.60))]; pon(b,'trazos',True)
    b=B(); c=Vector((.44,-.40,2.62)); [(cil(b,c,q,.040,.026,'oro',12),cil(b,q,q+(q-c).normalized()*.17,.022,.003,'cromo',10)) for q in(Vector((.10,-.40,1.66)),Vector((.76,-.40,1.60)))]; cil(b,(c.x,c.y-.07,c.z),(c.x,c.y+.07,c.z),.085,.085,'oro',20); cil(b,c,c+Vector((0,0,.24)),.034,.028,'oro',12); pon(b,'compas',True)
    b=B(); caja(b,(-.52,-.40,1.26),(.98,.10,.10),'corte1',.0); [caja(b,(-.96+.09*k,-.455,1.285),(.012,.008,.050 if k%5 else .075),'tinta') for k in range(11)]; mena_(b,(.86,-.36,1.36),.42); mena_(b,(.62,-.44,1.32),.34); pon(b,'regla',False,.006); b=B(); [espiga_(b,(.98+.015*k,-.52,1.22),(.92+.06*k,-.52,1.74),.010,5,.036) for k in range(3)]; pon(b); punto_luz((-1.5,-1.3,3.1),34,(1,.76,.50),.12)
def roca_(m='monteC',y=.40,k=.36,sem=7.):   # pared de roca que llena el fondo
    nx,nz=76,76; v=[]
    for i in range(nx+1):
        for j in range(nz+1): x,z=-1.22+2.44*i/nx,.80+2.70*j/nz; v.append((x,y-k*abs(noise.fractal(Vector((x*1.5,z*1.5,sem)),.9,2.1,6)),z))
    put(mesh('roca',v,[(i*(nz+1)+j,(i+1)*(nz+1)+j,(i+1)*(nz+1)+j+1,i*(nz+1)+j+1) for i in range(nx) for j in range(nz)],m))
def c_veta():
    cielo([(0,(.30,.20,.16)),(1,(.05,.05,.08))],.8); carta_c(0,'Veta','Dos de mineral por cada|monte que toques'); roca_('monteC',.36,.30); b=B(); R=random.Random(12)
    for k in range(46): u=k/45; x=-.98+1.94*u; z=1.62+1.16*u+.16*math.sin(u*6.5); w=.16*math.sin(math.pi*min(1,u*1.1+.08)); s=R.uniform(.055,.125); elip(b,(x+R.uniform(-.05,.05),.06+R.uniform(-.05,.03),z+R.uniform(-w,w)),(s,s*.8,s),'cromo',R.random()*3,1,.55,7,k)
    pon(b,'veta'); b=B(); [caja(b,(q*.90,.04,2.05),(.15,.18,2.1),'madera') for q in(-1,1)]; caja(b,(0,.02,3.02),(1.98,.20,.17),'madera'); [cil(b,(q*.56,.02,2.95),(q*.88,.02,2.62),.045,.045,'madera',10) for q in(-1,1)]; [elip(b,(q*.90,-.09,3.02),(.032,.022,.032),'oxido',0,2) for q in(-1,1)]; pon(b,'puntales',False,.014)
    rampa('pizarra',.90,1.24,-.16,.30); b=B(); pico_(b,(-.66,-.50,1.12),(.22,-.50,2.34),1.42); pon(b,'pico',True); b=B(); A=[(.24,1.18),(.86,1.18),(.98,1.60),(.12,1.60)]; lazos(b,[(A,-.18),(A,-.54),(esc(A,.95),-.565)],'oxido',True); [cil(b,(x,-.60,1.14),(x,-.50,1.14),.105,.105,'cromo',18) for x in(.36,.76)]; pon(b,'vagoneta',False,.010); b=B(); [mena_(b,(x,-.34,z),s) for x,z,s in((.34,1.70,.50),(.74,1.72,.54),(.54,1.88,.46))]; pon(b,'mineral')
    b=B(); tubo(b,[(-.46,-.16,2.98),(-.46,-.20,2.92)],.010,'cromo',6); farol_(b,(-.46,-.22,2.70),1.05); pon(b,'farol'); punto_luz((-.46,-.55,2.66),13); punto_luz((1.5,-1.3,2.9),30,(1,.78,.55),.1)
def c_diezmo():
    cielo([(0,(1.,.66,.36)),(.5,(.86,.72,.62)),(1,(.34,.40,.60))]); carta_c(1,'Diezmo','Nombra un recurso: cada|persona te da dos'); colina('hojab',.48,lambda x:1.96+.12*math.sin(x*2.4)); rampa('trigo',.86,1.62,-.14,.42); b=B(); caja(b,(.0,.16,2.10),(1.36,.44,1.02),'muro'); P=[(-.84,2.52),(.84,2.52),(.44,3.10),(-.44,3.10)]; lazos(b,[(P,.42),(P,-.18),(esc(P,.97),-.20)],'teja',True); caja(b,(0,-.075,1.98),(.62,.05,.86),'madera'); [cil(b,(-.29,-.110,z0),(.29,-.110,z1),.024,.024,'oscura',8) for z0,z1 in((1.60,2.38),(2.38,1.60))]; [caja(b,(q*.62,-.08,2.10),(.09,.06,1.02),'oscura') for q in(-1,1)]; caja(b,(0,-.08,2.50),(1.36,.06,.08),'oscura'); caja(b,(0,-.21,2.80),(.24,.03,.22),'oscura'); pon(b,'granero',False,.012)
    b=B(); cx=.0; torno(b,[(.30,0),(.40,.16),(.44,.34),(.45,.40),(.41,.40),(.36,.20)],(cx,-.36,1.06),'cuerda',30,.8); [tubo(b,[(cx+r*math.cos(q),-.36+r*.8*math.sin(q),z) for q in[2*math.pi*i/30 for i in range(30)]],.024,'madera',7,True) for r,z in((.355,1.16),(.415,1.28),(.450,1.46))]; pon(b,'cesta',True); b=B(); [espiga_(b,(cx+(k-6)*.035,-.36+.05*(k%3),1.40),(cx+(k-6)*.085,-.38+.06*(k%3),1.98+.10*math.cos((k-6)*.4)),.012,6,.042) for k in range(13)]; pon(b,'trigo',True)
    b=B(); [tronco_(b,(x,-.50,z),.120,.40,4) for x,z in((-.86,1.12),(-.60,1.12))]; [ladrillo_(b,(x,-.46,z),.62,a) for x,z,a in((.74,1.08,.0),(.78,1.24,.10))]; pon(b,'pares',False,.008); b=B(); [bolsa_(b,(x,-.10,1.22),.86,'cuerda') for x in(-.80,.84)]; pon(b,'sacos',True); b=B(); [moneda_(b,(x,-.40,1.60),.085) for x in(-.80,.84)]; pon(b)
def c_banquete():
    cielo([(0,(1.,.66,.44)),(.5,(.62,.38,.46)),(1,(.16,.10,.24))],.9); carta_c(2,'Banquete','Quien tenga más puntos|te regala 2 cartas'); pared_('muro',.42); C3=('telaT','telaL','telaC'); b=B(); H=lambda x,q:(x,.02+.10*q,3.10-.26*(1-(x/1.2)**2)-.18*q)
    for q in(0,1):
        tubo(b,[H(-1.2+2.4*i/24,q) for i in range(25)],.010,'cuerda',5)
        for k in range(9): x=-1.02+k*.255; p,r=H(x-.085,q),H(x+.085,q); b.add([(p[0],p[1]-.015,p[2]),(r[0],r[1]-.015,r[2]),((p[0]+r[0])/2,p[1]-.03,p[2]-.20)],[(0,2,1)],C3[(k+q)%3])
    pon(b,'banderines'); mesa_(1.42); b=B(); n=30; v=[(-1.02+2.04*i/n,-.575-.020*math.sin(i*1.05)*(1-j/3),1.12+.31*j/3) for i in range(n+1) for j in range(4)]+[(-1.02+2.04*i/n,-.10,1.432) for i in range(n+1)]; b.add(v,[(i*4+j,(i+1)*4+j,(i+1)*4+j+1,i*4+j+1) for i in range(n) for j in range(3)]+[(i*4+3,(i+1)*4+3,(n+1)*4+i+1,(n+1)*4+i) for i in range(n)],'telaC'); pon(b,'mantel',True)
    b=B(); T_=((.44,.0,.24),(.32,.24,.22),(.20,.46,.20)); [torno(b,[(.01,z),(r,z),(r+.012,z+.03),(r,z+.05),(r,z+h-.03),(r-.02,z+h),(.01,z+h)],(0,-.30,1.46),'lana',36) for r,z,h in T_]; torno(b,[(.01,0),(.52,0),(.54,.03),(.50,.04),(.01,.04)],(0,-.30,1.43),'oro',36); [elip(b,(r*.94*math.cos(q),-.30+r*.94*math.sin(q),1.46+z+h+.015),(.034,.034,.034),'cera',0,2) for r,z,h in T_ for q in[2*math.pi*i/round(r*36) for i in range(round(r*36))]]; [elip(b,((r+.012)*math.cos(q),-.30+(r+.012)*math.sin(q),1.46+z+h*.5),(.026,.018,.034),C3[i%3],0,1) for r,z,h in T_ for i,q in enumerate([math.pi+math.pi*k/round(r*20) for k in range(round(r*20)+1)])]; pon(b,'tarta',True)
    b=B(); [cabeza_oveja(b,(q*.125,-.32,2.31),.32) for q in(-1,1)]; pon(b,'pareja',True); b=B(); corona_(b,(.125,-.33,2.47),.26); pon(b); b=B()
    for x,a in((-.74,.12),(.74,-.12)): i=len(b.v); torno(b,[(.01,0),(.13,.0),(.135,.02),(.035,.05),(.030,.24),(.05,.28),(.13,.36),(.155,.50),(.150,.60),(.135,.60),(.13,.50),(.01,.44)],(x,-.40,1.43),'oro',26); elip(b,(x,-.40,1.98),(.13,.13,.012),'cera',0,2)
    [moneda_(b,(x,-.50,1.435),.075,0,False,1) for x in(-.52,.50)]; pon(b,'copas',True); b=B()
    for x in(-.98,.98): cil(b,(x,-.34,1.43),(x,-.34,1.78),.045,.042,'marfil',14); elip(b,(x,-.34,1.86),(.032,.032,.070),'estrella',0,2); torno(b,[(.10,0),(.11,.02),(.05,.04)],(x,-.34,1.43),'cromo',18)
    pon(b,'velas',True); [punto_luz((x*.98,-.55,1.92),7) for x in(-1,1)]; punto_luz((-1.4,-1.4,3.0),26,(1,.76,.52),.12)
def c_desvio():
    cielo([(0,(1.,.74,.48)),(.5,(.70,.80,.84)),(1,(.24,.42,.62))]); carta_c(2,'Desvío','Quita un camino abierto;|si es tuyo, lo recolocas'); nubes(((-.10,3.06,.8),)); colina('hojab',.48,lambda x:2.32+.14*math.sin(x*2.4+.5)); g=rampa('pasto',.86,2.22,-.12,.46,lambda x,t:.05*fbm(x,t,2)); b=B(); senda(b,g,lambda t:-.34+.30*t,lambda t:.74*(1-.50*t)); pon(b,'senda'); b=B(); R=random.Random(8)
    for k in range(20): t=R.uniform(.40,.62); x=-.34+.30*t+R.uniform(-.34,.34); q=g(x,t); s=R.uniform(.05,.11); elip(b,(q[0],q[1]-.02,q[2]+.05),(s,s*.8,s*.8),'adoquin',R.random()*3,1,.5,7,k)
    pon(b,'cascotes')
    for x,t,s in((-1.02,.62,3.2),(1.0,.78,3.0)): arbol(random.choice((0,3)),g(x,t),s)
    b=B(); z0=1.62; [cil(b,(-.36+q*.56+e*.10,-.34+.0,1.12),(-.36+q*.56,-.34,z0+.16),.026,.024,'madera',9) for q in(-1,1) for e in(-1,1)]
    for r,z in((0,z0),(1,z0-.27)):
        for k in range(8): x=-1.05+k*.172; caja(b,(x+.086,-.40,z),(.172,.045,.135),'cera' if (k+r)%2 else 'lana')
    pon(b,'valla',False,.008); b=B(); [farol_(b,(-.36+q*.56,-.42,z0+.24),.62) for q in(-1,1)]; pon(b)
    b=B(); cil(b,(.62,-.22,1.10),(.62,-.22,2.94),.046,.040,'madera',12); elip(b,(.62,-.22,2.97),(.062,.062,.062),'oro',0,2)
    for z,s,a in((2.66,-1,.10),(2.30,1,-.06)): P=giro([(.62+s*u,z+w) for u,w in((-.24,-.115),(.28,-.115),(.43,0),(.28,.115),(-.24,.115))],(.62,z),a*s); P=P if s>0 else P[::-1]; lazos(b,[(P,-.27),(P,-.315),(esc(P,.94),-.335)],'corte1' if s<0 else 'telaC',True)
    pon(b,'poste',False,.006); b=B(); P=[(.62+x,-.375,2.66+z) for x,z in((.17,-.03),(.05,-.02),(-.06,-.01),(-.17,.0))]; flecha_(b,P,.020,'cera',2.8); P=[(.62+x,-.375,2.30+z) for x,z in((-.17,.0),(-.05,.0),(.06,.0),(.17,.0))]; flecha_(b,P,.020,'cera',2.8); pon(b,'flecha',True)
def c_zancadilla():
    cielo([(0,(1.,.62,.36)),(.5,(.80,.72,.74)),(1,(.26,.34,.58))]); carta_c(2,'Zancadilla','Echa a un guardia ajeno|que esté en tu camino'); nubes(((.50,3.06,.75),)); colina('hojab',.48,lambda x:2.04+.12*math.sin(x*2.2+2)); g=rampa('pasto',.86,1.96,-.12,.45,lambda x,t:.04*fbm(x,t,2)); b=B(); senda(b,g,lambda t:.10-.20*t,lambda t:1.0*(1-.45*t)); pon(b,'senda'); b=B(); [cil(b,(x,-.40,1.00),(x+.03*q,-.40,1.66),.060,.050,'madera',12) for x,q in((-.98,-1),(.98,1))]; tubo(b,[(-1.0+2.0*i/20,-.40,1.46-.05*math.sin(math.pi*i/20)) for i in range(21)],.026,'cuerda',9); [tubo(b,[(x+.075*math.cos(q),-.40+.075*math.sin(q),1.46+.03*k) for q in[2*math.pi*i/16 for i in range(16)]],.020,'cuerda',7,True) for x in(-.99,.99) for k in(-1,0,1)]; pon(b,'cuerda',True)
    b=B(); Z=Matrix.Translation(Vector((.10,-.16,2.14)))@Matrix.Rotation(-.62,4,'Y')@Matrix.Translation(Vector((-.10,.16,-2.14))); escudo_(b,(-.42,.02,1.78),.36,'rojo',False,.2); cabeza_carnero(b,(.10,-.20,2.16),1.12,'cromo',None); b.v=[tuple(Z@Vector(q)) for q in b.v]; pon(b,'guardia',True)
    b=B(); C_=Matrix.Translation(Vector((-.62,-.30,2.72)))@Matrix.Rotation(.85,4,'Y'); i=len(b.v); torno(b,[(.225,0),(.220,.07),(.175,.17),(.085,.24),(.01,.255)],(0,0,0),'oro',28,.95); torno(b,[(.215,-.01),(.248,.01),(.248,.045),(.215,.06)],(0,0,0),'oro',28,.95); [elip(b,(0,-.215*math.cos(t),.05+.235*math.sin(t)),(.036,.05,.07),'rojo',0,2,.2,8,k) for k,t in enumerate([math.pi*(-.02+.60*j/10) for j in range(11)])]; b.v[i:]=[tuple(C_@Vector(q)) for q in b.v[i:]]; pon(b,'casco',True)
    b=B(); lanza(b,(.98,-.10,2.02),(.40,-.10,3.06)); pon(b,'lanza'); b=B(); [estrella_(b,(x,-.46,z),s,'estrella',-.02,5) for x,z,s in((-.24,2.92,.10),(.10,3.06,.075),(-.92,2.34,.075),(-.34,2.42,.06))]; pon(b); b=B(); R=random.Random(3); [elip(b,(.10+R.uniform(-.55,.50),-.34+R.uniform(-.05,.1),1.24+R.uniform(-.06,.12)),[R.uniform(.09,.17)]*3,'nube',0,2,.3,5,k) for k in range(13)]; pon(b,'polvo',True)
def raton_(b,c,s=1,q=1):   # de perfil; q=1 mira a la derecha
    x,y,z=c; elip(b,(x,y,z+.17*s),(.25*s,.16*s,.17*s),'adoquin',q*.10,3,.10,6); elip(b,(x+q*.25*s,y-.03*s,z+.23*s),(.150*s,.110*s,.110*s),'adoquin',q*-.30,3); elip(b,(x+q*.39*s,y-.04*s,z+.185*s),(.028*s,.028*s,.026*s),'petalo',0,2)
    for w,d in((.0,.03),(.10,-.07)): elip(b,(x+q*(.19-w*.6)*s,y+d*s,z+.345*s),(.088*s,.026*s,.090*s),'adoquin',0,2); elip(b,(x+q*(.19-w*.6)*s,y+d*s-.018*s,z+.342*s),(.058*s,.016*s,.060*s),'petalo',0,2)
    elip(b,(x+q*.295*s,y-.125*s,z+.265*s),(.024*s,.016*s,.026*s),'num',0,2); elip(b,(x+q*.302*s,y-.140*s,z+.274*s),(.007*s,.005*s,.007*s),'marfil',0,1); [tubo(b,[(x+q*.36*s,y-.09*s,z+.18*s),(x+q*.44*s,y-.17*s,z+(.18+.045*k)*s)],.0045*s,'marfil',4) for k in(-1,0,1)]
    tubo(b,[(x-q*(.22+.30*u)*s,y,z+(.08+.20*math.sin(u*3.4)*u)*s) for u in[i/14 for i in range(15)]],lambda u:s*(.026-.018*u),'petalo',8); [elip(b,(x+q*w*s,y-.09*s,z+.025*s),(.060*s,.040*s,.026*s),'petalo',0,2) for w in(-.10,.16)]
def queso_(b,c,s=1):
    x,y,z=c; P=[(x-.42*s,z),(x+.42*s,z),(x+.42*s,z+.40*s),(x-.42*s,z+.12*s)]; lazos(b,[(P,y+.20*s),(P,y-.20*s),(esc(P,.97),y-.215*s)],'petalo2',True); b.add([(P[2][0],y-.20*s,P[2][1]),(P[3][0],y-.20*s,P[3][1]),(P[3][0],y+.20*s,P[3][1]),(P[2][0],y+.20*s,P[2][1])],[(0,3,2,1)],'cera')
    for u,w,r in((-.12,.10,.050),(.10,.13,.070),(.30,.10,.045),(.28,.27,.055),(.12,.27,.035)): elip(b,(x+u*s,y-.212*s,z+w*s),(r*s,.012,r*s),'corte2',0,2)
def c_ratones():
    cielo([(0,(.36,.20,.12)),(1,(.07,.06,.09))],.8); carta_c(2,'Ratones','Quien te iguale o supere|pierde media mano'); b=B(); [caja(b,(-.96+k*.39,.24,2.2),(.375,.20,2.6),'madera') for k in range(6)]; caja(b,(0,.10,2.98),(2.4,.08,.14),'oscura'); pon(b,'tablas',False,.014); mesa_(1.34); b=B(); torno(b,[(.01,0),(.36,.0),(.46,.16),(.48,.42),(.40,.76),(.24,.94),(.20,.99),(.28,1.12),(.34,1.18),(.22,1.12),(.10,1.0)],(-.56,-.08,1.34),'cuerda',34,.85); tubo(b,[(-.56+.215*math.cos(q),-.08+.18*math.sin(q),2.30) for q in[2*math.pi*i/20 for i in range(20)]],.030,'rojo',8,True); pon(b,'saco',True)
    b=B(); elip(b,(-.36,-.45,1.56),(.13,.03,.11),'num',.2,2,.35,6); R=random.Random(6); [elip(b,(-.30+R.uniform(-.24,.34)*(1-k/90),-.50+R.uniform(-.06,.05),1.36+.17*(k/90)**2+R.uniform(0,.03)),(.026,.018,.014),'espiga',R.random()*3,1) for k in range(90)]; pon(b,'grano',True); b=B(); queso_(b,(.52,-.24,1.34),1.0); pon(b,'queso',False,.008); b=B(); raton_(b,(.60,-.28,1.66),.98,-1); pon(b,'raton',True); b=B(); raton_(b,(-.72,-.22,2.42),.66,1); raton_(b,(.02,-.50,1.34),.62,-1); pon(b,'otros',True)
    b=B(); naipe_(b,(.92,-.02,2.44),.92,-.30,'esmC'); naipe_(b,(.62,.04,2.58),.92,.0,'esmL'); naipe_(b,(.30,.0,2.52),.92,.28,'esmT'); pon(b,'cartas'); b=B(); farol_(b,(.0,-.16,2.02),.0001); pon(b); punto_luz((-1.5,-1.3,3.1),36,(1,.76,.48),.12)
def c_dorso_taller(): dorso('dorsoB','esmT',lambda b:rueda_(b,(0,-.24,1.75),.56,'oro',10,.09),'oro')
def c_dorso_lonja(): dorso('dorsoB','esmL',lambda b:ovillo_(b,(0,-.22,1.75),.50),'oro')
def c_dorso_concejo(): dorso('dorsoB','esmC',lambda b:corona_(b,(0,-.24,1.70),1.55),'oro')
CARTAS.update({k[2:]:v for k,v in list(globals().items()) if k.startswith('c_') and callable(v)})
