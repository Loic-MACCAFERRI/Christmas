(() => {
  'use strict';

  /* ======================================================
     Advent calendar
     Each door hides a mini-game (see games.js).
     Door N can only be opened from December N onwards.
     For testing you can fake the date with the URL, e.g.
       index.html?today=2026-12-24
     ====================================================== */

  const { GAMES, launch, getBest } = window.AdventGames;

  // day: [game, level]. Each game comes back twice, harder each time.
  const SCHEDULE = {
    1: ['catch', 1],   2: ['memory', 1],   3: ['flappy', 1],  4: ['snake', 1],
    5: ['runner', 1],  6: ['breakout', 1], 7: ['whack', 1],   8: ['tetris', 1],
    9: ['catch', 2],   10: ['memory', 2],  11: ['flappy', 2], 12: ['snake', 2],
    13: ['runner', 2], 14: ['breakout', 2], 15: ['whack', 2], 16: ['tetris', 2],
    17: ['catch', 3],  18: ['memory', 3],  19: ['flappy', 3], 20: ['snake', 3],
    21: ['runner', 3], 22: ['breakout', 3], 23: ['whack', 3], 24: ['tetris', 3],
  };

  const t = (key, vars) => window.I18N.t(key, vars);

  // Extra words on some days (texts are in i18n.js: note.1, note.9, ...)
  const NOTE_DAYS = [1, 9, 17, 24];

  // Mixed-up order, like a real Advent calendar
  const ORDER = [7, 15, 2, 20, 11, 24, 4, 18, 9, 13, 1, 22, 16, 5, 23, 10, 3, 19, 12, 8, 21, 6, 14, 17];
  const DOOR_COLORS = ['#a4161a', '#1f6b3f', '#1d3a7a', '#7a4a10', '#6a1b5c', '#0f5b5b'];

  /* ---------- Date ---------- */
  function getToday() {
    const fake = new URLSearchParams(location.search).get('today');
    if (fake && /^\d{4}-\d{2}-\d{2}$/.test(fake)) {
      const [y, m, d] = fake.split('-').map(Number);
      return new Date(y, m - 1, d);
    }
    return new Date();
  }

  // These change when the day changes (see "Keep the date up to date" below)
  let today, isDecember, dayOfMonth, year, todaysDoor;

  function readDate() {
    today = getToday();
    isDecember = today.getMonth() === 11;
    dayOfMonth = today.getDate();
    year = today.getFullYear();
    todaysDoor = isDecember && dayOfMonth <= 24 ? dayOfMonth : null;
  }

  readDate();

  const isUnlocked = (day) => isDecember && dayOfMonth >= day;

  /* ---------- Saved progress (one list per year) ---------- */
  const storageKey = () => `advent-opened-${year}`;

  const opened = new Set();

  function loadOpened() {
    opened.clear();
    try { (JSON.parse(localStorage.getItem(storageKey())) || []).forEach((d) => opened.add(d)); }
    catch { /* ignore */ }
  }

  loadOpened();

  function saveOpened() {
    try { localStorage.setItem(storageKey(), JSON.stringify([...opened])); }
    catch { /* ignore */ }
  }

  /* ---------- Elements ---------- */
  const dialog = document.getElementById('advent');
  const openBtn = document.getElementById('advent-button');
  const closeBtn = document.getElementById('advent-close');
  const backBtn = document.getElementById('advent-back');
  const titleEl = document.getElementById('advent-title');
  const status = document.getElementById('advent-status');
  const calendarView = document.getElementById('advent-calendar-view');
  const gameView = document.getElementById('advent-game-view');
  const grid = document.getElementById('advent-grid');
  const card = document.getElementById('advent-surprise');
  const resetBtn = document.getElementById('advent-reset');

  let currentGame = null;
  let selectedDay = null;

  /* ---------- Doors ---------- */
  const doors = new Map();

  ORDER.forEach((day, i) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'door';
    btn.dataset.day = day;
    btn.style.setProperty('--door', DOOR_COLORS[i % DOOR_COLORS.length]);
    if (day === 24) btn.classList.add('door-big');

    const inside = document.createElement('span');
    inside.className = 'door-inside';
    inside.textContent = GAMES[SCHEDULE[day][0]].icon;
    inside.setAttribute('aria-hidden', 'true');

    const front = document.createElement('span');
    front.className = 'door-front';
    front.setAttribute('aria-hidden', 'true');
    front.innerHTML = `<span class="door-face"><span class="door-num">${day}</span></span><span class="door-back"></span>`;

    btn.append(inside, front);
    btn.addEventListener('click', () => onDoorClick(day));
    grid.appendChild(btn);
    doors.set(day, btn);
  });

  function setCalendarStatus() {
    if (!isDecember) {
      status.textContent = t('advent.statusBefore');
    } else if (dayOfMonth > 24) {
      status.textContent = t('advent.statusAfter', { opened: opened.size });
    } else {
      status.textContent = t('advent.statusDuring', { unlocked: Math.min(dayOfMonth, 24), opened: opened.size });
    }
  }

  function refreshDoors() {
    doors.forEach((btn, day) => {
      const unlocked = isUnlocked(day);
      const isOpen = opened.has(day);
      btn.classList.toggle('locked', !unlocked);
      btn.classList.toggle('open', isOpen);
      btn.classList.toggle('today', day === todaysDoor && !isOpen);
      const state = t(isOpen ? 'door.opened' : unlocked ? 'door.ready' : 'door.locked');
      btn.setAttribute('aria-label', t('door.aria', { day, state }));
    });
    if (!currentGame) setCalendarStatus();
    resetBtn.disabled = opened.size === 0;
    // little dot on the calendar icon when today's door is waiting
    openBtn.classList.toggle('has-new', todaysDoor !== null && !opened.has(todaysDoor));
  }

  /* ---------- Surprise card (the game behind the door) ---------- */
  // what the card under the doors shows, so it can be redrawn in another language
  let cardState = { type: 'hint' };

  function showSurprise(day) {
    selectedDay = day;
    cardState = { type: 'surprise', day };
    const [id, level] = SCHEDULE[day];
    const g = GAMES[id];
    const best = getBest(id, level);

    card.className = 'advent-surprise reveal';
    card.replaceChildren();

    const icon = document.createElement('div');
    icon.className = 'surprise-icon';
    icon.textContent = g.icon;

    const body = document.createElement('div');
    body.className = 'surprise-body';

    const small = document.createElement('p');
    small.className = 'surprise-day';
    small.textContent = t('card.dayLevel', { day, level });
    if (best > 0) {
      const b = document.createElement('span');
      b.className = 'surprise-best';
      b.textContent = t('card.best', { best });
      small.appendChild(b);
    }

    const h = document.createElement('h3');
    h.textContent = g.name;

    const p = document.createElement('p');
    p.textContent = NOTE_DAYS.includes(day) ? `${t(`note.${day}`)} ${g.blurb}` : g.blurb;

    body.append(small, h, p);

    const play = document.createElement('button');
    play.type = 'button';
    play.className = 'btn btn-primary surprise-action';
    play.textContent = t('card.play');
    play.addEventListener('click', () => openGame(day));

    card.append(icon, body, play);
  }

  function showLocked(day) {
    cardState = { type: 'locked', day };
    card.className = 'advent-surprise locked-msg';
    const msg = isDecember
      ? t('locked.wait', { day, wait: day - dayOfMonth })
      : t('locked.notStarted', { day });
    card.replaceChildren();
    const icon = document.createElement('div');
    icon.className = 'surprise-icon';
    icon.textContent = '🔒';
    const p = document.createElement('p');
    p.textContent = msg;
    card.append(icon, p);
  }

  function showHint() {
    cardState = { type: 'hint' };
    card.className = 'advent-surprise hint';
    if (todaysDoor && !opened.has(todaysDoor)) {
      card.textContent = t('hint.waiting', { day: todaysDoor });
    } else if (todaysDoor) {
      card.textContent = t('hint.done');
    } else if (isDecember) {
      card.textContent = t('hint.over');
    } else {
      card.textContent = t('hint.before');
    }
  }

  function showResetDone() {
    cardState = { type: 'reset' };
    card.className = 'advent-surprise hint reveal';
    card.textContent = t('advent.resetDone');
  }

  function onDoorClick(day) {
    const btn = doors.get(day);

    if (!isUnlocked(day)) {
      btn.classList.remove('shake');
      void btn.offsetWidth; // restart the animation
      btn.classList.add('shake');
      showLocked(day);
      return;
    }

    if (!opened.has(day)) {
      opened.add(day);
      saveOpened();
    }
    refreshDoors();
    showSurprise(day);
  }

  /* ---------- Reset: close every door again ---------- */
  let resetTimer = null;

  function cancelReset() {
    clearTimeout(resetTimer);
    resetBtn.classList.remove('confirm');
    resetBtn.textContent = t('advent.reset');
  }

  resetBtn.addEventListener('click', () => {
    // first click asks for confirmation, second click resets
    if (!resetBtn.classList.contains('confirm')) {
      resetBtn.classList.add('confirm');
      resetBtn.textContent = t('advent.resetConfirm');
      resetTimer = setTimeout(cancelReset, 4000);
      return;
    }
    cancelReset();
    opened.clear();
    saveOpened();
    selectedDay = null;
    refreshDoors(); // the doors swing shut
    showResetDone();
  });

  /* ---------- Game view ---------- */
  function openGame(day) {
    const [id, level] = SCHEDULE[day];
    calendarView.hidden = true;
    gameView.hidden = false;
    backBtn.hidden = false;
    titleEl.textContent = GAMES[id].name;
    status.textContent = t('card.dayLevel', { day, level });
    dialog.classList.add('playing');
    resetBtn.hidden = true;
    currentGame = launch(gameView, id, level);
  }

  function closeGame() {
    if (currentGame) {
      currentGame.stop();
      currentGame = null;
    }
    gameView.hidden = true;
    calendarView.hidden = false;
    backBtn.hidden = true;
    titleEl.textContent = t('advent.title');
    dialog.classList.remove('playing');
    resetBtn.hidden = false;
    refreshDoors();
    if (selectedDay) showSurprise(selectedDay); // shows the new best score
  }

  /* ---------- Open / close ---------- */
  openBtn.addEventListener('click', () => {
    refreshDoors();
    showHint();
    selectedDay = null;
    dialog.showModal();
  });

  closeBtn.addEventListener('click', () => dialog.close());
  backBtn.addEventListener('click', closeGame);

  // closing the popup (×, Esc or backdrop) also stops a running game
  dialog.addEventListener('close', () => {
    cancelReset();
    if (currentGame) closeGame();
  });

  // click on the dark backdrop closes the popup
  dialog.addEventListener('click', (e) => {
    if (e.target === dialog) dialog.close();
  });

  /* ---------- Keep the date up to date ----------
     The page checks every minute (and when you come back to the tab)
     whether the day has changed, e.g. after midnight, and then unlocks
     the new door without needing a reload. */
  function checkNewDay() {
    const before = today.toDateString();
    readDate();
    if (today.toDateString() === before) return;

    if (today.getFullYear() !== new Date(before).getFullYear()) loadOpened(); // new year, new calendar
    refreshDoors();
    if (dialog.open && !currentGame && card.classList.contains('hint')) showHint();
  }

  setInterval(checkNewDay, 60 * 1000);
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) checkNewDay();
  });
  window.addEventListener('focus', checkNewDay);

  /* ---------- Language change (EN / FR) ---------- */
  window.I18N.onChange(() => {
    if (currentGame) return; // the settings (and the EN/FR switch) can't be reached during a game
    cancelReset();
    refreshDoors();
    if (cardState.type === 'surprise') showSurprise(cardState.day);
    else if (cardState.type === 'locked') showLocked(cardState.day);
    else if (cardState.type === 'reset') showResetDone();
    else if (card.textContent) showHint();
  });

  refreshDoors();
})();
