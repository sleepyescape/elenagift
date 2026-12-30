const $=q=>document.querySelector(q);

const reduced=matchMedia('(prefers-reduced-motion: reduce)');
let start=-1e5, sound=false, audio, gain;
const toggle=$('#audio');
const AC=window.AudioContext||window.webkitAudioContext;
if(!AC)toggle.hidden=true;
function sparkle(count,delay=0){
  if(!sound)return;
  for(let i=0;i<count;i++){
    const t=audio.currentTime+delay+Math.random()*.32;
    const wave=audio.createOscillator(), envelope=audio.createGain();
    wave.frequency.value=1660+Math.random()*4900;
    envelope.gain.setValueAtTime(.0001,t);
    envelope.gain.exponentialRampToValueAtTime(.018,t+.008);
    envelope.gain.exponentialRampToValueAtTime(.0001,t+.25+Math.random()*.56);
    wave.connect(envelope).connect(gain);wave.start(t);wave.stop(t+1);
  }
}
toggle.onclick=()=>{
  if(!audio){
    audio=new AC();gain=audio.createGain();gain.connect(audio.destination);
    const noise=audio.createBuffer(1,audio.sampleRate*5,audio.sampleRate);
    const data=noise.getChannelData(0);
    for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1;
    const wind=audio.createBufferSource(),filter=audio.createBiquadFilter(),volume=audio.createGain();
    filter.type='lowpass';filter.frequency.value=430;volume.gain.value=.088;
    wind.buffer=noise;wind.loop=true;wind.connect(filter).connect(volume).connect(gain);wind.start();
  }
  audio.resume();sound=!sound;
  gain.gain.setTargetAtTime(sound?1:0,audio.currentTime,.045);
  toggle.setAttribute('aria-pressed',String(sound));toggle.title=sound?'Выключить звук':'Включить звук';
  sparkle(6);
};
document.addEventListener('visibilitychange',()=>{
 if(audio) document.hidden?audio.suspend():audio.resume();
});
const canvas=$('#snow'),ctx=canvas.getContext('2d');
let w,h,unit,cx,cy,flakes=[],confetti=[],dx=0,dy=0,x=0,y=0;
function resize(){
  let ratio=Math.min(devicePixelRatio,2);
  w=canvas.clientWidth;h=canvas.clientHeight;canvas.width=w*ratio;canvas.height=h*ratio;
  ctx.setTransform(ratio,0,0,ratio,0,0);
  const scene=$('.scene').getBoundingClientRect();
  unit=scene.width;cx=w/2;cy=scene.top+scrollY+scene.height/2;
  flakes=Array.from({length:Math.min(550,w*h/2800)},()=>{
    const r=Math.random()**3;
    return {x:Math.random()*w,y:Math.random()*h,r:.45+1.55*r,v:4+18*r,p:Math.random()*6.28,blur:Math.random()<.16};
  });
  frame(performance.now());
}
addEventListener('pointermove',e=>{
 dx=e.clientX/w-.5;dy=e.clientY/h-.5;
},{passive:true});
addEventListener('chime',e=>sparkle(e.detail));
addEventListener('celebrate',()=>{
 start=performance.now()-405;
 confetti=Array.from({length:120},(_,i)=>{
    const a=Math.random()*Math.PI*2;
    const velocity=unit*(.7+Math.random()*1.35);
    return {vx:Math.cos(a)*velocity,vy:Math.sin(a)*velocity-unit*.81,
      size:unit*(.009+Math.random()*.018),phase:10*Math.random(),color:['#ffb631','#ffe4a3','#ffffff','#9873f2'][i%4]};
   });
});
const mist=document.createElement('canvas');
mist.width=mist.height=64;
const brush=mist.getContext('2d'),fade=brush.createRadialGradient(32,32,0,32,32,32);
fade.addColorStop(0,'#fff');fade.addColorStop(.24,'#e1ddff88');fade.addColorStop(1,'#c7c1ff00');
brush.fillStyle=fade;brush.fillRect(0,0,64,64);
function glint(px,py,size,opacity){
 ctx.save();ctx.translate(px,py);ctx.globalAlpha=opacity;ctx.drawImage(mist,-size,-size,size*2,size*2);
 ctx.scale(size*.7,size);ctx.fillStyle='white';ctx.beginPath();ctx.moveTo(0,-1);
 for(let i=0;i<4;i++){ctx.quadraticCurveTo(.054,-.054,1,0);ctx.rotate(Math.PI/2)}
 ctx.fill();ctx.restore();
}
function frame(now){
 const t=reduced.matches?0:now/1000;
 x+=((t?dx:0)-x)*.045;y+=((t?dy:0)-y)*.045;
 ctx.clearRect(0,0,w,h);ctx.fillStyle='#efeaff';
 for(const f of flakes){
   const X=f.x+Math.sin(f.p+t*.21)*14+x*f.r*9,Y=(f.y+f.v*t)%(h+20)-10+y*f.r*7;
   ctx.globalAlpha=.45+.3*Math.sin(t*.84+f.p);
   if(f.blur){const r=f.r*4.3;ctx.drawImage(mist,X-r,Y-r,2*r,2*r)}
   else {ctx.beginPath();ctx.arc(X,Y,f.r,0,Math.PI*2);ctx.fill()}
 }
 const jewels=[[-1.28,-.35,16],[-.65,-.48,11],[.65,-.32,21],[1.3,-.17,10],[-.64,.43,19],[.77,.41,10],[1.34,.57,15],[-1.3,.52,8],[-.95,-.81,10],[1.08,-.78,14],[-.47,-.28,9],[.35,.5,8]];
 for(let i=0;i<jewels.length;i++){
   let [u,v,s]=jewels[i];if(w<601)u*=.78;
   const glow=.72+Math.sin(i*8+t*1.6)*.27;
   glint(cx+u*unit+x*12,cy+v*unit+y*12,s*glow,glow);
 }
 ctx.globalAlpha=1;
}
let last=0;
function loop(now){
 requestAnimationFrame(loop);
 if(reduced.matches||now-last<1000/45)return;last=now;
 frame(now);
 const age=(now-start)/1000-.405;
 if(age>0&&age<3)for(const bit of confetti){
    const t=age, ang=bit.phase+5*t, sz=bit.size;
    ctx.save();
    ctx.globalAlpha=Math.min(1,3-t);ctx.fillStyle=bit.color;
    ctx.translate(cx+bit.vx*(1-Math.exp(-1.6*t))*.78,cy+bit.vy*t*.84+unit*t*t*.94);
    ctx.rotate(ang);ctx.fillRect(-sz,-sz*.37,2*sz,.74*sz*Math.cos(ang*2));
    ctx.restore();
 }
}
requestAnimationFrame(loop);
new ResizeObserver(resize).observe($('main'));
document.fonts.ready.then(resize);
const viewer=$('#detail');
function enlarge(img){
 $('#large').src=img.src;
 $('#large').alt=img.alt;
 viewer.setAttribute('aria-label',img.alt);
 viewer.showModal()
}
$('#photo').onclick=()=>enlarge($('#photo img'));
$('.ticket').onclick=()=>enlarge($('.ticket img'));
$('#close').onclick=()=>viewer.close();
viewer.addEventListener('click',e=>{if(e.target===viewer)viewer.close()});

// A short mechanical double click, only when sound is enabled.
addEventListener('shutter',()=>{
 if(!sound||!audio)return;
 const click=audio.createBuffer(1,Math.floor(audio.sampleRate*.07),audio.sampleRate);
 const d=click.getChannelData(0);
 for(let i=0;i<d.length;i++)d[i]=(Math.random()*2-1)*Math.exp(-i*7/d.length);
 for(const [delay,hz] of [[0,2300],[.105,1100]]){
   const src=audio.createBufferSource(),filter=audio.createBiquadFilter();
   src.buffer=click;filter.type='bandpass';filter.frequency.value=hz;
   src.connect(filter).connect(gain);src.start(audio.currentTime+delay)
 }
});
