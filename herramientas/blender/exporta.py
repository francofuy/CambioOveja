# Modelos ligeros para el juego en tiempo real. Uso: exporta.py CARPETA [solo=nombre,nombre]
# Cada vertice: posicion int16x3, material uint8, brasa uint8, normal int8x3, oclusion uint8 (12 bytes)
import os, json, time
src=open('comun.py').read().replace('def mat(name,','def mat_(name,',1)
W='''
REG={}
def mat(name,c1,c2,scale=6,rough=(.6,.95),bump=.4,bscale=30,metal=0,emit=None,es=0,trans=0,sss=0,ao=True,c3=None,coat=0):
    REG[name]=dict(c1=c1,c2=c2,scale=scale,rough=rough,bump=bump,bscale=bscale,metal=metal,emit=emit or (0,0,0),es=es,trans=trans,sss=sss,coat=coat)
    return mat_(name,c1,c2,scale,rough,bump,bscale,metal,emit,es,trans,sss,ao,c3,coat)
'''
exec(src.replace('\nM={',W+'M={',1))
from mathutils.bvhtree import BVHTree
SAL=sys.argv[1]; SOLO=next((a[5:].split(',') for a in sys.argv if a.startswith('solo=')),None); t0=time.time()
def nm(k,*a_,**kw): M[k]=mat(k,*a_,**kw)
nm('oro',(.80,.50,.14),(.95,.68,.25),8,metal=1,rough=(.14,.42),bump=.25); nm('oscura',(.045,.022,.016),(.13,.065,.04),9,bump=.9,bscale=22,rough=(.35,.7),coat=.25)
nm('corte1',(.50,.30,.14),(.68,.45,.24),14,bump=.5); nm('corte2',(.33,.18,.08),(.46,.27,.13),14,bump=.5); nm('marfil',(.80,.70,.53),(.95,.87,.70),9,bump=.2,rough=(.3,.55),ao=False)
nm('ladrillo',(.33,.075,.028),(.62,.19,.075),8,bump=.8,bscale=26); nm('dado',(.78,.70,.56),(.95,.89,.76),7,bump=.25,rough=(.22,.42)); nm('equipo',(1,1,1),(.7,.7,.7),16,rough=(.3,.65),bump=.5,coat=.15); nm('vequipo',(1,1,1),(.75,.75,.75),22,trans=.55,ao=False,rough=(.7,.95))
nm('esmalteA',(.012,.10,.13),(.03,.24,.27),3,rough=(.08,.3),coat=.6,bump=.15); nm('esmalteB',(.12,.015,.05),(.27,.04,.11),3,rough=(.08,.3),coat=.6,bump=.15)
nm('marca',(1,1,1),(1,1,1),3,emit=(1,1,1),es=1,ao=False); nm('cuerda',(.30,.19,.09),(.50,.34,.18),30,bump=1,bscale=60)
# piezas en relieve compartidas con las cartas, con menos poligonos
cs=open('cartas.py').read(); exec(cs[cs.index('# ---------- geometria auxiliar'):cs.index('# ---------- marcos')])
elip_,cil_,tubo_=elip,cil,tubo; SUB=1
def elip(b,c,r,m,ang=0,sub=2,amp=0,fr=5,seed=0): elip_(b,c,r,m,ang,min(sub,SUB),amp,fr,seed)
def cil(b,p,q,r1,r2,m,n=12,tapas=True): cil_(b,p,q,r1,r2,m,min(n,10),tapas)
def tubo(b,pts,r,m,n=10,cierra=False): tubo_(b,pts[::2] if len(pts)>20 else pts,r,m,min(n,5),cierra)

import bmesh
T6=('bosque','pasto','trigal','cerro','monte','desierto')
# ---------- recogida, oclusion y empaquetado ----------
def recoge(objs):   # objetos -> P(t,3,3) N(t,3,3) mat(t)
    bpy.context.view_layer.update(); dg=bpy.context.evaluated_depsgraph_get(); PP,NN,MM=[],[],[]
    for o in objs:
        if o.type=='MESH' and not o.modifiers and not o.data.get('ok'):
            sheet=all(m and m.name in('vrojo','vazul','vcrema','vteja') for m in o.data.materials) if o.data.materials else False
            if not sheet:
                bm=bmesh.new(); bm.from_mesh(o.data); bmesh.ops.recalc_face_normals(bm,faces=bm.faces); bm.normal_update()
                if o.data.name.startswith(('islote',)+tuple(T6)):
                    if sum(f.normal.z*f.calc_area() for f in bm.faces)<0: bmesh.ops.reverse_faces(bm,faces=bm.faces)
                bm.to_mesh(o.data); bm.free()
            o.data['ok']=1
    bpy.context.view_layer.update(); dg=bpy.context.evaluated_depsgraph_get()
    for o in objs:
        e=o.evaluated_get(dg); me=e.to_mesh(); me.calc_loop_triangles(); n=len(me.loop_triangles)
        if not n: e.to_mesh_clear(); continue
        li=np.empty(n*3,int); me.loop_triangles.foreach_get('loops',li); vi=np.empty(n*3,int); me.loop_triangles.foreach_get('vertices',vi); mi=np.empty(n,int); me.loop_triangles.foreach_get('material_index',mi)
        co=np.empty(len(me.vertices)*3); me.vertices.foreach_get('co',co); cn=np.array([x.vector for x in me.corner_normals]); co=co.reshape(-1,3)
        W_=np.array(e.matrix_world); R=np.linalg.inv(W_[:3,:3]).T; p=co[vi]@W_[:3,:3].T+W_[:3,3]; q=cn[li]@R.T; q/=np.maximum(np.linalg.norm(q,axis=1,keepdims=True),1e-9)
        ms=[m.name if m else 'piedra' for m in me.materials] or ['piedra']; PP.append(p.reshape(-1,3,3)); NN.append(q.reshape(-1,3,3)); MM+=[ms[min(i,len(ms)-1)] for i in mi]; e.to_mesh_clear()
    return np.concatenate(PP),np.concatenate(NN),np.array(MM)
def bvh(P): return BVHTree.FromPolygons([tuple(x) for x in P.reshape(-1,3)],[(3*i,3*i+1,3*i+2) for i in range(len(P))])
G=math.pi*(3-math.sqrt(5))
def rayos(n): return [(math.sqrt((i+.5)/n)*math.cos(i*G),math.sqrt((i+.5)/n)*math.sin(i*G),math.sqrt(1-(i+.5)/n)) for i in range(n)]
MODS,BUF={},bytearray(); NMAT=[]; EMI=('ventana','brasa')
def suelta(nombre,objs,dist=.12,nr=36,suelo=None,extra=None,equipo=False,ref=None,ao_min=.0):
    P,N,Mt=recoge(objs)
    if equipo: Mt=np.array([{'rojo':'equipo','vrojo':'vequipo'}.get(m,m) for m in Mt])
    c=(P.reshape(-1,3).min(0)+P.reshape(-1,3).max(0))/2; s=float(np.abs(P.reshape(-1,3)-c).max())*1.0001
    for m in sorted(set(Mt)):
        if m not in NMAT: NMAT.append(m)
    q=np.round((P.reshape(-1,3)-c)/s*32767).astype(np.int32); n=np.round(N.reshape(-1,3)*127).astype(np.int32); mi=np.repeat([NMAT.index(m) for m in Mt],3)
    K=np.column_stack([q,n,mi]); U,ix=np.unique(K,axis=0,return_inverse=True); ix=ix.reshape(-1)
    orden=np.full(len(U),-1); k=0; tri=ix.reshape(-1,3); tri=tri[(tri[:,0]!=tri[:,1])&(tri[:,1]!=tri[:,2])&(tri[:,0]!=tri[:,2])]
    uu,pri=np.unique(tri.reshape(-1),return_index=True); ordn=uu[np.argsort(pri)]; orden[ordn]=np.arange(len(ordn)); U=U[ordn]; tri=orden[tri]
    pos=U[:,:3]/32767*s+c; nor=U[:,3:6]/127.; T=[P]
    if extra is not None: T.append(extra)
    if suelo is not None: L=3; T.append(np.array([[(-L,-L,suelo),(L,-L,suelo),(L,L,suelo)],[(-L,-L,suelo),(L,L,suelo),(-L,L,suelo)]],float))
    bv=bvh(np.concatenate(T)); D=rayos(nr); ao=np.zeros(len(U)); br=np.zeros(len(U)); em=[i for i,m in enumerate(Mt) if m in EMI]; foco=[]
    for i in em: a,b_,c_=[Vector(x) for x in P[i]]; x=(b_-a).cross(c_-a); A=x.length/2; (A>1e-8) and foco.append(((a+b_+c_)/3,x.normalized(),A*(2.2 if Mt[i]=='brasa' else 1)))
    if len(foco)>60: foco=[f for f in sorted(foco,key=lambda f:-f[2])][:60]
    for i in range(len(U)):
        nn_=Vector(nor[i]); nn_.normalize(); u=nn_.orthogonal().normalized(); w=nn_.cross(u); o=Vector(pos[i])+nn_*(dist*.02); h=0
        for x,y,z in D:
            r=bv.ray_cast(o,u*x+w*y+nn_*z,dist)
            if r[3] is not None: h+=1-(r[3]/dist)**1.0*.75
        ao[i]=1-h/nr
        for c_,ne,A in foco:
            v=c_-o; d=v.length
            if d<.9 and d>1e-4:
                v/=d; k=max(0,nn_.dot(v))*max(0,-ne.dot(v))*A/(d*d+.0008)
                if k>.002 and (lambda r:r[3] is None or r[3]>d-.012)(bv.ray_cast(o,v,d)): br[i]+=k
    ao=np.maximum(ao,ao_min); D_=np.zeros(len(U),dtype=[('p','<i2',3),('m','u1'),('b','u1'),('n','i1',3),('a','u1')]); D_['p']=U[:,:3]; D_['n']=U[:,3:6]; D_['m']=U[:,6]; D_['b']=np.clip(np.sqrt(br/1.2)*255,0,255); D_['a']=np.clip(ao*255,0,255)
    while len(BUF)%4: BUF.append(0)
    v0=len(BUF); BUF.extend(D_.tobytes()); g=len(U)>65535; i0=len(BUF); BUF.extend(tri.astype('<u4' if g else '<u2').tobytes())
    MODS[nombre]=dict(v=[v0,len(U)],i=[i0,int(tri.size),4 if g else 2],c=[round(float(x),5) for x in c],s=round(s,6)); print(f'{nombre:16s} {len(U):6d} v {len(tri):6d} t  ao {ao.mean():.2f}  brasa {br.max():.2f}  {time.time()-t0:.0f}s',flush=True)
def limpia():
    for o in list(col.objects): bpy.data.objects.remove(o)
def quiere(n): return SOLO is None or any(n.startswith(x) for x in SOLO)

# ---------- vegetacion y animales ----------
def conifera(seed,leaf,capas=4,m=8):
    b=B(); R=random.Random(seed); b.cyl((0,0,-.02),.012,.008,.08,'tronco',5)
    for k in range(capas):
        z=.045+k*.054; r=.078*(1-k/capas*.78); hh=.088; v=[(0,0,z+hh)]; q=2*m; g=R.random()
        for i in range(q): a=math.pi*i/m+g; rr2=r*(1 if i%2 else .70)*R.uniform(.9,1.12); v.append((rr2*math.cos(a),rr2*math.sin(a),z-(.014 if i%2 else 0)))
        v.append((0,0,z+.022)); b.add(v,[(0,1+i,1+(i+1)%q) for i in range(q)]+([(q+1,1+(i+1)%q,1+i) for i in range(q)] if k==0 else []),leaf)
    return b.mesh('conifera')
def roble_(seed,leaf):
    b=B(); random.seed(seed); b.cyl((0,0,-.02),.013,.009,.11,'tronco',5)
    for k in range(6): a=k*1.05+seed; b.blob((.035*math.cos(a)*(k>0),.035*math.sin(a)*(k>0),.115+.03*(k%3)),.047,leaf,amp=.55,fr=9,sub=2,seed=k+seed)
    return b.mesh('roble',True)
def oveja_():
    b=B(); R=random.Random(2)
    for k in range(13):
        w=1-2*(k+.5)/13; r=math.sqrt(1-w*w); a=k*G; b.blob((.034*r*math.cos(a)*1.25,.026*r*math.sin(a),.050+.022*w),.0175,'lana',(1,1,.95),amp=.3,fr=9,sub=1,seed=k)
    b.blob((.052,0,.064),.0155,'negro',(1.35,.85,1),amp=0,sub=1); b.blob((.043,0,.078),.013,'lana',(1,1.1,.8),amp=.2,sub=1)
    for s_ in(-1,1): b.blob((.045,s_*.017,.068),.007,'negro',(.7,1.6,.5),amp=0,sub=1)
    for x in(-.024,.024):
        for y in(-.014,.014): b.cyl((x,y,0),.0055,.0055,.032,'negro',5)
    return b.mesh('oveja',True)
def mata_(n=6,seed=5):
    b=B(); R=random.Random(seed)
    for i in range(n):
        a=R.random()*6.28; r=.006+R.random()*.014; x,y=r*math.cos(a),r*math.sin(a); h=R.uniform(.052,.074); dx,dy=R.uniform(-.014,.014),R.uniform(-.014,.014); g=R.random()*6; X,Y=math.cos(g)*.0022,math.sin(g)*.0022
        b.add([(x-X,y-Y,-.004),(x+X,y+Y,-.004),(x+dx,y+dy,h)],[(0,1,2)],'espiga'); q=.0060; c=(x+dx,y+dy,h+.003); L=.0135
        b.add([(c[0],c[1],c[2]+L)]+[(c[0]+q*math.cos(t),c[1]+q*math.sin(t),c[2]) for t in(g,g+2.094,g+4.189)]+[(c[0],c[1],c[2]-L)],[(0,1,2),(0,2,3),(0,3,1),(4,2,1),(4,3,2),(4,1,3)],'espiga')
    return b.mesh('mata')
VEG=dict(conifera_a=conifera(1,'hoja1'),conifera_b=conifera(2,'hoja1'),conifera_c=conifera(3,'hoja1',5,7),roble_a=roble_(4,'hoja2'),roble_b=roble_(5,'hoja3'),mata=mata_(),oveja=oveja_()); VN=list(VEG)
for k,me in VEG.items():
    if quiere(k): limpia(); put(me); suelta(k,list(col.objects),.045 if k!='mata' else .02,40,suelo=0)
TRI={k:recoge([put(me)])[0] for k,me in VEG.items()}
def coloca(L):   # triangulos de las instancias, para la oclusion del suelo
    R=[]
    for k,x,y,z,a,s in L: C,S=math.cos(a),math.sin(a); p=TRI[VN[k]]*s; R.append(np.stack([p[...,0]*C-p[...,1]*S+x,p[...,0]*S+p[...,1]*C+y,p[...,2]+z],-1))
    return np.concatenate(R) if R else np.zeros((0,3,3))
INST={}; ORILLA=[]
# ---------- losetas: 19 distintas, cada una con su relieve ----------
def losa(t,i,N):
    random.seed(1000+i*37+hash_(t)); ox,oy=i*7.31+hash_(t)*.13,i*4.77-hash_(t)*.21; fy=-.36; g=random.Random(i*5+hash_(t)); J=lambda a:g.uniform(-a,a)
    flat=lambda x,y: sst(.25,.43,math.hypot(x,y-fy))
    if t=='bosque': hf=lambda X,Y,x,y,d: .07+.07*fbm(X+ox,Y+oy,1.7)*flat(x,y); m='bosque'
    if t=='pasto': hf=lambda X,Y,x,y,d: .06+(.11*fbm(X+ox,Y+oy,1.1,3)+.05*math.sin((X+ox)*4+(Y+oy)*2))*flat(x,y); m='pasto'
    if t=='trigal': hf=lambda X,Y,x,y,d: .04+.035*fbm(X+ox,Y+oy,.9,2)*flat(x,y); m='trigo'
    if t=='cerro':
        a,b_=(-.18+J(.10),.22+J(.08)),(.32+J(.08),.05+J(.08)); m='cerro'
        def hf(X,Y,x,y,d): h=max(0,.36*math.exp(-((x-a[0])**2+(y-a[1])**2)*5)+.27*math.exp(-((x-b_[0])**2+(y-b_[1])**2)*9)+.05*fbm(X+ox,Y+oy,3)); q=h/.06; k=math.floor(q); return .03+(.06*(k+sst(.55,1,q-k))+.008*fbm(X+ox,Y+oy,9))*flat(x,y)
    if t=='monte':
        pk_=[(-.06+J(.10),.24+J(.06),1.0+J(.12),.80),(.40+J(.06),.12+J(.10),.62+J(.12),.48),(-.47+J(.05),.05+J(.12),.52+J(.12),.46)]; m='monte'
        def hf(X,Y,x,y,d): e=max(h*max(0,1-math.hypot(x-a,y-b_)/w)**1.25 for a,b_,h,w in pk_); r=abs(noise.fractal(Vector(((X+ox)*2.6,(Y+oy)*2.6,1)),.9,2.1,6)); return .03+max(0,e*(1.10-.75*r)+.05*fbm(X+ox,Y+oy,7,4)*min(1,e*4))*flat(x,y)
    if t=='desierto': hf=lambda X,Y,x,y,d: .05+.07*(1-abs(math.sin(X*4.2+1.1*fbm(X,Y,1.3,3)+Y*1.5)))**1.6; m='desierto'
    limpia(); o,hz=tile(t,hf,m,0,0,N=N); L=[]
    dentro_h=lambda x,y,m_:max(abs(x*math.cos(a)+y*math.sin(a)) for a in(0,math.pi/3,2*math.pi/3))<m_*.866
    def dentro(m_=.80,lim=.37):
        while True:
            x,y=random.uniform(-.8,.8),random.uniform(-.9,.9)
            if dentro_h(x,y,m_) and math.hypot(x,y-fy)>lim and not(abs(x)<.30 and y<fy+.10): return x,y
    if t=='bosque':
        pts=[]
        for _ in range(1200):
            x,y=dentro(.82)
            if all((x-a)**2+(y-b_)**2>.0078 for a,b_ in pts): pts.append((x,y))
            if len(pts)>=70: break
        for x,y in pts: k=random.choices(range(5),(4,4,4,1.6,1))[0]; L.append((k,x,y,hz(x,y)-.004,random.random()*6,random.uniform(.85,1.4)*(1 if y>fy else .72)))
        b=B()
        for x,y in((-.27,-.60),(.24,-.66),(-.05,-.74),(-.16,-.62),(.30,-.55)): z=hz(x,y); b.cyl((x,y,z-.02),.024,.020,.045,'tronco',8); b.cyl((x,y,z+.025),.018,.018,.003,'corte1',8)
        for k,(dy,dz) in enumerate(((0,0),(.036,0),(.018,.031))): b.cyl((.05,-.66+dy,hz(.1,-.65)+.012+dz),.018,.018,.13,'tronco',8,'x')
        put(b.mesh('claro'))
    if t=='pasto':
        pts=[]
        while len(pts)<7:
            x,y=dentro(.70)
            if all(math.hypot(x-a,y-b_)>.17 for a,b_ in pts): pts.append((x,y)); L.append((6,x,y,hz(x,y)-.002,random.random()*6,random.uniform(1.25,1.55)))
        for _ in range(4): x,y=dentro(.80); L.append((3,x,y,hz(x,y)-.003,random.random()*6,random.uniform(.85,1.2)))
        b=B(); a0=random.uniform(-.1,2.2)
        for k in range(11):
            a=a0+k*.16; x,y=.64*math.cos(a),.64*math.sin(a); z=hz(x,y); b.cyl((x,y,z-.02),.008,.007,.078,'madera',5)
            if k<10: x2,y2=.64*math.cos(a+.16),.64*math.sin(a+.16); z2=hz(x2,y2); [b.add([(x,y,z+h),(x2,y2,z2+h),(x2,y2,z2+h+.010),(x,y,z+h+.010)],[(0,1,2,3),(3,2,1,0)],'madera') for h in(.022,.042)]
        put(b.mesh('cerca'))
    if t=='trigal':
        dg_=random.uniform(-.35,.35); oy_=random.uniform(.02,.22)
        for ix in range(-13,14):
            for iy in range(-15,16):
                x,y=ix*.0615+.030+random.uniform(-.007,.007),iy*.0545+random.uniform(-.014,.014)
                if dentro_h(x,y,.74) and math.hypot(x,y-fy)>.285 and not(abs(x)<.19 and y<fy) and abs(y-oy_-dg_*x)>.045: L.append((5,x,y,hz(x,y)-.004,random.random()*6,random.uniform(1.15,1.6)))
        random.shuffle(L); b=B()
        for k in range(3): x=-.35+k*.3; y=oy_+dg_*x; b.cyl((x,y,hz(x,y)),.038,.030,.055,'espiga',9); b.cyl((x,y,hz(x,y)+.055),.036,.004,.045,'espiga',9)
        put(b.mesh('gavillas'))
    if t=='cerro':
        b=B(); x,y=.42+J(.04),-.12+J(.05); z=hz(x,y)
        b.cyl((x,y,z-.03),.088,.060,.11,'ladrillo',12); b.cyl((x,y,z+.08),.060,.030,.06,'ladrillo',12); b.cyl((x,y,z+.14),.030,.026,.045,'piedra',10); b.box((x-.052,y-.068,z-.002),(.044,.034,.048),'piedra',.62); b.box((x-.060,y-.079,z+.002),(.030,.024,.034),'brasa',.62)
        bx,by=-.44+J(.04),-.14+J(.05); z=hz(bx+.05,by)
        for k in range(24): b.box((bx+(k%4)*.050+(k//4%2)*.014,by+(k//12)*.034,z+(k//4%3)*.023-.004),(.045,.028,.020),'ladrillo')
        put(b.mesh('horno'))
    if t=='monte':
        b=B(); x,y=.26+J(.05),-.20+J(.03); z=hz(x,y-.05)
        for s_ in(-1,1): b.box((x+s_*.048,y-.02,z-.03),(.020,.024,.13),'madera')
        b.box((x,y-.02,z+.095),(.135,.030,.020),'madera'); b.box((x,y+.006,z-.02),(.084,.03,.115),'negro'); b.box((x+.048,y-.040,z+.055),(.016,.016,.024),'ventana')
        for s_ in(-1,1): b.box((x+s_*.016-.02,y-.10,z+.004),(.005,.15,.006),'cromo')
        b.box((x-.02,y-.13,z+.014),(.066,.050,.036),'oxido',.0,1.25)
        for k in range(12): b.blob((x-.13+random.uniform(-.05,.05),y-.07+random.uniform(-.06,.05),z+.004),random.uniform(.010,.022),'monte',amp=.5,sub=1,seed=k)
        for k in range(4): b.blob((x-.02+random.uniform(-.02,.02),y-.13+random.uniform(-.012,.012),z+.052),.013,'cromo',amp=.5,sub=1,seed=k)
        put(b.mesh('mina'))
        for _ in range(60):
            if len(L)>9: break
            x,y=dentro(.80)
            if hz(x,y)<.26: L.append((0,x,y,hz(x,y)-.004,random.random()*6,random.uniform(.6,.95)))
    if t=='desierto':
        b=B()
        for k in range(15): a=math.pi*k/14; b.blob((-.34+.18*math.cos(a),.27,hz(-.34,.27)+.02+.23*math.sin(a)),.050,'desierto',amp=.5,sub=1,seed=k)
        for x,y in((.44,.24),(-.52,-.20),(.36,-.46),(.10,.56)):
            z=hz(x,y); b.cyl((x,y,z-.02),.018,.016,.14,'hoja1',8); b.blob((x,y,z+.12),.0165,'hoja1',amp=0,sub=1); b.cyl((x,y,z+.05),.010,.010,.042,'hoja1',6,'x'); b.cyl((x+.042,y,z+.046),.011,.010,.052,'hoja1',6)
        for k in range(9): a=random.random()*6.3; r=random.uniform(.45,.72); x,y=r*math.cos(a)*.95,r*math.sin(a)*.95; dentro_h(x,y,.8) and b.blob((x,y,hz(x,y)),random.uniform(.012,.03),'piedra',(1,1,.7),amp=.5,sub=1,seed=k)
        put(b.mesh('ruinas',True))
    n=f'losa_{t}_{i}'; INST[n]=L; MODS_alt[n]=round(hz(0,fy),4)
    if quiere(n):
        suelta(n,list(col.objects),.30,34,extra=coloca(L)); MODS[n]['ficha']=round(max([hz(0,fy)]+[hz(.21*math.cos(a_*math.pi/6),fy+.21*math.sin(a_*math.pi/6)) for a_ in range(12)]),4); MODS[n]['centro']=round(hz(0,.0),4)
def hash_(t): return sum(ord(c)*(k+1) for k,c in enumerate(t))%97
MODS_alt={}
for t,n,N in(('bosque',4,16),('pasto',4,18),('trigal',4,16),('cerro',3,28),('monte',3,34),('desierto',1,26)):
    for i in range(n):
        if quiere(f'losa_{t}_{i}') : losa(t,i,N)
# ---------- piezas ----------
def camino_l(c):   # calzada de losas con bordillo del color de cada jugador
    b=B(); R=random.Random(3); b.box((0,0,-.02),(.62,.100,.032),'tierra')
    for j in range(4):
        x=-.295+(j%2)*.014
        while x<.275: w=R.uniform(.026,.040); b.box((x+w/2,-.0315+j*.021,.010),(w,.0185,R.uniform(.006,.012)),'adoquin',R.uniform(-.05,.05),.80); x+=w+.002
    for j in(-1,1):
        for k in range(4): b.box((-.2325+k*.155,j*.053,-.006),(.150,.019,.034),c,0,.93)
    return b.mesh('camino')
def poblado_l(c):
    b=B(); b.box((0,0,-.02),(.195,.140,.045),'piedra'); b.box((0,0,.02),(.165,.112,.075),'muro')
    b.add([(-.0825,-.056,.095),(-.0825,.056,.095),(-.0825,0,.165),(.0825,-.056,.095),(.0825,.056,.095),(.0825,0,.165)],[(0,2,1),(3,4,5)],'muro')
    for s_ in(-1,1):   # tejas en tres hileras
        for k in range(3): y0=s_*(.079-k*.0265); z0=.078+k*.0285; b.add([(-.100,y0,z0),(.100,y0,z0),(.100,y0-s_*.030,z0+.030),(-.100,y0-s_*.030,z0+.030),(-.100,y0,z0+.016),(.100,y0,z0+.016),(.100,y0-s_*.030,z0+.040),(-.100,y0-s_*.030,z0+.040)],[(4,5,6,7) if s_<0 else (7,6,5,4),(0,1,5,4) if s_<0 else (4,5,1,0),(0,4,7,3) if s_<0 else (3,7,4,0),(1,2,6,5) if s_<0 else (5,6,2,1),(3,2,1,0) if s_<0 else (0,1,2,3)],c)
    b.box((0,0,.171),(.206,.018,.014),c); b.box((.045,.030,.11),(.028,.028,.090),'piedra'); b.box((.045,.030,.197),(.018,.018,.006),'brasa')
    for x in(-.08,0,.08): b.box((x,-.0575,.02),(.010,.007,.075),'madera')
    b.box((-.04,-.058,.045),(.034,.006,.034),'ventana'); b.box((.04,-.058,.02),(.034,.006,.058),'madera'); b.box((.0845,0,.05),(.006,.034,.034),'ventana'); b.box((-.0845,0,.05),(.006,.034,.034),'ventana'); b.box((0,.058,.045),(.034,.006,.034),'ventana')
    return b.mesh('poblado')
def ciudad_l(c):
    b=B(); b.box((0,0,-.02),(.33,.20,.05),'piedra'); b.box((.045,0,.03),(.19,.125,.12),'muro'); b.add([(.14,-.0625,.15),(.14,.0625,.15),(.14,0,.235)],[(0,1,2)],'muro')
    for s_ in(-1,1):
        for k in range(3): y0=s_*(.086-k*.0288); z0=.130+k*.0320; b.add([(-.055,y0,z0),(.158,y0,z0),(.158,y0-s_*.032,z0+.034),(-.055,y0-s_*.032,z0+.034),(-.055,y0,z0+.016),(.158,y0,z0+.016),(.158,y0-s_*.032,z0+.045),(-.055,y0-s_*.032,z0+.045)],[(4,5,6,7) if s_<0 else (7,6,5,4),(0,1,5,4) if s_<0 else (4,5,1,0),(1,2,6,5) if s_<0 else (5,6,2,1),(3,2,1,0) if s_<0 else (0,1,2,3)],c)
    b.box((.052,0,.236),(.218,.020,.014),c); b.cyl((-.085,0,0),.064,.056,.24,'piedra',14); b.cyl((-.085,0,.24),.070,.070,.022,'piedra',14); b.cyl((-.085,0,.262),.072,.002,.13,c,14); b.cyl((-.085,0,.38),.003,.003,.11,'cromo',5)
    for x in(-.01,.05,.11): b.box((x,-.064,.075),(.028,.006,.044),'ventana'); b.box((x,.064,.075),(.028,.006,.044),'ventana')
    b.box((.142,0,.06),(.006,.040,.060),'madera'); b.box((.142,0,.165),(.006,.022,.026),'ventana')
    for a in(-1.9,-.6,1.2,2.6): b.box((-.085+.060*math.cos(a),.060*math.sin(a),.16),(.022,.022,.038),'ventana',a)
    n=6; v=[]
    for i in range(n+1): x=-.085+.018*i; w=.012*math.sin(i*1.3)*i/n; v+=[(x,w,.488),(x,w,.438+.0035*i)]
    b.add(v,[(2*i,2*i+2,2*i+3,2*i+1) for i in range(n)],'v'+c); return b.mesh('ciudad')
nm('capa',(.13,.030,.30),(.235,.065,.47),10,bump=.45,bscale=46,rough=(.55,.9),emit=(.30,.06,.80),es=.045); nm('capa2',(.36,.13,.62),(.52,.23,.80),10,bump=.45,bscale=46,rough=(.55,.9),emit=(.45,.16,1.),es=.24); nm('panuelo',(.86,.50,.05),(.98,.68,.12),14,bump=.5,bscale=50,rough=(.55,.9)); nm('cara',(.86,.60,.42),(.95,.74,.55),7,bump=.15,rough=(.4,.65),sss=.2,emit=(1.,.50,.24),es=.05); nm('blanco',(.93,.90,.82),(1,.98,.93),6,bump=.05,rough=(.2,.4),ao=False,emit=(1.,.80,.36),es=.62)
def ladron_l():   # bandido encapuchado: cabeza grande vuelta hacia arriba, para que la cara se vea desde la cámara alta de la mesa
    b=B(); torno(b,[(.001,0),(.088,0),(.092,.006),(.088,.015),(.080,.018)],(0,0,0),'oro',28); torno(b,[(.082,.017),(.001,.020)],(0,0,0),'oscura',28)
    for s_ in(-1,1): elip_(b,(s_*.026,-.052,.028),(.018,.028,.014),'oscura',0,2)
    n=28   # capa con pliegues
    def pliegue(P,m,k=7,a_=.07):
        v=[]
        for r,z,q in P:
            for i in range(n): t=2*math.pi*i/n; R_=r*(1+a_*q*math.cos(k*t+.6)); v.append((R_*math.cos(t),R_*math.sin(t)*.94,z))
        b.add(v,[(j*n+i,j*n+(i+1)%n,(j+1)*n+(i+1)%n,(j+1)*n+i) for j in range(len(P)-1) for i in range(n)],m)
    pliegue([(.060,.030,1),(.074,.024,1),(.076,.036,1),(.066,.075,.8),(.055,.115,.5),(.044,.150,.2)],'capa'); pliegue([(.0745,.0225,1),(.0785,.026,1),(.0778,.034,1),(.0745,.0375,1)],'oro')
    pliegue([(.050,.116,.8),(.066,.112,.8),(.066,.120,.8),(.057,.142,.4),(.040,.164,0)],'capa2',6,.09)
    torno(b,[(.034,.150),(.050,.152),(.055,.162),(.050,.173),(.034,.176)],(0,-.003,0),'panuelo',20); elip_(b,(.030,-.050,.156),(.013,.011,.013),'panuelo',0,1); cil_(b,(.032,-.052,.152),(.040,-.068,.118),.010,.019,'panuelo',6); cil_(b,(.030,-.052,.152),(.020,-.069,.122),.009,.016,'panuelo',6)
    C=Vector((0,-.004,.222)); E0=math.radians(24)
    def en(az,el,r):   # punto de la cabeza: giro y altura respecto a la mirada
        x,y,z=math.sin(az)*math.cos(el),-math.cos(az)*math.cos(el),math.sin(el); return C+Vector((x,y*math.cos(E0)+z*math.sin(E0),z*math.cos(E0)-y*math.sin(E0)))*r
    def sobre(P,Q,m,sub=2):   # elipsoide apoyado en la cabeza: P=(az,el,r) y radios (ancho, hondo, alto)
        c=en(*P); f=(c-C).normalized(); u=Vector((0,0,1)).cross(f).normalized(); w=f.cross(u); k0=len(b.v); elip_(b,(0,0,0),(1,1,1),m,0,sub); b.v[k0:]=[tuple(c+u*x*Q[0]+f*y*Q[1]+w*z*Q[2]) for x,y,z in b.v[k0:]]
    elip_(b,tuple(C),(.055,.052,.052),'cara',0,3)
    # capucha: casquete que deja la cara al aire, con ribete y punta caída hacia atrás
    m_=24; an=[.98,1.0,1.18,1.45,1.8,2.2,2.6,3.0]; v=[]
    for k,q in enumerate(an):
        for i in range(m_):
            t=2*math.pi*i/m_; r=.0665 if k else .056; z_=math.cos(q); s=math.sin(q); el=math.asin(max(-1,min(1,s*math.sin(t)))); az=math.atan2(s*math.cos(t),z_); p=en(az,el,r); h=(k/7)**2; v.append((p.x*(1-.10*h),p.y+.020*h,p.z+.012*h))
    b.add(v,[(j*m_+(i+1)%m_,j*m_+i,(j+1)*m_+i,(j+1)*m_+(i+1)%m_) for j in range(len(an)-1) for i in range(m_)]+[tuple(range((len(an)-1)*m_,len(an)*m_))],'capa')
    tubo_(b,[tuple(en(math.atan2(math.sin(1.0)*math.cos(t),math.cos(1.0)),math.asin(math.sin(1.0)*math.sin(t)),.0655)) for t in[2*math.pi*i/26 for i in range(26)]],.0062,'capa2',7,True)
    v=[]; Q=[Vector(q) for q in((0,.030,.236),(0,.062,.296),(0,.120,.280),(.012,.118,.212))]; m2=18; k2=12   # punta de la capucha: curva que cae hacia atrás
    for i in range(k2+1):
        t=i/k2; p=Q[0]*(1-t)**3+Q[1]*3*t*(1-t)**2+Q[2]*3*t*t*(1-t)+Q[3]*t**3; d=((Q[1]-Q[0])*(1-t)**2+(Q[2]-Q[1])*2*t*(1-t)+(Q[3]-Q[2])*t*t).normalized(); u=Vector((1,0,0)); w=d.cross(u).normalized(); r=.048*(1-t)**.85+.0035; v+=[tuple(p+(u*math.cos(2*math.pi*q/m2)+w*math.sin(2*math.pi*q/m2))*r) for q in range(m2)]
    b.add(v,[(i*m2+q,i*m2+(q+1)%m2,(i+1)*m2+(q+1)%m2,(i+1)*m2+q) for i in range(k2) for q in range(m2)]+[tuple(range(k2*m2,(k2+1)*m2))],'capa')
    # antifaz: banda ceñida a la cabeza que se estrecha hacia las sienes; ojos sesgados, nariz y media sonrisa
    v=[]; NA,NE=22,6
    for r in(.0560,.0585):
        for i in range(NA+1):
            a=-1.12+2.24*i/NA; h=.255*(1-.35*(abs(a)/1.12)**2)-.085*math.exp(-(a/.13)**2); m0=.17+.10*(abs(a)/1.12)
            for e in range(NE+1): q=2*e/NE-1; v.append(tuple(en(a,m0+h*q-(.035*math.exp(-(a/.15)**2)*(q<0)),r-(.0022 if r>.057 and abs(q)==1 else 0))))
    f=[]; T=(NA+1)*(NE+1); W=NE+1
    for i in range(NA):
        for e in range(NE): f.append((T+i*W+e,T+(i+1)*W+e,T+(i+1)*W+e+1,T+i*W+e+1))
        f+=[(i*W,(i+1)*W,T+(i+1)*W,T+i*W),(i*W+NE,T+i*W+NE,T+(i+1)*W+NE,(i+1)*W+NE)]
    b.add(v,f,'negro')
    for s_ in(-1,1):
        O=[(.21,.05),(.33,.03),(.48,.07),(.62,.20),(.66,.30),(.50,.285),(.34,.215),(.22,.13)]; c=(.42,.16); k=len(O)
        v=[tuple(en(s_*x,y,.0582)) for x,y in O]+[tuple(en(s_*(c[0]+(x-c[0])*.86),c[1]+(y-c[1])*.86,.0606)) for x,y in O]; b.add(v,[(q,(q+1)%k,k+(q+1)%k,k+q) for q in range(k)]+[tuple(range(k,2*k))],'blanco')
        sobre((s_*.36,.125,.0603),(.0052,.0022,.0062),'num')
    sobre((0,-.10,.0570),(.0095,.0105,.0085),'cara'); tubo_(b,[tuple(en(x,-.50+.60*(x+.10)**2+.16*x,.0545)) for x in(-.34,-.22,-.10,.02,.14,.26,.40)],.0032,'num',6)
    # saco al hombro con monedas
    S_=(-.088,.002,.108); elip_(b,S_,(.054,.050,.056),'cuerda',0,3,.16,5,3); cil_(b,(-.080,.002,.152),(-.072,-.002,.172),.020,.013,'cuerda',12); torno(b,[(.012,.168),(.027,.184),(.021,.187),(.001,.178)],(-.071,-.003,0),'cuerda',14); tubo_(b,[(-.073+.018*math.cos(t),-.001+.018*math.sin(t),.169) for t in[2*math.pi*i/14 for i in range(14)]],.0042,'panuelo',6,True)
    for x,y,z,g in((-.076,-.012,.185,.3),(-.062,.000,.187,-.4),(-.074,.008,.189,.1)): cil_(b,(x,y,z),(x+.004*g,y-.004,z+.004),.0115,.0115,'oro',12)
    cil_(b,(-.094,-.044,.112),(-.095,-.0485,.114),.021,.021,'oro',14)
    cil_(b,(-.044,-.026,.132),(-.068,-.026,.158),.014,.011,'capa2',9); elip_(b,(-.070,-.024,.163),(.012,.012,.012),'oscura',0,2)
    # farol en alto con la otra mano: alumbra la cara y el suelo
    cil_(b,(.046,-.016,.136),(.076,-.046,.150),.016,.013,'capa2',9); cil_(b,(.076,-.046,.150),(.098,-.066,.192),.013,.010,'capa2',9); elip_(b,(.100,-.068,.200),(.013,.013,.013),'oscura',0,2); farol_(b,(.104,-.074,.142),.32)
    me=b.mesh('ladron',True); me.set_sharp_from_angle(angle=math.radians(48)); return me
def numero(s,x,y,z,tam,m,rx=0,ex=.006,f=None,res=3):
    cu=bpy.data.curves.new('n','FONT'); cu.body=s; cu.size=tam; cu.align_x='CENTER'; cu.align_y='CENTER'; cu.extrude=ex; cu.resolution_u=res; cu.bevel_depth=.0022; cu.bevel_resolution=0; cu.font=f or F; cu.materials.append(M[m]); o=bpy.data.objects.new('n',cu); o.location=(x,y,z); o.rotation_euler=(rx,0,0); col.objects.link(o); return o
def ficha_l(n):
    r=n in(6,8); m='numr' if r else 'num'; b=B(); torno(b,[(.001,.022),(.118,.022),(.126,.019),(.128,.012)],(0,0,0),'ficha',36); torno(b,[(.126,.015),(.131,.022),(.141,.022),(.147,.014),(.147,-.012)],(0,0,0),'oro' if r else 'madera',36); pp=6-abs(7-n)
    b2=B(); [b2.cyl(((i-(pp-1)/2)*.0245,-.083,.020),.0080,.0080,.005,m,8) for i in range(pp)]; put(b.mesh('ficha',True)); put(b2.mesh('p')); numero(str(n),0,.013,.024,.190,m)
if quiere('camino'): limpia(); put(camino_l('rojo')); suelta('camino',list(col.objects),.05,40,equipo=True)
if quiere('poblado'): limpia(); put(poblado_l('rojo')); suelta('poblado',list(col.objects),.10,48,suelo=0,equipo=True)
if quiere('ciudad'): limpia(); put(ciudad_l('rojo')); suelta('ciudad',list(col.objects),.12,48,suelo=0,equipo=True)
if quiere('ladron'): limpia(); put(ladron_l()); suelta('ladron',list(col.objects),.08,48,suelo=0)
for n in(2,3,4,5,6,8,9,10,11,12):
    if quiere('ficha'): limpia(); ficha_l(n); suelta(f'ficha_{n}',list(col.objects),.03,32,suelo=0)
if quiere('barco'):
    limpia(); o=put(barco('rojo')); mo=o.modifiers.new('d','DECIMATE'); mo.ratio=.62; suelta('barco',[o],.08,40,equipo=True)
def muelle_l():   # plataforma con dos pasarelas: marca los dos cruces que usan el puerto
    b=B(); PX,PY=.27,.55
    for s_ in(-1,1):
        a,c=Vector((s_*.47,.05,.05)),Vector((s_*.16,PY-.13,.05)); d=(c-a); L=d.length; an=math.atan2(d.y,d.x); n=9
        for i in range(n): q=a+d*(i+.5)/n; b.box((q.x,q.y,.046),(L/n*.82,.105,.012),'madera',an)
        for q in(.30,.80):
            for w in(-1,1): p=a+d*q; b.cyl((p.x-w*.046*math.sin(an),p.y+w*.046*math.cos(an),-.35),.011,.011,.42,'madera',6)
    for i in range(12): b.box((-PX+.0245+i*.049,PY,.050),(.041,.30,.013),'madera',(i%3-1)*.012)
    for x in(-.25,.25):
        for y in(-.13,.13): b.cyl((x,PY+y,-.35),.014,.014,.47 if y>0 else .44,'madera',7)
    b.cyl((-.19,PY-.06,.062),.036,.036,.075,'oxido',10); b.cyl((-.19,PY-.06,.137),.030,.030,.003,'madera',10); b.box((.19,PY+.07,.062),(.075,.065,.065),'madera',.3); b.box((.175,PY-.05,.062),(.055,.055,.05),'muro',-.2); farol_(b,(.25,PY+.13,.155),.30)
    return b.mesh('muelle')
if quiere('muelle'): limpia(); put(muelle_l()); suelta('muelle',list(col.objects),.10,40)
def cartel(ic,txt):   # letrero en relieve; mira hacia -y y se inclina hacia arriba
    limpia(); w=.70 if ic else .46; h=.32; b=B(); P=rr(0,w,h,.10,4,0,0); lazos(b,[(P,.035),(P,-.020),(esc(P,.95),-.036),(rr(.030,w,h,.10,4,0,0),-.036),(rr(.036,w,h,.10,4,0,0),-.018)],'oro' if not ic else 'cromo'); lazos(b,[(rr(.032,w,h,.10,4,0,0),0),(rr(.034,w,h,.10,4,0,0),-.018)],'oscura',True); lazos(b,[(P[::-1],.035)],'oscura',True)
    q=[put(b.mesh('tabla'))]; x=.145 if ic else 0; q.append(numero(txt,x,0,0,.245,'marfil')); q[1].rotation_euler=(math.pi/2,0,0); q[1].location=(x,-.026,-.004)
    if ic: b=B(); ICON[ic](b,(-.205,-.060,.005),.44); q.append(put(b.mesh('icono',ic in('lana','trigo'))))
    e=bpy.data.objects.new('eje',None); col.objects.link(e); e.location=(0,0,.36); e.rotation_euler=(-.62,0,0)
    for o in q: o.parent=e
    b=B(); b.cyl((0,.045,0),.017,.015,.36,'madera',7); q.append(put(b.mesh('poste'))); return q
for ic,txt in((None,'3:1'),('madera','2:1'),('lana','2:1'),('trigo','2:1'),('arcilla','2:1'),('mineral','2:1')):
    if quiere('cartel'): suelta('cartel_'+(ic or 'todo'),cartel(ic,txt),.06,36)
def dado_l():
    limpia(); b=B(); b.box((0,0,-.5),(1,1,1),'dado'); o=put(b.mesh('dado')); k=o.modifiers.new('b','BEVEL'); k.width=.13; k.segments=3; o.data.polygons.foreach_set('use_smooth',[True]*len(o.data.polygons)); q=[o]
    caras={1:((0,0,1),(1,0,0),(0,1,0)),6:((0,0,-1),(1,0,0),(0,-1,0)),2:((0,-1,0),(1,0,0),(0,0,1)),5:((0,1,0),(-1,0,0),(0,0,1)),3:((1,0,0),(0,1,0),(0,0,1)),4:((-1,0,0),(0,-1,0),(0,0,1))}
    U={1:[(0,0)],2:[(-1,1),(1,-1)],3:[(-1,1),(0,0),(1,-1)],4:[(-1,1),(1,1),(-1,-1),(1,-1)],5:[(-1,1),(1,1),(0,0),(-1,-1),(1,-1)],6:[(-1,1),(-1,0),(-1,-1),(1,1),(1,0),(1,-1)]}; b=B()
    for n,(z,x,y) in caras.items():
        z,x,y=Vector(z),Vector(x),Vector(y)
        for u,v in U[n]: c=z*.5035+x*u*.235+y*v*.235; r=.150 if n==1 else .102; m='numr' if n==1 else 'num'; K=[c+(x*math.cos(t)+y*math.sin(t))*r for t in[2*math.pi*i/12 for i in range(12)]]; b.add([c+z*.004]+K,[(0,i+1,(i+1)%12+1) for i in range(12)],m)
    q.append(put(b.mesh('puntos'))); return q
if quiere('dado'): suelta('dado',dado_l(),.25,40,suelo=-.5,ao_min=.35)
if quiere('balsa'):   # los dados caen detrás y el mazo de desarrollo va delante, en su bandeja
    limpia(); b=B(); R0=.80; n=13; g_=random.Random(3)
    for i in range(n): x=-R0+(i+.5)*2*R0/n; L_=2*math.sqrt(max(.02,R0*R0-x*x))*.97; b.box((x,0,.020+g_.uniform(-.003,.003)),(2*R0/n*.93,L_,.030),'madera')
    for y in(-.42,.42): b.box((0,y,-.012),(1.38,.08,.030),'tronco')
    tubo_(b,[(R0*.985*math.cos(2*math.pi*i/40),R0*.985*math.sin(2*math.pi*i/40),.066) for i in range(40)],.036,'cuerda',7,True)
    for k in range(6): a=.52+k*math.pi/3; b.cyl((.90*math.cos(a),.90*math.sin(a),-.12),.080,.080,.20,'oxido',10); b.cyl((.90*math.cos(a),.90*math.sin(a),.080),.066,.066,.003,'madera',10)
    w_,h_,cy=.47,.64,-.31; b.box((0,cy,.048),(w_,h_,.010),'oscura')
    for s_ in(-1,1): b.box((s_*(w_/2+.012),cy,.044),(.026,h_+.050,.042),'oscura'); b.box((0,cy+s_*(h_/2+.012),.044),(w_,.026,.042),'oscura')
    for sx in(-1,1):
        for sy in(-1,1): b.box((sx*(w_/2+.008),cy+sy*(h_/2+.008),.043),(.050,.050,.050),'oro',0,.9)
    put(b.mesh('balsa')); suelta('balsa',list(col.objects),.10,40)
# marcas para elegir sitio
if quiere('marca'):
    limpia(); b=B(); torno(b,[(.118,0),(.118,.020),(.150,.020),(.150,0)],(0,0,0),'marca',28); put(b.mesh('m')); suelta('marca_cruce',list(col.objects),.01,4)
    limpia(); b=B(); P=rr(0,.60,.15,.075,6,0,0); I=rr(.028,.60,.15,.075,6,0,0); n=len(P); b.add([(p[0],p[1],.0) for p in P]+[(p[0],p[1],.018) for p in P]+[(p[0],p[1],.018) for p in I]+[(p[0],p[1],.0) for p in I],[(k*n+i,k*n+(i+1)%n,(k+1)*n+(i+1)%n,(k+1)*n+i) for k in range(3) for i in range(n)],'marca'); put(b.mesh('m')); suelta('marca_borde',list(col.objects),.01,4)
    limpia(); b=B(); r0,r1=.86,.90; b.add([(r*math.cos(math.radians(30+60*k)),r*math.sin(math.radians(30+60*k)),z) for r,z in((r0,0),(r0,.02),(r1,.02),(r1,0)) for k in range(6)],[(j*6+i,j*6+(i+1)%6,(j+1)*6+(i+1)%6,(j+1)*6+i) for j in range(3) for i in range(6)],'marca'); put(b.mesh('m')); suelta('marca_losa',list(col.objects),.01,4)
# ---------- islotes y faro ----------
ISL=((-5.9,5.6,.85),(-2.4,7.6,.9),(4.3,5.7,1.05),(6.8,4.6,.7),(.6,9.6,1.2),(-8.6,8.2,1.3),(8.8,9.0,1.3),(-7.4,1.2,.42),(7.6,-.6,.36),(-8.8,-3.4,.6),(9.2,-4.6,.7),(-5.8,-7.4,.45),(6.4,-7.6,.5),(0.2,-10.4,.6)); FA=(4.3,5.7,.42)
random.seed(77)
for k,(ix,iy,ir) in enumerate(ISL):
    limpia(); L=[]; n=22; zf=lambda x,y: -.12+.60*ir*((1-(math.hypot(x,y)/ir)**1.8+.30*fbm(x+ix,y+iy,1.8,4))*(1+.30*fbm(x+ix,y+iy,4,4))); v=[]; R0=ir*1.55
    for i in range(n+1):
        for j in range(n+1): x,y=(i/n*2-1)*R0,(j/n*2-1)*R0; v.append((x,y,max(zf(x,y),-.45)))
    f=[(i*(n+1)+j,(i+1)*(n+1)+j,(i+1)*(n+1)+j+1,i*(n+1)+j+1) for i in range(n) for j in range(n)]; f=[q for q in f if max(v[c][2] for c in q)>-.20]; put(mesh('islote',v,f,'islote'),(ix,iy,0))
    for _ in range(int(40*ir)):
        x,y=random.uniform(-ir,ir),random.uniform(-ir,ir); z=zf(x,y)
        if .06<z<.42*ir+.1 and not(k==2 and math.hypot(x,y)<.34): L.append((random.choice((0,1,2,2,3)),ix+x,iy+y,z-.012,random.random()*6,random.uniform(1.,1.5)))
    P_=[]   # orilla exacta, en polares (para la espuma)
    for a in range(48):
        r=ir*1.5; c_,s_=math.cos(a*math.pi/24),math.sin(a*math.pi/24)
        while r>0 and zf(r*c_,r*s_)<-.03: r-=ir*.01
        P_.append(round(r,3))
    ORILLA.append(P_); INST[f'islote_{k}']=L
    if quiere('islote'): suelta(f'islote_{k}',list(col.objects),.35,30,extra=coloca(L))
if quiere('faro'):
    limpia(); b=B(); fz=0
    for k in range(5): b.cyl((0,0,fz+k*.17),.150-.014*k,.150-.014*(k+1),.17,'muro' if k%2==0 else 'rojo',18)
    b.cyl((0,0,fz-.35),.21,.17,.36,'piedra',14); b.cyl((0,0,fz+.85),.115,.115,.025,'piedra',18); b.cyl((0,0,fz+.875),.052,.052,.095,'ventana',12)
    for k in range(8): q=k*math.pi/4; b.cyl((.066*math.cos(q),.066*math.sin(q),fz+.875),.005,.005,.10,'cromo',4)
    b.cyl((0,0,fz+.97),.088,.004,.085,'rojo',14)
    for z,a in((.05,-1.57),(.40,-1.0),(.66,-2.1)): r=.150-.014*(z/.17)+.002; b.box((r*math.cos(a),r*math.sin(a),z),(.012,.036,.055 if z>.1 else .10),'ventana' if z>.1 else 'madera',a)
    put(b.mesh('faro')); suelta('faro',list(col.objects),.12,40)
# ---------- islas con las fichas de cada cual ----------
# Orilla: rectángulo redondeado con una onda. La misma fórmula está en js/escena.js, que la usa para el agua somera y la espuma
ISLA={'rival':(1.74,1.10,.72,1.3),'mia':(2.36,.98,.62,4.1)}   # medio ancho, medio fondo, radio de las esquinas, desfase de la onda
def onda(x,y,f): return .050*math.sin(2.3*x+1.7*y+f)+.035*math.sin(4.1*x-2.6*y+2*f)+.040*math.sin(3.3*y+1.3*f)
def contorno_rr(a,b,r,n):   # puntos y normales a pasos iguales
    A=math.pi*r/2; T_=[(a-r,-(b),0,-1,2*(a-r)),(0,0,0,0,0)]; per=4*(a-r)+4*(b-r)+4*A; O=[]
    for i in range(n):
        t=per*i/n; tr=((2*(b-r),'d'),(A,'e1'),(2*(a-r),'t'),(A,'e2'),(2*(b-r),'i'),(A,'e3'),(2*(a-r),'b'),(A,'e4'))
        for L_,q in tr:
            if t<=L_: break
            t-=L_
        w=t/r
        if q=='d': O.append((a,-(b-r)+t,1,0))
        elif q=='t': O.append((a-r-t,b,0,1))
        elif q=='i': O.append((-a,b-r-t,-1,0))
        elif q=='b': O.append((-(a-r)+t,-b,0,-1))
        else: c=dict(e1=(a-r,b-r,0),e2=(-(a-r),b-r,1),e3=(-(a-r),-(b-r),2),e4=(a-r,-(b-r),3))[q]; g=c[2]*math.pi/2+w; O.append((c[0]+r*math.cos(g),c[1]+r*math.sin(g),math.cos(g),math.sin(g)))
    return O
def terreno_isla(a,b,r,f,n=72,hueco=None):   # anillos paralelos a la orilla: arena fuera, hierba dentro
    C_=contorno_rr(a,b,r,n); AN=((-.62,-.44),(-.26,-.19),(-.08,-.070),(0,-.030),(.07,.012),(.16,.036),(.26,.050),(.36,.056),(.46,.058)); v=[]
    for t,z in AN:
        for x,y,nx,ny in C_:
            q=t+onda(x,y,f)+(.030*fbm(x*1.3,y*1.3,2.2) if t>.1 else 0); X,Y=x-nx*q,y-ny*q; v.append((X,Y,z+(.022*fbm(X+f,Y,2.6,3) if t>.05 else .03*fbm(X,Y+f,3) if t<-.1 else 0)))
    cara_=lambda k0,k1:[(k*n+i,k*n+(i+1)%n,(k+1)*n+(i+1)%n,(k+1)*n+i) for k in range(k0,k1) for i in range(n)]; K=len(AN)
    put(mesh('islote_arena',v[:7*n],cara_(0,6),'desierto')); w=[tuple(p) for p in v[6*n:]]; put(mesh('islote_hierba',w,[tuple(q) for q in [(k*n+i,k*n+(i+1)%n,(k+1)*n+(i+1)%n,(k+1)*n+i) for k in range(K-7) for i in range(n)]]+[tuple(range((K-7)*n,(K-6)*n))],'pasto'))
def tablas(b,x0,x1,y0,y1,z,g_,paso=.118):   # suelo de tablas, con vigas del color de cada cual en los bordes largos
    n=round((x1-x0)/paso); w=(x1-x0)/n
    for i in range(n): b.box((x0+(i+.5)*w,(y0+y1)/2+g_.uniform(-.008,.008),z-.026+g_.uniform(-.003,.003)),(w*.93,y1-y0,.026),'madera',g_.uniform(-.012,.012))
    for y in(y0,y1): b.box(((x0+x1)/2,y,z-.050),(x1-x0+.07,.050,.064),'rojo')
    for x in(x0,x1): b.box((x,(y0+y1)/2,z-.050),(.050,y1-y0,.062),'rojo')
    for x in(x0,x1):
        for y in(y0,y1): b.cyl((x,y,-.25),.040,.036,z+.29,'tronco',7); b.cyl((x,y,z+.040),.030,.030,.004,'corte1',7)
def bandera_(b,x,y,h=1.02,w=.44,g=1):   # mástil y banderín partido en pico
    b.cyl((x,y,0),.022,.015,h,'madera',7); b.blob((x,y,h+.012),.026,'oro',amp=0,sub=1); n=8; v=[]
    for i in range(n+1): t=i/n; X=x+g*(.012+w*t); Y=y+.030*math.sin(t*6.2)*t-.02*t; c_=h-.155; m_=.125*(1-.62*t); v+=[(X,Y,c_+m_),(X,Y,c_-m_)]
    b.add(v,[(2*i,2*i+2,2*i+3,2*i+1) for i in range(n)],'vrojo')
def rocas(R,L):   # piedras junto a la orilla
    b=B()
    for x,y,r in L: b.blob((x,y,.005),r,'piedra',(1.15,.95,.72),amp=.5,fr=7,sub=1,seed=int(x*90+y*31))
    put(b.mesh('rocas'))
def planta(k,x,y,s,a=0): put(VEG[k],(x,y,.045),a,s)
if quiere('isla_rival'):   # atril con las cartas y camino delante, poblados en medio, ciudades detrás
    limpia(); g_=random.Random(8); terreno_isla(*ISLA['rival']); b=B(); tablas(b,-1.42,1.42,-.82,.80,.085,g_)
    b.box((.50,-.700,.085),(1.72,.060,.040),'oscura'); b.box((.50,-.560,.085),(1.72,.040,.075),'oscura')
    for x in(-.35,1.35): b.box((x,-.63,.085),(.040,.20,.095),'oscura'); b.box((x,-.63,.180),(.046,.21,.010),'oro')
    put(b.mesh('muelle')); b=B(); bandera_(b,-1.56,.62); put(b.mesh('bandera'))
    rocas(g_,((1.58,.52,.085),(1.50,.70,.055),(-1.60,-.60,.080),(-1.48,-.80,.050),(1.62,-.30,.050),(.35,.98,.055))); planta('conifera_b',1.36,.95,1.25); planta('conifera_a',-1.18,.97,1.05,2); planta('roble_a',-1.60,.16,1.15,1); planta('conifera_c',1.60,.18,.95,3)
    suelta('isla_rival',list(col.objects),.30,40,equipo=True)
if quiere('isla_mia'):   # tres muelles: caminos, poblados y ciudades
    limpia(); g_=random.Random(9); terreno_isla(*ISLA['mia'],n=84); b=B(); tablas(b,-2.14,2.14,-.62,.66,.080,g_)
    for x in(-.735,.735): b.box((x,.02,.074),(.046,1.24,.022),'rojo'); [b.cyl((x,y,.02),.034,.030,.17,'tronco',7) for y in(-.62,.66)]; [b.cyl((x,y,.19),.026,.026,.004,'corte1',7) for y in(-.62,.66)]
    put(b.mesh('muelle')); b=B(); bandera_(b,-2.20,.80); put(b.mesh('bandera'))
    rocas(g_,((2.26,.52,.075),(2.28,.36,.045),(-2.26,-.34,.070),(-2.20,-.56,.045),(2.26,-.52,.060),(.02,.88,.050))); planta('conifera_c',1.62,.86,1.05); planta('conifera_a',-1.40,.86,.95,2); planta('roble_b',2.26,.10,.85,1)
    suelta('isla_mia',list(col.objects),.30,40,equipo=True)
def aro_isla(tipo):   # línea de luz que rodea la isla de quien tiene el turno
    a,b,r,f=ISLA[tipo]; C_=contorno_rr(a,b,r,96); n=len(C_); v=[]
    for t,z in((-.20,0),(-.215,.012),(-.250,.012),(-.265,0)):
        for x,y,nx,ny in C_: q=t+onda(x,y,f); v.append((x-nx*q,y-ny*q,z))
    limpia(); put(mesh('aro',v,[(k*n+i,k*n+(i+1)%n,(k+1)*n+(i+1)%n,(k+1)*n+i) for k in range(3) for i in range(n)],'marca')); suelta('aro_'+tipo,list(col.objects),.01,4)
for t_ in ISLA:
    if quiere('aro'): aro_isla(t_)
def farol_poste(luz):
    b=B(); b.cyl((0,0,-.05),.020,.016,.47,'madera',7); b.cyl((0,0,-.02),.034,.030,.05,'tronco',7); z=.42
    b.cyl((0,0,z),.046,.052,.014,'cromo',8); b.cyl((0,0,z+.014),.036,.040,.080,'ventana' if luz else 'oscura',8); b.cyl((0,0,z+.094),.056,.010,.042,'cromo',8); b.blob((0,0,z+.144),.012,'cromo',amp=0,sub=1)
    for k in range(4): a=math.pi/4+math.pi/2*k; b.box((.041*math.cos(a),.041*math.sin(a),z+.012),(.007,.007,.084),'cromo',a)
    return b.mesh('farol')
for n_,l_ in(('farol_si',1),('farol_no',0)):
    if quiere('farol'): limpia(); put(farol_poste(l_)); suelta(n_,list(col.objects),.06,36)
def camino_ligero(c):   # para los montones de los rivales: el mismo camino con menos losas
    b=B(); R=random.Random(4); b.box((0,0,-.02),(.62,.100,.032),'tierra')
    for j in(-1,1):
        x=-.300
        while x<.27: w=R.uniform(.070,.100); w=min(w,.302-x); b.box((x+w/2,j*.0215,.010),(w,.039,R.uniform(.007,.011)),'adoquin',0,.90); x+=w+.003
        b.box((0,j*.053,-.006),(.610,.019,.034),c,0,.97)
    return b.mesh('camino')
if quiere('camino_p'): limpia(); put(camino_ligero('rojo')); suelta('camino_p',list(col.objects),.05,30,equipo=True)
def dorso_l(ic):   # reverso de carta en relieve, de 1 x 1,4; de pie sobre z=0 y mirando hacia -y
    met,esm=('cromo','esmalteA') if ic=='lana' else ('oro','esmalteB'); R=lambda d,n=2: rr(d,1.,1.4,.11,n,0,.70); b=B(); P=R(0)
    lazos(b,[(P,.022),(P,-.016),(R(.025),-.030),(R(.085),-.030),(R(.10),-.012)],met); lazos(b,[(P[::-1],.022)],'oscura',True); lazos(b,[(R(.098),-.008),(R(.100),-.013)],esm,True)
    H=lambda r: hexa(r,0,.70); lazos(b,[(H(.350),-.010),(H(.340),-.040),(H(.285),-.040),(H(.275),-.014)],met); lazos(b,[(H(.280),-.012),(H(.279),-.016)],'oscura',True)
    if ic=='lana':
        for k in range(6): a=k*1.047+.5; elip_(b,(.125*math.cos(a),-.045,.725+.120*math.sin(a)),(.088,.050,.084),'lana',0,1,.25,9,k)
        elip_(b,(0,-.085,.675),(.090,.050,.125),'negro',0,1); [elip_(b,(q*.135,-.070,.735),(.060,.022,.030),'negro',-q*.4,1) for q in(-1,1)]
    else:
        cil_(b,(0,-.055,.585),(0,-.055,.790),.082,.082,'ventana',8); cil_(b,(0,-.055,.545),(0,-.055,.590),.105,.105,'oro',8); cil_(b,(0,-.055,.785),(0,-.055,.860),.110,.030,'oro',8)
    return b.mesh('dorso')
for n_,i_ in(('dorso_r','lana'),('dorso_d','farol')):
    if quiere('dorso'): limpia(); put(dorso_l(i_)); suelta(n_,list(col.objects),.10,36,ao_min=.35)
if quiere('naipe'):   # carta lisa para el grueso del mazo, tumbada: de 1 x 1,4 x 0,028
    limpia(); b=B(); P=rr(0,1.,1.4,.11,2,0,.70); lazos(b,[(P,.014),(P,-.014)],'marfil'); lazos(b,[(P,-.013),(rr(.004,1.,1.4,.11,2,0,.70),-.014)],'esmalteB',True); put(b.mesh('naipe')); suelta('naipe',list(col.objects),.05,8)
# ---------- salida ----------
os.makedirs(SAL,exist_ok=True); ins={}
while len(BUF)%4: BUF.append(0)
for k,L in INST.items():
    if k not in MODS: continue
    a=np.array(L,float).reshape(-1,6); q=np.zeros((len(a),6),'<i2')
    if len(a): q[:,0]=a[:,0]; q[:,1:4]=np.round(a[:,1:4]*(2048 if k.startswith('islote') else 8192)); q[:,4]=np.round(a[:,4]%6.28318*5000); q[:,5]=np.round(a[:,5]*8192)
    ins[k]=[len(BUF),len(a),2048 if k.startswith('islote') else 8192]; BUF.extend(q.tobytes())
f3=lambda v:[round(float(x),4) for x in v]
MAT=[dict(n=m,c1=f3(REG[m]['c1']),c2=f3(REG[m]['c2']),e=round(REG[m]['scale'],3),r=f3(REG[m]['rough']),b=REG[m]['bump'],be=REG[m]['bscale'],m=REG[m]['metal'],t=REG[m]['trans'],em=f3([x*REG[m]['es'] for x in REG[m]['emit']]),q=REG[m]['coat']) for m in NMAT]
json.dump(dict(materiales=MAT,modelos=MODS,instancias=ins,vegetacion=VN,islotes=[f3(x) for x in ISL],orillas=ORILLA,faro=list(FA),islas=ISLA),open(f'{SAL}/modelos.json','w'),separators=(',',':')); open(f'{SAL}/modelos.txt','wb').write(__import__('base64').b64encode(bytes(BUF)))   # en base64: ver js/escena.js
print('total',len(BUF)//1024,'KB',sum(m['i'][1]//3 for m in MODS.values()),'triangulos',round(time.time()-t0),'s')
