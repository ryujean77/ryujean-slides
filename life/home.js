'use strict';
const one = selector => document.querySelector(selector);
const toggle = one('#toggle');
const menu = one('#nav');
const entry = one('#entry');
const question = one('label[for="entry"]');
const message = one('#msg');
function setMenu(open) {
  toggle.setAttribute('aria-expanded', String(open));
  toggle.setAttribute('aria-label', open ? '메뉴 닫기' : '메뉴 열기');
}
toggle.onclick = () => setMenu(toggle.getAttribute('aria-expanded') !== 'true');
document.addEventListener('click', e => {
  if (!toggle.contains(e.target)) setMenu(false);
});
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && toggle.getAttribute('aria-expanded') === 'true') {
    setMenu(false);
    toggle.focus();
  }
});
menu.addEventListener('focusout', e => {
  if (!menu.contains(e.relatedTarget) && e.relatedTarget !== toggle) setMenu(false);
});
for (const trigger of document.querySelectorAll('[data-open]')) {
  trigger.setAttribute('aria-haspopup','dialog');
  trigger.onclick = () => {
    const panel = document.getElementById(trigger.dataset.open);
    if (menu.contains(trigger) && toggle.offsetWidth) {
      setMenu(false);
      toggle.focus();
    }
    panel.showModal();
    panel.scrollTop = 0;
  };
}
for (const panel of document.querySelectorAll('dialog')) {
  panel.onclick = e => {
    const link = e.target.closest('a');
    if (link?.hasAttribute('data-prompt') || link?.hasAttribute('data-aroma')) {
      if (entry.value.trim()) {
        message.textContent = '작성 중인 기록을 유지했습니다. 새 질문은 내용을 비운 뒤 선택해 주세요.';
      } else {
        question.textContent = link.hasAttribute('data-aroma')
          ? '오늘 떠오른 향과 그 향에 얽힌 기억은 무엇인가요?'
          : panel.querySelector('.prompt').textContent;
        message.textContent = '';
        entry.placeholder = '떠오르는 장면을 적어 보세요.';
      }
    }
    if (link || e.target === panel || e.target.closest('.close')) panel.close();
  };
}
const goodsTabs = [...document.querySelectorAll('.goods-tabs button')];
for (const tab of goodsTabs) {
  tab.onclick = () => {
    for (const other of goodsTabs) other.setAttribute('aria-pressed', String(other === tab));
    for (const item of document.querySelectorAll('.goods li')) {
      item.hidden = tab.dataset.kind !== 'all' && item.dataset.group !== tab.dataset.kind;
    }
  };
}
const filters = [...document.querySelectorAll('#filters button')];
const syllabus = one('#syllabus');
function selectTrack(track) {
  filters.forEach(b => b.setAttribute('aria-pressed', String(b.dataset.track === track)));
  document.querySelectorAll('#courses [data-course]').forEach(card => {
    card.hidden = track !== 'all' && card.dataset.course !== track;
  });
  if (track === 'offline') syllabus.open = true;
}
for (const button of filters) {
  button.onclick = () => {
    selectTrack(button.dataset.track);
    if (location.hash === '#offline' && button.dataset.track !== 'offline') {
      history.replaceState(null, '', '#courses');
    }
  };
}
function openOffline() {
  if (location.hash !== '#offline') return;
  selectTrack('offline');
  requestAnimationFrame(() => one('#courses').scrollIntoView({behavior:'instant'}));
}
window.addEventListener('hashchange',openOffline);
window.addEventListener('load',openOffline);
one('#print-course').onclick = () => {
  document.body.classList.add('printing-course');
  window.print();
};
window.addEventListener('afterprint', () => document.body.classList.remove('printing-course'));
entry.oninput = () => {
  entry.setCustomValidity('');
  message.textContent = '';
};
one('#note').onsubmit = event => {
  event.preventDefault();
  const text = entry.value.trim();
  if (!text) {
    entry.setCustomValidity('기록할 내용을 입력해 주세요.');
    entry.reportValidity();
    return;
  }
  const now = new Date();
  const date = new Date(now.getTime() - now.getTimezoneOffset()*60000).toISOString().slice(0,10);
  const file = new Blob(['\uFEFF',date,'\n',question.textContent,'\n\n',text,'\n'],{type:'text/plain;charset=utf-8'});
  const a = document.createElement('a');
  a.href = URL.createObjectURL(file);
  a.download = '생활기록-'+date+'.txt';
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href),30000);
  message.textContent = '다운로드를 요청했습니다. 저장이 되지 않으면 내용을 복사해 보관하세요.';
};
