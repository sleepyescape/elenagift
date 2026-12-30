import * as T from 'three';
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
export const angles=[-.635,1.90,-2.16],heights=[.195,.29,.12];
export function createScene(portrait){
const {sin,cos,PI}=Math;
const scene=new T.Scene(),camera=new T.OrthographicCamera(-1.22,1.22,1.22,-1.22,.1,14);
camera.position.z=6;
function group(parent){const g=new T.Group();parent.add(g);return g}
function mesh(g,shape,mat,x=0,y=0,z=0){
 const m=new T.Mesh(shape,mat);g.add(m);m.position.set(x,y,z);return m
}
// A studio environment painted on a reflective sphere. The same highlights
// travel along the different surface normals on the plinth, ribbon and lid.
function material(stops){
 const c=document.createElement('canvas');c.width=c.height=512;
 const ctx=c.getContext('2d'),grad=ctx.createLinearGradient(64,0,448,512);
 stops.forEach((s,i)=>grad.addColorStop(i/(stops.length-1),s));
 ctx.fillStyle=grad;ctx.fillRect(0,0,512,512);
 for(const [x,y,a,b,r,color] of [[115,118,175,26,-.77,'#ffffffcd'],[382,235,220,43,.27,'#fff5cd88'],[284,378,152,12,-.36,'#ffecbacd'],[130,245,30,173,.34,'#13072880']]){
   ctx.save();ctx.translate(x,y);ctx.rotate(r);ctx.scale(a,b);
   const spot=ctx.createRadialGradient(0,0,0,0,0,1);
   spot.addColorStop(0,color);spot.addColorStop(1,'#ffffff00');
   ctx.fillStyle=spot;ctx.fillRect(-1,-1,2,2);ctx.restore()
 }
 const matcap=texture(c);
 return new T.MeshMatcapMaterial({matcap,side:T.DoubleSide});
}
const gold=material(['#674030','#fff0ad','#b17339','#ffe2a8','#fff5dc','#ac6329','#ffdb88','#613217','#fff1ac','#c18348','#fff1ba']);
const jewel=material(['#09091f','#c9bffa','#3d2c68','#160c46','#453487','#10082e','#30226c','#b6adff','#37265a']);
const globe=group(scene),village=group(globe),base=group(village),gift=group(scene);
const box=(g,w,h,d,m,x,y,z,r=.035)=>mesh(g,new RoundedBoxGeometry(w,h,d,2,r),m,x,y,z);
const matte=color=>new T.MeshStandardMaterial({color,roughness:.72});
const unlit=color=>new T.MeshBasicMaterial({color});
const snowWhite=matte(0xfafaff),pine=matte(0x084d54),red=matte(0xc52040),blue=matte(0x151845),wood=matte(0x75283c),light=unlit(0xffca70);
scene.add(new T.HemisphereLight(0xfaf2ff,0x787abb,1.37));
const sun=new T.DirectionalLight(0xffedcd,1.85);sun.position.set(-4,7,5);scene.add(sun);
sun.castShadow=true;
Object.assign(sun.shadow.camera,{left:-1.45,right:1.45,bottom:-1.45,top:1.45,near:6,far:14});
sun.shadow.camera.updateProjectionMatrix();sun.shadow.mapSize.set(1024,1024);sun.shadow.normalBias=.006;
sun.shadow.bias=-.00035;sun.shadow.radius=3;
const rim=new T.DirectionalLight(0x97c6ff,2.21);rim.position.set(1,3,-4);scene.add(rim);
function texture(c){
 const {width:w,height:h}=c,data=c.getContext('2d').getImageData(0,0,w,h).data;
 const pixels=new Uint8Array(data.length);
 for(let y=0;y<h;y++)pixels.set(data.subarray(y*4*w,(y+1)*4*w),(h-1-y)*4*w);
 const tex=new T.DataTexture(pixels,w,h);tex.colorSpace=T.SRGBColorSpace;
 tex.generateMipmaps=true;tex.minFilter=T.LinearMipmapLinearFilter;tex.magFilter=T.LinearFilter;tex.needsUpdate=true;
 return tex
}
function ink(w,h,paint){
 const c=document.createElement('canvas');c.width=w;c.height=h;
 paint(c.getContext('2d'));
 return new T.MeshBasicMaterial({map:texture(c)})
}
const ball=(g,r,m,x,y,z)=>mesh(g,new T.SphereGeometry(r,r>.1?48:18,r>.1?32:12),m,x,y,z);
const ring=(g,r,t,m,x,y,z)=>mesh(g,new T.TorusGeometry(r,t,8,90),m,x,y,z);

function finish(m,frequency,amplitude){
 m.onBeforeCompile=shader=>{
   shader.vertexShader='varying vec3 fabric;\n'+shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n fabric=position;');
   shader.fragmentShader='varying vec3 fabric;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
    #include <color_fragment>
    vec3 grain=fract(floor(fabric*${frequency.toFixed(1)})*.1031);
    grain+=dot(grain,grain.yzx+33.33);
    diffuseColor.rgb*=1.+${amplitude.toFixed(2)}*(fract((grain.x+grain.y)*grain.z)-.48);
   `)
 };
 m.customProgramCacheKey=()=>frequency+'-'+amplitude
}
finish(snowWhite,302,.13);
finish(red,214,.22);
const globeGlass=mesh(globe,new T.SphereGeometry(1,192,128),new T.ShaderMaterial({
 transparent:true,depthWrite:false,uniforms:{offset:{value:0}},
 vertexShader:'varying vec3 N;void main(){ N=normalMatrix*normal;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:`
 varying vec3 N;uniform float offset;
 float bell(float v,float w){return exp(-v*v/(w*w));}
 float halo(vec2 v,vec2 size){vec2 p=v/size;return exp(-dot(p,p));}
 float windowPane(float az,float r,float a,float b,float w,float h){
  return (1.-smoothstep(.76,1.,abs(az-a)/w))*(1.-smoothstep(.56,1.,abs(r-b)/h));
 }
 void main(){
  vec3 n=normalize(N);
  vec2 p=n.xy;
  float r=length(p);
  float a=atan(p.y,p.x)+offset*.33;
  float f=pow(1.-n.z,2.4);
  float inner=bell(r-.943,.011);
  float ring=bell(r-.987,.004);
  float high=bell(r-.997,.0017);
  float rim=bell(r-.964,.026);
  float left=.82*halo(vec2(a-2.36,r-.847),vec2(.34,.042))
      +.97*halo(vec2(a-2.49,r-.843),vec2(.094,.021))
      +.46*windowPane(a,r,2.29,.79,.147,.011)
      +.66*windowPane(a,r,2.542,.811,.054,.03)
      +.5*halo(vec2(a-1.94,r-.868),vec2(.19,.012));
  float right=.73*halo(vec2(a-.45,r-.904),vec2(.29,.032))
      +.95*halo(vec2(a-.307,r-.895),vec2(.09,.016))
      +.53*windowPane(a,r,.69,.897,.112,.022)
      +.75*halo(vec2(a+.5,r-.925),vec2(.23,.018));
  float pale=.17*halo(p-vec2(-.49,.62),vec2(.35,.25))
     +.25*halo(vec2(a+2.64,r-.895),vec2(.48,.054));
  float sheen=(.5+.5*cos(a*7.+.4));
  float glint=left+right+pale+high+ring*(.22+.77*sheen)+inner*(.10+.48*sheen);
  float body=.028+.26*pow(r,6.)+rim*.13+.62*f;
  vec3 blue=mix(vec3(.23,.42,.78),vec3(.75,.83,1.),sheen*.54+.35*f);
  vec3 col=mix(blue,vec3(1.,.992,1.),smoothstep(0.,.82,glint));
  gl_FragColor=vec4(col,clamp(body+glint,0.,1.));
 }`
}),0,.158,0);globeGlass.renderOrder=6;
let seed=93;
const rng=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
function wire(parent,m,pts,r,closed=false){
 const path=new T.CatmullRomCurve3(pts.map(p=>new T.Vector3(...p)),closed);
 return mesh(parent,new T.TubeGeometry(path,Math.max(14,pts.length*2),r,6,closed),m)
}
const glows=[];
function lamp(parent,x,y,z,size,color=0xffbb5f){
 parent.updateWorldMatrix(true,false);
 const p=new T.Vector3(x,y,z).applyMatrix4(parent.matrixWorld);
 glows.push({p,size,color:new T.Color(color)})
}
base.position.y=-.851;
function turn(points,material){
 return mesh(base,new T.LatheGeometry(points.map(([x,y])=>new T.Vector2(x,y)),192),material);
}
const pedestal=material(['#101229','#182450','#365086','#191836','#07091d','#444576','#111838','#526092','#11112b']);
turn([[0,-.17],[.775,-.17],[.802,-.159],[.803,-.137],[.789,-.119],[.748,-.104],[.729,-.078],[.725,.055],[.721,.08],[.741,.094],[.736,.116],[.668,.147],[.549,.2],[0,.2]],pedestal);
for(const [r,y,t] of [[.675,.146,.011],[.73,.112,.019],[.728,.073,.006],[.735,-.087,.008],[.79,-.127,.011],[.79,-.164,.013]]){
 mesh(base,new T.TorusGeometry(r,t,12,168),gold,0,y,0).rotation.x=PI/2
}
for(let i=0;i<16;i++){
 const a=i/16*2*PI;
 const diamond=radial(base,a,.738,-.008);
 const path=[];
 for(let j=0;j<=16;j++){
   const k=a+j*PI/128;
   path.push([.734*sin(k),.035-.074*sin(j*PI/16),.734*cos(k)])
 }
 wire(base,gold,path,.0031);
 for(let k=0;k<8;k++){
   const t=k*PI/4;
   const petal=mesh(diamond,new T.SphereGeometry(1,9,7),gold,.03*sin(t),.03*cos(t),.004);
   petal.scale.set(.006,k%2?.014:.023,.005);petal.rotation.z=-t
 }
 mesh(diamond,new T.SphereGeometry(.014,14,9),light,0,0,.013);
 lamp(diamond,0,0,.025,.104);
 for(let j=0;j<6;j++){
   const k=a+(j+.5)*PI/48;
   mesh(base,new T.SphereGeometry(.0057,8,6),gold,.775*sin(k),-.106,.775*cos(k))
 }
}
const shade=matte(0xa6b1db);
const terrain=new T.SphereGeometry(1,210,120),xyz=terrain.attributes.position;
const terrainColors=[];
const softShadow=[[0,.175,.273,.95],[.49,.30,.232,.96],[-.60,-.03,.185,.52],[.58,-.06,.22,.52],[-.445,.315,.135,.47],[.16,-.401,.3,.62],[-.45,-.43,.166,.49],[.52,-.41,.15,.46]];
for(let i=0;i<xyz.count;i++){
 let x=xyz.getX(i),y=xyz.getY(i),z=xyz.getZ(i);
 const noise=.004*sin(x*17+z*11)*cos(z*9)+.002*sin(27*x-32*z)*cos(8*z);
 const radius=.744+noise;
 x*=radius;z*=radius;
 const h=-.514+(y<0?.209:.166)*y+noise-.009*Math.exp(-(x*x+z*z)*12);
 xyz.setXYZ(i,x,h,z);
 let o=0;
 for(const [a,b,r,v] of softShadow)o+=v*Math.exp(-((x-a)**2+(z-b)**2)/r**2);
 o=Math.min(.96,o);
 terrainColors.push(.86-.825*o,.91-.817*o,1-.68*o)
}
terrain.computeVertexNormals();
terrain.setAttribute('color',new T.Float32BufferAttribute(terrainColors,3));
const snowBank=new T.MeshStandardMaterial({roughness:.71,vertexColors:true});
finish(snowBank,335,.105);mesh(village,terrain,snowBank);
// Horizontal sections through the porcelain sculpture. Rows describe height,
// frontal half-width, front and back depths in the side elevation.
function figurine(){
 const root=group(village),sections=[
 [10,.01,785,785],[12,17,757,804],[17,32,735,822],[24,45,721,835],[40,60,712,849],[65,74,712,862],
 [85,80,706,871],[100,82,707,874],[110,82,705,875],[119,81,705,874],[126,80,705,873],
 [136,77,705,868],[147,72,703,862],[158,64,705,855],[167,51,704,844],[174,38,710,827],
 [181,34,724,812],[190,38,737,817],[195,72,741,819],[201,108,742,823],[216,126,738,839],
 [238,136,714,865],[280,154,675,865],[310,162,658,859],[340,172,648,852],[378,181,640,852],
 [400,175,643,846],[420,164,633,840],[440,148,624,838],[454,125,622,835],[465,110,620,823],
 [487,114,613,820],[520,121,623,832],[533,122,641,835],[540,123,647,837],[620,131,647,849],
 [755,143,635,866],[885,160,623,893],[949,169,614,909],[971,170,613,909],[977,165,617,904],[982,1,759,761]];
 const curve=new T.CatmullRomCurve3(sections.map(([v,w,f,b])=>new T.Vector3(w,f,b)),false,'catmullrom',.36);
 const mixes=[],direction=[],coords=[],front=[],side=[],rear=[],indices=[],n=128;
 const ramp=(x,a,b)=>T.MathUtils.smoothstep(x,a,b);
 const bell=(x,w)=>Math.exp(-((x/w)**2));
 let row=0;
 for(let k=0;k<sections.length-1;k++){
   const v0=sections[k][0],v1=sections[k+1][0],steps=Math.ceil((v1-v0)/(v0<200?2:6));
   for(let j=0;j<steps+(k===sections.length-2?1:0);j++,row++){
     const v=v0+(v1-v0)*j/steps,{x:w,y:f,z:b}=curve.getPoint((k+j/steps)/(sections.length-1));
     const head=1-ramp(v,175,209),s=.001435+.00064*head;
     const h=.951-.00204*(Math.min(v,185)-10)-.00133*Math.max(0,Math.min(v,545)-185)-.00097*Math.max(0,v-545);
     for(let i=0;i<n;i++){
       const a=i*2*PI/n,u=sin(a),z=cos(a),abs=Math.abs(u),fw=Math.max(z,0);
       const folds=ramp(v,475,940)*(.029*cos(19*a+.3)+.014*cos(11*a+v*.003));
       const radius=(b-f)/2;
       let d=(764-(f+b)/2)+z*radius*(1+folds);
       // Local facial relief keeps the bridge of the glasses off the cheeks.
       const az=Math.acos(z);
       const central=bell(az,.17),cheeks=bell(az-.42,.27);
       d+=central*(8*bell(v-119,10)+6*bell(v-110,16));
       d+=cheeks*(6*bell(v-121,15)+3*bell(v-92,12));
       d+=bell(az,.33)*(5*bell(v-143,8)+5*bell(v-168,8));
       const sweep=az+.16*cos(.031*v)+.09*sin(.016*v+2*az);
       const locks=ramp(az,.89,1.53)*ramp(v,18,55)*(1-ramp(v,144,177));
       const wave=locks*(1.55*sin(11*sweep)+.49*cos(23*sweep));d+=wave*z;
       d+=fw*(12*bell(abs-.58,.19)*bell(v-299,62)+22*bell(abs-.69,.18)*bell(v-395,47));
       d+=fw*16*bell(abs-.34,.28)*bell(v-496,31);
       // Tuck the cheek beneath the bob, leaving room for the glasses.
       const jaw=ramp(v,100,153);
       const recess=(14+5*jaw)*bell(az-1.0,.315)*ramp(v,37,80)*(1-ramp(v,144,177));
       const x=u*(w+wave-recess)*s*(1+folds);
       d+=ramp(az,.90,1.36)*bell(az-1.32,.42)*ramp(v,47,85)*(1-ramp(v,143,170))*7;
       const profileFade=ramp(v,170,182),topFade=1-ramp(v,12,42);
       const fixed=head*(1-profileFade)*(1-topFade);
       // Align the hinge, hairline, and earlobe in a single fixed UV chart.
       // Only the central face comes from the frontal view. Both temples and
       // the entire side of the bob are sampled once from the side elevation.
       const temple=ramp(az,.57,.765);
       const crown=ramp(az,1.78,2.4);
       const lower=ramp(v,104,144);
       const faceU=287+u*(u<0?75:66)*(1-.056*lower-.19*ramp(v,143,168))-3*ramp(v,120,166);
       const profileU=(f+b)/2-z*radius*.987;
       const sideU=profileU+(25+7*lower)*bell(az-1.22,.81);
       const hairBlend=1-ramp(az,.62,.99)+ramp(az,1.85,2.3);
       const fixedBlend=T.MathUtils.lerp(hairBlend,1-temple+crown,fixed);
       direction.push(z);mixes.push(fixedBlend);coords.push(x,h+.002*cos(11*a)*ramp(v,900,973),.054+d*s);
       const vTex=1-Math.min(969,Math.max(14,v))/1024;
       front.push(T.MathUtils.lerp(275+3*head+u*w*.99,faceU,fixed)/1536,vTex);
       rear.push(((1261-3*head)-u*w*.976)/1536,vTex);
       side.push(T.MathUtils.lerp(profileU,sideU,fixed)/1536,vTex);
       if(row){
        const l=(row-1)*n+i,r=(row-1)*n+(i+1)%n;
        indices.push(l,l+n,r,r,l+n,r+n)
       }
     }
   }
 }
 const geo=new T.BufferGeometry();
 for(const [name,arr,size] of [['headBlend',mixes,1],['facing',direction,1],['position',coords,3],['uv',front,2],['uvSide',side,2],['uvRear',rear,2]])geo.setAttribute(name,new T.Float32BufferAttribute(arr,size));
 geo.setIndex(indices);geo.computeVertexNormals();
 const porcelain=ink(1536,1024,ctx=>ctx.drawImage(portrait,0,0,1536,1024));
 const glaze=new T.ShaderMaterial({
  uniforms:{paint:{value:porcelain.map},presence:{value:1}},
  vertexShader:`
    attribute float facing,headBlend;
    attribute vec2 uvSide,uvRear;
    varying float sideMix,viewZ,weight;
    varying vec2 fa,si,ba;
    varying vec3 N,P;
    void main(){
      viewZ=abs((normalMatrix*vec3(0.,0.,1.)).z);weight=headBlend;sideMix=facing;fa=uv;si=uvSide;ba=uvRear;
      P=position;N=normalMatrix*normal;
      gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
    }`,
  fragmentShader:`
    varying float sideMix,viewZ,weight;
    varying vec2 fa,si,ba;
    varying vec3 N,P;
    uniform sampler2D paint;
    uniform float presence;
    void main(){
     // Gold motes fade into the enamel across the whole silhouette.
     float speck=fract(sin(dot(floor(P.xy*165.+P.z*24.),vec2(12.9898,78.233)))*43758.5453);
     float reveal=presence*1.16-.07-(.75*speck+.25*(P.y+.4)/1.4);
     if(reveal<0.)discard;
     vec3 n=normalize(N);
     vec4 face=texture2D(paint,fa),back=texture2D(paint,ba),side=texture2D(paint,si);
     float shift=(1.-smoothstep(.15,.95,viewZ))*.5;
     float blend=smoothstep(.1+shift,.49+shift,abs(sideMix));
     blend=mix(blend,weight,smoothstep(.57,.615,P.y));
     vec4 panel=sideMix>0.?face:back;
     vec4 enamel=mix(side,panel,clamp(blend*panel.a+1.-side.a,0.,1.));
     float edge=pow(1.-abs(n.z),3.);
     float light=max(0.,dot(n,normalize(vec3(-.6,.7,.9))));
     float spec=pow(max(0.,dot(n,normalize(vec3(-.38,.41,1.)))),40.);
     vec3 rgb=enamel.rgb*(.82+.31*light)+vec3(.014,.025,.066)*edge+.018*spec;
     rgb+=vec3(1.,.51,.1)*(1.-smoothstep(.0,.087,reveal))*1.4;
     gl_FragColor=vec4(rgb,1.);
     #include <colorspace_fragment>
    }`
 });
 const body=mesh(root,geo,glaze);body.castShadow=true;
 const shoes=group(root);
 for(const x of [-.069,.069]){
   const shoe=mesh(shoes,new T.SphereGeometry(1,36,18),matte(0x1c1221),x,-.344,.106);
   shoe.scale.set(.05,.037,.091);shoe.castShadow=true
 }
 return {root,glaze,shoes}
}
const dial=ink(768,768,c=>{
 c.translate(384,384);c.fillStyle='#18204b';c.fillRect(-384,-384,768,768);
 c.strokeStyle=c.fillStyle='#ffdc95';c.lineWidth=6;c.lineCap='round';
 for(let i=0;i<60;i++){
  c.fillRect(-3,-367,6,i%5===0?36:14);c.rotate(PI/30)
 }
 c.textAlign='center';c.textBaseline='middle';c.font='60px Georgia, serif';
 for(let i=1;i<=12;i++)c.fillText(String(i),278*sin(i*PI/6),-278*cos(i*PI/6));
 for(const [x,y] of [[-8,-188],[-108,-271]]){
  c.lineWidth=15;c.beginPath();c.moveTo(0,0);c.lineTo(x,y);c.stroke()
 }
 c.beginPath();c.arc(0,0,24,0,PI*2);c.fill()
});
function radial(parent,a,r,y){
 const g=group(parent);g.rotation.y=a;g.position.set(sin(a)*r,y,cos(a)*r);return g
}
// Graduated, drooping boughs and individual sprays of needles. Each level
// has a separate, irregular upper layer of snow.
const needles=new T.MeshStandardMaterial({side:T.DoubleSide,roughness:.92,vertexColors:true});
const ornaments=material(['#880316','#f79995','#ee1621','#7f0225','#cf0620','#48021e','#ff8585','#c91d31','#870b12']);
function fir(x,z,h){
 const g=group(village);g.position.set(x,-.48,z);g.scale.setScalar(h);
 mesh(g,new T.CylinderGeometry(.014,.047,.87,12),wood,0,.5,0);
 const pl=[],colors=[];
 const count=h>.71?10:7;
 for(let j=0;j<count;j++){
   const t=j/count,y=.137+.86*t;
   const n=Math.floor(12-8*t);
   const length=.221*(1-t)+.028;
   for(let i=0;i<n;i++){
     const a=2*PI*(i+.54*(j%2)+rng()*.23)/n;
     const l=length*(.78+.26*rng());
     const level=y+.041*rng();
     const tilt=.21+.28*rng()+.21*t;
     const co=cos(a),si=sin(a);
     const tw=(r,w,y)=>[r*si+w*co,y,r*co-w*si];
     const gray=rng()*.48+.48;
     for(let q=0;q<38;q++){
       const u=(q+.45)/38,r=u*l;
       const dy=level+l*((1-u)*tilt+.077*sin(PI*u));
       const length=.048+.052*(1-u),w=(q%2?1:-1)*length*(.29+rng()*.57);
       const color=gray*(.41+rng()*.63);
       pl.push(...tw(r,-.012,dy-.012),...tw(r,.012,dy+.004),...tw(r+length*.79,w,dy+length*(rng()-.69)));
       for(let s=0;s<3;s++)colors.push(.012*color,.202*color,.159*color)
     }
     if(rng()<.80){
       const position=tw(l*.55,0,level+l*(tilt*.61+.09)+.013);
       const cap=mesh(g,new T.SphereGeometry(1,10,7),snowWhite,...position);
       cap.scale.set(.038+.013*rng(),.011+.012*rng(),l*.553);
       cap.rotation.order='YXZ';cap.rotation.y=a;cap.rotation.x=tilt
     }
     if((i+j)%3===0){
       const pos=tw(l+.025,0,level+.006);
       const bulb=rng()>.57;
       mesh(g,new T.SphereGeometry(bulb?.013:.025,12,9),bulb?light:rng()<.55?ornaments:gold,...pos);
       if(bulb)lamp(g,...pos,h*.245)
     }
   }
 }
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pl,3));
 geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));geo.computeVertexNormals();mesh(g,geo,needles);
 mesh(g,new T.SphereGeometry(.034,16,12),gold,0,1.012,0);
 lamp(g,0,1.026,0,.18)
}
fir(-.532,-.056,1.148);fir(.566,-.074,1.082);fir(-.427,.305,.505);
fir(.436,-.411,.699);fir(-.363,-.445,.83);
const home=radial(village,2.75,.45,-.432);
box(home,.49,.32,.328,wood,0,.158,0,.012);
box(home,.49,.32,.022,blue,0,.158,-.17,.008);
for(let i=0;i<8;i++){
  box(home,.507,.042,.335,wood,0,.022+.039*i,0,.008)
}
const trim=matte(0x522433);
for(const s of [-1,1]){
  box(home,.044,.343,.37,trim,.229*s,.165,0,.01)
  box(home,.375,.047,.439,trim,s*.138,.386,0,.007).rotation.z=-s*.59;
  box(home,.14,.026,.046,snowWhite,s*.154,.121,.185,.012);
  box(home,.142,.019,.042,trim,s*.154,.253,.18,.006);
  lamp(home,s*.155,.186,.23,.39,0xff9637);
  for(let i=0;i<6;i++)ball(home,.016,snowWhite,.111*s+i*s*.018,.137,.2);
}
for(let i=0;i<10;i++){
 const x=.284*(i%2?1:-1);const size=.044+rng()*.044;
 mesh(home,new T.ConeGeometry(.009,size,10),snowWhite,x,.288-size*.5,(i%2?0:.01)+.18-.08*Math.floor(i/2)).rotation.z=PI
}
for(const s of [-1,1]){
 const roof=box(home,.38,.064,.444,snowWhite,s*.138,.412,0,.025);roof.rotation.z=-s*.59;
 box(home,.112,.128,.018,light,s*.155,.186,.17,.005);
 box(home,.009,.128,.022,wood,s*.155,.186,.176,.001);
 box(home,.115,.01,.022,wood,s*.155,.186,.176,.002);
 box(home,.012,.12,.128,light,s*.247,.171,0,.003);
}
box(home,.119,.232,.044,trim,0,.112,.171,.011);
box(home,.096,.213,.03,blue,0,.11,.187,.007);
ball(home,.011,gold,.031,.11,.207);
ring(home,.03,.008,pine,0,.162,.209);ball(home,.01,red,0,.189,.218);
box(home,.19,.04,.113,snowWhite,0,.032,.219,.016);
for(const s of [-1,1]){
 for(let i=0;i<6;i++){
   const k=i*.041;
   lamp(home,s*(.053+k),.43-.69*k,.226,.083,0xffc453)
 }
}
box(home,.085,.20,.083,wood,-.155,.46,-.08,.007);
box(home,.102,.04,.109,snowWhite,-.155,.575,-.08,.01);
const gable=new T.Shape();gable.moveTo(-.25,0);gable.lineTo(0,.17);gable.lineTo(.25,0);gable.closePath();
mesh(home,new T.ExtrudeGeometry(gable,{depth:.325,bevelEnabled:false}),wood,0,.316,-.1625);
mesh(home,new T.CircleGeometry(.068,42),dial,0,.365,.168);ring(home,.07,.006,gold,0,.365,.167);
for(let i=0;i<11;i++)ball(home,.014,light,(i-5)*.052,.463-.034*Math.abs(i-5),.218);
const pal=radial(village,1.016,.561,-.471);pal.scale.setScalar(.98);
ball(pal,.179,snowWhite,0,.16,0);
ball(pal,.14,snowWhite,0,.405,0);
for(const s of [-1,1])ball(pal,.014,blue,s*.049,.422,.129);
for(let i=0;i<2;i++)ball(pal,.014,blue,0,.135+i*.07,.176);
mesh(pal,new T.ConeGeometry(.026,.106,12),matte(0xff8024),0,.394,.174).rotation.x=PI/2;
for(let j=0;j<7;j++){
 const a=(j-3)*.295;ball(pal,.0068,blue,.078*sin(a),.391-.041*cos(a),.135-.015*Math.abs(a))
}
const hat=group(pal);hat.position.set(.007,.512,0);hat.rotation.z=-.109;
const felt=matte(0x171632);
mesh(hat,new T.CylinderGeometry(.164,.164,.024,76),felt,0,0,0);
ring(hat,.157,.012,felt,0,0,0).rotation.x=PI/2;
mesh(hat,new T.CylinderGeometry(.117,.109,.138,72),felt,0,.069,0);
mesh(hat,new T.CylinderGeometry(.114,.112,.036,72),red,0,.035,0);
ring(hat,.112,.004,gold,0,.054,0).rotation.x=PI/2;
for(const s of [-1,1]){
 const leaf=ball(hat,.027,pine,-.049+s*.02,.072,.113);leaf.scale.set(.33,1,.28);leaf.rotation.z=-s*.69;
}
for(let i=0;i<3;i++)ball(hat,.012,ornaments,-.065+.013*i,.056+i%2*.011,.114);
for(let i=0;i<6;i++){
 const puff=ball(hat,.029+i*.002,snowWhite,-.086+i*.026,.134,.037);puff.scale.set(1,.46,1)
}
for(const s of [-1,1]){
 wire(pal,trim,[[s*.127,.232,0],[s*.213,.291,0],[s*.249,.329,.011]],.009);
 wire(pal,trim,[[s*.215,.291,0],[s*.207,.326,.003]],.006)
}
for(let i=0;i<6;i++){
 const scarf=ring(pal,.119,.018,i===1||i===4?gold:red,0,.276+i*.010,0);
 scarf.rotation.x=PI/2;scarf.rotation.y=.048;
}
box(pal,.065,.167,.039,red,.057,.238,.155,.018).rotation.z=.28;
for(let i=-1;i<=1;i++)wire(pal,red,[[.07+i*.02,.169,.162],[.076+i*.02,.13,.171]],.007)
// Bake stationary geometry into a small set of draws, one per finish.
function batch(parent){
 parent.updateWorldMatrix(true,true);
 const inv=parent.matrixWorld.clone().invert(),buckets=new Map();
 parent.traverse(part=>{
   if(!part.isMesh)return;
   const geo=part.geometry.clone();
   if(!geo.index){
     const n=geo.attributes.position.count;
     const order=new Uint16Array(n);
     for(let i=0;i<n;i++)order[i]=i;
     geo.setIndex(new T.BufferAttribute(order,1))
   }
   if(!part.material.map)geo.deleteAttribute("uv");
   geo.applyMatrix4(inv.clone().multiply(part.matrixWorld));
   if(!buckets.has(part.material))buckets.set(part.material,[]);
   buckets.get(part.material).push(geo)
 });
 parent.clear();
 for(const [material,geos] of buckets){
   const obj=mesh(parent,mergeGeometries(geos),material);
   obj.castShadow=material!==snowBank;obj.receiveShadow=true
 }
}
batch(village);
const doll=figurine();
const halos=new T.BufferGeometry(),vertices=[],tints=[],scales=[];
for(const {p,size,color} of glows){
 vertices.push(p.x,p.y,p.z);tints.push(color.r,color.g,color.b);scales.push(size)
}
halos.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
halos.setAttribute('tint',new T.Float32BufferAttribute(tints,3));
halos.setAttribute('extent',new T.Float32BufferAttribute(scales,1));
const radiance=new T.ShaderMaterial({
 transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:{span:{value:256},time:{value:0}},
 vertexShader:`
  uniform float span,time;attribute vec3 tint;attribute float extent;
  varying vec3 col;
  void main(){
    vec4 p=modelViewMatrix*vec4(position,1.);
    p.z+=.034;
    gl_Position=projectionMatrix*p;
    gl_PointSize=extent*span;
    col=tint*(.81+.19*cos(time*2.+position.x*35.+position.y*14.));
  }`,
 fragmentShader:`
  varying vec3 col;
  void main(){
    vec2 p=gl_PointCoord*2.-1.;float r2=dot(p,p);
    float h=.41*exp(-r2*5.)+.72*exp(-r2*28.)+.98*exp(-r2*245.);
    gl_FragColor=vec4(col,h);
  }`
});
const bulbs=new T.Points(halos,radiance);bulbs.renderOrder=3;village.add(bulbs);
bulbs.onBeforeRender=(renderer)=>{radiance.uniforms.span.value=renderer.domElement.width/2.44};
const stars=angles.map((a,i)=>{
 const unit=radial(village,a,.805,heights[i]);
 const shape=new T.Shape();
 for(let n=0;n<10;n++){
  const r=n%2?.062:.135,x=r*sin(n*PI/5),y=r*cos(n*PI/5);
  if(n)shape.lineTo(x,y);else shape.moveTo(x,y)
 }
 shape.closePath();
 const star=mesh(unit,new T.ExtrudeGeometry(shape,{depth:.022,bevelEnabled:true,bevelThickness:.026,bevelSize:.014,bevelSegments:9}),gold,0,0,-.012);
 const core=mesh(unit,new T.ShapeGeometry(shape),unlit(0xffcf53),0,0,.039);
 core.scale.setScalar(.985);
 const ray=mesh(unit,new T.ShapeGeometry(shape),unlit(0xffeb9a),0,0,.041);
 ray.scale.setScalar(.72);
 const jewel=mesh(unit,new T.OctahedronGeometry(.034),gold,0,0,.037);jewel.scale.set(.81,1.3,1)
 return unit
});
// Snow moves through the front hemisphere. Leave a quiet area over the face.
const snowGeo=new T.BufferGeometry(),dots=new Float32Array(3*181),specs=[];
for(let i=0;i<dots.length;i+=3){
 const a=Math.random()*2*PI,r=Math.sqrt(Math.random())*.97;
 const x=cos(a)*r,z=Math.abs(sin(a)*r);
 const h=Math.sqrt(1-x*x-z*z);
 specs.push({x,z,h,seed:Math.random(),speed:.07+Math.random()*.15})
}
snowGeo.setAttribute('position',new T.BufferAttribute(dots,3));
const flakeMat=ink(64,64,c=>{
 const fade=c.createRadialGradient(32,32,1,32,32,32);
 fade.addColorStop(0,'#ffffff');fade.addColorStop(.52,'#deeaffdd');fade.addColorStop(1,'#ffffff00');
 c.fillStyle=fade;c.fillRect(0,0,64,64)
});
const snow=new T.Points(snowGeo,new T.PointsMaterial({color:0xffffff,map:flakeMat.map,size:4,transparent:true,opacity:.89,depthWrite:false}));
snow.frustumCulled=false;globe.add(snow);
// The same brass and enamel finishes recur on the camera and the letter seal.
function rosette(parent,x,y,z,r){
 const snowflake=group(parent);snowflake.position.set(x,y,z);
 for(let i=0;i<6;i++){
   const ray=group(snowflake);ray.rotation.z=i*PI/3;
   box(ray,r*.078,r,r*.056,gold,0,r*.5,0,.002);
   for(const s of [-1,1])box(ray,.075*r,.38*r,.054*r,gold,.121*r*s,.684*r,0,.002).rotation.z=-s*.83;
   ball(ray,r*.066,gold,0,r,0)
 }
 ball(snowflake,r*.15,gold,0,0,.004)
}
const rangefinder=group(scene),enamel=material(['#101229','#363868','#1a2052','#131a3c','#06091a','#34396d','#191c41']);
const pearl=matte(0xffedcf),ebony=matte(0x111226),leather=matte(0x252955);
finish(leather,265,.34);finish(pearl,320,.07);
function disc(parent,x,y,z,r,h,m){
 const obj=mesh(parent,new T.CylinderGeometry(r,r,h,120),m,x,y,z);
 obj.rotation.x=PI/2;return obj
}
function rangefinderModel(){
 const c=rangefinder;
 box(c,1.89,1.1,.56,pearl,0,0,0,.129);
 box(c,1.91,.837,.585,leather,0,-.111,0,.102);
 for(const y of [.284,-.495]){
  box(c,1.905,.034,.588,gold,0,y,0,.015);
  box(c,1.907,.009,.59,gold,0,y+(y>0?-.045:.04),0,.004)
 }
 // Shutter release and knurled winding wheel
 for(const x of [-.69,.67]){
   mesh(c,new T.CylinderGeometry(.166,.166,.076,80),gold,x,.573,0);
   mesh(c,new T.CylinderGeometry(.149,.149,.065,80),enamel,x,.629,0);
   for(let i=0;i<40;i++)box(c,.009,.042,.008,gold,x+.15*sin(i*PI/20),.624,.15*cos(i*PI/20),.003);
   mesh(c,new T.CylinderGeometry(.154,.154,.013,80),gold,x,.662,0)
 }
 mesh(c,new T.CylinderGeometry(.09,.096,.033,64),red,-.69,.685,0);
 // Raised flash, with a ribbed diffuser
 box(c,.46,.115,.245,ebony,.1,.572,0);
 box(c,.657,.32,.351,gold,.1,.77,0,.061);
 box(c,.625,.29,.357,enamel,.1,.77,0,.055);
 box(c,.543,.209,.04,pearl,.1,.77,.179,.019);
 for(let i=-16;i<=16;i++)box(c,.008,.173,.015,snowWhite,.1+i*.0156,.77,.2,.004);
 for(const s of [-1,1]){
  const x=s*.682;
  box(c,.248,.135,.044,gold,x,.399,.28,.021);
  box(c,.213,.1,.046,ebony,x,.399,.285,.019);
  box(c,.161,.065,.044,enamel,x,.399,.29,.017);
  box(c,.042,.047,.005,pearl,x-.05,.406,.314,.001).rotation.z=-.42
 }
 rosette(c,.711,-.115,.302,.126);
 for(const s of [-1,1])for(let i=0;i<7;i++){
   const x=s*(.619+i%3*.089),y=.191-.076*i;
   if(s>0&&i>=2&&i<=5)continue;
   ball(c,.009,gold,x,y,.295);
   if(i%3===0)box(c,.005,.056,.006,gold,x,y,.296,.002);
 }
 const lens=group(c);lens.position.set(.009,-.055,.287);
 for(const [z,r,d,m] of [[.013,.56,.054,gold],[.066,.53,.077,enamel],[.101,.511,.03,gold],[.187,.495,.16,ebony],[.278,.499,.038,gold],[.31,.47,.045,enamel],[.337,.41,.018,gold],[.355,.385,.027,ebony]])disc(lens,0,0,z,r,d,m);
 for(let i=0;i<96;i++){
   const a=i*PI/48;
   box(lens,.012,.014,.124,enamel,.496*sin(a),.496*cos(a),.19,.004).rotation.z=-a;
   if(i%2===0)box(lens,.006,i%8?.017:.035,.006,gold,.446*sin(a),.446*cos(a),.334,.002).rotation.z=-a
 }
 const crystal=ink(640,640,p=>{
  p.translate(320,320);
  const grad=p.createRadialGradient(0,0,30,0,0,320);
  for(const [t,col] of [[0,'#02041c'],[.27,'#0b0d27'],[.32,'#321d52'],[.46,'#201e5c'],[.7,'#124486'],[.88,'#0f1f42'],[1,'#080721']])grad.addColorStop(t,col);
  p.fillStyle=grad;p.fillRect(-320,-320,640,640);
  for(const [x,y,a,b,r,color] of [[-141,-129,180,69,-.74,'#c7eaff'],[121,165,171,45,-.64,'#c687ff'],[-95,-72,99,51,-.82,'#32daff'],[190,80,24,142,.49,'#30bdff'],[0,-219,141,25,0,'#ffe9bd']]){
   p.save();p.translate(x,y);p.rotate(r);p.scale(a,b);
   const patch=p.createRadialGradient(0,0,0,0,0,1);patch.addColorStop(0,color);patch.addColorStop(1,color+'00');
   p.fillStyle=patch;p.fillRect(-1,-1,2,2);p.restore()
  }
  for(const [r,a,b,w,col] of [[293,.8,2.52,3,'#569dd1'],[242,3.8,5.04,5,'#c9eeff'],[199,1.05,3,2,'#ac78df'],[103,-1.7,-.34,2,'#878aff'],[263,3.73,4.14,16,'#fcfff5'],[254,.32,.68,5,'#98aaff']]){
   p.beginPath();p.arc(0,0,r,a,b);p.lineWidth=w;p.strokeStyle=col;p.stroke()
  }
  for(const [x,y,r] of [[-112,-97,21],[-68,-69,8],[73,84,7],[142,123,14]]){
    p.fillStyle='#fffdedcc';p.beginPath();p.arc(x,y,r,0,2*PI);p.fill()
  }
 });
 mesh(lens,new T.CircleGeometry(.361,128),crystal,0,0,.37);
 ring(lens,.362,.006,gold,0,0,.37);
 batch(c)
}
rangefinderModel();

const lid=group(gift);
// The open box has a bottom, four separate walls and an exterior ribbon.
// Its inner volume stays empty except for the letter.
const lining=matte(0x281532),body=group(gift);
const wrapping=new T.MeshStandardMaterial({color:0x232055,roughness:.48,metalness:.18});
const satin=gold.clone();satin.onBeforeCompile=shader=>{
 shader.vertexShader='varying vec3 cloth;\n'+shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n cloth=position;');
 shader.fragmentShader='varying vec3 cloth;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
  vec3 p=cloth;
  float stripe=sin(14.*p.x+5.*p.z+2.9*p.y);
  float glimmer=pow(max(0.,cos(7.*p.x-5.*p.y+4.*p.z)),6.);
  outgoingLight=(.90+.23*stripe)*outgoingLight+vec3(.39,.21,.08)*glimmer;
  #include <opaque_fragment>
 `)
};
wrapping.onBeforeCompile=shader=>{
 shader.vertexShader='varying vec3 paper;\n'+shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n paper=position;');
 shader.fragmentShader='varying vec3 paper;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
  vec2 q=vec2(paper.x+paper.z,paper.y);
  vec2 cell=vec2((q.x+.5)*7.4,q.y*7.4);
  cell.x+=.5*mod(floor(cell.y),2.);
  vec2 d=abs(fract(cell)-.5);
  float antialias=max(.006,fwidth(cell.x)*.6);
  float rays=abs(d.x*d.y)+dot(d,vec2(.012));
  float star=1.-smoothstep(.004,.004+antialias*.053,rays);
  float metal=.3+.65*abs(cos(paper.x*3.+paper.y*4.+paper.z));
  float noise=fract(sin(dot(floor(q*384.),vec2(12.9898,78.233)))*2461.6);
  outgoingLight*=.91+.18*noise;
  outgoingLight+=vec3(.008,.011,.036)*(.5+.5*metal);
  outgoingLight=mix(outgoingLight,vec3(.97,.62,.27),star*metal*.51);
  #include <opaque_fragment>
 `)
};
box(body,1.282,.069,1.282,wrapping,0,-.601,0,.021);
box(body,1.16,.024,1.16,lining,0,-.559,0,.01);
for(let i=0;i<4;i++){
 const panel=radial(body,i*PI/2,0,0);
 box(panel,1.226,.90,.068,wrapping,.029,-.153,.609,.013);
 box(panel,1.152,.851,.014,lining,0,-.13,.572,.006);
 box(panel,1.225,.015,.066,satin,.029,.298,.61,.006);
 box(panel,.198,.91,.016,satin,0,-.155,.649,.008);
 const edge=radial(lid,i*PI/2,0,0);
 box(edge,1.31,.182,.053,wrapping,.026,.356,.654,.012);
 box(edge,.205,.226,.018,satin,0,.385,.684,.008);
 box(edge,1.316,.012,.025,satin,.026,.27,.68,.005)
}
box(lid,1.37,.078,1.37,wrapping,0,.478,0,.021);
box(lid,1.348,.016,.205,satin,0,.519,0,.008);
box(lid,.205,.018,1.35,satin,0,.523,0,.008);
function ribbon(path,width,side){
 const curve=new T.CatmullRomCurve3(path.map(([x,y,z])=>new T.Vector3(x*side,y,z)));
 const pts=[],index=[];
 for(let i=0;i<=56;i++){
  const t=i/56,pos=curve.getPoint(t),tangent=curve.getTangent(t);
  const across=new T.Vector3(0,0,1).applyAxisAngle(tangent,side*.44*sin(t*PI*2));
  const bow=tangent.clone().cross(across).normalize();
  for(let j=0;j<=8;j++){
    const u=j/4-1;
    const p=pos.clone().addScaledVector(across,width*u).addScaledVector(bow,.028*(1-u*u)+.007*cos(6*u));
    pts.push(p.x,p.y,p.z);
    const k=i*9+j;if(i&&j)index.push(k-10,k-1,k,k-10,k,k-9)
  }
 }
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pts,3));geo.setIndex(index);geo.computeVertexNormals();
 mesh(lid,geo,satin)
}
for(const s of [-1,1]){
 ribbon([[.02,.58,0],[.32,.834,-.043],[.574,.899,0],[.691,.74,.03],[.56,.589,.063],[.32,.56,.05],[0,.616,0]],.127,s);
 ribbon([[0,.60,0],[.25,.621,.13],[.58,.613,.235],[.729,.49,.305],[.76,.22,.33],[.845,.13,.345]],.09,s)
}
box(lid,.245,.21,.33,satin,0,.632,.02,.08);
for(let j=0;j<4;j++){
 const edge=radial(body,j*PI/2,0,0);
 for(const side of [-1,1]){
   box(edge,.006,.905,.004,gold,.086*side,-.155,.659,.001);
   box(edge,.006,.886,.005,gold,.604*side,-.155,.644,.001)
 }
 box(edge,1.218,.008,.004,gold,0,-.565,.647,.002);
 box(edge,1.218,.005,.004,gold,0,-.585,.647,.002)
}
batch(body);batch(lid);
// Sealed letter. The certificate stays out of view until the last line.
const letter=group(gift);
const foldedPaper=ink(1200,720,c=>{
 const fold=(pts,a,b)=>{
   const g=c.createLinearGradient(0,0,280,740);g.addColorStop(0,a);g.addColorStop(1,b);
   c.beginPath();pts.forEach(([x,y])=>c.lineTo(x,y));c.closePath();
   c.shadowColor='#572c1f88';c.shadowBlur=27;c.shadowOffsetY=10;
   c.fillStyle=g;c.fill();c.shadowColor='transparent';c.lineWidth=4;c.strokeStyle='#e3b15b';c.stroke()
 };
 fold([[0,0],[1200,0],[1200,720],[0,720]],'#e3c18b','#fff7e2');
 fold([[0,720],[600,256],[1200,720]],'#fbe5be','#fff8e6');
 fold([[0,0],[1200,0],[600,443]],'#fffbef','#f6dfb4');
 c.lineWidth=3;c.strokeStyle='#ce994b';
 c.beginPath();c.moveTo(0,25);c.lineTo(600,468);c.lineTo(1200,25);c.stroke();
 c.strokeRect(17,17,1166,686)
});
box(letter,1.08,.647,.014,matte(0xffcc79),0,0,0,.007);
mesh(letter,new T.PlaneGeometry(1.075,.639),foldedPaper,0,0,.009);
disc(letter,0,-.059,.028,.106,.027,gold);
disc(letter,0,-.059,.044,.094,.01,enamel);
ring(letter,.085,.003,gold,0,-.059,.049);
rosette(letter,0,-.059,.051,.064);
batch(letter);
const glimmers=[];
for(let i=0;i<36;i++){
 const a=i*2.4,r=.17+.27*(i%9)/9;
 const particle=mesh(gift,new T.OctahedronGeometry(.021),i%2?light:gold,r*cos(a),0,r*sin(a));
 glimmers.push(particle)
}
const clamp=v=>Math.min(1,Math.max(0,v)),ease=t=>t*t*(3-2*t);
const screen=(item)=>{
 const p=new T.Vector3();item.getWorldPosition(p);return {x:.5+p.x/2.44,y:.5-p.y/2.44,z:p.z}
};
function draw({t=0,mode='globe',angle=0,pitch=.111,opening=0,pull=0,collected=[],swirl=0,staticImage=false,presence=1}){
 const globeMode=mode==='globe';
 globe.visible=globeMode;rangefinder.visible=mode==='camera';gift.visible=!globeMode&&!rangefinder.visible;
 if(rangefinder.visible){
   rangefinder.rotation.set(.16+.028*sin(.8*t),-.245+.105*sin(.87*t),-.085+.026*sin(1.14*t));
   rangefinder.position.y=-.12+.034*sin(1.6*t);
   return
 }
 if(globeMode){
  doll.root.visible=presence>0;doll.shoes.visible=presence>.064;
  doll.glaze.uniforms.presence.value=presence;
  village.rotation.set(pitch,angle,0,'XYZ');
  village.position.set(0,.158*(1-cos(pitch)),-.158*sin(pitch));
  radiance.uniforms.time.value=t;globeGlass.material.uniforms.offset.value=.06*sin(.8*t)+.06*sin(angle);
  const hits=stars.map((s,i)=>{
   s.position.y=heights[i]+.032*sin(t*2+i);
   s.rotation.y=angles[i]+.21*sin(t*2+i);
   s.rotation.z=.13*cos(t*2+i);
   const p=screen(s);s.visible=!staticImage&&!collected[i]&&p.z>.26;
   return p
  });
  specs.forEach(({x,z,h,seed,speed},i)=>{
    const y=((seed+t*speed+swirl*.4)%1-.5)*2*h;
    dots[i*3]=x+.018*sin(t*1.5+seed*9);
    dots[i*3+1]=Math.abs(x)<.31&&Math.abs(y-.43)<.245?-2:y+.158;
    dots[i*3+2]=z
  });
  snowGeo.attributes.position.needsUpdate=true;
  return hits
 }
 const step=(ms,d)=>ease(clamp((opening-ms)/d));
 const align=step(0,510),lift=step(180,860),rise=step(845,965),present=step(1680,535);
 gift.rotation.set((pitch+.22)*(1-align)+align*.46-.335*rise,angle*(1-align)+.08*align,(-.072+.035*cos(t))*(1-align));
 gift.position.y=-.068+.029*sin(t*1.9)*(1-align)-align*.251-.27*rise-.73*present;
 gift.scale.setScalar(.91-.098*align);
 lid.position.set(lift**2*.55,.22*pull*(1-lift)+lift*3.67,-lift*.46);
 lid.rotation.set(-.32*lift,.36*lift,-.4*lift**2);
 letter.visible=opening>300;
 letter.position.set(0,-.17+rise*1.36+.44*present,0);
 letter.rotation.set(-.125*rise,-.08*rise,.07*rise);
 letter.scale.setScalar(1+step(1600,615)*1.31);
 glimmers.forEach((g,i)=>{
  const u=(opening-685-i%12*42)/1130;
  g.visible=u>=0&&u<1;
  if(g.visible){
    const a=2.4*i,r=(.17+.27*(i%9)/9)*(1+u*2);
    g.position.set(r*cos(a),.04+u*1.99,r*sin(a));g.rotation.y=t*4+i;
    g.scale.setScalar(sin(u*PI)*1.25)
  }
 });
}
return {scene,camera,draw,globe,gift,letter,body,lid,snow}
}
