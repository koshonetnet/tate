/* アイコンを描いて登録 */
{
const c=document.createElement('canvas');c.width=c.height=180;const g=c.getContext('2d');
const f=(k,...r)=>{g.fillStyle=k;g.fillRect(...r)};
f('#ff5b45',0,0,180,180);f('#101113',58,30,64,120);f('#101113',133,53,7,74);
g.fillStyle='#f5f5f3';g.beginPath();g.moveTo(77,68);g.lineTo(77,112);g.lineTo(109,90);g.fill();
for(const rel of['icon','apple-touch-icon'])document.head.append(Object.assign(document.createElement('link'),{rel,href:c.toDataURL()}));
}
{
const $=id=>document.getElementById(id);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const DAY=864e5, KEEP=30*DAY;
const store={
  get(k,d){try{const v=localStorage.getItem('tate.'+k);return v===null?d:JSON.parse(v)}catch{return d}},
  set(k,v){try{localStorage.setItem('tate.'+k,JSON.stringify(v))}catch{}}
};

/* ---- 初期設定(アプリの「設定」でも変更できます) ---- */
const TOPICS=[['阪神タイガース',2],['AI',1],['Apple',1],['経済',1],['パチンコ',1],['芸能',1],['政治',1]].map(([q,w])=>({q,w}));
let key=store.get('key','');
let topics=store.get('topics',TOPICS);
let opt={vert:true,auto:true,sound:true,days:7,max:120,...store.get('opt',{})};
let taste=store.get('taste',{});          // テーマごとの好み(-4〜4)
let blocked=store.get('blocked',{});      // 出さないチャンネル
let seen=prune(store.get('seen',{}));     // 一度見た動画
let liked=prune(store.get('liked',{}));
let saved=store.get('saved',{});
const TREND='話題';
let aff=store.get('aff',{}),since=0,prev=null; // チャンネルごとの好み
let pool=store.get('pool',{at:0,items:[],tokens:{}});
if(Date.now()-pool.at>DAY)pool={at:0,items:[],tokens:{}};
let list=[],idx=-1,demo=false,busy=false,note='';

function prune(o){for(const k in o)if(Date.now()-o[k]>KEEP)delete o[k];return o}

/* ---- YouTube Data API ---- */
const ptDay=()=>new Date().toLocaleDateString('en-CA',{timeZone:'America/Los_Angeles'});
function used(add=0){let u=store.get('usage',{});if(u.d!==ptDay())u={d:ptDay(),n:0};if(add){u.n+=add;store.set('usage',u)}return u.n}
async function api(path,params){
  let r,j;
  try{r=await fetch('https://www.googleapis.com/youtube/v3/'+path+'?'+new URLSearchParams({...params,key}));j=await r.json()}
  catch{throw Error('通信できませんでした。接続を確認してください。')}
  if(r.ok)return j;
  const m=j.error?.message||'',why=j.error?.errors?.[0]?.reason||'';
  if(/quota|rateLimit/i.test(why+m))throw Error('今日の検索回数の上限に達しました。日本時間の夕方(16〜17時)に回復します。');
  if(/referer/i.test(m))throw Error('キーの「ウェブサイト」制限に、このページのアドレスが入っていません。');
  if(/accessNotConfigured|has not been used|disabled/i.test(why+m))throw Error('YouTube Data API v3が有効になっていません。手順1を確認してください。');
  if(/key/i.test(why+m))throw Error('APIキーが正しくないようです。貼り直してください。');
  throw Error('YouTubeからエラーが返りました: '+m.slice(0,120));
}
const secs=d=>{const m=/^P(?:(\d+)D)?T?(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/.exec(d||'')||[];return(+m[1]||0)*86400+(+m[2]||0)*3600+(+m[3]||0)*60+(+m[4]||0)};

async function collect(more){
  const active=topics.filter(t=>t.q.trim());
  if(!active.length)throw Error('テーマがありません。設定から追加してください。');
  active.push({q:TREND});
  const tokens=more?pool.tokens:{}, found=new Map(), errs=[];
  await Promise.all(active.map(async t=>{
    const k=tokens[t.q]; if(more&&!k?.next)return;
    const after=k?.after||new Date(Date.now()-(t.q===TREND?2:opt.days)*DAY).toISOString();
    const p={part:'snippet',type:'video',maxResults:50,q:t.q+(opt.vert?' #shorts':''),videoDuration:'short',videoEmbeddable:'true',
      publishedAfter:after,regionCode:'JP',relevanceLanguage:'ja',safeSearch:'moderate',fields:'nextPageToken,items(id/videoId)'};
    if(t.q===TREND)Object.assign(p,{q:'#ショート|話題|バズ',order:'viewCount'});
    if(k?.next)p.pageToken=k.next;
    used(1);
    try{const j=await api('search',p);tokens[t.q]={after,next:j.nextPageToken||''};
      for(const i of j.items||[])if(i.id?.videoId&&!found.has(i.id.videoId))found.set(i.id.videoId,t.q)}
    catch(e){errs.push(e)}
  }));
  if(!found.size&&errs.length)throw errs[0];
  const ids=[...found.keys()].filter(i=>!seen[i]), items=[];
  const jobs=[];for(let i=0;i<ids.length;i+=50)jobs.push(ids.slice(i,i+50));
  await Promise.all(jobs.map(async b=>{
    const j=await api('videos',{part:'snippet,contentDetails,statistics,player',id:b.join(),maxHeight:720});
    for(const v of j.items||[]){
      const s=v.snippet,d=secs(v.contentDetails?.duration),w=+v.player?.embedWidth,h=+v.player?.embedHeight;
      if(!d||d>opt.max||s.liveBroadcastContent!=='none')continue;
      if(opt.vert&&w&&h&&w>=h)continue;
      if(found.get(v.id)===TREND&&!/[ぁ-んァ-ヶ]/.test(s.title))continue;
      items.push({id:v.id,title:s.title,ch:s.channelTitle,cid:s.channelId,at:s.publishedAt,views:+v.statistics?.viewCount||0,dur:d,
        img:(s.thumbnails?.high||s.thumbnails?.medium||s.thumbnails?.default)?.url||'',topic:found.get(v.id)});
    }
  }));
  const old=more?pool.items:[], has=new Set(old.map(v=>v.id));
  pool={at:Date.now(),tokens,items:[...old,...items.filter(v=>!has.has(v.id))]};
  store.set('pool',pool);
}

/* ---- 並べ方: 勢い×好み、テーマとチャンネルが偏らないように混ぜる ---- */
const weight=q=>(topics.find(t=>t.q===q)?.w??1)*Math.pow(1.3,taste[q]||0);
function arrange(items){
  const by={},per={},n={},out=[],hot=[];
  const score=v=>Math.log10(v.views+10)/Math.pow((Date.now()-new Date(v.at))/36e5+6,.35)*Math.pow(1.25,aff[v.cid]||0);
  for(const v of [...items].sort((a,b)=>score(b)-score(a))){
    if(v.tt||seen[v.id]||blocked[v.cid]||v.topic!==TREND&&!topics.some(t=>t.q===v.topic))continue;
    per[v.cid]=(per[v.cid]||0)+1;if(per[v.cid]>3)continue;
    v.topic===TREND?hot.push(v):(by[v.topic]??=[]).push(v);
  }
  let last='';
  for(;;){
    const q=Object.keys(by).filter(k=>by[k].length).sort((a,b)=>((n[a]||0)+1)/weight(a)-((n[b]||0)+1)/weight(b));
    if(!q.length)break;
    const t=q[0]; let i=by[t].findIndex(v=>v.cid!==last); if(i<0)i=0;
    const v=by[t].splice(i,1)[0]; n[t]=(n[t]||0)+1; last=v.cid; out.push(v);
  }
  const gap=Math.max(2,Math.round(4/Math.pow(1.3,taste[TREND]||0))); // 興味4本に話題1本
  if(!out.length)out.push(...hot);else for(let i=gap;hot.length&&i<=out.length;i+=gap+1)out.splice(i,0,hot.shift());
  return TT.mix(out,items,seen);
}

/* ---- 画面 ---- */
const feed=$('feed');
const num=n=>n>=1e8?(n/1e8).toFixed(1)+'億':n>=1e4?(n/1e4).toFixed(n<1e5?1:0)+'万':n.toLocaleString();
const ago=d=>{const h=(Date.now()-new Date(d))/36e5;return h<1?'たった今':h<24?Math.floor(h)+'時間前':Math.floor(h/24)+'日前'};
const url=v=>v.url||'https://www.youtube.com/shorts/'+encodeURIComponent(v.id);
const slide=v=>v.tt?TT.slide(v):`<section class="slide" data-id="${esc(v.id)}"><div class="stage"><div class="box" style="${v.demo?'background:'+v.demo:`background-image:url(&quot;${esc(encodeURI(v.img))}&quot;)`}">${v.demo?`<span>${esc(v.ch)}</span>`:''}</div></div>
<div class="info"><p><b>${esc(v.topic)}</b>${v.demo?'サンプル':`${num(v.views)}回 ・ ${ago(v.at)} ・ ${esc(v.ch)}`}</p><h2>${v.demo?esc(v.title):`<a href="${url(v)}" target="_blank" rel="noopener">${esc(v.title)}</a>`}</h2></div></section>`;
function endSlide(){
  const t=busy?['動画を集めています','テーマごとに新しい動画を探しています。']:note?['集められませんでした',note]:demo?['サンプルはここまで','APIキーを登録すると本物の動画が流れます。']:['ここまで全部見ました','見た動画はもう出てきません。'];
  return `<section class="slide end" id="end"><h2>${t[0]}</h2><p>${esc(t[1])}</p>${busy?'':`<button class="btn" id="more" style="padding:0 24px">${demo?'登録に進む':'もっと集める'}</button>`}</section>`;
}
function draw(keep){
  $('slides').innerHTML=list.map(slide).join('')+endSlide();
  layout(); if(!keep){idx=-1;feed.scrollTop=0} settle();
}
function setEnd(){$('end')?.remove();$('slides').insertAdjacentHTML('beforeend',endSlide())}

let H=0;
function layout(){
  H=feed.clientHeight;
  const st=document.querySelector('.stage'); if(!st)return;
  const w=Math.floor(Math.min(st.clientWidth,st.clientHeight*9/16)),h=Math.floor(w*16/9);
  let c=$('boxCss'); if(!c){c=document.createElement('style');c.id='boxCss';document.head.append(c)}
  c.textContent=`.box,#player,#tplayer{width:${w}px;height:${h}px}`;
  place();
}
function place(){
  const b=feed.querySelectorAll('.slide')[idx]?.querySelector('.box'); if(!b)return;
  const r=b.getBoundingClientRect(),f=feed.getBoundingClientRect();
  $('player').style.top=r.top-f.top+feed.scrollTop+'px'; $('player').style.left=r.left-f.left+'px'; TT.place($('player').style);
}
const ro=new ResizeObserver(()=>{const i=idx;layout();if(i>0)feed.scrollTop=i*H;place()});ro.observe(feed);

let timer;
feed.addEventListener('scroll',()=>{clearTimeout(timer);const p=feed.scrollTop/(H||1),k=Math.round(p);if(k!==idx&&Math.abs(p-k)<.2)settle();else timer=setTimeout(settle,90)},{passive:true});
function settle(){
  const i=Math.max(0,Math.min(list.length,Math.round(feed.scrollTop/(H||1))));
  if(i===idx)return; idx=i;
  const v=list[i]; felt();prev=v;since=Date.now(); rail(v); window.SKIN?.settle(v);
  if(!v){TT.stop();$('player').hidden=true;try{yt?.pauseVideo?.()}catch{};return}
  if(!v.demo){seen[v.id]=Date.now();store.set('seen',seen);play(v)}
  if(!demo&&!busy&&!note&&i>=list.length-4)refill();
}
/* 最後まで見た、すぐ飛ばした、も好みとして覚える */
function felt(){
  const v=prev;if(!v||v.demo||!v.dur)return;
  const s=(Date.now()-since)/1000,k=s<2.5?-.5:s>=v.dur*.85&&s<v.dur*4?1:0,lim=x=>Math.max(-4,Math.min(4,x));if(!k)return;
  aff[v.cid]=lim((aff[v.cid]||0)+k);taste[v.topic]=lim((taste[v.topic]||0)+k*.15);store.set('aff',aff);store.set('taste',taste);
}
function rail(v){
  for(const b of['like','save','nope','share','next'])$(b).style.visibility=v?'':'hidden';
  if(v){$('like').setAttribute('aria-pressed',!!liked[v.id]);$('save').setAttribute('aria-pressed',!!saved[v.id])}
}
const go=i=>feed.scrollTo({top:Math.max(0,i)*H,behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth'});

/* ---- プレーヤー(1つを使い回すので、音の設定が次の動画にも引き継がれる) ---- */
let yt=null,ready=false,want='';
function play(v){
  if(TT.play(v)){want='';$('player').hidden=true;try{yt?.pauseVideo?.()}catch{};place();return}
  want=v.id; $('player').hidden=false; place();
  if(ready){opt.sound?yt.unMute():yt.mute();yt.loadVideoById(v.id);nudge();return}
  if(yt||$('ytapi'))return;
  window.onYouTubeIframeAPIReady=()=>{
    const first=want;
    yt=new YT.Player('yt',{videoId:first,width:'100%',height:'100%',playerVars:{autoplay:1,mute:opt.sound?0:1,playsinline:1,rel:0,origin:location.origin},
      events:{onReady(){ready=true;if(want!==first)yt.loadVideoById(want);else yt.playVideo();nudge()},
        onStateChange(e){if(e.data===0){if(opt.auto&&!document.querySelector('dialog[open]'))go(idx+1);else yt.seekTo(0)}},
        onError(e){if(e.data===153){toast('このアドレスではYouTubeを再生できません。Webに公開したページで開いてください。');return}
          const at=idx;toast('再生できない動画なので次へ進みます');setTimeout(()=>{if(idx===at)go(at+1)},900)}}});
  };
  const s=document.createElement('script');s.id='ytapi';s.src='https://www.youtube.com/iframe_api';
  s.onerror=()=>{s.remove();toast('YouTubeに接続できませんでした')};document.head.append(s);
}

/* 音: iPhoneは、動画を一度タップするまで音つきの再生を止めることがある */
function nudge(){
  const id=want;
  if(opt.sound)setTimeout(()=>{if(want===id&&opt.sound&&!$('player').hidden&&[-1,2,5].includes(yt?.getPlayerState?.()))toast('動画を1回タップすると、音つきで再生します')},1800);
}
$('like').insertAdjacentHTML('beforebegin','<button id="sound"></button>');
function soundUI(){
  $('sound').innerHTML=`<svg viewBox="0 0 24 24"><path d="M4 9.5v5h3.500L12 18.500v-13L7.500 9.500z"/><path d="${opt.sound?'M15.500 9a4.200 4.200 0 0 1 0 6M18 6.500a8 8 0 0 1 0 11':'M16 9.500l5 5M21 9.500l-5 5'}"/></svg>${opt.sound?'音オン':'音オフ'}`;
}
$('sound').onclick=()=>{
  if(opt.sound&&TT.wake())return;
  opt.sound=!opt.sound;store.set('opt',opt);soundUI();if(TT.sound(opt.sound)||!ready)return;
  if(opt.sound){yt.unMute();yt.setVolume(100);yt.playVideo();nudge()}else yt.mute();
};
soundUI();

/* ---- 集める ---- */
async function refill(fresh){
  if(busy||!key)return; busy=true;note='';setEnd();
  const had=list.length;
  try{
    const more=!fresh&&Object.values(pool.tokens).some(t=>t.next);
    await collect(more);
  }catch(e){note=e.message}
  busy=false;
  const have=new Set(list.map(v=>v.id)),add=arrange([...pool.items,...TT.items()].filter(v=>!have.has(v.id)));
  if(!add.some(v=>!v.tt)&&!note)note='条件に合う新しい動画がありません。設定で公開時期や長さを広げてみてください。';
  list.push(...add);
  const at=idx; $('end')?.remove();
  $('slides').insertAdjacentHTML('beforeend',add.map(slide).join('')+endSlide());
  layout(); if(!had||at>=had){idx=-1;settle()}
  return add.length;
}
function start(){
  demo=false;note='';list=arrange([...pool.items,...TT.items()]);draw();
  if(Date.now()-pool.at>3*36e5||list.length<5||!pool.tokens[TREND])refill(pool.at===0||Date.now()-pool.at>3*36e5||!pool.tokens[TREND]);
}
function restart(){$('player').hidden=true;try{yt?.pauseVideo?.()}catch{};pool={at:0,items:[],tokens:{}};store.set('pool',pool);start()}

/* ---- 操作 ---- */
let tt;
function toast(m,act,fn){
  const t=$('toast');t.textContent='';t.append(Object.assign(document.createElement('span'),{textContent:m}));
  if(act)t.append(Object.assign(document.createElement('button'),{textContent:act,onclick(){t.hidden=true;fn()}}));
  t.hidden=false;clearTimeout(tt);tt=setTimeout(()=>t.hidden=true,act?5000:2600);
}
const learn=(q,d)=>{taste[q]=Math.max(-4,Math.min(4,(taste[q]||0)+d));store.set('taste',taste);remix()};
function remix(extra=[]){ // まだ見ていない先の並びに好みを反映
  const head=list.slice(0,idx+2),h=new Set(head.map(v=>v.id));if(demo)return;
  const rest=arrange([...list,...extra].filter((v,i,a)=>!h.has(v.id)&&a.findIndex(x=>x.id===v.id)===i));list=[...head,...rest];
  const s=[...document.querySelectorAll('#slides .slide')].slice(idx+2);s.forEach(e=>e.remove());
  $('slides').insertAdjacentHTML('beforeend',rest.map(slide).join('')+endSlide());layout();
}
$('like').onclick=()=>{const v=list[idx];if(!v)return;const on=!liked[v.id];on?liked[v.id]=Date.now():delete liked[v.id];if(!v.demo){store.set('liked',liked);aff[v.cid]=Math.min(4,(aff[v.cid]||0)+(on?2:-2));store.set('aff',aff);learn(v.topic,on?1:-1)}rail(v)};
$('save').onclick=()=>{const v=list[idx];if(!v)return;if(v.demo)return toast('サンプルは保存できません');if(v.stock)return toast('このTikTokは、ホームの「人気のTikTok」に残っています');if(v.tt)return toast('TikTokは、「…」の「TikTokを追加」の一覧に残っています');
  saved[v.id]?delete saved[v.id]:saved[v.id]=Date.now();store.set('saved',saved);rail(v);toast(saved[v.id]?'保存しました':'保存を外しました')};
$('nope').onclick=()=>{const v=list[idx];if(!v)return;if(v.tt){TT.remove(v.tt);if(v.stock)learn(v.topic,-1);go(idx+1);return v.stock?toast(`「${v.topic}」を減らします`):toast('TikTokの一覧から外しました')}if(!v.demo)learn(v.topic,-1);go(idx+1);
  toast(`「${v.topic}」を減らします`,v.demo?'':'このチャンネルを出さない',()=>{blocked[v.cid]=1;store.set('blocked',blocked);remix();toast('このチャンネルは出しません')})};
$('share').onclick=async()=>{const v=list[idx];if(!v)return;if(v.demo)return toast('サンプルは共有できません');
  try{if(navigator.share)await navigator.share({title:v.title,url:url(v)});else{await navigator.clipboard.writeText(url(v));toast('リンクをコピーしました')}}
  catch(e){if(e.name!=='AbortError')toast('共有できませんでした')}};
$('next').onclick=()=>go(idx+1);
$('slides').onclick=e=>{if(e.target.id==='more'){if(demo)openStart();else{note='';refill()}}};
addEventListener('keydown',e=>{if(document.querySelector('dialog[open]')||/INPUT|SELECT/.test(e.target.tagName))return;
  if(e.key==='ArrowDown'||e.key==='j'){e.preventDefault();go(idx+1)}if(e.key==='ArrowUp'||e.key==='k'){e.preventDefault();go(idx-1)}});
document.querySelectorAll('[data-close]').forEach(b=>b.onclick=()=>b.closest('dialog').close());

/* 設定 */
function drawTopics(){
  $('topics').innerHTML=topics.map((t,i)=>`<div class="topic"><input type="text" id="tp${i}" data-i="${i}" value="${esc(t.q)}" aria-label="テーマ${i+1}"><select id="tw${i}" data-i="${i}" aria-label="${esc(t.q)}の量">${[[2,'多め'],[1,'ふつう'],[.5,'少なめ']].map(([w,l])=>`<option value="${w}"${w===t.w?' selected':''}>${l}</option>`).join('')}</select><button class="del" data-i="${i}" aria-label="${esc(t.q)}を削除">削除</button></div>`).join('');
}
const keepTopics=()=>store.set('topics',topics);
$('topics').onchange=e=>{const t=topics[e.target.dataset.i];e.target.tagName==='SELECT'?t.w=+e.target.value:t.q=e.target.value.trim();keepTopics()};
$('topics').onclick=e=>{if(e.target.className==='del'){topics.splice(e.target.dataset.i,1);keepTopics();drawTopics()}};
$('addForm').onsubmit=e=>{e.preventDefault();const q=$('newTopic').value.trim();if(q&&!topics.some(t=>t.q===q)){topics.push({q,w:1});keepTopics();drawTopics()}$('newTopic').value=''};
const keepOpt=()=>{opt={...opt,vert:$('sVert').checked,auto:$('sAuto').checked,days:+$('sDays').value,max:+$('sMax').value};store.set('opt',opt)};
for(const i of['sVert','sAuto','sDays','sMax'])$(i).onchange=keepOpt;
$('openSet').onclick=()=>{drawTopics();$('sVert').checked=opt.vert;$('sAuto').checked=opt.auto;$('sDays').value=opt.days;$('sMax').value=opt.max;
  $('usage').textContent=`今日の検索: ${used()} / 100回。1回集めるごとに、テーマの数だけ使います。`;$('dSet').showModal()};
$('reload').onclick=()=>{$('dSet').close();key?restart():openStart()};
$('resetTaste').onclick=()=>{taste={};blocked={};aff={};store.set('ttno',{});store.set('aff',aff);store.set('taste',taste);store.set('blocked',blocked);$('dSet').close();toast('リセットしました')};
$('delKey').onclick=()=>{key='';store.set('key','');$('dSet').close();openStart()};

/* 保存一覧: IDだけを持ち、題名は開くたびに取得 */
$('openSaved').onclick=async()=>{
  $('dSaved').showModal();const ids=Object.keys(saved).sort((a,b)=>saved[b]-saved[a]),box=$('savedList');
  if(!ids.length){box.innerHTML='<p>まだありません。動画の横の「保存」を押すと、ここに並びます。</p>';return}
  box.innerHTML='<p>読み込んでいます</p>';const got={};
  try{for(let i=0;i<ids.length;i+=50)for(const v of(await api('videos',{part:'snippet',id:ids.slice(i,i+50).join()})).items||[])got[v.id]=v.snippet}
  catch(e){box.innerHTML=`<p class="err">${esc(e.message)}</p>`;return}
  box.innerHTML=ids.map(i=>{const s=got[i];return `<div class="sv"><img alt="" src="${esc(s?.thumbnails?.medium?.url||'')}"><a href="${url({id:i})}" target="_blank" rel="noopener">${esc(s?.title||'公開が終了した動画')}<small>${esc(s?.channelTitle||'')}</small></a><button class="del" data-id="${esc(i)}">外す</button></div>`}).join('');
};
$('savedList').onclick=e=>{const i=e.target.dataset.id;if(i){delete saved[i];store.set('saved',saved);e.target.closest('.sv').remove();rail(list[idx])}};

/* はじめる */
function openStart(){$('origin').textContent=/^http/.test(location.protocol)?location.origin+'/*':'公開後のアドレス';$('keyErr').textContent='';$('dStart').showModal()}
$('dStart').addEventListener('cancel',e=>{if(!list.length)e.preventDefault()});
$('keyForm').onsubmit=async e=>{
  e.preventDefault();const k=$('key1').value.trim();if(!k){$('keyErr').textContent='キーを貼ってください。';return}
  const old=key;key=k;$('keyGo').disabled=true;
  try{await api('videoCategories',{part:'snippet',regionCode:'JP'});store.set('key',key);$('key1').value='';$('dStart').close();restart()}
  catch(x){key=old;$('keyErr').textContent=x.message}
  $('keyGo').disabled=false;
};
$('demo').onclick=()=>{
  demo=true;list=[['阪神タイガース','甲子園の\n一打を\n縦で見る','テーマごとに、新しくて伸びている動画を集めます','linear-gradient(#173a2b,#c99a2e)'],
   ['AI','気になる\n話題だけ\n次々に','「いいね」を押したテーマは多めに流れます','linear-gradient(#16324a,#3f8f9b)'],
   ['Apple','見た動画は\n二度\n出ません','「興味ない」を押すと減り、チャンネルごと外せます','linear-gradient(#3a3d42,#a4a8ad)']]
   .map(([topic,ch,title,d],i)=>({id:'demo'+i,topic,ch,title,demo:d}));
  $('dStart').close();draw();
};

const insert=a=>{const h=demo?[]:list.slice(0,idx+1);list=[...h,...a,...(demo?[]:list.slice(idx+1)).filter(v=>!a.some(x=>x.id===v.id))];demo=false;
  [...document.querySelectorAll('#slides .slide')].slice(h.length).forEach(e=>e.remove());
  $('slides').insertAdjacentHTML('beforeend',list.slice(h.length).map(slide).join('')+endSlide());layout();if(h.length)go(h.length);else{idx=-1;settle()}};
const ctx={weight,$,esc,store,toast,feed,insert,go:i=>go(i),opt:()=>opt,next:()=>go(idx+1),list:()=>list,idx:()=>idx,pool:()=>pool,saved:()=>saved,seen:()=>seen,blocked:()=>blocked,topics:()=>topics,url,num,ago,
  addTopic:q=>{if(!topics.some(t=>t.q===q)){topics.push({q,w:1});keepTopics()}},mixin:()=>{if(key&&!demo)remix(TT.items())},
  pause:()=>{try{yt?.pauseVideo?.()}catch{};TT.hold('pause')},resume:()=>{if(!TT.hold('play')&&want)try{yt?.playVideo?.()}catch{}}};
TT.init(ctx);window.SKIN?.init(ctx);
addEventListener('pagehide',()=>store.set('seen',seen));
for(const h of['https://www.youtube.com','https://i.ytimg.com','https://www.tiktok.com'])document.head.append(Object.assign(document.createElement('link'),{rel:'preconnect',href:h}));
key?start():(draw(),openStart());
}
