import { mountTeacher } from './teacher.js';
const host = document.getElementById('cloud-post');
const root = host.attachShadow({mode:'open'});
root.append(document.getElementById('post-template').content.cloneNode(true));
const el = id => root.getElementById(id);
const api = 'https://jingwen-letter-api.solarsugar2048.chatgpt.site';
mountTeacher(root, api + '/teacher');
const letters = [];
let classroom = '', draft = null, sending = false, lastLetter = null;
const modal=el('modal'), body=el('dialogBody'), form=el('letter');

function node(tag,txt,cls){const n=document.createElement(tag);n.textContent=txt;if(cls)n.className=cls;return n}
function openBox(){body.replaceChildren();if(!modal.open)modal.showModal()}
function closeBox(){modal.close()}
modal.querySelector('.close').onclick=closeBox;
modal.addEventListener('click',e=>{if(e.target===modal){const r=modal.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)closeBox()}});
function readLetter(item){lastLetter=item;openBox();body.append(node('small','匿名来信','dialog-note'),node('h2','拆开一个 AI 小问号'),node('p',item.q,'quote'));const next=node('button','再拆一封','primary');next.onclick=randomLetter;if(letters.length>1)body.append(next)}
function randomLetter(){const opts=letters.filter(x=>x!==lastLetter);readLetter(opts[Math.floor(Math.random()*opts.length)]||letters[0])}
function drawWall(){const sky=el('sky');sky.replaceChildren();letters.forEach((item,i)=>{const b=node('button','','env');b.setAttribute('aria-label','拆开第 '+(i+1)+' 封'+'匿名来信');b.style.setProperty('--c',['#f5d09e','#c9dcb0','#efdba8','#bfdbdc'][i%4]);b.append(node('span','','envelope'));b.onclick=()=>readLetter(item);sky.append(b)});el('readAny').hidden=letters.length===0;el('wallDesc').textContent=letters.length?'已有 '+letters.length+' 封来信，点开信封读一读。':'信箱空着，等你寄来第一个 AI 小问号。'}
function showStage(id, heading) {
  for (const stage of ['landing', 'paper', 'wall']) el(stage).hidden = stage !== id;
  host.scrollIntoView({block:'start'});
  el(heading).focus({preventScroll:true});
}
el('start').onclick = el('again').onclick = () => showStage('paper', 'writeTitle');
el('readAny').onclick = randomLetter;
el('pass').oninput = () => el('pass').setCustomValidity('');

async function callApi(path, payload) {
  const response = await fetch(api + path, {
    method: 'POST', credentials: 'omit', cache: 'no-store',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });
  if (!response.ok) {
    if (response.status === 403) {
      classroom = '';
      el('passRow').hidden = false;
      el('pass').disabled = false;
      throw new Error('请检查课堂口令。');
    }
    throw new Error('服务暂时无法连接，请稍后重试。');
  }
  return response.json();
}
async function refreshWall() {
  const { letters: recent } = await callApi('/questions', {password: classroom});
  letters.splice(0, letters.length, ...recent);
  drawWall();
}
function selectedPreference() {
  return form.elements.namedItem('coursePreference')?.value || el('course-pref')?.value || '';
}
const practiceInputs = [...el('practice-row').querySelectorAll('input[name="practiceType"]')];
function syncFollowups() {
  const preference = selectedPreference();
  const both = preference === '理论和实操都喜欢';
  const theory = both || preference === '理论讲解';
  const practice = both || preference === '实操制作';
  el('theory-row').hidden = !theory;
  el('theory-detail').disabled = !theory;
  el('practice-row').hidden = !practice;
  el('practice-row').disabled = !practice;
  const needsChoice = practice && !practiceInputs.some(input => input.checked);
  practiceInputs[0].setCustomValidity(needsChoice ? '请至少选择一项喜欢的制作内容。' : '');
}
el('course-pref').addEventListener('change', syncFollowups);
el('practice-row').addEventListener('change', syncFollowups);
syncFollowups();

function privateFeedback() {
  const group = el('class-name').value.trim();
  const preference = selectedPreference();
  if (!group || !preference) return '';
  const lines = ['班级：' + group, '课程偏好：' + preference];
  if (!el('theory-detail').disabled) {
    const detail = el('theory-detail').value.trim();
    if (!detail) return '';
    lines.push('喜欢的理论内容：' + detail);
  }
  if (!el('practice-row').disabled) {
    const choices = practiceInputs.filter(input => input.checked).map(input => input.value);
    if (!choices.length) return '';
    lines.push('喜欢的实操内容：' + choices.join('、'));
  }
  const note = el('thought').value.trim();
  if (note) lines.push('想继续学习的 AI 内容或建议：' + note);
  return lines.join('\n');
}
form.onsubmit = async event => {
  event.preventDefault();
  if (sending) return;
  const answer = {
    name: el('who').value.trim(), thought: privateFeedback(),
    question: el('wonder').value.trim()
  };
  if (Object.values(answer).some(value => !value)) {
    el('notice').textContent = '请填写各道必答题和已展开的追问，再寄出你的信。';
    return;
  }
  const password = classroom || el('pass').value.trim();
  const snapshot = JSON.stringify(answer);
  if (draft?.snapshot !== snapshot) draft = { snapshot, id: crypto.randomUUID() };
  sending = true;
  el('send').disabled = true;
  el('notice').textContent = '正在寄信……';
  try {
    await callApi('/submit', {...answer, password, id: draft.id});
  } catch (error) {
    el('notice').textContent = error instanceof TypeError ? '暂时无法确认是否寄达。请检查网络后重试。' : error.message;
    sending = false;
    el('send').disabled = false;
    return;
  }
  classroom = password;
  draft = null;
  form.reset();
  syncFollowups();
  el('passRow').hidden = true;
  el('pass').disabled = true;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  el('paper').classList.add('folding');
  await new Promise(resolve => setTimeout(resolve, reduced ? 0 : 380));
  el('flying').hidden = false;
  const pause = new Promise(resolve => setTimeout(resolve, reduced ? 0 : 1470));
  let failed = false;
  try { await refreshWall(); } catch { failed = true; }
  await pause;
  el('flying').hidden = true;
  el('paper').classList.remove('folding');
  sending = false;
  el('send').disabled = false;
  el('notice').textContent = '';
  if (failed) {
    letters.length = 0;
    drawWall();
    el('wallDesc').textContent = '你的信已寄达，班级信箱正在重新连接。';
  }
  showStage('wall','wallTitle');
};
let refreshing = false;
setInterval(async () => {
  if (!classroom || document.hidden || el('wall').hidden || refreshing) return;
  refreshing = true;
  try { await refreshWall(); } catch { /* Keep the last successfully loaded wall. */ }
  finally { refreshing = false; }
}, 15000);
drawWall();
