// Timeline shared by the spell and the three-star rescue, played in reverse.
// Coordinates match the 42 x 100 card and stay aligned through viewport resizes.
const ease=(t,a,b)=>{
 const v=Math.max(0,Math.min(1,(t-a)/(b-a)));
 return v*v*(3-2*v)
};
const $=q=>document.querySelector(q);
const photo=$('#frame'),sitter=$('#sitter'),canvas=$('#magic'),pen=canvas.getContext('2d');
const dust=Array.from({length:235},(_,i)=>({
 a:i*2.39996,r:Math.sqrt((i+.5)/235),drift:Math.sin(i*9.39),speed:4+i%5,
 size:i%17===0?.55:.04+(i%7)*.017
}));
function star(x,y,r){
 pen.save();pen.translate(x,y);pen.scale(r*.78,r);
 pen.beginPath();pen.moveTo(0,-1);
 for(let i=0;i<4;i++){pen.quadraticCurveTo(.075,-.075,1,0);pen.rotate(Math.PI/2)}
 pen.fill();pen.restore()
}
function halo(x,y,r){
 const g=pen.createRadialGradient(x,y,0,x,y,r);
 g.addColorStop(0,'#fffbd9');g.addColorStop(.15,'#ffb83597');g.addColorStop(.5,'#ffbd472f');g.addColorStop(1,'#ffb82c00');
 pen.fillStyle=g;pen.fillRect(x-r,y-r,2*r,2*r)
}
function particles(t,vanish,arrive,release){
 pen.setTransform(24,0,0,24,0,-480);
 pen.clearRect(0,20,42,70);pen.globalCompositeOperation='lighter';
 const pulse=Math.sin(Math.PI*t);
 const edge=31+vanish*31;
 const converge=ease(t,.27,.54),scatter=ease(t,.54,.73);
 const peak=Math.sin(Math.PI*converge);
 const y=edge+(43-edge)*converge+(54-29*arrive-43)*scatter;
 const radius=14-13*converge+6*scatter;
 pen.globalAlpha=pulse*.8;halo(21,y,4+10*peak);
 for(let j=0;j<3;j++){
   const a=t*Math.PI*5+j*2*Math.PI/3;
   const path=(u)=>{
     const x=21+radius*Math.cos(a-u),z=Math.sin(a-u);
     return [x,y+radius*.22*z+u*(t<.5?-1:1)]
   };
   const [x,h]=path(0);
   pen.globalAlpha=pulse;halo(x,h,3.8);
   pen.fillStyle='#fffae5';star(x,h,1.4);
   pen.beginPath();pen.moveTo(x,h);
   for(let k=1;k<=42;k++)pen.lineTo(...path(k*.05));
   pen.lineWidth=.075;pen.strokeStyle='#ffdc8caa';pen.stroke();
 }
 if(t>.03&&t<.34){
   const line=pen.createLinearGradient(6,0,36,0);
   line.addColorStop(0,'#ffc46000');line.addColorStop(.5,'#fffad4');line.addColorStop(1,'#ffc46000');
   pen.fillStyle=line;pen.fillRect(6,edge,30,.19)
 }
 for(const p of dust){
   const a=p.a+p.speed*t,span=(radius+1)*p.r;
   const x=21+span*Math.cos(a),h=y+Math.sin(a)*span*.28+p.drift*(4+p.speed*peak);
   pen.globalAlpha=Math.min(1,pulse*3)*(.63+.37*Math.sin(a*4));
   pen.fillStyle=p.speed%2?'#ffcd68':'#fffbdd';
   if(p.size>.3)star(x,h,p.size);
   else{pen.beginPath();pen.arc(x,h,p.size,0,Math.PI*2);pen.fill()}
 }
 if(release&&t>.68){
   const q=ease(t,1,.68);
   for(let i=-1;i<=1;i++){
     const x=21+i*(6+7*Math.sin(q*Math.PI))*(1-q),h=72-27*q;
     pen.globalAlpha=1-q;halo(x,h,5);pen.fillStyle='#ffed9c';star(x,h,2)
   }
 }
}
export function transform(t,stage,state,release,reduced,backup){
 const vanish=ease(t,.035,.33),arrive=ease(t,.615,.965);
 const fade=ease(t,.425,.584),appear=ease(t,.485,.643);
 photo.hidden=fade===1;
 photo.style.opacity=1-fade;
 photo.style.transform=reduced?'':`perspective(70em) translateY(${-fade*3}em) rotateY(${fade*-63}deg) scale(${1-fade*.48})`;
 const pct=12+vanish*95;
 const mask=vanish===0?'none':`linear-gradient(to bottom,transparent ${pct-5}%,#000 ${pct+5}%)`;
 sitter.style.maskImage=mask;sitter.style.webkitMaskImage=mask;
 sitter.style.opacity=1-ease(vanish,.9,1);
 stage.style.opacity=appear;
 stage.style.transform=reduced?'':`scale(${.62+.38*appear})`;
 state.presence=arrive;
 if(backup){
   $('#empty').hidden=appear===0||arrive===1;
   $('#atlas').style.opacity=arrive;
 }
 canvas.hidden=reduced||t===0||t===1;
 if(!canvas.hidden)particles(t,vanish,arrive,release)
}
