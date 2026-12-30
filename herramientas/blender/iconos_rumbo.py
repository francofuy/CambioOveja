# Iconos de «Rumbo incierto». Lo ejecuta iconos.py: toma las figuras de amplia_rumbo.py y las dibuja en grande
_r=open('amplia_rumbo.py').read(); _t=open('amplia.py').read(); trozo=lambda t,i,f:t[t.index(i):t.index(f,t.index(i)+5)]
exec(trozo(_t,'def mete(b,q,x,y,z,s=1,g=0):','def roca_isla')); exec(trozo(_r,'def inclina','# ---------- gente')); exec(trozo(_r,'def persona_','def bulto(')); exec(trozo(_r,'def atun_',"if quiere('atun')"))
for k_,a_ in (('lomo',((.022,.055,.105),(.060,.135,.215),11)),('piel',((.50,.27,.15),(.74,.46,.29),7)),('ambar',((.62,.20,.015),(1.,.56,.09),5)),('plataR',((.46,.52,.56),(.80,.84,.87),12)),('telaV',((.10,.32,.34),(.16,.44,.46),6))): nm(k_,*a_,**dict(lomo=dict(rough=(.14,.36),metal=.3,bump=.35,bscale=60,coat=.4),piel=dict(rough=(.5,.8),bump=.2),ambar=dict(rough=(.06,.18),bump=.2,bscale=14,coat=.9,emit=(1,.42,.07),es=.35),plataR=dict(rough=(.16,.40),metal=.5,bump=.4,bscale=70),telaV=dict(rough=(.8,1.),bump=.4,bscale=60))[k_])
for n_,m_ in (('plata','plataR'),('doblon','oro'),('sal','lana'),('corte1','corte1'),('telaC','lanaL'),('telaA','telaV'),('telaB','rojo')): M.setdefault(n_,M[m_])
def i_familia(b):
    persona_(b,-.23,.10,-.60,9.6,-.12,'rojo','cuerda'); persona_(b,.25,.12,-.60,9.0,.14,'rojo','lana'); persona_(b,.03,-.24,-.60,5.9,0,'marfil','telaA'); b.blob((-.30,-.30,-.47),.135,'cuerda',(1,.95,1.05),amp=.22,sub=3,seed=3); b.cyl((-.30,-.30,-.36),.050,.066,.055,'cuerda',12); pon(b,'i',True); return 0,-.10,1.24,.16,-.10
def i_tripulacion(b):
    remo=lambda q:(cil(q,(.0245,-.0150,-.004),(.0330,-.0060,.108),.0032,.0030,'madera',10),elip(q,(.0338,-.0050,.112),(.0085,.0032,.0170),'corte1',-.08,3),torno(q,[(.0262,.016),(.0248,.019),(.0232,.0245),(.0236,.0270)],(0,0,0),'lana',26),torno(q,[(.0212,.032),(.0205,.0345),(.0185,.0400),(.0186,.0425)],(0,0,0),'lana',26))
    persona_(b,-.05,0,-.58,11.6,.10,'oscura','rojo',remo); pon(b,'i',True); return .03,.05,1.50,.12,-.10
def i_atun(b): atun_(b,.05,0,.02,6.4,-.10,.26); [elip(b,(x,-.10,z),(r,.05,r*.8),'lanaL',0,3,.3,6,k) for k,(x,z,r) in enumerate(((-.44,-.40,.10),(-.28,-.46,.12),(-.08,-.47,.10),(.12,-.45,.12),(.32,-.42,.10),(.47,-.36,.07)))]; pon(b,'i',True); return 0,-.02,1.36,.10,-.20
def i_ambar(b):
    caja(b,(0,.02,-.34),(.86,.56,.30),'oscura'); [caja(b,(q*.40,.02,-.34),(.075,.60,.325),'oro') for q in(-1,1)]; caja(b,(0,-.28,-.31),(.14,.05,.15),'oro'); R=random.Random(4)
    [elip(b,(R.uniform(-.27,.27),R.uniform(-.14,.20),-.16+.05*(k%2)),(R.uniform(.12,.17),.13,R.uniform(.10,.13)),'ambar',R.random(),3,.30,5,k) for k in range(8)]; elip(b,(.0,-.02,.13),(.27,.23,.25),'ambar',.3,3,.26,4,5); pon(b,'i',False,.018); return 0,-.04,1.24,.24,-.26
def i_calas(b):   # la bandera de los corsarios
    cil(b,(-.50,0,-.66),(-.50,0,.60),.040,.032,'madera',14); elip(b,(-.50,0,.64),(.058,.058,.058),'oro',0,3); n=16; v=[]; f=[]
    for i in range(n+1):
        for j in range(9): u,w=i/n,j/8; v.append((-.47+1.02*u,.060*math.sin(u*7.2)*(.35+u)-.05*u,.54-.86*w+(.09*(1 if round(u*n)%4 else 0) if j==8 else 0)-.05*u))
    f=[(i*9+j,i*9+j+1,(i+1)*9+j+1,(i+1)*9+j) for i in range(n) for j in range(8)]; b.add(v,f,'num'); b.add([(p[0],p[1]+.022,p[2]) for p in v],[q[::-1] for q in f],'num'); q=B(); cabeza_oveja(q,(.03,-.13,.10),.86); mete(b,q,0,0,0,1); pon(b,'i',True); return .02,.0,1.50,.05,-.12
def i_gallardete(b):   # lo lleva quien va por delante en un encargo
    cil(b,(-.44,0,-.68),(-.44,0,.62),.042,.034,'madera',14); elip(b,(-.44,0,.66),(.062,.062,.062),'oro',0,3); n=18; v=[]; k=7
    for i in range(n+1):
        u=i/n; h_=.34*(1-.42*u); [v.append((-.41+1.02*u-(.20*(1-abs(j/(k-1)*2-1)) if i==n else 0),.055*math.sin(u*6.6)*(.3+u),.24+h_*(1-2*j/(k-1)))) for j in range(k)]
    f=[(i*k+j,i*k+j+1,(i+1)*k+j+1,(i+1)*k+j) for i in range(n) for j in range(k-1)]; b.add(v,f,'rojo'); b.add([(p[0],p[1]+.022,p[2]) for p in v],[q[::-1] for q in f],'rojo'); cil(b,(-.09,-.02,.24),(-.09,-.095,.24),.215,.215,'oro',30); cil(b,(-.09,-.09,.24),(-.09,-.110,.24),.170,.170,'esmalteA',30); estrella_(b,(-.09,-.10,.24),.135,'oro',-.045); pon(b,'i',True); return .06,.0,1.50,.05,-.12
def i_nave(b):
    c_=trozo(_r,"b=B(); n=17;","    limpia(); me=b.mesh('nave')").replace('\n    ','\n'); g_=dict(globals()); g_['tubo_']=tubo; g_['doble']=lambda V,F,m,q=None,e=.0014:None; exec(c_,g_); w=g_['b']; mete(b,w,0,0,-.42,2.75,0); me=b.mesh('i'); k_=[b.names.index(x) for x in('vrojo','lana')]; me.polygons.foreach_set('use_smooth',[p in k_ for p in b.m]); put(me); return .08,.06,1.32,.42,-.55
