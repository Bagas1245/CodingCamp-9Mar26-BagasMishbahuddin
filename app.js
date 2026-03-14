"use strict";

const Storage = {
  keys: {
    theme: "theme",
    username: "username",
    todos: "todos",
    links: "links",
    timerState: "timerState",
  },

  get(key, fallback = null) {
    try {
      const raw = localStorage.getItem(key);
      if (!raw) return fallback;
      return JSON.parse(raw);
    } catch (e) {
      console.error("Storage.get error", e);
      return fallback;
    }
  },

  set(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch (e) {
      console.error("Storage.set error", e);
    }
  },

  remove(key) {
    try {
      localStorage.removeItem(key);
    } catch (e) {
      console.error("Storage.remove error", e);
    }
  },
};

const Toast = {
  container: null,

  ensureContainer() {
    if (this.container) return;
    const el = document.createElement("div");
    el.className = "toast-container";
    document.body.appendChild(el);
    this.container = el;
  },

  show(message, type = "info", timeout = 3000) {
    this.ensureContainer();
    const toast = document.createElement("div");
    toast.className = `toast toast-${type}`;
    toast.textContent = message;
    this.container.appendChild(toast);

    requestAnimationFrame(() => {
      toast.classList.add("toast-visible");
    });

    setTimeout(() => {
      toast.classList.remove("toast-visible");
      setTimeout(() => toast.remove(), 300);
    }, timeout);
  },
};

const SUN_ICON_SVG = `
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor"
       stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
    <circle cx="12" cy="12" r="4"></circle>
    <path d="M12 2v2"></path>
    <path d="M12 20v2"></path>
    <path d="M4.93 4.93l1.41 1.41"></path>
    <path d="M17.66 17.66l1.41 1.41"></path>
    <path d="M2 12h2"></path>
    <path d="M20 12h2"></path>
    <path d="M4.93 19.07l1.41-1.41"></path>
    <path d="M17.66 6.34l1.41-1.41"></path>
  </svg>
`;

const MOON_ICON_SVG = `
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor"
       stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
    <path
      d="M21 12.79A9 9 0 1 1 11.21 3
         7 7 0 0 0 21 12.79z">
    </path>
  </svg>
`;

const ThemeManager = {
  init() {
    const saved = Storage.get(Storage.keys.theme, "light");
    const theme = saved === "dark" ? "dark" : "light";
    this.setTheme(theme);

    const toggleBtn = document.getElementById("themeToggle");
    if (toggleBtn) {
      toggleBtn.addEventListener("click", () => this.toggleTheme());
    }
  },

  setTheme(theme) {
    document.documentElement.setAttribute("data-theme", theme);

    const icon = document.querySelector(".theme-icon");
    if (icon) {
      icon.innerHTML = theme === "dark" ? SUN_ICON_SVG : MOON_ICON_SVG;
    }

    Storage.set(Storage.keys.theme, theme);
  },

  toggleTheme() {
    const current = document.documentElement.getAttribute("data-theme") || "light";
    const next = current === "light" ? "dark" : "light";
    this.setTheme(next);
    Toast.show(`Switched to ${next} theme`, "info", 1800);
  },
};

const ClockGreeting = {
  intervalId: null,

  init() {
    const nameInput = document.getElementById("userNameInput");
    const saveBtn = document.getElementById("saveNameBtn");
    const savedName = Storage.get(Storage.keys.username, "");

    if (nameInput) nameInput.value = savedName || "";

    if (saveBtn) {
      saveBtn.addEventListener("click", () => {
        const value = (nameInput?.value || "").trim();
        Storage.set(Storage.keys.username, value);
        this.updateTimeAndGreeting();
        Toast.show("Name saved", "success", 1500);
      });
    }

    this.updateTimeAndGreeting();
    this.intervalId = setInterval(() => this.updateTimeAndGreeting(), 1000);
  },

  updateTimeAndGreeting() {
    const now = new Date();
    const timeEl = document.getElementById("timeDisplay");
    const dateEl = document.getElementById("dateDisplay");
    const greetEl = document.getElementById("greetingText");

    if (timeEl) timeEl.textContent = this.formatTime(now);
    if (dateEl) dateEl.textContent = this.formatDate(now);

    if (greetEl) {
      const hour = now.getHours();
      let greeting = "Hello";
      if (hour < 12) greeting = "Good Morning";
      else if (hour < 18) greeting = "Good Afternoon";
      else greeting = "Good Evening";

      const name = Storage.get(Storage.keys.username, "");
      greetEl.textContent = name ? `${greeting}, ${name}` : greeting;
    }
  },

  formatTime(date) {
    const h = String(date.getHours()).padStart(2, "0");
    const m = String(date.getMinutes()).padStart(2, "0");
    const s = String(date.getSeconds()).padStart(2, "0");
    return `${h}:${m}:${s}`;
  },

  formatDate(date) {
    const options = {
      weekday: "long",
      year: "numeric",
      month: "long",
      day: "numeric",
    };
    return date.toLocaleDateString(undefined, options);
  },
};

const FocusTimer = {
  duration: 25 * 60,
  remaining: 25 * 60,
  intervalId: null,
  isRunning: false,

  init() {
    this.loadState();
    this.updateUI();

    const startBtn = document.getElementById("startTimerBtn");
    const stopBtn = document.getElementById("stopTimerBtn");
    const resetBtn = document.getElementById("resetTimerBtn");

    startBtn?.addEventListener("click", () => this.start());
    stopBtn?.addEventListener("click", () => this.stop());
    resetBtn?.addEventListener("click", () => this.reset());
  },

  start() {
    if (this.isRunning) return;
    this.isRunning = true;
    this.saveState();
    this.intervalId = setInterval(() => this.tick(), 1000);
  },

  stop() {
    this.isRunning = false;
    if (this.intervalId) clearInterval(this.intervalId);
    this.intervalId = null;
    this.saveState();
  },

  reset() {
    this.stop();
    this.remaining = this.duration;
    this.updateUI();
    this.saveState();
  },

  tick() {
    if (!this.isRunning) return;
    this.remaining -= 1;

    if (this.remaining <= 0) {
      this.remaining = 0;
      this.stop();
      this.updateUI();
      this.saveState();
      Toast.show("Focus session complete!", "success", 3000);
      return;
    }

    this.updateUI();
    this.saveState();
  },

  updateUI() {
    const display = document.getElementById("timerDisplay");
    const bar = document.getElementById("timerProgressBar");

    const m = Math.floor(this.remaining / 60)
      .toString()
      .padStart(2, "0");
    const s = (this.remaining % 60).toString().padStart(2, "0");

    if (display) display.textContent = `${m}:${s}`;

    if (bar) {
      const percent = (this.remaining / this.duration) * 100;
      bar.style.width = `${percent}%`;
    }
  },

  saveState() {
    Storage.set(Storage.keys.timerState, {
      remaining: this.remaining,
      isRunning: this.isRunning,
      timestamp: Date.now(),
    });
  },

  loadState() {
    const state = Storage.get(Storage.keys.timerState, null);
    if (!state) return;

    const { remaining, isRunning, timestamp } = state;
    const elapsedSeconds = Math.floor((Date.now() - (timestamp || 0)) / 1000);

    let newRemaining = remaining - (isRunning ? elapsedSeconds : 0);
    if (newRemaining <= 0) {
      this.remaining = this.duration;
      this.isRunning = false;
      Storage.remove(Storage.keys.timerState);
      return;
    }

    this.remaining = newRemaining;
    this.isRunning = false;
  },
};

const TodoList = {
  items: [],
  sortMode: "newest",

  init() {
    this.items = Storage.get(Storage.keys.todos, []);

    const addBtn = document.getElementById("addTodoBtn");
    const input = document.getElementById("todoInput");
    const sortSelect = document.getElementById("sortSelect");

    addBtn?.addEventListener("click", () => this.addTodo());
    input?.addEventListener("keydown", (e) => {
      if (e.key === "Enter") this.addTodo();
    });

    sortSelect?.addEventListener("change", (e) => {
      this.sortMode = e.target.value;
      this.render();
    });

    this.render();
  },

  createId() {
    return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  },

  addTodo() {
    const input = document.getElementById("todoInput");
    if (!input) return;
    const text = input.value.trim();
    if (!text) {
      Toast.show("Task cannot be empty", "error", 1800);
      return;
    }

    this.items.push({
      id: this.createId(),
      text,
      completed: false,
      createdAt: Date.now(),
    });

    input.value = "";
    Storage.set(Storage.keys.todos, this.items);
    this.render();
    Toast.show("Task added", "success", 1500);
  },

  toggleTodo(id) {
    this.items = this.items.map((item) =>
      item.id === id ? { ...item, completed: !item.completed } : item
    );
    Storage.set(Storage.keys.todos, this.items);
    this.render();
  },

  deleteTodo(id) {
    this.items = this.items.filter((item) => item.id !== id);
    Storage.set(Storage.keys.todos, this.items);
    this.render();
    Toast.show("Task deleted", "info", 1500);
  },

  getSortedItems() {
    const items = [...this.items];
    switch (this.sortMode) {
      case "oldest":
        return items.sort((a, b) => a.createdAt - b.createdAt);
      case "alphabetical":
        return items.sort((a, b) => a.text.localeCompare(b.text));
      case "completed":
        return items.sort((a, b) => Number(a.completed) - Number(b.completed));
      case "newest":
      default:
        return items.sort((a, b) => b.createdAt - a.createdAt);
    }
  },

  render() {
    const listEl = document.getElementById("todoList");
    if (!listEl) return;

    const items = this.getSortedItems();
    listEl.innerHTML = "";

    items.forEach((item) => {
      const li = document.createElement("li");
      li.className = "todoitem";

      const checkbox = document.createElement("input");
      checkbox.type = "checkbox";
      checkbox.className = "todocheckbox";
      checkbox.checked = item.completed;
      checkbox.addEventListener("change", () => this.toggleTodo(item.id));

      const textSpan = document.createElement("span");
      textSpan.className = "todotext";
      textSpan.textContent = item.text;
      if (item.completed) textSpan.classList.add("todotext-completed");

      const delBtn = document.createElement("button");
      delBtn.className = "todo-delete";
      delBtn.type = "button";
      delBtn.textContent = "✕";
      delBtn.addEventListener("click", () => this.deleteTodo(item.id));

      li.appendChild(checkbox);
      li.appendChild(textSpan);
      li.appendChild(delBtn);

      listEl.appendChild(li);
    });

    this.updateCounts();
  },

  updateCounts() {
    const countEl = document.getElementById("taskCount");
    if (!countEl) return;
    const total = this.items.length;
    const active = this.items.filter((i) => !i.completed).length;
    countEl.textContent = `${active} active · ${total} total`;
  },
};

const QuickLinks = {
  items: [],

  init() {
    this.items = Storage.get(Storage.keys.links, []);

    const addBtn = document.getElementById("addLinkBtn");
    const nameInput = document.getElementById("linkNameInput");
    const urlInput = document.getElementById("linkUrlInput");

    addBtn?.addEventListener("click", () => this.addLink());

    nameInput?.addEventListener("keydown", (e) => {
      if (e.key === "Enter") this.addLink();
    });

    urlInput?.addEventListener("keydown", (e) => {
      if (e.key === "Enter") this.addLink();
    });

    this.render();
  },

  createId() {
    return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  },

  normalizeUrl(url) {
    if (!/^https?:\/\//i.test(url)) {
      return "https://" + url;
    }
    return url;
  },

  addLink() {
    const nameInput = document.getElementById("linkNameInput");
    const urlInput = document.getElementById("linkUrlInput");
    if (!nameInput || !urlInput) return;

    const name = nameInput.value.trim();
    const urlRaw = urlInput.value.trim();

    if (!name || !urlRaw) {
      Toast.show("Name and URL are required", "error", 2000);
      return;
    }

    const url = this.normalizeUrl(urlRaw);

    this.items.push({
      id: this.createId(),
      name,
      url,
    });

    nameInput.value = "";
    urlInput.value = "";

    Storage.set(Storage.keys.links, this.items);
    this.render();
    Toast.show("Link added", "success", 1500);
  },

  deleteLink(id) {
    this.items = this.items.filter((item) => item.id !== id);
    Storage.set(Storage.keys.links, this.items);
    this.render();
    Toast.show("Link deleted", "info", 1500);
  },

  render() {
    const container = document.getElementById("linksContainer");
    if (!container) return;

    container.innerHTML = "";

    this.items.forEach((item) => {
      const pill = document.createElement("div");
      pill.className = "linkitem";

      const a = document.createElement("a");
      a.href = item.url;
      a.target = "_blank";
      a.rel = "noopener noreferrer";
      a.textContent = item.name;

      const delBtn = document.createElement("button");
      delBtn.type = "button";
      delBtn.className = "linkdelete";
      delBtn.textContent = "✕";
      delBtn.addEventListener("click", () => this.deleteLink(item.id));

      pill.appendChild(a);
      pill.appendChild(delBtn);

      container.appendChild(pill);
    });
  },
};

const App = {
  init() {
    ThemeManager.init();
    ClockGreeting.init();
    FocusTimer.init();
    TodoList.init();
    QuickLinks.init();
  },
};

document.addEventListener("DOMContentLoaded", () => {
  App.init();
});