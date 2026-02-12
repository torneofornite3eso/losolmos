const monthLabel = document.getElementById('monthLabel');
const calendarGrid = document.getElementById('calendarGrid');
const selectedDateLabel = document.getElementById('selectedDateLabel');
const eventForm = document.getElementById('eventForm');
const eventList = document.getElementById('eventList');
const taskForm = document.getElementById('taskForm');
const subjectTaskBoards = document.getElementById('subjectTaskBoards');
const blockDialog = document.getElementById('blockDialog');

const state = {
  now: new Date(),
  selectedDate: toDateKey(new Date()),
  events: JSON.parse(localStorage.getItem('timepro-events') || '{}'),
  tasks: JSON.parse(localStorage.getItem('timepro-tasks') || '{}'),
  focus: JSON.parse(localStorage.getItem('timepro-focus') || 'null')
};

function toDateKey(date) {
  return new Date(date).toISOString().slice(0, 10);
}

function persist() {
  localStorage.setItem('timepro-events', JSON.stringify(state.events));
  localStorage.setItem('timepro-tasks', JSON.stringify(state.tasks));
  localStorage.setItem('timepro-focus', JSON.stringify(state.focus));
}

function renderCalendar() {
  calendarGrid.innerHTML = '';
  const d = new Date(state.now.getFullYear(), state.now.getMonth(), 1);
  const year = d.getFullYear();
  const month = d.getMonth();
  monthLabel.textContent = d.toLocaleDateString('es-ES', { month: 'long', year: 'numeric' });

  const firstWeekday = (d.getDay() + 6) % 7;
  const totalDays = new Date(year, month + 1, 0).getDate();

  for (let i = 0; i < firstWeekday; i += 1) {
    const placeholder = document.createElement('div');
    placeholder.className = 'day muted';
    calendarGrid.appendChild(placeholder);
  }

  for (let day = 1; day <= totalDays; day += 1) {
    const dayDate = new Date(year, month, day);
    const key = toDateKey(dayDate);
    const dayBtn = document.createElement('button');
    dayBtn.className = 'day';
    if (key === state.selectedDate) dayBtn.classList.add('selected');
    dayBtn.textContent = String(day);
    dayBtn.addEventListener('click', () => {
      state.selectedDate = key;
      renderCalendar();
      renderSelectedDay();
    });
    calendarGrid.appendChild(dayBtn);
  }
}

function renderSelectedDay() {
  selectedDateLabel.textContent = new Date(state.selectedDate).toLocaleDateString('es-ES', {
    weekday: 'long',
    day: 'numeric',
    month: 'short'
  });

  const dayEvents = (state.events[state.selectedDate] || []).sort((a, b) => a.time.localeCompare(b.time));
  eventList.innerHTML = '';
  dayEvents.forEach((item, idx) => {
    const li = document.createElement('li');
    const left = document.createElement('label');
    const check = document.createElement('input');
    check.type = 'checkbox';
    check.checked = item.done;
    check.addEventListener('change', () => {
      item.done = check.checked;
      persist();
      renderSelectedDay();
    });

    const text = document.createElement('span');
    text.textContent = `${item.time} · ${item.subject} · ${item.title}`;
    text.className = item.done ? 'done' : '';

    left.append(check, text);
    const remove = document.createElement('button');
    remove.textContent = '🗑';
    remove.className = 'secondary';
    remove.addEventListener('click', () => {
      state.events[state.selectedDate].splice(idx, 1);
      persist();
      renderSelectedDay();
    });

    li.append(left, remove);
    eventList.appendChild(li);
  });
}

function renderTasks() {
  subjectTaskBoards.innerHTML = '';
  const subjects = Object.keys(state.tasks).sort((a, b) => a.localeCompare(b));

  if (!subjects.length) {
    subjectTaskBoards.innerHTML = '<p>Aún no hay tareas. Empieza añadiendo una.</p>';
    return;
  }

  subjects.forEach((subject) => {
    const board = document.createElement('article');
    board.className = 'subject-board';
    const title = document.createElement('h3');
    title.textContent = subject;

    const ul = document.createElement('ul');
    state.tasks[subject].forEach((task, idx) => {
      const li = document.createElement('li');
      const left = document.createElement('label');
      const check = document.createElement('input');
      check.type = 'checkbox';
      check.checked = task.done;
      check.addEventListener('change', () => {
        task.done = check.checked;
        persist();
        renderTasks();
      });

      const text = document.createElement('span');
      text.textContent = task.title;
      text.className = task.done ? 'done' : '';

      const remove = document.createElement('button');
      remove.className = 'secondary';
      remove.textContent = '🗑';
      remove.addEventListener('click', () => {
        state.tasks[subject].splice(idx, 1);
        if (!state.tasks[subject].length) delete state.tasks[subject];
        persist();
        renderTasks();
      });

      left.append(check, text);
      li.append(left, remove);
      ul.appendChild(li);
    });

    board.append(title, ul);
    subjectTaskBoards.appendChild(board);
  });
}

function applyFocusState() {
  const status = document.getElementById('focusStatus');
  if (!state.focus || Date.now() > state.focus.endsAt) {
    state.focus = null;
    status.textContent = 'No hay sesión activa.';
    persist();
    return;
  }

  const minsLeft = Math.max(1, Math.ceil((state.focus.endsAt - Date.now()) / 60000));
  status.textContent = `Sesión activa: ${minsLeft} min restantes. Apps bloqueadas: Instagram + TikTok.`;
}

eventForm.addEventListener('submit', (e) => {
  e.preventDefault();
  const time = document.getElementById('eventTime').value;
  const subject = document.getElementById('eventSubject').value.trim();
  const title = document.getElementById('eventTitle').value.trim();

  if (!state.events[state.selectedDate]) state.events[state.selectedDate] = [];
  state.events[state.selectedDate].push({ time, subject, title, done: false });
  persist();
  eventForm.reset();
  renderSelectedDay();
});

taskForm.addEventListener('submit', (e) => {
  e.preventDefault();
  const subject = document.getElementById('taskSubject').value.trim();
  const title = document.getElementById('taskTitle').value.trim();

  if (!state.tasks[subject]) state.tasks[subject] = [];
  state.tasks[subject].push({ title, done: false });
  persist();
  taskForm.reset();
  renderTasks();
});

document.getElementById('prevMonth').addEventListener('click', () => {
  state.now = new Date(state.now.getFullYear(), state.now.getMonth() - 1, 1);
  renderCalendar();
});

document.getElementById('nextMonth').addEventListener('click', () => {
  state.now = new Date(state.now.getFullYear(), state.now.getMonth() + 1, 1);
  renderCalendar();
});

document.getElementById('startFocus').addEventListener('click', () => {
  const mins = Number(document.getElementById('focusMinutes').value || 30);
  state.focus = {
    startsAt: Date.now(),
    endsAt: Date.now() + mins * 60000
  };
  persist();
  applyFocusState();
});

document.getElementById('stopFocus').addEventListener('click', () => {
  state.focus = null;
  persist();
  applyFocusState();
});

function tryOpenBlockedApp() {
  if (state.focus && Date.now() < state.focus.endsAt) {
    blockDialog.showModal();
    return;
  }
  alert('No hay foco activo. Si quieres bloquear apps, inicia una sesión primero.');
}

document.getElementById('openInstagram').addEventListener('click', tryOpenBlockedApp);
document.getElementById('openTikTok').addEventListener('click', tryOpenBlockedApp);
document.getElementById('closeBlockDialog').addEventListener('click', () => blockDialog.close());

setInterval(applyFocusState, 15000);

renderCalendar();
renderSelectedDay();
renderTasks();
applyFocusState();
