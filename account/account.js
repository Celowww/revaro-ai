'use strict';
const base = 'https://yzmmgttnmxmwmgezhmwl.supabase.co/';
const apikey = 'sb_publishable_r7W_TTnkfHTghoEUozq3Bw_uHYTqUry';
const $ = id => document.getElementById(id);
const login = $('login');
const content = $('content');
const labels = {youtube:'YouTube', instagram:'Instagram', threads:'Threads', tiktok:'TikTok', telegram:'Telegram'};
const format = value => value == null ? '—' : Number(value).toLocaleString('ru-RU',{maximumFractionDigits:1});
const date = value => value ? new Date(value).toLocaleString('ru-RU',{dateStyle:'short',timeStyle:'short'}) : '—';
let generation=0,scene,lastTab;
const pair = [null,null];
let token, data, expiry, expiresAt, selected = 'youtube', active = 'Обзор';
const standalone=window.top===window.self;
function showLogin(){
  login.hidden=$('entry').hidden=!standalone;
}
showLogin();

function el(parent, tag, text, cls) {
  const node = document.createElement(tag);
  if (text != null) node.textContent = text;
  if (cls) node.className = cls;
  parent.append(node);
  return node;
}
function button(parent, text, action, pressed) {
  const node = el(parent,'button',text);
  node.onclick = action;
  if (pressed != null) node.setAttribute('aria-pressed',String(pressed));
  return node;
}
function select(items, value, change) {
  const control = el(content,'select');
  for (const [id,label] of items) el(control,'option',label).value = id;
  control.value = value;
  control.onchange = () => change(control.value);
}
function details(label,parent=content) {
  const box = el(parent,'details');
  el(box,'summary',label);
  return box;
}
function stats(parent, values) {
  const grid = el(parent,'div',null,'stats');
  for (const [name,value] of Object.entries(values)) {
    const card = el(grid,'div',null,'stat');
    el(card,'span',name);
    el(card,'strong',value==null?'Нет данных':format(value));
  }
}
async function request(path, method='GET', body) {
  const headers = {apikey, 'Content-Type':'application/json'};
  if (token) headers.Authorization = 'Bearer '+token;
  const epoch=generation;
  const response = await fetch(base+path, {
    method, headers, body:JSON.stringify(body), cache:'no-store', credentials:'omit', redirect:'error',
    signal:AbortSignal.timeout(25000)
  });
  if (!response.ok) {
    if ([401,403].includes(response.status)&&token&&epoch===generation){closeSession();$('error').textContent='Доступ закрыт. Войди снова.'}
    throw Error(response.status===429 ? 'Слишком много попыток. Попробуй позже.' : 'Проверь данные для входа и подключение.');
  }
  if (response.status===204) return null;
  return response.json();
}
function closeSession() {
  stopUsage?.();
  clearTimeout(expiry);
  token = data = expiresAt = null;
  generation++;
  scene?.stop();scene=null;
  lastTab=null;
  selected='youtube';active='Обзор';pair.fill(null);
  days='today';postPeriod='0';postOrder='views';
  $('sync').title='';
  $('reload').disabled=false;
  $('error').textContent='';
  $('tabs').replaceChildren();
  $('sync').textContent = '';
  content.replaceChildren();
  $('workspace').hidden = $('exit').hidden = true;
  login.reset();
  login.querySelector("button").disabled=false;
  showLogin();
  document.title = 'REVARO AI · Вход';
}
$('exit').onclick = () => {
  request('auth/v1/logout?scope=local','POST').catch(()=>{});
  closeSession();
};
function expireSession(){
  closeSession();
  $('error').textContent='Сеанс завершён. Войди снова.';
}
document.addEventListener('visibilitychange',()=>{
  if(token&&Date.now()>=expiresAt)expireSession();
});
window.addEventListener('pagehide',closeSession);

function rows(list){
  return Array.isArray(list)?list.filter(x=>x&&typeof x==='object'&&!Array.isArray(x)):[];
}
function publicationLink(raw){
  try{
    const url=new URL(raw);
    const hosts=['youtube.com','youtu.be','instagram.com','threads.net','threads.com','t.me','tiktok.com'];
    if(url.protocol==='https:'&&!url.username&&!url.password&&!url.port&&hosts.some(h=>url.hostname===h||url.hostname.endsWith('.'+h)))return url.href;
  }catch{}
  return '';
}
function platforms(source){
  const own={};
  for(const key of Object.keys(labels)){
    const row=source?.[key];
    if(!row||typeof row!=='object'||Array.isArray(row))continue;
    own[key]={...row,timeline:rows(row.timeline),items:rows(row.items).map(p=>({
      ...p,url:publicationLink(p.url),hist:rows(p.hist)
    }))};
  }
  return own;
}
async function refresh() {
  const current = token,revision=generation;
  const snapshot=await request('storage/v1/object/authenticated/revaro-owner/dashboard.json');
  if (!current || token!==current || revision!==generation) return;
  if(!snapshot||typeof snapshot!=='object'||Array.isArray(snapshot))throw Error('Не удалось прочитать данные.');
  if(Date.now()>=expiresAt)return expireSession();
  const own=platforms(snapshot.aiOwn);
  data={own,usage:snapshot.usage,updated:Object.values(own).map(p=>p.at).filter(Boolean).sort().at(-1)};
  if(!data.own[selected])selected=Object.keys(labels).find(k=>data.own[k])||'youtube';
  if($('workspace').hidden){
    login.hidden=$('entry').hidden=true;
    $('workspace').hidden=$('exit').hidden=false;
    window.scrollTo(0,0);
  }
  render();
}
login.onsubmit = async event => {
  event.preventDefault();
  if(!standalone||token||login.querySelector("button").disabled)return;
  const epoch=++generation;
  const submit = login.querySelector('button');
  submit.disabled = true;
  $('error').textContent = 'Проверяем доступ…';
  try {
    const session = await request('auth/v1/token?grant_type=password','POST',{
      email:$('email').value.trim(), password:$('password').value
    });
    if(epoch!==generation)return;
    if(!session?.access_token||!(session.expires_in>0))throw Error('Войди снова.');
    $('password').value='';
    token = session.access_token;
    const lifetime=Math.min(3600,session.expires_in)*1000;
    expiresAt=Date.now()+lifetime;
    expiry=setTimeout(expireSession,lifetime);
    $('error').textContent='Загружаем кабинет…';
    await refresh();
    if (!data||epoch!==generation) return;
    document.title = 'REVARO AI · Кабинет';
    $('error').textContent = '';
  } catch (error) {
    if(epoch!==generation)return;
    closeSession();
    $('error').textContent = error.name==='TimeoutError'?'Сервис долго не отвечает. Попробуй снова.':error instanceof TypeError||error instanceof SyntaxError?'Сервис недоступен. Проверь подключение.':error.message;
  } finally {
    if(epoch===generation){$('password').value = '';submit.disabled=false;}
  }
};
$('reload').onclick = async () => {
  if(!token)return;
  const epoch=generation;
  $('reload').disabled = true;
  $('sync').textContent='Обновляем данные…';
  try { await refresh(); } catch { if(epoch===generation)$('sync').textContent = 'Не удалось обновить данные'; }
  finally { $('reload').disabled = false; }
};

let postOrder='views', postPeriod='0';
function sortedPosts(items,now=Date.now()){
  const time=p=>Date.parse(p.published_at);
  const score=p=>postOrder==='new'||postOrder==='old'?time(p):p[postOrder];
  return items.filter(p=>postPeriod==='0'||(time(p)>=now-Number(postPeriod)*86400000&&time(p)<=now))
    .sort((a,b)=>{
      const x=score(a),y=score(b);
      if(!Number.isFinite(x)||!Number.isFinite(y))return Number.isFinite(y)-Number.isFinite(x);
      return (postOrder==='old'?x-y:y-x)||(time(b)-time(a))||0;
    });
}
function profileBanner(){
  const compact='revaroai', dotted='revaro.ai';
  const profiles={
    youtube:['https://www.youtube.com/@',compact],
    instagram:['https://www.instagram.com/',dotted],
    telegram:['https://t.me/',compact],
    tiktok:['https://www.tiktok.com/@',dotted],
    threads:['https://www.threads.com/@',dotted]
  };
  const [baseUrl,name]=profiles[selected];
  const banner=el(content,'a',null,'profile-banner '+selected);
  banner.href=baseUrl+name;
  banner.target='_blank';
  banner.rel='noopener noreferrer';
  banner.setAttribute('aria-label','Открыть '+labels[selected]+' · @'+name+' в новой вкладке');
  const portrait=el(banner,'span',null,'portrait');
  const avatar=el(portrait,'img');
  avatar.src='ai.jpg';
  avatar.alt='';
  const badge=el(portrait,'img',null,'network-icon');
  badge.src=selected+'.svg';
  badge.alt='';
  const copy=el(banner,'span',null,'profile-copy');
  el(copy,'b','REVARO AI');
  el(copy,'span','@'+name,'account-handle');


}
function overview() {
  const bar = el(content,'div',null,'tools platforms');
  for (const [id,label] of Object.entries(labels)) {
    if (data.own[id]) button(bar,label,()=>{selected=id;render()},selected===id);
  }
  if(!data.own[selected])selected=Object.keys(labels).find(k=>data.own[k])||'youtube';
  const platform = data.own[selected];
  if(!platform)return el(content,'p','Публикаций пока нет. Они появятся после первого сбора.');
  profileBanner();
  if(selected==='youtube')el(content,'p','Счётчик YouTube включает историю канала до запуска REVARO AI. В списке только публичные видео.','caption');
  if(platform.feedOk===false)el(content,'p','Telegram не вернул свежие публикации.','down');
  const compact=el(content,'div',null,'compact-period');
  const network=optionsFor(compact,'Площадка',Object.entries(labels).filter(([k])=>data.own[k]));
  network.value=selected;
  network.onchange=()=>{selected=network.value;render()};
  const interval=optionsFor(compact,'Период',periodChoices);
  interval.value=String(days);
  interval.onchange=()=>{days=interval.value==='today'?'today':Number(interval.value);render()};
  trends(platform);

  const freshness=el(content,'p','Последний замер · '+when(platform.at),'caption');
  const heading=el(content,'h2');
  const query=searchField(content,'Найти публикацию');
  query.oninput=()=>drawPosts();
  const filters=el(content,'div',null,'post-filters');
  function filter(title,options,value,change){
    const select=el(el(filters,'label',title),'select');
    for(const [id,label] of options)el(select,'option',label).value=id;
    select.value=value;
    select.onchange=()=>{change(select.value);drawPosts()};
  }
  filter('Дата выхода',[['0','За всё время'],['1','За 24 часа'],['7','За 7 дней'],['30','За 30 дней'],['90','За 90 дней']],postPeriod,v=>postPeriod=v);
  filter('Сортировка',[['new','Сначала новые'],['old','Сначала старые'],['views','Больше просмотров'],['likes','Больше лайков'],['comments','Больше комментариев']],postOrder,v=>postOrder=v);
  const list=el(content,'div',null,'post-list');
  function drawPosts(){
    const posts=sortedPosts(platform.items).filter(p=>findText(query.value,p.title,p.id));
    list.replaceChildren();
    heading.textContent='Публикации · '+posts.length;
    if(postPeriod!=='0'&&platform.items.some(p=>!Number.isFinite(Date.parse(p.published_at))))
      el(list,'p','Публикации без даты видны за всё время.');
    if(!posts.length)el(list,'p',!platform.items.length?'Для этой площадки нет данных по публикациям.':'По этим условиям ничего не найдено.');
    moreList(list,posts,6,(root,post)=>{
      const box=details('',root),head=box.querySelector('summary');
      cover(head,post,selected);
      const body=el(head,'span',null,'post-copy');
      el(body,'b',readable(post.title),'post-name');
      el(body,'span','Просмотры · '+numberText(post.views),'post-total');
      const change=changeOf(seriesOf(post.hist||[],'views'));
      if(change)el(body,'span',change.diff?signed(change.diff)+' за период':'Без изменений',direction(change.diff));
      else el(body,'span','Мало замеров за период','flat');
      el(head,'span','⌄','chevron');
      el(box,'p','Дата выхода · '+when(post.published_at),'caption');
      el(box,'p','Замер · '+when(post.at),'caption');
      if(change)el(box,'p',change.range+' · '+format(change.start.y)+' → '+format(change.end.y));
      box.ontoggle=()=>{if(box.open&&!box.querySelector('.plot'))postChart(box,post)};
      stats(box,{'Отметки нравится':post.likes,'Комментарии':post.comments,'Пересылки':post.shares,'Сохранения':post.saves,'Средний просмотр, с':post.avd_sec,'Просмотрено, %':post.avp_pct});
      if (/^https:\/\//.test(post.url)) {const link=el(box,'a','Открыть публикацию');link.href=post.url;link.target='_blank';link.rel='noopener noreferrer'}
    });
  }
  drawPosts();
}
let stopUsage;
function remaining(ms){
  if(ms<=0)return 'Ждём новый замер';
  const m=Math.ceil(ms/60000),d=Math.floor(m/1440),h=Math.floor(m%1440/60);
  return 'Через '+[d&&d+' д',h&&h+' ч',!d&&m%60&&m%60+' мин'].filter(Boolean).join(' ');
}
function usage(){
  const box=el(content,'section');
  el(box,'h2','Остаток лимитов и работа Mac');
  const panel=el(box,'div');
  const draw=()=>{
    panel.replaceChildren();
    const u=data.usage;
    $('sync').textContent=u?.at?'Замер Mac · '+date(u.at):'Нет замера с Mac';
    el(panel,'p','Mac проверяет лимиты раз в минуту. Кабинет обновляет данные каждые 30 секунд.');
    if(u&&Date.now()-u.at>180000)el(panel,'p','Данные устарели. Проверь, что Mac в сети и не спит.','down');
    const cards=el(panel,'div',null,'quota-grid');
    for(const [title,service,theme] of [
      ['Codex Main','OpenAI','mint'],
      ['Codex Резерв','OpenAI','violet'],
      ['Gemini · Резервная','Gemini для Mac','work'],
      ['Gemini','Antigravity','blue'],
      ['Claude / GPT','Antigravity','amber']
    ]){
      const name=service==='Antigravity'?'Antigravity · '+title:title;
      const card=el(cards,'section',null,'quota-card '+theme);
      el(card,'small',service==='Antigravity'?'Antigravity · Работа':service);
      el(card,'h3',title);
      const problem=u?.status?.[name]||u?.status?.[service];
      if(problem){
        el(card,'p',problem,'down');
        continue;
      }
      for(const win of [300,10080]){
        const row=el(card,'div',null,'quota');
        el(row,'b',win===300?'Лимит на 5 часов':'Недельный лимит');
        const record=Array.isArray(u?.rows) && u.rows.find(r=>Array.isArray(r)&&r[0]===name&&r[1]===win);
        if(!Number.isFinite(record?.[2])){el(row,'span','Нет данных');continue}
        const [,,raw,reset]=record;
        const left=service==='OpenAI'?raw:Math.round(raw);
        if(reset==null||reset>Date.now()){
          el(row,'strong',format(left)+'%',left<=15?'down':'');
          const meter=el(row,'progress');meter.max=100;meter.value=left;
        }else el(row,'span','—');
        if(reset==null){el(row,'p','Время сброса не указано');continue}
        el(row,'p',remaining(reset-Date.now()),'countdown');
        el(row,'p','Обновление лимита · '+date(reset));
      }
    }
  };
  draw();
  el(box,'p','Лимиты поступают из открытых приложений Gemini и Antigravity на Mac. У каждого приложения свой аккаунт.');
  const api=el(box,'div',null,'quota-card api');
  el(api,'small','Google AI Studio');
  el(api,'h3','Gemini API');
  el(api,'p','Отдельная квота для проверок Режиссёра. Остаток доступен в проекте Google.');
  const link=el(api,'a','Открыть лимиты');
  link.href='https://aistudio.google.com/usage?tab=rate-limit';link.target='_blank';link.rel='noreferrer';
  el(box,'h3','Работа на Mac');
  el(box,'p','Задания выполняются по одному, до 30 запусков в час. Проверка очереди каждые 30 секунд. Mac должен быть в сети и не спать.');
  el(box,'p','Для заданий Gemini и Antigravity оставь выбранное приложение открытым. Ответ появится в чате приложения и в истории кабинета.');
  let loading=false, failed=false;
  const tick=async()=>{
    if(!box.isConnected||document.hidden||loading)return;
    loading=true;
    try{
      const latest=await request('storage/v1/object/authenticated/revaro-owner/dashboard.json?t='+Date.now());
      if(!box.isConnected||!data)return;
      if(Date.now()>=expiresAt)return expireSession();
      if(!latest.usage?.at)throw Error();
      if(latest.usage.at>=(data.usage?.at||0))data.usage=latest.usage;
      failed=false;
    }catch{failed=true}
    finally{loading=false}
    if(!box.isConnected||!data)return;
    draw();
    if(failed)el(panel,'p','Не удалось обновить лимиты. Повтор через 30 секунд.','down');
  };
  if(!data.usage?.at || Date.now()-data.usage.at>30000)tick();
  const usageTimer=setInterval(tick,30000);
  document.addEventListener('visibilitychange',tick);
  stopUsage=()=>{
    clearInterval(usageTimer);
    document.removeEventListener('visibilitychange',tick);
    stopUsage=null;
  };
}

function render() {
  stopUsage?.();
  scene?.stop();scene=null;
  $('sync').textContent=data.updated?'Обновлено '+when(data.updated):'Ждём первый замер';
  const sections={'Обзор':overview,'Уведомления':notifications,'Сравнение':compare,'AI-агенты':usage};
  $('tabs').replaceChildren();
  const unread=activity().filter(e=>e.end.x>readAt).length;
  for (const name of Object.keys(sections)) button($('tabs'),name==='Уведомления'&&unread?name+' · '+unread:name,()=>{if(active!==name){active=name;window.scrollTo(0,0);render()}},active===name).prepend(glyph(name));
  const currentTab=$('tabs').querySelector('[aria-pressed=true]');
  if(currentTab)$('tabs').scrollLeft=currentTab.offsetLeft-$('tabs').offsetLeft-12;
  content.replaceChildren();
  el(content,'h1',active);
  content.dataset.section=active;
  try{sections[active]();if(!$('workspace').hidden&&lastTab!==active)buildView()}catch(error){
    el(content,'p','Не удалось показать раздел. Обнови данные или выбери другую вкладку.','down').role='alert';
    console.error(error);
  }
}

$('reload').prepend(glyph('reload'));

const wave=document.querySelector('.wave');
for(let i=0;i<48;i++){
  const path=document.createElementNS(wave.namespaceURI,'path');
  const y=95+i*2;
  path.setAttribute('d',`M0 ${y} C120 ${-90+i*6},180 ${295-i*3},285 ${y-32} S430 ${20+i*4},560 ${120-i}`);
  path.setAttribute('opacity',.18+.65*Math.sin(i/48*Math.PI));
  wave.append(path);
}
const motionPreference=matchMedia('(prefers-reduced-motion: reduce)');
function buildView(manual=false){
  scene?.stop();
  const inside=!$('workspace').hidden;
  lastTab=inside?active:null;
  if(!standalone||(!manual&&motionPreference.matches))return;
  const selector=inside?
    '#tabs,.desk>.line,#content>h1,.profile-banner,.growth .figure,.leaders,#content>details,#content>h2,.post-list>div>details,.video-pair>article,.activity,.video-alert,#content>.tools,#content>p,.compact-period':
    '.intro small,.intro h1,.intro p,.wave,#login h2,#login label,#login button';
  const names=['Grid','Type','Stats','Signal','Data','Metrics','Chart','Pulse'];
  const colors=['#92a2ff','#ff72bf','#c6acff','#b3c4ff'];
  const parts=new Map();
  document.querySelectorAll(selector).forEach((el,i)=>{
    parts.set(el,{name:names[i%8],delay:inside?(i%4)*85:i*115,color:colors[i%4]});
  });
  scene=createSwarm(parts);
  scene.start();
}
$('build').onclick=()=>{window.scrollTo({top:0,behavior:'instant'});buildView(true)};
motionPreference.onchange=()=>scene?.stop();
buildView();
