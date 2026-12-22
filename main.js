'use strict';
(() => {
  const logo = document.querySelector('header .brand');
  if (!logo) return;
  let last = 0, taps = 0;
  logo.addEventListener('click', event => {
    const now = performance.now();
    taps = now - last < 950 ? taps + 1 : 1;
    last = now;
    if (taps === 5) {
      event.preventDefault();
      location.assign(new URL('account/', location.href));
    }
  });
})();

const dialog=document.querySelector('dialog');
const copy=document.querySelector('#copy');
const promptText=dialog.querySelector('p');
for(const card of document.querySelectorAll('article')){
  card.querySelector('button').onclick=()=>{
    dialog.querySelector('h3').textContent=card.querySelector('h3').textContent;
    promptText.textContent=card.querySelector('template').content.textContent;
    copy.textContent='Скопировать';
    dialog.showModal();
  };
}
copy.onclick=async()=>{
  try{
    await navigator.clipboard.writeText(promptText.textContent);
    copy.textContent='Скопировано ✓';
  }catch{
    const range=document.createRange();
    range.selectNodeContents(promptText);
    getSelection().removeAllRanges();
    getSelection().addRange(range);
    copy.textContent='Текст выделен · скопируй вручную';
  }
};

// Сечения трубки вдоль трёх пространственных кривых.
const canvas=document.querySelector('canvas'), ctx=canvas.getContext('2d');
const pause=document.querySelector('#pause');
const {sin,cos,PI}=Math;
const curves=[
  t=>[sin(t)+2*sin(2*t),cos(t)-2*cos(2*t),-sin(3*t)],
  t=>[2.15*cos(t),2.15*sin(t),1.25*sin(5*t)],
  t=>[2.6*cos(t),1.65*sin(2*t),1.25*sin(t)]
];
let weave=1, pitch=0, mode=0, angle=0, visible=false, frame, last=0;
const dragging=new Set(), tips=[];
let running=!matchMedia('(prefers-reduced-motion: reduce)').matches;
// Keep the curve and its tangents in model space between frames.
const geometry=new Map();
function model(){
  if(!geometry.has(mode)){
    geometry.set(mode,Array.from({length:420},(_,i)=>{
      const t=i*PI/210;
      const [x,y,z]=curves[mode](t),[u,v,w]=curves[mode](t+.001);
      const length=Math.hypot(u-x,v-y,w-z);
      return {x,y,z,dx:(u-x)/length,dy:(v-y)/length,dz:(w-z)/length,t,ring:{}};
    }));
  }
  return geometry.get(mode);
}
const rings=[];
function draw(){
  const size=canvas.width;
  ctx.clearRect(0,0,size,size);
  ctx.setTransform(size/8,0,0,-size/8,size/2,size/2);
  const a=.43+angle,b=pitch+.52+.28*sin(angle*1.5);
  const ca=cos(a),sa=sin(a),cb=cos(b),sb=sin(b);
  rings.length=0;
  const points=model(),limit=70*weave;
  for(let k=0;k<6;k++){
    for(let j=0;j<limit;j++){
      const {x,y,z,dx,dy,dz,t,ring}=points[70*k+j];
      const v=x*sa+y*ca,dv=dx*sa+dy*ca;
      ring.x=x*ca-y*sa;
      ring.y=v*cb-z*sb;
      ring.z=v*sb+z*cb;
      ring.tilt=dv*sb+dz*cb;
      ring.rotation=Math.atan2(dv*cb-dz*sb,dx*ca-dy*sa);
      ring.r=.67+.12*cos(3*t+angle);
      ring.alpha=Math.min(1,limit-j);
      rings.push(ring);
    }
    if(weave<1){
      const [x,y,z]=curves[mode]((70*k+limit)*PI/210);
      tips[k]=[(x*ca-y*sa)/8,(z*sb-(x*sa+y*ca)*cb)/8];
    }
  }
  rings.sort((a,b)=>a.z-b.z);
  ctx.lineWidth=.009;
  ctx.fillStyle='rgba(6,7,10,.26)';
  for(const {x,y,z,tilt,rotation,r,alpha} of rings){
    if(alpha<1)ctx.globalAlpha=alpha;
    ctx.beginPath();
    ctx.ellipse(x,y,r*Math.abs(tilt),r,rotation,0,2*PI);
    ctx.fill();
    const sheen=.5+.5*cos(rotation*2+.6);
    const hue=231+96*Math.pow(.5+.5*sin(x*.93-y*.61+angle),2);
    ctx.strokeStyle='hsla('+hue+',98%,'+(60+z*4+sheen*17)+'%,'+(.55+.22*sheen+.07*z)+')';
    ctx.stroke();
    if(alpha<1)ctx.globalAlpha=1;
  }
  ctx.resetTransform();
}
function tick(time){
  if(!assembly&&!dragging.has(canvas)&&time-last>=15){
    angle+=Math.min(time-last,60)*.00019;
    last=time;
    draw();
  }
  frame=requestAnimationFrame(tick);
}
function play(){
  cancelAnimationFrame(frame);
  pause.textContent=running?'Ⅱ':'▷';
  pause.setAttribute('aria-label',running?'Остановить вращение':'Запустить вращение');
  if(visible&&running&&!assembly)frame=requestAnimationFrame(tick);
}
pause.onclick=()=>toggleMotion();
document.querySelector('#next').onclick=()=>{
  mode=(mode+1)%3;
  document.querySelector('output').textContent='0'+(mode+1)+' / 03　'+['Узел','Волна','Петля'][mode];
  draw();
};
new ResizeObserver(()=>{
  canvas.width=canvas.height=Math.round(canvas.clientWidth*Math.min(devicePixelRatio,1.65));
  draw();
}).observe(canvas);
new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;play()}).observe(canvas);

const find=selector=>document.querySelector(selector);
const menu=find('#menu'), links=find('#links');
function closeMenu(){
  links.classList.remove('open');
  menu.setAttribute('aria-expanded','false');
}
menu.onclick=()=>menu.setAttribute('aria-expanded',links.classList.toggle('open'));
document.addEventListener('click',event=>{if(event.target!==menu)closeMenu()});
document.addEventListener('keydown',event=>{if(event.key==='Escape')closeMenu()});

function rotate(node,change){
  let x,y;
  node.onpointerdown=e=>{
    node.setPointerCapture(e.pointerId);
    dragging.add(node);
    x=e.clientX;y=e.clientY;
  };
  node.onpointermove=e=>{
    if(!node.hasPointerCapture(e.pointerId))return;
    change((e.clientX-x)*.014,(e.clientY-y)*.014);
    x=e.clientX;y=e.clientY;
  };
  node.onlostpointercapture=()=>dragging.delete(node);
  node.onkeydown=e=>{
    const d={ArrowLeft:[-.2,0],ArrowRight:[.2,0],ArrowUp:[0,-.2],ArrowDown:[0,.2]}[e.key];
    if(d){e.preventDefault();change(...d)}
  };
}
rotate(canvas,(x,y)=>{angle+=x;pitch+=y;draw()});

const speed=find('#speed'),count=find('#count');
const socialLinks=[...document.querySelectorAll('#social .cards a')];
const satellites=socialLinks.map((link,i)=>{
  const badge=document.createElement('a');
  badge.href=link.href;
  badge.className='satellite '+['youtube','telegram','instagram'][i];
  badge.setAttribute('aria-label',link.textContent.trim());
  badge.append(link.querySelector('img').cloneNode());
  find('.orbits').append(badge);
  return badge;
});
const agentColors=['#92a2ff','#ff72bf','#c6acff','#b3c4ff','#ff8a1e','#f5f7ff'];
const labSize=()=>innerWidth<=850?6:13;
count.value=labSize();
const updateLabels=()=>{
  count.previousElementSibling.textContent=count.value;
  speed.previousElementSibling.textContent=speed.value.replace('.',',')+'×';
};
updateLabels();
const views=[...document.querySelectorAll('article canvas,.split canvas')];
const visibleViews=new Set();
let sceneFrame,previous=0,highlight=-1;
const scenes=views.map((node,id)=>{
  const c=node.getContext('2d');
  let yaw=.42,tilt=.38,time=0;
  let labNodes=[],size=0;
  const orbitColors=['#ff857c','#82d7ff','#ff94bf'];
  function paint(dt=0){
    time+=dt*(id===3?Number(speed.value):1);
    const w=node.width,h=node.height;
    c.clearRect(0,0,w,h);
    const scale=h/5;
    c.setTransform(scale,0,0,scale,w/2,h/2);
    const a=yaw+time*.29,b=tilt+.14*sin(time*.45);
    const ca=cos(a),sa=sin(a),cb=cos(b),sb=sin(b);
    function project([x,y,z]){
      const u=x*ca-z*sa,v=z*ca+x*sa;
      const depth=y*sb+v*cb,k=10/(10-depth);
      return [u*k,(y*cb-v*sb)*k,depth];
    }
    function line(points,alpha=.6,width=.012,color='128,149,255'){
      c.strokeStyle='rgba('+color+','+alpha+')';
      c.lineWidth=width;c.beginPath();
      for(const p of points){const [x,y]=project(p);c.lineTo(x,y)}
      c.stroke();
    }
    function bead(p,r,color='#f5f7ff'){
      const [x,y,z]=project(p);
      c.fillStyle=color;c.beginPath();c.arc(x,y,r*(1+z*.15),0,2*PI);c.fill();
    }
    const series=(n,fn)=>Array.from({length:n+1},(_,i)=>fn(i/n));
    if(id===0){
      // Скрученная киноплёнка.
      function ribbon(t,v){
        const phase=t*6+time*.42;
        return [(t-.5)*5,1.1*sin(phase)+v*cos(phase),v*sin(phase)+.6*cos(phase)];
      }
      for(let j=-15;j<=15;j++)line(series(70,t=>ribbon(t,j/16)),Math.abs(j)>13?.86:.33);
      for(let j=0;j<=60;j++)line([ribbon(j/60,-.94),ribbon(j/60,.94)],j%10?.15:.85);
    }else if(id===1){
      for(let j=-2;j<=2;j++){
        const y=j*(.62+.09*sin(time*2)),r=1.38;
        line([[-r,y,-r],[r,y,-r],[r,y,r],[-r,y,r],[-r,y,-r]],.98,.023);
        for(let i=-12;i<=12;i++)line([[-r,y,i*r/12],[r,y,i*r/12]],.32);
        bead([-r,y,r],.05);
      }
    }else if(id===2){
      for(let j=-1;j<=1;j++)for(let k=0;k<16;k++){
        line(series(64,t=>{
          const u=.94*cos(2*PI*t)+1.28*j,v=.74*sin(2*PI*t),z=(k-8)*.026;
          return j?[u,v,z]:[u,z,v];
        }),.52);
      }
    }else if(id===3){
      // A rotating network with one coloured node for each builder.
      const n=Number(count.value);
      if(size!==n){
        size=n;
        labNodes=series(n-1,t=>{
          const y=1.84*t-.92,r=Math.sqrt(1-y*y),theta=t*(n-1)*2.39996;
          return [1.78*r*cos(theta),1.78*y,1.78*r*sin(theta)];
        });
      }
      const points=labNodes.map(project);
      for(let j=0;j<20;j++){
        c.beginPath();
        c.ellipse(0,0,1.8,1.8*Math.abs(cos(a+j*PI/20)),b,0,PI*2);
        c.strokeStyle='rgba(174,182,194,.14)';c.lineWidth=.006;c.stroke();
      }
      c.beginPath();
      points.forEach(([x,y,z],i)=>{
        c.moveTo(0,0);c.lineTo(x,y);
        for(let j=0;j<i;j++){
          const p=labNodes[i],q=labNodes[j];
          if(p[0]*q[0]+p[1]*q[1]+p[2]*q[2]>.5){
            c.moveTo(x,y);c.lineTo(points[j][0],points[j][1]);
          }
        }
      });
      c.strokeStyle='#92a2ff62';c.lineWidth=.009;c.stroke();
      points.forEach(([x,y,z],i)=>{
        const k=(time*.42+i*.618)%1,r=.063*(1+z*.16);
        c.fillStyle=agentColors[i%6];
        c.globalAlpha=sin(PI*k);
        c.beginPath();c.arc(x*k,y*k,.022,0,PI*2);c.fill();
        c.globalAlpha=.16;c.beginPath();c.arc(x,y,r*2.35,0,PI*2);c.fill();
        c.globalAlpha=1;c.beginPath();c.arc(x,y,r,0,PI*2);c.fill();
      });
      bead([0,0,0],.105);
    }else{
      // Analytic ellipses keep the logos upright on their individual tracks.
      const phase=yaw+time*.43, angle=-.31+.09*sin(time*.45);
      const ratio=.65+.11*sin(tilt*2);
      for(let j=0;j<3;j++){
        const turn=angle+(j-1)*.18;
        const radius=1.82+(j-1)*.10;
        const t=phase+j*PI*2/3;
        const x=radius*cos(t),y=radius*ratio*sin(t);
        const u=x*cos(turn)-y*sin(turn),v=x*sin(turn)+y*cos(turn);
        const depth=sin(t),lit=highlight===j;
        c.strokeStyle=lit?orbitColors[j]:'#aebaff';
        c.lineWidth=.009;
        for(let k=-3;k<=3;k++){
          c.globalAlpha=(lit?.85:.45)/(1+Math.abs(k));
          c.beginPath();c.ellipse(0,0,radius+k*.018,radius*ratio+k*.023,turn,0,2*PI);c.stroke();
        }
        c.globalAlpha=.8;
        c.beginPath();c.ellipse(0,0,radius,radius*ratio,turn,t-.47,t);c.lineWidth=.018;c.stroke();
        c.globalAlpha=1;
        const zoom=1+depth*.135+(lit?.09:0);
        satellites[j].style.transform='translate3d('+u*w*.2/node.pixelRatio+'px,'+v*h*.2/node.pixelRatio+'px,0) translate(-50%,-50%) scale('+zoom+')';
      }
    }
    c.resetTransform();
  }
  rotate(node,(x,y)=>{yaw+=x;tilt+=y;paint()});
  new ResizeObserver(()=>{
    const d=Math.min(devicePixelRatio,1.65);
    node.pixelRatio=d;
    node.width=Math.round(node.clientWidth*d);node.height=Math.round(node.clientHeight*d);
    if(visibleViews.has(id))paint();
  }).observe(node);
  return paint;
});
function animateViews(now){
  sceneFrame=null;
  if(!running||!visibleViews.size)return;
  if(now-previous>=1000/60-1){
    const dt=Math.min(.08,(now-previous)/1000);
    for(const i of visibleViews)if(!(i===4&&highlight!==-1)&&!dragging.has(views[i])&&!views[i].closest('.waiting-build'))scenes[i](dt);
    previous=now;
  }
  sceneFrame=requestAnimationFrame(animateViews);
}
function wake(){if(!sceneFrame)sceneFrame=requestAnimationFrame(animateViews)}
const observer=new IntersectionObserver(entries=>{
  for(const entry of entries){
    const i=views.indexOf(entry.target);
    if(entry.isIntersecting){visibleViews.add(i);scenes[i]()}
    else visibleViews.delete(i);
  }
  wake();
});
views.forEach(v=>observer.observe(v));
for(const slider of [speed,count])slider.oninput=()=>{updateLabels();scenes[3]()};
find('#reset').onclick=()=>{count.value=labSize();speed.value=1;updateLabels();scenes[3]()};
find('#launch').onclick=()=>{
  finish();
  assemble(Number(count.value),Number(speed.value));
  startJourney();
};
function light(index){
  highlight=index;
  satellites.forEach((s,i)=>{
    s.classList.toggle('lit',i===index);
    socialLinks[i].classList.toggle('lit',i===index);
  });
  scenes[4]();
}
socialLinks.forEach((link,i)=>{
  for(const el of [link,satellites[i]]){
    el.onmouseenter=el.onfocus=()=>light(i);
    el.onmouseleave=el.onblur=()=>light(-1);
  }
});
const motion=find('#motion');
function motionLabel(){motion.textContent=running?'Остановить анимацию':'Запустить анимацию'}
function toggleMotion(){running=!running;if(!running){finish();stopJourney()}play();wake();motionLabel()}
motion.onclick=toggleMotion;
motionLabel();

// Агенты выходят из центра узла и прокладывают строки интерфейса.
const replay=find('#replay'), hero=find('#about');
let assembly;
function finish(){
  if(!assembly)return;
  cancelAnimationFrame(assembly.frame);
  assembly.layer.remove();
  for(const node of assembly.parts)node.style.removeProperty('clip-path');
  assembly=null;
  weave=1;draw();play();
  replay.textContent='Повторить сборку';
}
function assemble(team=labSize(),pace=1){
  if(assembly){finish();return}
  window.scrollTo({top:0,behavior:'instant'});
  const mobile=innerWidth<=850;
  const layer=document.createElement('div');
  layer.id='swarm';layer.setAttribute('aria-hidden','true');
  layer.style.height=hero.getBoundingClientRect().bottom+'px';
  document.body.append(layer);
  const parts=[...hero.querySelectorAll('.tag,h1,h2,p,.actions a,figcaption')];
  const rects=parts.map(node=>node.getBoundingClientRect());
  const box=canvas.getBoundingClientRect(),cx=box.left+box.width/2,cy=box.top+box.height/2;
  const names=mobile&&team<=6?['Grid','Type','Copy','Mesh','Light','Orbit']:
    ['Grid','Type','Title','Copy','Lab','Prompt','Control','Mesh','Light','Depth','Orbit','Curve','Pulse'];
  const colors=agentColors;
  const writers=Math.min(7,Math.ceil(team/2));
  names.length=team;
  const agents=names.map((name,i)=>{
    const node=document.createElement('div');
    node.className='agent';node.style.setProperty('--tone',colors[i%6]);
    const label=document.createElement('b');label.textContent=name;node.append(label);layer.append(node);
    return node;
  });
  const start=performance.now(),clamp=x=>Math.max(0,Math.min(x,1));
  cancelAnimationFrame(frame);
  assembly={parts,layer};
  replay.textContent='Пропустить';
  const starts=mobile?[340,580,870,1550,1870,2140,2680]:[320,480,750,970,1430,1680,2110];
  const offsets=agents.map(()=>0);
  function step(now){
    const t=(now-start)*pace/1.08;
    if(t>=4100){finish();return}
    const progress=starts.map((s,i)=>clamp((t-s)/(mobile?800:1180)));
    parts.forEach((node,i)=>node.style.clipPath='inset(-10% '+(100-progress[i]*101)+'% -10% -2%)');
    weave=.015+.985*clamp((t-250)/3450);
    const delta=Math.max(0,Math.min(50,now-last));
    if(running&&!dragging.has(canvas))angle+=delta*.00019;
    last=now;
    draw();
    const occupied=[];
    agents.forEach((node,i)=>{
      let x,y,opacity;
      if(i<writers){
        let j=i;
        while(j+writers<starts.length&&t>starts[j+writers]-200)j+=writers;
        const r=rects[j],p=progress[j],arrive=clamp(1+(t-starts[j])/420);
        const travel=1-(1-arrive)**3;
        x=cx+(r.left+p*r.width-cx)*travel;
        y=cy+(r.top-(mobile&&j>=4?7:12)-cy)*travel-55*sin(travel*PI);
        opacity=arrive*clamp(1-(t-starts[j]-(mobile?800:1180))/340);
      }else{
        const k=i-writers,theta=k*2*PI/(team-writers)+weave*4.8;
        const radius=box.width*.34*clamp(t/680);
        const tip=tips[Math.floor(k*6/(team-writers))], weight=clamp((t-600)/500)*clamp((3700-t)/450);
        x=cx+radius*cos(theta);
        y=cy+radius*sin(theta)*.92;
        if(tip){
          x+=(cx+tip[0]*box.width-x)*weight;
          y+=(cy+tip[1]*box.height-y)*weight;
        }
        opacity=clamp((t-k*65)/350)*clamp((4050-t)/600);
      }
      x=Math.max(8,Math.min(innerWidth-84,x));
      if(opacity>.1){
        let target=0;
        for(const [u,v] of occupied){
          if(Math.abs(x-u)<82&&Math.abs(y+target-v)<27)target=v+27-y;
        }
        offsets[i]+=(target-offsets[i])*(1-Math.exp(-delta/95));
        y+=offsets[i];
        occupied.push([x,y]);
      }
      node.style.transform='translate3d('+x+'px,'+(y-10)+'px,0)';
      node.style.opacity=opacity;
    });
    assembly.frame=requestAnimationFrame(step);
  }
  step(start);
}

// One pass per block. The document remains usable before the observer runs.
const roster=[
  ['#prompts .tag, #prompts h2','Type'],
  ['article','Prompt'],
  ['#lab .tag, #lab h2, #lab p','Copy'],
  ['#lab label, #lab .actions','Control'],
  ['#lab canvas','Mesh'],
  ['#social .tag, #social h2','Title'],
  ['#social .cards a','Link'],
  ['.orbits','Orbit'],
  ['footer .columns>div','Grid'],
  ['footer .bottom','Pulse']
];
const roles={
  Prompt:['Film','Layout','Chain'], Grid:['Brand','Menu','Projects','Contact'],
  Copy:['Index','Type','Copy'], Control:['Count','Speed'], Link:['Video','News','Reels'],
  Type:['Index','Type'], Title:['Index','Title']
};
const targets=new Map();
for(const [selector,name] of roster){
  document.querySelectorAll(selector).forEach((el,i)=>targets.set(el,{
    name:roles[name]?.[i]||name,
    delay:i*105,color:['#92a2ff','#ff72bf','#c6acff','#b3c4ff'][i%4]
  }));
}
const {start:startJourney,stop:stopJourney}=createSwarm(targets);
replay.onclick=()=>{
  if(assembly){finish();stopJourney();return}
  assemble();startJourney();
};
let previousWidth=innerWidth;
addEventListener('resize',()=>{
  if(previousWidth===innerWidth)return;
  previousWidth=innerWidth;
  finish();

});
new IntersectionObserver(([entry])=>{
  if(!entry.isIntersecting&&assembly)finish();
}).observe(hero);
if(running){
  if(!location.hash&&!scrollY)assemble(labSize(),1.45);
  startJourney();
}
