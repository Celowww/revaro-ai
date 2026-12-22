'use strict';
function createSwarm(targets){
const waiting=new Set();
let raf;
const building=new Map();

function complete(el){
  const job=building.get(el);
  if(!job)return;
  building.delete(el);
  job.animations.forEach(a=>a.cancel());
  job.layer.remove();

}
function reveal(el,rect){
  const {name,delay,color}=targets.get(el);
  const large=el.matches('article,canvas,.orbits,.profile-banner,.wave,.figure');
  const duration=large?760:520;
  const layer=document.createElement('div');
  layer.className='builders';
  layer.setAttribute('aria-hidden','true');
  layer.style.top=rect.top+scrollY+'px';
  layer.style.height=rect.height+'px';
  document.body.append(layer);
  const timing={duration,delay:Math.min(delay,160),fill:'both',easing:'cubic-bezier(.22,.55,.3,1)'};
  const cover=el.animate([
    {clipPath:large?'inset(0 0 100% 0)':'inset(0 100% 0 0)',opacity:.08},
    {clipPath:'inset(-2px)',opacity:1}
  ],timing);
  const animations=[cover];
  const agents=large?[[name,color],['Light','#92a2ff']]:[[name,color]];
  agents.forEach(([title,tone],i)=>{
    const node=document.createElement('div');
    node.className='agent';node.style.setProperty('--tone',tone);
    const label=document.createElement('b');label.textContent=title;
    node.append(label);layer.append(node);
    const path=[0,.16,.44,.74,1].map(t=>{
      const x=large ? .5+(i?-1:1)*(.26+.12*Math.sin(2*Math.PI*t)):t;
      const y=large?rect.height*t:0;
      const left=Math.max(6,Math.min(innerWidth-86,rect.left+x*rect.width));
      return {offset:t,transform:'translate3d('+left+'px,'+(y-12)+'px,0)',opacity:t===0||t===1?0:1};
    });
    animations.push(node.animate(path,timing));
  });
  building.set(el,{layer,animations});
  cover.onfinish=()=>complete(el);
}

function ready(el){
  waiting.delete(el);

  el.classList.remove('waiting-build');
}
function stop(){

  cancelAnimationFrame(raf);raf=null;
  removeEventListener('scroll',schedule);
  removeEventListener('resize',resize);
  document.removeEventListener('toggle',schedule,true);
  document.removeEventListener('focusin',expose);
  document.removeEventListener('pointerdown',expose);
  for(const el of waiting)ready(el);
  for(const el of building.keys())complete(el);
}
function expose(e){
  for(const el of waiting)if(el.contains(e.target))ready(el);
  for(const el of building.keys())if(el.contains(e.target))complete(el);
}
function check(){
  raf=null;
  const edge=innerHeight*.94;
  const bottom=scrollY+innerHeight>=document.documentElement.scrollHeight-3;
  const todo=[];
  for(const el of waiting){
    const rect=el.getBoundingClientRect();
    const threshold=el.matches('#login *')?innerHeight:edge;
    if(!el.isConnected||!rect.height||rect.top<=threshold||bottom)todo.push([el,rect]);
  }
  for(const [el,rect] of todo){
    ready(el);
    if(rect.height&&rect.bottom>0&&rect.top>=0&&!el.contains(document.activeElement))reveal(el,rect);
  }
  if(!waiting.size)removeEventListener('scroll',schedule);
}
function schedule(){
  if(waiting.size&&!raf)raf=requestAnimationFrame(check);
}
function resize(){
  for(const el of building.keys())complete(el);
  schedule();
}
function start(){
  stop();
  if(!Element.prototype.animate)return;
  for(const el of targets.keys()){
    waiting.add(el);
    el.classList.add('waiting-build');
  }
  document.addEventListener('toggle',schedule,true);
  document.addEventListener('focusin',expose);
  document.addEventListener('pointerdown',expose);
  addEventListener('scroll',schedule,{passive:true});
  addEventListener('resize',resize);
  check();
}
return {start,stop};
}
