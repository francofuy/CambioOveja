# La casa de la pantalla de inicio: sala, mesa, objetos y persona. Uso: casa.py CARPETA [solo=nombre,nombre]
# Unidades: 1 = 6 cm. El tablero es la isla de verdad, en el origen y a su tamaño; todo lo demas se mide desde ahi.
import os, sys, json, math, random
exec(open('exporta.py').read().split('# ---------- vegetacion y animales')[0])
TZ=-.62; SUELO_Z=TZ-12.6                     # altura de la mesa y del suelo
# ---------- materiales propios de la casa (frecuencias bajas: los objetos son grandes) ----------
nm('mesa',(.150,.070,.030),(.300,.155,.070),1.5,rough=(.28,.55),bump=.40,bscale=5,ao=False)
nm('tarima',(.110,.060,.032),(.230,.135,.075),1.2,rough=(.45,.80),bump=.45,bscale=4,ao=False)
nm('viga',(.075,.040,.022),(.150,.085,.048),1.4,rough=(.60,.90),bump=.60,bscale=4,ao=False)
nm('yeso',(.50,.42,.31),(.66,.57,.44),.7,rough=(.75,.95),bump=.35,bscale=3.2,ao=False)
nm('jersey',(.62,.40,.075),(.80,.55,.13),2.2,rough=(.80,1.),bump=.30,bscale=16,trans=.12,ao=False)
nm('jerseyx',(.62,.40,.075),(.80,.55,.13),2.2,rough=(.80,1.),bump=.30,bscale=16,trans=.12,ao=False)
nm('piel',(.56,.29,.175),(.67,.37,.235),1.2,rough=(.42,.62),bump=.06,bscale=9,trans=.22,ao=False)
nm('labio',(.44,.13,.10),(.50,.17,.13),1.2,rough=(.35,.5),bump=.05,bscale=9,trans=.2,ao=False)
nm('pelo',(.050,.020,.011),(.120,.048,.024),2.2,rough=(.34,.58),bump=.38,bscale=10,ao=False)
nm('panuelo',(.028,.135,.130),(.050,.215,.200),2.,rough=(.75,.95),bump=.35,bscale=12,trans=.18,ao=False)
nm('tela',(.62,.55,.44),(.76,.69,.57),1.4,rough=(.8,1.),bump=.35,bscale=9,trans=.45,ao=False)
nm('laton',(.62,.38,.12),(.80,.54,.20),2.5,metal=1,rough=(.18,.42),bump=.12,bscale=9,ao=False)
nm('loza',(.66,.62,.54),(.78,.74,.66),1.5,rough=(.10,.28),bump=.06,bscale=6,ao=False)
nm('lozaA',(.035,.13,.15),(.06,.21,.23),1.5,rough=(.10,.28),bump=.08,bscale=6,ao=False)
nm('masa',(.46,.25,.09),(.66,.42,.19),3.,rough=(.7,.95),bump=.5,bscale=12,ao=False)
nm('libroA',(.24,.045,.035),(.33,.075,.05),2.,rough=(.5,.75),bump=.2,bscale=10,ao=False)
nm('libroB',(.035,.10,.13),(.055,.155,.19),2.,rough=(.5,.75),bump=.2,bscale=10,ao=False)
nm('libroC',(.30,.20,.06),(.42,.29,.10),2.,rough=(.5,.75),bump=.2,bscale=10,ao=False)
nm('libroD',(.07,.12,.055),(.11,.18,.085),2.,rough=(.5,.75),bump=.2,bscale=10,ao=False)
nm('papel',(.70,.62,.48),(.82,.75,.61),2.,rough=(.75,.95),bump=.2,bscale=10,ao=False)
nm('cera',(.72,.63,.46),(.84,.76,.59),2.,rough=(.35,.6),bump=.05,bscale=8,trans=.35,ao=False)
nm('verde',(.035,.10,.022),(.085,.18,.040),3.,rough=(.45,.75),bump=.25,bscale=9,trans=.35,ao=False)
nm('barro',(.34,.105,.045),(.47,.165,.075),2.,rough=(.7,.95),bump=.35,bscale=9,ao=False)
nm('tejaA',(.30,.085,.040),(.46,.150,.070),.35,rough=(.7,.95),bump=.5,bscale=1.6,ao=False)
nm('tejaB',(.20,.075,.050),(.32,.125,.080),.35,rough=(.7,.95),bump=.5,bscale=1.6,ao=False)
nm('fachada',(.50,.42,.32),(.66,.57,.45),.25,rough=(.8,.95),bump=.3,bscale=1.2,ao=False)
nm('fachadaB',(.42,.30,.21),(.55,.41,.30),.25,rough=(.8,.95),bump=.3,bscale=1.2,ao=False)
nm('marlejos',(.020,.10,.13),(.035,.15,.18),.05,rough=(.25,.45),bump=.3,bscale=.4,ao=False)
nm('cristal',(1,.62,.30),(1,.72,.38),1.,emit=(1,.50,.16),es=2.4,ao=False)      # bombilla de la lampara
nm('llama',(1,.45,.12),(1,.60,.20),1.,emit=(1,.42,.10),es=6.,ao=False)
nm('caja_a',(.026,.120,.140),(.042,.175,.195),1.6,rough=(.35,.6),bump=.15,bscale=8,ao=False)
nm('caja_b',(.60,.24,.055),(.74,.33,.085),1.6,rough=(.35,.6),bump=.15,bscale=8,ao=False)
EMI=('ventana','brasa','llama')
SUB=2
def cil(b,p,q,r1,r2,m,n=12,tapas=True): cil_(b,p,q,r1,r2,m,n,tapas)
def tubo(b,pts,r,m,n=8,cierra=False): tubo_(b,pts,r,m,n,cierra)
def elip(b,c,r,m,ang=0,sub=2,amp=0,fr=5,seed=0): elip_(b,c,r,m,ang,sub,amp,fr,seed)

# ---------- piezas organicas: se funden varias formas en una sola malla suave ----------
def funde(formas,m,voxel=.16,suave=10,ratio=.5,mira=None):
    b=B(); formas(b); me=b.mesh('f'); o=bpy.data.objects.new('f',me); col.objects.link(o)
    k=o.modifiers.new('r','REMESH'); k.mode='VOXEL'; k.voxel_size=voxel; k.use_smooth_shade=True
    k=o.modifiers.new('s','SMOOTH'); k.factor=.5; k.iterations=suave
    if ratio<1: k=o.modifiers.new('d','DECIMATE'); k.ratio=ratio
    bpy.context.view_layer.update(); dg=bpy.context.evaluated_depsgraph_get(); e=o.evaluated_get(dg); n=bpy.data.meshes.new_from_object(e,depsgraph=dg); bpy.data.objects.remove(o)
    n.materials.clear(); n.materials.append(M[m]); n.polygons.foreach_set('use_smooth',[True]*len(n.polygons)); n.polygons.foreach_set('material_index',[0]*len(n.polygons)); q=bpy.data.objects.new('org',n); col.objects.link(q); return q
def punto(nombre,m,ang):   # guarda en el canal de brasa el angulo alrededor del eje: por ahi corren las columnas del punto
    i0,n=MODS[nombre]['v']; c,s_=np.array(MODS[nombre]['c']),MODS[nombre]['s']; d=np.frombuffer(bytes(BUF[i0:i0+n*12]),dtype=[('p','<i2',3),('m','u1'),('b','u1'),('n','i1',3),('a','u1')]).copy(); P=d['p']/32767*s_+c; k=d['m']==NMAT.index(m); d['b'][k]=np.clip((ang(P[k])/(2*math.pi)%1)*255,0,255); BUF[i0:i0+n*12]=d.tobytes()
def capsula(b,p,q,r1,r2,m='piel',n=4):   # cadena de esferas que se funden despues
    p,q=Vector(p),Vector(q); L=(q-p).length; k=max(n,int(L/(min(r1,r2)*.55))+1)
    for i in range(k+1): t=i/k; c=p.lerp(q,t); r=r1+(r2-r1)*t; elip_(b,tuple(c),(r,r,r),m,0,2)

# ---------- sala ----------
VT=(-17.2,-5.0,-3.6,15.6)      # hueco de la ventana del fondo: x0, x1, z0, z1
YF=24.                         # pared del fondo
def rejilla(xs,zs,f,m,hueco=None):   # pared en cuadricula, con hueco y oclusion en los vertices
    v=[f(x,z) for z in zs for x in xs]; n=len(xs); c=[]
    for j in range(len(zs)-1):
        for i in range(n-1):
            if hueco and xs[i]>=hueco[0]-1e-6 and xs[i+1]<=hueco[1]+1e-6 and zs[j]>=hueco[2]-1e-6 and zs[j+1]<=hueco[3]+1e-6: continue
            c.append((j*n+i,j*n+i+1,(j+1)*n+i+1,(j+1)*n+i))
    o=put(mesh('pared',v,c,m,False)); q=o.data.polygons[0]; (q.normal.dot(Vector((0,0,5))-q.center)<0) and o.data.flip_normals(); o.data['ok']=1   # siempre mirando hacia dentro
def pasos(a,b,p,fijos=()):
    L=sorted(set([a,b,*fijos])); O=[]
    for u,w in zip(L,L[1:]): n=max(1,round((w-u)/p)); O+=[u+(w-u)*i/n for i in range(n)]
    return O+[L[-1]]
if quiere('casa_sala'):
    limpia(); X0,X1,Z1=-36.,33.,31.; x0,x1,z0,z1=VT
    rejilla(pasos(X0,X1,2.6,(x0,x1)),pasos(SUELO_Z,Z1,2.6,(z0,z1)),lambda x,z:(x,YF,z),'yeso',VT)
    rejilla(pasos(-72,YF,3.4),pasos(SUELO_Z,Z1,3.),lambda y,z:(X0,y,z),'yeso'); rejilla(pasos(-72,YF,3.4),pasos(SUELO_Z,Z1,3.),lambda y,z:(X1,y,z),'yeso')
    b=B(); R=random.Random(4); y=-72.   # tarima
    while y<YF:
        w=2.05 if y>-24 else 6.; x=X0-R.uniform(0,9)
        while x<X1: L=R.uniform(13,21)*(1 if y>-24 else 3); a,c=max(x,X0),min(x+L,X1); (c-a>.4) and b.box(((a+c)/2,y+w/2,SUELO_Z-.4+R.uniform(-.02,.02)),(c-a-.10,w-.10,.4),'tarima'); x+=L
        y+=w
    # zocalo, marco de la ventana, alfeizar y cuarterones
    b.box(((X0+X1)/2,YF-.25,SUELO_Z),(X1-X0,.5,1.7),'viga'); W=.95
    for x in(x0-W/2,x1+W/2): b.box((x,YF-.10,z0-.2),(W,1.5,z1-z0+.4),'viga')
    b.box(((x0+x1)/2,YF-.10,z1),(x1-x0+2*W+.9,1.7,1.15),'viga'); b.box(((x0+x1)/2,YF-1.0,z0-.75),(x1-x0+2*W+1.5,3.6,.75),'viga')
    m_=(x0+x1)/2
    for s_ in(-1,1):
        a,c=(x0,m_) if s_<0 else (m_,x1); b.box((a+.24,YF+.55,z0),(.48,.55,z1-z0),'viga'); b.box((c-.24,YF+.55,z0),(.48,.55,z1-z0),'viga'); b.box(((a+c)/2,YF+.55,z0),(c-a,.55,.55),'viga'); b.box(((a+c)/2,YF+.55,z1-.55),(c-a,.55,.55),'viga')
        b.box(((a+c)/2,YF+.55,z0),(.26,.34,z1-z0),'viga')
        for k in(1,2): b.box(((a+c)/2,YF+.55,z0+(z1-z0)*k/3-.13),(c-a,.34,.26),'viga')
    # grosor del muro alrededor del hueco
    for x in(x0,x1): b.add([(x,YF,z0),(x,YF+2.4,z0),(x,YF+2.4,z1),(x,YF,z1)],[(0,1,2,3)],'yeso')
    b.add([(x0,YF,z0),(x1,YF,z0),(x1,YF+2.4,z0),(x0,YF+2.4,z0)],[(0,1,2,3)],'yeso'); b.add([(x0,YF,z1),(x1,YF,z1),(x1,YF+2.4,z1),(x0,YF+2.4,z1)],[(3,2,1,0)],'yeso')
    # barra y cortinas recogidas
    cil(b,(x0-3.2,YF-1.3,z1+2.5),(x1+3.2,YF-1.3,z1+2.5),.17,.17,'laton',10)
    for x in(x0-3.2,x1+3.2): elip(b,(x,YF-1.3,z1+2.5),(.36,.36,.36),'laton')
    put(b.mesh('sala'))
    def cortina(lado):
        n,k=46,20; v=[]; a=x0-2.8 if lado<0 else x1+2.8
        for j in range(k+1):
            t=j/k; z=z1+2.4-(z1+2.4-(z0-2.6))*t; rec=math.exp(-((t-.62)/.20)**2); an=4.6*(1-.62*rec)*(1-.10*t); c=a+(-lado)*an*.5*(1-rec*.55)
            for i in range(n+1): u=i/n; v.append((c+(u-.5)*an,YF-1.35+.52*math.sin(u*31+math.sin(t*5)*.6)*(1-.45*rec)+.10*math.sin(u*9+t*4),z))
        put(mesh('cortina',v,[(j*(n+1)+i,j*(n+1)+i+1,(j+1)*(n+1)+i+1,(j+1)*(n+1)+i) for j in range(k) for i in range(n)],'tela'))
        z=z1+2.4-(z1+2.4-(z0-2.6))*.62; b=B(); c=a+(-lado)*4.6*.38*.5*.45; torno(b,[(1.02,-.22),(1.12,0),(1.02,.22)],(c,YF-1.35,z),'panuelo',18,.62); put(b.mesh('alzapanos',True))
    cortina(-1); cortina(1)
    suelta('casa_sala',list(col.objects),3.2,34)
if quiere('casa_techo'):   # aparte: desaparece cuando la camara sube
    limpia(); b=B(); X0,X1,Z1=-36.,33.,31.
    for x in(-24.,2.,24.): b.box((x,(YF-72)/2,Z1-2.8),(2.2,YF+72,2.4),'viga')
    b.box(((X0+X1)/2,(YF-72)/2,Z1),(X1-X0,YF+72,.6),'yeso'); put(b.mesh('techo')); suelta('casa_techo',list(col.objects),3.2,20)
if quiere('casa_mesa'):   # tablero de tablas con canto redondeado, faldon y patas torneadas
    limpia(); b=B(); X,Y0,Y1=16.5,-10.6,8.9; n=7; w=(Y1-Y0)/n; R=random.Random(6)
    for k in range(n):
        y=Y0+(k+.5)*w; nx=12; v=[]; h=.92; r=.22; a,c=y-w/2+.030,y+w/2-.030
        P=[(a,-h),(c,-h),(c,-r*.4),(c-r*.4,0),(a+r*.4,0),(a,-r*.4)] if 0<k<n-1 else ([(a+.25,-h),(c,-h),(c,-r*.4),(c-r*.4,0),(a+.45,0),(a,-.35)] if k==0 else [(a,-h),(c-.25,-h),(c,-.35),(c-.45,0),(a+r*.4,0),(a,-r*.4)])
        for i in range(nx+1): x=-X+2*X*i/nx; v+=[(x,q,TZ+z) for q,z in P]
        b.add(v,[(i*6+j,(i+1)*6+j,(i+1)*6+(j+1)%6,i*6+(j+1)%6) for i in range(nx) for j in range(6)]+[tuple(range(5,-1,-1)),tuple(range(nx*6,nx*6+6))],'mesa')
    for y in(Y0+1.3,Y1-1.3): b.box((0,y,TZ-.92-1.7),(2*X-4,.6,1.7),'viga')
    for x in(-X+2.2,X-2.2):
        b.box((x,(Y0+Y1)/2,TZ-.92-1.7),(.6,Y1-Y0-2.6,1.7),'viga')
        for y in(Y0+1.5,Y1-1.5): b.box((x,y,TZ-.92-2.2),(1.35,1.35,2.2),'viga'); torno(b,[(.50,0),(.62,.5),(.42,1.1),(.60,3.6),(.52,6.2),(.70,7.2),(.48,7.8),(.66,8.5),(.66,9.5)],(x,y,SUELO_Z),'viga',14)
    put(b.mesh('mesa')); suelta('casa_mesa',list(col.objects),2.2,34)
if quiere('casa_bandeja'):   # bandeja redonda con el mar dentro: aro de madera, filo de laton y rumbos incrustados
    limpia(); b=B(); torno(b,[(5.90,-.40),(5.90,.045),(5.97,.115),(6.10,.135)],(0,0,0),'laton',96); torno(b,[(6.10,.135),(6.62,.105),(6.86,-.02),(6.90,-.22),(6.78,-.50),(6.62,TZ)],(0,0,0),'viga',96); torno(b,[(0.01,-.40),(5.90,-.40)],(0,0,0),'caja_a',48)
    for k in range(32):   # marcas de los rumbos en el aro
        a=2*math.pi*k/32; g=k%8==0; h=k%4==0; r=6.36; L=.36 if g else .24 if h else .13; w=.12 if g else .07 if h else .045; C,S=math.cos(a),math.sin(a); z=.128
        P=[(r-L*.5,0),(r,w),(r+L*.5,0),(r,-w)]; b.add([(x*C-y*S,x*S+y*C,z-(x-6.10)*.055+.004) for x,y in P],[(0,3,2,1)],'laton')
    put(b.mesh('bandeja',True)); suelta('casa_bandeja',list(col.objects),.5,30,suelo=TZ)
if quiere('casa_lampara'):   # campana de laton con bombilla; origen en la boca de la campana
    limpia(); b=B(); torno(b,[(2.70,0),(2.76,.10),(2.72,.20),(2.35,.75),(1.75,1.35),(1.05,1.80),(.55,2.02),(.42,2.45),(.42,2.85),(.10,2.98)],(0,0,0),'laton',44); torno(b,[(2.66,.02),(2.30,.68),(1.70,1.26),(1.02,1.70),(.30,1.88)],(0,0,0),'loza',44)
    elip(b,(0,0,.62),(.62,.62,.74),'cristal',0,3); cil(b,(0,0,1.15),(0,0,1.85),.30,.36,'laton',14); cil(b,(0,0,2.9),(0,0,22.),.07,.07,'negro',7)
    put(b.mesh('lampara',True)); suelta('casa_lampara',list(col.objects),1.2,30)
if quiere('casa_silla'):   # respaldo de la silla: dos montantes y tres travesanos curvos
    limpia(); b=B()
    for s_ in(-1,1): tubo(b,[(s_*3.15,0,-7.5),(s_*3.2,.1,-2),(s_*3.3,.45,3.),(s_*3.35,1.0,7.2)],.36,'viga',9); elip(b,(s_*3.36,1.05,7.5),(.46,.46,.52),'viga')
    for z,h in((1.4,.8),(3.7,.8),(6.1,1.2)): v=[]; n=12; [v.extend([(-3.2+6.4*i/n,.25+z*.10+.75*math.sin(math.pi*i/n)+d,z+q) for d,q in((-.16,0),(.16,0),(.16,h+.25*math.sin(math.pi*i/n)),(-.16,h+.25*math.sin(math.pi*i/n)))]) for i in range(n+1)]; b.add(v,[(i*4+j,(i+1)*4+j,(i+1)*4+(j+1)%4,i*4+(j+1)%4) for i in range(n) for j in range(4)],'viga')
    put(b.mesh('silla',True)); suelta('casa_silla',list(col.objects),1.2,28)

# ---------- estanteria con cosas de la casa, a la derecha de la persona ----------
def libros(b,x,y,z,x1,R,alto=(3.0,4.2)):
    while x<x1-.5:
        w=R.uniform(.45,.95); h=R.uniform(*alto); d=R.uniform(2.2,2.8); m=R.choice(('libroA','libroB','libroC','libroD','libroB','libroA')); b.box((x+w/2,y,z),(w*.94,d,h),m); b.box((x+w/2,y-.06,z+.10),(w*.66,d-.05,h-.2),'papel')
        for q in(.16,.80): b.box((x+w/2,y-d/2-.015,z+h*q),(w*.95,.05,.13),'laton')
        x+=w
    return x
def maceta(b,c,s,R,n=26,caida=0):
    x,y,z=c; torno(b,[(.72*s,0),(.95*s,1.25*s),(1.08*s,1.27*s),(1.08*s,1.55*s),(.90*s,1.55*s),(.85*s,1.35*s)],c,'barro',18)
    for k in range(n):
        a=k*2.399+R.random()*.5; e=R.uniform(.5,1.35); L=R.uniform(1.4,2.5)*s; w=.30*s; o=Vector((x+.35*s*math.cos(a),y+.35*s*math.sin(a),z+1.35*s)); d=Vector((math.cos(a)*math.cos(e),math.sin(a)*math.cos(e),math.sin(e))); l_=Vector((-math.sin(a),math.cos(a),0)); P=[]
        for i in range(5): t=i/4; c_=o+d*L*t+Vector((0,0,-1))*(L*t*t*(.55+caida)); g=w*math.sin(math.pi*(.12+.88*t)**.8)*(1 if i<4 else 0); P+=[tuple(c_-l_*g),tuple(c_+Vector((0,0,-.10*s*math.sin(math.pi*t)))),tuple(c_+l_*g)]
        b.add(P,[(i*3+j,i*3+j+1,(i+1)*3+j+1,(i+1)*3+j) for i in range(4) for j in range(2)],'verde')
if quiere('casa_estante'):
    limpia(); b=B(); R=random.Random(12); x0,x1=5.4,24.; y=YF-1.75; Z=(-6.0,-.2,5.6,11.4)
    for x in(x0,x1): b.box((x,y,SUELO_Z),(.6,3.4,28.),'viga')
    for z in(*Z,16.4): b.box(((x0+x1)/2,y,z-.5),(x1-x0,3.4,.5),'viga')
    b.box(((x0+x1)/2,YF-.12,SUELO_Z),(x1-x0,.2,28.),'tarima')
    a=libros(b,x0+.6,y,Z[1],14.4,R); b.box((a+.55,y,Z[1]),(.7,2.4,3.5),'libroC',0); libros(b,17.6,y,Z[1],x1-.4,R)
    a=libros(b,11.8,y,Z[2],x1-.4,R,(2.8,4.4)); maceta(b,(8.2,y-.1,Z[2]),1.05,R,30,.5)
    libros(b,x0+.6,y,Z[3],10.4,R,(2.6,3.8)); maceta(b,(20.6,y-.1,Z[3]),.95,R,26,.7)
    # cajas de juegos apiladas, tarros y un reloj de pared
    for k,(m,w) in enumerate((('caja_a',5.6),('caja_b',5.2),('libroD',4.7))): b.box((9.2+.15*k,y-.15,Z[0]+k*1.02),(w,2.9,1.),m); b.box((9.2+.15*k,y-1.62,Z[0]+k*1.02+.34),(w*.62,.03,.32),'papel')
    for k,(x,h) in enumerate(((14.6,2.3),(16.6,1.8),(18.5,2.5),(20.6,1.9))): torno(b,[(.10,0),(.72,.02),(.78,.2),(.78,h*.8),(.55,h),(.62,h+.06),(.62,h+.42),(.10,h+.46)],(x,y-.2,Z[0]),('lozaA','loza','barro','lozaA')[k],16)
    torno(b,[(.10,0),(.60,.02),(.66,.2),(.60,1.3),(.42,1.6)],(16.2,y-.4,Z[1]),'loza',16); b.box((14.6,y,Z[3]),(3.2,1.2,3.7),'viga'); put(b.mesh('estante'))
    b=B(); torno(b,[(.01,-.10),(1.18,-.10),(1.34,0),(1.30,.12)],(0,0,0),'papel',28); torno(b,[(1.30,-.16),(1.46,-.10),(1.46,.16)],(0,0,0),'laton',28)   # esfera del reloj
    for k in range(12): a=k*math.pi/6; b.box((1.02*math.cos(a),1.02*math.sin(a),-.13),(.20,.06,.02),'negro',a)
    b.box((.0,.36,-.15),(.09,.78,.03),'negro',.0); b.box((.24,-.10,-.15),(.08,.56,.03),'negro',1.15); o=put(b.mesh('reloj'),(14.6,y-.66,Z[3]+2.05),rx=math.pi/2); o.scale=(1,1,-1)
    suelta('casa_estante',list(col.objects),1.5,30)
if quiere('casa_oveja'):   # oveja de madera y lana en la estanteria
    limpia(); b=B(); R=random.Random(5)
    for k in range(34): w=1-2*(k+.5)/34; r=math.sqrt(1-w*w); a=k*G; elip(b,(1.25*r*math.cos(a),.80*r*math.sin(a),1.75+.72*w),(.40,.40,.38),'lana',0,2,.22,9,k)
    elip(b,(1.62,0,2.35),(.46,.36,.42),'viga'); elip(b,(1.30,0,2.72),(.40,.42,.28),'lana',0,2,.2,9,3)
    for s_ in(-1,1): elip(b,(1.42,s_*.50,2.42),(.16,.34,.13),'viga'); elip(b,(1.90,s_*.20,2.45),(.055,.055,.07),'laton',0,1)
    for x in(-.7,.7):
        for y in(-.38,.38): cil(b,(x,y,0),(x,y,1.2),.15,.18,'viga',8)
    put(b.mesh('oveja',True)); suelta('casa_oveja',list(col.objects),.8,30,suelo=0)

# ---------- la ciudad que se ve por la ventana: tejados que bajan hasta el puerto ----------
def casita(b,x,y,z,w,d,h,g,R,luz):
    m=R.choice(('fachada','fachada','fachadaB')); t=R.choice(('tejaA','tejaA','tejaB')); C,S=math.cos(g),math.sin(g); T=lambda u,v,q:(x+u*C-v*S,y+u*S+v*C,z+q); b.box((x,y,z),(w,d,h),m,g); hh=w*R.uniform(.32,.46); o=.5
    v=[T(-w/2-o,-d/2-o,h-.3),T(w/2+o,-d/2-o,h-.3),T(w/2+o,d/2+o,h-.3),T(-w/2-o,d/2+o,h-.3),T(0,-d/2-o,h+hh),T(0,d/2+o,h+hh)]; b.add(v,[(0,4,5,3),(1,2,5,4)],t); b.add([T(-w/2,-d/2,h-.02),T(w/2,-d/2,h-.02),T(0,-d/2,h+hh-.3)],[(0,1,2)],m)
    for q in range(max(1,int(h/4.2))):
        for u in(-.27,.27): c=T(u*w,-d/2-.05,1.6+q*4.); (abs(u)<.4) and b.box(c,(1.05,.14,1.65),'ventana' if R.random()<luz else 'negro',g)
    if R.random()<.6: c=T(w*.22,d*.1,h+hh*.35); b.box(c,(.95,.95,2.3),m,g); b.box((c[0],c[1],c[2]+2.3),(1.2,1.2,.3),t,g)
if quiere('casa_ciudad'):
    limpia(); b=B(); R=random.Random(21)
    for f_ in range(9):   # hileras cada vez mas lejos y mas abajo
        y=YF+17+f_*13.5; z=-24-f_*3.6; an=30+f_*15; x=-28-f_*13+R.uniform(0,6)
        while x<an*.35+4: w=R.uniform(7,11.5); casita(b,x+w/2,y+R.uniform(-3,3),z+R.uniform(-1.5,1.5),w,R.uniform(8,12),R.uniform(8,16.5)+(5 if R.random()<.15 else 0),R.uniform(-.12,.12),R,.50); x+=w+R.uniform(.2,2.4)
    x,y,z=-31.,112.,-52.; b.box((x,y,z),(9,9,42),'fachada'); b.box((x,y,z+42),(10.4,10.4,1.2),'tejaB'); b.box((x,y,z+43.2),(7,7,8),'fachada')   # campanario
    for s_ in(-1,1): b.box((x+s_*1.7,y-3.55,z+44.4),(1.7,.2,4.6),'ventana')
    v=[(x-4.4,y-4.4,z+51),(x+4.4,y-4.4,z+51),(x+4.4,y+4.4,z+51),(x-4.4,y+4.4,z+51),(x,y,z+64)]; b.add(v,[(0,1,4),(1,2,4),(2,3,4),(3,0,4)],'tejaA')
    x,y,z=-62.,205.,-56.   # faro del puerto
    for k in range(5): b.cyl((x,y,z+k*8),5.2-.5*k,5.2-.5*(k+1),8,'fachada' if k%2==0 else 'tejaA',14)
    b.cyl((x,y,z+40),3.6,3.6,.8,'fachada',14); b.cyl((x,y,z+40.8),1.9,1.9,4.2,'ventana',10); b.cyl((x,y,z+45),3.,.2,3.2,'tejaA',12)
    b.add([(-420,140,-56),(260,140,-56),(260,900,-56),(-420,900,-56)],[(0,1,2,3)],'marlejos')
    b.add([(-420,20,-60),(260,20,-30),(260,150,-60),(-420,150,-60)],[(0,1,2,3)],'fachadaB'); put(b.mesh('ciudad')); suelta('casa_ciudad',list(col.objects),5.,14)

# ---------- la persona: torso, cabeza, brazo (en reposo a lo largo de +x) y mano ----------
# Sentada detras de la mesa y mirando hacia -y. Origen del torso: la cadera
HOMBRO=(2.95,-.10,9.0); CUELLO=(0,-.40,10.55)      # articulaciones, en el espacio del torso
if quiere('casa_torso'):
    limpia()
    def f(b):
        elip_(b,(0,0,1.6),(3.25,2.35,2.6),'jersey',0,3); elip_(b,(0,.05,5.0),(3.0,2.15,3.6),'jersey',0,3); elip_(b,(0,.0,7.6),(3.05,1.95,2.2),'jersey',0,3)
        for s_ in(-1,1): elip_(b,(s_*2.55,-.05,8.75),(1.42,1.40,1.40),'jersey',0,3); elip_(b,(s_*1.3,.10,9.6),(1.5,1.05,.80),'jersey',0,3)
        elip_(b,(0,.0,9.9),(1.35,1.25,1.0),'jersey',0,3)
    funde(f,'jersey',.17,14,.42)
    b=B(); n=34   # cuello vuelto del jersey y panuelo con nudo
    for k,(r,z,g) in enumerate(((1.40,10.02,.40),(1.30,10.42,.36))): tubo(b,[((r+.05*math.sin(i*1.7))*math.cos(2*math.pi*i/n),-.15+(r*.94)*math.sin(2*math.pi*i/n),z+.05*math.sin(i*.9+k)) for i in range(n)],g,'jersey',10,True)
    put(b.mesh('cuello',True)); suelta('casa_torso',list(col.objects),1.1,34); punto('casa_torso','jersey',lambda P: np.arctan2(P[:,0],-P[:,1])+math.pi)
if quiere('casa_cabeza'):   # origen en la base del cuello
    limpia()
    def f(b):
        capsula(b,(0,.15,-.6),(0,.05,1.2),.92,.86); elip_(b,(0,.18,3.05),(1.52,1.66,1.62),'piel',0,3); elip_(b,(0,-.42,2.10),(1.12,1.14,1.12),'piel',0,3); elip_(b,(0,-.86,1.52),(.62,.56,.46),'piel',0,3)   # craneo, cara y barbilla
        for s_ in(-1,1): elip_(b,(s_*.72,-1.02,2.18),(.52,.42,.46),'piel',0,3); elip_(b,(s_*1.52,.12,2.66),(.18,.40,.56),'piel',0,3); elip_(b,(s_*.62,-1.22,2.78),(.40,.30,.30),'piel',0,3)
        elip_(b,(0,-1.50,2.62),(.20,.26,.46),'piel',0,3); elip_(b,(0,-1.70,2.36),(.30,.29,.25),'piel',0,3)
    piel=funde(f,'piel',.095,5,.30); b=B(); bv_=__import__('mathutils').bvhtree.BVHTree.FromPolygons([v.co.copy() for v in piel.data.vertices],[tuple(q.vertices) for q in piel.data.polygons]); cara=lambda x,z,k=.02: bv_.ray_cast(Vector((x,-6,z)),Vector((0,1,0)))[0].y-k
    for s_ in(-1,1):
        P=[(x:=s_*(.34+.66*t),cara(x,z:=2.72-.15*math.sin(math.pi*(.10+.85*t))),z) for t in[i/9 for i in range(10)]]; tubo(b,P,lambda t:.058*math.sin(math.pi*(.12+.80*t))**.5,'pelo',6)      # parpados bajos
        for t in(.62,.80,.97): x=s_*(.34+.66*t); z=2.72-.15*math.sin(math.pi*(.10+.85*t)); y=cara(x,z); tubo(b,[(x,y,z),(x+s_*.07,y-.05,z-.05),(x+s_*.15,y-.06,z-.045)],lambda t:.030*(1.1-t),'pelo',5)   # pestanas
        P=[(x:=s_*(.28+.76*t),cara(x,z:=3.30+.17*math.sin(math.pi*min(1,t*1.1)),.0),z) for t in[i/7 for i in range(8)]]; tubo(b,P,lambda t:.088*(1.05-.60*t),'pelo',7)   # cejas
        c=(s_*.66,-1.60,2.74); tubo(b,[(c[0]+.56*math.cos(a),c[1]+.10*(math.cos(a)*s_>0)*abs(math.cos(a))-.10,c[2]+.52*math.sin(a)) for a in[2*math.pi*i/26 for i in range(26)]],.050,'laton',6,True)   # gafas
        tubo(b,[(s_*1.22,-1.60,2.82),(s_*1.46,-1.05,2.86),(s_*1.60,.0,2.84)],.042,'laton',6)
    tubo(b,[(-.13,-1.72,2.84),(0,-1.80,2.90),(.13,-1.72,2.84)],.045,'laton',6)
    P=[(x:=-.46+.92*t,cara(x,z:=1.84-.15*math.sin(math.pi*t),-.01),z) for t in[i/11 for i in range(12)]]; tubo(b,P,lambda t:.080*math.sin(math.pi*(.10+.80*t)),'labio',7); put(b.mesh('rasgos',True))
    def g(b):   # casquete del pelo: deja libre la cara y tapa las orejas por arriba
        elip_(b,(0,.40,3.32),(1.66,1.66,1.56),'pelo',0,3); elip_(b,(0,.95,2.72),(1.46,1.22,1.50),'pelo',0,3)
        for s_ in(-1,1): elip_(b,(s_*1.34,.10,3.05),(.42,.62,.80),'pelo',0,3)
        elip_(b,(.10,1.05,5.30),(.92,.90,.80),'pelo',0,3)
    funde(g,'pelo',.15,6,.40); b=B(); R=random.Random(9); C_=Vector((0,.40,3.32)); E_=Vector((1.69,1.69,1.60))
    def mecha(P,r,m='pelo',n=9,lado=6):   # un mechon: pasa por los puntos dados y se afina en la punta
        P=[Vector(p) for p in P]; Q=[]
        for i in range(n+1):
            t=i/n*(len(P)-1); k=min(int(t),len(P)-2); u=t-k; a,b0,c_,d=P[max(k-1,0)],P[k],P[k+1],P[min(k+2,len(P)-1)]; Q.append(tuple(.5*((2*b0)+(c_-a)*u+(2*a-5*b0+4*c_-d)*u*u+(3*b0-a-3*c_+d)*u**3)))
        tubo(b,Q,lambda t:r*(math.sin(math.pi*(.16+.80*t))**.6)*(1-.45*t),m,lado)
    en=lambda x,y,z,k=1.: tuple(C_+Vector([a*b0 for a,b0 in zip(Vector((x,y,z)).normalized(),E_)])*k)
    for k in range(13):   # raya a un lado: mechones que caen hacia cada sien y se recogen atras
        q=k/12; y0=-.86+1.35*q; z0=.62+.36*math.sin(math.pi*min(1,q*1.1)); j=R.uniform(-.03,.03)
        mecha([en(.30,y0,z0,1.0),en(-.30-.10*q,y0-.10+.05*q,z0-.02+j,1.075),en(-.86,-.62+1.25*q,.42+.10*q+j,1.06),en(-.92,.05+.80*q,.02+.25*q,1.03),en(-.40,.88,.30+.45*q,1.02)],.205-.02*(k%2))
        mecha([en(.30,y0,z0,1.0),en(.62,y0-.02,z0-.12+j,1.065),en(.93,-.45+1.05*q,.30+.10*q+j,1.05),en(.92,.15+.70*q,.0+.25*q,1.03),en(.42,.88,.30+.45*q,1.02)],.195-.02*(k%2))
    for s_ in(-1,1): mecha([(s_*1.42,-.62,3.10),(s_*1.60,-.70,2.45),(s_*1.50,-.80,1.85),(s_*1.58,-.62,1.35)],.085); mecha([(s_*1.50,-.42,3.00),(s_*1.66,-.40,2.30),(s_*1.60,-.42,1.80)],.10)   # mechones sueltos
    for k in range(9):   # mono: vueltas de mechones
        a=k*2*math.pi/9; o=Vector((.10,1.05,5.30)); f=lambda w,h,r: tuple(o+Vector((r*.95*math.cos(a+w),r*.92*math.sin(a+w),h))); mecha([f(0,-.62,.72),f(.45,-.20,1.00),f(1.0,.25,.96),f(1.6,.62,.62),f(2.2,.80,.16)],.22)
    torno(b,[(.62,-.16),(.74,0),(.62,.16)],(.06,.92,4.72),'panuelo',20); elip(b,(-.60,.40,4.80),(.30,.16,.34),'panuelo',.6); elip(b,(-.86,.28,5.05),(.34,.10,.22),'panuelo',.9); elip(b,(-.95,.30,4.62),(.34,.10,.20),'panuelo',-.5)
    cil(b,(1.45,.70,4.65),(-1.30,1.35,6.05),.075,.075,'caja_b',7); cil(b,(-1.30,1.35,6.05),(-1.54,1.41,6.17),.075,.02,'corte1',7); put(b.mesh('lapiz',True))   # un lapiz clavado en el mono
    suelta('casa_cabeza',list(col.objects),.75,40)
L1,L2=5.0,4.5     # brazo y antebrazo
if quiere('casa_brazo'):
    limpia()
    def f(b):   # manga gorda con pliegues y puno
        for i in range(46): t=i/45; x=-.55+t*(L1+L2-1.05+.55); r=1.36*(1-t)+.92*t+.07*math.sin(x*3.1)+.05*math.sin(x*5.3+1); r*=1 if t<.93 else .92; elip_(b,(x,0,0),(.42,r,r),'jerseyx',0,3)
    funde(f,'jerseyx',.165,5,.45); b=B(); x=L1+L2-1.05
    for k in range(2): tubo(b,[(x+k*.34,.80*math.cos(2*math.pi*i/22),.80*math.sin(2*math.pi*i/22)) for i in range(22)],.21,'jerseyx',8,True)
    put(b.mesh('puno',True))
    def g(b):   # muneca, palma y dedos: la mano coge desde arriba, con el pulgar enfrente. Palma hacia -z, dedos hacia +x
        w=L1+L2; capsula(b,(w-1.3,0,0),(w+.15,0,0),.60,.58); elip_(b,(w+.85,.02,-.02),(1.02,.86,.44),'piel',0,3); elip_(b,(w+1.25,-.05,-.05),(.75,.88,.40),'piel',0,3)
        for k,(y,l,a) in enumerate(((.62,1.02,.16),(.20,1.16,.03),(-.24,1.08,-.09),(-.64,.86,-.24))):   # indice, corazon, anular, menique
            p=Vector((w+1.72-.05*abs(k-1),y,.02)); e=.42+.10*k; ca,sa=math.cos(a),math.sin(a)
            for l_,de in((l*.50,e),(l*.40,.62),(l*.34,.42)): q=p+Vector((ca*math.cos(e),sa*math.cos(e),-math.sin(e)))*l_; capsula(b,p,q,.235 if k<3 else .205,.205 if k<3 else .18); p=q; e+=de
        p=Vector((w+.45,.62,-.12))
        for d,l_,r1,r2 in(((.62,.62,-.42),.72,.30,.26),((.80,.10,-.60),.62,.25,.23),((.72,-.18,-.62),.42,.22,.19)): d=Vector(d).normalized(); q=p+d*l_; capsula(b,p,q,r1,r2); p=q
    funde(g,'piel',.075,4,.30); suelta('casa_brazo',list(col.objects),.55,34); punto('casa_brazo','jerseyx',lambda P: np.arctan2(P[:,1],P[:,2])+math.pi)

# ---------- cosas que la persona pone y quita de la mesa ----------
def suelta_obj(n,dist=.5,**k): suelta(n,list(col.objects),dist,32,suelo=0,**k)
if quiere('cosa_taza'):
    limpia(); b=B(); torno(b,[(.01,.10),(.74,.10),(.80,.16),(.86,1.45),(.80,1.45),(.74,1.20)],(0,0,0),'lozaA',26); torno(b,[(.70,0),(.74,.10)],(0,0,0),'lozaA',26); torno(b,[(.01,1.22),(.76,1.22)],(0,0,0),'barro',20); tubo(b,[(.78+.52*math.sin(math.pi*t),0,.30+.85*t) for t in[i/9 for i in range(10)]],.10,'lozaA',7); torno(b,[(.86,1.30),(.875,1.36),(.86,1.42)],(0,0,0),'laton',26)
    put(b.mesh('taza',True)); suelta_obj('cosa_taza')
if quiere('cosa_tetera'):
    limpia(); b=B(); torno(b,[(.90,0),(1.0,.10),(1.42,.80),(1.40,1.45),(1.05,2.0),(.70,2.15)],(0,0,0),'lozaA',28); torno(b,[(.74,2.10),(.72,2.26),(.40,2.45),(.14,2.50),(.12,2.62),(.22,2.76),(.01,2.88)],(0,0,0),'laton',22)
    tubo(b,[(1.15,0,.75),(1.75,0,1.05),(2.02,0,1.65),(2.42,0,2.02)],lambda t:.34*(1-.52*t),'lozaA',9); tubo(b,[(-.95+0*t,0,0) if 0 else (-1.15-.75*math.sin(math.pi*t),0,.65+1.15*t) for t in[i/9 for i in range(10)]],.13,'laton',7); put(b.mesh('tetera',True)); suelta_obj('cosa_tetera')
if quiere('cosa_galletas'):
    limpia(); b=B(); torno(b,[(.01,.12),(1.35,.12),(1.75,.34),(1.82,.30),(1.45,0),(.9,0)],(0,0,0),'loza',34); R=random.Random(3)
    for k in range(9): a=k*2.4; r=(.75 if k<6 else .30); z=.16+(.24 if k>5 else 0); x,y=r*math.cos(a),r*math.sin(a); torno(b,[(.01,.24),(.40,.22),(.47,.12),(.42,0)],(x,y,z),'masa',14); [elip(b,(x+.24*math.cos(q),y+.24*math.sin(q),z+.23),(.055,.055,.04),'negro',0,1) for q in(a,a+2.1,a+4.2)]
    put(b.mesh('galletas',True)); suelta_obj('cosa_galletas')
if quiere('cosa_arena'):   # reloj de arena
    limpia(); b=B()
    for z in(0,2.42): torno(b,[(.01,z+.2),(.72,z+.2),(.78,z+.12),(.78,z+.04),(.72,z),(.01,z)],(0,0,0),'viga',22)
    for k in range(4): a=math.pi/4+k*math.pi/2; cil(b,(.60*math.cos(a),.60*math.sin(a),.2),(.60*math.cos(a),.60*math.sin(a),2.44),.065,.065,'laton',7)
    torno(b,[(.40,.22),(.46,.55),(.38,.95),(.07,1.30),(.38,1.66),(.46,2.05),(.40,2.42)],(0,0,0),'loza',20); torno(b,[(.01,.80),(.47,.52),(.47,.24)],(0,0,0),'desierto',18); put(b.mesh('arena',True)); suelta_obj('cosa_arena')
if quiere('cosa_vela'):
    limpia(); b=B(); torno(b,[(.01,.10),(.95,.10),(1.10,.30),(1.16,.26),(1.0,0),(.6,0)],(0,0,0),'laton',26); torno(b,[(.34,.10),(.40,.55),(.34,.62)],(0,0,0),'laton',16); torno(b,[(.30,.50),(.30,1.95),(.22,2.02),(.01,1.92)],(0,0,0),'cera',16); cil(b,(0,0,1.9),(.02,0,2.18),.025,.02,'negro',5); tubo(b,[(.95,0,.35),(1.42,0,.62),(1.45,0,.25),(1.10,0,.16)],.07,'laton',7); put(b.mesh('vela',True))
    b=B(); torno(b,[(.01,2.12),(.085,2.24),(.095,2.34),(.05,2.56),(.004,2.80)],(0,0,0),'llama',10); put(b.mesh('llama',True)); suelta_obj('cosa_vela',.6)
if quiere('cosa_caja'):   # la caja del juego, abierta, con la tapa apoyada debajo. El rotulo mira a la camara
    limpia(); b=B(); w,d,h=6.4,4.6,1.35
    for x,y,a,c in((0,-d/2,w,.14),(0,d/2,w,.14),(-w/2,0,.14,d),(w/2,0,.14,d)): b.box((x,y,.55),(a+(.14 if c==.14 else 0),c,h),'caja_a')
    b.box((0,0,.50),(w,d,.12),'papel'); b.box((0,0,0),(w+.55,d+.55,.55),'caja_b'); b.box((0,-d/2-.275-.01,.12),(w*.96,.02,.06),'laton')
    b.box((0,-d/2-.085,.70),(w*.90,.03,1.02),'papel')
    for k,(m,x,y) in enumerate((('libroA',-1.9,.9),('libroB',-.2,1.1),('libroC',1.6,.8),('barro',-1.2,-.8),('verde',.9,-.9),('caja_b',2.2,-.8))): b.box((x,y,.62),(1.3,1.1,.42),m,.1*k)
    put(b.mesh('caja')); t=texto('Cambio Oveja',0,-d/2-.105,1.22,.86,'caja_a',w*.80,.012,0); t.data.resolution_u=2; suelta_obj('cosa_caja')
if quiere('cosa_fichas'):   # bandejita con el juego de piezas de un color
    limpia(); b=B(); w,d=5.2,2.7; b.box((0,0,0),(w,d,.16),'mesa')
    for x,y,a,c in((0,-d/2,w,.16),(0,d/2,w,.16),(-w/2,0,.16,d),(w/2,0,.16,d)): b.box((x,y,0),(a+(.16 if c==.16 else 0),c,.46),'mesa')
    for k in range(4): b.box((-1.72,-.80+k*.42,.16),(1.25,.22,.24),'rojo',.03*(k%3-1)); (k<3) and b.box((-1.72,-.59+k*.42,.40),(1.25,.22,.24),'rojo',-.04)
    def cas(x,y,s,g):
        C,S=math.cos(g),math.sin(g); T=lambda u,v,z:(x+(u*C-v*S)*s,y+(u*S+v*C)*s,.16+z*s); b.add([T(u,v,z) for z in(0,.52) for u,v in((-.36,-.28),(.36,-.28),(.36,.28),(-.36,.28))]+[T(-.40,0,.86),T(.40,0,.86)],[(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7),(4,5,9,8),(6,7,8,9),(5,6,9),(7,4,8)],'rojo')
    for k,(x,y) in enumerate(((-.30,-.66),(.42,-.72),(-.32,.10),(.44,.06),(.05,.78))): cas(x,y,.74,.2*(k%3-1))
    for k,(x,y) in enumerate(((1.42,-.62),(2.10,-.60),(1.46,.50),(2.12,.52))): cas(x-.18,y,.78,1.57); b.box((x+.20,y,.16),(.46,.62,1.02),'rojo'); b.box((x+.20,y,1.18),(.54,.70,.14),'rojo')
    put(b.mesh('fichas')); suelta_obj('cosa_fichas',.4,equipo=True)
if quiere('casa_cesta'):
    limpia(); b=B()
    for k in range(7): r=1.55+.42*math.sin(.35+k*.34); n=30; tubo(b,[((r+.06*(-1)**i)*math.cos(2*math.pi*i/n),(r+.06*(-1)**i)*math.sin(2*math.pi*i/n),.16+k*.27) for i in range(n)],.165,'cuerda',6,True)
    torno(b,[(.01,.06),(1.6,.06)],(0,0,0),'viga',24); tubo(b,[(2.05*math.cos(a),2.05*math.sin(a),2.02+.05*math.sin(a*6)) for a in[2*math.pi*i/34 for i in range(34)]],.20,'cuerda',7,True)
    v=[]; n=30   # pano que asoma por el borde
    for j,(r,z) in enumerate(((1.75,1.35),(1.95,2.05),(2.12,2.28),(2.34,2.05),(2.46,1.40))):
        for i in range(n+1): a=-2.6+2.5*i/n; q=.07*math.sin(i*1.9)*(j/2); v.append(((r+q)*math.cos(a),(r+q)*math.sin(a),z-.28*(j>3)*abs(math.sin(i*.55))))
    b.add(v,[(j*(n+1)+i,j*(n+1)+i+1,(j+1)*(n+1)+i+1,(j+1)*(n+1)+i) for j in range(4) for i in range(n)],'panuelo'); put(b.mesh('cesta',True)); suelta_obj('casa_cesta',1.)
if quiere('cosa_mazo'):   # mazos de cartas en su soporte
    limpia(); b=B(); b.box((0,0,0),(4.6,2.3,.18),'viga')
    for k,(x,m) in enumerate(((-1.45,'caja_a'),(0,'caja_b'),(1.45,'libroA'))):
        for i in range(5): b.box((x+.03*(i%3-1),.02*(i%2),.18+i*.11),(1.22,1.72,.10),'papel',.03*(i%3-1))
        b.box((x,0,.18+5*.11),(1.22,1.72,.05),m,.03); b.box((x,0,.18+5*.11+.05),(.86,1.30,.015),'laton',.03); b.box((x,0,.18+5*.11+.062),(.76,1.20,.015),m,.03)
    put(b.mesh('mazo')); suelta_obj('cosa_mazo',.35)
if quiere('cosa_mapa'):   # pergamino de escenarios, medio enrollado
    limpia(); n=26; v=[]
    for j in range(2):
        for i in range(n+1): t=i/n; x=-2.6+5.2*t; e=max(0,abs(t-.5)-.36)/.14; z=.03+.55*e*e; v.append((x-.35*e*e*(1 if t>.5 else -1),(-1.7,1.7)[j],z))
    o=put(mesh('mapa',v,[(i,i+1,n+2+i,n+1+i) for i in range(n)],'papel')); (o.data.polygons[n//2].normal.z<0) and o.data.flip_normals(); o.data['ok']=1; b=B()
    for x,y,r in((-.9,.3,.55),(.5,-.4,.72),(1.3,.7,.35)): torno(b,[(r,.034),(r+.05,.040),(r+.10,.034)],(x,y,0),'libroB',18)
    tubo(b,[(-1.6,-1.0,.045),(-.6,-.7,.045),(.1,.2,.045),(1.0,.35,.045),(1.7,1.1,.045)],.035,'libroA',5); put(b.mesh('trazos')); suelta_obj('cosa_mapa',.4)

# ---------- un juguete por cada ampliacion ----------
def vela_(b,A,B_,C,m,comba=.20,n=7,g=.03):   # vela triangular con panza y algo de grueso
    A,B_,C=map(Vector,(A,B_,C))
    for lado in(1,-1):
        v=[];F=[];idx={}
        for i in range(n+1):
            for j in range(n+1-i): u,w=i/n,j/n; P=A+(B_-A)*u+(C-A)*w; q=27*u*w*(1-u-w); idx[(i,j)]=len(v); v.append((P.x,P.y+comba*q+lado*g/2,P.z))
        for i in range(n):
            for j in range(n-i):
                t=(idx[(i,j)],idx[(i+1,j)],idx[(i,j+1)]); F.append(t if lado<0 else t[::-1])
                if j<n-i-1: t=(idx[(i+1,j)],idx[(i+1,j+1)],idx[(i,j+1)]); F.append(t if lado<0 else t[::-1])
        b.add(v,F,m)
if quiere('cosa_barco'):
    limpia(); b=B(); n=14; an=lambda t:.60*math.sin(math.pi*min(1,t*.86+.17))**.62*(1 if t<.86 else (1-(t-.86)/.14*.93)); sec=[]
    for i in range(n+1):
        t=i/n; x=-1.32+2.75*t; w=an(t); c=(2*t-1)**2; z0=.03+.20*c; z1=.64+.24*c+.10*t; sec.append([(x,-w,z1),(x,-w*.94,z1*.62+z0*.38),(x,-w*.55,z0+.05),(x,0,z0),(x,w*.55,z0+.05),(x,w*.94,z1*.62+z0*.38),(x,w,z1)])
    b.add([p for s_ in sec for p in s_],[(i*7+k,i*7+k+1,(i+1)*7+k+1,(i+1)*7+k) for i in range(n) for k in range(6)]+[tuple(range(6,-1,-1))],'caja_b')
    b.add([q for s_ in sec for q in((s_[0][0],s_[0][1]*.95,s_[0][2]-.10),(s_[6][0],s_[6][1]*.95,s_[6][2]-.10))],[(i*2,i*2+2,i*2+3,i*2+1) for i in range(n)],'tarima')
    borda=[(s_[0][0],s_[0][1],s_[0][2]+.02) for s_ in sec]+[(s_[6][0],s_[6][1],s_[6][2]+.02) for s_ in sec[::-1]]; tubo(b,borda,.055,'laton',6,True)
    cil(b,(-.02,0,.45),(-.02,0,3.02),.062,.045,'viga',8); cil(b,(-1.12,0,1.02),(.02,0,1.02),.045,.045,'viga',7); vela_(b,(-.10,0,1.10),(-1.08,0,1.10),(-.08,0,2.86),'tela'); vela_(b,(.10,0,.98),(1.24,0,.92),(.06,0,2.62),'papel',.16); b.box((-.62,0,.62),(.42,.44,.20),'mesa')
    b.add([(-.02,-.012,3.02),(-.02,-.012,2.80),(-.46,-.012,2.91),(-.02,.012,3.02),(-.02,.012,2.80),(-.46,.012,2.91)],[(0,1,2)[::-1],(3,4,5),(0,1,4,3),(1,2,5,4),(2,0,3,5)],'caja_a'); put(b.mesh('jbarco',True)); suelta_obj('cosa_barco',.45)
if quiere('cosa_torre'):   # torre de bloques, con dos lienzos de muralla
    limpia(); b=B(); torno(b,[(.01,0),(.86,0),(.86,.14),(.72,.20),(.70,1.70),(.86,1.84),(.86,2.10),(.01,2.06)],(0,0,0),'yeso',12)
    for k in range(6): a=k*math.pi/3+.26; b.box((.74*math.cos(a),.74*math.sin(a),2.08),(.26,.34,.30),'yeso',a)
    torno(b,[(.50,2.06),(.50,2.40),(.66,2.40),(.01,3.12)],(0,0,0),'caja_a',12); cil(b,(0,0,3.05),(0,0,3.62),.035,.03,'viga',6); b.box((.21,0,3.36),(.40,.03,.24),'laton')
    b.box((0,-.73,.14),(.44,.10,.62),'viga'); torno(b,[(.22,-.05),(.22,.05),(.01,.05)],(0,-.72,.76),'viga',12)
    for z,x in((1.18,-.24),(1.18,.24),(1.5,0)): b.box((x,-.715+abs(x)*.12,z),(.10,.08,.24),'negro')
    for s_ in(-1,1):
        g=s_*.42; c,q=math.cos(g),math.sin(g); X,Y=s_*1.16,.18
        b.box((X,Y,0),(1.0,.42,.98),'yeso',g)
        for k in(-1,0,1): b.box((X+k*.36*c,Y+k*.36*q,.98),(.20,.44,.20),'yeso',g)
        b.box((X+s_*.02,Y,.40),(1.02,.44,.10),'caja_b',g)
    put(b.mesh('jtorre')); suelta_obj('cosa_torre',.45)
if quiere('cosa_carro'):   # carro de mercader con toldo, barriles y sacos
    limpia(); b=B(); b.box((0,0,.52),(2.0,1.02,.12),'tarima')
    for y in(-.50,.50): b.box((0,y,.60),(2.0,.09,.34),'caja_b')
    for x in(-1.0,1.0): b.box((x,0,.60),(.09,1.02,.30),'caja_b')
    for x in(-.62,.62):
        cil(b,(x,-.74,.44),(x,.74,.44),.06,.06,'viga',7)
        for y in(-.66,.66):
            R_=[(x+.44*math.cos(a),y,.44+.44*math.sin(a)) for a in[2*math.pi*i/18 for i in range(18)]]; tubo(b,R_,.065,'mesa',6,True); cil(b,(x,y-.08,.44),(x,y+.08,.44),.12,.12,'laton',10)
            for k in range(4): a=k*math.pi/4+.2; cil(b,(x-.42*math.cos(a),y,.44-.42*math.sin(a)),(x+.42*math.cos(a),y,.44+.42*math.sin(a)),.038,.038,'mesa',5)
    v=[]; m=12   # toldo en arco sobre la mitad de atras
    for i in range(7):
        x=-1.02+1.22*i/6
        for k in range(m+1): a=math.pi*k/m; r=1+.03*math.cos(i*math.pi); v.append((x,-.54*r*math.cos(a),.86+.72*r*math.sin(a)))
    b.add(v,[(i*(m+1)+k,(i+1)*(m+1)+k,(i+1)*(m+1)+k+1,i*(m+1)+k+1) for i in range(6) for k in range(m)],'tela'); b.add([(x*.985,y*.95,z-.05) for x,y,z in v],[(i*(m+1)+k,i*(m+1)+k+1,(i+1)*(m+1)+k+1,(i+1)*(m+1)+k) for i in range(6) for k in range(m)],'tela')
    for x,y,z in((.46,-.22,.64),(.46,.24,.64),(.80,0,.64)): torno(b,[(.01,0),(.16,0),(.21,.22),(.16,.44),(.01,.44)],(x,y,z),'viga',12); torno(b,[(.195,.10),(.21,.13),(.20,.16)],(x,y,z),'laton',12)
    for x,y in((-.2,-.2),(-.55,.16),(-.75,-.18)): elip(b,(x,y,.78),(.26,.22,.20),'cuerda',.4)
    cil(b,(1.0,-.18,.56),(1.92,-.10,.30),.04,.035,'viga',6); cil(b,(1.0,.18,.56),(1.92,.10,.30),.04,.035,'viga',6); cil(b,(1.86,-.30,.32),(1.86,.30,.32),.04,.04,'viga',6); put(b.mesh('jcarro',True)); suelta_obj('cosa_carro',.45)
if quiere('cosa_catalejo'):   # catalejo tumbado y brujula
    limpia(); b=B(); z=.36
    for x0,x1,r,m in((-1.75,-.35,.34,'caja_b'),(-.35,.75,.27,'laton'),(.75,1.70,.20,'laton')): cil(b,(x0,0,z),(x1,0,z),r,r,m,18)
    for x,r in((-1.75,.38),(-.42,.37),(.68,.30),(1.62,.235)): cil(b,(x,0,z),(x+.12,0,z),r,r,'laton',18)
    cil(b,(-1.78,0,z),(-1.70,0,z),.30,.30,'lozaA',18); cil(b,(1.74,0,z),(1.82,0,z),.13,.13,'negro',12); x,y=.55,-1.12
    torno(b,[(.01,0),(.56,0),(.62,.08),(.62,.24),(.54,.27),(.50,.20)],(x,y,0),'laton',24); torno(b,[(.01,.20),(.52,.20)],(x,y,0),'loza',24)
    for a,m in((.7,'caja_a'),(.7+math.pi,'lozaA')): b.add([(x+.09*math.cos(a+1.57),y+.09*math.sin(a+1.57),.235),(x+.42*math.cos(a),y+.42*math.sin(a),.235),(x-.09*math.cos(a+1.57),y-.09*math.sin(a+1.57),.235)],[(0,2,1)],m)
    torno(b,[(.05,.22),(.05,.27),(.01,.28)],(x,y,0),'laton',10); tubo(b,[(x+.62+.13*math.cos(q)+.10,y+.13*math.sin(q),.10) for q in[2*math.pi*i/12 for i in range(12)]],.035,'laton',5,True); put(b.mesh('jcatalejo',True)); suelta_obj('cosa_catalejo',.45)

# ---------- salida: mismo formato que modelos.json, con sus propios materiales ----------
os.makedirs(SAL,exist_ok=True)
while len(BUF)%4: BUF.append(0)
f3=lambda v:[round(float(x),4) for x in v]
MAT=[dict(n=m,c1=f3(REG[m]['c1']),c2=f3(REG[m]['c2']),e=round(REG[m]['scale'],3),r=f3(REG[m]['rough']),b=REG[m]['bump'],be=REG[m]['bscale'],m=REG[m]['metal'],t=REG[m]['trans'],em=f3([x*REG[m]['es'] for x in REG[m]['emit']]),q=REG[m]['coat']) for m in NMAT]
json.dump(dict(materiales=MAT,modelos=MODS,mesa=TZ,suelo=SUELO_Z,hombro=HOMBRO,cuello=CUELLO,brazo=[L1,L2],ventana=[*VT,YF]),open(f'{SAL}/casa.json','w'),separators=(',',':')); open(f'{SAL}/casa.txt','wb').write(__import__('base64').b64encode(bytes(BUF)))
print('casa',len(BUF)//1024,'KB',sum(m['i'][1]//3 for m in MODS.values()),'triangulos',round(time.time()-t0),'s')
