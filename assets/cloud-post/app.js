'use strict';
const host = document.getElementById('cloud-post');
const root = host.attachShadow({mode:'open'});
root.append(document.getElementById('post-template').content.cloneNode(true));
const el = id => root.getElementById(id);
const letters=[];
const modal=el('modal'), body=el('dialogBody'), form=el('letter');
let unlocked=false, sending=false, lastLetter=null;
function node(tag,txt,cls){const n=document.createElement(tag);n.textContent=txt;if(cls)n.className=cls;return n}
function openBox(){body.replaceChildren();if(!modal.open)modal.showModal()}
function closeBox(){modal.close()}
modal.querySelector('.close').onclick=closeBox;
modal.addEventListener('click',e=>{if(e.target===modal){const r=modal.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)closeBox()}});
function readLetter(item){lastLetter=item;openBox();body.append(node('small','本页试玩来信','dialog-note'),node('h2','拆开一个 AI 小问号'),node('p',item.q,'quote'));const next=node('button','再拆一封','primary');next.onclick=randomLetter;if(letters.length>1)body.append(next)}
function randomLetter(){const opts=letters.filter(x=>x!==lastLetter);readLetter(opts[Math.floor(Math.random()*opts.length)]||letters[0])}
function drawWall(){const sky=el('sky');sky.replaceChildren();letters.forEach((item,i)=>{const b=node('button','','env');b.setAttribute('aria-label','拆开第 '+(i+1)+' 封'+'试玩来信');b.style.setProperty('--c',['#f5d09e','#c9dcb0','#efdba8','#bfdbdc'][i%4]);b.append(node('span','','envelope'));b.onclick=()=>readLetter(item);sky.append(b)});el('readAny').hidden=letters.length===0;el('wallDesc').textContent=letters.length?'已有 '+letters.length+' 封来信，点开信封读一读。':'信箱空着，等你寄来第一个 AI 小问号。'}
function showStage(id, heading) {
  host.dataset.stage = id;
  for (const stage of ['landing', 'paper', 'wall']) el(stage).hidden = stage !== id;
  host.scrollIntoView({block:'start'});
  el(heading).focus({preventScroll:true});
}
el('start').onclick = el('again').onclick = () => showStage('paper', 'writeTitle');
el('readAny').onclick = randomLetter;
el('pass').oninput = () => el('pass').setCustomValidity('');
function deliver(){if(sending)return;sending=true;const q=el('wonder').value.trim(),reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;el('send').disabled=true;el('paper').classList.add('folding');el('notice').textContent='正在把信纸折好……';setTimeout(()=>{el('flying').hidden=false},reduced?0:380);setTimeout(()=>{letters.push({q});drawWall();form.reset();el('paper').classList.remove('folding');el('flying').hidden=true;el('send').disabled=false;sending=false;el('notice').textContent=demoNote;showStage('wall','wallTitle')},reduced?100:1850)}
form.onsubmit=e=>{e.preventDefault();for(const id of ['who','thought','wonder']){const field=el(id);if(!field.value.trim()){field.setCustomValidity('请写一点内容再寄出。');field.reportValidity();field.oninput=()=>field.setCustomValidity('');return}}if(!unlocked){
  const pass=el('pass');
  if(pass.value.trim()!=='云朵'){pass.setCustomValidity('试玩口令是「云朵」。');pass.reportValidity();return}
  unlocked=true;pass.disabled=true;el('passRow').hidden=true;
}deliver()};
const demoNote='试玩模式 · 可用昵称体验，刷新后试玩来信会消失。';el('notice').textContent=demoNote;drawWall();
