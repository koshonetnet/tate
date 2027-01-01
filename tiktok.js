/* TikTok: リンクを貼って追加し、公式プレーヤーで流す */
var TT=(()=>{
let c,box,frame,cur='',tried=false,timer;
const load=()=>c?c.store.get('tt',{}):{};
const item=([id,t])=>({id:'tt'+id,tt:id,topic:'TikTok',title:t.who?'@'+t.who+' の動画':t.im?'いいねしたTikTok':'追加したTikTok',at:t.at,im:t.im,url:'https://www.tiktok.com/@'+(t.who||'i')+'/video/'+id});
const items=()=>Object.entries(load()).sort((a,b)=>b[1].at-a[1].at).map(item);
const post=type=>frame?.contentWindow?.postMessage({type,'x-tiktok-player':true},'https://www.tiktok.com');
function stop(){clearTimeout(timer);cur='';if(frame){frame.remove();frame=null}if(box)box.hidden=true}
function play(v){
  stop(); if(!v.tt)return false;
  cur=v.tt;tried=false;box.hidden=false;
  frame=document.createElement('iframe');frame.allow='autoplay; fullscreen; encrypted-media';frame.title='TikTok';
  frame.style.cssText='display:block;width:100%;height:100%;border:0';
  frame.src='https://www.tiktok.com/player/v1/'+v.tt+'?autoplay=1&rel=0&description=1&loop='+(c.opt().auto?0:1);
  box.append(frame);
  timer=setTimeout(()=>c.toast('始まらないときは、動画を1回タップしてください'),5000);
  return true;
}
addEventListener('message',e=>{
  if(!frame||e.source!==frame.contentWindow||e.origin!=='https://www.tiktok.com'||!e.data?.['x-tiktok-player'])return;
  const {type,value}=e.data;
  if(type==='onStateChange'){
    if(value===1){
      clearTimeout(timer);
      if(c.opt().sound&&!tried){tried=Date.now();post('unMute')}
    }else if(value===2&&tried&&Date.now()-tried<1200){
      tried=1;post('mute');post('play');c.toast('音は、動画の中のスピーカーを押すと出ます');
    }else if(value===0&&c.opt().auto&&!document.querySelector('dialog[open]'))c.next();
  }else if(type==='onPlayerError'&&value?.errorCode!==3002){c.toast('再生できないTikTokなので次へ進みます');const id=cur;setTimeout(()=>{if(cur===id)c.next()},900)}
});
const sound=on=>{if(!cur)return false;post(on?'unMute':'mute');return true};
const hold=t=>{if(!cur)return false;post(t);return true};
const place=s=>{if(box){box.style.top=s.top;box.style.left=s.left}};
/* YouTube 2本ごとにTikTokを1本はさむ。一度見たものも3時間あければまた流す */
function mix(out,all,seen){
  const a=all.filter(v=>v.tt),now=Date.now(),t=[...a.filter(v=>!seen[v.id]&&!v.im),...a.filter(v=>!seen[v.id]&&v.im).sort(()=>Math.random()-.5),...a.filter(v=>now-seen[v.id]>108e5).sort((x,y)=>seen[x.id]-seen[y.id])],r=[];
  out.forEach((v,i)=>{r.push(v);if(i%2&&t.length)r.push(t.shift())});
  return [...r,...t.slice(0,out.length?0:3)];
}
const slide=v=>`<section class="slide" data-id="${v.id}"><div class="stage"><div class="box"></div></div><div class="info"><p><b>TikTok</b>${new Date(v.at).toLocaleDateString('ja-JP',{month:'long',day:'numeric'})}に追加</p><h2><a href="${c.esc(v.url)}" target="_blank" rel="noopener">${c.esc(v.title)}</a></h2></div></section>`;
function remove(id){const a=load();delete a[id];c.store.set('tt',a)}
async function resolve(u){
  const m=/tiktok\.com\/(?:@([\w.]+)\/(?:video|photo)|player\/v1|embed(?:\/v2)?)\/(\d{8,25})/.exec(u);
  if(m)return {id:m[2],who:m[1]||''};
  const r=await fetch('https://www.tiktok.com/oembed?url='+encodeURIComponent(u)),j=await r.json();
  const id=String(j.embed_product_id||'');if(!/^\d{8,25}$/.test(id))throw Error();
  return {id,who:/^[\w.]+$/.test(j.author_unique_id||'')?j.author_unique_id:''};
}
async function add(text){
  const links=[...new Set(text.match(/https?:\/\/(?:[\w-]+\.)*tiktok\.com\/[^\s"'<>]+/g)||[])],msg=c.$('ttMsg'),go=c.$('ttGo');
  if(!links.length){msg.textContent='TikTokのリンクが見つかりません。TikTokで「共有」→「リンクをコピー」してから貼ってください。';return}
  msg.textContent='読み込んでいます';go.disabled=true;
  const a=load(),ok=[];let bad=0;
  for(const u of links)try{const v=await resolve(u);a[v.id]={at:Date.now(),who:v.who};ok.push(item([v.id,a[v.id]]))}catch{bad++}
  go.disabled=false;c.store.set('tt',a);
  if(!ok.length){msg.textContent='このリンクは読み込めませんでした。削除・非公開の動画か、通信の問題かもしれません。';return}
  msg.textContent='';c.$('ttIn').value='';c.$('dTik').close();c.insert(ok);
  c.toast(`${ok.length}本追加しました`+(bad?`(${bad}本は読み込めず)`:''));
}
function draw(){
  c.$('ttList').innerHTML=items().slice(0,60).map(v=>`<div class="sv" style="grid-template-columns:minmax(0,1fr) 52px 52px"><a href="${c.esc(v.url)}" target="_blank" rel="noopener">${c.esc(v.title)}<small>${new Date(v.at).toLocaleString('ja-JP',{month:'numeric',day:'numeric',hour:'numeric',minute:'2-digit'})}に追加</small></a><button class="x" style="min-width:0" data-p="${v.tt}">見る</button><button class="del" data-d="${v.tt}">外す</button></div>`).join('')||'<p>まだありません。</p>';
}
function init(ctx){
  c=ctx;const $=c.$;
  box=document.createElement('div');box.id='tplayer';box.hidden=true;box.style.cssText='position:absolute;z-index:1;background:#000';c.feed.prepend(box);
  $('openSaved').insertAdjacentHTML('afterend','<button id="openTik"><svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg>TikTokを追加</button>');
  document.body.insertAdjacentHTML('beforeend',`<dialog id="dTik" aria-labelledby="t4"><div class="sheet"><header><h1 id="t4" tabindex="-1" autofocus style="outline:0">TikTokを追加</h1><button class="x" id="ttX">完了</button></header>
<p>TikTokで見たい動画の「共有」→「リンクをコピー」を押してから、ここに戻ってください。</p>
<button class="btn" id="ttPaste">コピーしたリンクを追加</button>
<form id="ttForm"><label for="ttIn"><h3>うまくいかないときは、ここに貼る</h3></label><textarea id="ttIn" rows="3" placeholder="https://vt.tiktok.com/…(何本でもまとめて)" style="width:100%;font:16px/1.4 inherit;color:inherit;padding:10px;border:1px solid var(--line);border-radius:10px;background:var(--up)"></textarea><button class="btn q" id="ttGo">追加する</button></form>
<p class="err" id="ttMsg" role="status"></p><h3>追加したTikTok</h3><div id="ttList"></div></div></dialog>`);
  $('openTik').onclick=()=>{$('ttMsg').textContent='';draw();$('dTik').showModal()};
  $('ttX').onclick=()=>$('dTik').close();
  $('ttForm').onsubmit=e=>{e.preventDefault();add($('ttIn').value)};
  $('ttPaste').onclick=async()=>{let t;try{t=await navigator.clipboard.readText()}catch{$('ttMsg').textContent='自動で貼れませんでした。下の欄を長押しして「ペースト」してください。';return}add(t)};
  $('ttList').onclick=e=>{const {p,d}=e.target.dataset;if(d){remove(d);draw()}if(p){$('dTik').close();c.insert([item([p,load()[p]])])}};
}
return {hold,init,items,play,stop,sound,place,mix,slide,remove};
})();
