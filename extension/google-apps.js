/* V2.2.8.37: self-contained Google-style application launcher. */
(() => {
  'use strict';
  const wrap = document.getElementById('googleAppsWrap');
  const toggle = document.getElementById('googleAppsButton');
  const panel = document.getElementById('googleAppsPanel');
  const grid = document.getElementById('googleAppsGrid');
  if (!wrap || !toggle || !panel || !grid) return;
  const apps = [
    ['帳戶', 'https://myaccount.google.com/', 'account'],
    ['Google 搜尋', 'https://www.google.com/', 'search'],
    ['Gmail', 'https://mail.google.com/', 'gmail'],
    ['地圖', 'https://maps.google.com/', 'maps'],
    ['YouTube', 'https://www.youtube.com/', 'youtube'],
    ['雲端硬碟', 'https://drive.google.com/', 'drive'],
    ['日曆', 'https://calendar.google.com/', 'calendar'],
    ['翻譯', 'https://translate.google.com/', 'translate'],
    ['相簿', 'https://photos.google.com/', 'photos'],
    ['文件', 'https://docs.google.com/', 'docs'],
    ['試算表', 'https://sheets.google.com/', 'sheets'],
    ['Keep', 'https://keep.google.com/', 'keep']
  ];
  function close() {
    panel.hidden = true;
    toggle.setAttribute('aria-expanded', 'false');
  }
  function open() {
    panel.hidden = false;
    toggle.setAttribute('aria-expanded', 'true');
  }
  const fragment = document.createDocumentFragment();
  for (const [name, url, file] of apps) {
    const link = document.createElement('a');
    link.className = 'googleAppItem';
    link.href = url;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    link.setAttribute('aria-label', `${name}（在新分頁開啟）`);
    const icon = document.createElement('img');
    icon.className = 'googleAppIcon';
    icon.src = `google-icons/${file}.svg`;
    icon.alt = '';
    icon.width = 44;
    icon.height = 44;
    icon.loading = 'eager';
    const label = document.createElement('span');
    label.className = 'googleAppName';
    label.textContent = name;
    link.append(icon, label);
    link.addEventListener('click', close);
    fragment.append(link);
  }
  grid.append(fragment);
  toggle.addEventListener('click', event => {
    event.stopPropagation();
    panel.hidden ? open() : close();
  });
  document.addEventListener('pointerdown', event => {
    if (!panel.hidden && !wrap.contains(event.target)) close();
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && !panel.hidden) {
      close();
      toggle.focus();
    }
  });
})();
