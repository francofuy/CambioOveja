import bpy, math, random, sys, numpy as np
from mathutils import Vector, noise, Matrix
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
NP=__import__('os').path.abspath('fuentes')+'/'   # los guiones se ejecutan desde esta carpeta
F=bpy.data.fonts.load(NP+'sansita/files/sansita-latin-900-normal.woff2'); FT=bpy.data.fonts.load(NP+'asap/files/asap-latin-600-normal.woff2')
