const STORAGE_KEY = 'tempo_tasks_v1';
const TEMPLATES_KEY = 'tempo_templates_v1';
const SETTINGS_KEY = 'tempo_settings_v1';

const DEFAULT_TEMPLATES = [
  { id: 't1', emoji: '🏃', name: 'Зарядка', time: '08:00', category: 'sport', color: '#FF6B9D' },
  { id: 't2', emoji: '💧', name: 'Выпить воды', time: '10:00', category: 'health', color: '#00B894' },
  { id: 't3', emoji: '📚', name: 'Чтение', time: '21:00', category: 'study', color: '#4ECDC4' },
  { id: 't4', emoji: '🧹', name: 'Уборка', time: '11:00', category: 'home', color: '#FF8C42' },
  { id: 't5', emoji: '🧘', name: 'Медитация', time: '07:00', category: 'health', color: '#00B894' },
  { id: 't6', emoji: '💼', name: 'Планёрка', time: '09:30', category: 'work', color: '#FFD93D' }
];

const CATEGORY_NAMES = {
  personal: { name: 'ЛИЧНОЕ', color: '#6C5CE7' },
  sport: { name: 'СПОРТ', color: '#FF6B9D' },
  study: { name: 'УЧЁБА', color: '#4ECDC4' },
  work: { name: 'РАБОТА', color: '#FFD93D' },
  home: { name: 'ДОМ', color: '#FF8C42' },
  health: { name: 'ЗДОРОВЬЕ', color: '#00B894' }
};

const DAY_NAMES = ['ВС', 'ПН', 'ВТ', 'СР', 'ЧТ', 'ПТ', 'СБ'];
const DAY_FULL = ['Воскресенье', 'Понедельник', 'Вторник', 'Среда', 'Четверг', 'Пятница', 'Суббота'];
const MONTHS = ['января', 'февраля', 'марта', 'апреля', 'мая', 'июня', 'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря'];

let tasks = [];
let templates = [];
let settings = {};
let editingTaskId = null;
let currentCategory = 'personal';
let weekOffset = 0;
let menuTaskId = null;

function loadData() {
  try {
    const t = localStorage.getItem(STORAGE_KEY);
    tasks = t ? JSON.parse(t) : [];
  } catch (e) { tasks = []; }

  try {
    const tp = localStorage.getItem(TEMPLATES_KEY);
    templates = tp ? JSON.parse(tp) : DEFAULT_TEMPLATES;
  } catch (e) { templates = DEFAULT_TEMPLATES; }

  try {
    const s = localStorage.getItem(SETTINGS_KEY);
    settings = s ? JSON.parse(s) : { theme: 'light', sound: true, vibrate: true, push: false };
  } catch (e) { settings = { theme: 'light', sound: true, vibrate: true, push: false }; }
}

function saveData() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
  localStorage.setItem(TEMPLATES_KEY, JSON.stringify(templates));
  localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
}

function applyTheme() {
  let t = settings.theme;
  if (t === 'auto') {
    const h = new Date().getHours();
    t = (h >= 7 && h < 20) ? 'light' : 'dark';
  }
  document.body.classList.toggle('dark', t === 'dark');
  document.querySelector('meta[name="theme-color"]').content = t === 'dark' ? '#0F0F14' : '#6C5CE7';
}

function uid() { return 'id_' + Math.random().toString(36).slice(2, 11); }

function formatDate(d) {
  return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
}

function today() { return formatDate(new Date()); }

function isTaskToday(task) {
  const todayStr = today();
  if (task.date === todayStr) return true;
  if (task.repeat === 'none') return false;
  const now = new Date();
  const dow = now.getDay();
  if (task.repeat === 'daily') return true;
  if (task.repeat === 'weekdays') return dow >= 1 && dow <= 5;
  if (task.repeat === 'weekly') {
    const taskDate = new Date(task.date);
    return taskDate.getDay() === dow;
  }
  if (task.repeat === 'monthly') {
    const taskDate = new Date(task.date);
    return taskDate.getDate() === now.getDate();
  }
  return false;
}

function isTaskOnDate(task, dateStr) {
  if (task.date === dateStr) return true;
  if (task.repeat === 'none') return false;
  const d = new Date(dateStr);
  const dow = d.getDay();
  if (task.repeat === 'daily') return true;
  if (task.repeat === 'weekdays') return dow >= 1 && dow <= 5;
  if (task.repeat === 'weekly') {
    const taskDate = new Date(task.date);
    return taskDate.getDay() === dow && d >= taskDate;
  }
  if (task.repeat === 'monthly') {
    const taskDate = new Date(task.date);
    return taskDate.getDate() === d.getDate() && d >= taskDate;
  }
  return false;
}

function isDoneToday(task) {
  return task.doneOn && task.doneOn.includes(today());
}

function getTodayTasks() {
  return tasks.filter(isTaskToday).sort((a, b) => a.time.localeCompare(b.time));
}

function updateHeader() {
  const now = new Date();
  const greeting = now.getHours() < 12 ? 'Доброе утро ✨' : (now.getHours() < 18 ? 'Добрый день 🌤️' : 'Добрый вечер 🌙');
  document.getElementById('header-greeting').textContent = greeting;
  document.getElementById('header-date').textContent = (DAY_FULL[now.getDay()] + ', ' + now.getDate() + ' ' + MONTHS[now.getMonth()]).toUpperCase();
}

function renderTasks() {
  const todayTasks = getTodayTasks();
  const active = todayTasks.filter(t => !isDoneToday(t));
  const done = todayTasks.filter(t => isDoneToday(t));
  const total = todayTasks.length;
  const doneCount = done.length;

  document.getElementById('done-count').textContent = doneCount;
  document.getElementById('total-count').textContent = total;
  const pct = total > 0 ? Math.round((doneCount / total) * 100) : 0;
  document.getElementById('progress-percent').textContent = pct + '%';
  document.getElementById('progress-fill').style.width = pct + '%';

  const emptyState = document.getElementById('empty-state');
  emptyState.classList.toggle('show', total === 0);

  const nextLabel = document.getElementById('next-task-label');
  if (active.length > 0) {
    const next = findNextUpcoming(active);
    if (next) {
      const mins = minutesUntil(next.time);
      if (mins > 0 && mins < 120) {
        document.getElementById('next-task-time').textContent = mins + ' МИН';
        nextLabel.style.display = 'block';
      } else {
        nextLabel.style.display = 'none';
      }
    } else {
      nextLabel.style.display = 'none';
    }
  } else {
    nextLabel.style.display = 'none';
  }

  const activeList = document.getElementById('active-tasks');
  activeList.innerHTML = '';
  active.forEach(task => activeList.appendChild(makeTaskCard(task, false)));

  const doneList = document.getElementById('done-tasks');
  const doneLabel = document.getElementById('done-label');
  doneList.innerHTML = '';
  if (done.length > 0) {
    doneLabel.style.display = 'block';
    done.forEach(task => doneList.appendChild(makeTaskCard(task, true)));
  } else {
    doneLabel.style.display = 'none';
  }
}

function minutesUntil(timeStr) {
  const [h, m] = timeStr.split(':').map(Number);
  const now = new Date();
  const taskMins = h * 60 + m;
  const nowMins = now.getHours() * 60 + now.getMinutes();
  return taskMins - nowMins;
}

function findNextUpcoming(activeTasks) {
  const now = new Date();
  const nowMins = now.getHours() * 60 + now.getMinutes();
  for (const t of activeTasks) {
    const [h, m] = t.time.split(':').map(Number);
    if (h * 60 + m > nowMins) return t;
  }
  return null;
}

function makeTaskCard(task, isDone) {
  const cat = CATEGORY_NAMES[task.category] || CATEGORY_NAMES.personal;
  const card = document.createElement('div');
  card.className = 'task-card' + (isDone ? ' done' : '');
  card.style.borderLeftColor = cat.color;

  const repeatLabels = { none: '', daily: 'Каждый день', weekdays: 'По будням', weekly: 'Каждую неделю', monthly: 'Каждый месяц' };

  card.innerHTML =
    '<div class="task-info">' +
      '<div class="task-header">' +
        '<span class="task-badge" style="background: ' + cat.color + '22; color: ' + cat.color + ';">' + cat.name + '</span>' +
        '<span class="task-time">⏰ ' + task.time + '</span>' +
      '</div>' +
      '<p class="task-title">' + escapeHtml(task.title) + '</p>' +
      (task.repeat !== 'none' ? '<p class="task-meta">🔁 ' + repeatLabels[task.repeat] + '</p>' : (task.alarm ? '<p class="task-meta">🔔 Будильник включён</p>' : '')) +
    '</div>' +
    '<div class="task-actions">' +
      '<button class="task-dots" data-id="' + task.id + '" aria-label="Меню">⋮</button>' +
      '<button class="task-check' + (isDone ? ' checked' : '') + '" data-id="' + task.id + '" aria-label="Выполнено">' + (isDone ? '✓' : '') + '</button>' +
    '</div>';

  card.querySelector('.task-check').addEventListener('click', () => toggleDone(task.id));
  card.querySelector('.task-dots').addEventListener('click', (e) => { e.stopPropagation(); openTaskMenu(task.id); });

  return card;
}

function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
}

function toggleDone(id) {
  const task = tasks.find(t => t.id === id);
  if (!task) return;
  task.doneOn = task.doneOn || [];
  const todayStr = today();
  const idx = task.doneOn.indexOf(todayStr);
  if (idx >= 0) {
    task.doneOn.splice(idx, 1);
  } else {
    task.doneOn.push(todayStr);
    if (settings.vibrate && navigator.vibrate) navigator.vibrate(50);
  }
  saveData();
  renderTasks();
  checkAllDone();
}

function checkAllDone() {
  const todayTasks = getTodayTasks();
  if (todayTasks.length === 0) return;
  const allDone = todayTasks.every(isDoneToday);
  if (allDone && !sessionStorage.getItem('celebrated_' + today())) {
    sessionStorage.setItem('celebrated_' + today(), '1');
    triggerCelebration();
  }
}

function triggerCelebration() {
  const cel = document.getElementById('celebration');
  cel.classList.add('show');
  const confetti = document.getElementById('confetti');
  confetti.innerHTML = '';
  const colors = ['#FF6B9D', '#4ECDC4', '#FFD93D', '#6C5CE7', '#A78BFA', '#00B894', '#FF8C42'];
  for (let i = 0; i < 40; i++) {
    const piece = document.createElement('div');
    piece.className = 'confetti-piece';
    piece.style.left = Math.random() * 100 + '%';
    piece.style.background = colors[Math.floor(Math.random() * colors.length)];
    piece.style.borderRadius = Math.random() > 0.5 ? '50%' : '2px';
    piece.style.animationDelay = (Math.random() * 0.5) + 's';
    piece.style.animationDuration = (2 + Math.random() * 1.5) + 's';
    confetti.appendChild(piece);
  }
  if (settings.vibrate && navigator.vibrate) navigator.vibrate([100, 50, 100, 50, 200]);
  setTimeout(() => cel.classList.remove('show'), 3500);
}

function openTaskModal(taskId) {
  editingTaskId = taskId;
  const modal = document.getElementById('modal-task');
  if (taskId) {
    const t = tasks.find(x => x.id === taskId);
    if (!t) return;
    document.getElementById('modal-title').textContent = 'Изменить задачу';
    document.getElementById('input-title').value = t.title;
    document.getElementById('input-time').value = t.time;
    document.getElementById('input-date').value = t.date;
    document.getElementById('input-repeat').value = t.repeat || 'none';
    document.getElementById('input-alarm').checked = t.alarm !== false;
    document.getElementById('input-sound').value = t.sound || 'bell';
    currentCategory = t.category;
  } else {
    document.getElementById('modal-title').textContent = 'Новая задача';
    document.getElementById('input-title').value = '';
    document.getElementById('input-time').value = '09:00';
    document.getElementById('input-date').value = today();
    document.getElementById('input-repeat').value = 'none';
    document.getElementById('input-alarm').checked = true;
    document.getElementById('input-sound').value = 'bell';
    currentCategory = 'personal';
  }
  updateCategoryButtons();
  modal.classList.add('show');
}

function updateCategoryButtons() {
  document.querySelectorAll('.cat-btn').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.cat === currentCategory);
  });
}

function saveTask() {
  const title = document.getElementById('input-title').value.trim();
  if (!title) { showToast('Введи название задачи'); return; }
  const time = document.getElementById('input-time').value;
  const date = document.getElementById('input-date').value || today();
  const repeat = document.getElementById('input-repeat').value;
  const alarm = document.getElementById('input-alarm').checked;
  const sound = document.getElementById('input-sound').value;

  if (editingTaskId) {
    const t = tasks.find(x => x.id === editingTaskId);
    if (t) {
      t.title = title;
      t.time = time;
      t.date = date;
      t.repeat = repeat;
      t.alarm = alarm;
      t.sound = sound;
      t.category = currentCategory;
    }
  } else {
    tasks.push({
      id: uid(),
      title: title,
      time: time,
      date: date,
      repeat: repeat,
      alarm: alarm,
      sound: sound,
      category: currentCategory,
      doneOn: [],
      created: Date.now()
    });
  }

  saveData();
  document.getElementById('modal-task').classList.remove('show');
  renderAll();
  scheduleAlarms();
  showToast(editingTaskId ? 'Изменено ✓' : 'Задача добавлена ✓');
}

function openTaskMenu(id) {
  menuTaskId = id;
  const task = tasks.find(t => t.id === id);
  if (!task) return;
  const cat = CATEGORY_NAMES[task.category] || CATEGORY_NAMES.personal;
  document.getElementById('task-menu-header').innerHTML =
    '<div class="task-header">' +
      '<span class="task-badge" style="background: ' + cat.color + '22; color: ' + cat.color + ';">' + cat.name + '</span>' +
      '<span class="task-time">⏰ ' + task.time + '</span>' +
    '</div>' +
    '<p class="task-title" style="margin: 6px 0 0;">' + escapeHtml(task.title) + '</p>';
  document.getElementById('modal-task-menu').classList.add('show');
}

function renderTemplates() {
  const row = document.getElementById('quick-templates');
  row.innerHTML = '';
  templates.slice(0, 6).forEach(t => {
    const chip = document.createElement('div');
    chip.className = 'template-chip';
    chip.style.borderColor = t.color + '50';
    chip.innerHTML =
      '<span class="template-emoji">' + t.emoji + '</span>' +
      '<div>' +
        '<p class="template-name">' + escapeHtml(t.name) + '</p>' +
        '<p class="template-time">' + t.time + '</p>' +
      '</div>';
    chip.addEventListener('click', () => addFromTemplate(t));
    row.appendChild(chip);
  });

  const grid = document.getElementById('templates-grid');
  grid.innerHTML = '';
  templates.forEach(t => {
    const card = document.createElement('div');
    card.className = 'template-card';
    card.style.borderTop = '3px solid ' + t.color;
    card.innerHTML =
      '<button class="template-delete" data-id="' + t.id + '" aria-label="Удалить">×</button>' +
      '<div class="template-card-emoji">' + t.emoji + '</div>' +
      '<p class="template-card-name">' + escapeHtml(t.name) + '</p>' +
      '<p class="template-card-info">⏰ ' + t.time + '</p>';
    card.addEventListener('click', (e) => {
      if (e.target.classList.contains('template-delete')) return;
      addFromTemplate(t);
    });
    card.querySelector('.template-delete').addEventListener('click', (e) => {
      e.stopPropagation();
      deleteTemplate(t.id);
    });
    grid.appendChild(card);
  });
}

function addFromTemplate(tpl) {
  tasks.push({
    id: uid(),
    title: tpl.name,
    time: tpl.time,
    date: today(),
    repeat: 'none',
    alarm: true,
    sound: 'bell',
    category: tpl.category,
    doneOn: [],
    created: Date.now()
  });
  saveData();
  renderAll();
  scheduleAlarms();
  showToast(tpl.name + ' добавлено ✓');
}

function deleteTemplate(id) {
  templates = templates.filter(t => t.id !== id);
  saveData();
  renderTemplates();
  showToast('Шаблон удалён');
}

function renderWeek() {
  const grid = document.getElementById('week-days');
  grid.innerHTML = '';

  const now = new Date();
  now.setDate(now.getDate() + weekOffset * 7);
  const dayOfWeek = now.getDay();
  const monday = new Date(now);
  monday.setDate(now.getDate() - (dayOfWeek === 0 ? 6 : dayOfWeek - 1));

  const sunday = new Date(monday);
  sunday.setDate(monday.getDate() + 6);
  document.getElementById('week-range').textContent =
    monday.getDate() + ' — ' + sunday.getDate() + ' ' + MONTHS[sunday.getMonth()];

  const todayStr = today();

  for (let i = 0; i < 7; i++) {
    const d = new Date(monday);
    d.setDate(monday.getDate() + i);
    const dStr = formatDate(d);
    const dayTasks = tasks.filter(t => isTaskOnDate(t, dStr));
    const isToday = dStr === todayStr;

    const card = document.createElement('div');
    card.className = 'week-day-card' + (isToday ? ' today' : '');

    const dayLabel = i === 0 ? 'Понедельник' : (i === 1 ? 'Вторник' : (i === 2 ? 'Среда' : (i === 3 ? 'Четверг' : (i === 4 ? 'Пятница' : (i === 5 ? 'Суббота' : 'Воскресенье')))));
    const dayShort = DAY_NAMES[d.getDay()];

    const info = dayTasks.length > 0
      ? dayTasks.slice(0, 2).map(t => t.title).join(' · ') + (dayTasks.length > 2 ? ' · …' : '')
      : 'Свободный день';

    let bars = '<div class="week-color-bars">';
    for (let j = 0; j < Math.max(5, dayTasks.length); j++) {
      const t = dayTasks[j];
      const c = t ? (CATEGORY_NAMES[t.category] || CATEGORY_NAMES.personal).color : '';
      bars += '<div class="week-color-bar"' + (c ? ' style="background:' + c + '"' : '') + '></div>';
    }
    bars += '</div>';

    card.innerHTML =
      '<div class="week-day-header">' +
        '<div class="week-day-left">' +
          '<div class="week-date-tile">' +
            '<p class="week-date-day">' + dayShort + '</p>' +
            '<p class="week-date-num">' + d.getDate() + '</p>' +
          '</div>' +
          '<div>' +
            '<p class="week-day-name">' + dayLabel + (isToday ? ' · сегодня' : '') + '</p>' +
            '<p class="week-day-info">' + escapeHtml(info) + '</p>' +
          '</div>' +
        '</div>' +
        '<span class="week-count-badge' + (dayTasks.length > 0 ? ' has-tasks' : '') + '">' + dayTasks.length + ' задач</span>' +
      '</div>' +
      (dayTasks.length > 0 ? bars : '');

    grid.appendChild(card);
  }
}

function renderAll() {
  updateHeader();
  renderTasks();
  renderTemplates();
  renderWeek();
}

function showToast(msg) {
  const toast = document.getElementById('toast');
  toast.textContent = msg;
  toast.classList.add('show');
  setTimeout(() => toast.classList.remove('show'), 2200);
}

let alarmTimers = [];
function scheduleAlarms() {
  alarmTimers.forEach(clearTimeout);
  alarmTimers = [];
  const now = new Date();
  const todayTasks = getTodayTasks();
  todayTasks.forEach(task => {
    if (!task.alarm || isDoneToday(task)) return;
    const [h, m] = task.time.split(':').map(Number);
    const target = new Date();
    target.setHours(h, m, 0, 0);
    const diff = target - now;
    if (diff > 0 && diff < 24 * 60 * 60 * 1000) {
      const id = setTimeout(() => fireAlarm(task), diff);
      alarmTimers.push(id);
    }
  });
}

function fireAlarm(task) {
  if (settings.sound) playSound(task.sound);
  if (settings.vibrate && navigator.vibrate) navigator.vibrate([500, 200, 500, 200, 500]);
  if (settings.push && Notification.permission === 'granted') {
    new Notification('Tempo · ' + task.title, {
      body: 'Время: ' + task.time,
      icon: 'icon-192.png',
      badge: 'icon-192.png',
      tag: task.id,
      requireInteraction: true
    });
  } else {
    showToast('⏰ ' + task.title);
  }
}

function playSound(name) {
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    const playBeep = (freq, duration, delay) => {
      setTimeout(() => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.frequency.value = freq;
        osc.type = name === 'energy' ? 'square' : 'sine';
        gain.gain.setValueAtTime(0, ctx.currentTime);
        gain.gain.linearRampToValueAtTime(0.3, ctx.currentTime + 0.05);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);
        osc.start();
        osc.stop(ctx.currentTime + duration);
      }, delay);
    };
    if (name === 'bell') {
      playBeep(880, 0.8, 0); playBeep(659, 0.8, 200); playBeep(880, 1, 400);
    } else if (name === 'energy') {
      playBeep(523, 0.2, 0); playBeep(659, 0.2, 200); playBeep(784, 0.2, 400); playBeep(1047, 0.5, 600);
    } else if (name === 'nature') {
      playBeep(440, 1.5, 0); playBeep(554, 1.5, 300);
    }
  } catch (e) {}
}

function init() {
  loadData();
  applyTheme();
  renderAll();
  scheduleAlarms();

  setInterval(() => { updateHeader(); applyTheme(); }, 60000);
  setInterval(scheduleAlarms, 5 * 60 * 1000);

  document.querySelectorAll('.tab').forEach(tab => {
    tab.addEventListener('click', () => {
      document.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
      document.querySelectorAll('.tab-content').forEach(c => c.classList.remove('active'));
      tab.classList.add('active');
      document.getElementById('tab-' + tab.dataset.tab).classList.add('active');
    });
  });

  document.getElementById('btn-add').addEventListener('click', () => openTaskModal(null));
  document.getElementById('btn-add-recurring').addEventListener('click', () => {
    openTaskModal(null);
    setTimeout(() => { document.getElementById('input-repeat').value = 'weekly'; }, 50);
  });
  document.getElementById('btn-new-template').addEventListener('click', () => {
    const name = prompt('Название шаблона:');
    if (!name) return;
    const time = prompt('Время (в формате 09:00):', '09:00');
    if (!time) return;
    const emoji = prompt('Эмодзи:', '📝') || '📝';
    templates.push({
      id: uid(), emoji: emoji, name: name, time: time, category: 'personal', color: '#6C5CE7'
    });
    saveData();
    renderTemplates();
    showToast('Шаблон создан ✓');
  });

  document.getElementById('modal-close').addEventListener('click', () => {
    document.getElementById('modal-task').classList.remove('show');
  });
  document.getElementById('btn-save').addEventListener('click', saveTask);
  document.getElementById('modal-task').addEventListener('click', (e) => {
    if (e.target.id === 'modal-task') document.getElementById('modal-task').classList.remove('show');
  });

  document.querySelectorAll('.cat-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      currentCategory = btn.dataset.cat;
      updateCategoryButtons();
    });
  });

  document.getElementById('modal-task-menu').addEventListener('click', (e) => {
    if (e.target.id === 'modal-task-menu') document.getElementById('modal-task-menu').classList.remove('show');
  });

  document.getElementById('menu-edit').addEventListener('click', () => {
    document.getElementById('modal-task-menu').classList.remove('show');
    setTimeout(() => openTaskModal(menuTaskId), 200);
  });
  document.getElementById('menu-snooze').addEventListener('click', () => {
    const t = tasks.find(x => x.id === menuTaskId);
    if (t) {
      const [h, m] = t.time.split(':').map(Number);
      const newMins = h * 60 + m + 10;
      t.time = String(Math.floor(newMins / 60) % 24).padStart(2, '0') + ':' + String(newMins % 60).padStart(2, '0');
      saveData(); renderAll(); scheduleAlarms();
      showToast('Отложено на 10 минут ✓');
    }
    document.getElementById('modal-task-menu').classList.remove('show');
  });
  document.getElementById('menu-mute').addEventListener('click', () => {
    const t = tasks.find(x => x.id === menuTaskId);
    if (t) {
      t.alarm = !t.alarm;
      saveData(); renderAll(); scheduleAlarms();
      showToast(t.alarm ? 'Будильник включён 🔔' : 'Будильник отключён 🔕');
    }
    document.getElementById('modal-task-menu').classList.remove('show');
  });
  document.getElementById('menu-delete').addEventListener('click', () => {
    if (confirm('Удалить задачу?')) {
      tasks = tasks.filter(t => t.id !== menuTaskId);
      saveData(); renderAll(); scheduleAlarms();
      showToast('Удалено ✓');
    }
    document.getElementById('modal-task-menu').classList.remove('show');
  });

  document.getElementById('btn-settings').addEventListener('click', () => {
    updateSettingsUI();
    document.getElementById('modal-settings').classList.add('show');
  });
  document.getElementById('settings-close').addEventListener('click', () => {
    document.getElementById('modal-settings').classList.remove('show');
  });

  document.querySelectorAll('.theme-opt').forEach(opt => {
    opt.addEventListener('click', () => {
      settings.theme = opt.dataset.theme;
      document.querySelectorAll('.theme-opt').forEach(o => o.classList.remove('active'));
      opt.classList.add('active');
      saveData();
      applyTheme();
    });
  });

  document.getElementById('setting-sound').addEventListener('change', (e) => {
    settings.sound = e.target.checked;
    saveData();
  });
  document.getElementById('setting-vibrate').addEventListener('change', (e) => {
    settings.vibrate = e.target.checked;
    saveData();
  });
  document.getElementById('setting-push').addEventListener('change', async (e) => {
    if (e.target.checked) {
      if ('Notification' in window) {
        const perm = await Notification.requestPermission();
        if (perm === 'granted') {
          settings.push = true;
          showToast('Уведомления включены ✓');
        } else {
          settings.push = false;
          e.target.checked = false;
          showToast('Разреши уведомления в настройках браузера');
        }
      }
    } else {
      settings.push = false;
    }
    saveData();
  });

  document.getElementById('btn-clear').addEventListener('click', () => {
    if (confirm('Удалить все задачи? Это действие нельзя отменить.')) {
      tasks = [];
      saveData();
      renderAll();
      document.getElementById('modal-settings').classList.remove('show');
      showToast('Все задачи удалены');
    }
  });

  document.getElementById('week-prev').addEventListener('click', () => { weekOffset--; renderWeek(); });
  document.getElementById('week-next').addEventListener('click', () => { weekOffset++; renderWeek(); });

  document.getElementById('btn-notifications').addEventListener('click', () => {
    const active = getTodayTasks().filter(t => !isDoneToday(t));
    showToast(active.length > 0 ? 'Сегодня ' + active.length + ' задач(и) впереди' : 'Все задачи на сегодня выполнены 🎉');
  });
}

function updateSettingsUI() {
  document.querySelectorAll('.theme-opt').forEach(o => {
    o.classList.toggle('active', o.dataset.theme === settings.theme);
  });
  document.getElementById('setting-sound').checked = settings.sound;
  document.getElementById('setting-vibrate').checked = settings.vibrate;
  document.getElementById('setting-push').checked = settings.push;
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init);
} else {
  init();
}
