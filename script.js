/* ═══════════════════════════════════════════════════════════════
   1. SONG LIBRARY
   ═══════════════════════════════════════════════════════════════ */
const SONGS = [
  { id: 1,  title: 'Phantom Strings',     artist: 'The Echoes',  duration: 222, emoji: '🎸', gradient: 'g1'  },
  { id: 2,  title: 'Midnight Keys',       artist: 'Luna Sol',    duration: 251, emoji: '🎹', gradient: 'g9'  },
  { id: 3,  title: 'Bass Drop Zero',      artist: 'DJ Kira',     duration: 330, emoji: '🎧', gradient: 'g4'  },
  { id: 4,  title: 'Blue Silence',        artist: 'Miles D',     duration: 365, emoji: '🎷', gradient: 'g6'  },
  { id: 5,  title: 'Verdant Fields',      artist: 'Sage Folk',   duration: 238, emoji: '🪗', gradient: 'g2'  },
  { id: 6,  title: 'Neon Confession',     artist: 'Vex Nova',    duration: 262, emoji: '🎤', gradient: 'g10' },
  { id: 7,  title: 'Dark Electro Nights', artist: 'Nova Skye',   duration: 310, emoji: '🌌', gradient: 'g3'  },
  { id: 8,  title: 'Forest Ambient',      artist: 'Sage Folk',   duration: 420, emoji: '🌿', gradient: 'g7'  },
  { id: 9,  title: 'Velvet Dreams',       artist: 'Nova Skye',   duration: 275, emoji: '💜', gradient: 'g6'  },
  { id: 10, title: 'Heat Index',          artist: 'Blaze Koda',  duration: 198, emoji: '🌋', gradient: 'g8'  },
  { id: 11, title: 'Crystal Lattice',     artist: 'Vex Nova',    duration: 304, emoji: '🔮', gradient: 'g1'  },
  { id: 12, title: 'Tidal',               artist: 'Luna Sol',    duration: 218, emoji: '🌊', gradient: 'g2'  },
];

/* ═══════════════════════════════════════════════════════════════
   2. APPLICATION STATE
   ═══════════════════════════════════════════════════════════════ */
const state = {
  currentIndex: 0,
  isPlaying:    false,
  isShuffle:    false,
  repeatMode:   0,        // 0=off  1=repeat-all  2=repeat-one
  volume:       0.7,
  isMuted:      false,
  elapsed:      0,        // seconds elapsed in current track
  likedSongs:   new Set(),
  history:      [],       // shuffle history stack
  timerID:      null,
};

/* ═══════════════════════════════════════════════════════════════
   3. DOM REFERENCES  (resolved once on boot)
   ═══════════════════════════════════════════════════════════════ */
let dom = {};

function resolveDom() {
  dom = {
    npArtInner:    document.querySelector('.np-art-inner'),
    npTitle:       document.querySelector('.np-title'),
    npArtist:      document.querySelector('.np-artist'),
    playBtn:       document.querySelector('.play-label'),
    prevBtn:       document.querySelector('[data-tip="Previous"]'),
    nextBtn:       document.querySelector('[data-tip="Next"]'),
    shuffleBtn:    document.querySelector('.shuffle-label'),
    repeatBtn:     document.querySelector('.repeat-label'),
    heartLabel:    document.querySelector('.heart-label'),
    heartOutline:  document.querySelector('.heart-outline'),
    heartFilled:   document.querySelector('.heart-filled'),
    progressBar:   document.querySelector('.progress-bar'),
    progressFill:  document.querySelector('.progress-fill'),
    timeEls:       document.querySelectorAll('.time'),
    volumeBar:     document.querySelector('.volume-bar'),
    volumeFill:    document.querySelector('.volume-fill'),
    volIcon:       document.querySelector('.vol-icon'),
    player:        document.querySelector('.player'),
    playIconPlay:  document.querySelector('.play-icon-play'),
    playIconPause: document.querySelector('.play-icon-pause'),
    repeatIcon:    document.querySelector('.repeat-label svg'),
    searchInput:   document.querySelector('.search-input'),
    playlistItems: document.querySelectorAll('.playlist-item'),
    sidebar:       document.querySelector('.sidebar'),
    mobBtns:       document.querySelectorAll('.mob-btn'),
    navItems:      document.querySelectorAll('.nav-item'),
    likedCountEl:  document.querySelector('.sidebar-footer span[style]'),
    topbar:        document.querySelector('.topbar'),
    content:       document.querySelector('.content'),
  };
}

/* ═══════════════════════════════════════════════════════════════
   4. UTILITIES
   ═══════════════════════════════════════════════════════════════ */

function fmt(s) {
  const m   = Math.floor(s / 60);
  const sec = Math.floor(s % 60);
  return `${m}:${sec.toString().padStart(2, '0')}`;
}

function toast(msg, icon = '🎵') {
  document.querySelectorAll('.aura-toast').forEach(t => t.remove());
  const el = document.createElement('div');
  el.className = 'aura-toast';
  el.innerHTML = `<span class="aura-toast-icon">${icon}</span><span>${msg}</span>`;
  document.body.appendChild(el);
  requestAnimationFrame(() =>
    requestAnimationFrame(() => el.classList.add('aura-toast--show'))
  );
  setTimeout(() => {
    el.classList.remove('aura-toast--show');
    setTimeout(() => el.remove(), 400);
  }, 2600);
}

function addRipple(el, e) {
  const rect   = el.getBoundingClientRect();
  const ripple = document.createElement('span');
  ripple.className = 'aura-ripple';
  const size = Math.max(rect.width, rect.height) * 2;
  ripple.style.cssText = `
    width:${size}px; height:${size}px;
    left:${e.clientX - rect.left - size / 2}px;
    top:${e.clientY - rect.top  - size / 2}px;
  `;
  el.style.position = 'relative';
  el.style.overflow = 'hidden';
  el.appendChild(ripple);
  setTimeout(() => ripple.remove(), 600);
}

function persist() {
  try {
    localStorage.setItem('aura_volume',  state.volume);
    localStorage.setItem('aura_muted',   state.isMuted);
    localStorage.setItem('aura_track',   state.currentIndex);
    localStorage.setItem('aura_liked',   JSON.stringify([...state.likedSongs]));
    localStorage.setItem('aura_shuffle', state.isShuffle);
    localStorage.setItem('aura_repeat',  state.repeatMode);
  } catch (_) {}
}

function restore() {
  try {
    const vol   = localStorage.getItem('aura_volume');
    const mute  = localStorage.getItem('aura_muted');
    const trk   = localStorage.getItem('aura_track');
    const liked = localStorage.getItem('aura_liked');
    const shuf  = localStorage.getItem('aura_shuffle');
    const rep   = localStorage.getItem('aura_repeat');
    if (vol   !== null) state.volume       = parseFloat(vol);
    if (mute  !== null) state.isMuted      = mute === 'true';
    if (trk   !== null) state.currentIndex = parseInt(trk, 10) || 0;
    if (liked !== null) state.likedSongs   = new Set(JSON.parse(liked));
    if (shuf  !== null) state.isShuffle    = shuf === 'true';
    if (rep   !== null) state.repeatMode   = parseInt(rep, 10) || 0;
  } catch (_) {}
}

/* ═══════════════════════════════════════════════════════════════
   5. PLAYBACK ENGINE
   ═══════════════════════════════════════════════════════════════ */

const currentSong = () => SONGS[state.currentIndex];

function startTimer() {
  stopTimer();
  state.timerID = setInterval(() => {
    state.elapsed = Math.min(state.elapsed + 1, currentSong().duration);
    updateProgress();
    if (state.elapsed >= currentSong().duration) onTrackEnd();
  }, 1000);
}

function stopTimer() {
  clearInterval(state.timerID);
  state.timerID = null;
}

function onTrackEnd() {
  stopTimer();
  if (state.repeatMode === 2) {
    state.elapsed = 0;
    startTimer();
    return;
  }
  if (state.repeatMode === 1 || state.currentIndex < SONGS.length - 1) {
    nextTrack(false);
  } else {
    state.isPlaying = false;
    state.elapsed   = 0;
    renderPlayPause();
    updateProgress();
  }
}

function togglePlay() {
  state.isPlaying = !state.isPlaying;
  state.isPlaying ? startTimer() : stopTimer();
  renderPlayPause();
  renderSpinningArt();
  persist();
}

function goToTrack(index, autoPlay = true) {
  stopTimer();
  state.currentIndex = ((index % SONGS.length) + SONGS.length) % SONGS.length;
  state.elapsed      = 0;
  state.isPlaying    = autoPlay;
  renderNowPlaying();
  renderPlayPause();
  renderSpinningArt();
  renderHeart();
  updateProgress();
  if (autoPlay) startTimer();
  persist();
}

function nextTrack(userTriggered = true) {
  if (state.isShuffle) {
    state.history.push(state.currentIndex);
    let next;
    do { next = Math.floor(Math.random() * SONGS.length); }
    while (next === state.currentIndex && SONGS.length > 1);
    goToTrack(next);
  } else {
    goToTrack(state.currentIndex + 1);
  }
  if (userTriggered) toast(`Now playing: ${currentSong().title}`, currentSong().emoji);
}

function prevTrack() {
  if (state.elapsed > 3) {
    state.elapsed = 0;
    updateProgress();
    if (state.isPlaying) { stopTimer(); startTimer(); }
    return;
  }
  if (state.isShuffle && state.history.length) {
    goToTrack(state.history.pop());
  } else {
    goToTrack(state.currentIndex - 1);
  }
  toast(`Now playing: ${currentSong().title}`, currentSong().emoji);
}

function toggleShuffle() {
  state.isShuffle = !state.isShuffle;
  state.history   = [];
  renderShuffleRepeat();
  toast(state.isShuffle ? 'Shuffle on' : 'Shuffle off', '🔀');
  persist();
}

function cycleRepeat() {
  state.repeatMode = (state.repeatMode + 1) % 3;
  renderShuffleRepeat();
  toast(['Repeat off', 'Repeat all', 'Repeat one'][state.repeatMode],
        ['🔁',         '🔁',         '🔂'        ][state.repeatMode]);
  persist();
}

/* ═══════════════════════════════════════════════════════════════
   6. VOLUME
   ═══════════════════════════════════════════════════════════════ */

function setVolume(v) {
  state.volume  = Math.max(0, Math.min(1, v));
  state.isMuted = state.volume === 0;
  renderVolume();
  persist();
}

function toggleMute() {
  if (state.isMuted) {
    state.isMuted = false;
    if (state.volume === 0) state.volume = 0.5;
  } else {
    state.isMuted = true;
  }
  renderVolume();
  toast(state.isMuted ? 'Muted' : `Volume ${Math.round(state.volume * 100)}%`,
        state.isMuted ? '🔇' : '🔊');
  persist();
}

function seekVolume(e) {
  const rect = dom.volumeBar.getBoundingClientRect();
  setVolume((e.clientX - rect.left) / rect.width);
}

/* ═══════════════════════════════════════════════════════════════
   7. SEEK
   ═══════════════════════════════════════════════════════════════ */

function seekTo(e) {
  const rect    = dom.progressBar.getBoundingClientRect();
  const pct     = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
  state.elapsed = pct * currentSong().duration;
  updateProgress();
  if (state.isPlaying) { stopTimer(); startTimer(); }
}

/* ═══════════════════════════════════════════════════════════════
   8. LIKE / UNLIKE
   ═══════════════════════════════════════════════════════════════ */

function toggleLike() {
  const id = currentSong().id;
  if (state.likedSongs.has(id)) {
    state.likedSongs.delete(id);
    toast('Removed from Liked Songs', '🤍');
  } else {
    state.likedSongs.add(id);
    toast('Added to Liked Songs', '❤️');
  }
  renderHeart();
  updateLikedCount();
  persist();
}

/* ═══════════════════════════════════════════════════════════════
   9. RENDER FUNCTIONS
   ═══════════════════════════════════════════════════════════════ */

function renderNowPlaying() {
  const s = currentSong();
  if (!dom.npArtInner) return;
  dom.npArtInner.className   = `np-art-inner ${s.gradient}`;
  dom.npArtInner.textContent = s.emoji;
  dom.npTitle.textContent    = s.title;
  dom.npArtist.textContent   = s.artist;
  document.title             = `${s.emoji} ${s.title} — AURA`;
}

function renderPlayPause() {
  if (!dom.playIconPlay) return;
  if (state.isPlaying) {
    dom.playIconPlay.style.display  = 'none';
    dom.playIconPause.style.display = 'block';
    dom.player.classList.add('playing');
  } else {
    dom.playIconPlay.style.display  = 'block';
    dom.playIconPause.style.display = 'none';
    dom.player.classList.remove('playing');
  }
}

function renderSpinningArt() {
  if (!dom.npArtInner) return;
  dom.npArtInner.style.animationPlayState = state.isPlaying ? 'running' : 'paused';
}

function updateProgress() {
  const s   = currentSong();
  const pct = s.duration > 0 ? (state.elapsed / s.duration) * 100 : 0;
  if (dom.progressFill) {
    dom.progressFill.style.animation = 'none'; // override CSS-only animation
    dom.progressFill.style.width     = `${pct}%`;
  }
  if (dom.timeEls && dom.timeEls.length >= 2) {
    dom.timeEls[0].textContent = fmt(state.elapsed);
    dom.timeEls[1].textContent = fmt(s.duration);
  }
}

function renderHeart() {
  if (!dom.heartOutline) return;
  const liked = state.likedSongs.has(currentSong().id);
  dom.heartOutline.style.display = liked ? 'none'  : 'block';
  dom.heartFilled.style.display  = liked ? 'block' : 'none';
  dom.heartLabel.style.color     = liked ? 'var(--accent3)' : '';
}

function renderVolume() {
  if (!dom.volumeFill) return;
  const pct = state.isMuted ? 0 : state.volume * 100;
  dom.volumeFill.style.width = `${pct}%`;

  const silent = state.isMuted || state.volume === 0;
  const low    = !silent && state.volume < 0.4;
  dom.volIcon.innerHTML = silent
    ? `<svg viewBox="0 0 24 24" fill="currentColor" style="width:16px;height:16px"><path d="M16.5 12c0-1.77-1.02-3.29-2.5-4.03v2.21l2.45 2.45c.03-.2.05-.41.05-.63zm2.5 0c0 .94-.2 1.82-.54 2.64l1.51 1.51C20.63 14.91 21 13.5 21 12c0-4.28-2.99-7.86-7-8.77v2.06c2.89.86 5 3.54 5 6.71zM4.27 3L3 4.27 7.73 9H3v6h4l5 5v-6.73l4.25 4.25c-.67.52-1.42.93-2.25 1.18v2.06c1.38-.31 2.63-.95 3.69-1.81L19.73 21 21 19.73l-9-9L4.27 3zM12 4L9.91 6.09 12 8.18V4z"/></svg>`
    : low
    ? `<svg viewBox="0 0 24 24" fill="currentColor" style="width:16px;height:16px"><path d="M18.5 12c0-1.77-1.02-3.29-2.5-4.03v8.05c1.48-.73 2.5-2.25 2.5-4.02zM5 9v6h4l5 5V4L9 9H5z"/></svg>`
    : `<svg viewBox="0 0 24 24" fill="currentColor" style="width:16px;height:16px"><path d="M3 9v6h4l5 5V4L7 9H3zm13.5 3c0-1.77-1.02-3.29-2.5-4.03v8.05c1.48-.73 2.5-2.25 2.5-4.02zM14 3.23v2.06c2.89.86 5 3.54 5 6.71s-2.11 5.85-5 6.71v2.06c4.01-.91 7-4.49 7-8.77s-2.99-7.86-7-8.77z"/></svg>`;
}

function renderShuffleRepeat() {
  if (!dom.shuffleBtn) return;
  dom.shuffleBtn.style.color = state.isShuffle ? 'var(--accent)' : '';

  if (state.repeatMode === 2) {
    dom.repeatBtn.style.color = 'var(--accent)';
    dom.repeatIcon.innerHTML  = `
      <path d="M7 7h10v3l4-4-4-4v3H5v6h2V7zm10 10H7v-3l-4 4 4 4v-3h12v-6h-2v4z"/>
      <text x="12" y="13.5" text-anchor="middle" font-size="7" font-weight="bold"
            fill="var(--accent)" font-family="sans-serif">1</text>`;
  } else {
    dom.repeatBtn.style.color = state.repeatMode === 1 ? 'var(--accent)' : '';
    dom.repeatIcon.innerHTML  = `<path d="M7 7h10v3l4-4-4-4v3H5v6h2V7zm10 10H7v-3l-4 4 4 4v-3h12v-6h-2v4z"/>`;
  }
}

function updateLikedCount() {
  if (dom.likedCountEl) dom.likedCountEl.textContent = 312 + state.likedSongs.size;
}

/* ═══════════════════════════════════════════════════════════════
   10. CARD CLICKS → PLAY TRACK
   ═══════════════════════════════════════════════════════════════ */

function initCardClicks() {
  document.querySelectorAll('.card, .recent-card').forEach((card, i) => {
    card.addEventListener('click', function (e) {
      addRipple(this, e);
      const idx = i % SONGS.length;
      goToTrack(idx, true);
      toast(`Now playing: ${SONGS[idx].title}`, SONGS[idx].emoji);
    });
  });

  document.querySelectorAll('.hero-card').forEach((card, i) => {
    card.addEventListener('click', function (e) {
      addRipple(this, e);
      const idx = (i + 6) % SONGS.length;
      goToTrack(idx, true);
      toast(`Now playing: ${SONGS[idx].title}`, SONGS[idx].emoji);
    });
  });

  document.querySelectorAll('.artist-card').forEach(card => {
    card.addEventListener('click', function (e) {
      addRipple(this, e);
      toast(`Opening ${this.querySelector('.artist-name')?.textContent || 'Artist'}'s page`, '🎤');
    });
  });

  document.querySelectorAll('.playlist-item').forEach((item, i) => {
    item.addEventListener('click', function (e) {
      addRipple(this, e);
      goToTrack(i % SONGS.length, true);
      toast(`Playing: ${this.querySelector('.playlist-name')?.textContent || 'Playlist'}`, '🎵');
    });
  });
}

/* ═══════════════════════════════════════════════════════════════
   11. DRAGGABLE PROGRESS BAR
   ═══════════════════════════════════════════════════════════════ */

function initProgressBar() {
  if (!dom.progressBar) return;
  let drag = false;

  dom.progressBar.addEventListener('mousedown',  e => { drag = true; seekTo(e); });
  document.addEventListener('mousemove', e => { if (drag) seekTo(e); });
  document.addEventListener('mouseup',   ()  => { drag = false; });

  dom.progressBar.addEventListener('touchstart', e => { drag = true; seekTo(e.touches[0]); }, { passive: true });
  document.addEventListener('touchmove',  e => { if (drag) seekTo(e.touches[0]); }, { passive: true });
  document.addEventListener('touchend',   ()  => { drag = false; });
}

/* ═══════════════════════════════════════════════════════════════
   12. DRAGGABLE VOLUME BAR
   ═══════════════════════════════════════════════════════════════ */

function initVolumeBar() {
  if (!dom.volumeBar) return;
  let drag = false;

  dom.volumeBar.addEventListener('mousedown',  e => { drag = true; seekVolume(e); });
  document.addEventListener('mousemove', e => { if (drag) seekVolume(e); });
  document.addEventListener('mouseup',   ()  => { drag = false; });

  dom.volIcon.addEventListener('click', toggleMute);

  dom.volumeBar.addEventListener('wheel', e => {
    e.preventDefault();
    setVolume(state.volume + (e.deltaY < 0 ? 0.05 : -0.05));
  }, { passive: false });
}

/* ═══════════════════════════════════════════════════════════════
   13. KEYBOARD SHORTCUTS
   ═══════════════════════════════════════════════════════════════ */

function initKeyboard() {
  document.addEventListener('keydown', e => {
    if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;

    switch (e.code) {
      case 'Space':
        e.preventDefault();
        togglePlay();
        toast(state.isPlaying ? 'Playing' : 'Paused', state.isPlaying ? '▶️' : '⏸️');
        break;
      case 'ArrowRight':
        e.preventDefault();
        if (e.shiftKey) { nextTrack(); break; }
        state.elapsed = Math.min(state.elapsed + 10, currentSong().duration);
        updateProgress();
        break;
      case 'ArrowLeft':
        e.preventDefault();
        if (e.shiftKey) { prevTrack(); break; }
        state.elapsed = Math.max(state.elapsed - 10, 0);
        updateProgress();
        break;
      case 'ArrowUp':
        e.preventDefault();
        setVolume(state.volume + 0.1);
        toast(`Volume ${Math.round(state.volume * 100)}%`, '🔊');
        break;
      case 'ArrowDown':
        e.preventDefault();
        setVolume(state.volume - 0.1);
        toast(`Volume ${Math.round(state.volume * 100)}%`, state.volume === 0 ? '🔇' : '🔉');
        break;
      case 'KeyM': toggleMute();    break;
      case 'KeyS': toggleShuffle(); break;
      case 'KeyR': cycleRepeat();   break;
      case 'KeyL': triggerLike();   break;
      case 'KeyN': nextTrack();     break;
      case 'KeyP': prevTrack();     break;
    }
  });

  if (!localStorage.getItem('aura_hints_shown')) {
    setTimeout(() => {
      toast('Tip: Press Space to play/pause, ← → to seek!', '⌨️');
      localStorage.setItem('aura_hints_shown', '1');
    }, 2000);
  }
}

function triggerLike() {
  dom.heartLabel?.classList.add('heart-pop');
  dom.heartLabel?.addEventListener('animationend',
    () => dom.heartLabel.classList.remove('heart-pop'), { once: true });
  toggleLike();
}

/* ═══════════════════════════════════════════════════════════════
   14. SEARCH FILTER
   ═══════════════════════════════════════════════════════════════ */

function initSearch() {
  if (!dom.searchInput) return;

  dom.searchInput.addEventListener('input', function () {
    const q = this.value.toLowerCase().trim();

    dom.playlistItems.forEach(item => {
      const name = item.querySelector('.playlist-name')?.textContent.toLowerCase() || '';
      item.style.display = (!q || name.includes(q)) ? '' : 'none';
    });

    document.querySelectorAll('.card, .recent-card').forEach(card => {
      const title  = card.querySelector('.card-title, .recent-title')?.textContent.toLowerCase()  || '';
      const artist = card.querySelector('.card-sub,   .recent-artist')?.textContent.toLowerCase() || '';
      card.style.opacity = (!q || title.includes(q) || artist.includes(q)) ? '1' : '0.25';
    });
  });

  dom.searchInput.addEventListener('blur', function () {
    if (!this.value) {
      document.querySelectorAll('.card, .recent-card').forEach(el => el.style.opacity = '');
      dom.playlistItems.forEach(el => el.style.display = '');
    }
  });

  dom.searchInput.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') {
      this.value = '';
      this.blur();
      document.querySelectorAll('.card, .recent-card').forEach(el => el.style.opacity = '');
      dom.playlistItems.forEach(el => el.style.display = '');
    }
  });
}

/* ═══════════════════════════════════════════════════════════════
   15. MOBILE SIDEBAR SWIPE
   ═══════════════════════════════════════════════════════════════ */

function initMobileSidebar() {
  let tx = 0, ty = 0;

  document.addEventListener('touchstart', e => {
    tx = e.touches[0].clientX;
    ty = e.touches[0].clientY;
  }, { passive: true });

  document.addEventListener('touchend', e => {
    const dx = e.changedTouches[0].clientX - tx;
    const dy = Math.abs(e.changedTouches[0].clientY - ty);
    if (dy > 60) return;
    if (dx > 60 && tx < 30) showMobileSidebar();
    else if (dx < -60)      hideMobileSidebar();
  }, { passive: true });
}

function showMobileSidebar() {
  if (window.innerWidth > 900) return;
  Object.assign(dom.sidebar.style, {
    display:   'flex',
    position:  'fixed',
    top:       '0',
    left:      '0',
    bottom:    '0',
    zIndex:    '200',
    width:     '260px',
    boxShadow: '4px 0 32px rgba(0,0,0,.7)',
    transition:'transform .3s ease',
  });
  const bd = document.createElement('div');
  bd.id = 'aura-bd';
  bd.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,.5);z-index:199;';
  bd.onclick = hideMobileSidebar;
  document.body.appendChild(bd);
}

function hideMobileSidebar() {
  if (window.innerWidth > 900) return;
  dom.sidebar.removeAttribute('style');
  document.getElementById('aura-bd')?.remove();
}

/* ═══════════════════════════════════════════════════════════════
   16. SECTION "VIEW ALL" LINKS
   ═══════════════════════════════════════════════════════════════ */

function initSectionLinks() {
  document.querySelectorAll('.section-link').forEach(link => {
    link.addEventListener('click', function () {
      const orig = this.textContent;
      this.textContent = 'Loading…';
      toast('Loading more…', '⏳');
      setTimeout(() => { this.textContent = orig; }, 1200);
    });
  });
}

/* ═══════════════════════════════════════════════════════════════
   17. NAV ACTIVE STATE
   ═══════════════════════════════════════════════════════════════ */

function initNavItems() {
  dom.navItems.forEach(item => {
    item.addEventListener('click', function () {
      dom.navItems.forEach(n => n.classList.remove('active'));
      this.classList.add('active');
    });
  });
  dom.mobBtns.forEach(btn => {
    btn.addEventListener('click', function () {
      dom.mobBtns.forEach(b => b.style.color = '');
      this.style.color = 'var(--accent)';
      hideMobileSidebar();
    });
  });
}

/* ═══════════════════════════════════════════════════════════════
   18. SCROLL SHADOW ON TOPBAR
   ═══════════════════════════════════════════════════════════════ */

function initScrollShadow() {
  if (!dom.content || !dom.topbar) return;
  dom.content.addEventListener('scroll', () => {
    dom.topbar.style.boxShadow = dom.content.scrollTop > 10
      ? '0 4px 28px rgba(0,0,0,.45)'
      : '';
  });
}

/* ═══════════════════════════════════════════════════════════════
   19. IDLE CURSOR HIDE
   ═══════════════════════════════════════════════════════════════ */

function initIdleCursor() {
  let t;
  const reset = () => {
    document.body.classList.remove('aura-idle');
    clearTimeout(t);
    t = setTimeout(() => document.body.classList.add('aura-idle'), 4000);
  };
  document.addEventListener('mousemove', reset);
  document.addEventListener('mousedown', reset);
}

/* ═══════════════════════════════════════════════════════════════
   20. RESIZE
   ═══════════════════════════════════════════════════════════════ */

function initResize() {
  window.addEventListener('resize', () => {
    if (window.innerWidth > 900) hideMobileSidebar();
  });
}

/* ═══════════════════════════════════════════════════════════════
   21. INJECT DYNAMIC STYLES
   ═══════════════════════════════════════════════════════════════ */

function injectStyles() {
  const s = document.createElement('style');
  s.textContent = `
    /* Toast */
    .aura-toast {
      position: fixed;
      bottom: calc(88px + 16px);
      left: 50%;
      transform: translateX(-50%) translateY(10px);
      background: rgba(15,20,32,.96);
      border: 1px solid rgba(255,255,255,.1);
      border-radius: 40px;
      padding: 10px 20px;
      display: flex;
      align-items: center;
      gap: 8px;
      font-family: 'DM Sans', sans-serif;
      font-size: .82rem;
      color: #e2e8f0;
      white-space: nowrap;
      pointer-events: none;
      z-index: 9999;
      backdrop-filter: blur(16px);
      opacity: 0;
      transition: opacity .3s ease, transform .3s ease;
      box-shadow: 0 8px 32px rgba(0,0,0,.5);
    }
    .aura-toast--show { opacity: 1; transform: translateX(-50%) translateY(0); }
    .aura-toast-icon  { font-size: 1rem; }

    /* Ripple */
    .aura-ripple {
      position: absolute;
      border-radius: 50%;
      background: rgba(110,231,183,.2);
      transform: scale(0);
      animation: aura-ripple .6s linear forwards;
      pointer-events: none;
    }
    @keyframes aura-ripple { to { transform: scale(1); opacity: 0; } }

    /* Heart pop */
    .heart-pop { animation: heart-pop .35s ease !important; }
    @keyframes heart-pop {
      0%  { transform: scale(1); }
      40% { transform: scale(1.45); }
      100%{ transform: scale(1); }
    }

    /* Progress fill controlled by JS */
    .progress-fill { animation: none !important; }

    /* Volume transitions */
    .volume-fill { transition: width .12s ease, background .25s; }

    /* Cards fade during search */
    .card, .recent-card {
      transition:
        transform .25s cubic-bezier(.4,0,.2,1),
        box-shadow .25s,
        border-color .25s,
        opacity .25s;
    }

    /* Idle cursor */
    body.aura-idle           { cursor: none; }
    body.aura-idle .player,
    body.aura-idle .topbar   { cursor: auto; }

    /* Progress thumb always visible on hover */
    .progress-bar:hover .progress-fill::after { opacity: 1 !important; }
  `;
  document.head.appendChild(s);
}

/* ═══════════════════════════════════════════════════════════════
   22. BIND PLAYER BUTTON EVENTS
   ═══════════════════════════════════════════════════════════════ */

function bindPlayerControls() {
  dom.playBtn?.addEventListener('click',    e => { e.preventDefault(); togglePlay(); });
  dom.prevBtn?.addEventListener('click',    e => { addRipple(dom.prevBtn, e); prevTrack(); });
  dom.nextBtn?.addEventListener('click',    e => { addRipple(dom.nextBtn, e); nextTrack(); });
  dom.shuffleBtn?.addEventListener('click', e => { e.preventDefault(); toggleShuffle(); });
  dom.repeatBtn?.addEventListener('click',  e => { e.preventDefault(); cycleRepeat(); });
  dom.heartLabel?.addEventListener('click', e => { e.preventDefault(); triggerLike(); });
}

/* ═══════════════════════════════════════════════════════════════
   23. BOOT
   ═══════════════════════════════════════════════════════════════ */

function boot() {
  injectStyles();
  restore();
  resolveDom();

  renderNowPlaying();
  renderPlayPause();
  renderSpinningArt();
  updateProgress();
  renderHeart();
  renderVolume();
  renderShuffleRepeat();
  updateLikedCount();

  bindPlayerControls();
  initProgressBar();
  initVolumeBar();
  initCardClicks();
  initKeyboard();
  initSearch();
  initSectionLinks();
  initNavItems();
  initMobileSidebar();
  initScrollShadow();
  initIdleCursor();
  initResize();

  console.log(
    '%c🎵 AURA Music — JS Engine Ready',
    'background:#6ee7b7;color:#080b12;font-weight:bold;padding:4px 12px;border-radius:4px;'
  );
  console.table([
    { Key: 'Space',        Action: 'Play / Pause'     },
    { Key: '← →',         Action: 'Seek ±10 seconds' },
    { Key: 'Shift + ← →', Action: 'Prev / Next song' },
    { Key: '↑ ↓',         Action: 'Volume ±10%'      },
    { Key: 'M',           Action: 'Mute toggle'       },
    { Key: 'S',           Action: 'Shuffle toggle'    },
    { Key: 'R',           Action: 'Cycle repeat mode' },
    { Key: 'L',           Action: 'Like / Unlike'     },
    { Key: 'N / P',       Action: 'Next / Previous'   },
  ]);
}

/* ─── Entry Point ─── */
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', boot);
} else {
  boot();
}