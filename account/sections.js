'use strict';
const cleanText=value=>String(value??'').replace(/[*`]/g,'').trim();
const readable=value=>cleanText(value)||'Нет данных';
const numberText=(n,unit='')=>Number.isFinite(n)?format(n)+unit:'Нет данных';
const when=t=>Number.isFinite(Date.parse(t))?date(t):'Дата неизвестна';
function findText(query,...values){
  const norm=x=>String(x).toLowerCase().replaceAll('ё','е');
  const text=norm(values.join(' '));
  return norm(query).trim().split(/\s+/).every(word=>text.includes(word));
}
function searchField(parent,label){
  const input=el(el(parent,'label',label),'input');
  input.type='search';
  input.placeholder='Введите слово или часть названия';
  return input;
}
function optionsFor(parent,label,values){
  const select=el(el(parent,'label',label),'select');
  for(const [id,text] of values)el(select,'option',text).value=id;
  return select;
}
function moreList(parent,items,size,draw){
  const root=el(parent,'div');
  const more=button(parent,'',append);
  let count=0;
  function append(){
    for(const item of items.slice(count,count+size)){draw(root,item);count++}
    more.hidden=count===items.length;
    more.textContent='Показать ещё · '+count+' из '+items.length;
  }
  append();
}
function cover(parent,post,platform='youtube'){
  const frame=el(parent,'span',null,'cover');
  frame.setAttribute('aria-label','Загрузка обложки');
  const placeholder=()=>{frame.removeAttribute('aria-label');frame.textContent='Без обложки';frame.classList.add('unpictured')};
  let src;
  if(platform==='youtube'&&/^[a-zA-Z0-9_-]{11}$/.test(post.id)){
    src='https://i.ytimg.com/vi/'+post.id+'/hqdefault.jpg';
    frame.classList.add('yt');
  }else if(/^https:\/\/[a-z0-9.-]+\.(cdninstagram\.com|fbcdn\.net)\//i.test(post.cover||'')){
    src=post.cover;
  }
  if(platform==='tiktok'&&/^https:\/\/[a-z0-9.-]+\.tiktokcdn(?:-us|-eu)?\.com\//i.test(post.cover||''))src=post.cover;
  const inline=post.localPreview;
  if(!src&&!inline){placeholder();return}
  const img=el(frame,'img');
  img.alt='Обложка · '+readable(post.title);img.loading='lazy';img.decoding='async';img.referrerPolicy='no-referrer';
  let tried=false;
  function fallback(){
    if(tried||!frame.isConnected)return;
    tried=true;
    clearTimeout(timer);
    img.onload=img.onerror=null;
    img.removeAttribute('src');
    try{
      const jpeg=inline;
      if(typeof jpeg!=='string'||jpeg.length>43700||!jpeg.startsWith('/9j/'))return placeholder();
      frame.classList.remove('yt');
      frame.classList.add('local-cover');
      const illustration=platform==='threads'&&!post.previewAt;
      frame.title=illustration?'Иллюстрация к текстовой записи из архива REVARO':'Обложка выпуска из архива REVARO';
      el(frame,'span',illustration?'Иллюстрация':'Из выпуска','cover-source');
      const bytes=Uint8Array.from(atob(jpeg),c=>c.charCodeAt(0));
      const url=URL.createObjectURL(new Blob([bytes],{type:'image/jpeg'}));
      img.onload=()=>{frame.removeAttribute('aria-label');URL.revokeObjectURL(url)};
      img.onerror=()=>{URL.revokeObjectURL(url);placeholder()};
      img.src=url;
    }catch{placeholder()}
  }
  let timer;
  function show(){
    if(!src)return fallback();
    img.onerror=fallback;
    img.onload=()=>{
      clearTimeout(timer);
      frame.removeAttribute("aria-label");
      if(img.naturalWidth<100||img.naturalHeight<80||(platform==='youtube'&&img.naturalWidth<=120))fallback();
    };
    if(inline)timer=setTimeout(fallback,9000);
    img.src=src;
  }
  if(!window.IntersectionObserver){show();return}
  const observer=new IntersectionObserver(entries=>{
    if(entries.some(e=>e.isIntersecting)||!img.isConnected){
      observer.disconnect();
      if(img.isConnected)show();
    }
  },{rootMargin:'180px'});
  observer.observe(frame);
}
function videoLink(parent,id,title){
  if(!id)return el(parent,'span',title);
  const a=el(parent,'a',title+' ↗');
  a.href='https://youtu.be/'+encodeURIComponent(id);
  a.target='_blank';a.rel='noopener noreferrer';
}
const measures={
  views:['Просмотры','','Сколько раз посмотрели ролик.'],
  likes:['Лайки','','Число отметок «Нравится».'],
  comments:['Комментарии','','Число комментариев к ролику.'],
  shares:['Пересылки','','Сколько раз роликом поделились.'],
  avd_sec:['Среднее время просмотра',' с','Сколько секунд в среднем смотрели ролик.'],
  avp_pct:['Средняя доля просмотра','%','Среднее время просмотра в процентах от длительности ролика.']
};
let comparisonKey='views';
function compare(){
  const posts=data.own?.youtube?.items||[];
  if(posts.length<2)return el(content,'p','Для сравнения нужны два ролика YouTube.');
  const chosen=pair.map(id=>posts.find(p=>p.id===id));
  for(const i of [0,1]){
    if(!chosen[i]||chosen[i]===chosen[1-i])chosen[i]=posts.find(p=>p!==chosen[1-i]);
    pair[i]=chosen[i].id;
  }
  el(content,'p','Сравниваются последние доступные значения. У роликов могут отличаться даты публикации и замеров.');
  const cards=el(content,'div',null,'video-pair');
  chosen.forEach((post,i)=>{
    const card=el(cards,'article');
    cover(card,post);el(card,'small','Ролик '+(i+1));
    el(card,'h3',readable(post.title));
    el(card,'p','Вышел · '+when(post.published_at),'caption');
    el(card,'p','Замер · '+when(post.at),'caption');
    const picker=details('Заменить ролик '+(i+1),card);
    const query=searchField(picker,'Поиск по названию');
    const results=el(picker,'div');
    query.oninput=()=>{
      results.replaceChildren();
      const matches=posts.filter(p=>!pair.includes(p.id)&&findText(query.value,p.title,p.id));
      el(results,'p','Доступно для замены · '+matches.length);
      moreList(results,matches,4,(root,p)=>{
        const pick=button(root,'',()=>{pair[i]=p.id;render()});
        cover(pick,p);el(pick,'span',readable(p.title));
        pick.className='video-choice';
        el(pick,'span',when(p.published_at)+' · Просмотры '+numberText(p.views),'caption');
      });
    };
    query.oninput();
    picker.ontoggle=()=>{if(picker.open)query.focus()};
  });
  const metric=optionsFor(content,'Общий показатель для обоих роликов',Object.entries(measures).map(([id,[title,unit]])=>[id,title+(unit?' ('+unit.trim()+')':'')]));
  metric.value=comparisonKey;
  const panel=el(content,'div');
  metric.onchange=()=>{
    comparisonKey=metric.value;
    const [name,unit,help]=measures[comparisonKey];
    panel.replaceChildren();
    el(panel,'p',help);
    const figures=el(panel,'div',null,'figures');
    const values=chosen.map(p=>p[comparisonKey]);
    values.forEach((v,i)=>{
      const card=el(figures,'div',null,'figure '+(i?'purple':'blue'));
      el(card,'span','Ролик '+(i+1)+' · '+name);
      el(card,'strong',numberText(v,unit));
    });
    if(values.every(Number.isFinite)){
      const gap=values[0]-values[1];
      el(panel,'p',gap?'У ролика '+(gap>0?1:2)+' больше на '+format(Math.abs(gap))+(unit==='%'?' п. п.':unit):'Значения одинаковые.','note');
    }else el(panel,'p','Для расчёта разницы не хватает данных.');
    const records=new Map();
    chosen.forEach((p,i)=>{
      for(const h of p.hist||[]){
        const t=Date.parse(h.t);
        if(!Number.isFinite(t))continue;
        if(!records.has(t))records.set(t,[null,null]);
        records.get(t)[i]=h[comparisonKey];
      }
    });
    const history=[...records].sort(([a],[b])=>b-a);
    const chart=el(panel,'article');
    el(chart,'h3',name+' · динамика');
    el(chart,'p','Одна шкала для обоих роликов. Пропуски в замерах остаются пустыми.');
    const points=history.flatMap(([,v])=>v.filter(Number.isFinite));
    if(points.length){
      const high=Math.max(...points,1);
      const first=history.at(-1)[0],last=history[0][0];
      const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
      svg.setAttribute('viewBox','0 0 340 130');svg.setAttribute('role','img');
      svg.setAttribute('aria-label',name+' от 0 до '+format(high)+unit+'. Все значения в таблице замеров.');
      function shape(tag,attrs){
        const node=document.createElementNS(svg.namespaceURI,tag);
        for(const [k,v] of Object.entries(attrs))node.setAttribute(k,v);
        svg.append(node);
      }
      const legend=el(chart,'div',null,'tools');
      for(const y of [6,65,124])shape('line',{x1:5,x2:335,y1:y,y2:y,stroke:'#393d47'});
      ['#92c3ff','#c7afff'].forEach((color,i)=>{
        el(legend,'b','● Ролик '+(i+1),'series'+i);
        let prev;
        for(const [t,vals] of history){
          if(!Number.isFinite(vals[i])){prev=null;continue}
          const x=5+330*(t-first)/(last-first||1),y=124-118*vals[i]/high;
          if(prev)shape('line',{x1:prev.x,y1:prev.y,x2:x,y2:y,stroke:color,'stroke-width':2,'stroke-dasharray':i?'4 2':'none'});
          shape('circle',{cx:x,cy:y,r:2.2,fill:color});
          prev={x,y};
        }
      });
      el(chart,'p','Шкала от 0 до '+format(high)+unit,'caption');
      chart.append(svg);
      const axis=el(chart,'div',null,'axis');
      el(axis,'span',date(first));el(axis,'span',date(last));
    }else el(chart,'p','Замеров этого показателя нет.');
    const log=details('Все замеры · '+name+' ('+history.length+')',panel);
    const header=el(log,'div',null,'compare-log');
    for(const label of ['Дата','Ролик 1','Ролик 2'])el(header,'b',label);
    moreList(log,history,12,(root,[t,vals])=>{
      const line=el(root,'div',null,'compare-log');
      el(line,'span',date(t));
      vals.forEach(v=>el(line,'span',numberText(v,unit)));
    });
  };
  metric.onchange();
}
