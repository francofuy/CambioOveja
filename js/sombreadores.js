// Los doce efectos viven en estos sombreadores. FX(i) vale 1 (encendido) o 0 (apagado); se cambian en Ajustes.
export const EFECTOS = [
  ['Ruido procedural', 'Textura orgánica en tierra, madera y piedra'], ['Mapa de normales', 'Relieve fino sin más geometría'], ['Mapa de rugosidad', 'Zonas mates y zonas que brillan'],
  ['Oclusión ambiental', 'Rincones y uniones más oscuros'], ['Sombras suaves', 'Bordes difuminados en vez de duros'], ['Dispersión de luz', 'Hojas, espigas y velas translúcidas'],
  ['Reflejo plano', 'La isla se refleja en el agua'], ['Cáusticas', 'Luz ondulando bajo el agua'], ['Luz de borde', 'Siluetas recortadas a contraluz'],
  ['Niebla volumétrica', 'Profundidad, bruma y haces del faro'], ['Brillo emisivo', 'Ventanas y brasas que iluminan'], ['Mapeo de tonos', 'Balance de luces y sombras de cine'],
];

// Datos por fotograma, compartidos por todos los programas (std140, 1664 bytes; ver escena.js)
const COMUN = /* glsl */`
precision highp float; precision highp int; precision highp sampler3D; precision highp sampler2DShadow;
layout(std140) uniform Marco {
  mat4 uVP; mat4 uSVP; mat4 uInvVP;
  vec4 uOjo;                      // cámara
  vec4 uSol; vec4 uSolC;          // dirección (w: plano cercano), color (w: plano lejano)
  vec4 uCenit; vec4 uMedio; vec4 uHor; vec4 uReb;   // cielo en tres alturas y rebote (uMedio.w: intensidad; uCenit.w: cuánto se aleja la bruma)
  vec4 uBorde; vec4 uNie;         // luz de borde y niebla (w: fuerza, densidad)
  vec4 uAguaS; vec4 uAguaP;       // agua somera y profunda (uAguaP.w: cáusticas)
  vec4 uFaro; vec4 uHazD; vec4 uHazC;   // lámpara (w: escala de profundidad de las sombras), dirección y color del haz (uHazC.w: estrellas)
  vec4 uTam; vec4 uVarios;        // tamaño de imagen; tiempo, lámparas, paso de la penumbra en x y en y
  vec4 uFx[3]; vec4 uClip;        // efectos; nivel del agua, medio lado de la capa de luz, medio lado de la costa, lado de la luz de borde
  vec4 uLosa[64];                 // por loseta: altura, brillo, apagado (la última, ninguna; uLosa[63].w: cuánta orilla hay ya)
  vec4 uCasa; vec4 uAmbC;         // casa del inicio: cuánto manda su luz, radio de la ola que la borra, techo y caída de la niebla; luz ambiente de la sala
  vec4 uFocoP[3]; vec4 uFocoC[3]; // lámpara, ventana y rebote de la mesa: posición y alcance; color
};
#define T uVarios.x
#define LAMP uVarios.y
#define FX(i) uFx[(i)/4][(i)%4]
float sat(float x){return clamp(x,0.,1.);} vec3 sat(vec3 x){return clamp(x,0.,1.);}
float lum(vec3 c){return dot(c,vec3(.2126,.7152,.0722));}
float ign(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
`;
const CIELO = /* glsl */`
vec3 cielo(vec3 d){
  float h=max(d.z,0.),s=max(dot(d,uSol.xyz),0.); vec3 c=mix(uHor.rgb,uMedio.rgb,smoothstep(0.,.22,h)); c=mix(c,uCenit.rgb,smoothstep(.14,.80,h));
  c+=uSolC.rgb*(.040*pow(s,6.)+.10*pow(s,48.)); return d.z<0.?mix(c,uReb.rgb,smoothstep(0.,-.30,d.z)):c;
}`;
const SOMBRA = (muestras, pcss) => /* glsl */`
uniform sampler2DShadow tSombra; ${pcss ? 'uniform sampler2D tSombraZ;' : ''}
float sombra(vec3 P,float ndl,vec2 px){
  vec3 s=(uSVP*vec4(P,1.)).xyz*.5+.5; if(any(greaterThan(abs(s-.5),vec3(.499)))) return mix(1.-uCasa.x,.7,uAmbC.w); s.z-=(.0010+.0024*(1.-ndl))*uFaro.w;
  if(uAmbC.w>.99) return .7; if(FX(4)<.5) return mix(textureLod(tSombra,s,0.),.7,uAmbC.w);
  float a=ign(px)*6.2831853,rad=3.2,r=0.; vec2 tx=uVarios.zw; mat2 R=mat2(cos(a),sin(a),-sin(a),cos(a));
  ${pcss ? `float zb=0.,nb=0.; for(int i=0;i<6;i++){ float f=float(i)+.5,t=f*2.399963; float z=textureLod(tSombraZ,s.xy+R*vec2(cos(t),sin(t))*sqrt(f/6.)*tx*11.,0.).x; if(z<s.z){ zb+=z; nb++; } }
  if(nb<.5) return mix(1.,.7,uAmbC.w); rad=clamp((s.z-zb/nb)*430./uFaro.w,1.3,15.);` : ''}
  for(int i=0;i<${muestras};i++){ float f=float(i)+.5,t=f*2.399963; r+=textureLod(tSombra,vec3(s.xy+R*vec2(cos(t),sin(t))*sqrt(f/float(${muestras}))*tx*rad,s.z),0.); }
  return mix(r/float(${muestras}),.7,uAmbC.w);   // en el viaje, las sombras de la sala se funden con las de la isla
}`;
// Haces del faro: dos conos opuestos que giran y barren la isla
const HAZ = /* glsl */`
float cono(vec3 P){ vec3 v=P-uFaro.xyz; float d=length(v); v/=d; float c=max(dot(v,uHazD.xyz),dot(v,vec3(-uHazD.xy,uHazD.z))); return smoothstep(.9925,.9990,c)*exp(-d*.075)*smoothstep(.10,.6,d); }
`;
// Luz de la sala del inicio: lámpara colgada, claridad de la ventana y rebote de la mesa
const SALA = /* glsl */`
const vec4 VENTANA=vec4(-17.2,-5.0,-3.6,15.6); const float FONDO=24.; const vec4 MESA=vec4(16.5,-10.6,8.9,-.62);
float bajoMesa(vec3 P,vec3 d){ if(P.z>MESA.w-.25||d.z<=0.) return 1.; vec3 x=P+d*((MESA.w-.5-P.z)/d.z); float e=max(abs(x.x)-MESA.x,max(MESA.y-x.y,x.y-MESA.z)); return .10+.90*smoothstep(-.9,.9,e); }
float cae(float r2,float R){ float k=r2/(R*R); return 1./(1.+k); }
vec3 sala(vec3 P,vec3 N,vec3 Ng,vec3 V,float tras,float ao){
  vec3 s=vec3(0.),d=uFocoP[0].xyz-P; float r2=dot(d,d); vec3 l=d*inversesqrt(r2); float w=tras*.35;
  s+=uFocoC[0].rgb*cae(r2,uFocoP[0].w)*sat((dot(N,l)+w)/(1.+w))*(.05+.95*smoothstep(.02,.52,l.z))*bajoMesa(P,l)*(.45+.55*ao);                 // lámpara: la campana la dirige hacia abajo
  d=uFocoP[1].xyz-P; r2=dot(d,d); l=d*inversesqrt(r2); s+=uFocoC[1].rgb*cae(r2,uFocoP[1].w)*sat(dot(N,l)*.60+.40)*smoothstep(-1.,4.,FONDO-P.y)*mix(1.,bajoMesa(P,l),.7)*ao;   // ventana: luz ancha y suave
  d=uFocoP[2].xyz-P; r2=dot(d,d); l=d*inversesqrt(r2); s+=uFocoC[2].rgb*cae(r2,uFocoP[2].w)*sat(dot(N,l)*.75+.25)*step(MESA.w-.02,P.z)*smoothstep(.0,2.5,P.z-MESA.w)*ao;       // rebote cálido que sube de la mesa
  return s; }
// lo que se refleja dentro: penumbra de la sala, el rectángulo de la ventana y la campana de la lámpara
vec3 entorno(vec3 P,vec3 R,float r){
  vec3 c=uAmbC.rgb*(.50+.35*R.z)*.62; if(R.y>.02){ vec3 x=P+R*((FONDO-P.y)/R.y); float b=.35+r*r*15.,e=max(max(VENTANA.x-x.x,x.x-VENTANA.y),max(VENTANA.z-x.z,x.z-VENTANA.w)); vec2 q=abs(fract((x.xz-VENTANA.xz)/vec2(6.1,6.4)+.5)-.5); float cr=1.-.55*smoothstep(.10,.02,min(q.x,q.y))*(1.-smoothstep(.15,.5,r)); c=mix(c,cielo(normalize(vec3(R.x,R.y,max(R.z,.04))))*cr,smoothstep(b,-b,e)*.92); }
  return c; }
vec3 brilla(vec3 P,vec3 N,vec3 V,float r,vec3 F0){
  vec3 d=uFocoP[0].xyz+vec3(0.,0.,.6)-P; float r2=dot(d,d); vec3 l=d*inversesqrt(r2),H=normalize(l+V); float a=max(r*r,.012),a2=min(1.,a+1.1/sqrt(r2)*.5),nh=sat(dot(N,H)),q=nh*nh*(a*a-1.)+1.;
  return uFocoC[0].rgb*cae(r2,uFocoP[0].w)*smoothstep(.02,.45,l.z)*bajoMesa(P,l)*sat(dot(N,l))*(a*a/(3.14159*q*q))*(a/a2)*(a/a2)*F0*1.6; }
`;
const ENTRADA = /* glsl */`
layout(location=0) in vec3 aP; layout(location=1) in vec3 aN; layout(location=2) in vec2 aM; layout(location=6) in float aA; layout(location=7) in vec4 aQ;   // posición, normal, (material, luz de brasa), oclusión; posición en reposo de lo que lleva esqueleto
layout(location=3) in vec4 iP; layout(location=4) in vec4 iR; layout(location=5) in vec4 iC;   // posición y escala; giro, loseta, modo, semilla; color y brillo
uniform vec4 uCaja; uniform mat3 uGiro; uniform sampler2D tMat;
// viento en hojas y espigas, ondeo de telas, brincos de las ovejas
vec3 coloca(vec3 p,float esp){
  float c=cos(iR.x),s=sin(iR.x),h=max(p.z,0.)*iP.w; vec3 q=mat3(c,s,0.,-s,c,0.,0.,0.,1.)*(uGiro*(p*iP.w))+iP.xyz;
  if(esp==5.||esp==7.) q.xy+=vec2(.055,.022)*(sin(T*1.7+q.x*1.9+q.y*1.3)+.5*sin(T*3.3+q.x*4.1-q.y*2.7+iR.w*6.))*h*(esp==5.?1.6:1.);
  if(esp==8.) q.y+=sin(T*5.+p.x*38.+p.y*30.+iR.w*9.)*.007*iP.w;
  if(iR.z==1.) q.z+=.050+.028*sin(T*3.4);                                                    // pieza por colocar: flota sobre su sitio
  if(iR.z==2.5) q.z+=.013*sin(T*1.5+iR.w*41.)+.006*sin(T*2.3+iR.w*17.+p.x*9.);            // lo que flota
  if(iR.z==2.) q.z+=pow(max(sin(T*1.15+iR.w*55.),0.),26.)*.055;
  q.z+=uLosa[int(iR.y+.5)].x; return q;
}`;

// ---------- sólidos: terreno, piezas y vegetación ----------
export const solidoV = (espejo) => /* glsl */`${COMUN}${ENTRADA}
out vec3 vP; out vec3 vN; out vec3 vL; out vec3 vA; flat out vec4 m0; flat out vec4 m1; flat out vec4 m2; flat out vec4 m3; flat out vec4 vC; flat out vec4 vI;
void main(){
  vec3 p=aP*uCaja.w+uCaja.xyz; int m=int(aM.x+.5); m0=texelFetch(tMat,ivec2(m,0),0); m1=texelFetch(tMat,ivec2(m,1),0); m2=texelFetch(tMat,ivec2(m,2),0); m3=texelFetch(tMat,ivec2(m,3),0);
  vec3 q=coloca(p,m3.w); float c=cos(iR.x),s=sin(iR.x),b=aM.y/255.; vN=mat3(c,s,0.,-s,c,0.,0.,0.,1.)*(uGiro*aN); vP=q; vL=mix(p,aQ.xyz*uCaja.w+uCaja.xyz,aQ.w)*iP.w+iR.w*17.3; vA=vec3(aA,m3.w>13.5&&m3.w<15.5?b:b*b*1.2,p.z*iP.w); vC=iC; vI=vec4(uLosa[int(iR.y+.5)].yz,iR.z,iR.w);
  gl_Position=uVP*vec4(q.xy,${espejo ? '2.*uClip.x-q.z' : 'q.z'},1.);
}`;
// Material: m0 = color 1, frecuencia · m1 = color 2, frecuencia del relieve · m2 = rugosidad mín., máx., relieve, metal (o -translucidez) · m3 = emisión, tipo especial
export const solidoF = ({ muestras = 12, pcss = false, espejo = false, casa = false } = {}) => /* glsl */`${COMUN}
in vec3 vP; in vec3 vN; in vec3 vL; in vec3 vA; flat in vec4 m0; flat in vec4 m1; flat in vec4 m2; flat in vec4 m3; flat in vec4 vC; flat in vec4 vI;
uniform sampler3D tRuido; uniform sampler2D tLuz; layout(location=0) out vec4 sal;
${CIELO}${SOMBRA(muestras, pcss)}${HAZ}${casa ? SALA : ''}
float D(float a,float nh){ float a2=a*a,d=nh*nh*(a2-1.)+1.; return a2/(3.14159*d*d); }
void main(){
  ${espejo ? 'if(vP.z<uClip.x-.004) discard;' : ''}${casa ? 'bool fuera=vI.z>3.5&&vI.z<4.5,dentro=!fuera; float ola=vI.z>3.5?length(vP.xy)-uCasa.y+smoothstep(6.6,5.94,uCasa.y)*40.:9.; if(ola<0.) discard;' : ''}
  vec3 ojo=uOjo.xyz; ${espejo ? 'ojo.z=2.*uClip.x-ojo.z;' : ''} vec3 V=normalize(ojo-vP),N=normalize(vN); float esp=m3.w; if(esp==8.&&dot(N,V)<0.) N=-N; vec3 Ng=N,L=uSol.xyz; float metal=max(m2.w,0.),tras=max(-m2.w,0.);
  // 1 ruido procedural (textura 3D: valor y gradiente), 2 normales, 3 rugosidad
  vec3 q=esp==9.?vL*vec3(.30,1.6,1.6):esp==16.?vL*vec3(1.5,1.5,.30):vL; vec4 a=texture(tRuido,q*m0.w*.16+.13),b=texture(tRuido,q*m1.w*.11+.41);
  float n=mix(.5,smoothstep(.12,.88,(a.x-.5)*1.9+.5+(b.x-.5)*.35),FX(0)); vec3 alb=mix(m0.rgb,m1.rgb,n),gr=((b.yzw*2.-1.)*1.05+(a.yzw*2.-1.)*.35)*m2.z;
  float mate=mix(.66,mix(m2.x,m2.y,smoothstep(.30,.70,b.x)),FX(2)),moja=FX(2)*smoothstep(.085,.0,vP.z+(a.x-.5)*.11)*step(esp,3.5)*step(vI.z,3.5); alb*=1.-.42*moja; mate=mix(mate,.15,moja);
  if(esp==1.){ float k=smoothstep(.40,.60,vP.z+(a.x-.5)*.55)*smoothstep(.36,.62,N.z+(b.x-.5)*.40); alb=mix(alb*(.75+.5*smoothstep(.0,.5,vP.z)),vec3(.86,.90,.97),k); mate=mix(mate,.40,k*FX(2)); gr*=mix(1.15,.45,k); }   // nieve arriba, roca en las paredes
  else if(esp==2.){ gr.x+=cos(vL.x*62.)*.42; alb*=1.-.20*FX(0)*smoothstep(.2,1.,-sin(vL.x*62.)); }                      // surcos del trigal
  else if(esp==3.){ float w=vL.x*2.6+vL.y*66.+(a.x-.5)*16.; gr.y+=cos(w)*.34; alb*=1.+.07*FX(0)*sin(w); }                // rizos de arena
  else if(esp==4.||esp==8.) alb*=vC.rgb;                                                                               // color de quien juega
  else if(esp==6.) alb*=mix(1.05,.90+.35*b.x,FX(0));
  else if(esp==5.||esp==7.) alb*=.82+.36*fract(vI.w*7.31);                                                             // cada árbol, un tono
  if(FX(1)>.5){ gr-=N*dot(gr,N); N=normalize(N-gr*.62); }
  ${casa && !espejo ? `if(esp==14.||esp==15.){   // punto: columnas de uves alrededor del eje de la prenda
    float u=vA.y*(esp==14.?30.:62.),v=(esp==14.?vL.x:vL.z)*3.1,cu=fract(u)-.5,fd=1.-smoothstep(.15,.42,max(fwidth(u)*(1.-step(.6,fwidth(u))),fwidth(v))); float al=pow(abs(cos(3.14159*(v+abs(cu)*1.15))),.8)*(1.-pow(abs(cu)*2.,3.)*.85);
    alb*=mix(1.,.52+.62*al,fd*FX(0)); if(FX(1)>.5){ vec3 px=dFdx(vP),py=dFdy(vP),r1=cross(py,N),r2=cross(N,px); float de=dot(px,r1),hh=al*.085*fd; vec3 g=sign(de)*(dFdx(hh)*r1+dFdy(hh)*r2); N=normalize(abs(de)*N-g); } }` : ''}
  // 4 oclusión: horneada en los vértices y de contacto bajo las piezas
  vec4 lz=texture(tLuz,vP.xy/uClip.y*.5+.5); float ao=vA.x*vA.x*.35+vA.x*.65; if(esp==5.||esp==7.) ao*=.45+.55*smoothstep(.0,.11,vA.z); ao*=1.-min(lz.a,.8)*(1.-smoothstep(.02,.14,vP.z-.10))*step(-2.,vP.z); ao=mix(1.,ao,FX(3));
  // 5 sombras suaves
  float ndl=dot(N,L),so=ndl>-.35?sombra(vP+Ng*.012,sat(dot(Ng,L)),gl_FragCoord.xy):0.; if(esp==12.) so=mix(so,1.,.62);   // las fichas se leen siempre
  ${casa ? 'if(fuera){ so=1.; }' : ''}
  vec3 amb=(mix(uReb.rgb,mix(uMedio.rgb,uCenit.rgb,.45)*.92+uHor.rgb*.12,sat(N.z*.5+.5))+uHor.rgb*.16*(1.-abs(N.z)))*uMedio.w*ao, dif=uSolC.rgb*sat(ndl)*so*(.68+.32*ao);
  // 6 dispersión: la luz atraviesa hojas, espigas y telas
  if(tras>0.&&FX(5)>.5){ float bk=pow(sat(dot(-V,normalize(L+N*.35))),3.); dif=uSolC.rgb*mix(1.,ao,.55)*(sat(ndl*.72+.28)*so*(1.-tras*.35)+tras*(sat(-ndl)*.75+bk*1.5)*(.35+.65*so)*mix(vec3(1.),alb/max(lum(alb),.02),.35)); }
  ${casa ? `if(dentro){ amb=mix(amb,uAmbC.rgb*(.62+.38*N.z)*ao,uCasa.x); dif+=sala(vP,N,Ng,V,tras,ao); } else { amb*=1.5; dif*=1.35; }` : ''}
  float hz=cono(vP); dif+=uHazC.rgb*hz*(.25+.75*sat(dot(N,normalize(uFaro.xyz-vP))))*2.6;
  // 11 brillo emisivo: luz propia, rebote horneado y charcos de luz sobre el suelo
  vec3 em=vec3(0.); if(FX(10)>.5){ float par=.86+.14*sin(T*7.+vP.x*9.)*sin(T*4.3+vP.y*7.); em=m3.rgb*(esp==10.?par:1.)*LAMP; dif+=vec3(1.,.40,.11)*(esp==14.||esp==15.?0.:vA.y)*5.*LAMP*par+lz.rgb*1.6*LAMP*exp(-max(vP.z-.10,0.)*4.5)*step(-2.,vP.z); } else if(m3.r+m3.g+m3.b>0.) alb*=.35;
  vec3 col=alb*(1.-metal)*(amb+dif);
  float r=clamp(mate,.05,1.),al=r*r,k=(r+1.)*(r+1.)/8.; vec3 H=normalize(L+V); float nh=sat(dot(N,H)),nv=sat(dot(N,V))+1e-4,vh=sat(dot(V,H)),nl=sat(ndl); vec3 F0=mix(vec3(.04),alb,metal),F=F0+(1.-F0)*pow(1.-vh,5.);
  col+=uSolC.rgb*so*nl*D(al,nh)/((nv*(1.-k)+k)*(nl*(1.-k)+k))*F*.43;
  vec3 R=reflect(-V,N); col+=${casa ? '(dentro?mix(mix(cielo(R),mix(uMedio.rgb,uHor.rgb,.3),r*.75),entorno(vP,R,r),uCasa.x):mix(cielo(R),mix(uMedio.rgb,uHor.rgb,.3),r*.75))' : 'mix(cielo(R),mix(uMedio.rgb,uHor.rgb,.3),r*.75)'}*(F0+(max(vec3(1.-r),F0)-F0)*pow(1.-nv,5.))*ao*mix(.35,1.,metal)*(1.-r*.45);
  ${casa ? 'if(dentro) col+=brilla(vP,N,V,r,F0)*uCasa.x;' : ''}
  if(esp==11.){ col=vC.rgb*(.86+.14*sin(T*3.4)); em=vec3(0.); }                                 // marcas de los sitios válidos
  else if(vC.a>0.) col+=vC.rgb*vC.a*(.45+.35*sin(T*3.4));
  ${espejo ? '' : `// 8 cáusticas que suben por los cantos junto al agua
  if(FX(7)>.5&&vP.z<.10&&Ng.z<.6&&vI.z<3.5){ float w=texture(tRuido,vec3(vP.xy*.42+vP.z*.3,T*.035)).x+texture(tRuido,vec3(vP.yx*.55-vP.z*.4,.5-T*.03)).x-1.; col+=alb*uSolC.rgb*uAguaP.w*.50*pow(sat(1.-abs(w)*9.),3.)*smoothstep(.10,-.02,vP.z); }
  // 9 luz de borde: parte de superficie (el contorno se traza en el acabado)
  if(FX(8)>.5) col+=uBorde.rgb*uBorde.w*pow(1.-nv,3.2)*sat(N.z*.5+.6)*sat(dot(N,normalize(vec3(-L.x*.4,1.,.55)))*.7+.35)*.62*ao*(alb*.75+.12);`}
  col=col*(1.-vI.y*.55)+vec3(1.,.62,.24)*vI.x*1.9*alb; ${casa ? 'if(ola<1.6) col=mix(uAguaS.rgb*uMedio.w*.9+uBorde.rgb*1.4*smoothstep(.55,.0,ola),col,smoothstep(.1,1.6,ola));' : ''} sal=vec4(col+em,1.);
}`;
export const profV = /* glsl */`${COMUN}${ENTRADA}
flat out float vF; out vec2 vS; void main(){ float esp=texelFetch(tMat,ivec2(int(aM.x+.5),3),0).w; vF=(iR.z==1.?1.:0.)+(esp==11.||iR.z==4.?1.:0.); vec3 q=coloca(aP*uCaja.w+uCaja.xyz,esp); vS=iR.z>3.5&&uCasa.y>6.?q.xy/uCasa.y:vec2(9.); gl_Position=uSVP*vec4(q,1.); }`;
export const profF = /* glsl */`precision highp float; flat in float vF; in vec2 vS; layout(location=0) out vec4 s; void main(){ if(vF>.5||dot(vS,vS)<1.) discard; s=vec4(1.); }`;

// ---------- agua: superficie, fondo refractado, cáusticas, reflejo y espuma ----------
export const aguaV = /* glsl */`${COMUN} layout(location=0) in vec2 aP; out vec3 vP; void main(){ vP=vec3(aP,uClip.x); gl_Position=uVP*vec4(vP,1.); }`;
export const aguaF = ({ muestras = 6, casa = false } = {}) => /* glsl */`${COMUN}
in vec3 vP; uniform sampler3D tRuido; uniform sampler2D tCosta; uniform sampler2D tReflejo; uniform sampler2D tLuz; layout(location=0) out vec4 sal;
${CIELO}${SOMBRA(muestras, false)}${HAZ}${casa ? SALA : ''}
float costa(vec2 p){ vec2 u=p/uClip.z*.5+.5,e=abs(u-.5); vec2 c=texture(tCosta,u).xy; return mix(mix(c.y,c.x,uLosa[63].w),3.,smoothstep(.40,.495,max(e.x,e.y))); }   // al nacer la isla, la orilla crece desde la tierra
float red(vec2 p,float t){ vec3 a=texture(tRuido,vec3(p*.21,t*.020)).xyz; vec2 q=p+(a.yz-.5)*.60; float u=texture(tRuido,vec3(q*.23+.1,t*.030+.3)).x,v=texture(tRuido,vec3(q.yx*.31-.2,.7-t*.026)).x; return pow(sat(1.-abs(u-v)*5.2),7.); }
void main(){
  ${casa ? 'float rad=length(vP.xy); if(rad>uCasa.y) discard;' : ''}
  vec3 V=uOjo.xyz-vP; float dist=length(V),orilla=costa(vP.xy),cerca=smoothstep(26.,7.,dist); V/=dist;
  vec3 g=(texture(tRuido,vec3(vP.xy*.115+vec2(T*.008,T*.004),T*.012)).yzw*2.-1.)*.55+(texture(tRuido,vec3(vP.xy*.34-vec2(T*.014,-T*.006),T*.020+.4)).yzw*2.-1.)*.34*cerca+(texture(tRuido,vec3(vP.xy*1.1+vec2(T*.02,0.),T*.03+.2)).yzw*2.-1.)*.12*cerca;
  if(FX(1)<.5) g*=.15; vec3 N=normalize(vec3(-g.xy*.42*mix(.55,1.,smoothstep(0.,.8,orilla)),1.)),Ns=normalize(vec3(N.xy*.30,1.));
  // rayo refractado hasta el fondo
  vec3 rd=refract(-V,Ns,1./1.33); vec2 ir=rd.xy/max(-rd.z,.25); float pr=.22+.62*smoothstep(0.,1.7,orilla)+2.3*smoothstep(.9,3.6,orilla); vec2 fp=vP.xy+ir*pr; float o2=costa(fp); pr=.22+.62*smoothstep(0.,1.7,o2)+2.3*smoothstep(.9,3.6,o2); fp=vP.xy+ir*pr;
  float hueco=1.-smoothstep(.028,.055,orilla),camino=pr*(1.+1./max(V.z,.3))*.72; vec4 rr=texture(tRuido,vec3(fp*.38,.2)),rf=texture(tRuido,vec3(fp*2.1,.6)); float so=sombra(vec3(fp,uClip.x),1.,gl_FragCoord.xy);
  vec3 arena=mix(vec3(.34,.27,.17),vec3(.66,.56,.38),mix(.5,sat((rr.x-.5)*2.2+.5+(rf.x-.5)*.5),FX(0)))*(.62+.38*smoothstep(-.02,.45,o2))*mix(1.,.8+.4*rf.x,FX(0));
  vec3 luz=uSolC.rgb*uSol.z*.60*(.25+.75*so)+uMedio.rgb*uMedio.w*.55; ${casa ? 'vec3 lsala=uAmbC.rgb+sala(vP,vec3(0.,0.,1.),vec3(0.,0.,1.),V,0.,1.); luz=mix(luz,uSolC.rgb*uSol.z*.60*so+lsala*.55,uCasa.x);' : ''}
  if(FX(7)>.5) luz+=uSolC.rgb*uAguaP.w*(red(fp*1.02,T)+.45*red(fp*1.9+3.7,T*1.3))*1.55*(.2+.8*so)*smoothstep(-.05,.35,o2)*smoothstep(2.5,.6,o2);   // 8 cáusticas
  if(FX(10)>.5) luz+=texture(tLuz,vP.xy/uClip.y*.5+.5).rgb*1.2*LAMP;
  vec3 masa=uAguaP.rgb*${casa ? 'mix(uSolC.rgb*.16*(.5+.5*so)+uMedio.rgb*uMedio.w*.9,uSolC.rgb*.16*so+lsala*.8,uCasa.x)' : '(uSolC.rgb*.16*(.5+.5*so)+uMedio.rgb*uMedio.w*.9)'}*1.6,col=mix(masa,arena*luz*pow(max(uAguaS.rgb,vec3(.003)),vec3(camino*.72)),exp(-camino*.62));
  // 7 reflejo plano
  vec3 R=reflect(-V,N); vec3 re=cielo(normalize(vec3(R.xy,abs(R.z)+.03))); ${casa ? 're=mix(re,entorno(vP,normalize(vec3(R.xy,abs(R.z)+.03)),.12),uCasa.x);' : ''} float F=(.02+.98*pow(1.-sat(dot(N,V)),5.))*.93;
  if(FX(6)>.5){ vec4 rx=texture(tReflejo,gl_FragCoord.xy*uTam.zw+N.xy*vec2(.055,.085)*mix(1.,.45,smoothstep(8.,24.,dist))); re=mix(re,rx.rgb/max(rx.a,.01),rx.a); F=max(F,rx.a*mix(.44,.13,smoothstep(.36,.92,V.z))); } else re=mix(uMedio.rgb,uHor.rgb,.4)*.8;
  col=mix(col,re,sat(F)); float nh=sat(dot(N,normalize(uSol.xyz+V))); float lob=pow(nh,110.),hilo=red(vP.xy*1.25+g.xy*.35,T*1.5)+.55*red(vP.yx*2.3+4.1,T*1.9);
  float lejos=smoothstep(7.,19.,dist); col+=uSolC.rgb*(lob*hilo*mix(1.3,.16,lejos)*mix(1.,smoothstep(.40,.72,rr.x),lejos)+pow(nh,60.)*mix(.020,.034,lejos))*(.25+.75*so);   // destellos del astro, partidos por las olas
  col+=uHazC.rgb*cono(vP)*(.012+uAguaS.rgb*.05); ${casa ? 'col+=brilla(vP,N,V,.16,vec3(.05))*uCasa.x;' : ''}
  // espuma en la orilla
  float ola=.045+.03*sin(T*.9+rr.x*9.+vP.x*1.7)+.05*(rf.x-.5),esq=smoothstep(ola+.05,ola-.015,abs(orilla-.065))*smoothstep(.35,.62,rf.x+.20*sin(T*.6+vP.y*3.)),l2=smoothstep(.030,0.,abs(orilla-.22-.06*sin(T*.5+rr.x*7.)))*smoothstep(.52,.72,rf.x);
  ${casa ? 'if(uCasa.y>6.1){ float an=atan(vP.y,vP.x),fr=uCasa.y-rad+.55*sin(an*5.+T)+.34*sin(an*11.-T*1.7)+.20*sin(an*23.+T*3.); col=mix(col,uSolC.rgb*.13+uMedio.rgb*uMedio.w*.5+uBorde.rgb*.5,sat(smoothstep(1.7,.15,fr)+smoothstep(6.5,.8,fr)*red(vP.xy*.8,T*2.)*1.1)*.9*smoothstep(6.1,8.5,uCasa.y)); }   // cresta de la ola' : ''}
  sal=vec4(mix(col,uSolC.rgb*.13*(.4+.6*so)+uMedio.rgb*uMedio.w*.45,sat(esq*.75+l2*.42)*(1.-hueco))*(1.-hueco*.80),1.);   // las juntas entre losetas quedan en sombra
}`;

// ---------- cielo ----------
export const pantV = (prof) => /* glsl */`precision highp float; out vec2 vU; void main(){ vec2 p=vec2(float((gl_VertexID<<1)&2),float(gl_VertexID&2)); vU=p; gl_Position=vec4(p*2.-1.,${prof},1.); }`;
export const cieloF = /* glsl */`${COMUN}
in vec2 vU; layout(location=0) out vec4 sal; uniform sampler3D tRuido; ${CIELO}
void main(){ vec4 q=uInvVP*vec4(vU*2.-1.,1.,1.); vec3 d=normalize(q.xyz/q.w-uOjo.xyz),c=cielo(d);
  if(d.z>.005){ vec2 p=d.xy/(d.z+.16); float n=texture(tRuido,vec3(p*.10+T*.0008,.3)).x*.65+texture(tRuido,vec3(p*.27-T*.001,.6)).x*.35,k=smoothstep(.50,.80,n)*smoothstep(.01,.20,d.z); c=mix(c,mix(uHor.rgb,uMedio.rgb,.35)*1.15+uSolC.rgb*.05*pow(max(dot(d,uSol.xyz),0.),3.),k*.55);
    if(uHazC.w>0.){ float h=fract(sin(dot(floor(d*170.),vec3(12.9898,78.233,37.719)))*43758.5453); c+=vec3(.9,.95,1.)*step(.9965,h)*(.4+.6*sin(T*2.+h*900.))*uHazC.w*smoothstep(.02,.25,d.z)*(1.-k); } }
  sal=vec4(c,1.); }`;

// ---------- 10 niebla volumétrica: marcha de rayos con el mapa de sombras y los haces del faro ----------
export const nieblaF = ({ pasos = 14 } = {}) => /* glsl */`${COMUN}
in vec2 vU; uniform sampler2D tProf; uniform sampler3D tRuido; uniform sampler2DShadow tSombra; layout(location=0) out vec4 sal; ${HAZ}
void main(){ vec4 q=uInvVP*vec4(vU*2.-1.,texture(tProf,vU).x*2.-1.,1.); vec3 O=uOjo.xyz,d=q.xyz/q.w-O; float L=length(d); d/=L; L=min(L,mix(46.,92.,uCasa.x));
  float t0=O.z>uCasa.z&&d.z<0.?min((uCasa.z-O.z)/d.z,L):0.,paso=(L-t0)/float(${pasos}),j=ign(gl_FragCoord.xy),tr=1.,mu=dot(d,uSol.xyz),g=.55,ph=(1.-g*g)/pow(1.+g*g-2.*g*mu,1.5)*.26; vec3 luz=vec3(0.),cs=uSolC.rgb*ph*.42+uNie.rgb*.62;
  for(int i=0;i<${pasos};i++){ vec3 p=O+d*(t0+(float(i)+j)*paso); float n=texture(tRuido,vec3(p.xy*.055+vec2(T*.0035,0.),p.z*.09+T*.002)).x,k=exp(-max(p.z,0.)*uCasa.w)*(uAguaS.w+(1.-uCasa.x)*.115*smoothstep(4.8,13.,length(p.xy*vec2(.92,1.))+p.y*.22-uCenit.w)*smoothstep(.28,.72,n))*uNie.w;
    vec3 s=(uSVP*vec4(p,1.)).xyz*.5+.5; float so=all(lessThan(abs(s-.5),vec3(.499)))?textureLod(tSombra,s,0.):1.-uCasa.x,e=exp(-k*paso); luz+=tr*paso*(mix(uNie.rgb*.55*(1.-.93*uCasa.x),cs*(1.+1.6*uCasa.x),.25*(1.-uCasa.x)+(.75+.25*uCasa.x)*so)*k+uHazC.rgb*cono(p)*(.018+k*.45)); tr*=e; }
  sal=vec4(luz,tr); }`;

// ---------- acabado: resplandor, contorno, niebla, tono ----------
export const brilloF = /* glsl */`precision highp float; in vec2 vU; uniform sampler2D tA; uniform vec4 uP; layout(location=0) out vec4 sal;   // uP: texel, modo (0 baja, 1 umbral, 2 sube), parámetro
void main(){ vec2 t=uP.xy; vec3 c=vec3(0.); float ws=0.;
  if(uP.z>1.5){ for(int x=-1;x<=1;x++) for(int y=-1;y<=1;y++) c+=texture(tA,vU+vec2(x,y)*t).rgb*(2.-abs(float(x)))*(2.-abs(float(y)))/16.; sal=vec4(c*uP.w,1.); return; }
  for(int i=0;i<5;i++){ vec2 o=i==4?vec2(0.):vec2(i%2==0?-1.:1.,i<2?-1.:1.)*t; vec3 s=min(texture(tA,vU+o).rgb,vec3(24.)); float w=1.; if(uP.z>.5){ float l=max(s.r,max(s.g,s.b)); s*=smoothstep(uP.w,uP.w*2.4,l); w=1./(1.+l*.25); } c+=s*w; ws+=w; } sal=vec4(c/ws,1.); }`;
export const finalF = /* glsl */`${COMUN}
in vec2 vU; uniform sampler2D tCol; uniform sampler2D tProf; uniform sampler2D tNie; uniform sampler2D tBri; uniform vec4 uAcab; uniform vec3 uSomT; uniform vec3 uLuzT; uniform vec4 uDesen; uniform vec3 uVelo; layout(location=0) out vec4 sal;   // uAcab: exposición, saturación, contraste, grosor del borde · uDesen: desenfoque, fuerza del velo de color
float lin(float z){ return uSol.w*uSolC.w/(uSolC.w-z*(uSolC.w-uSol.w)); }
vec3 agx(vec3 v){ v=mat3(.842479062253094,.0423282422610123,.0423756549057051,.0784335999999992,.878468636469772,.0784336,.0792237451477643,.0791661274605434,.879142973793104)*v;
  v=(clamp(log2(max(v,vec3(1e-10))),-12.47393,4.026069)+12.47393)/16.499999; vec3 x2=v*v,x4=x2*x2; return 15.5*x4*x2-40.14*x4*v+31.96*x4-6.868*x2*v+.4298*x2+.1191*v-.00232; }
vec3 agxFin(vec3 v){ return mat3(1.19687900512017,-.0528968517574562,-.0529716355144438,-.0980208811401368,1.15190312990417,-.0980434501171241,-.0990297440797205,-.0989611768448433,1.15107367264116)*v; }
void main(){ vec2 px=uTam.zw; vec3 c=texture(tCol,vU).rgb; float d0=lin(texture(tProf,vU).x),co=uDesen.w>0.?min(abs(d0-uDesen.z)/d0*uDesen.w,uDesen.w*.42):0.;
  if(uDesen.x>0.){ float n=1.; for(int i=0;i<18;i++){ float f=float(i)+.5,a=f*2.399963; c+=min(texture(tCol,vU+vec2(cos(a),sin(a))*sqrt(f/18.)*px*uDesen.x).rgb,vec3(6.)); n++; } c/=n; }
  else { if(co>.9){ float n=1.; for(int i=0;i<14;i++){ float f=float(i)+.5,a=f*2.399963; vec2 q=vU+vec2(cos(a),sin(a))*sqrt(f/14.)*px*co; float d1=lin(texture(tProf,q).x),w=d1>d0-1.5?1.:smoothstep(.6,2.,min(abs(d1-uDesen.z)/d1*uDesen.w,uDesen.w*.42)); c+=min(texture(tCol,q).rgb,vec3(9.))*w; n+=w; } c/=n; }
  if(FX(8)>.5&&d0<uSolC.w*.45){ float e=0.; vec2 dir=normalize(vec2(uClip.w,.80)); for(int i=1;i<=3;i++){ float d1=lin(texture(tProf,vU+dir*px*float(i)*uAcab.w).x); e+=smoothstep(.10,.55,d1-d0)*(1.-float(i-1)*.28); } c+=uBorde.rgb*uBorde.w*sat(e*.60)*(.22+1.15*min(c,vec3(1.2)))*(1.-.62*uCasa.x); } }   // 9 contorno a contraluz
  if(FX(9)>.5){ vec4 n=vec4(0.); vec2 nt=1./vec2(textureSize(tNie,0)); for(int i=0;i<9;i++) n+=texture(tNie,vU+(vec2(i%3,i/3)-1.)*nt*1.25)/9.; c=c*n.a+n.rgb; }
  if(FX(10)>.5) c+=texture(tBri,vU).rgb*.55*(.6+.4*min(LAMP,1.6));
  vec2 q=vU-.5; c*=uAcab.x*(1.-dot(q,q)*.62);
  if(FX(11)>.5){ c=agx(c); float l=lum(c); c=mix(vec3(l),c,uAcab.y*1.16); c=mix(vec3(.46),c,uAcab.z*1.10); c*=mix(uSomT,uLuzT,smoothstep(.15,.75,l)); c=sat(agxFin(sat(c))); }   // 12 mapeo de tonos
  else c=pow(sat(c),vec3(1./2.2));
  sal=vec4(mix(c,uVelo,uDesen.y)+(ign(gl_FragCoord.xy+T*3.)-.5)/160.,1.); }`;

// ---------- luz y contacto sobre el tablero: manchas suaves en una textura vista desde arriba ----------
export const manchaV = /* glsl */`precision highp float; layout(location=0) in vec2 aP; layout(location=1) in vec4 iA; layout(location=2) in vec4 iB; uniform float uL; out vec2 vQ; flat out vec4 vB;   // iA: x, y, medio ancho, giro · iB: color, o (fuerza, 0, 0, medio alto) si es contacto
void main(){ vQ=aP; vB=iB; float c=cos(iA.w),s=sin(iA.w); vec2 q=aP*vec2(iA.z,iB.w>0.?iB.w:iA.z); gl_Position=vec4((vec2(c*q.x-s*q.y,s*q.x+c*q.y)+iA.xy)/uL,0.,1.); }`;
export const manchaF = /* glsl */`precision highp float; in vec2 vQ; flat in vec4 vB; layout(location=0) out vec4 s; void main(){ float d=length(vQ); s=vB.w>0.?vec4(0.,0.,0.,vB.x*smoothstep(1.,.35,mix(d,max(abs(vQ.x),abs(vQ.y)),.5))):vec4(vB.rgb*exp(-d*d*3.2)*smoothstep(1.,.55,d),0.); }`;

// ---------- cartas con relieve: malla desplazada por la profundidad y luz con el mapa de normales ----------
export const cartaV = /* glsl */`precision highp float; layout(location=0) in vec3 aP; uniform mat4 uM; uniform mat4 uCVP; uniform sampler2D tN; uniform float uAlto; out vec2 vU; out vec3 vW; out mat3 vR;
void main(){ vU=aP.xy*.5+.5; vec2 e=smoothstep(vec2(1.),vec2(.95),abs(aP.xy)); float h=(textureLod(tN,vU,1.5).b-.42)*uAlto*e.x*e.y; vec4 w=uM*vec4(aP.xy*vec2(1.,1.4),aP.z>.5?h:-.035,1.); vW=w.xyz; vR=mat3(uM); gl_Position=uCVP*w; }`;
export const cartaF = /* glsl */`precision highp float; in vec2 vU; in vec3 vW; in mat3 vR; uniform sampler2D tC; uniform sampler2D tN; uniform sampler2D tD; uniform vec3 uOjoC; uniform vec3 uLuzC; uniform vec4 uTono; layout(location=0) out vec4 sal;
void main(){ vec3 V=normalize(uOjoC-vW),eje=normalize(vR[2]); bool cara=dot(eje,V)>0.; vec4 c=cara?texture(tC,vU):texture(tD,vec2(1.-vU.x,vU.y)); if(c.a<.5) discard; vec2 xz=texture(tN,vU).rg*2.-1.; vec3 n=cara?normalize(vec3(xz*.95,sqrt(max(1.-dot(xz,xz),.03)))):vec3(0.,0.,-1.);
  vec3 N=normalize(vR*n),L=normalize(uLuzC-vW),H=normalize(L+V),a=pow(c.rgb/c.a,vec3(2.2)); float dif=dot(N,L)*.5+.5,mx=max(a.r,max(a.g,a.b)),mn=min(a.r,min(a.g,a.b)),g=smoothstep(.25,.75,mx)*(1.-smoothstep(.0,.55,(mx-mn)/max(mx,.01))*.6),sp=pow(max(dot(N,H),0.),mix(18.,64.,g))*(.12+.7*g);
  // el render ya trae sus luces: aquí se suma lo que cambia al inclinarla
  vec3 col=a*(.45+1.05*dif*dif)*uTono.rgb+vec3(1.,.93,.82)*sp*.8+uTono.rgb*pow(1.-max(dot(N,V),0.),3.)*.08; sal=vec4(pow(clamp(col,0.,1.),vec3(1./2.2))*uTono.a,uTono.a); }`;
