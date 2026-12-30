import bpy, math, random, sys, numpy as np
from mathutils import Vector, noise, Matrix
W,H,S,OUT=int(sys.argv[1]),int(sys.argv[2]),int(sys.argv[3]),sys.argv[4]
CAM=sys.argv[5] if len(sys.argv)>5 else 'alta'
random.seed(11)
bpy.ops.wm.read_factory_settings(use_empty=True)
sc=bpy.context.scene; col=sc.collection
# ---------- materiales ----------
def mat(name,c1,c2,scale=6,rough=(.6,.95),bump=.4,bscale=30,metal=0,emit=None,es=0,trans=0,sss=0,ao=True,c3=None,coat=0):
    m=bpy.data.materials.new(name); m.use_nodes=True; n=m.node_tree.nodes; l=m.node_tree.links
    b=next(x for x in n if x.type=='BSDF_PRINCIPLED'); out=next(x for x in n if x.type=='OUTPUT_MATERIAL')
    tc=n.new('ShaderNodeTexCoord'); g=n.new('ShaderNodeNewGeometry')
    no=n.new('ShaderNodeTexNoise'); no.inputs['Scale'].default_value=scale; no.inputs['Detail'].default_value=9; no.inputs['Roughness'].default_value=.65
    l.new(g.outputs['Position'],no.inputs['Vector'])
    r=n.new('ShaderNodeValToRGB'); r.color_ramp.elements[0].position=.33; r.color_ramp.elements[1].position=.68
    r.color_ramp.elements[0].color=(*c1,1); r.color_ramp.elements[1].color=(*c2,1)
    if c3: e=r.color_ramp.elements.new(.5); e.color=(*c3,1)
    l.new(no.outputs[0],r.inputs[0]); cout=r.outputs[0]
    if ao:
        a=n.new('ShaderNodeAmbientOcclusion'); a.inputs['Distance'].default_value=.12; a.samples=3
        mr=n.new('ShaderNodeMapRange'); mr.inputs['To Min'].default_value=.35; l.new(a.outputs['AO'],mr.inputs[0])
        mx=n.new('ShaderNodeVectorMath'); mx.operation='SCALE'; l.new(cout,mx.inputs[0]); l.new(mr.outputs[0],mx.inputs['Scale']); cout=mx.outputs[0]
    l.new(cout,b.inputs['Base Color'])
    n2=n.new('ShaderNodeTexNoise'); n2.inputs['Scale'].default_value=bscale; n2.inputs['Detail'].default_value=8; l.new(g.outputs['Position'],n2.inputs['Vector'])
    bp=n.new('ShaderNodeBump'); bp.inputs['Strength'].default_value=bump; bp.inputs['Distance'].default_value=.03; l.new(n2.outputs[0],bp.inputs['Height']); l.new(bp.outputs[0],b.inputs['Normal'])
    rr=n.new('ShaderNodeMapRange'); rr.inputs['From Min'].default_value=.3; rr.inputs['From Max'].default_value=.7; rr.inputs['To Min'].default_value=rough[0]; rr.inputs['To Max'].default_value=rough[1]
    l.new(n2.outputs[0],rr.inputs[0]); l.new(rr.outputs[0],b.inputs['Roughness'])
    b.inputs['Metallic'].default_value=metal; b.inputs['Coat Weight'].default_value=coat
    if sss: b.inputs['Subsurface Weight'].default_value=sss; b.inputs['Subsurface Scale'].default_value=.05
    if emit: b.inputs['Emission Color'].default_value=(*emit,1); b.inputs['Emission Strength'].default_value=es
    if trans:
        t=n.new('ShaderNodeBsdfTranslucent'); l.new(r.outputs[0],t.inputs[0]); ms=n.new('ShaderNodeMixShader'); ms.inputs[0].default_value=trans
        l.new(b.outputs[0],ms.inputs[1]); l.new(t.outputs[0],ms.inputs[2]); l.new(ms.outputs[0],out.inputs[0])
    return m
M={
'bosque':mat('bosque',(.03,.055,.015),(.09,.13,.035),7,c3=(.075,.06,.03)),
'pasto':mat('pasto',(.045,.13,.010),(.17,.27,.025),5,bump=.6,bscale=70),
'trigo':mat('trigo',(.20,.11,.03),(.36,.22,.06),9),
'cerro':mat('cerro',(.20,.035,.012),(.46,.115,.035),5,c3=(.33,.07,.02),bump=.7),
'monte':mat('monte',(.055,.055,.065),(.20,.185,.175),6,rough=(.45,.95),bump=1,bscale=18),
'roca2':mat('roca2',(.035,.035,.035),(.11,.10,.09),5,bump=1,bscale=16),
'desierto':mat('desierto',(.46,.26,.10),(.70,.46,.22),3,bump=.5,bscale=60),
'tierra':mat('tierra',(.10,.055,.03),(.24,.15,.09),9,bump=1,bscale=14),
'arena':mat('arena',(.50,.39,.24),(.74,.62,.42),4,bump=.4,bscale=90,rough=(.35,.95)),
'hoja1':mat('hoja1',(.018,.06,.022),(.05,.13,.035),14,trans=.25,bump=1,bscale=40),
'hoja2':mat('hoja2',(.07,.13,.015),(.17,.22,.03),14,trans=.35,bump=1,bscale=40),
'hoja3':mat('hoja3',(.28,.10,.015),(.45,.20,.03),14,trans=.35,bump=1,bscale=40),
'tronco':mat('tronco',(.07,.04,.02),(.16,.10,.06),20),
'espiga':mat('espiga',(.55,.32,.05),(.85,.58,.15),12,trans=.35,ao=False),
'lana':mat('lana',(.70,.65,.56),(.88,.84,.76),20,bump=1,bscale=60,sss=.3),
'negro':mat('negro',(.02,.018,.016),(.05,.045,.04),20),
'muro':mat('muro',(.55,.47,.36),(.78,.70,.57),10,bump=.6),
'piedra':mat('piedra',(.22,.21,.20),(.45,.42,.39),14,bump=1,bscale=26),
'adoquin':mat('adoquin',(.10,.085,.07),(.30,.26,.21),24,bump=.8,bscale=60),
'islote':mat('islote',(.045,.05,.03),(.20,.18,.15),4,c3=(.07,.085,.03),bump=1,bscale=18),
'madera':mat('madera',(.16,.085,.04),(.34,.20,.10),16,bump=.8,bscale=36),
'nieve':mat('nieve',(.80,.85,.92),(.95,.96,.98),6,sss=.3,rough=(.3,.7)),
'ventana':mat('ventana',(1,.5,.15),(1,.6,.2),3,emit=(1,.36,.07),es=5.5,ao=False),
'brasa':mat('brasa',(1,.2,.03),(1,.45,.08),20,emit=(1,.22,.03),es=12,ao=False),
'cromo':mat('cromo',(.75,.75,.76),(.85,.85,.86),6,metal=1,rough=(.05,.35),bump=.15),
'oxido':mat('oxido',(.20,.07,.03),(.42,.17,.06),18,rough=(.75,1),bump=1,bscale=40),
'ficha':mat('ficha',(.62,.52,.38),(.82,.73,.57),12,bump=.35,rough=(.35,.7)),
'num':mat('num',(.05,.035,.025),(.09,.06,.045),12,ao=False),
'numr':mat('numr',(.50,.03,.02),(.62,.05,.03),12,ao=False),
}
EQ=[('rojo',(.48,.03,.025)),('azul',(.03,.12,.42)),('crema',(.72,.66,.54)),('teja',(.75,.24,.03))]
for k,c in EQ: M[k]=mat(k,tuple(x*.7 for x in c),c,16,rough=(.3,.65),bump=.5,coat=.15)
for k,c in EQ: M['v'+k]=mat('v'+k,tuple(x*.75 for x in c),c,22,trans=.55,ao=False,rough=(.7,.95))
def nevar(m):
    n=m.node_tree.nodes; l=m.node_tree.links; b=next(x for x in n if x.type=='BSDF_PRINCIPLED'); src=b.inputs['Base Color'].links[0].from_socket
    g=n.new('ShaderNodeNewGeometry'); p=n.new('ShaderNodeSeparateXYZ'); q=n.new('ShaderNodeSeparateXYZ'); l.new(g.outputs['Position'],p.inputs[0]); l.new(g.outputs['Normal'],q.inputs[0])
    no=n.new('ShaderNodeTexNoise'); no.inputs['Scale'].default_value=5; no.inputs['Detail'].default_value=7; l.new(g.outputs['Position'],no.inputs['Vector'])
    def M2(op,a,b_): 
        k=n.new('ShaderNodeMath'); k.operation=op
        for i,v in enumerate((a,b_)):
            if isinstance(v,(int,float)): k.inputs[i].default_value=v
            else: l.new(v,k.inputs[i])
        return k.outputs[0]
    def rng(v,a,b_):
        k=n.new('ShaderNodeMapRange'); k.interpolation_type='SMOOTHSTEP'; k.inputs[1].default_value=a; k.inputs[2].default_value=b_; l.new(v,k.inputs[0]); return k.outputs[0]
    f=M2('MULTIPLY',rng(M2('ADD',p.outputs[2],M2('MULTIPLY',no.outputs[0],.5)),.62,.80),rng(M2('ADD',q.outputs[2],M2('MULTIPLY',no.outputs[0],.25)),.42,.66))
    mx=n.new('ShaderNodeMix'); mx.data_type='RGBA'; l.new(f,mx.inputs[0]); l.new(src,mx.inputs[6]); mx.inputs[7].default_value=(.86,.90,.96,1); l.new(mx.outputs[2],b.inputs['Base Color'])
nevar(M['monte'])
# ---------- utilidades ----------
def mesh(name,v,f,m,smooth=True):
    me=bpy.data.meshes.new(name); me.from_pydata([tuple(map(float,x)) for x in v],[],f); me.update()
    for x in (m if isinstance(m,(list,tuple)) else [m]): me.materials.append(M[x])
    if smooth: me.polygons.foreach_set('use_smooth',[True]*len(me.polygons))
    return me
def put(me,loc=(0,0,0),rz=0,s=1,par=None,rx=0,ry=0):
    o=bpy.data.objects.new(me.name,me); o.location=loc; o.rotation_euler=(rx,ry,rz); o.scale=(s,s,s) if isinstance(s,(int,float)) else s
    col.objects.link(o); 
    if par: o.parent=par
    return o
class B:  # acumulador de geometria con materiales
    def __init__(s): s.v=[];s.f=[];s.m=[];s.names=[]
    def add(s,v,f,m):
        k=len(s.v); s.v+=[tuple(x) for x in v]; s.f+=[[i+k for i in q] for q in f]
        if m not in s.names: s.names.append(m)
        s.m+=[s.names.index(m)]*len(f)
    def box(s,c,d,m,rz=0,taper=1):
        x,y,z=c;a,b,h=d[0]/2,d[1]/2,d[2]; C,Sn=math.cos(rz),math.sin(rz); v=[]
        for t,zz in((1,z),(taper,z+h)):
            for i,j in((-1,-1),(1,-1),(1,1),(-1,1)): px,py=i*a*t,j*b*t; v.append((x+px*C-py*Sn,y+px*Sn+py*C,zz))
        s.add(v,[(3,2,1,0),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)],m)
    def cyl(s,c,r1,r2,h,m,n=16,ax='z'):
        v=[];x,y,z=c
        for r,zz in((r1,0),(r2,h)):
            for i in range(n):
                a=2*math.pi*i/n; p=(r*math.cos(a),r*math.sin(a),zz)
                if ax=='x': p=(p[2],p[0],p[1])
                if ax=='y': p=(p[0],p[2],p[1])
                v.append((x+p[0],y+p[1],z+p[2]))
        s.add(v,[(i,(i+1)%n,n+(i+1)%n,n+i) for i in range(n)]+[tuple(range(n,2*n)),tuple(range(n-1,-1,-1))],m)
    def roof(s,c,d,h,m,over=.02):
        x,y,z=c;a,b=d[0]/2+over,d[1]/2+over;t=.014
        v=[(x-a,y-b,z),(x+a,y-b,z),(x+a,y+b,z),(x-a,y+b,z),(x-a,y,z+h),(x+a,y,z+h)]
        v+=[(p[0],p[1],p[2]+t) for p in v]
        s.add(v,[(6,7,11,10),(8,9,10,11),(0,1,7,6),(2,3,9,8),(1,2,5),(3,0,4),(7,1,5,11),(2,8,11,5),(0,6,10,4),(9,3,4,10)],m)
    def blob(s,c,r,m,sq=(1,1,1),amp=.15,fr=6,sub=2,seed=0):
        import bmesh; bm=bmesh.new(); bmesh.ops.create_icosphere(bm,subdivisions=sub,radius=1)
        v=[]
        for q in bm.verts:
            k=1+amp*noise.noise(q.co*fr*.35+Vector((seed,seed*2,0))); v.append((c[0]+q.co.x*r*k*sq[0],c[1]+q.co.y*r*k*sq[1],c[2]+q.co.z*r*k*sq[2]))
        bm.verts.index_update(); s.add(v,[[a.index for a in q.verts] for q in bm.faces],m); bm.free()
    def mesh(s,name,smooth=False):
        me=bpy.data.meshes.new(name); me.from_pydata(s.v,[],s.f); 
        for n in s.names: me.materials.append(M[n])
        me.polygons.foreach_set('material_index',s.m); me.update()
        if smooth: me.polygons.foreach_set('use_smooth',[True]*len(me.polygons))
        return me
def fbm(x,y,s=1,o=5,z=0): return noise.fractal(Vector((x*s,y*s,z)),1.0,2.0,o)
e1=(math.cos(math.pi/6),.5); e2=(0,1)
def sst(a,b,x): t=max(0,min(1,(x-a)/(b-a))); return t*t*(3-2*t)
def tile(name,hf,m,cx,cy,N=46,R=.965,top2=None):
    idx={};v=[];f=[];mi=[];hs=[]
    for q in range(-N,N+1):
        for r in range(-N,N+1):
            if abs(q+r)>N: continue
            x=(q*e1[0]+r*e2[0])/N*R; y=(q*e1[1]+r*e2[1])/N*R; d=1-max(abs(q),abs(r),abs(q+r))/N
            z=.10*sst(-.02,.07,d)+hf(x+cx,y+cy,x,y,d)*sst(.03,.3,d)
            idx[q,r]=len(v); v.append((x,y,z)); hs.append(z)
    for q in range(-N,N):
        for r in range(-N,N+1):
            a,b,c,d_=(q,r),(q+1,r),(q,r+1),(q+1,r-1)
            if a in idx and b in idx and c in idx: f.append((idx[a],idx[b],idx[c])); 
            if a in idx and b in idx and d_ in idx: f.append((idx[a],idx[d_],idx[b]))
    nt=len(f)
    ring=[]
    cs=[(N,0),(0,N),(-N,N),(-N,0),(0,-N),(N,-N)]
    for k in range(6):
        p,q=cs[k],cs[(k+1)%6]
        for i in range(N): ring.append((p[0]+(q[0]-p[0])*i//N,p[1]+(q[1]-p[1])*i//N))
    lay=[ [idx[p] for p in ring] ]
    for zz,g in((-.05,1.0),(-.13,1.008),(-.3,1.0)):
        L=[]
        for p in ring:
            x,y,_=v[idx[p]]; w=1+.012*noise.noise(Vector((x*7+cx,y*7+cy,zz*20))); L.append(len(v)); v.append((x*g*w,y*g*w,zz))
        lay.append(L)
    for A,Bb in zip(lay,lay[1:]):
        for i in range(len(A)): j=(i+1)%len(A); f.append((A[j],A[i],Bb[i],Bb[j]))
    me=mesh(name,v,f,[m,'tierra']+([top2] if top2 else []))
    mi=[0]*nt+[1]*(len(f)-nt)
    if top2:
        for i in range(nt):
            a,b,c=[Vector(v[k]) for k in f[i]]; nz=(b-a).cross(c-a).normalized().z; z=(a.z+b.z+c.z)/3
            if z>.44+.13*noise.noise(Vector((a.x*9+cx,a.y*9,0))) and nz>.36: mi[i]=2
    me.polygons.foreach_set('material_index',mi)
    o=put(me,(cx,cy,0))
    def hz(x,y):
        d=1-max(abs(x*math.cos(t)+y*math.sin(t)) for t in(0,math.pi/3,2*math.pi/3))/(R*.8660254)
        return .10*sst(-.02,.07,d)+hf(x+cx,y+cy,x,y,d)*sst(.03,.3,d)
    return o,hz
# ---------- modelos propios ----------
def conifer(seed,leaf):
    b=B(); random.seed(seed); b.cyl((0,0,-.02),.012,.008,.08,'tronco',7); n=5
    for k in range(n):
        z=.045+k*.043; r=.075*(1-k/n*.8); hh=.075; m=14; v=[(0,0,z+hh)]
        for i in range(m*2): 
            a=math.pi*i/m; rr=r*(1 if i%2 else .72)*random.uniform(.9,1.1); v.append((rr*math.cos(a),rr*math.sin(a),z-(.012 if i%2 else 0)))
        v.append((0,0,z+.02)); q=2*m
        b.add(v,[(0,1+i,1+(i+1)%q) for i in range(q)]+[(q+1,1+(i+1)%q,1+i) for i in range(q)],leaf)
    return b.mesh('conifera')
def roble(seed,leaf):
    b=B(); random.seed(seed); b.cyl((0,0,-.02),.013,.009,.11,'tronco',7)
    for k in range(6): a=k*1.05+seed; b.blob((.035*math.cos(a)*(k>0),.035*math.sin(a)*(k>0),.115+.03*(k%3)),.045,leaf,amp=.55,fr=9,seed=k+seed)
    return b.mesh('roble',True)
AR=[conifer(1,'hoja1'),conifer(2,'hoja1'),conifer(3,'hoja1'),roble(4,'hoja2'),roble(5,'hoja3')]
def oveja():
    b=B(); b.blob((0,0,.045),.032,'lana',(1.35,1,.95),amp=.35,fr=16,sub=3); b.blob((.048,0,.058),.015,'negro',(1.3,.85,1),amp=0)
    for x in(-.022,.022):
        for y in(-.014,.014): b.cyl((x,y,0),.005,.005,.03,'negro',6)
    return b.mesh('oveja',True)
def mata():
    b=B(); random.seed(5)
    for i in range(9):
        a=random.random()*6.28; r=random.random()*.014; x,y=r*math.cos(a),r*math.sin(a); h=random.uniform(.055,.075); dx,dy=random.uniform(-.012,.012),random.uniform(-.012,.012)
        b.add([(x-.0016,y,0),(x+.0016,y,0),(x+dx,y+dy,h)],[(0,1,2)],'espiga')
        b.blob((x+dx,y+dy,h),.0045,'espiga',(1,1,2.6),amp=0,sub=1)
    return b.mesh('mata')
def cabana(c):   # poblado: casa de piedra y madera con techo del color del jugador
    b=B(); b.box((0,0,-.02),(.19,.135,.045),'piedra'); b.box((0,0,.02),(.165,.112,.075),'muro')
    b.add([(-.0825,-.056,.095),(-.0825,.056,.095),(-.0825,0,.165),(.0825,-.056,.095),(.0825,.056,.095),(.0825,0,.165)],[(0,2,1),(3,4,5)],'muro')
    b.roof((0,0,.09),(.165,.112),.082,c); b.box((.045,.028,.11),(.026,.026,.085),'piedra'); b.box((.045,.028,.192),(.017,.017,.006),'brasa')
    for x in(-.08,0,.08): b.box((x,-.0575,.02),(.009,.006,.075),'madera')
    b.box((-.04,-.058,.045),(.03,.006,.03),'ventana'); b.box((.04,-.058,.02),(.032,.006,.055),'madera'); b.box((.0845,0,.05),(.006,.03,.03),'ventana')
    return b.mesh('cabana')
def torreon(c):  # ciudad: nave larga con torre redonda y banderin
    b=B(); b.box((0,0,-.02),(.32,.19,.05),'piedra'); b.box((.045,0,.03),(.19,.125,.12),'muro')
    b.add([(.14,-.0625,.15),(.14,.0625,.15),(.14,0,.235)],[(0,1,2)],'muro')
    b.roof((.045,0,.143),(.19,.125),.095,c); b.cyl((-.085,0,0),.062,.054,.24,'piedra',20); b.cyl((-.085,0,.24),.068,.068,.022,'piedra',20)
    b.cyl((-.085,0,.262),.066,.002,.12,c,20); b.cyl((-.085,0,.37),.003,.003,.10,'cromo',6)
    for x in(-.01,.05,.11): b.box((x,-.064,.075),(.026,.006,.04),'ventana')
    for a in(-1.9,-.6): b.box((-.085+.058*math.cos(a),.058*math.sin(a),.16),(.02,.02,.035),'ventana',a)
    n=8;v=[]
    for i in range(n+1): x=-.085+.012*i; w=.010*math.sin(i*1.0)*i/n; v+=[(x,w,.468-.0*i),(x,w,.425+.0025*i)]
    b.add(v,[(2*i,2*i+2,2*i+3,2*i+1) for i in range(n)],'v'+c)
    return b.mesh('torreon')
def camino(c):   # carretera: calzada de losas con bordillo de color
    b=B(); random.seed(3); b.box((0,0,-.02),(.60,.092,.032),'tierra')
    for j in range(4):
        x=-.29+(j%2)*.012
        while x<.275:
            w=random.uniform(.020,.034); b.blob((x+w/2,-.0315+j*.021+random.uniform(-.002,.002),.010),.011,'adoquin',(w/.022*.95,.95,random.uniform(.55,.8)),amp=.35,fr=7,sub=1,seed=j*40+x*9); x+=w+.002
    for j in(-1,1): b.box((0,j*.050,-.004),(.61,.015,.030),c)
    return b.mesh('camino')
def barco(c):
    b=B(); n=15;k=9;v=[];f=[]
    for i in range(n):
        t=i/(n-1)*2-1; w=.062*max(.02,(1-abs(t)**2.6))*(1 if t<0 else 1); sh=.055+.045*t*t+(.02 if t>.8 else 0)
        for j in range(k): a=math.pi*j/(k-1); v.append((t*.19,-w*math.cos(a),sh-(.085+.02*t*t)*math.sin(a)**.7))
    for i in range(n-1):
        for j in range(k-1): q=i*k+j; f.append((q,q+k,q+k+1,q+1))
    b.add(v,f,'madera')
    def sec(i): t=i/(n-1)*2-1; return t*.19,.062*max(.02,(1-abs(t)**2.6)),.055+.045*t*t+(.02 if t>.8 else 0)
    b.add([(x,q*w*.98,z-.024) for x,w,z in map(sec,range(n)) for q in(-1,1)],[(2*i,2*i+2,2*i+3,2*i+1) for i in range(n-1)],'tronco')
    for L in range(8):
        u0,u1=-1+2*L/8+.035,-1+2*(L+1)/8-.035; dz=-.019+.0012*((L*5)%3)
        b.add([(x,q*w*.96,z+dz) for x,w,z in map(sec,range(n)) for q in(u0,u1)],[(2*i,2*i+2,2*i+3,2*i+1) for i in range(n-1)],'madera')
    b.cyl((-.105,.012,.050),.019,.019,.040,'oxido',14); b.cyl((-.105,.012,.090),.015,.015,.002,'tronco',14); b.box((.085,-.004,.046),(.042,.036,.032),'muro',.45); b.box((.085,-.004,.078),(.046,.040,.006),'madera',.45)
    for s_ in(-1,1):
        v=[]
        for i in range(n):
            t=i/(n-1)*2-1; w=.062*max(.02,(1-abs(t)**2.6)); z=.055+.045*t*t+(.02 if t>.8 else 0)
            v+=[(t*.193,s_*(w+.006),z-.012),(t*.193,s_*(w+.006),z+.008),(t*.193,s_*(w-.005),z+.008),(t*.193,s_*(w-.005),z-.012)]
        b.add(v,[(4*i+j,4*i+4+j,4*i+4+(j+1)%4,4*i+(j+1)%4) for i in range(n-1) for j in range(4)],c)
    for i in range(5): b.box((-.11+i*.055,0,.042),(.014,.085,.006),'madera')
    b.cyl((0,0,.03),.006,.004,.33,'madera',8); b.cyl((0,-.105,.30),.004,.004,.21,'madera',6,'y'); b.cyl((0,-.09,.115),.004,.004,.18,'madera',6,'y')
    nx,nz=10,10;v=[]
    for i in range(nx+1):
        for j in range(nz+1): u,w=i/nx*2-1,j/nz; v.append((.012+.065*(1-u*u)*math.sin(math.pi*w)**.8+.008,u*(.10-.012*(1-w)),.118+.18*w))
    b.add(v,[(i*(nz+1)+j,(i+1)*(nz+1)+j,(i+1)*(nz+1)+j+1,i*(nz+1)+j+1) for i in range(nx) for j in range(nz)],'v'+c)
    b.cyl((-.168,0,.09),.002,.002,.04,'cromo',6); b.box((-.168,0,.13),(.010,.010,.013),'ventana'); b.cyl((-.168,0,.143),.009,.001,.008,'cromo',8)
    me=b.mesh('barco'); k_=b.names.index('v'+c)
    for q in me.polygons: q.use_smooth=(q.material_index==k_)
    return me
def ladron():    # figura encapuchada con farol
    b=B(); b.cyl((0,0,0),.055,.05,.018,'oxido',24); b.cyl((0,0,.018),.046,.022,.13,'negro',18); b.blob((0,0,.165),.032,'negro',(1,1,1.15),amp=.1); b.cyl((0,0,.18),.026,.001,.045,'negro',14)
    b.blob((.02,-.012,.162),.012,'ventana',amp=0,sub=1); b.box((.052,-.02,.075),(.016,.016,.026),'ventana'); b.cyl((.052,-.02,.10),.003,.003,.04,'cromo',6)
    return b.mesh('ladron',False)
def rueda():
    b=B(); b.cyl((0,-.006,0),.045,.045,.012,'oxido',18,'y'); return b.mesh('rueda')
def ficha(n,x,y,z):
    b=B(); b.cyl((0,0,0),.135,.135,.022,'ficha',48); b.cyl((0,0,-.004),.146,.146,.019,'cromo' if n in(6,8) else 'madera',48)
    o=put(b.mesh('ficha'),(x,y,z),rx=.16,s=1.15)
    cu=bpy.data.curves.new('n','FONT'); cu.body=str(n); cu.size=.195; cu.align_x='CENTER'; cu.align_y='CENTER'; cu.extrude=.004; cu.font=F; cu.materials.append(M['numr' if n in(6,8) else 'num'])
    t=bpy.data.objects.new('n',cu); t.location=(0,.012,.024); t.parent=o; col.objects.link(t)
    pp=6-abs(7-n)
    for i in range(pp):
        q=B(); q.cyl((0,0,0),.0075,.0075,.004,'numr' if n in(6,8) else 'num',10); put(q.mesh('p'),((i-(pp-1)/2)*.024,-.078,.0215),par=o)
import glob
fp=[p for p in glob.glob('/usr/share/fonts/**/*.ttf',recursive=True) if 'Bold' in p and('Serif' in p) and 'Ital' not in p and 'Obl' not in p]; print('font',fp[:1])
F=bpy.data.fonts.load(fp[0]) if fp else bpy.data.curves.new('x','FONT').font
# ---------- tablero (reparto propio) ----------
R3=math.sqrt(3); DX=R3; pos=[]
for r in range(-2,3):
    for q in range(-2,3):
        if abs(q+r)<=2: pos.append((q,r))
random.seed(29)
T=['bosque']*4+['pasto']*4+['trigo']*4+['cerro']*3+['monte']*3; 
NUM=[2,3,3,4,4,5,5,6,6,8,8,9,9,10,10,11,11,12]
def ady(a,b): d=(a[0]-b[0],a[1]-b[1]); return d in((1,0),(-1,0),(0,1),(0,-1),(1,-1),(-1,1))
land=[p for p in pos if p!=(0,0)]
while True:
    random.shuffle(NUM); mp=dict(zip(land,NUM)); red=[p for p in land if mp[p] in(6,8)]
    if not any(ady(a,b) for a in red for b in red): break
while True:
    random.shuffle(T); tp=dict(zip(land,T))
    if sum(tp[a]==tp[b] for a in land for b in land if ady(a,b))<=4 and all(tp[p]!='monte' or p[1]>=0 for p in land): break
def xy(p): return (DX*(p[0]+p[1]/2)*1.0, 1.5*p[1])
ov,mt=oveja(),mata()
def libre(x,y,rad=.2): return math.hypot(x,y+.30)>rad
for i,p in enumerate(pos):
    cx,cy=xy(p); t=tp.get(p,'desierto'); random.seed(100+i)
    fy=-.36 # la ficha va delante
    flat=lambda x,y: sst(.10,.30,math.hypot(x,y-fy))
    if t=='bosque': hf=lambda X,Y,x,y,d: .07+.07*fbm(X,Y,1.7)*flat(x,y)
    if t=='pasto': hf=lambda X,Y,x,y,d: .06+(.10*fbm(X,Y,1.1,3)+.05*math.sin(X*4+Y*2))*flat(x,y)
    if t=='trigo': hf=lambda X,Y,x,y,d: .04+.010*math.sin(x*62)*flat(x,y)+.03*fbm(X,Y,.9,2)*flat(x,y)
    if t=='cerro':
        def hf(X,Y,x,y,d):
            h=max(0,.34*math.exp(-((x+.18)**2+(y-.22)**2)*5)+.27*math.exp(-((x-.32)**2+(y-.05)**2)*9)+.05*fbm(X,Y,3)); q=h/.06; k=math.floor(q); return .03+(.06*(k+sst(.62,1,q-k))+.008*fbm(X,Y,9))*flat(x,y)
    if t=='monte':
        def hf(X,Y,x,y,d):
            pk=lambda a,b_,h,w: h*max(0,1-math.hypot(x-a,y-b_)/w)**1.25; e=max(pk(-.06,.24,1.0,.80),pk(.40,.12,.62,.48),pk(-.47,.05,.52,.46)); r=abs(noise.fractal(Vector((X*2.6,Y*2.6,1)),.9,2.1,6)); return .03+max(0,e*(1.10-.75*r)+.05*fbm(X,Y,7,4)*min(1,e*4))*flat(x,y)
    if t=='desierto': hf=lambda X,Y,x,y,d: .05+(.06*(1-abs(math.sin(X*4.2+1.1*fbm(X,Y,1.3,3)+Y*1.5)))**1.6+.006*math.sin((X+.2*fbm(X,Y,2,2))*70))
    o,hz=tile(t,hf,t,cx,cy,top2=None,N=64 if t in('monte','cerro') else 46)
    if p in mp: ficha(mp[p],cx,cy+fy,max(hz(0,fy),hz(.1,fy),hz(-.1,fy),hz(0,fy+.12))+.012)
    def dentro(m=.80):
        while True:
            x,y=random.uniform(-.8,.8),random.uniform(-.9,.9)
            if max(abs(x*math.cos(a)+y*math.sin(a)) for a in(0,math.pi/3,2*math.pi/3))<m*.866 and math.hypot(x,y-fy)>.31 and not(abs(x)<.33 and y<fy+.10): return x,y
    if t=='bosque':
        pts=[]
        for _ in range(900):
            x,y=dentro()
            if all((x-a)**2+(y-b)**2>.0072 for a,b in pts): pts.append((x,y))
            if len(pts)>=78: break
        for x,y in pts:
            k=random.choices(range(5),(4,4,4,2,1))[0]; put(AR[k],(cx+x,cy+y,hz(x,y)),random.random()*6,random.uniform(.8,1.35)*(1 if y>fy else .7))
        b=B()   # claro del lenador: tocones y troncos bajos
        for x,y in((-.27,-.60),(.24,-.66),(.02,-.72),(-.12,-.62),(.30,-.52)):
            z=hz(x,y); b.cyl((x,y,z-.02),.024,.020,.045,'tronco',10); b.cyl((x,y,z+.025),.018,.018,.003,'ficha',10)
        for k,(dy,dz) in enumerate(((0,0),(.036,0),(.018,.031))): b.cyl((.05,-.63+dy,hz(.1,-.62)+.012+dz),.018,.018,.13,'tronco',10,'x')
        put(b.mesh('claro'),(cx,cy,0))
    if t=='pasto':
        for _ in range(7): x,y=dentro(.7); put(ov,(cx+x,cy+y,hz(x,y)-.002),random.random()*6,random.uniform(1.1,1.4))
        for _ in range(4): x,y=dentro(.78); put(AR[3],(cx+x,cy+y,hz(x,y)),random.random()*6,random.uniform(.8,1.1))
        b=B(); a0=random.random()*6
        for k in range(12):
            a=a0+k*.16; x,y=.62*math.cos(a),.62*math.sin(a); 
            if math.hypot(x,y-fy)<.24: continue
            z=hz(x,y); b.cyl((x,y,z-.02),.007,.006,.075,'madera',6); b.box((x-.05*math.sin(a),y+.05*math.cos(a),z+.03),(.10,.006,.009),'madera',a+math.pi/2)
        if b.v: put(b.mesh('cerca'),(cx,cy,0))
    if t=='trigo':
        for ix in range(-15,16):
            for iy in range(-17,18):
                x,y=ix*.0507+.0253+random.uniform(-.006,.006),iy*.046+random.uniform(-.012,.012)
                if max(abs(x*math.cos(a)+y*math.sin(a)) for a in(0,math.pi/3,2*math.pi/3))<.70 and math.hypot(x,y-fy)>.19 and not(abs(x)<.15 and y<fy) and abs(y-.12-.25*x)>.045: put(mt,(cx+x,cy+y,hz(x,y)-.004),random.random()*6,random.uniform(1,1.35))
        b=B()
        for k in range(3): x,y=-.35+k*.3,.12+.25*(-.35+k*.3); b.cyl((x,y,hz(x,y)),.035,.03,.05,'espiga',12); b.cyl((x,y,hz(x,y)+.05),.034,.004,.04,'espiga',12)
        put(b.mesh('gavillas'),(cx,cy,0))
    if t=='cerro':
        b=B(); x,y=.40,-.12; z=hz(x,y); b.cyl((x,y,z-.02),.075,.045,.11,'cerro',16); b.cyl((x,y,z+.09),.03,.025,.05,'cerro',12); b.box((x-.045,y-.055,z),(.035,.03,.04),'brasa',.7)
        for k in range(18): b.box((-.42+(k%3)*.045+(k//3%2)*.012,-.16+(k//9)*.03,hz(-.38,-.15)+(k//3%3)*.020),(.04,.024,.018),'cerro')
        put(b.mesh('horno'),(cx,cy,0))
    if t=='monte':
        b=B(); x,y=.24,-.24; z=hz(x,y); 
        for s_ in(-1,1): b.box((x+s_*.04,y,z-.02),(.016,.02,.10),'madera')
        b.box((x,y,z+.075),(.11,.024,.016),'madera'); b.box((x,y+.02,z-.01),(.07,.02,.085),'negro'); b.box((x+.04,y-.018,z+.045),(.014,.014,.02),'ventana')
        b.box((x-.01,y-.10,z+.014),(.06,.04,.032),'oxido',.3,1.25)
        for k in range(10): b.blob((x-.12+random.uniform(-.05,.05),y-.06+random.uniform(-.05,.05),z+.004),random.uniform(.008,.02),'monte',amp=.5,sub=1,seed=k)
        put(b.mesh('mina'),(cx,cy,0))
        for _ in range(9):
            x,y=dentro(.78)
            if hz(x,y)<.3: put(AR[0],(cx+x,cy+y,hz(x,y)),0,random.uniform(.6,.95))
    if t=='desierto':
        put(ladron(),(cx+.05,cy-.22,hz(.05,-.22)-.004),-.4,1.5)
        b=B()
        for k in range(16): a=math.pi*k/15; b.blob((-.30+.17*math.cos(a),.25,hz(-.3,.25)+.02+.21*math.sin(a)),.048,'desierto',amp=.5,seed=k)
        for x,y in((.42,.22),(-.5,-.18),(.30,-.48)):
            z=hz(x,y); b.cyl((x,y,z-.02),.017,.015,.13,'hoja1',10); b.blob((x,y,z+.11),.0155,'hoja1',amp=0); b.cyl((x,y,z+.05),.009,.009,.04,'hoja1',8,'x'); b.cyl((x+.04,y,z+.046),.010,.009,.05,'hoja1',8)
        put(b.mesh('ruinas',True),(cx,cy,0))
# piezas: vertices y aristas del tablero
def V(p,k): a=math.radians(30+60*k); x,y=xy(p); return Vector((x+math.cos(a),y+math.sin(a),.085))
CS=[]
def casa(me,p,k,rz=0,s=1.5):
    v=V(p,k); assert all((v-u).length>1.2 for u in CS),(p,k); CS.append(v); put(me,v,rz,s)
def via(me,p,k,sh=0):
    a,b=V(p,k),V(p,k+1); d=b-a; put(me,(a+b)/2+Vector((0,0,.03)),math.atan2(d.y,d.x),(1.12,1.5,1.4))
HC={c:cabana(c) for c,_ in EQ}; HT={c:torreon(c) for c,_ in EQ}; HR={c:camino(c) for c,_ in EQ}
casa(HT['rojo'],(0,-1),5,.15,1.45); via(HR['rojo'],(0,-1),4); via(HR['rojo'],(0,-1),3); casa(HC['rojo'],(0,-1),3,-.2); via(HR['rojo'],(0,-1),5)
casa(HT['azul'],(-1,0),3,.1,1.4); via(HR['azul'],(-1,0),3); via(HR['azul'],(-1,0),4); casa(HC['azul'],(-1,0),5,.25); via(HR['azul'],(-1,0),2)
casa(HC['crema'],(1,0),5,-.2); via(HR['crema'],(1,0),5); via(HR['crema'],(1,0),0); casa(HC['crema'],(1,0),1,.2)
casa(HC['teja'],(0,1),1,.1); via(HR['teja'],(0,1),1); via(HR['teja'],(0,1),2); casa(HC['teja'],(2,-2),3,.25); via(HR['teja'],(2,-2),3)
# ---------- mar ----------
def island_d(x,y): return min(max(abs((x-a)*math.cos(t)+(y-b)*math.sin(t)) for t in(0,math.pi/3,2*math.pi/3))/.866 for a,b in map(xy,pos))-1
n=260; L=9.5; v=[];f=[]
for i in range(n+1):
    for j in range(n+1):
        x,y=(i/n*2-1)*L,(j/n*2-1)*L; d=island_d(x,y); v.append((x,y,-.10-.42*sst(.02,1.5,d)-1.3*sst(1.2,4.5,d)+.05*fbm(x,y,1.4)*sst(0,.5,d) if d>-.12 else -.10))
f=[(i*(n+1)+j,(i+1)*(n+1)+j,(i+1)*(n+1)+j+1,i*(n+1)+j+1) for i in range(n) for j in range(n)]
# fondo con causticas
fm=mat('fondo',(.50,.42,.27),(.80,.70,.48),2.2,bump=.5,bscale=25,c3=(.55,.46,.29)); M['fondo']=fm
nt=fm.node_tree; nn,ll=nt.nodes,nt.links; bs=next(x for x in nn if x.type=='BSDF_PRINCIPLED'); ge=nn.new('ShaderNodeNewGeometry')
wn=nn.new('ShaderNodeTexNoise'); wn.inputs['Scale'].default_value=1.7; ll.new(ge.outputs['Position'],wn.inputs['Vector'])
ad=nn.new('ShaderNodeVectorMath'); ad.operation='MULTIPLY_ADD'; ad.inputs[1].default_value=(.85,.85,0); ll.new(wn.outputs[1],ad.inputs[0]); ll.new(ge.outputs['Position'],ad.inputs[2])
vo=nn.new('ShaderNodeTexVoronoi'); vo.feature='DISTANCE_TO_EDGE'; vo.voronoi_dimensions='2D'; vo.inputs['Scale'].default_value=6.5; ll.new(ad.outputs[0],vo.inputs['Vector'])
cr=nn.new('ShaderNodeValToRGB'); cr.color_ramp.elements[0].color=(1,1,1,1); cr.color_ramp.elements[1].color=(0,0,0,1); cr.color_ramp.elements[1].position=.13; cr.color_ramp.interpolation='EASE'; ll.new(vo.outputs[0],cr.inputs[0])
mu=nn.new('ShaderNodeMath'); mu.operation='MULTIPLY'; vo2=nn.new('ShaderNodeTexVoronoi'); vo2.feature='DISTANCE_TO_EDGE'; vo2.voronoi_dimensions='2D'; vo2.inputs['Scale'].default_value=4.1; ll.new(ad.outputs[0],vo2.inputs['Vector'])
cr2=nn.new('ShaderNodeValToRGB'); cr2.color_ramp.elements[0].color=(1,1,1,1); cr2.color_ramp.elements[1].color=(.12,.12,.12,1); cr2.color_ramp.elements[1].position=.2; ll.new(vo2.outputs[0],cr2.inputs[0]); cm=nn.new('ShaderNodeMath'); cm.operation='MULTIPLY'; ll.new(cr.outputs[0],cm.inputs[0]); ll.new(cr2.outputs[0],cm.inputs[1]); cp=nn.new('ShaderNodeMath'); cp.operation='MULTIPLY'; cp.inputs[1].default_value=2.6; ll.new(cm.outputs[0],cp.inputs[0]); ll.new(cp.outputs[0],mu.inputs[0]); sz=nn.new('ShaderNodeSeparateXYZ'); ll.new(ge.outputs['Position'],sz.inputs[0]); dm=nn.new('ShaderNodeMapRange'); dm.interpolation_type='SMOOTHSTEP'
for i_,q_ in enumerate((-.95,-.22,0,1)): dm.inputs[i_+1].default_value=q_
ll.new(sz.outputs[2],dm.inputs[0]); w2=nn.new('ShaderNodeTexNoise'); w2.inputs['Scale'].default_value=1.1; ll.new(ge.outputs['Position'],w2.inputs['Vector']); w3=nn.new('ShaderNodeMapRange')
for i_,q_ in enumerate((.40,.70,.0,.20)): w3.inputs[i_+1].default_value=q_
ll.new(w2.outputs[0],w3.inputs[0]); w4=nn.new('ShaderNodeMath'); w4.operation='MULTIPLY'; ll.new(dm.outputs[0],w4.inputs[0]); ll.new(w3.outputs[0],w4.inputs[1]); ll.new(w4.outputs[0],mu.inputs[1]); ll.new(mu.outputs[0],bs.inputs['Emission Strength']); bs.inputs['Emission Color'].default_value=(.75,1,.85,1)
bc=next(l_ for l_ in nt.links if l_.to_socket==bs.inputs['Base Color']).from_socket; md=nn.new('ShaderNodeMapRange')
for i_,q_ in enumerate((-1.75,-.4,.16,1)): md.inputs[i_+1].default_value=q_
ll.new(sz.outputs[2],md.inputs[0]); vm=nn.new('ShaderNodeVectorMath'); vm.operation='SCALE'; ll.new(bc,vm.inputs[0]); ll.new(md.outputs[0],vm.inputs['Scale']); ll.new(vm.outputs[0],bs.inputs['Base Color'])
put(mesh('fondo',v,f,'fondo')); b=B(); M['abismo']=mat('abismo',(.015,.13,.19),(.03,.20,.27),.6,ao=False); b.box((0,0,-3.2),(180,180,1.24),'abismo'); put(b.mesh('fondo2'))
wm=bpy.data.materials.new('agua'); wm.use_nodes=True; nn,ll=wm.node_tree.nodes,wm.node_tree.links; nn.clear()
o=nn.new('ShaderNodeOutputMaterial'); gl=nn.new('ShaderNodeBsdfGlossy'); gl.inputs['Roughness'].default_value=.035; tr=nn.new('ShaderNodeBsdfTransparent'); tr.inputs[0].default_value=(.80,.95,.95,1)
fr=nn.new('ShaderNodeFresnel'); fr.inputs[0].default_value=1.55; mxs=nn.new('ShaderNodeMixShader'); ge=nn.new('ShaderNodeNewGeometry')
h=None
for s_,a in((1.6,.6),(5,.3),(16,.10)):
    q=nn.new('ShaderNodeTexNoise'); q.inputs['Scale'].default_value=s_; q.inputs['Detail'].default_value=4; ll.new(ge.outputs['Position'],q.inputs['Vector']); k=nn.new('ShaderNodeMath'); k.operation='MULTIPLY'; k.inputs[1].default_value=a; ll.new(q.outputs[0],k.inputs[0])
    if h: z=nn.new('ShaderNodeMath'); ll.new(h,z.inputs[0]); ll.new(k.outputs[0],z.inputs[1]); h=z.outputs[0]
    else: h=k.outputs[0]
bp=nn.new('ShaderNodeBump'); bp.inputs['Strength'].default_value=.32; bp.inputs['Distance'].default_value=.10; ll.new(h,bp.inputs['Height']); ll.new(bp.outputs[0],gl.inputs['Normal']); ll.new(bp.outputs[0],fr.inputs['Normal'])
ll.new(fr.outputs[0],mxs.inputs[0]); ll.new(tr.outputs[0],mxs.inputs[1]); ll.new(gl.outputs[0],mxs.inputs[2]); ll.new(mxs.outputs[0],o.inputs[0])
va=nn.new('ShaderNodeVolumeAbsorption'); va.inputs['Color'].default_value=(.03,.56,.62,1); va.inputs['Density'].default_value=1.0; ll.new(va.outputs[0],o.inputs['Volume'])
M['agua']=wm; b=B(); LL=85; b.box((0,0,-1.95),(2*LL,2*LL,1.92),'agua'); put(b.mesh('agua'))
# muelles y barcos
def muelle(p,k):
    a,b_=V(p,k),V(p,k+1); m=(a+b_)/2; x,y=xy(p); d=(m-Vector((x,y,m.z))).normalized(); b=B()
    for i in range(11): b.box((.02+i*.042,0,.03),(.034,.13,.012),'madera')
    for i in range(4):
        for s_ in(-1,1): b.cyl((.05+i*.13,s_*.06,-.4),.010,.010,.48 if i<3 else .54,'madera',8)
    b.box((.44,.06,.14),(.022,.022,.03),'ventana'); b.box((.20,-.03,.042),(.05,.045,.045),'madera',.3); b.cyl((.27,.03,.042),.022,.022,.05,'oxido',12)
    put(b.mesh('muelle'),(m.x-d.x*.06,m.y-d.y*.06,0),math.atan2(d.y,d.x),1.25); return m,d
for p,k in(((-1,-1),3),((1,-2),4),((2,-1),5),((-2,1),2)): muelle(p,k)
for c,x,y,rz,s in(('rojo',-2.05,-4.70,.62,2.0),('crema',3.75,-3.3,2.3,2.0),('azul',-4.55,-2.35,-.5,1.9),('teja',4.9,1.9,.9,1.9)): put(barco(c),(x,y,-.055),rz,s,rx=.05)
# islotes y rocas para la profundidad
random.seed(77)
for k,(ix,iy,ir) in enumerate(((-5.9,5.6,.85),(-2.4,7.6,.9),(4.3,5.7,1.05),(6.6,5.4,.7),(.6,9.6,1.2),(-8.6,8.2,1.3),(8.8,9.0,1.3),(-6.6,2.1,.35),(6.9,.9,.3))):
    n=70; v=[];f=[]
    zf=lambda x,y: -.12+.60*ir*((1-(math.hypot(x,y)/ir)**1.8+.30*fbm(x+ix,y+iy,1.8,4))*(1+.30*fbm(x+ix,y+iy,4,4)))
    for i in range(n+1):
        for j in range(n+1): x,y=(i/n*2-1)*ir*3,(j/n*2-1)*ir*3; v.append((x,y,zf(x,y)))
    f=[(i*(n+1)+j,(i+1)*(n+1)+j,(i+1)*(n+1)+j+1,i*(n+1)+j+1) for i in range(n) for j in range(n)]
    f=[q for q in f if all(math.hypot(v[c][0],v[c][1])<2.1*ir and v[c][2]>-.42 for c in q)]
    put(mesh('islote',v,f,'islote'),(ix,iy,0))
    for _ in range(int(42*ir)):
        x,y=random.uniform(-ir,ir),random.uniform(-ir,ir); z=zf(x,y)
        if .06<z<.42*ir+.1 and not(k==2 and math.hypot(x,y)<.34): put(AR[random.choice((0,1,2,2,3))],(ix+x,iy+y,z-.01),random.random()*6,random.uniform(1.,1.5))

b=B(); fx,fy_=4.3,5.7; fz=.42
for k in range(5): b.cyl((fx,fy_,fz+k*.17),.150-.014*k,.150-.014*(k+1),.17,'muro' if k%2==0 else 'rojo',24)
b.cyl((fx,fy_,fz-.35),.21,.17,.36,'piedra',20); b.cyl((fx,fy_,fz+.85),.115,.115,.025,'piedra',24); b.cyl((fx,fy_,fz+.875),.052,.052,.095,'ventana',16)
for k in range(8): q=k*math.pi/4; b.cyl((fx+.066*math.cos(q),fy_+.066*math.sin(q),fz+.875),.005,.005,.10,'cromo',6)
b.cyl((fx,fy_,fz+.97),.088,.004,.085,'rojo',20); put(b.mesh('faro'))
# ---------- niebla, luz, camara ----------
fg=bpy.data.materials.new('niebla'); fg.use_nodes=True; nn,ll=fg.node_tree.nodes,fg.node_tree.links; nn.clear(); o=nn.new('ShaderNodeOutputMaterial'); vs=nn.new('ShaderNodeVolumeScatter'); vs.inputs['Color'].default_value=(1,.90,.76,1); vs.inputs['Anisotropy'].default_value=.55
ge=nn.new('ShaderNodeNewGeometry'); sx=nn.new('ShaderNodeSeparateXYZ'); ll.new(ge.outputs['Position'],sx.inputs[0]); my=nn.new('ShaderNodeMapRange'); my.inputs[1].default_value=2.; my.inputs[2].default_value=13; my.inputs[3].default_value=.0; my.inputs[4].default_value=.30; ll.new(sx.outputs[1],my.inputs[0])
no=nn.new('ShaderNodeTexNoise'); no.inputs['Scale'].default_value=.7; ll.new(ge.outputs['Position'],no.inputs['Vector']); m1=nn.new('ShaderNodeMath'); m1.operation='MULTIPLY'; ll.new(my.outputs[0],m1.inputs[0]); ll.new(no.outputs[0],m1.inputs[1]); ad=nn.new('ShaderNodeMath'); ad.inputs[1].default_value=.004; ll.new(m1.outputs[0],ad.inputs[0]); ll.new(ad.outputs[0],vs.inputs['Density']); ll.new(vs.outputs[0],o.inputs['Volume'])
M['niebla']=fg; b=B(); b.box((0,20,-.02),(90,70,3.2),'niebla'); nb=put(b.mesh('niebla'))
w=bpy.data.worlds.new('w'); sc.world=w; w.use_nodes=True; nn,ll=w.node_tree.nodes,w.node_tree.links; bg=next(x for x in nn if x.type=='BACKGROUND'); tc=nn.new('ShaderNodeTexCoord'); sx=nn.new('ShaderNodeSeparateXYZ'); cr=nn.new('ShaderNodeValToRGB'); ll.new(tc.outputs['Generated'],sx.inputs[0]); ll.new(sx.outputs[2],cr.inputs[0])
E=cr.color_ramp.elements; E[0].color=(1.,.50,.20,1); E[1].color=(.05,.15,.40,1); E[1].position=.70; e=E.new(.10); e.color=(.95,.58,.36,1); e=E.new(.26); e.color=(.42,.42,.55,1); ll.new(cr.outputs[0],bg.inputs[0]); bg.inputs[1].default_value=.95
def luz(t,loc,to,e,c,size): 
    d=bpy.data.lights.new(t,t); d.energy=e; d.color=c
    if t=='SUN': d.angle=size
    else: d.size=size
    o=bpy.data.objects.new(t,d); o.location=loc; o.rotation_euler=(Vector(to)-Vector(loc)).to_track_quat('-Z','Y').to_euler(); col.objects.link(o); o.visible_glossy=(t=='SUN'); o.visible_volume_scatter=(t=='SUN'); o.visible_camera=False
luz('SUN',(-6,3.2,4.6),(0,0,0),6.4,(1,.80,.57),.05)       # sol bajo, sombras suaves
def haz(to,e,ang):
    d=bpy.data.lights.new('haz','SPOT'); d.energy=e; d.color=(1,.80,.50); d.spot_size=ang; d.spot_blend=.35; d.shadow_soft_size=.02
    o=bpy.data.objects.new('haz',d); v=Vector(to)-Vector((fx,fy_,fz+.93)); v.normalize(); o.location=Vector((fx,fy_,fz+.93))+v*.12; o.rotation_euler=v.to_track_quat('-Z','Y').to_euler(); col.objects.link(o)
haz((-8,7.6,.9),9000,.16); haz((14,3.2,1.6),9000,.16)
luz('AREA',(5,8,3.2),(0,0,0),700,(.55,.75,1),4)            # luz de borde fria
cd=bpy.data.cameras.new('c'); cd.lens=49; ca=bpy.data.objects.new('c',cd); ca.location=(.0,-12.2,9.6); tgt=Vector((0,.12,0)); ca.rotation_euler=(tgt-ca.location).to_track_quat('-Z','Y').to_euler(); col.objects.link(ca); sc.camera=ca
cd.dof.use_dof=True; cd.dof.focus_distance=(Vector((0,-1.5,0))-ca.location).length; cd.dof.aperture_fstop=1.1
if CAM=='cerca':
    ca.location=(-2.45,-7.25,1.05); tg=Vector((-.62,-2.4,.40)); ca.rotation_euler=(tg-ca.location).to_track_quat('-Z','Y').to_euler(); cd.lens=36; cd.dof.focus_distance=3.3; cd.dof.aperture_fstop=2.8
def cam(loc,to,lens,f):
    ca.location=loc; v=Vector(to)-ca.location; ca.rotation_euler=v.to_track_quat('-Z','Y').to_euler(); cd.lens=lens; cd.dof.focus_distance=v.length; cd.dof.aperture_fstop=f
if CAM=='mina': cam((-.30,.02,.62),(-.74,1.14,.14),50,9)
if CAM=='ladron': cam((-.30,-1.18,.52),(.06,-.20,.21),50,9)
sc.render.engine='CYCLES'; c=sc.cycles; c.device='CPU'; c.samples=S; c.use_adaptive_sampling=True; c.adaptive_threshold=.02; c.use_denoising=True; c.max_bounces=8; c.transparent_max_bounces=12; c.volume_bounces=0; c.caustics_reflective=False; c.caustics_refractive=False; c.sample_clamp_indirect=6
try: c.denoiser='OPENIMAGEDENOISE'
except Exception as x: print(x)
sc.render.resolution_x=W; sc.render.resolution_y=H; sc.render.filepath=OUT; sc.render.image_settings.file_format='PNG'
sc.view_settings.view_transform='AgX'; sc.view_settings.look='AgX - High Contrast'; sc.view_settings.exposure=1.0
import os
if os.environ.get('VT'): sc.view_settings.view_transform=os.environ['VT']; sc.view_settings.look='None'
if os.environ.get('FRANJA'):   # solo la franja inferior de un encuadre mas alto
    H2,ext,ov=map(int,os.environ['FRANJA'].split(',')); sc.render.resolution_y=H2; sc.render.use_border=True; sc.render.use_crop_to_border=False
    sc.render.border_min_x=0; sc.render.border_max_x=1; sc.render.border_min_y=0; sc.render.border_max_y=(ext+ov)/H2
if os.environ.get('ZONA'):     # solo un rectangulo (x0,y0,x1,y1) del encuadre alto
    H2,x0,y0,x1,y1=map(int,os.environ['ZONA'].split(',')); sc.render.resolution_y=H2; sc.render.use_border=True; sc.render.use_crop_to_border=False
    sc.render.border_min_x=x0/W; sc.render.border_max_x=x1/W; sc.render.border_min_y=1-y1/H2; sc.render.border_max_y=1-y0/H2
# pasada de profundidad + mascara de material, para dibujar la luz de borde (ver borde.py)
BORDE_MAT={k:.9 for k in('lana','muro','piedra','rojo','azul','crema','teja','vrojo','vazul','vcrema','vteja')}
BORDE_MAT.update({k:.50 for k in('hoja1','hoja2','hoja3')}); BORDE_MAT.update(monte=1.,negro=1.,madera=.45,tronco=.45,islote=.25)
def pasada_prof():
    wt=sc.world.node_tree
    for n in wt.nodes:
        if n.type=='BACKGROUND':
            for l in list(wt.links):
                if l.to_node==n: wt.links.remove(l)
            n.inputs['Color'].default_value=(1,0,0,1); n.inputs['Strength'].default_value=1
    for o in list(bpy.data.objects):
        if o.type=='LIGHT' or o.data and o.data.name.startswith('niebla'): o.hide_render=True
    for k,m in M.items():
        nt=m.node_tree; N=nt.nodes; L=nt.links; out=next(n for n in N if n.type=='OUTPUT_MATERIAL' and n.is_active_output)
        for l in list(L):
            if l.to_node==out: L.remove(l)
        em=N.new('ShaderNodeEmission'); L.new(em.outputs[0],out.inputs[0]); cam_=N.new('ShaderNodeCameraData'); q=N.new('ShaderNodeMath'); q.operation='DIVIDE'; q.inputs[1].default_value=60; q.use_clamp=True
        cc=N.new('ShaderNodeCombineColor'); L.new(cam_.outputs['View Z Depth'],q.inputs[0]); L.new(q.outputs[0],cc.inputs[0]); cc.inputs[1].default_value=BORDE_MAT.get(k,0); cc.inputs[2].default_value=0; L.new(cc.outputs[0],em.inputs[0])
    cd.dof.use_dof=False; c.samples=1; c.use_denoising=False; c.use_adaptive_sampling=False; c.max_bounces=0; c.pixel_filter_type='BOX'
    r=sc.render; r.image_settings.file_format='OPEN_EXR'; r.image_settings.color_depth='32'; r.filepath=OUT.replace('.png','.exr'); bpy.ops.render.render(write_still=True)
    import numpy as np; im=bpy.data.images.load(r.filepath); im.colorspace_settings.name='Non-Color'; p=np.empty(len(im.pixels),dtype=np.float32); im.pixels.foreach_get(p)
    p=p.reshape(im.size[1],im.size[0],4)[::-1]; np.savez_compressed(OUT.replace('.png','.npz'),z=(p[...,0]*60).astype('float32'),m=p[...,1].astype('float16')); print('profundidad',p[...,0].min()*60,p[...,0].max()*60,'mascara max',p[...,1].max())
if os.environ.get('PASO')=='prof': pasada_prof(); sys.exit() if 'sys' in globals() else os._exit(0)
import time; t=time.time()
def zona(H2,z,out):
    x0,y0,x1,y1=z; r=sc.render; r.resolution_y=H2; r.use_border=True; r.use_crop_to_border=False
    r.border_min_x=x0/W; r.border_max_x=x1/W; r.border_min_y=1-y1/H2; r.border_max_y=1-y0/H2; r.filepath=out; bpy.ops.render.render(write_still=True)
if os.environ.get('ZONAS'):    # varias zonas con una sola carga de la escena
    for i,z in enumerate(os.environ['ZONAS'].split(';')): zona(int(os.environ['H2']),tuple(map(int,z.split(','))),OUT.replace('.png',f'_{i}.png'))
elif os.environ.get('BORDE'):  # la misma zona con y sin la luz de borde
    for k in(0,1):
        for o in bpy.data.objects:
            if o.type=='LIGHT' and o.data.type=='AREA': o.hide_render=bool(k)
        zona(H,tuple(map(int,os.environ['BORDE'].split(','))),OUT.replace('.png',f'_{k}.png'))
elif os.environ.get('RIMS'):
    for e in os.environ['RIMS'].split(','):
        for o in bpy.data.objects:
            if o.type=='LIGHT' and o.data.type=='AREA': o.data.energy=float(e)
        sc.render.filepath=OUT.replace('.png',f'_{e}.png'); bpy.ops.render.render(write_still=True)
else: bpy.ops.render.render(write_still=True)
print('render s',time.time()-t)
