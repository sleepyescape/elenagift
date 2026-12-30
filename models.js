import {transform} from './spell.js';
import {WebGLRenderer,PCFSoftShadowMap} from 'three';
import {createScene,angles,heights} from './scene.js';

const $=q=>document.querySelector(q);
const stage=$('.scene'),canvas=$('#model'),atlas=$('#atlas');
const targets=Array.from(document.querySelectorAll('#targets button'));
const slots=Array.from(document.querySelectorAll('#score i'));
const reduce=matchMedia('(prefers-reduced-motion: reduce)');
const tau=2*Math.PI;
const clamp=(x,min,max)=>Math.min(max,Math.max(min,x));
const wrap=x=>Math.atan2(Math.sin(x),Math.cos(x));
const emit=(event,detail)=>window.dispatchEvent(new CustomEvent(event,{detail}));
const focus=el=>el.focus({preventScroll:true});
const images=[];
const state={t:0,mode:'camera',angle:0,pitch:.111,collected:[false,false,false],opening:0,pull:0};
let renderer,world,backup=false,drag=null,spin=0,destination=null,last=0,shine=-5000;
let phase='camera',openedAt=0,burst=false,handedOff=false;
let examining=false,previousAngle=0,shadowPose='';
function inspect(value){
 if(phase!=='hunt'||value===examining)return;
 examining=value;drag=null;spin=0;destination=null;
 if(value){previousAngle=state.angle;state.angle=0;state.pitch=.092}
 else {state.angle=previousAngle;state.pitch=.111}
 document.body.classList.toggle('closeup',value);
 $('#inspect').setAttribute('aria-pressed',String(value));
 $('#inspect').setAttribute('aria-label',value?'Вернуться к игре':'Рассмотреть фигурку');
 $('#inspect').title=value?'Вернуться к игре':'Рассмотреть фигурку';
 $('#play').inert=value;
 if(renderer||backup)resize();
 focus(value?stage:$('#inspect'))
}
$('#inspect').onclick=()=>inspect(!examining);

let sheetsReady;
function fallback(){
 if(backup)return;
 backup=true;canvas.hidden=true;atlas.hidden=false;
 for(const sheet of ['snowball','ribbon','unbox']){
   const image=new Image();image.src=sheet+'.webp';images.push(image)
 }
 const empty=$('#empty');empty.src=empty.dataset.src;
 sheetsReady=Promise.all([...images,empty].map(img=>img.decode()));
 sheetsReady.catch(error=>{
   if(ready)console.warn('Fallback images unavailable',error)
 });
 targets.forEach(b=>b.append(document.createElement('span')));
 if(ready)draw()
}
function resize(){
 if(backup||!renderer)return;
 const width=clamp(Math.round(stage.clientWidth*(examining?1.98:1)*Math.min(devicePixelRatio,2.75)),Math.min(stage.clientWidth*2,840),examining?1600:1160);
 renderer.setSize(width,width,false);
 world.snow.material.size=width*.0045;
 if(ready&&phase==='camera'&&reduce.matches)draw()
}
async function setup(){
 let gl;
 try{gl=canvas.getContext('webgl2',{alpha:true,antialias:true})}catch{gl=null}
 const portrait=$('#porcelain');
 if(gl)canvas.addEventListener('webglcontextlost',fallback);
 else fallback();
 const textureReady=gl?portrait.decode().catch(fallback):Promise.resolve();
 await Promise.all([window.giftBoot.assets,textureReady]);
 if(!backup){
   try{
     world=createScene(portrait);
     renderer=new WebGLRenderer({canvas,context:gl,alpha:true,antialias:true});
     renderer.shadowMap.enabled=true;renderer.shadowMap.autoUpdate=false;renderer.shadowMap.type=PCFSoftShadowMap;
     renderer.debug.onShaderError=fallback;
     renderer.setSize(128,128,false);
     // Warm both scenes behind the opaque curtain before rendering the camera.
     for(const pose of [{mode:'globe'},{mode:'gift',opening:780}]){
       if(backup)break;
       world.draw(pose);renderer.shadowMap.needsUpdate=true;
       renderer.render(world.scene,world.camera)
     }
     if(!backup){resize();new ResizeObserver(resize).observe(stage)}
   }catch(error){console.warn(error);fallback()}
 }
 draw();
 if(backup)await sheetsReady;
 $('#cameraStill').hidden=true;
 // Let the browser paint the final camera and lay out all the text before fading.
 await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
 if(backup)await sheetsReady;
 ready=true;
 window.giftBoot.finish();
 requestAnimationFrame(loop)
}
// Pre-rendered views of these same models keep the hunt playable on devices without WebGL2.
function sheetView(){
 let sheet,rows,index;
 const globe=state.mode==='globe';
 if(state.mode==='camera'){sheet='camera';rows=2;index=0}
 else if(state.opening||state.pull>.1){
   sheet='unbox';rows=5;index=Math.round(clamp(state.opening||state.pull*340,0,2220)/2220*29)
 }else{
   sheet=globe?'snowball':'ribbon';rows=globe?6:4;
   const frames=rows*6;
   index=(Math.round(state.angle/tau*frames)%frames+frames)%frames
 }
 if(atlas.dataset.sheet!==sheet)atlas.dataset.sheet=sheet;
 atlas.style.backgroundPosition=(index%6)*20+'% '+(Math.floor(index/6)*100/(rows-1))+'%';
 if(!globe)return;
 return angles.map((angle,i)=>{
   const a=angle+index*tau/36,z=.805*Math.cos(a);
   return {x:.5+.805*Math.sin(a)/2.44,y:.5-(heights[i]-.111*z)/2.44,z}
 })
}
function draw(){
 let points;
 if(!backup){
   try{
     state.staticImage=examining||phase!=='hunt';
     points=world.draw(state);
     const pose=state.mode==='camera'?state.t.toFixed(1):state.mode+'/'+state.angle.toFixed(3)+'/'+state.pitch.toFixed(3)+'/'+state.presence;
     renderer.shadowMap.needsUpdate=state.mode==='gift'||pose!==shadowPose;
     shadowPose=pose;
     renderer.render(world.scene,world.camera)
   }catch(error){console.warn(error);fallback()}
 }
 if(backup)points=sheetView();
 targets.forEach((b,i)=>{
   const p=points?.[i];
   const shown=!examining&&phase==='hunt'&&p&&p.z>.26&&!state.collected[i];
   if(b.hidden!==!shown)b.hidden=!shown;
   if(shown){
     b.style.left=p.x*100+'%';b.style.top=p.y*100+'%'
   }
 })
}
const story=$('#story'),verse=$('#verse'),cast=$('#cast'),claim=$('#claim');
const rhyme=verse.innerHTML,mission=$('#hint').innerHTML;
let spellStart=0,fromAngle=0,fromPitch=0,ready=false,played=false;
const studio=$('#studio'),snap=$('#snap'),smile=$('#smile'),flash=$('#flash');
const prompt=smile.textContent,frame=$('#frame');
let shootStart=0;
function shoot(){
 if(!ready||phase!=='camera')return;
 phase='shooting';shootStart=performance.now();
 studio.classList.add('taking');snap.disabled=true;
 smile.textContent=reduce.matches?'': '3';
}
snap.onclick=$('#lens').onclick=shoot;
function shootFrame(now){
 const elapsed=now-shootStart;
 if(!reduce.matches&&elapsed<1770){
   const next=String(3-Math.floor(elapsed/590));
   if(smile.textContent!==next)smile.textContent=next;
   if(ready)draw();return
 }
 emit('shutter');
 if(!reduce.matches)flash.hidden=false;
 studio.hidden=true;stage.classList.remove('camera');stage.style.opacity='0';
 state.mode='globe';phase='intro';
 frame.hidden=story.hidden=false;frame.classList.add('develop');story.classList.add('develop');
 focus(cast)
}
flash.onanimationend=()=>flash.hidden=true;
function beginSpell(release){
 frame.classList.remove('develop');story.classList.remove('develop');flash.hidden=true;
 phase=release?'release':'casting';
 drag=null;spin=0;destination=null;stage.inert=true;
 spellStart=performance.now();fromAngle=wrap(state.angle);fromPitch=state.pitch;
 $('#inspect').hidden=true;cast.hidden=claim.hidden=true;
 played=false;
 if(!release){
  story.classList.add('busy');
  verse.textContent='Снег, кружись! Звезда, зажгись!'
 }
 emit('chime',release?22:14)
}
cast.onclick=()=>{if(phase==='intro')beginSpell(false)};
function spellFrame(now){
 const release=phase==='release';
 const elapsed=now-spellStart;
 const wait=release?810:0;
 const ratio=reduce.matches
    ?(elapsed<1000?(release?.63:.37):1)
    :clamp((elapsed-wait)/(release?3500:4020),0,1);
 const t=release?1-ratio:ratio;
 const align=reduce.matches?1:1-(1-clamp(elapsed/780,0,1))**3;
 state.angle=release?fromAngle*(1-align):-.56*(1-t);
 state.pitch=.111+(fromPitch-.111)*(1-align);
 state.swirl=Math.sin(t*Math.PI);
 if(release&&(elapsed>=wait||reduce.matches)){
   $('#play').hidden=true;story.hidden=false;story.classList.add('busy');
   if(!played)verse.innerHTML='Звёзды, зажгитесь!<br>Чары, развейтесь!'
 }
 if((ratio>.46||reduce.matches)&&!played){
   played=true;emit('chime',21);
   if(!release)verse.innerHTML='Ой! Заклинание перенесло тебя<br>в снежный шар!'
 }
 transform(t,stage,state,release,reduce.matches,backup);
 if(ratio===1){
   story.classList.remove('busy');
   stage.style.transform='';
   if(release){
     phase='free';verse.innerHTML='Чары сняты!<br>Ты снова на фотографии.';
     claim.hidden=false;$('#photo').hidden=false;focus(claim);emit('chime',16)
   }else{
     phase='hunt';story.hidden=true;stage.inert=false;
     $('#play').hidden=$('#inspect').hidden=false;focus(stage)
   }
 }
 if(t>.48)draw()
}
claim.onclick=()=>{
 if(phase!=='free')return;
 phase='gift';story.hidden=true;$('#frame').hidden=true;
 state.mode='gift';state.angle=-.54;state.pitch=.123;
 stage.inert=false;stage.style.opacity='';$('#atlas').style.opacity='';
 $('#unwrap').hidden=false;
 stage.setAttribute('aria-label','Подарочная коробка. Вращай или потяни за бант вверх');
 stage.removeAttribute('aria-describedby');draw();focus($('#open'));emit('chime',8)
};
function collect(i){
 const target=targets[i];
 if(examining||phase!=='hunt'||state.collected[i]||target.hidden)return;
 const count=state.collected.filter(Boolean).length;
 const slot=slots[count],from=target.getBoundingClientRect(),to=slot.getBoundingClientRect();
 state.collected[i]=true;target.hidden=true;shine=performance.now();spin=0;destination=null;
 $('#score').setAttribute('aria-label','Собрано '+(count+1)+' из 3');
 emit('chime',10+count*5);
 if(!reduce.matches&&target.animate){
   const spark=document.createElement('span');
   spark.className='flying';document.body.appendChild(spark);
   const locate=(r,s,deg)=>'translate('+(r.left+r.width/2)+'px,'+(r.top+r.height/2)+'px) translate(-50%,-50%) scale('+s+') rotate('+deg+'deg)';
   spark.animate([{transform:locate(from,1,0)},{transform:locate(to,.73,360)}],{duration:540,easing:'cubic-bezier(.36,.03,.19,1)',fill:'forwards'}).finished.then(()=>{spark.remove();slot.classList.add('found')})
 }else slot.classList.add('found');
 $('#task').textContent=['Первая звезда твоя!','Осталась одна звезда','Все три звезды собраны!'][count];
 $('#hint').textContent=count===2?'Заклинание рассеивается…':count===1?'Загляни с другой стороны шара':'Поверни шар и найди ещё две';
 if(count===2){
   beginSpell(true);
 }else if(!drag)focus(stage)
}
function turn(sign){
 if(phase!=='hunt'&&phase!=='gift')return;
 spin=0;
 const next=(destination??state.angle)+sign*Math.PI/3;
 if(reduce.matches){state.angle=next;destination=null}
 else destination=next
}
$('#left').onclick=()=>turn(-1);$('#right').onclick=()=>turn(1);
targets.forEach((b,i)=>b.onclick=e=>{if(e.detail===0)collect(i)});
stage.addEventListener('keydown',e=>{
 if(e.key==='ArrowLeft'||e.key==='ArrowRight'){turn(e.key==='ArrowLeft'?-1:1);e.preventDefault()}
 if(e.target!==stage)return;
 if(examining&&e.key==='Enter'){inspect(false);return}
 if(e.key==='Enter'||e.key===' '){
   e.preventDefault();
   if(phase==='gift')unwrap();
   else{const i=targets.findIndex(b=>!b.hidden);if(i!==-1)collect(i);else turn(1)}
 }
});
stage.addEventListener('pointerdown',e=>{
 if(drag||!['hunt','gift'].includes(phase)||e.button!==0)return;
 const rect=stage.getBoundingClientRect();
 drag={id:e.pointerId,x:e.clientX,y:e.clientY,last:e.clientX,time:e.timeStamp,width:rect.width,
   angle:state.angle,pitch:state.pitch,canPull:phase==='gift'&&e.clientY<rect.top+rect.height*.49,
   index:targets.indexOf(e.target.closest('#targets button')),moved:false};
 stage.setPointerCapture?.(e.pointerId);spin=0;destination=null
});
stage.addEventListener('pointermove',e=>{
 if(drag?.id!==e.pointerId)return;
 const x=e.clientX-drag.x,y=e.clientY-drag.y;
 if(!drag.moved&&Math.hypot(x,y)<6)return;
 if(!drag.moved)drag.pulling=drag.canPull&&-y>Math.abs(x);
 drag.moved=true;
 if(drag.pulling){state.pull=clamp(-y/drag.width*5.2,0,1);return}
 const rate=(examining?7.2:4.8)/drag.width;
 state.angle=drag.angle+x*rate;
 state.pitch=clamp(drag.pitch-y*1.1/drag.width,examining?-.36:phase==='hunt'?-.03:-.06,examining?.48:phase==='hunt'?.25:.46);
 spin=clamp((e.clientX-drag.last)*rate*1000/Math.max(10,e.timeStamp-drag.time),-5.2,5.2);
 drag.last=e.clientX;drag.time=e.timeStamp
});
function endDrag(e){
 if(drag?.id!==e.pointerId)return;
 const held=drag;drag=null;
 if(e.type!=='pointerup'){spin=0;state.pull=0;return}
 if(held.pulling&&state.pull>.62){unwrap();return}
 if(reduce.matches||e.timeStamp-held.time>80||held.pulling)spin=0;
 if(!held.moved&&held.index>=0)collect(held.index);
 else if(!held.moved&&phase==='gift')unwrap();
 else if(!held.moved&&phase==='hunt')turn(1)
}
for(const type of ['pointerup','pointercancel','lostpointercapture'])stage.addEventListener(type,endDrag);
function unwrap(){
 if(phase!=='gift')return;
 drag=null;destination=null;spin=0;phase='opening';openedAt=performance.now();
 state.angle=wrap(state.angle);$('#open').disabled=true;$('#unwrap').style.opacity='0';
 emit('chime',14)
}
// The letter occupies the entire screen. Time stops on a held finger or
// when the tab is hidden. Tapping the left edge goes back one sentence.
const letter=$('#memories'),line=$('#line'),phrases=[...$('#phrases').content.children];
const durations=[4400,4900,5600,4300,3300];
let page=0,readTime=0,readLast=0,heldAt=null,skipTap=false;
function pageAt(i){
 if(phase!=='reading')return;
 if(i>=phrases.length){handoff();return}
 page=Math.max(0,i);readTime=0;readLast=performance.now();
 line.style.opacity='1';line.replaceChildren(phrases[page].cloneNode(true))
}
function readLetter(){
 phase='reading';$('.cover').inert=true;
 document.body.classList.add('reading','opened');
 $('main').inert=$('header').inert=$('#photo').inert=true;
 letter.hidden=false;heldAt=null;skipTap=false;pageAt(0);focus(letter)
}
function readFrame(now){
 if(heldAt===null)readTime+=Math.max(0,now-readLast);
 readLast=now;
 if(readTime>=durations[page])pageAt(page+1);
 else if(!reduce.matches)line.style.opacity=heldAt!==null?1:clamp((durations[page]-readTime)/410,0,1)
}
document.addEventListener('visibilitychange',()=>{readLast=performance.now();heldAt=null});
letter.onpointerdown=e=>{
 if(!e.isPrimary&&e.isPrimary!==undefined)return;
 heldAt=performance.now();skipTap=false;
 letter.setPointerCapture?.(e.pointerId)
};
letter.onpointerup=()=>{
 skipTap=heldAt!==null&&performance.now()-heldAt>380;
 heldAt=null;readLast=performance.now()
};
letter.onpointercancel=()=>{heldAt=null;readLast=performance.now()};
letter.onclick=e=>{
 if(!skipTap||e.detail===0)pageAt(page+(e.detail&&e.clientX<innerWidth*.22?-1:1));
 skipTap=false
};
letter.onkeydown=e=>{
 if(e.key==='ArrowRight'||e.key==='ArrowLeft'){
   e.preventDefault();pageAt(page+(e.key==='ArrowRight'?1:-1))
 }
};
function handoff(){
 handedOff=true;phase='done';letter.hidden=true;
 $('main').inert=$('header').inert=$('#photo').inert=false;
 document.body.classList.remove('reading');
 $('.surprise').hidden=false;
 focus($('#wishes'));
 emit('chime',24);emit('celebrate')
}
function replay(){
 if(phase!=='done')return;
 phase='camera';$('#inspect').hidden=true;drag=null;burst=false;handedOff=false;destination=null;spin=0;
 Object.assign(state,{mode:'camera',opening:0,angle:0,pitch:.111,pull:0,collected:[false,false,false]});
 slots.forEach(s=>s.classList.remove('found'));
 $('#score').setAttribute('aria-label','Собрано 0 из 3');
 $('#task').textContent='Ты внутри шара!';$('#hint').innerHTML=mission;
 $('#unwrap').hidden=true;$('#unwrap').style.opacity='';$('#play').hidden=true;$('#open').disabled=false;
 stage.setAttribute('aria-label','Снежный шар с фигуркой Елены, домиком и ёлками');stage.setAttribute('aria-describedby','hint');
 $('.cover').inert=false;$('.surprise').hidden=true;document.body.classList.remove('opened');
 stage.inert=true;story.hidden=true;verse.innerHTML=rhyme;$('#photo').hidden=true;cast.hidden=false;claim.hidden=true;
 transform(0,stage,state,false,reduce.matches,backup);
 frame.hidden=true;stage.style.opacity='';stage.classList.add('camera');
 $('#atlas').style.opacity='';$('#empty').hidden=true;
 studio.classList.remove('taking');smile.textContent=prompt;
 studio.hidden=false;snap.disabled=false;draw();focus(snap)
}
$('#open').onclick=unwrap;$('#return').onclick=replay;
addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('#detail').open){if(examining)inspect(false);else replay()}});
function loop(now){
 requestAnimationFrame(loop);
 if(handedOff||document.hidden||$("#detail").open||now-last<(drag?11:24))return;
 const dt=clamp((now-last)/1000,0,.06);last=now;
 state.t=reduce.matches?0:now/1000;
 state.swirl=reduce.matches?0:Math.min(1,Math.exp(-(now-shine)/560)+Math.abs(spin)*.04);
 if(phase==='shooting'){shootFrame(now);return}
 if(!ready)return;
 if(phase==='camera'){if(!reduce.matches&&!backup)draw();return}
 if(phase==='reading'){readFrame(now);return}
 if(phase==='intro'||phase==='free')return;
 if(phase==='casting'||phase==='release'){spellFrame(now);return}
 if(phase==='opening'){
   state.opening=reduce.matches?2220:now-openedAt;
   if(!burst&&state.opening>1010){emit('chime',12);burst=true}
   if(state.opening>=2180){draw();readLetter();return}
 }else if(!drag){
   state.pull*=Math.exp(-dt*12);
   if(destination!==null){
     state.angle+=(destination-state.angle)*(1-Math.exp(-dt*8));
     if(Math.abs(destination-state.angle)<.003){state.angle=destination;destination=null}
   }else{
     state.angle=wrap(state.angle+spin*dt);spin*=Math.exp(-dt*4.4);
     if(Math.abs(spin)<.01)spin=0
   }
 }
 draw()
}
setup().catch(window.giftBoot.fail);
