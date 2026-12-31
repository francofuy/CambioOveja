# Logotipo e iconos en 3D con los mismos materiales. Uso: iconos.py nombres ANCHO MUESTRAS CARPETA
import sys
src_=open('cartas.py').read(); exec(src_[:src_.index("import time\nfor q in NOMB:")])
def camara(cx,cz,esc_,rx=0,rz=0,asp=1.,exp=.80,cy=0):
    R_.resolution_x=ANCHO; R_.resolution_y=round(ANCHO*asp); d=bpy.data.cameras.new('c'); d.type='ORTHO'; d.ortho_scale=esc_; o=bpy.data.objects.new('c',d); v=Vector((0,-10,0)); v.rotate(Matrix.Rotation(-rx,3,'X')); v.rotate(Matrix.Rotation(rz,3,'Z')); o.location=Vector((cx,cy,cz))+v; o.rotation_euler=(-v).to_track_quat('-Z','Y').to_euler(); col.objects.link(o); sc.camera=o
def luz(k=1.,c=(0,0,0),amb=.60):
    w=bpy.data.worlds.get('w') or bpy.data.worlds.new('w'); sc.world=w; w.use_nodes=True; bg=next(x for x in w.node_tree.nodes if x.type=='BACKGROUND'); bg.inputs[0].default_value=(.66,.72,.86,1); bg.inputs[1].default_value=amb
    for t,p,e,co,z in(('SUN',(-3.4,-5.4,6.4),4.6,(1,.89,.74),.10),('AREA',(4.2,-3.,2.),120*k,(.60,.76,1),2.5),('AREA',(-1.,-6.5,-2.6),60*k,(1,.75,.55),3),('AREA',(1.,4.,4.5),190*k,(1,.92,.80),3)):
        d=bpy.data.lights.new(t,t); d.energy=e; d.color=co
        if t=='SUN': d.angle=z
        else: d.size=z
        o=bpy.data.objects.new(t,d); o.location=Vector(p)+Vector(c); o.rotation_euler=(Vector(c)-o.location).to_track_quat('-Z','Y').to_euler(); col.objects.link(o); o.visible_camera=False; o.visible_glossy=(t=='SUN')
def malla_texto(s,tam,ex,bis,desp=0,fuente=None,sep=1.):
    cu=bpy.data.curves.new('t','FONT'); cu.body=s; cu.font=fuente or F; cu.size=tam; cu.align_x='LEFT'; cu.align_y='BOTTOM_BASELINE'; cu.extrude=ex; cu.bevel_depth=bis; cu.bevel_resolution=2; cu.offset=desp; cu.space_character=sep; cu.resolution_u=8
    o=bpy.data.objects.new('t',cu); col.objects.link(o); bpy.context.view_layer.update(); me=bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get())); bpy.data.objects.remove(o); return me
def pone(me,x,y,z,k,m,liso=True):
    me.materials.clear(); me.materials.append(M[m]); o=bpy.data.objects.new('l',me); o.rotation_euler=(math.pi/2,0,0); o.location=(x,y,z); o.scale=(k,k,k); col.objects.link(o)
    return o
def caja_de(me): X=[v.co.x for v in me.vertices]; Y=[v.co.y for v in me.vertices]; return min(X),max(X),min(Y),max(Y)
nm('dado',(.78,.70,.56),(.95,.89,.76),7,bump=.25,rough=(.22,.42)); nm('fieltro',(.030,.020,.024),(.070,.045,.050),14,bump=1,bscale=70,rough=(.8,1.)); nm('lanaL',(.93,.88,.78),(1.,.98,.92),10,bump=.8,bscale=34,rough=(.75,1.),ao=False,emit=(1,.95,.85),es=.05); nm('tierraL',(.50,.060,.012),(.72,.135,.022),7,bump=.6,bscale=20,rough=(.3,.55),coat=.35)
def lana_en(me,x,z,k,r,y=0,seed=1,xj=-9):   # cubre la letra de rizos de lana
    import bisect
    me.calc_loop_triangles(); T=me.loop_triangles; ac=[]; s=0
    for t in T: s+=t.area; ac.append(s)
    R=random.Random(seed); P=[]; dm=r*.98/k; celda={}
    for _ in range(26000):
        t=T[min(bisect.bisect_left(ac,R.random()*s),len(T)-1)]; a,b_=R.random(),R.random()
        if a+b_>1: a,b_=1-a,1-b_
        p0,p1,p2=(me.vertices[i].co for i in t.vertices); p=p0+(p1-p0)*a+(p2-p0)*b_
        if p.z<-.02/k or p.y>.712 or (p.y<-.012 and p.x<xj): continue
        c=(int(p.x//dm),int(p.y//dm),int(p.z//dm))
        if any((q-p).length<dm for i in(-1,0,1) for j in(-1,0,1) for l in(-1,0,1) for q in celda.get((c[0]+i,c[1]+j,c[2]+l),())): continue
        celda.setdefault(c,[]).append(p.copy()); P.append((p.copy(),t.normal.copy()))
    b=B()
    for i,(p,n) in enumerate(P): q=p*k; rr_=r*R.uniform(.80,1.12); b.blob((x+q.x-n.x*r*.35,y-q.z+n.z*r*.25,z+q.y-n.y*r*.35),rr_,'lanaL',amp=.55,fr=9,sub=2,seed=i%97)
    put(b.mesh('lana',True)); return len(P)
def logo(apaisado=False):
    # CAMBIO, macizo y esmaltado; OVEJA, de lana, con la cabeza de la oveja como O. Las dos lineas miden lo mismo y comparten un parche de fieltro
    F7=bpy.data.fonts.load(NP+'sansita/files/sansita-latin-800-normal.woff2')
    A=4.0; b1=malla_texto('CAMBIO',1,.075,.045,-.018,sep=1.05); x0,x1,_,_2=caja_de(b1); k1=A/(x1-x0); z1=1.30; alto1=.70*k1
    f1=malla_texto('CAMBIO',1,.03,.02,.115,sep=1.05); pone(b1,-A/2-x0*k1,0,z1,k1,'tierraL'); fo=pone(f1,-A/2-x0*k1,.130,z1,k1,'fieltro')
    v=malla_texto('VEJA',1,.075,.030,-.034,F7,1.13); a0,a1,_,_2=caja_de(v); ancho_o=1.16; k2=(A-ancho_o)/(a1-a0); xv=-A/2+ancho_o-a0*k2; n=lana_en(v,xv,0,k2,.054,-.08,3,a0+(a1-a0)*.42); fl=[]; f2=malla_texto('VEJA',1,.03,.02,.105,F7,1.13); fv=pone(f2,xv,.130,0,k2,'fieltro'); v2=malla_texto('VEJA',1,.07,.02,-.045,F7,1.13); hv=caja_de(malla_texto('H',1,.07,.02,-.045,F7))
    for q_ in v2.vertices:
        q_.co.y=min(q_.co.y,hv[3])
        if q_.co.x<a0+(a1-a0)*.42: q_.co.y=max(q_.co.y,hv[2])
    pone(v2,xv,-.02,0,k2,'lanaL')
    alto=.70*k2; c=(-A/2+ancho_o/2-.06,-.10,alto/2-.01); b=B(); R=random.Random(7); g=math.pi*(3-5**.5); NB=150
    for i in range(NB):   # vellon: rizos sobre media esfera aplastada
        u=i/NB; h=1-u*1.02; r=math.sqrt(max(0,1-h*h)); th=g*i; q=(c[0]+.50*r*math.cos(th),c[1]+.12-.30*max(h,-.2),c[2]+.05+.485*r*math.sin(th))
        b.blob(q,.074*R.uniform(.85,1.15),'lanaL',amp=.55,fr=9,sub=2,seed=i%53)
    s=1.10; x,y,z=c; y-=.20
    elip(b,(x,y-.15*s,z-.07*s),(.175*s,.12*s,.235*s),'negro',0,3)
    for q in(-1,1):
        elip(b,(x+q*.285*s,y-.10*s,z+.03*s),(.125*s,.05*s,.058*s),'negro',-q*.35,3); elip(b,(x+q*.070*s,y-.255*s,z+.015*s),(.044*s,.024*s,.052*s),'marfil',0,3); elip(b,(x+q*.060*s,y-.279*s,z+.008*s),(.020*s,.012*s,.025*s),'num',0,2); elip(b,(x+q*.034*s,y-.265*s,z-.200*s),(.013*s,.010*s,.009*s),'num',0,2)
    for k in range(13): a=-.35+k*.32; b.blob((x+(.135*math.cos(a))*s,y-.13*s,z+(.115+.085*math.sin(a))*s),.066*s,'lanaL',amp=.55,fr=9,sub=2,seed=k+60)
    put(b.mesh('ov',True)); P=[(c[0]+.655*math.cos(t),c[2]+.045+.640*math.sin(t)) for t in[2*math.pi*i/56 for i in range(56)]]; b=B(); lazos(b,[(P,.17),(P,.09)],'fieltro',True); fc=pon(b,'f',False)
    P=[(-1.9,.55),(1.86,.55),(1.86,1.75),(-1.9,1.75)]; b=B(); lazos(b,[(P,.17),(P,.09)],'fieltro',True); fd=pon(b,'f2',False)
    # todas las piezas del parche se funden en un solo volumen
    import bmesh; bm=bmesh.new(); bpy.context.view_layer.update()
    for o_ in(fo,fv,fc,fd):
        t_=o_.data.copy(); t_.transform(o_.matrix_world); bm.from_mesh(t_); bpy.data.objects.remove(o_)
    zt=z1+(caja_de(malla_texto('H',1,.03,.02,.115))[3]+.012)*k1; zb=(caja_de(malla_texto('H',1,.03,.02,.105,F7))[2]-.004)*k2; xm=A/2-.62
    for v_ in bm.verts:
        v_.co.z=min(v_.co.z,zt); v_.co.y=(.20 if v_.co.y>.12 else .06)
        if v_.co.z<zb and v_.co.x<-A/2+ancho_o+.42*(A-ancho_o): v_.co.z=zb
    bmesh.ops.recalc_face_normals(bm,faces=bm.faces); me=bpy.data.meshes.new('parche'); bm.to_mesh(me); me.materials.append(M['fieltro']); o_=bpy.data.objects.new('parche',me); col.objects.link(o_); q_=o_.modifiers.new('r','REMESH'); q_.mode='VOXEL'; q_.voxel_size=.012; q_.use_smooth_shade=True; q2=o_.modifiers.new('s','SMOOTH'); q2.factor=.6; q2.iterations=9; print('rizos',n,'alto',z1+alto1)
    luz(2.2,(0,0,1.1),.70); z0,z9=-.34,z1+alto1+.20; camara(.03,(z0+z9)/2,A+.64,.10,0,(z9-z0)/(A+.64),.78)
# ---------- «Caminos y mareas» ----------
def i_real(b):   # moneda con una losa en relieve
    for x,y,z,r in((.16,.22,.16,.44),(-.08,-.10,-.07,.52)): moneda_(b,(x,y,z),r)
    P=hexa(.27,-.08,-.07); lazos(b,[(P,-.13),(P,-.185),(esc(P,.90,(-.08,-.07)),-.205),(esc(P,.70,(-.08,-.07)),-.205),(esc(P,.62,(-.08,-.07)),-.165)],'oro'); pon(b,'i',True); return 0,.02,1.36,.05,-.22
def i_pez(b):
    nm('aleta',(.05,.15,.23),(.13,.31,.41),12,bump=.5,bscale=24,rough=(.2,.4),coat=.3); nm('escama',(.14,.33,.44),(.42,.66,.74),14,bump=.5,bscale=24,rough=(.16,.34),coat=.5); nm('panza',(.72,.76,.74),(.93,.95,.92),10,bump=.3,bscale=24,rough=(.18,.36),coat=.4)
    elip(b,(-.06,0,.02),(.46,.17,.255),'escama',0,3); elip(b,(-.07,-.025,-.055),(.42,.165,.195),'panza',0,3); P=[(.30,.03),(.62,.33),(.56,.05),(.62,-.27)]; lazos(b,[(P[::-1],.03),(P[::-1],-.05),(esc(P[::-1],.86,(.5,.03)),-.07)],'escama',True)
    for P in([(-.16,.23),(.14,.21),(.10,.41),(-.06,.36)],[(-.10,-.19),(.08,-.18),(.10,-.34)]): P=P if P[2][1]>0 else P[::-1]; lazos(b,[(P,.03),(P,-.04),(esc(P,.84),-.055)],'aleta',True)
    P=[(-.12,.02),(.10,.07),(.13,-.06),(.02,-.12)][::-1]; lazos(b,[(P,-.15),(P,-.20),(esc(P,.8),-.215)],'aleta',True); elip(b,(-.335,-.135,.075),(.062,.035,.062),'marfil',0,2); elip(b,(-.345,-.165,.075),(.030,.016,.032),'num',0,2); tubo(b,[(-.505+.06*u,-.045-.10*u,-.045-.03*math.sin(u*2)) for u in[i/6 for i in range(7)]],.012,'num',5); pon(b,'i',True); return .04,.02,1.30,.06,-.18
def i_zueco(b):
    P=[(-.55,-.26),(.36,-.26),(.60,-.04),(.62,.20),(.50,.10),(.34,.02),(.12,.12),(-.04,.20),(-.12,.16),(-.40,.13),(-.52,.12),(-.58,-.05)]; Q=P; lazos(b,[(Q,.22),(Q,-.18),(esc(Q,.96),-.235),(esc(Q,.90),-.255)],'corte1',True); elip(b,(-.30,-.02,.13),(.225,.17,.075),'oscura',0,3); P=[(-.10,.18),(.16,.10),(.16,.02),(-.10,.09)][::-1]; lazos(b,[(P,.20),(P,-.27),(esc(P,.9),-.285)],'rojo',True); [tubo(b,[(-.44+.20*k+.05*math.sin(u*5),-.265,-.24+.22*u) for u in[i/6 for i in range(7)]],.012,'hojab',5) for k in range(2)]; pon(b,'i',False,.02); return .02,-.03,1.38,.30,-.30
def i_mula(b):
    nm('muloI',(.19,.105,.055),(.34,.205,.115),9,rough=(.7,.95),bump=.6,bscale=30); elip(b,(0,.02,.16),(.235,.23,.27),'muloI',0,3,.05,6); elip(b,(0,-.07,-.12),(.185,.21,.32),'muloI',0,3,.04,6); elip(b,(0,-.17,-.36),(.200,.18,.175),'marfil',0,3,.06,6); [elip(b,(q*.085,-.335,-.33),(.034,.022,.044),'num',q*.3,2) for q in(-1,1)]; tubo(b,[(-.10+.20*u,-.315-.02*math.sin(u*3),-.445-.03*math.sin(u*3)) for u in[i/6 for i in range(7)]],.012,'num',5)
    for q in(-1,1): cil(b,(q*.14,.04,.34),(q*.28,.06,.80),.092,.018,'muloI',12); cil(b,(q*.145,-.025,.38),(q*.265,.005,.73),.050,.008,'lengua',10); elip(b,(q*.155,-.170,.135),(.052,.034,.050),'marfil',0,2); elip(b,(q*.150,-.200,.130),(.028,.016,.034),'num',0,2); elip(b,(q*.155,-.185,.180),(.066,.034,.024),'muloI',q*-.15,2)
    [elip(b,(.02*math.sin(k*2.1),-.02-.035*k,.44-.055*k),(.075,.08,.075),'num',0,2,.4,8,k) for k in range(4)]; [tubo(b,[(.215*math.cos(t)*w,-.07-.21*math.sin(t),z) for t in[math.pi*i/14 for i in range(15)]],.022,'rojo',8) for z,w in((-.20,.95),)]; [elip(b,(q*.20,-.10,-.20),(.045,.04,.045),'oro',0,2) for q in(-1,1)]; pon(b,'i',True); return 0,.09,1.48
def i_mastin(b): cabeza_mastin(b,(0,0,.02),1.34,'rojo',True,False); pon(b,'i',True); return 0,-.03,1.36
def i_carro(b): rueda_carro(b,(0,0,0),.52); pon(b,'i',True); return 0,0,1.34,.10,-.38
def i_favor(b):
    P=[(.58*math.cos(math.pi/8+math.pi/4*k),.58*math.sin(math.pi/8+math.pi/4*k)) for k in range(8)]; k0=(0,0); lazos(b,[(P,.10),(P,-.06),(esc(P,.95,k0),-.10),(esc(P,.86,k0),-.10),(esc(P,.83,k0),-.05)],'corte1'); lazos(b,[(esc(P,.85,k0),0),(esc(P,.84,k0),-.05)],'rojo',True)
    for q in(-1,1): caja(b,(0,-.075,0),(.66,.05,.155),'marfil',q*.62); elip(b,(q*.27,-.10,.195),(.10,.05,.085),'marfil',q*.6,2); elip(b,(q*.27,-.10,-.195),(.10,.05,.085),'marfil',q*-.6,2)
    pon(b,'i',False,.012); return 0,0,1.32,.08,-.16
def i_almanaque(b):
    caja(b,(0,.02,-.02),(.98,.20,1.02),'papelM'); [caja(b,(.012*k,-.09-.012*k,-.03+.006*k),(.94,.012,.96),'papelM',.010*(k-1)) for k in range(3)]; caja(b,(0,-.03,.44),(1.02,.26,.24),'rojo'); [tubo(b,[(x,-.14+.08*math.cos(t),.55+.10*math.sin(t)) for t in[2*math.pi*i/18 for i in range(18)]],.026,'cromo',8,True) for x in(-.26,.26)]; texto('8',.01,-.135,-.09,.98,'rojo',.62,.02,.008); pon(b,'i',False,.014); return 0,.03,1.40,.14,-.26
def i_ancla(b):
    cil(b,(0,0,.44),(0,0,-.46),.060,.066,'cromo',14); tubo(b,[(.105*math.cos(t),0,.54+.105*math.sin(t)) for t in[2*math.pi*i/20 for i in range(20)]],.040,'cromo',10,True); cil(b,(-.27,0,.30),(.27,0,.30),.052,.052,'madera',12); [elip(b,(q*.27,0,.30),(.065,.065,.065),'oro',0,2) for q in(-1,1)]; tubo(b,[(.44*math.sin(t),0,-.03-.44*math.cos(t)) for t in[-1.32+2.64*i/18 for i in range(19)]],.062,'cromo',12)
    for q in(-1,1): P=[(q*.285,-.155),(q*.575,-.135),(q*.475,.115)]; P=P if q<0 else P[::-1]; P=P[::-1]; lazos(b,[(P,.06),(P,-.06),(esc(P,.86),-.085)],'cromo',True)
    tubo(b,[(.13*math.cos(t*1.9),-.13*math.sin(t*1.9),.34-.050*t) for t in[i*.32 for i in range(38)]],.030,'cuerda',8); pon(b,'i',True); return 0,.04,1.38,.06,-.20
def i_queso(b):
    nm('huecoQ',(.40,.20,.03),(.55,.31,.06),8,bump=.3,rough=(.5,.8)); nm('quesoI',(.72,.44,.07),(.93,.66,.18),8,bump=.35,bscale=22,rough=(.35,.6)); T=[(-.62,-.22),(.44,-.40),(.50,.02),(.46,.40)]; z0,z1=-.30,.22; v=[(x,y,z0) for x,y in T]+[(x,y,z1) for x,y in T]
    b.add(v,[(0,1,5,4),(3,0,4,7),(4,5,6,7),(3,2,1,0)],'quesoI'); b.add(v,[(1,2,6,5),(2,3,7,6)],'cera'); d=Vector((1.06,-.18,0)); n_=Vector((-.18,-1.06,0)).normalized()
    [elip(b,tuple(Vector((-.62,-.22,z))+d*u+n_*.004),(rr_,.016,rr_),'huecoQ',0,2) for u,z,rr_ in((.34,-.12,.070),(.60,.06,.095),(.80,-.16,.075),(.52,-.24,.042),(.90,.10,.045))]; [elip(b,(x,y,z1+.002),(rr_,rr_*.9,.012),'huecoQ',0,2) for x,y,rr_ in((.10,-.10,.080),(.30,.14,.060),(-.16,-.08,.045))]; pon(b,'i',False,.020); return 0,-.02,1.34,.42,-.12
def i_manta(b): rollo_(b,(-.02,.10,-.24),1.30,'telaL',.42); rollo_(b,(.02,-.02,.20),1.26,'telaC',.42); [tubo(b,[(x,.04-.27*math.cos(t),-.02+.52*math.sin(t)) for t in[-1.2+2.4*i/12 for i in range(13)]],.026,'cuerda',8) for x in(-.24,.24)]; pon(b,'i',True); return 0,0,1.42,.20,-.36
def i_sal(b):
    nm('salI',(.80,.83,.86),(.97,.98,1.),12,bump=.8,bscale=30,rough=(.5,.9)); torno(b,[(.30,-.46),(.40,-.36),(.42,-.10),(.36,.14),(.33,.20)],(0,0,0),'telaC',26); torno(b,[(.335,.17),(.40,.20),(.40,.25),(.33,.27)],(0,0,0),'telaC',26); elip(b,(0,0,.27),(.31,.31,.20),'salI',0,3,.30,9,2); [elip(b,(x,-.36,-.44+.03*(k%2)),(.05,.045,.045),'salI',k,2,.4,9,k) for k,x in enumerate((-.30,-.18,.20,.33,.04))]; P=hexa(.17,0,-.12); lazos(b,[(P,-.35),(P,-.42),(esc(P,.86,(0,-.12)),-.43)],'esmT',True); pon(b,'i',True); return 0,-.02,1.26,.16
def i_tinte(b):
    torno(b,[(.33,-.48),(.42,-.02),(.33,.44)],(0,0,0),'madera',26); torno(b,[(.33,.44),(.28,.45),(.27,.40)],(0,0,0),'madera',26); elip(b,(0,0,.42),(.29,.29,.03),'esmL',0,3); [torno(b,[(r,z-.05),(r+.028,z-.045),(r+.028,z+.045),(r,z+.05)],(0,0,0),'cromo',26) for r,z in((.375,-.30),(.375,.26))]; [elip(b,(.12+.05*k,-.36-.02*k,.32-.17*k),(.060-.008*k,.04,.13),'esmL',0,3) for k in range(2)]; elip(b,(.10,-.34,.43),(.12,.06,.05),'esmL',0,2); pon(b,'i',True); return 0,0,1.26,.30
exec(open('iconos_rumbo.py').read())
CAMINOS={k[2:]:v for k,v in list(globals().items()) if k.startswith('i_') and callable(v)}
def icono(q):
    b=B()
    if q=='madera':
        for c in((-.25,0,-.17),(.25,0,-.17),(0,0,.25)): tronco_(b,c,.245,.95)
        pon(b,'i',False); return camara(0,.05,1.32,.30,-.32,cy=.35)
    if q=='lana': cabeza_oveja(b,(0,0,-.03),1.45); pon(b,'i',True); return camara(0,.05,1.32)
    if q=='trigo':
        for k,a in enumerate((-.42,-.21,0,.21,.42)): espiga_(b,(-a*.32,.02*abs(k-2),-.60),(a*1.05,.03*abs(k-2),.18-abs(a)*.30),.017,8,.062)
        tubo(b,[(.13*math.cos(t),-.02+.09*math.sin(t),-.33) for t in[2*math.pi*i/20 for i in range(20)]],.030,'rojo',8,True); pon(b,'i',True); return camara(0,-.02,1.36)
    if q=='arcilla':
        for c,a in(((-.27,0,-.24),0),((.29,.02,-.24),0),((.02,-.02,.03),.0)): caja(b,c,(.53,.42,.25),'ladrillo',a)
        caja(b,(.05,-.03,.33),(.53,.42,.25),'ladrillo',.24); pon(b,'i',False,.022); return camara(0,.04,1.34,.32,-.42)
    if q=='mineral': mena_(b,(0,0,-.04),1.18); pon(b,'i',False); return camara(0,0,1.30,.10)
    if q=='punto': estrella_(b,(0,0,0),.60,'oro',-.20); pon(b,'i',False,.02); return camara(0,.0,1.34,.05)
    if q=='guardia': escudo_(b,(0,0,.02),.52,'esmalteA'); pon(b,'i',False); return camara(0,0,1.36)
    if q=='ladron':   # el mismo modelo del tablero
        t=open('exporta.py').read(); G=globals(); G.update(elip_=elip,cil_=cil,tubo_=tubo); exec(t[t.index("nm('capa',"):t.index('def numero(')],G); put(ladron_l(),(0,0,-.60),0,3.75); return camara(.02,-.06,1.36,.34,.10)
    if q=='dados':
        for c,g,n in(((-.30,0,-.16),.5,5),((.34,.22,.02),-.35,3)):
            d=B(); d.box((0,0,-.27),(.54,.54,.54),'dado'); me=d.mesh('d'); o=put(me,c,g); m_=o.modifiers.new('b','BEVEL'); m_.width=.07; m_.segments=4; me.polygons.foreach_set('use_smooth',[True]*len(me.polygons)); PT={3:((-.14,.14),(0,0),(.14,-.14)),5:((-.14,-.14),(.14,.14),(0,0),(-.14,.14),(.14,-.14)),4:((-.14,-.14),(.14,.14),(-.14,.14),(.14,-.14)),2:((-.13,.13),(.13,-.13)),6:[(x,y) for x in(-.13,.13) for y in(-.15,0,.15)]}
            for (cara_,num) in(((0,0,1),n),((0,-1,0),{5:4,3:6}[n]),((1,0,0) if g<0 else (-1,0,0),2)):
                for u,v in PT[num]:
                    e=B(); 
                    if cara_[2]: p=(u,v,.268); r=(1,1,.35)
                    elif cara_[1]: p=(u,-.268,v); r=(1,.35,1)
                    else: p=(.268*cara_[0],u,v); r=(.35,1,1)
                    e.blob(p,.052,'num',r,amp=0,sub=2); put(e.mesh('p',True),c,g)
        return camara(0,.0,1.36,.42)
    if q=='papel': pergamino_(b,0,0,-.42,.42,.40,True); pon(b,'i',True); return camara(0,0,1.36,.12,-.18)
    if q=='paño': rollo_(b,(0,.10,-.22),1.35,'telaL',.42,.0); rollo_(b,(.04,-.06,.24),1.25,'telaT',.40,.0); pon(b,'i',True); return camara(0,.02,1.40,.22,-.42)
    if q=='moneda': moneda_(b,(.10,.20,.10),.46); moneda_(b,(-.10,-.10,-.08),.52,0,True); pon(b,'i',True); return camara(0,0,1.36,.05,-.22)
    if q=='carnero': cabeza_carnero(b,(0,0,-.04),1.32,'cromo','rojo'); pon(b,'i',True); return camara(0,.04,1.40)
    if q=='muro':
        R=random.Random(3)
        for f in range(4):
            for i in range(4 if f%2 else 3): x=(-.43 if f%2 else -.29)+i*.29; caja(b,(x,0,-.36+f*.20),(.275 if 0<i<3 or not f%2 else .275,.30,.185),'piedra',0)
        [caja(b,(x,0,.42),(.20,.32,.19),'piedra') for x in(-.42,0,.42)]; pon(b,'i',False,.018); return camara(0,.03,1.36,.20,-.32)
    if q=='lobo':
        nm('lobo',(.045,.050,.062),(.105,.112,.130),9,rough=(.7,.95),bump=.7,bscale=30); elip(b,(0,0,.02),(.40,.30,.36),'lobo',0,3,.22,6,2); [elip(b,(q_*.30,.02,-.06),(.20,.16,.24),'lobo',q_*.4,3,.35,8,3) for q_ in(-1,1)]; elip(b,(0,-.26,-.16),(.165,.24,.145),'lobo',0,3); elip(b,(0,-.46,-.09),(.070,.050,.052),'num',0,2)
        for q_ in(-1,1): cil(b,(q_*.24,.02,.22),(q_*.36,.04,.66),.150,.004,'lobo',10); cil(b,(q_*.245,-.07,.25),(q_*.345,-.03,.54),.085,.004,'cuero',8); elip(b,(q_*.150,-.268,.075),(.066,.030,.034),'brasa',q_*.45,2); b.add([(q_*.045,-.40,-.215),(q_*.105,-.38,-.215),(q_*.075,-.42,-.330)],[(0,1,2),(0,2,1)],'marfil')
        pon(b,'i',True); return camara(0,.05,1.40)
    if q in('taller','lonja','concejo'):
        P=hexa(.60,0,0); lazos(b,[(P,.10),(P,-.06),(esc(P,.95),-.10),(esc(P,.87),-.10),(esc(P,.84),-.06)],'oro'); lazos(b,[(esc(P,.86),-.02),(esc(P,.85),-.06)],'esm'+{'taller':'T','lonja':'L','concejo':'C'}[q],True); pon(b,'h',False); b=B(); {'taller':lambda:rueda_(b,(0,-.11,0),.36,'oro',8,.06),'lonja':lambda:ovillo_(b,(0,-.10,0),.32),'concejo':lambda:corona_(b,(0,-.11,-.04),1.12)}[q](); pon(b,'i',q=='lonja'); return camara(0,0,1.36)
    if q in CAMINOS: return camara(*CAMINOS[q](b))
    p,c=q.split('_'); f={'camino':camino,'poblado':cabana,'ciudad':torreon,'barco':barco}[p]; s={'camino':1.95,'poblado':4.9,'ciudad':2.75,'barco':3.}[p]; put(f(c),(0,0,{'camino':0,'poblado':-.40,'ciudad':-.60,'barco':-.5}[p]),{'camino':.55,'poblado':-.45,'ciudad':-.32,'barco':-.4}[p],s); return camara({'ciudad':.02}.get(p,0),{'camino':.02,'poblado':.02,'ciudad':.03}.get(p,0),1.36,.55)
import time
for q in NOMB:
    t=time.time(); random.seed(9)
    for o in list(col.objects): bpy.data.objects.remove(o)
    if q=='logo': logo(); 
    else: icono(q); luz()
    color(f'{CARP}/{q}.png'); print('icono',q,round(time.time()-t,1),'s',flush=True)
