# Escenas de cada carta. Ventana util: x -1.07..1.07, z .70..3.33 (con texto de reglas: desde 1.02)
def arboles(g,filas):
    for t,paso,s0,s1,h in filas:
        x=-1.12+random.random()*paso*.6
        while x<1.15: arbol(random.choice((0,1,2)),g(x+random.uniform(-.05,.05),t),random.uniform(s0,s1),h); x+=paso*random.uniform(.8,1.2)
def nubes(L,m='nube',y=.46):
    b=B()
    for x,z,s in L:
        for k,(dx,dz,r) in enumerate(((0,0,.13),(.13,-.02,.10),(-.14,-.02,.10),(.05,.07,.10),(-.06,.06,.09),(.24,-.05,.06),(-.24,-.05,.06))): elip(b,(x+dx*s,y,z+dz*s),(r*s*1.15,.05,r*s*.8),m,0,2,.25,5,k)
    pon(b,'nubes',True)
def flores(g,n=26,m=('petalo','petalo2','lana')):
    b=B()
    for k in range(n):
        x=random.uniform(-1.05,1.05); p=g(x,random.uniform(.02,.55)); c=random.choice(m); cil(b,p,(p[0],p[1],p[2]+.055),.005,.004,'hoja2',5); elip(b,(p[0],p[1]-.008,p[2]+.065),(.020,.014,.020),c,0,1)
    pon(b)
def c_madera():
    cielo([(0,(.98,.66,.34)),(.5,(.82,.74,.58)),(1,(.34,.50,.56))]); marco('madera'); titulo('Madera'); emblema('madera')
    colina('hojab',.47,lambda x:1.70+.20*math.sin(x*2.1+1)+.12*fbm(x,0,1.5)); g=rampa('bosque',.52,1.55); arboles(g,((.98,.20,3.4,4.6,'hojab'),(.66,.30,4.4,5.6,'hojac')))
    for x,s in((-.98,6.6),(1.0,6.2)): arbol(1,g(x,.22),s,'hoja1')
    b=B(); r=.215
    for x,z in((-.43,0),(0,0),(.43,0),(-.215,1),(.215,1),(0,2)): tronco_(b,(x+random.uniform(-.01,.01),-.40-random.uniform(0,.05),.92+z*r*1.735),r*random.uniform(.96,1.01),.55,5)
    pon(b,'troncos'); b=B(); an=-.62; C,S=math.cos(an),math.sin(an); q=(.10,1.93); rot=lambda P:[(q[0]+x*C-z*S,q[1]+x*S+z*C) for x,z in P]
    A=rot([(-.27,-.13),(-.29,.03),(-.25,.17),(-.02,.075),(.13,.075),(.13,-.065),(-.02,-.065)]); lazos(b,[(A,-.47),(A,-.55),(esc(A,.86),-.575)],'cromo',True); u=rot([(.045,-.10),(.045,1.18)]); cil(b,(u[0][0],-.51,u[0][1]),(u[1][0],-.51,u[1][1]),.042,.036,'madera',12); pon(b,'hacha',False,.006)
def c_lana():
    cielo([(0,(.98,.80,.56)),(.45,(.74,.84,.86)),(1,(.25,.50,.68))]); marco('lana'); titulo('Lana'); emblema('lana'); nubes(((.35,3.02,1.1),(-.28,2.66,.7),(.95,2.55,.8)))
    colina('hojab',.47,lambda x:1.95+.18*math.sin(x*1.9+2)); colina('hojac',.42,lambda x:1.72+.16*math.sin(x*2.4)); g=rampa('pasto',.55,1.62); flores(g,34)
    for x,t,s in((.98,.75,3.4),(-1.0,.85,3.0),(.75,.95,2.4)): arbol(3,g(x,t),s,'hoja2')
    b=B()
    for x,y in((-.26,-.24),(-.02,-.05),(.34,-.24),(.56,-.05)): cil(b,(x,y,.74),(x,y,1.34),.062,.075,'negro',12)
    n=210; ga=math.pi*(3-math.sqrt(5))
    for k in range(n):
        w=1-2*(k+.5)/n; r=math.sqrt(1-w*w); a=k*ga; d=Vector((r*math.cos(a),r*math.sin(a),w))
        if d.y<.35: elip(b,(.17+d.x*.66,-.12+d.y*.33,1.60+d.z*.47),(.125,.105,.120),'lana',0,2,.55,10,k)
    elip(b,(.17,-.10,1.60),(.62,.30,.44),'lana',0,3); elip(b,(.88,-.14,1.74),(.12,.10,.12),'lana',0,2,.5,9,5); cabeza_oveja(b,(-.50,-.46,1.74),1.30); pon(b,'oveja',True)
def c_trigo():
    cielo([(0,(1.0,.60,.24)),(.5,(1.0,.78,.44)),(1,(.40,.56,.66))]); marco('trigo'); titulo('Trigo'); emblema('trigo'); nm('sol',(1,.8,.4),(1,.85,.5),3,emit=(1,.70,.30),es=2.4,ao=False); b=B(); elip(b,(.46,.50,2.62),(.34,.02,.34),'sol',0,3); pon(b,'sol',True)
    colina('hojab',.47,lambda x:1.62+.14*math.sin(x*2.2+.6)); g=rampa('trigo',.52,1.60); mt_=mata()
    for j in range(9):
        t=.98-.115*j; x=-1.12
        while x<1.14: p=g(x,t); o=put(mt_,(p[0],p[1],p[2]-.02),random.random()*6,random.uniform(3.6,4.6)); x+=.115
    b=B(); R_=random.Random(3); c=(0,-.34,1.42)
    for i in range(96):
        u=R_.uniform(-1,1); w=R_.uniform(-1,1)*math.sqrt(1-u*u*.6); q=(c[0]+u*.105,c[1]+w*.075,c[2]); cil(b,(u*.36,c[1]+w*.12,.72),q,.012,.011,'espiga',5,False); e=(u*.70,c[1]+w*.20,2.38-.34*u*u+R_.uniform(-.12,.08)); espiga_(b,q,e,.011,6,.040)
    pon(b,'gavilla'); b=B(); T2=[(.150*math.cos(t),c[1]+.115*math.sin(t),c[2]) for t in[2*math.pi*i/28 for i in range(28)]]
    for dz in(-.05,0,.05): tubo(b,[(p[0],p[1],p[2]+dz) for p in T2],.034,'rojo',10,True)
    for q in(-1,1):
        tubo(b,[(q*(.02+.19*math.sin(t)),c[1]-.15-.02*math.sin(t*.5),c[2]+.02+.11*math.sin(2*t)*.9+.03*math.sin(t)) for t in[math.pi*i/18 for i in range(19)]],.022,'rojo',8); tubo(b,[(q*(.02+.11*t),c[1]-.15,c[2]-.02-.34*t+.03*math.sin(t*6)) for t in[i/12 for i in range(13)]],.020,'rojo',8)
    pon(b,'lazo',True)
def c_arcilla():
    cielo([(0,(1.0,.56,.30)),(.5,(.94,.72,.52)),(1,(.42,.52,.60))]); marco('arcilla'); titulo('Arcilla'); emblema('arcilla')
    def esca(x,t): h=.55*math.exp(-((x+.55)**2*3+(t-.9)**2*4))+.42*math.exp(-((x-.75)**2*5+(t-1)**2*4))+.10*fbm(x,t,2.4); q=h/.10; k=math.floor(q); return .10*(k+sst(.6,1,q-k))+.012*fbm(x,t*3,9)
    colina('hojab',.48,lambda x:1.78+.12*math.sin(x*3)); g=rampa('cerroO',.52,1.58,f=esca)
    b=B(); k_=(.52,.10,1.12); torno(b,[(.40,-.10),(.39,.18),(.35,.42),(.26,.66),(.17,.80),(.125,.86),(.125,1.10),(.155,1.12),(.155,1.18),(.10,1.18)],k_,'muro',36,.75)
    for j in range(9):
        z=k_[2]-.05+j*.093; r=.405-.022*max(0,j-2)-.016*max(0,j-4)
        for i in range(13):
            a=math.pi*(1+(i+.5*(j%2))/13); caja(b,(k_[0]+r*math.cos(a),k_[1]+r*.75*math.sin(a),z),(.085*r/.4,.03,.074),'ladrillo' if j<2 or (i*7+j*5)%11<2 else 'muro')
    pon(b,'horno',False,.006); b=B(); A=[(k_[0]+.15*math.cos(t),k_[2]+.16+.15*math.sin(t)) for t in[math.pi*i/14 for i in range(15)]]+[(k_[0]-.15,k_[2]-.06),(k_[0]+.15,k_[2]-.06)]; lazos(b,[(esc(A,1.25),-.19),(esc(A,1.25),-.235),(A,-.235),(A,-.17)],'piedra'); lazos(b,[(A,-.165),(A,-.17)],'brasa',True); pon(b)
    b=B(); R_=random.Random(2)
    for fila,(n,x0) in enumerate(((3,-.62),(3,-.52),(2,-.40),(1,-.30))):
        for i in range(n): ladrillo_(b,(x0+i*.50+R_.uniform(-.012,.012),-.40+R_.uniform(-.03,.03),.84+fila*.232),.90,R_.uniform(-.02,.02))
    ladrillo_(b,(.86,-.36,.86),.82,.5); pon(b,'ladrillos',False,.014)
def c_mineral():
    cielo([(0,(.86,.72,.66)),(.5,(.56,.66,.78)),(1,(.16,.28,.46))]); marco('mineral'); titulo('Mineral'); emblema('mineral')
    def pic(x,t):
        pk=lambda a,b_,h,w:h*max(0,1-math.hypot(x-a,(t-b_)*.9)/w)**1.15; e=max(pk(.12,.95,1.95,1.15),pk(-.72,.80,1.15,.75),pk(.92,.75,1.05,.72)); r=abs(noise.fractal(Vector((x*2.1,t*2.1,4)),.9,2.1,6)); return e*(1.12-.72*r)+.05*fbm(x,t,6)
    rampa('monteC',.60,1.0,.02,.50,pic); g=rampa('roca2',.50,1.02,-.16,.10); b=B(); y=-.34
    for q in(0,1): caja(b,(0,y-.13+q*.30,.745+q*.05),(2.5,.035,.05),'cromo')
    for k in range(9): caja(b,(-1.1+k*.275,y+.02,.70),(.10,.42,.05),'madera')
    for x in(-.34,.34): cil(b,(x,y-.17,.92),(x,y-.09,.92),.165,.165,'oxido',28); cil(b,(x,y-.20,.92),(x,y-.17,.92),.055,.05,'cromo',16); [cil(b,(x,y-.175,.92),(x+.14*math.cos(a),y-.175,.92+.14*math.sin(a)),.016,.016,'oxido',6) for a in(.4,1.45,2.5,3.54,4.6,5.63)]
    A=[(-.56,1.03),(.56,1.03),(.74,1.58),(-.74,1.58)]; lazos(b,[(A,.10),(A,y-.10),(esc(A,.97),y-.125)],'oxido',True); caja(b,(0,y-.05,1.60),(1.56,.44,.07),'cromo'); [caja(b,(x,y-.13,1.30),(.055,.03,.52),'cromo',-x*.30) for x in(-.42,0,.42)]; [elip(b,(x*(.9 if z<1.3 else 1.12),y-.150,z),(.020,.016,.020),'cromo',0,1) for x in(-.42,0,.42) for z in(1.12,1.46)]
    pon(b,'vagoneta',False,.010); b=B(); R_=random.Random(8)
    for k in range(24): x=R_.uniform(-.60,.60); h=(1-(x/.75)**2)*.42; elip(b,(x,y+R_.uniform(-.10,.16),1.62+R_.random()*h),[R_.uniform(.10,.19)]*3,'monte' if k%4 else 'cromo',R_.random()*3,1,.6,7,k)
    for k,(x,h,a) in enumerate(((-.22,.50,.22),(.10,.62,-.05),(.34,.42,-.35))): A2=[(x+.065*math.cos(t)*1,1.86) for t in(0,)]; cil(b,(x,y-.05,1.80),(x-math.sin(a)*h,y-.10,1.80+math.cos(a)*h),.075,.062,'cromo',6); cil(b,(x-math.sin(a)*h,y-.10,1.80+math.cos(a)*h),(x-math.sin(a)*(h+.12),y-.10,1.80+math.cos(a)*(h+.12)),.062,.002,'cromo',6)
    pon(b,'mena'); b=B(); farol_(b,(.90,y-.05,1.34),1.15); tubo(b,[(.90,y-.05,1.66),(.86,y-.05,1.72),(.78,y-.05,1.66)],.014,'cromo',6); pon(b)
def lanza(b,p,q):
    p,q=Vector(p),Vector(q); d=(q-p).normalized(); n=Vector((d.z,0,-d.x)); cil(b,p,q,.030,.028,'madera',10); P=[tuple(q+n*a+d*h) for a,h in((-.075,.02),(0,-.05),(.075,.02),(0,.34))]; P=[(u[0],u[2]) for u in P]; lazos(b,[(P,q.y+.03),(P,q.y),(esc(P,.18),q.y-.045)],'cromo',True); cil(b,tuple(q-d*.12),tuple(q),.045,.045,'oro',12)
def muralla(y,z0,z1,m='piedra'):
    b=B(); R_=random.Random(6); fila=0; z=z0
    while z<z1:
        x=-1.3+(fila%2)*.17
        while x<1.3: caja(b,(x,y+R_.uniform(-.02,.02),z),(.325,.20,.185),m); x+=.34
        z+=.20; fila+=1
    for k in range(5): caja(b,(-1.02+k*.51,y-.02,z+.03),(.30,.24,.26),m)
    pon(b,'muralla',False,.020)
def c_guardia():
    cielo([(0,(1.,.50,.26)),(.55,(.70,.42,.44)),(1,(.12,.14,.30))]); marco('oscuro'); titulo('Guardia','Mueve al ladrón y roba|una carta a un vecino'); emblema('guardia'); muralla(.36,.95,2.45); b=B(); lanza(b,(-.96,-.10,1.05),(.80,-.10,2.98)); lanza(b,(.96,-.04,1.05),(-.62,-.04,2.80)); pon(b)
    b=B(); escudo_(b,(0,-.30,2.06),.70,'rojo'); pon(b,'escudo',True); b=B()
    for q in(-1,1): farol_(b,(q*.88,-.02,1.62),1.25); caja(b,(q*.88,.12,1.92),(.05,.34,.05),'oxido')
    pon(b)
def senda(b,g,cx,an,n=26,m='adoquin'):   # calzada de piedra sobre una rampa
    R_=random.Random(5)
    for j in range(n):
        t=j/n; w=an(t); k=max(3,round(w/.085))
        for i in range(k+1): x=cx(t)+(i/k-.5)*w+R_.uniform(-.01,.01); p=g(x,t); s=(w/k)*.56; elip(b,(p[0],p[1]-.012,p[2]+.008),(s,s*.55,s*.62),m,R_.random(),1,.4,7,j*9+i)
def c_cuadrilla():
    cielo([(0,(1.,.72,.42)),(.5,(.70,.80,.80)),(1,(.22,.46,.60))]); marco('oscuro'); titulo('Cuadrilla','Construye dos caminos|sin pagar nada'); emblema('cuadrilla'); nubes(((.55,3.0,1.),)); colina('hojab',.48,lambda x:2.42+.16*math.sin(x*2.3+1)); g=rampa('pasto',.86,2.32,-.10,.46,lambda x,t:.10*math.sin(x*2+t*5)+.04*fbm(x,t,2)); b=B(); senda(b,g,lambda t:.52*math.sin(t*5.6+.2)*(1-.45*t),lambda t:.62*(1-.72*t)); pon(b,'senda')
    for x,t,s in((-.98,.30,4.0),(.98,.45,3.6),(-.80,.90,2.4),(.86,.95,2.2)): arbol(random.choice((0,3)),g(x,t),s)
    b=B(); pala_(b,(.70,-.36,1.14),(-.40,-.36,2.36),1.30); pico_(b,(-.72,-.48,1.14),(.42,-.48,2.44),1.35); pon(b,'herramientas',True)
def c_hallazgo():
    cielo([(0,(1.,.78,.50)),(.5,(.56,.80,.80)),(1,(.10,.38,.52))]); marco('oscuro'); titulo('Hallazgo','Toma del banco dos|recursos a tu elección'); emblema('hallazgo'); nubes(((.50,3.02,1.),(-.2,2.75,.6))); colina('agua_c',.44,lambda x:1.92+.012*math.sin(x*30)); g=rampa('desierto',.90,1.62,-.14,.40,lambda x,t:.03*math.sin(x*14+t*9+fbm(x,t,2)*3)+.05*fbm(x,t,1.6)); b=B(); y=-.20
    for k in range(4): caja(b,(0,y,1.17+k*.135),(1.36,.50,.128),'madera')
    for k in range(5): a=.25+k*.36; caja(b,(0,y+.36+.10*math.cos(a),1.80+.30*math.sin(a)*1.25),(1.36,.10,.145),'madera')
    for x in(-.46,.46): caja(b,(x,y,1.375),(.12,.54,.57),'oro'); [caja(b,(x,y+.33+.10*math.cos(.25+k*.36),1.80+.375*math.sin(.25+k*.36)),(.12,.12,.150),'oro') for k in range(5)]
    caja(b,(0,y-.27,1.56),(.24,.05,.24),'oro'); pon(b,'cofre',False,.012); b=B(); cil(b,(0,y-.31,1.58),(0,y-.29,1.58),.030,.030,'num',12); caja(b,(0,y-.30,1.53),(.026,.02,.08),'num'); [elip(b,(x,y-.285,z),(.022,.016,.022),'oro',0,1) for x in(-.46,.46) for z in(1.15,1.38,1.60)]; pon(b)
    b=B(); elip(b,(0,y+.02,1.68),(.62,.20,.07),'brasa',0,3); pon(b,'luz',True); b=B(); tronco_(b,(-.42,y-.16,1.83),.15,.3,4); tronco_(b,(-.20,y-.06,1.99),.12,.3,4); ladrillo_(b,(.36,y-.10,1.80),.72,.22); mena_(b,(.10,y-.12,1.90),.62); pon(b,'botin'); b=B(); ovillo_(b,(.42,y+.02,2.02),.155); pon(b,'ovillo',True); b=B(); [espiga_(b,(x,y+.02,1.75),(x+q,y-.02,2.42+h),.013,6,.045) for x,q,h in((-.02,-.12,0),(.02,.0,.10),(.06,.13,.02))]; pon(b)
    b=B(); [estrella_(b,(x,-.10,z),s,'estrella',-.02,4) for x,z,s in((-.72,2.42,.10),(.74,2.50,.12),(-.40,2.72,.07),(.30,2.86,.08))]; pon(b)
def c_acaparador():
    cielo([(0,(.86,.34,.30)),(.5,(.42,.14,.28)),(1,(.10,.05,.16))]); marco('oscuro'); titulo('Acaparador','Nombra un recurso: todos|te dan los que tengan'); emblema('acaparador'); b=B(); iman_(b,(.05,-.28,2.58),1.32); pon(b,'iman',True); b=B()
    for q in(-1,1):
        for k,(w,h) in enumerate(((.12,.20),(.24,.34),(.38,.46))): x0=.05+q*.555; tubo(b,[(x0+q*(w*math.sin(t)*.9-.0),-.16+.02*k,1.70-h*math.sin(t*.5)*.9+.0) for t in[math.pi*i/20 for i in range(21)]],.011,'estrella',6)
    pon(b,'campo',True); b=B(); g=rampa('pizarra',.90,1.35,-.14,.40)
    for x,z,a,s in((-.64,1.52,.5,.74),(-.20,1.32,-.25,.80),(.36,1.36,.35,.74),(.76,1.60,-.6,.66),(-.80,1.20,.1,.66),(.84,1.20,.12,.62),(.08,1.66,.9,.60)): ladrillo_(b,(x,-.34-.05*random.random(),z),s,a)
    pon(b,'ladrillos',False,.012)
def torre_faro(b,c,r0,r1,h,n=5):
    x,y,z=c
    for k in range(n): a,b_=k/n,(k+1)/n; cil(b,(x,y,z+h*a),(x,y,z+h*b_),r0+(r1-r0)*a,r0+(r1-r0)*b_,'muro' if k%2==0 else 'rojo',32)
    t=z+h; cil(b,(x,y,t),(x,y,t+.05),r1*1.45,r1*1.45,'piedra',32); cil(b,(x,y,t+.05),(x,y,t+.24),r1*.62,r1*.62,'ventana',20)
    for k in range(10): a=math.pi*k/5; cil(b,(x+r1*.72*math.cos(a),y+r1*.72*math.sin(a),t+.05),(x+r1*.72*math.cos(a),y+r1*.72*math.sin(a),t+.25),.010,.010,'cromo',6); cil(b,(x+r1*1.34*math.cos(a),y+r1*1.34*math.sin(a),t+.05),(x+r1*1.34*math.cos(a),y+r1*1.34*math.sin(a),t+.14),.007,.007,'cromo',6)
    tubo(b,[(x+r1*1.34*math.cos(a),y+r1*1.34*math.sin(a),t+.14) for a in[2*math.pi*i/28 for i in range(28)]],.009,'cromo',6,True); cil(b,(x,y,t+.25),(x,y,t+.44),r1*1.05,.012,'rojo',28); elip(b,(x,y,t+.47),(.030,.030,.034),'oro',0,2); return t+.145
def c_faro():
    cielo([(0,(.42,.30,.40)),(.45,(.14,.16,.32)),(1,(.018,.03,.09))]); marco('punto'); titulo('Faro','1 punto de victoria'); emblema('punto','esmalteB','oro'); b=B(); R_=random.Random(5)
    for k in range(46): r=R_.uniform(.006,.014); elip(b,(R_.uniform(-1.05,1.05),.50,R_.uniform(2.0,3.3)),(r,.004,r),'estrella',0,1)
    pon(b); g=rampa('agua_c',.92,1.50,-.10,.46,lambda x,t:.022*math.sin(x*9+t*22)+.03*fbm(x,t*3,3)); b=B(); [elip(b,(x,y,z),(r,r*.45,r*.62),'monte',0,3,.8,5,k) for k,(x,y,z,r) in enumerate(((0,.10,1.26,.48),(-.42,.08,1.20,.27),(.46,.10,1.21,.29),(.14,.0,1.18,.24),(-.80,.12,1.18,.12),(.86,.05,1.16,.11)))]; pon(b,'rocas')
    b=B(); z=torre_faro(b,(0,-.06,1.42),.27,.17,1.10); pon(b,'faro',False); b=B()
    for x,zz in((-.08,1.62),(.05,1.98),(-.03,2.26)): caja(b,(x,-.06-.262+.04*(zz-1.4),zz),(.065,.03,.10),'ventana')
    caja(b,(.02,-.335,1.47),(.11,.03,.18),'madera'); pon(b); b=B()
    for q in(-1,1): cil(b,(q*.08,-.05,z),(q*1.35,-.02,z+.02+.10*q),.045,.26,'haz',28,False)
    pon(b,'haz',True); d=bpy.data.lights.new('p','POINT'); d.energy=9; d.color=(1,.62,.30); d.shadow_soft_size=.06; o=bpy.data.objects.new('p',d); o.location=(0,-.42,z); col.objects.link(o)
def c_molino():
    cielo([(0,(1.,.66,.36)),(.5,(.84,.80,.68)),(1,(.28,.52,.64))]); marco('punto'); titulo('Molino','1 punto de victoria'); emblema('punto','esmalteB','oro'); nubes(((.62,2.98,.9),(-.72,2.45,.7))); colina('hojab',.48,lambda x:1.85+.15*math.sin(x*2.6)); g=rampa('pasto',.88,1.66,-.12,.42); mt_=mata()
    for k in range(120): x=random.uniform(-1.12,1.12); t=random.uniform(.05,.95); (abs(x)>.44) and put(mt_,g(x,t),random.random()*6,random.uniform(3.0,3.9))
    b=B(); torno(b,[(.40,0),(.39,.06),(.34,.5),(.28,1.02),(.285,1.05),(.30,1.05),(.30,1.09)],(0,.06,1.10),'muro',36,.8); torno(b,[(.335,0),(.325,.04),(.24,.20),(.12,.32),(.01,.36)],(0,.06,2.19),'teja',36,.8); pon(b,'torre',True); b=B()
    A=[(.095*math.cos(t),1.42+.095*math.sin(t)) for t in[math.pi*i/12 for i in range(13)]]+[(-.095,1.12),(.095,1.12)]; lazos(b,[(esc(A,1.22),-.24),(esc(A,1.22),-.285),(A,-.285),(A,-.25)],'piedra'); lazos(b,[(A,-.25),(A,-.262)],'madera',True); [caja(b,(x,-.235+(z-1.6)*.05,z),(.085,.05,.11),'ventana') for x,z in((-.15,1.74),(.16,1.86))]; pon(b)
    b=B(); h=(0,-.36,2.22); cil(b,(0,-.05,2.22),(0,-.42,2.22),.055,.055,'madera',14); elip(b,(0,-.44,2.22),(.075,.05,.075),'oro',0,2)
    for k in range(4):
        a=.36+k*math.pi/2; d=Vector((math.cos(a),0,math.sin(a))); n=Vector((-math.sin(a),0,math.cos(a))); H=Vector(h); L_=.98; cil(b,H,H+d*L_,.028,.018,'madera',8)
        for i in range(8): p=H+d*(.26+i*.10); cil(b,p,p+n*.22,.009,.009,'madera',6)
        cil(b,H+d*.26+n*.22,H+d*.96+n*.22,.010,.010,'madera',6); P=[H+d*(.27+.69*i/8)+n*(.012+.20*j/4)+Vector((0,.016-.035*math.sin(math.pi*j/4)*math.sin(math.pi*i/8),0)) for i in range(9) for j in range(5)]; b.add(P,[(i*5+j,(i+1)*5+j,(i+1)*5+j+1,i*5+j+1) for i in range(8) for j in range(4)],'vcrema')
    pon(b,'aspas')
def dovelas(b,cx,cz,r,y0,y1,g=.10,n=11,m='piedra'):
    for k in range(n): a=math.pi*(k+.5)/n; caja(b,(cx+(r+g/2)*math.cos(a),(y0+y1)/2,cz+(r+g/2)*math.sin(a)),(g*.96,y1-y0,math.pi*(r+g/2)/n*.94),m,a)
def c_puente():
    cielo([(0,(1.,.74,.48)),(.5,(.72,.80,.76)),(1,(.24,.46,.56))]); marco('punto'); titulo('Puente','1 punto de victoria'); emblema('punto','esmalteB','oro'); colina('hojab',.48,lambda x:2.42+.20*math.sin(x*2.0+.5)); colina('hojac',.44,lambda x:2.16+.14*math.sin(x*2.9+2)); nubes(((.55,3.02,.9),)); g=rampa('agua_c',.90,1.95,-.16,.40,lambda x,t:.016*math.sin(x*7+t*26)+.03*fbm(x*.6,t*3,3)); b=B(); R_=random.Random(3); arc=((-.52,1.42,.36),(.52,1.42,.36)); y0,y1=-.34,-.06
    for j in range(12):
        z=1.10+j*.105
        for i in range(17):
            x=-1.28+i*.165+(j%2)*.08; lim=2.16-.16*(x/1.2)**2
            if abs(x)>1.06 or z>lim or any((math.hypot(x-a,max(0,z-c_))<r+.13 and z>=c_-.35) and not(z<c_ and abs(x-a)>r+.05) for a,c_,r in arc): continue
            caja(b,(x,(y0+y1)/2+R_.uniform(-.012,.012),z),(.155,y1-y0,.097),'piedra')
    for a,c_,r in arc: dovelas(b,a,c_,r,y0-.03,y1,.115,13); [caja(b,(a+q*(r+.055),(y0+y1)/2-.015,c_-.05-k*.105),(.11,y1-y0+.03,.097),'piedra') for q in(-1,1) for k in range(4)]
    for i in range(12): x=-.9625+i*.175; caja(b,(x,y0+.02,2.25-.16*(x/1.2)**2),(.165,.12,.12),'muro',-.265*x*.9)
    A=[(-.17,1.05),(.17,1.05),(0,1.25)]; pon(b,'puente',False,.010); b=B(); [farol_(b,(x,y0+.02,2.42-.16*(x/1.2)**2),.9) for x in(-.88,0,.88)]; pon(b); b=B(); [elip(b,(x,-.30,z),(r,r*.5,r*.6),'monte',0,2,.6,6,k) for k,(x,z,r) in enumerate(((-1.02,1.06,.15),(.0,1.06,.13),(1.0,1.05,.16)))]; pon(b)
def c_campanario():
    cielo([(0,(1.,.62,.36)),(.5,(.80,.70,.66)),(1,(.22,.36,.54))]); marco('punto'); titulo('Campanario','1 punto de victoria'); emblema('punto','esmalteB','oro'); nubes(((-.80,2.30,.7),(.88,2.72,.8))); colina('hojab',.48,lambda x:1.45+.10*math.sin(x*3)); b=B(); R_=random.Random(4)
    for q in(-1,1):
        for j in range(12): z=1.02+j*.125; caja(b,(q*.62+(.02 if j%2 else -.02)*q,-.12+R_.uniform(-.01,.01),z),(.30,.40,.117),'piedra')
    for j in range(6):
        z=2.06+j*.115; x0=math.sqrt(max(0,.655**2-(z+.05-2.05)**2)) if z<2.68 else 0
        for q in(-1,1):
            if .80-x0>.05: caja(b,(q*(x0+.80)/2,-.08,z),(.80-x0,.30,.108),'muro')
    caja(b,(0,-.12,1.03),(1.62,.50,.12),'muro'); dovelas(b,0,2.05,.47,-.32,.08,.17,15); pon(b,'arco',False,.012); b=B()
    for j in range(5):
        z=2.70+j*.115; w=.92-j*.165; n=max(2,round(w/.115))
        for i in range(-n,n+1): x=i*w/n; cil(b,(x,-.36+j*.055,z-.02),(x,-.20+j*.055,z+.10),.066,.060,'teja',10)
    caja(b,(0,-.10,2.72),(1.90,.36,.10),'madera'); pon(b,'tejado'); b=B(); torno(b,[(.0,.60),(.10,.60),(.15,.56),(.185,.45),(.20,.30),(.235,.14),(.30,.03),(.345,-.02),(.345,-.06),(.30,-.06)],(0,-.24,1.62),'bronce',44); cil(b,(0,-.24,2.18),(0,-.24,2.42),.05,.05,'oxido',12); elip(b,(0,-.26,1.52),(.075,.075,.085),'oxido',0,2); [tubo(b,[(r*math.cos(a),-.24+r*math.sin(a),z) for a in[2*math.pi*i/40 for i in range(40)]],.013,'oro',6,True) for r,z in((.330,1.60),(.215,1.90),(.200,1.96))]; pon(b,'campana',True); b=B(); caja(b,(0,-.24,2.36),(.95,.10,.09),'madera'); pon(b,'viga',False,.01)
def carpa(b,c,r,h,c1,c2,n=12,ap=.6):
    x,y,z=c
    for k in range(n):
        a0,a1=math.pi+math.pi*k/n,math.pi+math.pi*(k+1)/n; m=c1 if k%2==0 else c2; P=[]
        for i in range(7):
            u=i/6; rr2=r*(u**.82); zz=z+h*(1-u)+.03*math.sin(u*3.1)*-1.4
            for q in range(4): a=a0+(a1-a0)*q/3; P.append((x+rr2*math.cos(a),y+rr2*math.sin(a)*ap-.01*math.sin(math.pi*q/3),zz))
        for q in range(4): a=a0+(a1-a0)*q/3; P.append((x+r*1.005*math.cos(a),y+r*1.005*math.sin(a)*ap-.012,z-.07-.055*math.sin(math.pi*q/3)))
        b.add(P,[(i*4+q,(i+1)*4+q,(i+1)*4+q+1,i*4+q+1) for i in range(7) for q in range(3)],m)
def c_feria():
    cielo([(0,(1.,.70,.42)),(.5,(.80,.82,.74)),(1,(.26,.52,.62))]); marco('punto'); titulo('Feria','1 punto de victoria'); emblema('punto','esmalteB','oro'); colina('hojab',.48,lambda x:1.88+.12*math.sin(x*2.4)); g=rampa('pasto',.88,1.62,-.10,.44); b=B(); carpa(b,(.62,.20,2.02),.50,.55,'vazul','vcrema'); carpa(b,(-.30,-.02,1.96),.66,.78,'vrojo','vcrema'); pon(b,'carpas',True); b=B()
    for x,y,z0,z1 in((-.92,-.10,1.0,1.95),(.32,-.10,1.0,1.95),(-.50,-.36,.98,1.92),(-.10,-.36,.98,1.92),(.16,.10,1.1,2.0),(1.08,.10,1.1,2.0)): cil(b,(x,y,z0),(x,y,z1),.022,.022,'madera',8)
    cil(b,(-.30,-.02,2.72),(-.30,-.02,3.02),.014,.010,'cromo',8); caja(b,(-.30,-.30,1.30),(.98,.24,.07),'madera'); caja(b,(-.30,-.28,1.14),(.90,.20,.26),'oscura'); pon(b,'postes',False,.006); b=B(); P=[(-.30+.03*0,-.02,2.99)]; b.add([(-.29,-.03,3.00),(-.29,-.03,2.84),(-.02,-.05,2.93)],[(0,1,2)],'vazul'); pon(b)
    b=B(); ladrillo_(b,(-.62,-.34,1.40),.46); mena_(b,(-.32,-.36,1.42),.34); tronco_(b,(-.02,-.40,1.42),.085,.2,3); pon(b); b=B(); ovillo_(b,(.72,-.22,1.18),.17); ovillo_(b,(.44,-.26,1.10),.12); cabeza_oveja(b,(.88,-.34,1.42),.0001); pon(b,'lanas',True); b=B(); cu=lambda x:3.12-.20*(1-(x/1.1)**2); tubo(b,[(-1.1+2.2*i/40,-.20,cu(-1.1+2.2*i/40)) for i in range(41)],.009,'cuerda',6)
    for k in range(11): x=-1.0+k*.2; z=cu(x); b.add([(x-.07,-.205,cu(x-.07)),(x+.07,-.205,cu(x+.07)),(x,-.225,z-.20)],[(0,1,2)],('vrojo','vcrema','vazul','vteja')[k%4])
    pon(b)
def c_ruta():
    cielo([(0,(1.,.64,.36)),(.5,(.78,.80,.74)),(1,(.18,.42,.58))]); marco('especial'); titulo('Gran Ruta','2 puntos: la ruta más larga|(5 caminos o más)'); emblema('cuadrilla','esmalteA','oro'); nubes(((-.62,2.62,.8),(.82,3.02,.8))); colina('hojab',.49,lambda x:2.05+.2*math.sin(x*2.3+2)); g=rampa('pasto',.86,1.15,-.14,.46,lambda x,t:1.62*t*math.exp(-(x-.10)**2*1.5)+.05*fbm(x,t,2)); b=B(); zz=lambda t:.10+.78*(1-t*.88)*(abs((t*4.2+.35)%2-1)*2-1); senda(b,g,zz,lambda t:.30*(1-.62*t),66); pon(b,'senda')
    p=g(.10,.97); b=B(); cil(b,p,(p[0],p[1]-.02,p[2]+.52),.018,.014,'cromo',8); P=[]; n=10
    for i in range(n+1): x=p[0]+.36*i/n; w=.035*math.sin(i*.9)*i/n; P+=[(x,p[1]-.03-w,p[2]+.51),(x,p[1]-.03-w,p[2]+.27)]
    b.add(P,[(2*i,2*i+2,2*i+3,2*i+1) for i in range(n)],'rojo'); pon(b,'bandera',True); b=B()
    for x,t in((-.62,.10),(.80,.16)): q=g(x,t); A=[(q[0]-.07,q[2]-.05),(q[0]+.07,q[2]-.05),(q[0]+.07,q[2]+.17)]+[(q[0]+.07*math.cos(a),q[2]+.17+.07*math.sin(a)) for a in(.6,1.2,1.57,2.0,2.6)]+[(q[0]-.07,q[2]+.17)]; lazos(b,[(A,q[1]),(A,q[1]-.09),(esc(A,.85),q[1]-.105)],'piedra',True)
    pon(b)
    for x,t,s in((-1.0,.25,3.6),(1.02,.35,3.6),(-.88,.75,2.6),(.98,.85,2.4)): arbol(random.choice((0,1,3)),g(x,t),s)
def c_gran_guardia():
    cielo([(0,(1.,.46,.26)),(.55,(.52,.26,.36)),(1,(.08,.08,.22))]); marco('especial'); titulo('Gran Guardia','2 puntos: la guardia mayor|(3 guardias o más)'); emblema('guardia','esmalteB','oro'); muralla(.38,.95,2.30); b=B(); [lanza(b,(x*.55,-.02,1.05),(x*1.05,-.02,2.82-abs(x)*.12)) for x in(-.85,-.3,.3,.85)]; pon(b); b=B(); escudo_(b,(-.56,-.14,1.92),.46,'azul',False,.16); escudo_(b,(.56,-.14,1.92),.46,'teja',False,-.16); escudo_(b,(0,-.36,2.04),.64,'rojo'); pon(b,'escudos',True); b=B(); [estrella_(b,(q*.56,-.24,1.97),.15,'oro',-.06,5) for q in(-1,1)]; pon(b)
def dorso(f,esm,ic,aro):
    marco(f); b=B(); r=.196; R_=random.Random(12)
    for j in range(-1,14):
        for i in range(-4,5):
            x=(i+(j%2)*.5)*r*1.732; z=.16+j*r*1.5
            if abs(x)>1.28 or not 0<z<3.5: continue
            d=math.hypot(x,(z-1.75)*.8); h=.05+.10*(.5+.5*math.sin(d*7.5)); P=hexa(r*.93,x,z); lazos(b,[(P,.30),(P,.12-h),(esc(P,.86),.10-h)],esm,True)
    pon(b,'panal'); b=B(); P=hexa(.80,0,1.75); lazos(b,[(P,.2),(P,-.12),(esc(P,.96),-.17),(esc(P,.88),-.17),(esc(P,.85),-.12)],aro); lazos(b,[(esc(P,.87),-.05),(esc(P,.86),-.09)],'pizarra',True); [elip(b,(p[0],-.18,p[1]),(.045,.03,.045),'cromo' if aro=='oro' else 'oro',0,2) for p in esc(P,.92)]; pon(b,'medalla'); b=B(); ic(b); pon(b,'motivo',True)
def c_dorso_recurso(): dorso('dorsoA','esmalteA',lambda b:cabeza_oveja(b,(0,-.20,1.72),1.30),'cromo')
def c_dorso_desarrollo(): dorso('dorsoB','esmalteB',lambda b:farol_(b,(0,-.26,1.70),2.6),'oro')
CARTAS={k[2:]:v for k,v in list(globals().items()) if k.startswith('c_') and callable(v)}
