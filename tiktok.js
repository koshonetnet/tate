/* TikTok: リンクを貼って追加し、公式プレーヤーで流す */
var TT=(()=>{
let c,box,veil,solo=null;
const load=()=>c?c.store.get('tt',{}):{};
const item=([id,t])=>({id:'tt'+id,tt:id,topic:'TikTok',title:t.who?'@'+t.who+' の動画':t.im?'いいねしたTikTok':'追加したTikTok',at:t.at,im:t.im,url:'https://www.tiktok.com/@'+(t.who||'i')+'/video/'+id});
const mine=()=>Object.entries(load()).sort((a,b)=>b[1].at-a[1].at).map(item);
/* テーマごとに選んだ人気TikTok(stock.js)。idの上位32ビットが投稿日時 */
const stock=()=>{const no=c.store.get('ttno',{}),has=load(),b=c.blocked(),on=new Set(c.topics().map(t=>t.q));return (window.STOCK||[]).filter(([id,who,q])=>on.has(q)&&!no[id]&&!has[id]&&!b['tt@'+who]).map(([id,who,q,title,dur])=>({id:'tt'+id,tt:id,stock:1,dur,topic:q,cid:'tt@'+who,ch:'@'+who,title,at:Number(BigInt(id)>>32n)*1e3,url:'https://www.tiktok.com/@'+who+'/video/'+id}))};
const items=()=>[...mine(),...stock()];
const O='https://www.tiktok.com',say=(f,type,value)=>f?.contentWindow?.postMessage({type,value,'x-tiktok-player':true},O);
function make(id,more){const f=document.createElement('iframe');f.allow='autoplay; fullscreen; encrypted-media';f.title='TikTok';f.style.cssText='position:absolute;inset:0;width:100%;height:100%;border:0;visibility:hidden';f.src=O+'/player/v1/'+id+'?autoplay=1&rel=0&description=1'+(more.length?'&playlist_controls=0&loop=0&playlist='+more.join(','):'&loop='+(c.opt().auto?0:1));box.prepend(f);return f}
/* 1つのプレーヤーに最大20本を並べ、開いたまま次へ送る。動画ごとに開き直すと、iPhoneが音の許可を忘れるため。
   離れるときに今の動画を終わりまで送ると、プレーヤーが次の動画へ進む。次は頭で止めて待たせる */
let P=null,cur=null,muted=false,tried=0,asked=false,t0=0,timer,late;const rec=[],note=(...a)=>{rec.push(((Date.now()/100|0)%1e5)/10+' '+a.join(' '));if(rec.length>150)rec.shift()};
/* 音が止められたら、音つきのまま止めて待つ。動画を1回タップすれば、そのまま音が出る */
function ask(){if(asked)return;asked=Date.now();tried=1;if(P)P.sure=0;note('ask');const f=front();say(f,'pause');say(f,'unMute');cover();c.toast('動画を1回タップすると、音が出ます')}
const same=(a,b)=>!a||!b||Math.abs(a-b)<1.2;
function open(first){
  P?.f.remove();const L=c.list(),i=c.idx(),ids=[],add=v=>{if(v?.tt&&!ids.includes(v.tt)&&ids.length<20)ids.push(v.tt)};
  add(first);L.slice(Math.max(0,i)).forEach(add);if(!ids.length)return P=null;
  const seen=c.seen();items().filter(v=>!seen[v.id]).sort(()=>Math.random()-.5).forEach(add);
  P={ids,pos:0,goal:0,dur:0,old:0,st:-1,f:make(ids[0],ids.slice(1)),len:Object.fromEntries(items().map(v=>[v.tt,v.dur||0]))};
}
const on=()=>!!cur&&!solo&&!!P&&P.ids[P.pos]===cur;
const front=()=>solo||(on()?P.f:null);
function pump(){
  if(!P||P.pos>=P.goal)return;clearTimeout(late);
  say(P.f,'mute');say(P.f,'play');if(P.dur)say(P.f,'seekTo',Math.max(0,P.dur-.05));
  const p=P,n=P.pos;late=setTimeout(()=>{if(P===p&&P.pos===n&&P.pos<P.goal)(p.miss=(p.miss||0)+1)>5?cur?open({tt:cur}):open():pump()},1200);
}
function start(){tried=0;asked=false;t0=Date.now();const f=front();if(!f)return;note('start',cur,solo?'solo':P.pos);f.style.cssText=f.style.cssText.replace(/visibility:[^;]*;?|opacity:[^;]*;?|pointer-events:[^;]*;?/g,'');box.style.zIndex=1;say(f,'play');if(c.opt().sound)loud()}
function loud(){tried=Date.now();say(front(),'unMute')}
const cover=()=>{veil.style.display=on()&&P.sure&&!asked&&!(muted&&c.opt().sound)?'block':'none'};
/* 隠すときも裏で動かし続ける(完全に隠すと、次の動画の始まりが遅れて音の許可が切れる) */
function back(f){f.style.visibility='visible';f.style.opacity='.01';f.style.pointerEvents='none';box.style.zIndex=0}
function leave(){
  clearTimeout(timer);if(solo){solo.remove();solo=null}
  else if(on()){back(P.f);if(P.pos+1<P.ids.length){P.goal=P.pos+1;pump()}else{P.f.remove();P=null}}
  cur=null;tried=0;asked=false;
}
function stop(){leave();if(box){box.style.visibility='hidden';cover()}}
function play(v){
  stop();if(!v.tt){if(!P)setTimeout(()=>{if(!P&&!cur)open()},700);return false}
  cur=v.tt;box.style.visibility='visible';
  const k=P?P.ids.indexOf(cur,P.pos):-1;
  if(!P)open(v);else if(k<0||k-P.pos>3)solo=make(cur,[]);else if(k>P.pos){P.goal=k;pump()}
  if(solo||on()&&P.pos>=P.goal)start();cover();
  timer=setTimeout(()=>c.toast('始まらないときは、動画を1回タップしてください'),6000);
  return true;
}
/* プレーヤーの中で直接スワイプされたときは、こちらの画面も同じ向きに動かす */
function slid(d){const id=cur,back=P.pos>0&&d&&P.len[P.ids[P.pos-1]]&&same(d,P.len[P.ids[P.pos-1]])&&!(P.len[P.ids[P.pos+1]]&&same(d,P.len[P.ids[P.pos+1]]));
  P.f.style.opacity='.01';P.pos+=back?-1:1;P.goal=P.pos;P.dur=d;cur=null;say(P.f,'mute');say(P.f,'pause');c.go(c.idx()+(back?-1:1))}
addEventListener('message',e=>{
  if(e.origin!==O||!e.data?.['x-tiktok-player'])return;
  const {type,value}=e.data,main=P&&e.source===P.f.contentWindow;if(!main&&e.source!==solo?.contentWindow)return;
  const shown=main?on():true;
  if(type!=='onCurrentTime'&&type!=='onVolumeChange')note(main?'P'+P.pos:'solo',shown?'':'(裏)',type,JSON.stringify(value));
  if(type==='onMute'){if(shown){muted=!!value;if(muted&&c.opt().sound&&!asked&&tried!==1&&Date.now()-t0<2500)ask();cover()}return}
  if(type==='onPlayerReady'&&shown&&!P?.wait)return start();
  if(type==='onCurrentTime'&&shown){clearTimeout(timer);if(main&&!P.sure&&!asked&&P.st===1&&Date.now()-t0>1500){P.sure=1;cover()}}
  if(main&&type==='onCurrentTime'){
    const d=value?.duration||0,x=value?.currentTime||0;if(!d)return;
    if(P.wait){if(d===P.old&&Date.now()-P.wait<1500)return;P.wait=0;P.miss=0;P.dur=d;P.st=1;
      const w=P.len[P.ids[P.pos]];if(!same(d,w)){const k=P.ids.findIndex((id,i)=>i>P.pos&&P.len[id]&&same(d,P.len[id]));if(k>0){P.pos=k;P.goal=Math.max(P.goal,k)}}
      if(P.pos<P.goal)return pump();
      if(on())start(),cover();else{say(P.f,'pause');say(P.f,'seekTo',0);if(cur&&!solo){solo=make(cur,[]);start();cover()}}
      return}
    if(P.dur&&Math.abs(d-P.dur)>.01&&P.pos>=P.goal){if(shown)slid(d);return}
    if(!P.dur){P.dur=d;if(P.pos<P.goal)return pump();if(!shown){say(P.f,'pause');say(P.f,'seekTo',0)}return}
    if(shown&&x>d-1.2&&!P.turn&&(!c.opt().auto||document.querySelector('dialog[open]'))){const p=P,id=cur;P.turn=setTimeout(()=>{p.turn=0;if(P===p&&cur===id)say(P.f,'seekTo',0)},Math.max(0,(d-x-.2)*1e3))}
    return}
  if(type==='onStateChange'){
    if(main)P.st=value;
    if(main&&value===0){
      if(P.pos+1<P.ids.length){const p=P;P.pos++;P.goal=Math.max(P.goal,P.pos);P.old=P.dur;P.dur=0;P.wait=Date.now();clearTimeout(late);for(const ms of[40,120,200,300,400,500,600,700,800,900,1600])setTimeout(()=>{if(P===p&&P.wait&&P.st!==1)say(P.f,'play')},ms)}
      if(shown){back(P.f);say(P.f,'mute');const last=P.ids[P.pos]===cur;cur=null;if(last){P.f.remove();P=null}c.next()}
      return}
    if(!shown)return;
    if(value===1){clearTimeout(timer);if(asked){if(Date.now()-asked<450){say(front(),'pause');return}asked=false;tried=1;muted=false;if(P)P.sure=1;note('tapped');cover();return}if(c.opt().sound&&!tried)loud()}
    else if(value===2&&tried>1&&Date.now()-tried<1800)ask();
    else if(value===0&&c.opt().auto&&!document.querySelector('dialog[open]'))c.next();
  }else if(type==='onPlayerError'&&shown&&c.opt().sound&&value?.errorCode>3000&&Date.now()-t0<4000)ask();
  else if(type==='onPlayerError'&&value?.errorCode!==3002&&shown){c.toast('再生できないTikTokなので次へ進みます');const id=cur;setTimeout(()=>{if(cur===id)c.next()},900)}
});
const sound=on=>{if(!cur)return false;if(on)loud();else{tried=1;say(front(),'mute')}return true};
const wake=()=>{if(!cur||!asked&&!muted)return false;say(front(),'unMute');say(front(),'play');c.toast('動画を1回タップすると、音が出ます');return true};
const hold=t=>{if(!cur)return false;say(front(),t);return true};
const place=s=>{if(box){box.style.top=s.top;box.style.left=s.left}};
/* YouTube 2本ごとにTikTokを1本はさむ。一度見たものも3時間あければまた流す */
function mix(out,all,seen){
  const a=all.filter(v=>v.tt),now=Date.now(),luck=new Map(a.map(v=>[v,Math.random()**(1/(v.stock?c.weight(v.topic):1))])),t=[...a.filter(v=>!seen[v.id]&&!v.im&&!v.stock),...a.filter(v=>!seen[v.id]&&(v.im||v.stock)).sort((x,y)=>luck.get(y)-luck.get(x)),...a.filter(v=>now-seen[v.id]>(v.stock?6048e5:108e5)).sort((x,y)=>seen[x.id]-seen[y.id])],r=[];
  if(P){const q=v=>{const k=P.ids.indexOf(v.tt,P.pos);return k<0||P.ids[k]===cur?99:k};t.sort((x,y)=>q(x)-q(y))}
  out.forEach((v,i)=>{r.push(v);if(i%2&&t.length)r.push(t.shift())});
  return [...r,...t.slice(0,out.length?0:3)];
}
const slide=v=>`<section class="slide" data-id="${v.id}"><div class="stage"><div class="box"></div></div><div class="info"><p><b>TikTok</b>${new Date(v.at).toLocaleDateString('ja-JP',{month:'long',day:'numeric'})}に追加</p><h2><a href="${c.esc(v.url)}" target="_blank" rel="noopener">${c.esc(v.title)}</a></h2></div></section>`;
function remove(id){const a=load();delete a[id];c.store.set('tt',a);const n=c.store.get('ttno',{});n[id]=1;c.store.set('ttno',n)}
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
  c.$('ttList').innerHTML=mine().slice(0,60).map(v=>`<div class="sv" style="grid-template-columns:minmax(0,1fr) 52px 52px"><a href="${c.esc(v.url)}" target="_blank" rel="noopener">${c.esc(v.title)}<small>${new Date(v.at).toLocaleString('ja-JP',{month:'numeric',day:'numeric',hour:'numeric',minute:'2-digit'})}に追加</small></a><button class="x" style="min-width:0" data-p="${v.tt}">見る</button><button class="del" data-d="${v.tt}">外す</button></div>`).join('')||'<p>まだありません。</p>';
}
function init(ctx){
  c=ctx;const $=c.$;
  box=document.createElement('div');box.id='tplayer';box.style.cssText='position:absolute;z-index:1;visibility:hidden';c.feed.prepend(box);
  veil=document.createElement('div');veil.style.cssText='position:absolute;inset:64px 0 70px;display:none';veil.onclick=()=>say(front(),P?.st===1?'pause':'play');box.append(veil);
  $('openSaved').insertAdjacentHTML('afterend','<button id="openTik"><svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg>TikTokを追加</button>');
  document.body.insertAdjacentHTML('beforeend',`<dialog id="dTik" aria-labelledby="t4"><div class="sheet"><header><h1 id="t4" tabindex="-1" autofocus style="outline:0">TikTokを追加</h1><button class="x" id="ttX">完了</button></header>
<p>TikTokで見たい動画の「共有」→「リンクをコピー」を押してから、ここに戻ってください。</p>
<button class="btn" id="ttPaste">コピーしたリンクを追加</button>
<form id="ttForm"><label for="ttIn"><h3>うまくいかないときは、ここに貼る</h3></label><textarea id="ttIn" rows="3" placeholder="https://vt.tiktok.com/…(何本でもまとめて)" style="width:100%;font:16px/1.4 inherit;color:inherit;padding:10px;border:1px solid var(--line);border-radius:10px;background:var(--up)"></textarea><button class="btn q" id="ttGo">追加する</button></form>
<p class="err" id="ttMsg" role="status"></p><h3>追加したTikTok</h3><div id="ttList"></div><button class="btn q" id="ttRec">音が出ないとき: 動作記録をコピー</button></div></dialog>`);
  $('openTik').onclick=()=>{$('ttMsg').textContent='';draw();$('dTik').showModal()};
  $('ttRec').onclick=async()=>{try{await navigator.clipboard.writeText('TATE記録\n'+rec.join('\n'));$('ttMsg').textContent='コピーしました。Claudeのチャットに貼ってください。'}catch{$('ttMsg').textContent='コピーできませんでした。'}};
  $('ttX').onclick=()=>$('dTik').close();
  $('ttForm').onsubmit=e=>{e.preventDefault();add($('ttIn').value)};
  $('ttPaste').onclick=async()=>{let t;try{t=await navigator.clipboard.readText()}catch{$('ttMsg').textContent='自動で貼れませんでした。下の欄を長押しして「ペースト」してください。';return}add(t)};
  $('ttList').onclick=e=>{const {p,d}=e.target.dataset;if(d){remove(d);draw()}if(p){$('dTik').close();c.insert([item([p,load()[p]])])}};
}
return {wake,hold,init,items,mine,stock,play,stop,sound,place,mix,slide,remove};
})();
