(() => {
  'use strict';
  const root = document.getElementById('game-root');
  if (!root) return;

  const cats = [
    {
      id: 'british', name: '团子', breed: '英国短毛猫', alt: '脸颊圆圆的蓝灰色英短',
      greeting: '你刚脱下一只鞋，团子就坐到了另一只上。它仰着圆脸，慢慢眨了眨眼。',
      pet: ['团子把沉甸甸的脑袋搁进你手心，呼噜噜，像一把刚烧开的水壶。', '摸到下巴了！团子抬起头，眼睛舒服得只剩两条缝。'],
      play: ['你轻晃逗猫棒。团子坐得纹丝不动，只有一只圆爪悄悄按住了羽毛。', '羽毛从它面前飘过。团子终于站起来，郑重地往前扑了半步。']
    },
    {
      id: 'siamese', name: '摩卡', breed: '暹罗猫', alt: '有深棕色面罩和耳尖的暹罗猫',
      greeting: '门才开了一条缝，摩卡已经「喵呜」了三声。看来它攒了一整天的话。',
      pet: ['摩卡顺着你的手蹭到手腕，还补上一声短短的「喵」，像在催你继续。', '你挠了挠耳根。摩卡眯起蓝眼睛，终于把话筒让给了呼噜声。'],
      play: ['逗猫棒刚一抬，摩卡就蹿过门垫。它抱着羽毛回头看你，尾巴翘得笔直。', '你把羽毛藏在身后。摩卡绕到你脚边，先找到了你藏不住的笑声。']
    },
    {
      id: 'ragdoll', name: '云朵', breed: '布偶猫', alt: '蓝眼睛、毛色浅白蓬松的布偶猫',
      greeting: '云朵沿着地垫慢慢走来。蓬松的尾巴扫过你的裤脚，给你盖了个软软的到家章。',
      pet: ['你轻轻摸过它的额头。云朵把脸贴上你的手背，长长的胡须挠得人发痒。', '云朵侧过身，轻轻碰了碰你的膝盖。你在地垫上多陪它坐了一会儿。'],
      play: ['云朵躺下来，用两只前爪接住羽毛。它就这样抱着羽毛打起了小呼噜。', '羽毛擦过它的耳尖。云朵轻轻拍一下，又把逗猫棒推回给你。']
    },
    {
      id: 'exotic', name: '橘饼', breed: '异国短毛猫', alt: '扁脸圆眼、橘白相间的异国短毛猫',
      greeting: '玄关探出一张橘白色的小圆脸。橘饼闻闻你的鞋，又抬头闻闻你带回来的晚风。',
      pet: ['橘饼往前挪了两小步，把额头贴进你手心。那张严肃的小脸一下子松了。', '你轻轻顺着后颈摸下去。橘饼的尾巴尖弯出一个小小的问号。'],
      play: ['你把羽毛拖过地垫。橘饼先盯着它的影子，突然扑过去，两样一起逮住了。', '羽毛躲进鞋盒旁。橘饼伸爪够呀够，一不小心，把自己的拖鞋也捞了出来。']
    }
  ];
  const assetPath = './assets/home-cats/';
  const savedKey = 'jingwen-home-cats:met-v1';
  const byId = id => document.getElementById('game-' + id);
  const art = byId('art'), image = byId('scene-image'), reaction = byId('reaction');
  const portrait = byId('portrait'), album = byId('album');
  const doorMotion = byId('door-motion'), doorClip = byId('door-clip');
  const portraitScreen = window.matchMedia('(max-aspect-ratio: 1/1)');
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const story = byId('story'), breed = byId('breed');
  const open = byId('open'), pet = byId('pet'), play = byId('play'), next = byId('next');
  const met = new Set();
  let deck = [], current = null, previous = null;
  let petCount = 0, playCount = 0;

  try {
    const saved = JSON.parse(localStorage.getItem(savedKey));
    if (Array.isArray(saved)) {
      for (const cat of cats) if (saved.includes(cat.id)) met.add(cat.id);
    }
  } catch { /* The current visit still keeps its own collection. */ }

  function renderCollection() {
    byId('progress').textContent = met.size + ' / ' + cats.length;
    const entries = cats.map(cat => {
      const item = document.createElement('li');
      if (met.has(cat.id)) {
        item.className = 'is-met';
        item.dataset.cat = cat.id;
        const thumbnail = document.createElement('img');
        thumbnail.src = assetPath + cat.id + '.webp';
        thumbnail.alt = '';
        thumbnail.loading = 'lazy';
        item.append(thumbnail, cat.name);
        item.title = cat.breed;
        item.setAttribute('aria-label', cat.name + '，' + cat.breed);
      } else {
        item.textContent = '？';
        item.setAttribute('aria-label', '尚未遇见的猫咪');
      }
      return item;
    });
    byId('collection').replaceChildren(...entries);
  }

  function drawCat() {
    if (!deck.length) {
      deck = cats.filter(cat => !met.has(cat.id));
      if (!deck.length) deck = cats.slice();
      for (let i = deck.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [deck[i], deck[j]] = [deck[j], deck[i]];
      }
      if (deck.length > 1 && deck[0] === previous) {
        [deck[0], deck[1]] = [deck[1], deck[0]];
      }
    }
    previous = deck.shift();
    return previous;
  }

  function animate(className) {
    art.classList.remove('is-entering', 'is-reacting');
    void art.offsetWidth;
    art.classList.add(className);
  }

  function renderScene() {
    const inside = Boolean(current);
    root.dataset.scene = inside ? 'cat' : 'door';
    byId('navigation').hidden = !inside;
    if (!inside) {
      delete doorMotion.dataset.frame;
      if (!reducedMotion.matches) selectDoorClip();
    }
    byId('title').textContent = inside ? current.name : '下班回家';
    breed.hidden = !inside;
    breed.textContent = inside ? current.breed : '';
    story.textContent = inside ? current.greeting : '钥匙刚插进锁孔，门后就传来一声轻轻的「喵」。今天是谁在等你？';
    open.hidden = inside;
    pet.hidden = play.hidden = next.hidden = !inside;
    art.classList.remove('is-entering', 'is-reacting', 'is-unavailable');
    delete art.dataset.reaction;
    art.setAttribute('aria-label', inside ? '摸摸' + current.name : '打开家门');
    reaction.textContent = '';
    image.alt = inside ? current.alt + '，' + current.name : '青绿色的毛毡家门紧闭着，门边的灯亮着';
    const base = assetPath + (inside ? current.id : 'door');
    if (portrait.getAttribute('srcset') !== base + '-tall.webp') portrait.srcset = base + '-tall.webp';
    if (image.getAttribute('src') !== base + '-wide.webp') image.src = base + '-wide.webp';
    if (image.complete && !image.naturalWidth) art.classList.add('is-unavailable');
  }

  function selectDoorClip() {
    const path = assetPath + (portraitScreen.matches ? 'door-opening-tall.mp4' : 'door-opening-wide.mp4');
    if (doorClip.getAttribute('src') !== path) doorClip.src = path;
  }

  async function showAjarStill(hold) {
    await preloadImage(assetPath + (portraitScreen.matches ? 'door-ajar-tall.webp' : 'door-ajar-wide.webp'), 1200);
    doorMotion.dataset.frame = 'still';
    await new Promise(resolve => setTimeout(resolve, hold));
  }

  function playDoorOpening() {
    return new Promise(resolve => {
      let timer;
      function finish() {
        clearTimeout(timer);
        doorClip.onplaying = doorClip.onended = doorClip.onerror = null;
        resolve();
      }
      function showStill() {
        clearTimeout(timer);
        doorClip.onplaying = doorClip.onended = doorClip.onerror = null;
        doorClip.pause();
        showAjarStill(850).then(finish);
      }
      doorClip.onplaying = () => {
        doorMotion.dataset.frame = 'film';
        clearTimeout(timer);
        timer = setTimeout(showStill, 2700);
      };
      doorClip.onended = finish;
      doorClip.onerror = showStill;
      timer = setTimeout(showStill, 1300);
      try {
        selectDoorClip();
        if (doorClip.currentTime > 0) doorClip.currentTime = 0;
        doorClip.play()?.catch(() => {
          if (doorClip.onerror === showStill) showStill();
        });
      } catch { showStill(); }
    });
  }

  function preloadImage(url, timeout) {
    return new Promise(resolve => {
      const preview = new Image();
      const timer = setTimeout(finish, timeout);
      function finish() {
        clearTimeout(timer);
        preview.onload = preview.onerror = null;
        resolve();
      }
      preview.onload = preview.onerror = finish;
      preview.src = url;
    });
  }

  async function enter() {
    if (root.dataset.scene !== 'door') return;
    const moveFocus = document.activeElement === open;
    const cat = drawCat();
    root.dataset.scene = 'opening';
    album.open = false;
    open.setAttribute('aria-disabled', 'true');
    art.setAttribute('aria-disabled', 'true');
    const room = assetPath + cat.id + (portraitScreen.matches ? '-tall.webp' : '-wide.webp');
    await Promise.all([
      reducedMotion.matches ? showAjarStill(450) : playDoorOpening(),
      preloadImage(room, 2400)
    ]);
    open.removeAttribute('aria-disabled');
    art.removeAttribute('aria-disabled');
    current = cat;
    petCount = playCount = 0;
    if (!met.has(current.id)) {
      met.add(current.id);
      try { localStorage.setItem(savedKey, JSON.stringify([...met])); } catch { /* The game works without storage. */ }
      renderCollection();
    }
    renderScene();
    animate('is-entering');
    if (moveFocus && (document.activeElement === open || document.activeElement === document.body)) {
      pet.focus({preventScroll: true});
    }
  }

  function respond(action) {
    if (!current) return;
    const count = action === 'pet' ? petCount++ : playCount++;
    story.textContent = current[action][count % current[action].length];
    art.dataset.reaction = action;
    reaction.textContent = action === 'pet' ? '♥' : '✦';
    animate('is-reacting');
  }

  image.addEventListener('load', () => art.classList.remove('is-unavailable'));
  image.addEventListener('error', () => {
    const fallback = assetPath + (current ? current.id : 'door') + '.webp';
    if (image.getAttribute('src') === fallback) {
      art.classList.add('is-unavailable');
      return;
    }
    portrait.removeAttribute('srcset');
    image.src = fallback;
  });
  document.addEventListener('pointerdown', event => {
    if (album.open && !album.contains(event.target)) album.open = false;
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && album.open) {
      album.open = false;
      album.querySelector('summary').focus();
    }
  });
  art.addEventListener('click', () => current ? respond('pet') : enter());
  open.addEventListener('click', enter);
  pet.addEventListener('click', () => respond('pet'));
  play.addEventListener('click', () => respond('play'));
  next.addEventListener('click', () => {
    const moveFocus = document.activeElement === next;
    current = null;
    renderScene();
    if (moveFocus) open.focus({preventScroll: true});
  });
  renderCollection();
  renderScene();
})();
