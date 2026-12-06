const colours=[
  {name:'Вишня',rgb:[126,17,45],paper:['#f9c2b9','#d88397']},
  {name:'Киноварь',rgb:[220,54,23],paper:['#ffce99','#e79078']},
  {name:'Пион',rgb:[222,74,140],paper:['#f6d5f1','#db94bd']},
  {name:'Шартрез',rgb:[168,194,41],paper:['#f3edc6','#c3cb9c']},
  {name:'Ирис',rgb:[121,76,164],paper:['#edd6ed','#ae9bd2']},
  {name:'Графит',rgb:[57,61,72],paper:['#e8e4de','#b2b8c5']}
];
const effects=['Глянец','Перламутр','Хром'];
let tone=0,finish=0,lightX=-.34,queued=false;
const canvas=$('#samples'),ctx=canvas.getContext('2d');
const chips=colours.map((item,i)=>{
  const button=document.createElement('button');button.style.setProperty('--swatch','rgb('+item.rgb+')');
  button.setAttribute('aria-label',item.name);button.title=item.name;
  button.onclick=()=>{tone=i;refreshPalette();};$('#swatches').append(button);return button;
});
const finishChips=effects.map((item,i)=>{
  const button=document.createElement('button');button.textContent=item;button.onclick=()=>{finish=i;refreshPalette();};$('#finishes').append(button);return button;
});
const texture=document.createElement('canvas');texture.width=150;texture.height=268;
const brush=texture.getContext('2d'),pixels=brush.createImageData(150,268);
// Sample a domed lacquer surface. The softbox reflection follows the pointer.
function shade(){
  const {width:w,height:h}=texture,rgb=colours[tone].rgb;
  for(let y=0;y<h;y++){
    const v=(y+.5)/h;
    const profile=.89*Math.pow(Math.sin(Math.PI*v),.34)*(.76+.33*v);
    for(let x=0;x<w;x++){
      const index=(y*w+x)*4;
      const u=((x+.5)/w*2-1)/profile;
      if(Math.abs(u)>=1){pixels.data[index+3]=0;continue;}
      const z=Math.sqrt(1-u*u),ny=(v-.55)*1.5;
      const ribbon=Math.exp(-Math.pow((u-lightX-.16*ny*ny)/.105,2))*Math.pow(Math.sin(Math.PI*v),.7);
      const rim=Math.max(0,1-z*2.7);
      const soft=.26+.55*z+.18*Math.max(0,-u);
      const pearl=finish===1?Math.pow(.5+.5*Math.cos(u*5+v*3),2):0;
      const metallic=finish===2?.37+.53*Math.cos(u*6.2+v*.85-lightX)**3:0;
      for(let c=0;c<3;c++){
        const base=rgb[c]*soft;
        const shine=finish===2?base*.36+metallic*[215,224,237][c]+ribbon*120:base+ribbon*(finish===1?80:150)+pearl*[83,57,90][c]+rim*28;
        pixels.data[index+c]=Math.max(0,Math.min(255,shine));
      }
      pixels.data[index+3]=Math.min(255,(1-Math.abs(u))*profile*w*180);
    }
  }
  brush.putImageData(pixels,0,0);
}
function draw(){
  queued=false;if(!ctx||!brush)return;shade();
  ctx.clearRect(0,0,650,500);
  // Three transparent display sticks share a pivot, as in a salon colour fan.
  const sticks=[{a:-.48,l:347,s:.88},{a:.43,l:345,s:.87},{a:-.04,l:415,s:1.04}];
  sticks.forEach(({a,l,s})=>{
    ctx.save();ctx.translate(327,514);ctx.rotate(a);
    const stem=ctx.createLinearGradient(-14,0,14,0);
    stem.addColorStop(0,'rgba(109,76,92,.42)');stem.addColorStop(.12,'rgba(255,255,255,.82)');stem.addColorStop(.28,'rgba(249,231,236,.18)');stem.addColorStop(.83,'rgba(246,234,244,.38)');stem.addColorStop(1,'rgba(255,255,255,.94)');
    ctx.fillStyle=stem;ctx.beginPath();ctx.roundRect(-14,-l+95,28,l-60,10);ctx.fill();
    ctx.shadowColor='rgba(58,22,44,.3)';ctx.shadowBlur=15;ctx.shadowOffsetX=8;ctx.shadowOffsetY=13;
    ctx.drawImage(texture,-75*s,-l,150*s,268*s);ctx.restore();
  });
}
function requestDraw(){if(!queued){queued=true;requestAnimationFrame(draw);}}
function refreshPalette(){
  chips.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===tone)));finishChips.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===finish)));
  $('#tone-value').textContent=colours[tone].name;$('#sample-caption').textContent=colours[tone].name+' / '+effects[finish];
  $('.lab-art').style.background='radial-gradient(ellipse at 38% 30%, '+colours[tone].paper[0]+', '+colours[tone].paper[1]+')';requestDraw();
}
canvas.onpointermove=e=>{if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;const r=canvas.getBoundingClientRect();lightX=(e.clientX-r.left)/r.width*.95-.6;requestDraw();};
$('#book-colour').onclick=()=>begin('nails',finish===0?'gel':'art',colours[tone].name+' / '+effects[finish]);
refreshPalette();
