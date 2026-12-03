// The API returns complete answers only after checking the teacher credential.
export function mountTeacher(root, endpoint) {
  const dialog = root.getElementById('teacher-dialog');
  const form = root.getElementById('teacher-login');
  const password = root.getElementById('teacher-password');
  const results = root.getElementById('teacher-results');
  const status = root.getElementById('teacher-status');
  const submit = form.querySelector('button[type="submit"]');
  let pending;
  const create = (tag, text) => {
    const element = document.createElement(tag);
    element.textContent = text;
    return element;
  };
  root.getElementById('teacher-open').onclick = () => {
    dialog.showModal();
    password.focus();
  };
  root.getElementById('teacher-close').onclick = () => dialog.close();
  dialog.addEventListener('close', () => {
    pending?.abort();
    pending = null;
    results.replaceChildren();
    form.reset();
    form.hidden = false;
    submit.disabled = false;
    status.textContent = '';
  });
  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (pending) return;
    const controller = new AbortController();
    pending = controller;
    const timer = setTimeout(() => controller.abort(), 20000);
    submit.disabled = true;
    status.textContent = '正在读取答卷……';
    try {
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain' },
        body: JSON.stringify({ password: password.value }),
        credentials: 'omit',
        signal: controller.signal
      });
      if (!response.headers.get('content-type')?.includes('application/json')) {
        throw new Error('未收到收信服务的回复，请切换网络后再查看答卷。');
      }
      if (!response.ok) throw new Error(response.status === 403 ? '教师口令不正确，请核对后重试。' : '收信服务暂时无法读取答卷，请稍后重试。');
      const { answers } = await response.json();
      if (controller.signal.aborted) return;
      if (!Array.isArray(answers)) throw new Error('答卷格式异常。');
      results.replaceChildren();
      for (const answer of answers) {
        const card = create('article', '');
        card.append(create('h3', answer.name));
        for (const [label, value] of [['课程感受', answer.thought], ['对 AI 的疑惑', answer.question]]) {
          card.append(create('strong', label), create('p', value));
        }
        results.append(card);
      }
      status.textContent = answers.length ? '共收到 ' + answers.length + ' 份答卷。' : '目前还没有收到答卷。';
      form.hidden = true;
      password.value = '';
    } catch (error) {
      if (pending !== controller) return;
      if (controller.signal.aborted) {
        status.textContent = '连接收信服务超时，请切换 Wi-Fi 或移动数据后重试。';
      } else if (error instanceof TypeError) {
        status.textContent = '当前网络未能连上收信服务，请切换 Wi-Fi 或移动数据后重试。';
      } else {
        status.textContent = error instanceof SyntaxError ? '收信服务的回复不完整，请稍后重试。' : error.message;
      }
    } finally {
      clearTimeout(timer);
      if (pending === controller) {
        pending = null;
        submit.disabled = false;
      }
    }
  });
}
