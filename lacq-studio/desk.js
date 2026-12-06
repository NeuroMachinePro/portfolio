const recipes = [
  {group:'nails', service:'art', colors:['#e24725','#bbb9b6','#241e23'], paper:'#f9dbcc', note:'Графичное каре, серебристая подводка и зеркальные ногти. Акцент этого образа — маникюр с хромированным финишем.', action:'Хромированный маникюр',design:'Киноварь и хром · Хром'},
  {group:'hair', service:'style', colors:['#c4d93a','#322c2e','#efe1ab'], paper:'#e7efb5',note:'Короткая укладка волнами и яркая прядь у лица. Начните со скульптурной укладки по форме вашей стрижки.',action:'Укладка волнами',design:'Волны шартреза · Референс укладки'},
  {group:'face', service:'makeup', colors:['#856c97','#3f1e42','#ded3c7'],paper:'#ecdaef',note:'Сливовый контур глаз, тёмная помада и гладко убранные волосы. Основу образа задаёт макияж в холодной гамме.',action:'Сливовый макияж',design:'Сливовый шёлк · Референс макияжа'}
];
const motion = matchMedia('(prefers-reduced-motion: reduce)');
let current=0, flipped=false, pointerTilt={x:0,y:0}, drag=null, slip=0, ignoreClick=0, raf=0, previous=0;
const space=$('#deck-space'), deck=$('#deck');
const cards=looks.map((look,index)=>{
  const recipe=recipes[index],node=document.createElement('article');
  node.className='print';node.style.setProperty('--back',recipe.paper);
  node.innerHTML='<div class="print-inner"><button class="face" type="button"><span class="photo"><img alt="'+look.alt+'" src="assets/'+look.id+'.webp" draggable="false"><span class="card-number">L.</span></span><span class="caption"><strong>'+look.title+'</strong><span class="swatch-sign" aria-hidden="true">'+recipe.colors.map(c=>'<i style="--c:'+c+'"></i>').join('')+'</span></span></button><div class="reverse"><span class="mini">Lacq.</span><h2>'+look.title+'</h2><p>'+recipe.note+'</p><button class="view-photo">Рассмотреть фото</button><button class="action book-look">'+recipe.action+'</button></div></div>';
  node.querySelector('.face').onclick=()=>{if(performance.now()<ignoreClick)return;if(index===current)turnCard();else selectLook(index);};
  node.querySelector('.view-photo').onclick=()=>openViewer(index);
  node.querySelector('.book-look').onclick=()=>begin(recipe.group,recipe.service,recipe.design);
  deck.append(node);
  return {node,pos:{x:0,y:40,z:-130,r:0,rx:14,ry:0},vel:{x:0,y:0,z:0,r:0,rx:0,ry:0}};
});
function slot(i){return (i-current+4)%3-1;}
function frame(now){
  raf=0;
  if($('#looks').hidden || document.hidden)return;
  const dt=Math.min(.033,Math.max(.004,(now-previous)/1000||.016));previous=now;
  let moving=false;
  const width=cards[0].node.offsetWidth;
  const pitch=width*(innerWidth<650?.81:.91);
  for(const [i,card] of cards.entries()){
    const s=slot(i),active=s===0,offset=active?slip:slip*.16;
    const target={x:s*pitch+offset,y:active?-8-Math.min(18,Math.abs(slip)*.1):16,z:active?42:-86,
      r:active?-3+offset*.045:s*15,rx:active&&!flipped?pointerTilt.y*6:0,ry:(active&&!flipped?pointerTilt.x*8:0)-s*10};
    for(const k of Object.keys(target)){
      const error=target[k]-card.pos[k];
      if(motion.matches || (Math.abs(error)<.035&&Math.abs(card.vel[k])<.18)){card.pos[k]=target[k];card.vel[k]=0;}
      else {card.vel[k]+=(error*200-card.vel[k]*25)*dt;card.pos[k]+=card.vel[k]*dt;moving=true;}
    }
    const p=card.pos;
    card.node.style.transform='translate3d('+p.x+'px,'+p.y+'px,'+p.z+'px) rotateZ('+p.r+'deg) rotateY('+p.ry+'deg) rotateX('+p.rx+'deg)';
    card.node.style.setProperty('--sheen',(53+p.ry*3.2+p.r*.6)+'%');
  }
  if(moving)wake();
}
function wake(){if(!raf&&!document.hidden)raf=requestAnimationFrame(frame);}
function syncDeck(){
  cards.forEach(({node},i)=>{
    const back=flipped&&current===i;
    node.classList.toggle('flipped',back);node.querySelector('.reverse').inert=!back;node.querySelector('.reverse').setAttribute('aria-hidden',String(!back));
    const face=node.querySelector('.face');face.inert=back;face.setAttribute('aria-label',(i===current?'Перевернуть':'Выбрать')+' образ «'+looks[i].title+'»');
  });
  $('#flip').textContent=flipped?'Вернуть фотографию':'Перевернуть карточку';
  $('#flip').setAttribute('aria-pressed',String(flipped));
  $('#counter').textContent='Образ 0'+(current+1)+' / 03';$('#announcer').textContent=looks[current].title+(flipped?', оборот карточки':'');
  wake();
}
function turnCard(){flipped=!flipped;pointerTilt={x:0,y:0};syncDeck();if(flipped)cards[current].node.querySelector('.view-photo').focus({preventScroll:true});else $('#flip').focus({preventScroll:true});}
function selectLook(index){current=(index+3)%3;flipped=false;pointerTilt={x:0,y:0};slip=0;syncDeck();}
$('#prev').onclick=()=>selectLook(current-1);$('#next').onclick=()=>selectLook(current+1);$('#flip').onclick=turnCard;
space.addEventListener('pointerdown',e=>{
  if(e.button!==0||drag||e.target.closest('.reverse'))return;
  drag={id:e.pointerId,x:e.clientX,y:e.clientY,lastX:e.clientX,lastT:performance.now(),velocity:0,active:false};
});
space.addEventListener('pointermove',e=>{
  if(drag&&drag.id===e.pointerId){
    const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
    if(!drag.active&&Math.abs(dx)>7&&Math.abs(dx)>Math.abs(dy)){drag.active=true;space.setPointerCapture(e.pointerId);}
    if(drag.active){const t=performance.now();drag.velocity=(e.clientX-drag.lastX)/Math.max(1,t-drag.lastT);drag.lastX=e.clientX;drag.lastT=t;slip=Math.min(135,Math.max(-135,dx*.66));wake();}
  }else if(e.pointerType==='mouse'&&!flipped){
    const r=space.getBoundingClientRect();pointerTilt={x:(e.clientX-r.left)/r.width*2-1,y:1-(e.clientY-r.top)/r.height*2};wake();
  }
});
function release(e){
  if(!drag||drag.id!==e.pointerId)return;const d=drag;drag=null;slip=0;
  if(d.active){const delta=e.clientX-d.x;ignoreClick=performance.now()+350;
    if(e.type==='pointerup'&&(Math.abs(delta)>34||(Math.abs(delta)>15&&Math.abs(d.velocity)>.45)))selectLook(current+(delta<0?1:-1));}
  wake();
}
window.addEventListener('pointerup',release);window.addEventListener('pointercancel',release);
space.addEventListener('pointerleave',()=>{pointerTilt={x:0,y:0};wake();});
window.addEventListener('resize',wake);document.addEventListener('visibilitychange',wake);
document.addEventListener('keydown',e=>{if($('#looks').hidden||document.querySelector('dialog[open]')||e.metaKey||e.ctrlKey||e.altKey)return;
  if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();selectLook(current+(e.key==='ArrowRight'?1:-1));}
  if(e.key==='Escape'&&flipped)turnCard();
});
let menuGroup='nails';
function setCatalogue(id){
  const g=groups.find(g=>g.id===id)||groups[0];menuGroup=g.id;
  const img=$('#menu-photo');img.src='assets/'+g.img+'.webp';img.alt=g.alt;
  $('#menu-legend').textContent=g.name+' / '+g.items.length+' процедуры';
  $('#file-tabs').querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.group===id)));
  $('#service-menu').replaceChildren(...g.items.map(([sid,name,detail,price,mins])=>{
    const b=document.createElement('button');b.className='menu-line';b.innerHTML='<span><span class="menu-title">'+name+'</span><small>'+detail+'</small></span><span class="menu-cost">'+cash(price)+'<small>'+mins+' мин</small></span>';b.onclick=()=>begin(g.id,sid);return b;
  }));
  if(!motion.matches&&!$('#services').hidden)img.animate([{opacity:.3,transform:'scale(1.035)'},{opacity:1,transform:'none'}],{duration:350});
}
groups.forEach(g=>{const b=document.createElement('button');b.textContent=g.name;b.dataset.group=g.id;b.onclick=()=>setCatalogue(g.id);$('#file-tabs').append(b);});
setCatalogue(menuGroup);
const rooms=['looks','services','palette','darkroom','studio','contacts'];let transition=null;
function roomFromHash(){const id=location.hash.slice(1);return rooms.includes(id)?id:'looks';}
function route(animate=true){
  const id=roomFromHash();
  function paint(){
    document.body.dataset.room=id;
    for(const room of rooms)document.getElementById(room).hidden=room!==id;
    document.querySelectorAll('.dock a, .contact-link').forEach(a=>{if(a.hash==='#'+id)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current');});
    window.scrollTo({top:0,behavior:'instant'});if(id==='looks')wake();
  }
  transition?.skipTransition();
  if(animate&&document.startViewTransition&&!motion.matches){transition=document.startViewTransition(paint);transition.finished.catch(()=>{});}
  else {paint();if(animate&&!motion.matches)document.getElementById(id).animate([{opacity:0,transform:'translateY(16px)'},{opacity:1,transform:'none'}],{duration:330});}
}
window.addEventListener('hashchange',()=>route());route(false);syncDeck();

const viewer=$('#viewer'),vp=$('#viewport'),zoomImg=$('#zoom-photo');
let magnify=1.4,panX=0,panY=0,pan=null,examined=0;
function zoomPaint(){
  const maxX=vp.clientWidth*(magnify-1)/2,maxY=vp.clientHeight*(magnify-1)/2;
  panX=Math.min(maxX,Math.max(-maxX,panX));panY=Math.min(maxY,Math.max(-maxY,panY));
  zoomImg.style.transform='translate('+panX+'px,'+panY+'px) scale('+magnify+')';
  $('#zoom-read').value=Math.round(magnify*100)+'%';
}
function openViewer(index){
  examined=index;const look=looks[index];zoomImg.src='assets/'+look.id+'.webp';zoomImg.alt=look.alt;$('#zoom-title').textContent=look.title;
  magnify=1.4;panX=panY=0;$('#zoom-level').value=140;viewer.showModal();zoomPaint();
  if(!motion.matches){
    const a=cards[index].node.getBoundingClientRect(),b=viewer.getBoundingClientRect();
    viewer.animate([{transform:'translate('+(a.x+a.width/2-b.x-b.width/2)+'px,'+(a.y+a.height/2-b.y-b.height/2)+'px) scale('+Math.min(a.width/b.width,a.height/b.height)+') rotate(-3deg)',opacity:.2},{transform:'none',opacity:1}],{duration:420,easing:'cubic-bezier(.15,.8,.25,1)'});
  }
}
$('#zoom-level').oninput=e=>{magnify=Number(e.target.value)/100;zoomPaint();};
vp.onpointerdown=e=>{if(e.button!==0)return;pan={id:e.pointerId,x:e.clientX,y:e.clientY,px:panX,py:panY};vp.setPointerCapture(e.pointerId);};
vp.onpointermove=e=>{if(pan&&pan.id===e.pointerId){panX=pan.px+e.clientX-pan.x;panY=pan.py+e.clientY-pan.y;zoomPaint();}};
vp.onlostpointercapture=()=>{pan=null;};
$('#leave-zoom').onclick=()=>viewer.close();
viewer.onclick=e=>{if(e.target===viewer)viewer.close();};
const exportButton=document.createElement('button');exportButton.className='under';exportButton.textContent='Скачать образ';$('.zoom-tools').append(exportButton);
exportButton.onclick=async()=>{
  const canvas=document.createElement('canvas');canvas.width=900;canvas.height=1200;const ctx=canvas.getContext('2d');const look=looks[examined],recipe=recipes[examined];
  await zoomImg.decode();await document.fonts.ready;
  ctx.fillStyle='#fff9ed';ctx.fillRect(0,0,900,1200);
  const targetW=852,targetH=906,scale=Math.max(targetW/zoomImg.naturalWidth,targetH/zoomImg.naturalHeight);
  const w=targetW/scale,h=targetH/scale;ctx.drawImage(zoomImg,(zoomImg.naturalWidth-w)*.77,(zoomImg.naturalHeight-h)/2,w,h,24,24,targetW,targetH);
  ctx.fillStyle='#fff9ed';ctx.font='italic 76px Editorial,serif';ctx.fillText('Lacq.',48,103);
  ctx.fillStyle='#242334';ctx.font='46px Body,Arial';ctx.fillText(look.title,32,1010,830);
  ctx.font='25px Body,Arial';ctx.fillText(recipe.action,34,1068);
  recipe.colors.forEach((c,i)=>{ctx.fillStyle=c;ctx.fillRect(34+i*66,1114,64,32);});
  ctx.fillStyle='#242334';ctx.font='21px Body,Arial';ctx.textAlign='right';ctx.fillText('LACQ  /  Образ 0'+(examined+1),862,1140);
  canvas.toBlob(blob=>{if(!blob)return;const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download='lacq-'+look.id+'.png';a.click();setTimeout(()=>URL.revokeObjectURL(url),2000);},'image/png');
};
