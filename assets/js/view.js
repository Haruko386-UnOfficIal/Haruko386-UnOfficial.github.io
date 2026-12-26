(function () {
  'use strict';
  const book = document.querySelector('.book');
  const pages = [...book.querySelectorAll('.leaf')];
  const [prev, ...dots] = book.querySelectorAll('.pager button');
  const next = dots.pop();
  let page = 0;
  let active = false;

  function turn(index) {
    if (index < 0 || index >= pages.length) return;
    const refocus = pages[page].contains(document.activeElement);
    page = index;
    pages.forEach((leaf, i) => {
      leaf.inert = i !== page;
      leaf.style.zIndex = pages.length - i;
      leaf.classList.toggle('turned', i < page);
      if (i === page) leaf.scrollTop = 0;
      if (i === page) dots[i].setAttribute('aria-current', 'page');
      else dots[i].removeAttribute('aria-current');
    });
    prev.disabled = page === 0;
    next.disabled = page === pages.length - 1;
    if (refocus || document.activeElement.disabled) dots[page].focus({preventScroll: true});
  }

  function syncView() {
    active = location.hash === '#story';
    document.documentElement.dataset.view = active ? 'story' : 'home';
    if (!active) book.querySelector('audio').pause();
    turn(0);
    if (active) book.focus({preventScroll: true});
  }

  prev.onclick = () => turn(page - 1);
  next.onclick = () => turn(page + 1);
  pages[0].onclick = () => turn(1);
  dots.forEach((dot, i) => dot.onclick = () => turn(i));
  book.querySelectorAll('[data-page]').forEach(button => {
    button.onclick = () => turn(Number(button.dataset.page));
  });
  document.addEventListener('keydown', event => {
    if (!active || event.altKey || event.ctrlKey || event.metaKey) return;
    if (event.key === 'Escape') location.hash = '';
    if (event.target.matches('input')) return;
    if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
      event.preventDefault();
      turn(page + (event.key === 'ArrowRight' ? 1 : -1));
    }
  });

  book.addEventListener('contextmenu', event => {
    if (event.target.closest('a, input, button:not(.cover)') || page === pages.length - 1) return;
    event.preventDefault();
    turn(page + 1);
  });

  let start;
  book.addEventListener('touchstart', event => {
    start = event.touches.length === 1 && !event.target.closest('input') ? event.touches[0] : null;
  }, {passive: true});
  book.addEventListener('touchend', event => {
    if (!start) return;
    const end = event.changedTouches[0];
    const dx = end.clientX - start.clientX;
    if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(end.clientY - start.clientY) * 1.4) {
      if (event.cancelable) event.preventDefault();
      turn(page + (dx < 0 ? 1 : -1));
    }
    start = null;
  }, {passive: false});

  const tracks = [
    { title: 'First Light', url: 'assets/audio/first-light.mp3' },
    { title: 'Afterglow', url: 'assets/audio/afterglow.mp3' }
  ];

  function setupPlayer(content) {
    const audio = content.querySelector('audio');
    const title = content.querySelector('.track-title');
    const toggle = content.querySelector('.play-toggle');
    const time = content.querySelector('.track-time');
    const progress = content.querySelector('.track-progress');
    const error = content.querySelector('.player-error');
    let trackIndex = 0;
    audio.volume = .35;

    function updateProgress() {
      const ready = Number.isFinite(audio.duration) && audio.duration > 0;
      const seconds = Math.floor(audio.currentTime);
      progress.disabled = !ready;
      progress.max = ready ? audio.duration : 0;
      progress.value = audio.currentTime;
      time.textContent = Math.floor(seconds / 60) + ':' + String(seconds % 60).padStart(2, '0');
    }

    function updatePlayback() {
      const label = audio.paused ? '播放' : '暂停';
      toggle.textContent = audio.paused ? '▶' : 'Ⅱ';
      toggle.setAttribute('aria-label', label);
      toggle.title = label;
    }

    function play() {
      error.hidden = true;
      audio.play().catch(reason => {
        if (reason.name !== 'AbortError') error.hidden = false;
      });
    }

    function selectTrack(step, resume = false) {
      trackIndex = (trackIndex + step + tracks.length) % tracks.length;
      const track = tracks[trackIndex];
      title.textContent = track.title;
      audio.src = track.url;
      error.hidden = true;
      updateProgress();
      updatePlayback();
      if (resume) play();
    }

    content.querySelectorAll('[data-track-step]').forEach(button => {
      button.addEventListener('click', () => selectTrack(Number(button.dataset.trackStep), !audio.paused));
    });
    toggle.addEventListener('click', () => {
      if (audio.paused) play();
      else audio.pause();
    });
    progress.addEventListener('input', () => { audio.currentTime = Number(progress.value); });
    ['loadedmetadata', 'durationchange', 'timeupdate', 'emptied'].forEach(name => audio.addEventListener(name, updateProgress));
    ['play', 'pause'].forEach(name => audio.addEventListener(name, updatePlayback));
    audio.addEventListener('ended', () => selectTrack(1, true));
    audio.addEventListener('error', () => { error.hidden = false; });
    selectTrack(0);
  }

  setupPlayer(book);
  window.addEventListener('hashchange', syncView);
  syncView();
})();
