// 两版样稿共用的小部件：底部选择面板、轻提示、与外框页面的通信。外观由各版自己的样式决定。
(function () {
  const el = (tag, cls, text) => {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text !== undefined) e.textContent = text;
    return e;
  };

  // 底部弹出的单选列表。options: [{label, value, hint}]
  function sheet(title, options, current) {
    return new Promise((resolve) => {
      const mask = el('div', 'sheet-mask');
      const box = el('div', 'sheet');
      box.appendChild(el('div', 'sheet-title', title));
      const list = el('div', 'sheet-list');
      options.forEach((o) => {
        const b = el('button', 'sheet-item' + (o.value === current ? ' on' : ''));
        b.type = 'button';
        b.appendChild(el('span', '', o.label));
        if (o.hint) b.appendChild(el('small', '', o.hint));
        b.onclick = () => close(o.value);
        list.appendChild(b);
      });
      box.appendChild(list);
      mask.appendChild(box);
      document.body.appendChild(mask);
      requestAnimationFrame(() => mask.classList.add('show'));
      const on = list.querySelector('.on');
      if (on) on.scrollIntoView({ block: 'center' });
      function close(value) {
        mask.classList.remove('show');
        setTimeout(() => mask.remove(), 240);
        resolve(value);
      }
      mask.addEventListener('click', (e) => { if (e.target === mask) close(undefined); });
    });
  }

  let toastTimer = 0;
  function toast(text) {
    let t = document.querySelector('.toast');
    if (!t) { t = el('div', 'toast'); document.body.appendChild(t); }
    t.textContent = text;
    t.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.remove('show'), 1800);
  }

  // 外框页面用来切换“报名前 / 报名页 / 报名后”三个画面，以及报名后的进度
  function connect(setView, setProgress) {
    window.addEventListener('message', (e) => {
      const d = e.data || {};
      if (d.rdcSetProgress !== undefined) setProgress(d.rdcSetProgress);
      else if (d.rdcSetView) setView(d.rdcSetView);
    });
    return (view) => { if (parent !== window) parent.postMessage({ rdcView: view }, '*'); };
  }

  window.RDCUI = { el, sheet, toast, connect };
})();
