const STORAGE_KEY = "task-manager-tasks";

const addForm = document.getElementById("add-form");
const taskInput = document.getElementById("task-input");
const taskDateInput = document.getElementById("task-date");
const taskList = document.getElementById("task-list");
const taskCount = document.getElementById("task-count");
const emptyState = document.getElementById("empty-state");
const clearCompletedBtn = document.getElementById("clear-completed");
const filterButtons = document.querySelectorAll(".filter-btn");
const calendarGrid = document.getElementById("calendar-grid");
const calendarTitle = document.getElementById("cal-title");
const calPrevBtn = document.getElementById("cal-prev");
const calNextBtn = document.getElementById("cal-next");
const calTodayBtn = document.getElementById("cal-today");
const calClearBtn = document.getElementById("cal-clear");
const voiceBtn = document.getElementById("voice-btn");
const voiceStatus = document.getElementById("voice-status");

let tasks = loadTasks();
let filter = "all";
let selectedDate = null;
let viewYear = new Date().getFullYear();
let viewMonth = new Date().getMonth();

function loadTasks() {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    const parsed = stored ? JSON.parse(stored) : [];
    return parsed.map((task) => ({ dueDate: null, ...task }));
  } catch {
    return [];
  }
}

function saveTasks() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
}

function createId() {
  return crypto.randomUUID();
}

function toDateKey(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function parseDateKey(key) {
  const [y, m, d] = key.split("-").map(Number);
  return new Date(y, m - 1, d);
}

function formatDisplayDate(key) {
  return parseDateKey(key).toLocaleDateString(undefined, {
    weekday: "short",
    month: "short",
    day: "numeric",
  });
}

function isOverdue(task) {
  return !task.completed && task.dueDate && task.dueDate < toDateKey(new Date());
}

function getTasksForDate(key) {
  return tasks.filter((t) => t.dueDate === key);
}

function getVisibleTasks() {
  let visible = tasks;

  if (filter === "active") visible = visible.filter((t) => !t.completed);
  if (filter === "completed") visible = visible.filter((t) => t.completed);
  if (selectedDate) visible = visible.filter((t) => t.dueDate === selectedDate);

  return visible;
}

function renderCalendar() {
  const todayKey = toDateKey(new Date());
  calendarTitle.textContent = new Date(viewYear, viewMonth).toLocaleDateString(undefined, {
    month: "long",
    year: "numeric",
  });

  calendarGrid.innerHTML = "";
  const firstDay = new Date(viewYear, viewMonth, 1).getDay();
  const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();

  for (let i = 0; i < firstDay; i++) {
    const pad = document.createElement("button");
    pad.type = "button";
    pad.disabled = true;
    pad.className = "cal-day";
    calendarGrid.appendChild(pad);
  }

  for (let day = 1; day <= daysInMonth; day++) {
    const date = new Date(viewYear, viewMonth, day);
    const key = toDateKey(date);
    const dayTasks = getTasksForDate(key);
    const activeCount = dayTasks.filter((t) => !t.completed).length;
    const doneCount = dayTasks.filter((t) => t.completed).length;

    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "cal-day";
    btn.dataset.date = key;
    btn.setAttribute("role", "gridcell");
    btn.setAttribute("aria-label", `${date.toLocaleDateString(undefined, { month: "long", day: "numeric" })}, ${dayTasks.length} tasks`);

    if (key === todayKey) btn.classList.add("today");
    if (key === selectedDate) btn.classList.add("selected");

    btn.textContent = String(day);

    if (dayTasks.length > 0) {
      const dots = document.createElement("span");
      dots.className = "cal-dots";
      dots.setAttribute("aria-hidden", "true");

      if (activeCount > 0) {
        const dot = document.createElement("span");
        dot.className = "cal-dot";
        dots.appendChild(dot);
      }
      if (doneCount > 0) {
        const dot = document.createElement("span");
        dot.className = "cal-dot done";
        dots.appendChild(dot);
      }

      btn.appendChild(dots);
    }

    btn.addEventListener("click", () => selectDate(key));
    calendarGrid.appendChild(btn);
  }

  calClearBtn.hidden = !selectedDate;
  taskDateInput.value = selectedDate || "";
}

function selectDate(key) {
  selectedDate = key;
  const parsed = parseDateKey(key);
  viewYear = parsed.getFullYear();
  viewMonth = parsed.getMonth();
  render();
}

function clearDateFilter() {
  selectedDate = null;
  taskDateInput.value = "";
  render();
}

function render() {
  const visible = getVisibleTasks();
  const activeCount = tasks.filter((t) => !t.completed).length;
  const hasCompleted = tasks.some((t) => t.completed);

  taskList.innerHTML = "";

  visible.forEach((task) => {
    const li = document.createElement("li");
    li.className = `task-item${task.completed ? " completed" : ""}`;
    li.dataset.id = task.id;

    const checkbox = document.createElement("input");
    checkbox.type = "checkbox";
    checkbox.className = "task-check";
    checkbox.checked = task.completed;
    checkbox.setAttribute("aria-label", `Mark "${task.text}" as ${task.completed ? "incomplete" : "complete"}`);

    const meta = document.createElement("div");
    meta.className = "task-meta";

    const span = document.createElement("span");
    span.className = "task-text";
    span.textContent = task.text;

    meta.appendChild(span);

    if (task.dueDate) {
      const due = document.createElement("span");
      due.className = `task-due${isOverdue(task) ? " overdue" : ""}`;
      due.textContent = formatDisplayDate(task.dueDate);
      meta.appendChild(due);
    }

    const deleteBtn = document.createElement("button");
    deleteBtn.type = "button";
    deleteBtn.className = "task-delete";
    deleteBtn.setAttribute("aria-label", `Delete "${task.text}"`);
    deleteBtn.innerHTML = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"></path><path d="M10 11v6"></path><path d="M14 11v6"></path><path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"></path></svg>`;

    checkbox.addEventListener("change", () => toggleTask(task.id));
    deleteBtn.addEventListener("click", () => deleteTask(task.id));

    li.append(checkbox, meta, deleteBtn);
    taskList.appendChild(li);
  });

  const isEmpty = tasks.length === 0;
  const noMatches = !isEmpty && visible.length === 0;

  emptyState.hidden = !isEmpty && !noMatches;
  taskList.hidden = visible.length === 0;

  if (isEmpty) {
    emptyState.querySelector(".empty-title").textContent = "No tasks yet";
    emptyState.querySelector(".empty-hint").textContent = "Add your first task above to get started.";
  } else if (noMatches) {
    if (selectedDate) {
      emptyState.querySelector(".empty-title").textContent = "No tasks on this date";
      emptyState.querySelector(".empty-hint").textContent = `Nothing scheduled for ${formatDisplayDate(selectedDate)}.`;
    } else if (filter === "completed") {
      emptyState.querySelector(".empty-title").textContent = "Nothing here";
      emptyState.querySelector(".empty-hint").textContent = "No completed tasks yet.";
    } else {
      emptyState.querySelector(".empty-title").textContent = "Nothing here";
      emptyState.querySelector(".empty-hint").textContent = "All tasks are done!";
    }
  }

  taskCount.textContent = `${activeCount} task${activeCount === 1 ? "" : "s"} left`;
  clearCompletedBtn.hidden = !hasCompleted;
  renderCalendar();
}

function addTask(text, dueDate) {
  const trimmed = text.trim();
  if (!trimmed) return;

  tasks.unshift({
    id: createId(),
    text: trimmed,
    completed: false,
    dueDate: dueDate || null,
  });
  saveTasks();
  render();
}

function toggleTask(id) {
  const task = tasks.find((t) => t.id === id);
  if (!task) return;
  task.completed = !task.completed;
  saveTasks();
  render();
}

function deleteTask(id) {
  tasks = tasks.filter((t) => t.id !== id);
  saveTasks();
  render();
}

function setFilter(next) {
  filter = next;
  filterButtons.forEach((btn) => {
    const isActive = btn.dataset.filter === next;
    btn.classList.toggle("active", isActive);
    btn.setAttribute("aria-selected", String(isActive));
  });
  render();
}

addForm.addEventListener("submit", (e) => {
  e.preventDefault();
  const dueDate = taskDateInput.value || selectedDate || null;
  addTask(taskInput.value, dueDate);
  taskInput.value = "";
  taskInput.focus();
});

taskDateInput.addEventListener("change", () => {
  if (taskDateInput.value) selectDate(taskDateInput.value);
});

filterButtons.forEach((btn) => {
  btn.addEventListener("click", () => setFilter(btn.dataset.filter));
});

clearCompletedBtn.addEventListener("click", () => {
  tasks = tasks.filter((t) => !t.completed);
  saveTasks();
  render();
});

calPrevBtn.addEventListener("click", () => {
  viewMonth -= 1;
  if (viewMonth < 0) {
    viewMonth = 11;
    viewYear -= 1;
  }
  renderCalendar();
});

calNextBtn.addEventListener("click", () => {
  viewMonth += 1;
  if (viewMonth > 11) {
    viewMonth = 0;
    viewYear += 1;
  }
  renderCalendar();
});

calTodayBtn.addEventListener("click", () => {
  const today = new Date();
  viewYear = today.getFullYear();
  viewMonth = today.getMonth();
  selectDate(toDateKey(today));
});

calClearBtn.addEventListener("click", clearDateFilter);

function setVoiceStatus(message) {
  if (!message) {
    voiceStatus.hidden = true;
    voiceStatus.textContent = "";
    return;
  }
  voiceStatus.hidden = false;
  voiceStatus.textContent = message;
}

function initVoiceInput() {
  const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;

  if (!SpeechRecognition) {
    voiceBtn.disabled = true;
    voiceBtn.title = "Speech recognition is not supported in this browser";
    return;
  }

  const recognition = new SpeechRecognition();
  recognition.lang = navigator.language || "en-US";
  recognition.interimResults = true;
  recognition.maxAlternatives = 1;
  recognition.continuous = false;

  let listening = false;
  let preListenText = "";
  let finalTranscript = "";

  voiceBtn.addEventListener("click", () => {
    if (listening) {
      recognition.stop();
      return;
    }
    try {
      recognition.start();
    } catch {
      setVoiceStatus("Microphone is already active.");
    }
  });

  recognition.onstart = () => {
    listening = true;
    preListenText = taskInput.value.trim();
    finalTranscript = "";
    voiceBtn.classList.add("listening");
    voiceBtn.setAttribute("aria-label", "Stop listening");
    setVoiceStatus("Listening… speak your task");
    taskInput.focus();
  };

  recognition.onresult = (event) => {
    let interim = "";
    for (let i = event.resultIndex; i < event.results.length; i++) {
      const text = event.results[i][0].transcript;
      if (event.results[i].isFinal) {
        finalTranscript += text;
      } else {
        interim += text;
      }
    }

    const combined = [preListenText, finalTranscript, interim]
      .filter(Boolean)
      .join(" ")
      .trim();
    taskInput.value = combined.slice(0, 200);
  };

  recognition.onend = () => {
    listening = false;
    voiceBtn.classList.remove("listening");
    voiceBtn.setAttribute("aria-label", "Dictate task");
    setVoiceStatus("");

    if (taskInput.value.trim()) {
      taskInput.focus();
    }
  };

  recognition.onerror = (event) => {
    const messages = {
      "not-allowed": "Microphone access denied. Allow mic permission and try again.",
      "no-speech": "No speech detected. Tap the mic and try again.",
      network: "Network error. Speech recognition needs an internet connection.",
      aborted: "",
    };
    setVoiceStatus(messages[event.error] || "Could not recognize speech.");
  };
}

initVoiceInput();

render();
taskInput.focus();
