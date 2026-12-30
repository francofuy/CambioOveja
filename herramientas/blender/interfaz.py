# Fieltro, pespuntes, botones e insignias de la interfaz, por paleta. Uso: python interfaz.py PALETA salida.png [muestras]
# Pinta una lámina de 860×620 píxeles de página al doble de tamaño; interfaz-corta.py la reparte en recursos/interfaz
import bpy, math, random, sys
PAL,SAL=sys.argv[1:3]; MU=int(sys.argv[3]) if len(sys.argv)>3 else 48
C=dict(  # paño de fondo, botón principal, segundo botón y opción; y el hilo de cada uno
 brasa=dict(pano=('#22393b','#335355'),si=('#c05a19','#e08136'),no=('#dccfb2','#f6edd7'),op=('#33565a','#46706f'),h_pano=('#eadfc4','#fff8e6'),h_si=('#f3dfc0','#fff3dc'),h_no=('#1b2a2b','#2b4244'),h_op=('#a9bfb4','#c9d8cb')),
 mediodia=dict(pano=('#eae4d2','#fbf8ec'),si=('#b03420','#cd4e36'),no=('#12636b','#217e88'),op=('#c9e0dc','#e2f0ed'),h_pano=('#11646c','#22808a'),h_si=('#f6dcc8','#fff3e6'),h_no=('#cfe6e2','#f1faf8'),h_op=('#4f8f92','#6fa9aa')),
 faro=dict(pano=('#052934','#0d4656'),si=('#df6748','#f68d70'),no=('#cbd0bd','#e8eada'),op=('#125061','#1f6a7c'),h_pano=('#c9d6c2','#eef2e0'),h_si=('#4a160a','#6a2413'),h_no=('#14323b','#234b56'),h_op=('#8fb0ae','#b3cbc6')),
 bruma=dict(pano=('#dde4db','#f3f6f0'),si=('#265a48','#397863'),no=('#4b685e','#617d73'),op=('#c0cec4','#d6e1d9'),h_pano=('#275c4a','#3a7a65'),h_si=('#d9e6dc','#f4f9f4'),h_no=('#d5dfd8','#f2f6f2'),h_op=('#647a6f','#8ba095')),
 caramelo=dict(pano=('#f9d5de','#fdecf0'),si=('#0b6b62','#178b80'),no=('#963a60','#b2537a'),op=('#f2b5c5','#f8cfd9'),h_pano=('#a3295a','#c04c79'),h_si=('#cdeee8','#f2fffc'),h_no=('#f8d5e0','#fff2f6'),h_op=('#b06a80','#c98498')))[PAL]
random.seed(5); bpy.ops.wm.read_factory_settings(use_empty=True); sc=bpy.context.scene; col=sc.collection
def srgb(h): h=h.lstrip('#'); return tuple((lambda c:c/12.92 if c<.04045 else ((c+.055)/1.055)**2.4)(int(h[i:i+2],16)/255) for i in(0,2,4))
def mat(n,c,esc=(1.2,14,4),det=6,rough=.62,bump=.55,bs=(3,55,10),metal=0,dist=.6,coat=0,sheen=0,vario=(.88,1.1)):
    m=bpy.data.materials.new(n); m.use_nodes=True; N=m.node_tree.nodes; L=m.node_tree.links; b=next(x for x in N if x.type=='BSDF_PRINCIPLED'); tc=N.new('ShaderNodeTexCoord'); oi=N.new('ShaderNodeObjectInfo')
    def tex(e,d):
        mp=N.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value=e; L.new(tc.outputs['Object'],mp.inputs[0]); ad=N.new('ShaderNodeVectorMath'); L.new(mp.outputs[0],ad.inputs[0]); cb=N.new('ShaderNodeCombineXYZ'); mu=N.new('ShaderNodeMath'); mu.operation='MULTIPLY'; mu.inputs[1].default_value=37; L.new(oi.outputs['Random'],mu.inputs[0]); [L.new(mu.outputs[0],cb.inputs[i]) for i in range(3)]; L.new(cb.outputs[0],ad.inputs[1])
        t=N.new('ShaderNodeTexNoise'); t.inputs['Scale'].default_value=1; t.inputs['Detail'].default_value=d; t.inputs['Distortion'].default_value=dist; L.new(ad.outputs[0],t.inputs['Vector']); return t.outputs[0]
    r=N.new('ShaderNodeValToRGB'); r.color_ramp.elements[0].position=.32; r.color_ramp.elements[1].position=.70; r.color_ramp.elements[0].color=(*srgb(c[0]),1); r.color_ramp.elements[1].color=(*srgb(c[1]),1); L.new(tex(esc,det),r.inputs[0]); hs=N.new('ShaderNodeHueSaturation'); mr=N.new('ShaderNodeMapRange'); mr.inputs['To Min'].default_value=vario[0]; mr.inputs['To Max'].default_value=vario[1]; L.new(oi.outputs['Random'],mr.inputs[0]); L.new(mr.outputs[0],hs.inputs['Value']); L.new(r.outputs[0],hs.inputs['Color']); L.new(hs.outputs[0],b.inputs['Base Color'])
    bp=N.new('ShaderNodeBump'); bp.inputs['Strength'].default_value=bump; bp.inputs['Distance'].default_value=.03; L.new(tex(bs,8),bp.inputs['Height']); L.new(bp.outputs[0],b.inputs['Normal']); b.inputs['Roughness'].default_value=rough; b.inputs['Metallic'].default_value=metal; b.inputs['Coat Weight'].default_value=coat
    if sheen: b.inputs['Sheen Weight'].default_value=sheen; b.inputs['Sheen Roughness'].default_value=.6
    return m
fib=dict(esc=(26,26,26),det=9,bs=(38,38,38),bump=1.,rough=.95,dist=0,vario=(1,1)); fijo=(1,1); M={k:mat(k,C[k],sheen=.35,**fib) for k in('pano','si','no','op')}
M.update({k:mat(k,C[k],(30,30,30),bs=(20,20,20),rough=.8,bump=.5,vario=fijo) for k in C if k[0]=='h'}); M['boton']=mat('boton',('#6b3f1f','#9a6434'),(3,9,3),bs=(20,20,20),rough=.35,bump=.2,coat=.4,vario=fijo); M['hilo']=mat('hilo',('#eadfc4','#fff8e6'),(30,30,30),bs=(20,20,20),rough=.8,bump=.5,vario=fijo); M['hiloo']=mat('hiloo',('#3a2a1c','#5a4330'),(30,30,30),bs=(20,20,20),rough=.8,bump=.5,vario=fijo)
for k,c in dict(rojo=('#a62d22','#cc4637'),azul=('#245299','#3d74c2'),crema=('#dccfb2','#f6edd7'),teja=('#c8681c','#ea8d3a')).items(): M[k]=mat(k,c,sheen=.35,**fib)
X=lambda x:x/100; Y=lambda y:-y/100
def rr(x0,y0,x1,y1,r,n=8,irr=0,sem=0):
    P=[]; R=random.Random(sem or x0*7+y0)
    for cx,cy,a0 in((x1-r,y0+r,-90),(x1-r,y1-r,0),(x0+r,y1-r,90),(x0+r,y0+r,180)):
        for i in range(n+1): a=math.radians(a0+90*i/n); P.append((cx+r*math.cos(a),cy+r*math.sin(a)))
    if irr:
        Q=[]
        for i,p in enumerate(P):
            q=P[(i+1)%len(P)]; d=math.dist(p,q); k=max(1,int(d/7))
            for j in range(k): t=j/k; dx,dy=(q[0]-p[0])/max(d,1e-6),(q[1]-p[1])/max(d,1e-6); w=R.gauss(0,irr); Q.append((p[0]+(q[0]-p[0])*t-dy*w,p[1]+(q[1]-p[1])*t+dx*w))
        P=Q
    return P
def pieza(P,z,h,m,bis=2.2):
    c=bpy.data.curves.new('p','CURVE'); c.dimensions='2D'; c.fill_mode='BOTH'; c.extrude=X(h)/2; c.bevel_depth=X(bis); c.bevel_resolution=3; c.offset=-X(bis); s=c.splines.new('POLY'); s.points.add(len(P)-1); cx=sum(p[0] for p in P)/len(P); cy=sum(p[1] for p in P)/len(P)
    for q,p in zip(s.points,P): q.co=(X(p[0]-cx),Y(p[1]-cy),0,1)
    s.use_cyclic_u=True; c.materials.append(M[m]); o=bpy.data.objects.new('p',c); o.location=(X(cx),Y(cy),X(z+h/2+bis)); col.objects.link(o)
def tubo(P,r,m,cic=False):
    c=bpy.data.curves.new('t','CURVE'); c.dimensions='3D'; c.bevel_depth=X(r); c.bevel_resolution=3; s=c.splines.new('POLY'); s.points.add(len(P)-1); [setattr(q,'co',(X(p[0]),Y(p[1]),X(p[2]),1)) for q,p in zip(s.points,P)]; s.use_cyclic_u=cic; c.use_fill_caps=True; c.materials.append(M[m]); col.objects.link(bpy.data.objects.new('t',c))
def bola(x,y,z,r,m,a=.6): bpy.ops.mesh.primitive_uv_sphere_add(segments=24,ring_count=12,radius=X(r),location=(X(x),Y(y),X(z))); o=bpy.context.object; o.scale=(1,1,a); o.data.materials.append(M[m]); bpy.ops.object.shade_smooth()
# Pespunte: una puntada centrada en la mitad de cada esquina y de ahí en adelante cada 11, para que los trozos casen al repetirse
def puntadas(P,z,m,pas=11,l=6.4,r=1.05,n=None):
    P=P+[P[0]]; D=[0]; [D.append(D[-1]+math.dist(P[i],P[i+1])) for i in range(len(P)-1)]; T=D[-1]; n=n or round(T/pas); pas=T/n; l=l*pas/11 if pas<11 else l
    def en(d): d%=T; i=next(k for k in range(len(D)-1) if D[k+1]>=d); t=(d-D[i])/max(1e-6,D[i+1]-D[i]); return P[i][0]+(P[i+1][0]-P[i][0])*t,P[i][1]+(P[i+1][1]-P[i][1])*t
    for k in range(n): tubo([(*en(k*pas-l/2),z-1.1),(*en(k*pas-l/4),z+.7),(*en(k*pas),z+1),(*en(k*pas+l/4),z+.7),(*en(k*pas+l/2),z-1.1)],r,m)
def borde(x0,y0,x1,y1,r,n=16):   # contorno que empieza en mitad de una esquina
    P=rr(x0,y0,x1,y1,r,n); return P[n//2:]+P[:n//2]
def retal(x,y,m,h,bis,R): pieza(rr(x,y,x+182,y+182,R,8,.3,7),0,h,m,bis); puntadas(borde(x+6.5,y+6.5,x+175.5,y+175.5,9),h+2*bis+.2,'h_'+m,n=60)
retal(20,20,'pano',3.5,2.6,13); retal(222,20,'si',6,3.4,14); retal(424,20,'no',3.8,3.4,14); retal(626,20,'op',3,2.6,12)
pieza(rr(20,222,380,602,2,2),0,3.5,'pano',.5)
# botón de madera con su cerco; insignias de fieltro
bola(450,262,2,25,'boton',.28); tubo([(450+21*math.cos(t*math.pi/24),262+21*math.sin(t*math.pi/24),7.6) for t in range(48)],2.1,'boton',True)
for i,k in enumerate(('rojo','azul','crema','teja')):
    x,y=450+i*76,362; H=lambda r:[(x+r*math.cos(math.radians(30+60*n)),y+r*math.sin(math.radians(30+60*n))) for n in range(6)]; pieza(H(28),0,4,k,2.8); puntadas(H(21.5),9.8,'hiloo' if k=='crema' else 'hilo',n=18,l=4.6,r=.85)
w=bpy.data.worlds.new('w'); sc.world=w; w.use_nodes=True; w.node_tree.nodes['Background'].inputs[0].default_value=(1,.95,.88,1); w.node_tree.nodes['Background'].inputs[1].default_value=.55
s=bpy.data.lights.new('s','SUN'); s.energy=2.9; s.angle=.12; s.color=(1,.93,.82); so=bpy.data.objects.new('s',s); so.rotation_euler=(math.radians(38),math.radians(-34),0); col.objects.link(so)
c=bpy.data.cameras.new('c'); c.type='ORTHO'; c.ortho_scale=8.6; co=bpy.data.objects.new('c',c); co.location=(4.3,-3.1,10); col.objects.link(co); sc.camera=co
sc.render.engine='CYCLES'; sc.cycles.samples=MU; sc.cycles.use_denoising=True; sc.render.film_transparent=True; sc.render.resolution_x=1720; sc.render.resolution_y=1240; sc.render.resolution_percentage=100; sc.view_settings.view_transform='Standard'; sc.render.image_settings.file_format='PNG'; sc.render.image_settings.color_mode='RGBA'; sc.render.filepath=SAL; bpy.ops.render.render(write_still=True)
