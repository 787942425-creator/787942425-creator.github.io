import { mountTeacher } from './teacher.js?v=teacher-connection';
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
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 15000);
  try {
    const response = await fetch(api + path, {
      method: 'POST', credentials: 'omit',
      headers: { 'Content-Type': 'text/plain' },
      body: JSON.stringify(payload), signal: controller.signal
    });
    const isJson = response.headers.get('content-type')?.includes('application/json');
    if (response.status === 403 && isJson && path === '/submit') {
      classroom = '';
      el('passRow').hidden = false;
      el('pass').disabled = false;
      throw new Error('课堂口令不正确，请核对后再寄出。');
    }
    if (!response.ok || !isJson) throw new Error('收件服务暂时无法连接。请保留此页，稍后重试。');
    return await response.json();
  } finally {
    clearTimeout(timer);
  }
}
async function refreshWall() {
  const { letters: recent } = await callApi('/questions', {password: classroom});
  letters.splice(0, letters.length, ...recent);
  drawWall();
}
function selectedPreference() {
  return form.querySelector('input[name="coursePreference"]:checked')?.value || '';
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
function createLetterId() {
  if (typeof crypto.randomUUID === 'function') return crypto.randomUUID();
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  bytes[6] = (bytes[6] & 15) | 64;
  bytes[8] = (bytes[8] & 63) | 128;
  const hex = Array.from(bytes, b => b.toString(16).padStart(2, '0')).join('');
  return [hex.slice(0,8), hex.slice(8,12), hex.slice(12,16), hex.slice(16,20), hex.slice(20)].join('-');
}

const fieldMessages = {
  who: '请填写你的名字。', 'class-name': '请填写你的班级。',
  coursePreference: '请选择你更喜欢的课程部分。',
  'theory-detail': '请写一写你喜欢的理论内容。',
  practiceType: '请勾选至少一项喜欢的实操内容。',
  wonder: '请写下你对 AI 的疑惑。', pass: '请输入老师发的课堂口令。'
};
const fieldError = node('p', '');
fieldError.id = 'letter-error';
fieldError.setAttribute('role', 'alert');
let markedField;
function clearFieldError() {
  if (!markedField) return;
  markedField.removeAttribute('aria-invalid');
  markedField.removeAttribute('aria-describedby');
  fieldError.remove();
  markedField = null;
}
function validateLetter() {
  clearFieldError();
  syncFollowups();
  for (const field of form.querySelectorAll('input,textarea')) {
    if (!field.willValidate) continue;
    if (field.validity.valid && !(field.required && !field.value.trim())) continue;
    fieldError.textContent = fieldMessages[field.id || field.name] || '请检查这一项。';
    (field.closest('fieldset') || field).after(fieldError);
    markedField = field;
    field.setAttribute('aria-invalid','true');
    field.setAttribute('aria-describedby',fieldError.id);
    field.focus();
    field.scrollIntoView({block:'center'});
    el('notice').textContent = fieldError.textContent;
    return false;
  }
  return true;
}
form.noValidate = true;
form.addEventListener('input', () => {
  if (markedField) { clearFieldError(); el('notice').textContent = ''; }
});
form.onsubmit = async event => {
  event.preventDefault();
  if (sending || !validateLetter()) return;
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
  sending = true;
  el('send').disabled = true;
  el('notice').textContent = '正在寄信……';
  try {
    if (draft?.snapshot !== snapshot) draft = { snapshot, id: createLetterId() };
    const receipt = await callApi('/submit', {...answer, password, id: draft.id});
    if (receipt.saved !== true) throw new Error('暂时无法确认是否寄达，请保留此页并重试。');
  } catch (error) {
    el('notice').textContent = (error instanceof TypeError || error.name === 'AbortError') ? '暂时无法确认是否寄达。请保留此页，检查网络后再次点寄出，同一封信只会保存一次。' : error.message;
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
  await new Promise(resolve => setTimeout(resolve, reduced ? 0 : 1470));
  el('flying').hidden = true;
  el('paper').classList.remove('folding');
  sending = false;
  el('send').disabled = false;
  el('notice').textContent = '';
  letters.push({q: answer.question});
  drawWall();
  showStage('wall','wallTitle');
  el('wallDesc').textContent = '你的信已寄达。正在加载班级信箱……';
  await updateWall();
};
let refreshing = false;
async function updateWall() {
  if (!classroom || document.hidden || el('wall').hidden || refreshing) return;
  refreshing = true;
  try { await refreshWall(); }
  catch { el('wallDesc').textContent = '你的信已寄达。班级信箱稍后会自动刷新。'; }
  finally { refreshing = false; }
}
setInterval(updateWall, 15000);
drawWall();
