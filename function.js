const dateDisplay = document.getElementById("date-display");
const taskForm = document.getElementById("task-form");
const taskInput = document.getElementById("task-input");
const taskTime = document.getElementById("task-time");
const taskList = document.getElementById("task-list");

const STORAGE_KEY = "todoTasks";
const reminderTimers = new Map();
let tasks = [];

const dateOptions = { weekday: "long", month: "short", day: "numeric" };

function updateDateDisplay() {
  dateDisplay.innerText = new Date().toLocaleDateString("en-US", dateOptions);
}

function escapeHtml(value) {
  const element = document.createElement("div");
  element.textContent = value;
  return element.innerHTML;
}

function loadTasks() {
  const saved = localStorage.getItem(STORAGE_KEY);
  if (!saved) return;

  try {
    tasks = JSON.parse(saved);
    if (!Array.isArray(tasks)) {
      tasks = [];
      return;
    }
  } catch {
    tasks = [];
  }

  tasks.forEach((task) => {
    if (!task.completed && task.time) {
      scheduleReminder(task);
    }
  });
}

function saveTasks() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
}

function renderTasks() {
  taskList.innerHTML = "";
  if (tasks.length === 0) {
    taskList.innerHTML =
      '<li class="empty-state">No tasks yet. Add one above.</li>';
    return;
  }

  tasks.forEach((task) => {
    taskList.appendChild(createTaskElement(task));
  });
}

function createTaskElement(task) {
  const li = document.createElement("li");
  li.dataset.id = task.id;
  if (task.completed) li.classList.add("completed");

  const checked = task.completed ? "✓" : "";
  const timeText = task.time
    ? ` - ${escapeHtml(formatTime12h(task.time))}`
    : "";

  li.innerHTML = `
    <div class="task-actions">
      <button class="check-btn" aria-label="${task.completed ? "Mark task incomplete" : "Mark task complete"}">${checked}</button>
      <span class="task-text">${escapeHtml(task.text)}${timeText}</span>
    </div>
    <button class="delete-btn" aria-label="Delete task">✕</button>
  `;

  return li;
}

function getTimeDifference(timeStr) {
  const [hours, minutes] = timeStr.split(":");
  const now = new Date();
  const reminderTime = new Date(now);
  reminderTime.setHours(Number(hours), Number(minutes), 0, 0);

  if (reminderTime <= now) {
    reminderTime.setDate(reminderTime.getDate() + 1);
  }

  return reminderTime - now;
}

function formatTime12h(timeStr) {
  const [hours, minutes] = timeStr.split(":");
  const hour = Number(hours);
  const minute = Number(minutes);
  const period = hour >= 12 ? "PM" : "AM";
  const displayHour = hour % 12 === 0 ? 12 : hour % 12;
  return `${displayHour}:${minute.toString().padStart(2, "0")} ${period}`;
}

function scheduleReminder(task) {
  if (!task.time || task.completed) return;

  clearReminder(task.id);

  const delay = getTimeDifference(task.time);
  const timerId = setTimeout(() => {
    showReminder(task.text);
    reminderTimers.delete(task.id);
  }, delay);

  reminderTimers.set(task.id, timerId);
}

function clearReminder(taskId) {
  const timer = reminderTimers.get(taskId);
  if (timer) {
    clearTimeout(timer);
    reminderTimers.delete(taskId);
  }
}

function requestNotificationPermission() {
  if (!("Notification" in window)) return;
  if (Notification.permission === "default") {
    Notification.requestPermission();
  }
}

function showReminder(taskText) {
  if ("Notification" in window && Notification.permission === "granted") {
    new Notification("Task Reminder ⏰", {
      body: `Don't forget to: ${taskText}`,
    });
  } else {
    alert(`Reminder: ${taskText}`);
  }
}

function addTask(event) {
  event.preventDefault();

  const text = taskInput.value.trim();
  const time = taskTime.value;

  if (text === "") {
    taskInput.focus();
    return;
  }

  const task = {
    id: crypto.randomUUID(),
    text,
    time,
    completed: false,
  };

  tasks.unshift(task);
  saveTasks();
  renderTasks();
  taskInput.value = "";
  taskTime.value = "";
  taskInput.focus();

  if (time) {
    scheduleReminder(task);
  }
}

function toggleTaskComplete(taskId) {
  const task = tasks.find((item) => item.id === taskId);
  if (!task) return;

  task.completed = !task.completed;
  if (task.completed) {
    clearReminder(taskId);
    triggerReward();
  } else if (task.time) {
    scheduleReminder(task);
  }

  saveTasks();
  renderTasks();
}

function deleteTask(taskId) {
  const index = tasks.findIndex((item) => item.id === taskId);
  if (index === -1) return;

  const taskItem = taskList.querySelector(`li[data-id="${taskId}"]`);
  if (taskItem) {
    taskItem.style.transform = "translateX(30px)";
    taskItem.style.opacity = "0";
    setTimeout(() => {
      tasks.splice(index, 1);
      clearReminder(taskId);
      saveTasks();
      renderTasks();
    }, 180);
  } else {
    tasks.splice(index, 1);
    clearReminder(taskId);
    saveTasks();
    renderTasks();
  }
}

function triggerReward() {
  createConfetti();
  console.log("Task Completed! Great job!");
}

function createConfetti() {
  console.log("🎉 Confetti!");
}

taskForm.addEventListener("submit", addTask);

taskList.addEventListener("click", (event) => {
  const button = event.target.closest("button");
  if (!button) return;

  const item = button.closest("li");
  if (!item) return;

  const taskId = item.dataset.id;
  if (button.classList.contains("check-btn")) {
    toggleTaskComplete(taskId);
  }

  if (button.classList.contains("delete-btn")) {
    deleteTask(taskId);
  }
});

function init() {
  updateDateDisplay();
  requestNotificationPermission();
  loadTasks();
  renderTasks();
}

init();
