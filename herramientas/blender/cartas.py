# Cartas en relieve: escena frontal (x ancho, z alto, -y hacia quien mira). Uso: cartas.py nombres ANCHO MUESTRAS CARPETA [color|relieve|todo]
import os
exec(open('comun.py').read())
NOMB,ANCHO,MU,CARP=sys.argv[1].split(','),int(sys.argv[2]),int(sys.argv[3]),sys.argv[4]; MODO=sys.argv[5] if len(sys.argv)>5 else 'color'
src=open('comun.py').read(); a=src.index("def nevar(m):"); e=src.index("nevar(M['monte'])"); exec(src[a:e].replace("def nevar(m):","def nevar2(m,za,zb):").replace(".62,.80","za,zb").replace(".42,.66","-.05,.22"))
def nm(k,*a_,**kw): M[k]=mat(k,*a_,**kw)
nm('hojab',(.13,.21,.17),(.21,.31,.24),8,trans=.2); nm('hojac',(.05,.11,.05),(.10,.19,.08),10,trans=.25,bump=1,bscale=40)
nm('oro',(.80,.50,.14),(.95,.68,.25),8,metal=1,rough=(.14,.42),bump=.25); nm('bronce',(.42,.21,.07),(.62,.35,.13),7,metal=1,rough=(.2,.5),bump=.3)
nm('oscura',(.045,.022,.016),(.13,.065,.04),9,bump=.9,bscale=22,rough=(.35,.7),coat=.25); nm('placaM',(.045,.022,.016),(.13,.065,.04),9,bump=.9,bscale=22,rough=(.62,.90)); nm('corte1',(.50,.30,.14),(.68,.45,.24),14,bump=.5); nm('corte2',(.33,.18,.08),(.46,.27,.13),14,bump=.5)
nm('esmalteA',(.012,.10,.13),(.03,.24,.27),3,rough=(.08,.3),coat=.6,bump=.15); nm('esmalteB',(.12,.015,.05),(.27,.04,.11),3,rough=(.08,.3),coat=.6,bump=.15)
nm('pizarra',(.022,.026,.034),(.055,.062,.075),7,bump=.8,bscale=20,rough=(.45,.8)); nm('marfil',(.90,.80,.62),(1.,.93,.78),9,bump=.2,rough=(.3,.55),ao=False,emit=(1,.90,.72),es=.10)
nm('agua_c',(.010,.11,.15),(.03,.24,.28),3,rough=(.02,.08),bump=.5,bscale=7,coat=.5); nm('ladrillo',(.33,.075,.028),(.62,.19,.075),8,bump=.8,bscale=26); nm('cerroO',(.085,.026,.013),(.21,.068,.028),5,bump=.8,c3=(.14,.045,.02)); nm('mortero',(.45,.36,.27),(.62,.52,.40),12,bump=.8)
nm('monteC',(.055,.055,.065),(.22,.20,.19),4,rough=(.45,.95),bump=1,bscale=12); nevar2(M['monteC'],1.98,2.22); nm('petalo',(.75,.10,.16),(.95,.30,.30),8); nm('petalo2',(.95,.80,.35),(1,.93,.65),8)
nm('estrella',(1,.9,.7),(1,.95,.8),3,emit=(1,.86,.62),es=6,ao=False); nm('nube',(.92,.90,.88),(1,.98,.95),4,emit=(1,.96,.92),es=.42,ao=False,bump=.1); nm('cieloM',(.3,.3,.3),(.3,.3,.3)); nm('cuerda',(.30,.19,.09),(.50,.34,.18),30,bump=1,bscale=60)
def grad(nombre,paradas,fuerza=1.):   # cielo con degradado vertical, emisivo (no recibe sombras)
    m=bpy.data.materials.new(nombre); m.use_nodes=True; n,l=m.node_tree.nodes,m.node_tree.links; n.clear(); o=n.new('ShaderNodeOutputMaterial'); em=n.new('ShaderNodeEmission'); em.inputs[1].default_value=fuerza*.74
    g=n.new('ShaderNodeNewGeometry'); s=n.new('ShaderNodeSeparateXYZ'); r=n.new('ShaderNodeMapRange'); r.inputs[1].default_value=.7; r.inputs[2].default_value=3.4; c=n.new('ShaderNodeValToRGB'); E=c.color_ramp.elements
    E[0].color=(*paradas[0][1],1); E[0].position=paradas[0][0]; E[1].color=(*paradas[-1][1],1); E[1].position=paradas[-1][0]
    for p,k in paradas[1:-1]: q=E.new(p); q.color=(*k,1)
    no=n.new('ShaderNodeTexNoise'); no.inputs['Scale'].default_value=1.6; no.inputs['Detail'].default_value=6; mp=n.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value=(1,1,3.2); l.new(g.outputs[0],mp.inputs[0]); l.new(mp.outputs[0],no.inputs[0])
    k=n.new('ShaderNodeMath'); k.operation='MULTIPLY_ADD'; k.inputs[1].default_value=.30; k.inputs[2].default_value=-.15; l.new(no.outputs[0],k.inputs[0]); ad=n.new('ShaderNodeMath'); l.new(g.outputs[0],s.inputs[0]); l.new(s.outputs[2],r.inputs[0]); l.new(r.outputs[0],ad.inputs[0]); l.new(k.outputs[0],ad.inputs[1])
    l.new(ad.outputs[0],c.inputs[0]); l.new(c.outputs[0],em.inputs[0]); l.new(em.outputs[0],o.inputs[0]); M[nombre]=m; return nombre
def haz_mat():
    m=bpy.data.materials.new('haz'); m.use_nodes=True; n,l=m.node_tree.nodes,m.node_tree.links; n.clear(); o=n.new('ShaderNodeOutputMaterial'); em=n.new('ShaderNodeEmission'); em.inputs[0].default_value=(1,.80,.48,1); em.inputs[1].default_value=1.5
    t=n.new('ShaderNodeBsdfTransparent'); x=n.new('ShaderNodeMixShader'); g=n.new('ShaderNodeNewGeometry'); s=n.new('ShaderNodeSeparateXYZ'); a=n.new('ShaderNodeMath'); a.operation='ABSOLUTE'; r=n.new('ShaderNodeMapRange'); r.inputs[1].default_value=.1; r.inputs[2].default_value=1.2; r.inputs[3].default_value=.42; r.inputs[4].default_value=.05
    l.new(g.outputs[0],s.inputs[0]); l.new(s.outputs[0],a.inputs[0]); l.new(a.outputs[0],r.inputs[0]); l.new(r.outputs[0],x.inputs[0]); l.new(t.outputs[0],x.inputs[1]); l.new(em.outputs[0],x.inputs[2]); l.new(x.outputs[0],o.inputs[0]); M['haz']=m
haz_mat()
# ---------- geometria auxiliar ----------
def rr(d=0,w=2.5,h=3.5,r=.17,n=7,cx=0,cz=1.75):
    a,b=w/2-d,h/2-d; q=max(.02,r-d); P=[]
    for x,z,a0 in((a-q,b-q,0),(-(a-q),b-q,90),(-(a-q),-(b-q),180),(a-q,-(b-q),270)):
        for i in range(n+1): t=math.radians(a0+90*i/n); P.append((cx+x+q*math.cos(t),cz+z+q*math.sin(t)))
    return P
def lazos(b,L,m,tapa=False):   # une contornos sucesivos [(puntos2D,y)...]
    n=len(L[0][0]); v=[(p[0],y,p[1]) for P,y in L for p in P]; f=[(k*n+i,k*n+(i+1)%n,(k+1)*n+(i+1)%n,(k+1)*n+i) for k in range(len(L)-1) for i in range(n)]
    if tapa: f.append(tuple(range((len(L)-1)*n,len(L)*n)))
    b.add(v,f,m)
def hexa(r,cx=0,cz=0,baja=1.): return [(cx+r*math.cos(math.radians(30+60*k)),cz+r*math.sin(math.radians(30+60*k))*(baja if k==4 else 1)) for k in range(6)]
def esc(P,k,c=None):
    c=c or (sum(p[0] for p in P)/len(P),sum(p[1] for p in P)/len(P)); return [(c[0]+(p[0]-c[0])*k,c[1]+(p[1]-c[1])*k) for p in P]
def placa_(b,P,y0,y1,m,bis=.02): lazos(b,[(P,y0),(P,y1+bis),(esc(P,1-bis*1.6),y1)],m,True)
def cil(b,p,q,r1,r2,m,n=12,tapas=True):
    p,q=Vector(p),Vector(q); d=(q-p).normalized(); u=d.orthogonal().normalized(); w=d.cross(u); v=[]
    for c,r in((p,r1),(q,r2)): v+=[tuple(c+(u*math.cos(2*math.pi*i/n)+w*math.sin(2*math.pi*i/n))*r) for i in range(n)]
    b.add(v,[(i,(i+1)%n,n+(i+1)%n,n+i) for i in range(n)]+([tuple(range(n)),tuple(range(n,2*n))] if tapas else []),m)
def tubo(b,pts,r,m,n=10,cierra=False):
    P=[Vector(p) for p in pts]; k=len(P); v=[]; ref=Vector((0,1,0.01)).normalized()
    for i in range(k):
        d=(P[(i+1)%k if cierra else min(i+1,k-1)]-P[(i-1)%k if cierra else max(i-1,0)]).normalized(); u=d.cross(ref).normalized(); w=d.cross(u); rr_=r(i/(k-1)) if callable(r) else r
        v+=[tuple(P[i]+(u*math.cos(2*math.pi*j/n)+w*math.sin(2*math.pi*j/n))*rr_) for j in range(n)]
    f=[(i*n+j,i*n+(j+1)%n,((i+1)%k)*n+(j+1)%n,((i+1)%k)*n+j) for i in range(k if cierra else k-1) for j in range(n)]
    if not cierra: f+=[tuple(range(n)),tuple(range((k-1)*n,k*n))]
    b.add(v,f,m)
def torno(b,perfil,c,m,n=32,ap=1.):   # revolucion alrededor de un eje vertical; ap aplana en profundidad
    v=[(c[0]+r*math.cos(2*math.pi*i/n),c[1]+r*math.sin(2*math.pi*i/n)*ap,c[2]+z) for r,z in perfil for i in range(n)]; k=len(perfil)
    b.add(v,[(j*n+i,j*n+(i+1)%n,(j+1)*n+(i+1)%n,(j+1)*n+i) for j in range(k-1) for i in range(n)],m)
import bmesh
ICO={}
def elip(b,c,r,m,ang=0,sub=2,amp=0,fr=5,seed=0):   # elipsoide girado en el plano de la carta
    if sub not in ICO:
        bm=bmesh.new(); bmesh.ops.create_icosphere(bm,subdivisions=sub,radius=1); bm.verts.index_update(); ICO[sub]=([x.co.copy() for x in bm.verts],[[a.index for a in q.verts] for q in bm.faces]); bm.free()
    V_,F_=ICO[sub]; C,S=math.cos(ang),math.sin(ang); v=[]
    for q in V_:
        k=1+(amp*noise.noise(q*fr*.35+Vector((seed*1.7,seed*2.3,seed))) if amp else 0); x,y,z=q.x*r[0]*k,q.y*r[1]*k,q.z*r[2]*k; v.append((c[0]+x*C-z*S,c[1]+y,c[2]+x*S+z*C))
    b.add(v,F_,m)
def caja(b,c,d,m,ang=0):   # caja centrada, girada en el plano de la carta
    C,S=math.cos(ang),math.sin(ang); v=[]
    for y in(-1,1):
        for i,j in((-1,-1),(1,-1),(1,1),(-1,1)): x,z=i*d[0]/2,j*d[2]/2; v.append((c[0]+x*C-z*S,c[1]+y*d[1]/2,c[2]+x*S+z*C))
    b.add(v,[(0,1,2,3),(7,6,5,4),(0,4,5,1),(1,5,6,2),(2,6,7,3),(3,7,4,0)],m)
def pon(b,nombre='x',liso=False,bisel=0):
    o=put(b.mesh(nombre,liso))
    if bisel: k=o.modifiers.new('b','BEVEL'); k.width=bisel; k.segments=2; k.limit_method='ANGLE'; k.angle_limit=.6
    return o
def texto(s,x,y,z,tam,m,ancho=None,ex=.02,bis=.006,fuente=None):
    cu=bpy.data.curves.new('t','FONT'); cu.body=s; cu.font=fuente or F; cu.size=tam; cu.align_x='CENTER'; cu.align_y='CENTER'; cu.extrude=ex; cu.bevel_depth=bis; cu.bevel_resolution=1; cu.materials.append(M[m])
    o=bpy.data.objects.new('t',cu); col.objects.link(o); o.rotation_euler=(math.pi/2,0,0); o.location=(x,y,z); bpy.context.view_layer.update()
    if ancho and o.dimensions.x>ancho: k=ancho/o.dimensions.x; o.scale=(k,k,1)
    return o
def rampa(m,z0=.60,z1=1.5,y0=-.12,y1=.42,f=lambda x,t:.05*fbm(x,t*2,1.6)):
    nx,nt=70,34; v=[(x_:=-1.22+2.44*i/nx,max(y0+(y1-y0)*j/nt,-.05) if abs(x_)>1.05 else y0+(y1-y0)*j/nt,z0+(z1-z0)*j/nt+f(x_,j/nt)) for i in range(nx+1) for j in range(nt+1)]
    put(mesh('rampa',v,[(i*(nt+1)+j,(i+1)*(nt+1)+j,(i+1)*(nt+1)+j+1,i*(nt+1)+j+1) for i in range(nx) for j in range(nt)],m)); return lambda x,t:(x,y0+(y1-y0)*t,z0+(z1-z0)*t+f(x,t))
def colina(m,y,f,g=.12):
    n=80; v=[]
    for i in range(n+1):
        x=-1.25+2.5*i/n; h=f(x); v+=[(x,y,h),(x,y-g*.35,h-g*.12),(x,y-g*.75,h-g*.5),(x,y-g,h-g*1.3),(x,y-g,.4)]
    put(mesh('colina',v,[(i*5+j,(i+1)*5+j,(i+1)*5+j+1,i*5+j+1) for i in range(n) for j in range(4)],m))
def arbol(k,p,s,hoja=None):
    me=AR[k]
    if hoja: me=conifer(k+1,hoja) if k<3 else roble(k+1,hoja)
    o=put(me,p,random.random()*6,(s,s*.55,s)); return o
# ---------- piezas de recurso (sirven para cartas e iconos) ----------
def tronco_(b,c,r,L=.5,anillos=5):
    x,y,z=c; cil(b,(x,y,z),(x,y+L,z),r,r*.97,'tronco',22)
    for k in range(anillos): cil(b,(x,y,z),(x,y-.010-.006*k,z),r*(.93-k*.18),r*(.90-k*.18),'corte1' if k%2==0 else 'corte2',22)
def ladrillo_(b,c,s=1,ang=0):
    x,y,z=c; caja(b,c,(.52*s,.30*s,.22*s),'ladrillo',ang); C,S=math.cos(ang),math.sin(ang); P=[(x+(h[0]*C-h[1]*S)*s,z+(h[0]*S+h[1]*C)*s) for h in hexa(.078)]; lazos(b,[(P,y-.10*s),(P,y-.165*s),(esc(P,.8),y-.172*s)],'ladrillo',True)
def espiga_(b,p,q,r=.012,granos=7,g=.036):
    p,q=Vector(p),Vector(q); d=(q-p).normalized(); cil(b,p,q,r,r*.7,'espiga',6); an=math.atan2(-d.x,d.z)
    for k in range(granos):
        c=q+d*(k-granos*.45)*g*1.25
        for s_ in(-1,1): elip(b,(c.x+s_*g*.55*math.cos(an),c.y-.01*(k%2),c.z+s_*g*.55*math.sin(an)),(g*.48,g*.45,g*1.0),'espiga',an-s_*.42,1)
    elip(b,tuple(q+d*granos*.58*g*1.25),(g*.4,g*.4,g),'espiga',an,1)
def mena_(b,c,s=1,seed=3):
    x,y,z=c
    for k,(dx,dz,r,m) in enumerate(((0,0,.30,'monte'),(-.24,-.10,.19,'monte'),(.25,-.11,.20,'monte'),(.05,.20,.15,'cromo'),(-.13,.05,.10,'cromo'),(.20,.07,.11,'cromo'),(-.02,-.17,.12,'cromo'))): elip(b,(x+dx*s,y-(.12*s if m=='cromo' else 0),z+dz*s),(r*s,r*s*.7,r*s),m,seed+k,1,.55,7,seed+k)
def cabeza_oveja(b,c,s=1):
    x,y,z=c; R_=random.Random(4)
    for k in range(34):
        a=k*2.4; r=.33*math.sqrt(k/34); elip(b,(x+r*math.cos(a)*s*1.12,y-.02*s+.10*r*s,z+(.12+r*math.sin(a))*s),(.115*s,.11*s,.115*s),'lana',0,2,.45,9,k)
    elip(b,(x,y-.15*s,z-.06*s),(.165*s,.12*s,.225*s),'negro',0,3)
    for q in(-1,1):
        elip(b,(x+q*.27*s,y-.12*s,z+.02*s),(.115*s,.05*s,.055*s),'negro',-q*.35,2); elip(b,(x+q*.068*s,y-.255*s,z+.02*s),(.040*s,.024*s,.047*s),'marfil',0,2); elip(b,(x+q*.060*s,y-.278*s,z+.012*s),(.018*s,.012*s,.022*s),'num',0,2)
        elip(b,(x+q*.034*s,y-.265*s,z-.185*s),(.013*s,.010*s,.009*s),'num',0,1)
    for k in range(9): a=-.4+k*.48; elip(b,(x+.125*math.cos(a)*s,y-.14*s,z+(.13+.075*math.sin(a))*s),(.075*s,.08*s,.070*s),'lana',0,2,.45,9,k+50)
def ovillo_(b,c,r):
    elip(b,c,(r,r*.9,r),'lana',0,3)
    for k in range(9):
        a=k*.7; P=[]
        for i in range(40): t=2*math.pi*i/40; v=Vector((math.cos(t),math.sin(t),0)); v=Matrix.Rotation(a,3,'Y')@Matrix.Rotation(.9+k*.23,3,'X')@v; P.append((c[0]+v.x*r*1.01,c[1]+v.y*r*.92,c[2]+v.z*r*1.01))
        tubo(b,P,r*.045,'lana',6,True)
def iman_(b,c,s=1):
    x,y,z=c; R_=.42*s; P=[(x+R_*math.cos(t),y,z+R_*math.sin(t)) for t in[math.pi*i/24 for i in range(25)]]; P=[(x+R_,y,z-.38*s)]+P+[(x-R_,y,z-.38*s)]; tubo(b,P,.150*s,'rojo',20)
    for q in(-1,1): cil(b,(x+q*R_,y,z-.36*s),(x+q*R_,y,z-.64*s),.156*s,.156*s,'cromo',24)
def estrella_(b,c,r,m,y1=-.05,n=5):
    P=[(c[0]+(r if k%2==0 else r*.47)*math.sin(math.pi*k/n),c[2]+(r if k%2==0 else r*.47)*math.cos(math.pi*k/n)) for k in range(2*n)]; lazos(b,[(P,c[1]+.05),(P,c[1]),(esc(P,.12,(c[0],c[2])),c[1]+y1)],m,True)
def farol_(b,c,s=1):
    x,y,z=c; cil(b,(x,y,z-.16*s),(x,y,z-.13*s),.105*s,.105*s,'cromo',8); cil(b,(x,y,z-.13*s),(x,y,z+.10*s),.075*s,.075*s,'ventana',8); cil(b,(x,y,z+.10*s),(x,y,z+.19*s),.115*s,.02*s,'cromo',8)
    for k in range(8): a=math.pi*k/4; cil(b,(x+.092*s*math.cos(a),y+.092*s*math.sin(a),z-.13*s),(x+.092*s*math.cos(a),y+.092*s*math.sin(a),z+.10*s),.008*s,.008*s,'cromo',6)
    tubo(b,[(x+.055*s*math.cos(t),y,z+(.22+.055*math.sin(t))*s) for t in[2*math.pi*i/16 for i in range(16)]],.010*s,'cromo',6,True)
def pico_(b,p,q,s=1):
    p,q=Vector(p),Vector(q); cil(b,p,q,.036*s,.032*s,'madera',12); d=(q-p).normalized(); n=Vector((d.z,0,-d.x)); P=[tuple(q-d*.05*s+n*t*.46*s-d*(.17*s*t*t)) for t in[-1+i/10 for i in range(21)]]; tubo(b,P,lambda u:s*(.012+.046*(1-abs(2*u-1))**.7),'cromo',10); cil(b,tuple(q-d*.12*s),tuple(q+d*.04*s),.058*s,.058*s,'oxido',12)
def pala_(b,p,q,s=1):
    p,q=Vector(p),Vector(q); d=(q-p).normalized(); n=Vector((d.z,0,-d.x)); cil(b,p,q-d*.1*s,.034*s,.034*s,'madera',12); c=q+d*.10*s
    P=[tuple(c+n*(a*s)+d*(h*s)) for a,h in((-.17,-.20),(.17,-.20),(.19,.06),(.12,.22),(0,.30),(-.12,.22),(-.19,.06))]; P2=[(p_[0],p_[2]) for p_ in P]; y=c.y; lazos(b,[(P2,y+.03),(P2,y-.02),(esc(P2,.86),y+.005)],'cromo',True); cil(b,tuple(q-d*.16*s),tuple(q+d*.02*s),.050*s,.040*s,'oxido',12); cil(b,tuple(p-n*.09*s),tuple(p+n*.09*s),.030*s,.030*s,'madera',10)
def escudo_(b,c,r,col_,s_oveja=True,ang=0):
    x,y,z=c; C,S=math.cos(ang),math.sin(ang); P=[(x+a*C-h*S,z+a*S+h*C) for a,h in hexa(r,0,0,1.42)]
    lazos(b,[(P,y+.10),(P,y-.02),(esc(P,.95),y-.05),(esc(P,.88),y-.05),(esc(P,.86),y-.02)],'cromo'); lazos(b,[(esc(P,.87),y+.02),(esc(P,.86),y-.03),(esc(P,.5),y-.075)],col_,True)
    for p in esc(P,.915): elip(b,(p[0],y-.055,p[1]),(.026*r/.7,.02,.026*r/.7),'oro',0,2)
    if s_oveja: cabeza_oveja(b,(x,y-.12,z-.03*r),r*.98)
ICON={'madera':lambda b,c,s:(tronco_(b,(c[0]-.10*s,c[1],c[2]-.03*s),.17*s,.10,4),tronco_(b,(c[0]+.17*s,c[1]+.03,c[2]+.09*s),.11*s,.08,3)),'lana':lambda b,c,s:cabeza_oveja(b,(c[0],c[1],c[2]-.02*s),s*.72),
'trigo':lambda b,c,s:[espiga_(b,(c[0]+q*.02*s,c[1]-.03,c[2]-.28*s),(c[0]+q*.13*s,c[1]-.03,c[2]+.10*s),.012*s,6,.050*s) for q in(-1,0,1)],'arcilla':lambda b,c,s:(ladrillo_(b,(c[0]-.05*s,c[1],c[2]-.10*s),.68*s,.0),ladrillo_(b,(c[0]+.04*s,c[1],c[2]+.09*s),.68*s,.12)),
'mineral':lambda b,c,s:mena_(b,c,s*.62),'guardia':lambda b,c,s:escudo_(b,(c[0],c[1],c[2]+.04*s),.24*s,'rojo',False),'cuadrilla':lambda b,c,s:pico_(b,(c[0]-.17*s,c[1]-.03,c[2]-.22*s),(c[0]+.12*s,c[1]-.03,c[2]+.17*s),s*.55),
'hallazgo':lambda b,c,s:estrella_(b,(c[0],c[1],c[2]),.25*s,'oro',-.10,4),'acaparador':lambda b,c,s:iman_(b,(c[0],c[1]-.04,c[2]+.07*s),s*.40),'punto':lambda b,c,s:estrella_(b,(c[0],c[1],c[2]-.01),.26*s,'oro',-.10,5),'farol':lambda b,c,s:farol_(b,(c[0],c[1]-.06,c[2]-.02),s*1.05)}
# ---------- marcos: cada familia, de su propio material ----------
def camino_borde(d,paso):
    P=rr(d,n=10); L=[]; ac=0
    Q=P+[P[0]]; seg=[math.hypot(Q[i+1][0]-Q[i][0],Q[i+1][1]-Q[i][1]) for i in range(len(P))]; T_=sum(seg); n=round(T_/paso); i=0; r=0
    for k in range(n):
        t=T_*k/n
        while ac+seg[i]<t: ac+=seg[i]; i+=1
        u=(t-ac)/max(seg[i],1e-6); L.append((Q[i][0]+(Q[i+1][0]-Q[i][0])*u,Q[i][1]+(Q[i+1][1]-Q[i][1])*u,math.atan2(Q[i+1][1]-Q[i][1],Q[i+1][0]-Q[i][0])))
    return L,T_/n
def marco(f):
    base={'madera':'tronco','lana':'cuerda','trigo':'cuerda','arcilla':'mortero','mineral':'piedra','oscuro':'oscura','punto':'oscura','especial':'oro','dorsoA':'oscura','dorsoB':'oscura'}[f]; b=B(); baja=.05 if f in('madera','lana','trigo','arcilla','mineral') else 0
    lazos(b,[(rr(0),.55),(rr(0),-.08+baja),(rr(.03),-.12+baja),(rr(.14),-.12+baja),(rr(.17),-.09+baja),(rr(.175),.56)],base); pon(b,'marco',True); b=B()
    if f=='madera':
        for q in(-1,1): cil(b,(q*1.155,-.03,.02),(q*1.155,-.03,3.48),.094,.090,'tronco',18)
        for z in(.10,3.40): cil(b,(-1.24,-.13,z),(1.24,-.13,z),.094,.090,'tronco',18)
        for q in(-1,1):
            for z in(.10,3.40):
                for k in range(4): cil(b,(q*1.155,-.215-.004*k,z),(q*1.155,-.222-.004*k,z),.075*(1-k*.22),.072*(1-k*.22),'corte1' if k%2==0 else 'corte2',18)
    if f=='lana':
        L,p=camino_borde(.088,.082)
        for k,(x,z,a) in enumerate(L): q=1 if k%2 else -1; elip(b,(x-q*.030*math.sin(a),-.075-.022*(k%2),z+q*.030*math.cos(a)),(.070,.058,.052),'lana',a+q*.5,2,.5,9,k)
    if f=='trigo':
        L,p=camino_borde(.088,.060)
        for k,(x,z,a) in enumerate(L): q=1 if k%2 else -1; elip(b,(x-q*.034*math.sin(a),-.075-.015*(k%2),z+q*.034*math.cos(a)),(.082,.040,.027),'espiga',a+q*.62,2)
    if f=='arcilla':
        L,p=camino_borde(.088,.30)
        for k,(x,z,a) in enumerate(L): caja(b,(x,-.07-.008*(k%3),z),(p-.030,.12,.135),'ladrillo',a)
    if f=='mineral':
        L,p=camino_borde(.088,.150)
        for k,(x,z,a) in enumerate(L): m='cromo' if k%7==3 else 'monte'; elip(b,(x,-.065,z),(.088,.075,.078),m,a+k,1,.5,6,k)
    if f in('oscuro','punto','especial','dorsoA','dorsoB'):
        met='oro' if f in('punto','dorsoB','especial') else 'cromo'
        for i,(sx,sz) in enumerate(((1,1),(-1,1),(-1,-1),(1,-1))):
            P=[(sx*x,1.75+sz*z) for x,z in[(1.256,1.40)]+[(1.08+.176*math.cos(a),1.58+.176*math.sin(a)) for a in[math.pi/2*i/8 for i in range(9)]]+[(.90,1.756),(.90,1.60),(1.04,1.565),(1.065,1.54),(1.10,1.40)]]; P=P if sx*sz>0 else P[::-1]; lazos(b,[(P,-.05),(P,-.135),(esc(P,.93),-.155)],met if f!='especial' else 'cromo',True)
            elip(b,(sx*1.17,-.158,1.75+sz*1.67),(.036,.022,.036),'cromo' if f=='especial' else met,0,2)
        L,p=camino_borde(.086,.262)
        for x,z,a in L:
            if abs(x)<.86 or abs(z-1.75)<1.34: elip(b,(x,-.122,z),(.024,.016,.024),met,0,2)
    if b.v: pon(b,'adorno',f in('lana','trigo'),0 if f in('lana','trigo','mineral') else .012)
def titulo(t,sub=None,m='placaM',mt='marfil'):
    h=.42 if not sub else .74; b=B(); b.add([(-1.12,-.02,.12),(1.12,-.02,.12),(1.12,-.02,.16+h),(-1.12,-.02,.16+h)],[(0,1,2,3)],m); P=lambda d:rr(d,2.10,h,.09,5,0,.215+h/2); lazos(b,[(P(0),.40),(P(0),-.17),(P(.022),-.205),(P(.045),-.205),(P(.060),-.185)],'oro' if m!='placaM' else 'cromo'); lazos(b,[(P(.050),-.15),(P(.055),-.186)],m,True); pon(b,'placa',True)
    texto(t,0,-.195,.215+h/2+(0 if not sub else .165),.36 if not sub else .30,mt,1.74,.022,.007)
    if sub:
        L=sub.split('|'); [texto(s,0,-.190,.215+h/2-.045-.150*k-(.04 if len(L)==1 else 0),.150,mt,1.90,.008,.002,FT) for k,s in enumerate(L)]
def emblema(ic,m='esmalteA',aro='cromo'):
    b=B(); c=(-.925,3.165); P=hexa(.285,*c); lazos(b,[(P,.05),(P,-.26),(esc(P,.95),-.29),(esc(P,.86),-.29),(esc(P,.83),-.26)],aro); lazos(b,[(esc(P,.85),-.21),(esc(P,.84),-.255)],m,True); pon(b,'hex',False); b=B(); ICON[ic](b,(c[0],-.29,c[1]),.72); pon(b,'icono',ic in('lana','trigo'),0)
def cielo(par,fz=1.): P=rr(.10); b=B(); b.add([(p[0],.54,p[1]) for p in P],[tuple(range(len(P)))],grad('cielo',par,fz)); pon(b)
exec(open('escenas_cartas.py').read()); exec(open('escenas_ciudad.py').read()); exec(open('escenas_caminos.py').read())
# ---------- luz, camara y salida ----------
def monta():
    w=bpy.data.worlds.get('w') or bpy.data.worlds.new('w'); sc.world=w; w.use_nodes=True; bg=next(x for x in w.node_tree.nodes if x.type=='BACKGROUND'); bg.inputs[0].default_value=(.62,.70,.86,1); bg.inputs[1].default_value=.55
    def l_(t,loc,to,e,c,z):
        d=bpy.data.lights.new(t,t); d.energy=e; d.color=c
        if t=='SUN': d.angle=z
        else: d.size=z
        o=bpy.data.objects.new(t,d); o.location=loc; o.rotation_euler=(Vector(to)-Vector(loc)).to_track_quat('-Z','Y').to_euler(); col.objects.link(o); o.visible_camera=False; o.visible_glossy=(t=='SUN')
    l_('SUN',(-3.6,-5.2,7),(0,0,1.75),4.8,(1,.87,.70),.09); l_('AREA',(4.2,-3.0,3.6),(0,0,1.6),130,(.55,.72,1),2.5); l_('AREA',(-1.5,-7,.4),(0,0,1.75),70,(1,.72,.5),3)
    cd=bpy.data.cameras.new('c'); cd.type='ORTHO'; cd.ortho_scale=3.5; o=bpy.data.objects.new('c',cd); o.location=(0,-10,1.75); o.rotation_euler=(math.pi/2,0,0); col.objects.link(o); sc.camera=o
c=sc.cycles; sc.render.engine='CYCLES'; c.device='CPU'; c.denoiser='OPENIMAGEDENOISE'; c.max_bounces=6; c.transparent_max_bounces=8; c.sample_clamp_indirect=6; c.caustics_reflective=False; c.caustics_refractive=False
R_=sc.render; R_.resolution_x=ANCHO; R_.resolution_y=round(ANCHO*1.4); R_.film_transparent=True; R_.image_settings.file_format='PNG'; R_.image_settings.color_mode='RGBA'
def color(out):
    c.samples=MU; c.use_adaptive_sampling=True; c.adaptive_threshold=.025; c.use_denoising=True; c.pixel_filter_type='BLACKMAN_HARRIS'; sc.view_settings.view_transform='AgX'; sc.view_settings.look='AgX - Punchy'; sc.view_settings.exposure=.80; R_.image_settings.file_format='PNG'; R_.image_settings.color_depth='8'; R_.filepath=out; bpy.ops.render.render(write_still=True)
def relieve(out):   # normales con microrrelieve (rg) y profundidad (b)
    G={}
    for k,m in M.items():
        N,L=m.node_tree.nodes,m.node_tree.links; o=next(n for n in N if n.type=='OUTPUT_MATERIAL' and n.is_active_output); G[k]=[l.from_socket for l in L if l.to_node==o and l.to_socket.name=='Surface']
        for l in list(L):
            if l.to_node==o: L.remove(l)
        if k=='haz': t=N.new('ShaderNodeBsdfTransparent'); L.new(t.outputs[0],o.inputs[0]); continue
        g=N.new('ShaderNodeNewGeometry'); bp=next((n for n in N if n.type=='BUMP'),None); nn=(bp.outputs[0] if bp else g.outputs['Normal']); s=N.new('ShaderNodeSeparateXYZ'); p=N.new('ShaderNodeSeparateXYZ'); L.new(nn,s.inputs[0]); L.new(g.outputs['Position'],p.inputs[0])
        cc=N.new('ShaderNodeCombineColor')
        def mr(v,a,b_):
            q=N.new('ShaderNodeMapRange'); q.inputs[1].default_value=a; q.inputs[2].default_value=b_; L.new(v,q.inputs[0]); return q.outputs[0]
        L.new(mr(s.outputs[0],-1,1),cc.inputs[0]); L.new(mr(s.outputs[2],-1,1),cc.inputs[1]); L.new(mr(p.outputs[1],.56,-.64),cc.inputs[2]); em=N.new('ShaderNodeEmission'); L.new(cc.outputs[0],em.inputs[0]); L.new(em.outputs[0],o.inputs[0])
    c.samples=6; c.use_denoising=False; c.use_adaptive_sampling=False; sc.view_settings.view_transform='Raw'; sc.view_settings.look='None'; sc.view_settings.exposure=0; R_.image_settings.color_depth='8'; R_.filepath=out; bpy.ops.render.render(write_still=True)
    for k,m in M.items():
        N,L=m.node_tree.nodes,m.node_tree.links; o=next(n for n in N if n.type=='OUTPUT_MATERIAL' and n.is_active_output)
        for l in list(L):
            if l.to_node==o: L.remove(l)
        for s in G[k]: L.new(s,o.inputs[0])
import time
for q in NOMB:
    t=time.time(); random.seed(9)
    for o in list(col.objects): bpy.data.objects.remove(o)
    CARTAS[q](); monta()
    if MODO in('color','todo'): color(f'{CARP}/{q}.png')
    if MODO in('relieve','todo'): relieve(f'{CARP}/{q}_n.png')
    print('carta',q,round(time.time()-t,1),'s',flush=True)
