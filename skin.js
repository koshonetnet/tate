/* 見た目: 奥行きのあるデッキ、ガラスのドック、棚で選ぶホーム */
var SKIN=(()=>{
const CSS=`
:root{--bg:#000;--up:#1d1d20;--line:#2e2e33;--ink:#fff;--sub:#a1a1a8;--hot:#fff}
#app{isolation:isolate;background:#000}
#feed{z-index:1}.slide{padding-top:max(var(--st),20px);padding-bottom:calc(var(--sb) + 2px)}.stage{margin-right:0}.slide .box,.slide .info{visibility:hidden}.info{height:58px;padding:0}
.slide .box:has(span){visibility:visible;border-radius:20px}
#player,#tplayer{background:none!important;border-radius:20px;overflow:hidden;transform-origin:50% 50%;backface-visibility:hidden;transition:opacity .35s}
#deck{position:absolute;inset:0;z-index:0;perspective:1100px;perspective-origin:50% 42%;pointer-events:none}
.card{position:absolute;border-radius:20px;background:#131316 center/cover;will-change:transform;backface-visibility:hidden;display:grid;place-items:center;font-size:22px;font-weight:800;color:#77777f}
.card::before,.card::after{content:"";position:absolute;inset:0;border-radius:inherit}
.card::before{background:#000;opacity:var(--dim,0)}
.card::after{box-shadow:inset 0 1px 0 rgba(255,255,255,.55),inset 0 0 0 1px rgba(255,255,255,.14);background:linear-gradient(115deg,transparent 35%,rgba(255,255,255,.26) 50%,transparent 65%) var(--sheen,140%) 0/260% 100% no-repeat}
.glass{background:linear-gradient(rgba(92,92,98,.46),rgba(44,44,48,.56));-webkit-backdrop-filter:blur(26px) saturate(1.5);backdrop-filter:blur(26px) saturate(1.5);box-shadow:inset 0 1px .5px rgba(255,255,255,.6),inset 0 -1px .5px rgba(255,255,255,.14),inset 0 0 0 .5px rgba(255,255,255,.2),0 18px 40px rgba(0,0,0,.6)}
#hud{position:absolute;z-index:3;left:0;right:0;bottom:calc(var(--sb) + 1px);padding:0 8px;pointer-events:none}#hud>*{pointer-events:auto}
#dock div{flex:1}#more [aria-pressed=true] svg{fill:#fff}#hud a{display:block;text-decoration:none;font-size:15px;line-height:1.35;font-weight:700;letter-spacing:-.015em;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#hud p{margin:0;color:var(--sub);font-size:12px;font-weight:500;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}#hud p b{color:#fff;margin-right:9px}#hud p i{font-style:normal;font-weight:800;color:#000;background:#fff;border-radius:4px;padding:1px 5px;margin-right:8px}
#dock{height:54px;border-radius:27px;padding:0 4px;display:flex;align-items:center}
#dock button{flex:none;width:42px;height:48px;border-radius:24px;display:grid;place-content:center;gap:0!important;line-height:0;font-size:0;transition:transform .5s cubic-bezier(.2,1.7,.35,1),background .2s}
#dock button:active{transform:scale(.86);background:rgba(255,255,255,.16)}
#dock [aria-pressed=true] svg{fill:#fff}#like[aria-pressed=true] svg{animation:pop .65s cubic-bezier(.2,1.8,.35,1)}
@keyframes pop{0%{transform:scale(.4)}45%{transform:scale(1.35)}}
.ring{position:absolute;z-index:8;width:20px;height:20px;border-radius:50%;box-shadow:0 0 0 2px #fff,0 0 40px 8px rgba(255,255,255,.55);pointer-events:none;animation:ring .7s ease-out forwards}
@keyframes ring{from{transform:translate(-50%,-50%);opacity:.9}to{transform:translate(-50%,-50%) scale(9);opacity:0}}
#more{position:absolute;z-index:6;left:20px;right:20px;bottom:calc(var(--sb) + 66px);border-radius:28px;padding:8px;transform-origin:88% 100%;transform:perspective(900px) translateY(40px) rotateX(-38deg) scale(.5);opacity:0;visibility:hidden;transition:transform .48s cubic-bezier(.2,1.25,.3,1),opacity .2s,visibility 0s .3s}
.open #more{transform:none;opacity:1;visibility:visible;transition:transform .48s cubic-bezier(.2,1.25,.3,1),opacity .15s}
#more button{width:100%;height:52px;border-radius:20px;padding:0 16px;display:flex;align-items:center;gap:14px;font-size:16px;font-weight:600}#more button:active{background:rgba(255,255,255,.16)}
#shade{position:absolute;inset:0;z-index:5;background:rgba(0,0,0,.55);opacity:0;pointer-events:none;transition:opacity .3s}.open #shade{opacity:1;pointer-events:auto}
#more{background:rgba(40,40,44,.9)}#toast{z-index:9;left:8px;right:184px;bottom:calc(var(--sb) + 1px);min-height:54px;padding:4px 14px;border-radius:27px;flex-direction:column;justify-content:center;gap:0;font-size:12px;line-height:1.4;font-weight:600}#toast button{text-align:left;min-height:24px;color:#0a58d0}.btn{color:#000}.x{color:#fff}#more [style*=hidden]{display:none}
#home{background:#000;overflow:hidden}#home[open]{animation:rise .5s cubic-bezier(.2,1,.3,1)}@keyframes rise{from{transform:scale(1.09);opacity:0}}
#hs{height:100%;overflow-y:auto;overscroll-behavior:contain;padding-bottom:calc(var(--sb) + 30px)}
#hx{position:absolute;z-index:3;right:16px;top:calc(var(--st) + 10px);width:44px;height:44px;border-radius:22px;display:grid;place-items:center}
#bill{position:relative;height:62vh;min-height:400px;display:flex;flex-direction:column;justify-content:flex-end;padding:0 20px 22px;background:#131316 center/cover}
#bill::before{content:"";position:absolute;inset:0;background:linear-gradient(transparent 40%,rgba(0,0,0,.75) 72%,#000)}#bill>*{position:relative}
#bill h2{margin:0;font-size:30px;line-height:1.16;font-weight:900;letter-spacing:-.03em;display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden;text-wrap:balance}#bill p{margin:8px 0 14px;font-size:14px;font-weight:600;color:#d0d0d6}
#bill button{height:50px;border-radius:10px;background:#fff;color:#000;font-size:17px;font-weight:800;display:flex;align-items:center;justify-content:center;gap:8px}#bill button svg{width:20px;height:20px;fill:#000;stroke:none}
.shelf h3{margin:24px 20px 10px;font-size:19px;font-weight:800;letter-spacing:-.01em}
.shelf div{display:flex;gap:9px;overflow-x:auto;padding:0 20px 4px;scrollbar-width:none;scroll-snap-type:x proximity;scroll-padding-left:20px}.shelf div::-webkit-scrollbar{display:none}
.po{position:relative;flex:none;width:112px;height:176px;border-radius:10px;background:#1d1d20 center/cover;scroll-snap-align:start;box-shadow:inset 0 0 0 .5px rgba(255,255,255,.28);display:grid;place-items:center;padding:10px;font-size:14px;font-weight:700;overflow-wrap:anywhere;transition:transform .4s cubic-bezier(.2,1.4,.35,1)}.po:active{transform:scale(.94)}.po.was{opacity:.45}
.rk{display:flex;flex:none;align-items:flex-end;scroll-snap-align:start}.rk b{font:900 148px/.8 -apple-system,"Arial Black",sans-serif;letter-spacing:-.09em;color:#000;-webkit-text-stroke:3px #7d7d86;margin-right:-16px;min-width:74px;text-align:right;padding-right:10px}
.fly{position:fixed;z-index:99;border-radius:10px;background:#131316 center/cover;box-shadow:0 30px 80px #000}
#intro{position:fixed;inset:0;z-index:100;background:#000;display:grid;place-items:center;animation:out .4s 1.15s forwards;pointer-events:none}#intro b{font:900 64px/1 -apple-system,sans-serif;letter-spacing:.06em;animation:zoom 1.5s cubic-bezier(.6,0,.9,.4) forwards}
#intro::after{content:"";position:absolute;width:3px;height:0;background:#fff;box-shadow:0 0 50px 14px rgba(255,255,255,.7);animation:beam 1.3s .25s ease-in-out}
@keyframes zoom{0%{transform:scale(.86);opacity:0;filter:blur(8px)}30%,55%{transform:none;opacity:1;filter:none}100%{transform:scale(7);opacity:0;filter:blur(14px)}}@keyframes beam{0%{height:0;transform:translateX(-120px)}50%{height:120px}100%{height:0;transform:translateX(120px)}}@keyframes out{to{opacity:0;visibility:hidden}}
.chips{display:flex;flex-wrap:wrap;gap:8px}.chips button{height:44px;padding:0 15px;border-radius:22px;background:var(--up);font-weight:600}.chips button:disabled{background:#fff;color:#000}
`;
const svg=p=>`<svg viewBox="0 0 24 24" aria-hidden="true">${p}</svg>`,still=matchMedia('(prefers-reduced-motion:reduce)').matches;
let c,$,deck,cards=new Map(),H=1,box=null,top3={},shown=-1,raf=0,alive='';
const pic=v=>v.img||(v.tt||v.demo?'':`https://i.ytimg.com/vi/${v.id}/hqdefault.jpg`);
const bg=v=>{const u=pic(v);return u?`background-image:url(&quot;${c.esc(encodeURI(u))}&quot;)`:''};
const heat=v=>v.views/((Date.now()-new Date(v.at))/36e5+3);
const top=()=>c.pool().items.filter(v=>!c.blocked()[v.cid]).sort((a,b)=>heat(b)-heat(a)).slice(0,10);
function measure(){
  const b=document.querySelector('.slide .box');H=c.feed.clientHeight||1;if(!b){box=null;return}
  const r=b.getBoundingClientRect(),s=b.closest('.slide').getBoundingClientRect();box={w:r.width,h:r.height,x:r.left-s.left,y:r.top-s.top};
}
function pose(d){
  if(d<0)return {y:d*H*1.02,t:`translateZ(${-d*210}px) rotateX(${-d*34}deg) rotateZ(${d*3}deg)`,o:'50% 50%',dim:0,a:1};
  const e=Math.min(d,3),b=d<1?Math.sin(d*Math.PI):0;
  return {y:-e*16-b*10,t:`rotateX(${b*-9}deg) scale(${1-e*.075})`,o:'50% 0',dim:Math.min(.8,e*.24),a:d>3?Math.max(0,1-(d-3)*2):1};
}
function draw(){
  raf=0;const L=c.list(),p=c.feed.scrollTop/H,keep=new Set(),on=c.idx();
  if(!box)measure();
  if(box)for(let i=Math.max(0,Math.floor(p)-1);i<Math.min(L.length,p+3.9);i++){
    const d=i-p,v=L[i];if(d<-1.02||v.demo)continue;keep.add(v.id);
    let e=cards.get(v.id);if(!e){e=document.createElement('div');e.className='card';const u=pic(v);if(u)e.style.backgroundImage=`url("${encodeURI(u)}")`;else e.textContent='TikTok';deck.append(e);cards.set(v.id,e)}
    const q=pose(d),s=e.style;s.left=box.x+'px';s.top=box.y+'px';s.width=box.w+'px';s.height=box.h+'px';s.zIndex=1e4-i;s.transformOrigin=q.o;s.transform=`translateY(${q.y}px) ${q.t}`;
    const live=i===on&&alive===v.id&&d<=.01;s.opacity=live&&d<-.01?0:q.a;s.setProperty('--dim',q.dim);s.setProperty('--sheen',140-(Math.abs(d)<1?Math.abs(d-Math.round(d))*240:0)+'%');
  }
  for(const [k,e] of cards)if(!keep.has(k)){e.remove();cards.delete(k)}
  const d=on-p,q=pose(Math.min(0,d));
  for(const n of['player','tplayer']){const s=$(n).style;s.transform=d<-.005?`perspective(1100px) translateY(${q.y-d*H}px) ${q.t}`:'none';s.opacity=d>.02||alive!==L[on]?.id?0:1}
  const k=Math.round(p),f=Math.abs(p-k),h=$('hud'),v=L[k],t=h.querySelector('div');h.style.visibility=v?'':'hidden';
  t.style.opacity=Math.max(0,1-f*2.6);t.style.transform=`translateY(${(k-p)*30}px)`;
  if(v&&shown!==v.id){shown=v.id;const a=t.querySelector('a'),r=top3[v.id];a.textContent=v.title;v.demo?a.removeAttribute('href'):a.href=c.url(v);
    t.querySelector('p').innerHTML=(r?`<i>いま${r}位</i>`:'')+`<b>${c.esc(v.topic)}</b>`+(v.stock?c.esc('TikTok　'+v.ch):v.tt||v.demo?'':c.esc([v.views?c.num(v.views)+'回':'',v.ch].filter(Boolean).join('　')))}
}
const ask=()=>{raf||=requestAnimationFrame(draw)};
/* 動画が切り替わったら、静止画から本物へ静かに入れ替える */
function settle(v){alive='';const id=v?.id;if(id)setTimeout(()=>{if(c.list()[c.idx()]?.id===id){alive=id;ask()}},200);ask()}
/* ホーム */
function shelf(name,vs,rank){
  if(!vs.length)return '';const seen=c.seen();
  return `<section class="shelf"><h3>${c.esc(name)}</h3><div>`+vs.map((v,i)=>{const p=`<button class="po${seen[v.id]&&!v.tt?' was':''}" data-id="${c.esc(v.id)}" aria-label="${c.esc(v.title)}" style="${bg(v)}">${pic(v)?'':c.esc(v.title)}</button>`;return rank?`<span class="rk"><b aria-hidden="true">${i+1}</b>${p}</span>`:p}).join('')+'</div></section>';
}
const saved=()=>Object.entries(c.saved()).sort((a,b)=>b[1]-a[1]).map(([id])=>c.pool().items.find(v=>v.id===id)||{id,title:'保存した動画',topic:'保存',views:0,ch:'',at:new Date().toISOString()});
function home(){
  const t=top(),seen=c.seen(),f=t.find(v=>!seen[v.id])||t[0],it=c.pool().items.filter(v=>!c.blocked()[v.cid]);
  $('hs').innerHTML=(f?`<div id="bill" style="${bg(f)}"><h2>${c.esc(f.title)}</h2><p>${c.esc(f.topic)}　${c.num(f.views)}回　${c.ago(f.at)}</p><button data-id="${c.esc(f.id)}">${svg('<path d="M6 3.500v17l15-8.500z"/>')}再生</button></div>`:'<div style="height:90px"></div>')
    +shelf('いま伸びている TOP 10',t,1)+shelf('あなたのTikTok',TT.mine().slice(0,20))+shelf('人気のTikTok',TT.stock().sort((a,b)=>!!seen[a.id]-!!seen[b.id]||b.at-a.at).slice(0,20))+shelf('いま話題',it.filter(v=>v.topic==='話題').sort((a,b)=>heat(b)-heat(a)).slice(0,20))+c.topics().map(q=>shelf(q.q,it.filter(v=>v.topic===q.q).sort((a,b)=>!!seen[a.id]-!!seen[b.id]||heat(b)-heat(a)).slice(0,20))).join('')+shelf('保存した動画',saved().slice(0,30));
  c.pause();$('home').showModal();$('hs').scrollTop=0;
}
function pick(b){
  const id=b.dataset.id,v=c.pool().items.find(v=>v.id===id)||TT.items().find(v=>v.id===id)||saved().find(v=>v.id===id);if(!v)return;
  const el=b.closest('#bill')||b,r=el.getBoundingClientRect(),a=$('app').getBoundingClientRect(),done=()=>{$('home').close('pick');c.insert([v])};
  if(still||!box)return done();
  const e=document.createElement('div');e.className='fly';const u=pic(v);if(u)e.style.backgroundImage=`url("${encodeURI(u)}")`;$('home').append(e);$('hs').animate({opacity:[1,0]},{duration:300,fill:'forwards'});
  e.animate([{left:r.left+'px',top:r.top+'px',width:r.width+'px',height:r.height+'px'},{left:a.left+box.x+'px',top:a.top+box.y+'px',width:box.w+'px',height:box.h+'px',borderRadius:'20px'}],{duration:460,easing:'cubic-bezier(.2,1,.3,1)',fill:'forwards'}).onfinish=()=>{done();$('hs').getAnimations().forEach(x=>x.cancel());e.remove()};
}
/* TikTokの書き出しデータ(JSON / zip)を端末の中だけで読む */
async function texts(file){
  if(!/\.zip$/i.test(file.name))return [await file.text()];
  const b=await file.arrayBuffer(),d=new DataView(b),out=[];let e=b.byteLength-22;while(e>=0&&d.getUint32(e,true)!==0x06054b50)e--;if(e<0)throw Error();
  let p=d.getUint32(e+16,true);
  for(let n=d.getUint16(e+10,true);n--;){
    const m=d.getUint16(p+10,true),z=d.getUint32(p+20,true),l=d.getUint16(p+28,true),o=d.getUint32(p+42,true),name=new TextDecoder().decode(new Uint8Array(b,p+46,l));
    if(/\.json$/i.test(name)){const s=o+30+d.getUint16(o+26,true)+d.getUint16(o+28,true),q=new Blob([new Uint8Array(b,s,z)]);out.push(await(m?new Response(q.stream().pipeThrough(new DecompressionStream('deflate-raw'))):q).text())}
    p+=46+l+d.getUint16(p+30,true)+d.getUint16(p+32,true);
  }
  return out;
}
function dig(o,path,hit){if(Array.isArray(o))o.forEach(x=>dig(x,path,hit));else if(o&&typeof o==='object'){hit(o,path);for(const k in o)dig(o[k],path+'/'+k.toLowerCase(),hit)}}
async function load(file){
  const msg=$('imMsg');msg.textContent='読み込んでいます';
  try{
    const vids=new Map(),words={};
    for(const t of await texts(file))dig(JSON.parse(t),'',(o,path)=>{
      const link=String(o.link||o.Link||o.VideoLink||''),when=Date.parse(String(o.date||o.Date||'').replace(' ','T')+'Z')||0;
      if(/like|favou?rite ?video/.test(path)){const m=/\/video\/(\d{8,25})/.exec(link);if(m)vids.set(m[1],Math.max(when,vids.get(m[1])||0))}
      const w=/search/.test(path)?o.SearchTerm||o.searchTerm:/favou?rite ?hashtag/.test(path)?decodeURIComponent(/\/tag\/([^/?]+)/.exec(link)?.[1]||''):'';
      if(w&&String(w).trim().length>1){const k=String(w).trim().slice(0,30);words[k]=(words[k]||0)+1}
    });
    const a=c.store.get('tt',{}),new0=[...vids].sort((x,y)=>y[1]-x[1]).slice(0,600);let n=0;
    for(const [id,at] of new0)if(!a[id]){a[id]={at:at||Date.now(),who:'',im:1};n++}
    c.store.set('tt',a);const ws=Object.entries(words).sort((x,y)=>y[1]-x[1]).slice(0,18).map(x=>x[0]);
    if(!vids.size&&!ws.length)throw Error();
    msg.textContent=`「いいね」とお気に入りから${n}本を取り込みました。`+(n?'次の動画から混ざって流れます。':'');
    $('imWords').innerHTML=ws.length?'<h3>よく検索する言葉。押すとテーマに加わります</h3><div class="chips">'+ws.map(w=>`<button type="button">${c.esc(w)}</button>`).join('')+'</div>':'';
    if(n)c.mixin();
  }catch{msg.textContent='読み取れませんでした。TikTokで形式に「JSON」を選んで書き出したファイルか確認してください。'}
}
function init(ctx){
  c=ctx;$=c.$;const app=$('app');
  document.head.append(Object.assign(document.createElement('style'),{textContent:CSS}));
  deck=document.createElement('div');deck.id='deck';app.prepend(deck);
  app.insertAdjacentHTML('beforeend','<div id="hud"><nav id="dock" class="glass" aria-label="操作"><div><a target="_blank" rel="noopener"></a><p></p></div></nav></div><div id="shade"></div><div id="more" class="glass"></div>');
  const mk=(id,t,p)=>Object.assign(document.createElement('button'),{id,innerHTML:svg(p)+t});
  const hb=mk('openHome','ホーム','<path d="M4 11l8-7 8 7v9h-5v-6H9v6H4z"/>'),mb=mk('openMore','もっと','<path d="M5.500 12h.01M12 12h.01M18.500 12h.01" stroke-width="3.600"/>');
  $('dock').prepend(hb);$('dock').append($('like'),$('nope'),$('sound'),mb);$('more').append($('next'),$('save'),$('share'),$('openTik'),$('openSaved'),$('openSet'));$('rail').remove();
  document.body.insertAdjacentHTML('beforeend',`<dialog id="home" aria-label="ホーム"><div id="hs"></div><button id="hx" class="glass" aria-label="閉じる">${svg('<path d="M6 6l12 12M18 6L6 18"/>')}</button></dialog>`);
  $('ttForm').insertAdjacentHTML('afterend','<h3>TikTokの好みを取り込む</h3><p>TikTokから書き出したデータ(JSONかzip)を選ぶと、「いいね」とお気に入りの動画が流れるようになります。読み取りはこのiPhoneの中だけで行い、どこにも送りません。</p><label class="btn q" style="display:grid;place-items:center">ファイルを選ぶ<input type="file" id="imFile" accept=".json,.zip,application/json,application/zip" style="position:absolute;opacity:0;width:1px;height:1px"></label><p id="imMsg" role="status"></p><div id="imWords"></div>');
  $('imFile').onchange=e=>{const f=e.target.files[0];e.target.value='';if(f)load(f)};
  $('imWords').onclick=e=>{if(e.target.tagName==='BUTTON'){c.addTopic(e.target.textContent);e.target.disabled=true}};
  hb.onclick=home;mb.onclick=()=>app.classList.toggle('open');$('shade').onclick=$('more').onclick=()=>app.classList.remove('open');
  $('hx').onclick=()=>$('home').close();$('home').onclose=()=>{if($('home').returnValue!=='pick')c.resume();$('home').returnValue=''};
  $('hs').onclick=e=>{const b=e.target.closest('[data-id]');if(b)pick(b)};
  $('like').addEventListener('click',()=>{if($('like').getAttribute('aria-pressed')!=='true'||still)return;const r=$('like').getBoundingClientRect(),a=app.getBoundingClientRect(),e=document.createElement('div');e.className='ring';e.style.left=r.left-a.left+r.width/2+'px';e.style.top=r.top-a.top+r.height/2+'px';app.append(e);setTimeout(()=>e.remove(),700)});
  let ty=null;$('hud').addEventListener('touchstart',e=>{ty=e.touches[0].clientY},{passive:true});$('hud').addEventListener('touchend',e=>{const m=e.changedTouches[0].clientY-ty;if(Math.abs(m)>36)c.go(c.idx()+(m<0?1:-1))});
  c.feed.addEventListener('click',e=>{if(box&&e.clientY<box.y)c.next()});
  c.feed.addEventListener('scroll',ask,{passive:true});
  const mo=new MutationObserver(()=>{top3={};top().forEach((v,i)=>top3[v.id]=i+1);shown=-1;measure();ask()});mo.observe($('slides'),{childList:true});
  const ro=new ResizeObserver(()=>setTimeout(()=>{measure();ask()},30));ro.observe(c.feed);
  if(!still){document.body.insertAdjacentHTML('beforeend','<div id="intro" aria-hidden="true"><b>TATE</b></div>');setTimeout(()=>$('intro').remove(),1700)}
}
return {init,settle};
})();
