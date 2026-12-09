(() => {
  "use strict";

  const STORAGE_KEYS = {
    todos: "cozyDesk.todos.v1",
    notes: "cozyDesk.notes.v1",
    stats: "cozyDesk.stats.v1",
  };

  const DISK_API_URL = "http://127.0.0.1:47821/api/state";

  const NOTE_COLORS = ["peach", "sage", "butter", "lavender", "blush"];

  const DAYS_ID = [
    "Minggu",
    "Senin",
    "Selasa",
    "Rabu",
    "Kamis",
    "Jumat",
    "Sabtu",
  ];

  const MONTHS_ID = [
    "Januari",
    "Februari",
    "Maret",
    "April",
    "Mei",
    "Juni",
    "Juli",
    "Agustus",
    "September",
    "Oktober",
    "November",
    "Desember",
  ];

  // DOM References
  const clockTimeEl = document.getElementById("clockTime");
  const clockDayEl = document.getElementById("clockDay");
  const clockDateEl = document.getElementById("clockDate");
  const secondsEl = document.getElementById("secondsDisplay");
  const greetingEl = document.getElementById("greetingText");

  const progressPercentEl = document.getElementById("progressPercent");
  const progressFractionEl = document.getElementById("progressFraction");
  const progressCaptionEl = document.getElementById("progressCaption");
  const progressBarFillEl = document.getElementById("progressBarFill");
  const progressBarTrackEl = document.getElementById("progressBarTrack");
  const doneTodayBadgeEl = document.getElementById("doneTodayBadge");
  const streakCountEl = document.getElementById("streakCount");

  const todoForm = document.getElementById("todoForm");
  const todoInput = document.getElementById("todoInput");
  const todoListEl = document.getElementById("todoList");
  const todoEmptyEl = document.getElementById("todoEmpty");
  const todoEmptyTextEl = document.getElementById("todoEmptyText");
  const todoActiveCountEl = document.getElementById("todoActiveCount");
  const clearDoneBtn = document.getElementById("clearDoneBtn");
  const saveStatusEl = document.getElementById("saveStatus");
  const saveStatusTextEl = document.getElementById("saveStatusText");
  const filterBtns = Array.from(document.querySelectorAll(".filter-btn"));

  const colorPickerEl = document.getElementById("colorPicker");
  const addStickyBtn = document.getElementById("addStickyBtn");
  const stickyCanvasEl = document.getElementById("stickyCanvas");

  // Utilities
  function todayKey(date = new Date()) {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, "0");
    const d = String(date.getDate()).padStart(2, "0");
    return `${y}-${m}-${d}`;
  }

  function prevDateKey(key) {
    const [y, m, d] = key.split("-").map(Number);
    const dt = new Date(y, m - 1, d);
    dt.setDate(dt.getDate() - 1);
    return todayKey(dt);
  }

  function safeRead(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch {
      return fallback;
    }
  }

  function safeWrite(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch {
      // Ignore storage quota errors in restricted webviews
    }
  }

  function uid(prefix) {
    return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
  }

  // ==========================================================
  // Lively Wallpaper (WebView2) Duplicate Keystroke & Paste Guard
  // Filters synthetic double keystrokes (<65ms) AND double paste
  // (<150ms) from Lively's keyboard hook while keeping normal
  // double letters, intentional repeated pastes, and held
  // key-repeat (e.repeat === true) intact.
  // ==========================================================
  const LIVELY_DEDUP_MS = 65;
  const LIVELY_PASTE_DEDUP_MS = 150;
  const DEDUP_INPUT_TYPES = new Set([
    "insertText",
    "deleteContentBackward",
    "deleteContentForward",
    "insertLineBreak",
    "insertFromPaste",
  ]);

  function attachLivelyInputGuard(el) {
    if (!el || el.dataset.livelyGuardAttached === "1") return;
    el.dataset.livelyGuardAttached = "1";

    let isKeyRepeating = false;
    let lastAccepted = null;
    let lastPasteKeyTime = 0;
    let lastPasteEvent = null;
    let pendingRollback = null;

    el.addEventListener("keydown", (e) => {
      isKeyRepeating = Boolean(e.repeat);

      // Guard duplicate Ctrl+V / Shift+Insert keydowns from Lively hook
      const isPasteShortcut =
        ((e.ctrlKey || e.metaKey) && !e.altKey && e.key.toLowerCase() === "v") ||
        (e.shiftKey && !e.ctrlKey && !e.altKey && e.key === "Insert");

      if (isPasteShortcut && !e.repeat) {
        const now = performance.now();
        if (lastPasteKeyTime && now - lastPasteKeyTime < LIVELY_PASTE_DEDUP_MS) {
          lastPasteKeyTime = 0;
          e.preventDefault();
          e.stopImmediatePropagation();
          return;
        }
        lastPasteKeyTime = now;
      }
    });

    el.addEventListener("keyup", () => {
      isKeyRepeating = false;
    });

    el.addEventListener("blur", () => {
      isKeyRepeating = false;
      lastAccepted = null;
      lastPasteKeyTime = 0;
      lastPasteEvent = null;
      pendingRollback = null;
    });

    // Guard duplicate paste events fired back-to-back by Lively WebView2
    el.addEventListener("paste", (e) => {
      const now = performance.now();
      const clipText = e.clipboardData ? e.clipboardData.getData("text/plain") : "";
      if (
        lastPasteEvent &&
        lastPasteEvent.text === clipText &&
        now - lastPasteEvent.time < LIVELY_PASTE_DEDUP_MS
      ) {
        lastPasteEvent = null;
        e.preventDefault();
        e.stopImmediatePropagation();
        return;
      }
      lastPasteEvent = { text: clipText, time: now };
    });

    el.addEventListener("beforeinput", (e) => {
      if (e.isComposing || isKeyRepeating) {
        lastAccepted = null;
        return;
      }

      if (!DEDUP_INPUT_TYPES.has(e.inputType)) {
        lastAccepted = null;
        return;
      }

      const isPaste = e.inputType === "insertFromPaste";

      // For insertText, only dedupe single-character keystrokes
      if (e.inputType === "insertText" && (typeof e.data !== "string" || e.data.length !== 1)) {
        lastAccepted = null;
        return;
      }

      const now = performance.now();
      const windowMs = isPaste ? LIVELY_PASTE_DEDUP_MS : LIVELY_DEDUP_MS;
      let dataKey = "";
      if (e.inputType === "insertText") {
        dataKey = e.data;
      } else if (isPaste) {
        dataKey =
          typeof e.data === "string"
            ? e.data
            : e.dataTransfer
              ? e.dataTransfer.getData("text/plain")
              : "";
      }

      if (
        lastAccepted &&
        lastAccepted.type === e.inputType &&
        lastAccepted.data === dataKey &&
        now - lastAccepted.time < windowMs
      ) {
        // Consume this duplicate of the pair so a real next press is never chained
        lastAccepted = null;
        if (e.cancelable) {
          e.preventDefault();
        } else {
          pendingRollback = {
            value: el.value,
            start: el.selectionStart,
            end: el.selectionEnd,
          };
        }
        return;
      }

      lastAccepted = {
        type: e.inputType,
        data: dataKey,
        time: now,
      };
    });

    // Fallback in case WebView2 dispatches a non-cancelable duplicate beforeinput
    el.addEventListener("input", () => {
      if (!pendingRollback) return;
      const snap = pendingRollback;
      pendingRollback = null;
      el.value = snap.value;
      if (typeof snap.start === "number" && typeof snap.end === "number") {
        try {
          el.setSelectionRange(snap.start, snap.end);
        } catch {
          // Ignore if element does not support selection range
        }
      }
    });
  }

  // ==========================================================
  // State + Persistent Disk Sync (C:\Users\<user>\RetroDesk\data.json)
  // ==========================================================
  let currentFilter = "all";
  let selectedNoteColor = "peach";
  let topZIndex = 10;

  let diskConnected = false;
  let diskHydrated = false;
  let pendingNewTodosBeforeHydrate = [];
  let pendingNewNotesBeforeHydrate = [];
  let isStarterSeedState = false;
  let diskSaveTimer = null;
  let diskRetryTimer = null;
  let diskRetryAttempts = 0;

  function setSaveStatus(mode, text) {
    if (!saveStatusEl || !saveStatusTextEl) return;
    saveStatusEl.classList.toggle("is-synced", mode === "synced");
    saveStatusEl.classList.toggle("is-offline", mode === "offline");
    saveStatusTextEl.textContent = text;
  }

  function buildPayloadString(asStarterSeed = false) {
    return JSON.stringify({
      todos,
      notes,
      stats,
      isStarterSeed: asStarterSeed,
    });
  }

  async function pushStateToDisk(asStarterSeed = false) {
    if (!diskHydrated) return;
    try {
      const res = await fetch(DISK_API_URL, {
        method: "POST",
        headers: { "Content-Type": "text/plain;charset=UTF-8" },
        body: buildPayloadString(asStarterSeed),
        keepalive: true,
        cache: "no-store",
      });
      if (res.ok) {
        diskConnected = true;
        if (!asStarterSeed) isStarterSeedState = false;
        setSaveStatus("synced", "Tersimpan di laptop");
      }
    } catch {
      diskConnected = false;
      setSaveStatus("offline", "Cache browser (disk offline)");
      scheduleDiskReconnect();
    }
  }

  function scheduleDiskSave(immediate = false) {
    isStarterSeedState = false;
    if (diskSaveTimer) {
      clearTimeout(diskSaveTimer);
      diskSaveTimer = null;
    }
    if (immediate) {
      if (diskHydrated) {
        pushStateToDisk(false);
      } else {
        hydrateFromDisk();
      }
      return;
    }
    diskSaveTimer = setTimeout(() => {
      diskSaveTimer = null;
      if (diskHydrated) {
        pushStateToDisk(false);
      } else {
        hydrateFromDisk();
      }
    }, 220);
  }

  function flushStateWithBeacon() {
    if (!diskHydrated || isStarterSeedState) return;
    if (diskSaveTimer) {
      clearTimeout(diskSaveTimer);
      diskSaveTimer = null;
    }
    try {
      if (navigator.sendBeacon) {
        const blob = new Blob([buildPayloadString(false)], {
          type: "text/plain;charset=UTF-8",
        });
        navigator.sendBeacon(DISK_API_URL, blob);
      }
    } catch {
      // Ignore unload beacon errors
    }
  }

  function scheduleDiskReconnect() {
    if (diskRetryTimer) return;
    const delay = diskRetryAttempts < 40 ? 1500 : 10000;
    diskRetryTimer = setTimeout(() => {
      diskRetryTimer = null;
      hydrateFromDisk();
    }, delay);
  }

  async function hydrateFromDisk() {
    try {
      const res = await fetch(DISK_API_URL, {
        method: "GET",
        cache: "no-store",
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();

      diskConnected = true;
      diskRetryAttempts = 0;

      const hasSavedDiskState = Boolean(data && data.initialized);

      if (hasSavedDiskState) {
        const diskTodos = Array.isArray(data.todos) ? data.todos : [];
        const diskNotes = Array.isArray(data.notes) ? data.notes : [];
        const diskStats =
          data.stats && typeof data.stats === "object" && typeof data.stats.completedDates === "object"
            ? data.stats
            : { completedDates: {} };

        // Preserve any items added by the user during the brief window before disk hydration finished
        const existingTodoIds = new Set(diskTodos.map((t) => t.id));
        const mergedNewTodos = pendingNewTodosBeforeHydrate.filter((t) => !existingTodoIds.has(t.id));
        todos = [...mergedNewTodos, ...diskTodos];

        const existingNoteIds = new Set(diskNotes.map((n) => n.id));
        const mergedNewNotes = pendingNewNotesBeforeHydrate.filter((n) => !existingNoteIds.has(n.id));
        notes = [...diskNotes, ...mergedNewNotes];

        stats = diskStats;
        isStarterSeedState = false;
        topZIndex = notes.reduce((max, n) => Math.max(max, Number(n.z) || 1), 10);

        safeWrite(STORAGE_KEYS.todos, todos);
        safeWrite(STORAGE_KEYS.notes, notes);
        safeWrite(STORAGE_KEYS.stats, stats);

        renderTodos();
        renderProgress();
        renderNotes();
      }

      const hadPendingAdds =
        pendingNewTodosBeforeHydrate.length > 0 || pendingNewNotesBeforeHydrate.length > 0;
      pendingNewTodosBeforeHydrate = [];
      pendingNewNotesBeforeHydrate = [];
      diskHydrated = true;

      if (!hasSavedDiskState) {
        await pushStateToDisk(isStarterSeedState);
      } else if (hadPendingAdds) {
        await pushStateToDisk(false);
      } else {
        setSaveStatus("synced", "Tersimpan di laptop");
      }
    } catch {
      diskConnected = false;
      diskRetryAttempts += 1;
      setSaveStatus("offline", "Menunggu penyimpanan laptop...");
      scheduleDiskReconnect();
    }
  }

  let todos = safeRead(STORAGE_KEYS.todos, null);
  if (!Array.isArray(todos)) {
    isStarterSeedState = true;
    todos = [
      { id: uid("t"), text: "Atur folder Desktop & pasang Lively Wallpaper", done: false, completedDate: null },
      { id: uid("t"), text: "Tulis 3 prioritas utama hari ini", done: false, completedDate: null },
      { id: uid("t"), text: "Minum air putih & rehat sejenak", done: true, completedDate: todayKey() },
    ];
    safeWrite(STORAGE_KEYS.todos, todos);
  }

  let stats = safeRead(STORAGE_KEYS.stats, { completedDates: {} });
  if (!stats || typeof stats.completedDates !== "object") {
    stats = { completedDates: {} };
  }

  let notes = safeRead(STORAGE_KEYS.notes, null);
  if (!Array.isArray(notes)) {
    isStarterSeedState = true;
    notes = [
      {
        id: uid("n"),
        text: "Selamat datang di Cozy Pegboard!\n\n• Klik langsung untuk mengetik\n• Geser catatan lewat selotip di atas",
        color: "butter",
        x: 18,
        y: 18,
        rot: -1.4,
        z: 1,
      },
      {
        id: uid("n"),
        text: "Ide & pengingat cepat:\n- Fokus satu hal dulu\n- Jangan lupa istirahat mata 20-20-20",
        color: "sage",
        x: 266,
        y: 34,
        rot: 1.3,
        z: 2,
      },
    ];
    safeWrite(STORAGE_KEYS.notes, notes);
  }

  topZIndex = notes.reduce((max, n) => Math.max(max, Number(n.z) || 1), 10);

  // ==========================================================
  // Clock & Greeting
  // ==========================================================
  function getGreeting(hour) {
    if (hour >= 5 && hour < 11) return "Pagi yang tenang";
    if (hour >= 11 && hour < 15) return "Siang yang produktif";
    if (hour >= 15 && hour < 18) return "Sore yang hangat";
    if (hour >= 18 && hour < 22) return "Malam yang santai";
    return "Larut malam, jaga istirahat";
  }

  let lastClockDay = todayKey();

  function updateClock() {
    const now = new Date();
    const hh = String(now.getHours()).padStart(2, "0");
    const mm = String(now.getMinutes()).padStart(2, "0");
    const ss = String(now.getSeconds()).padStart(2, "0");

    clockTimeEl.textContent = `${hh}:${mm}`;
    secondsEl.textContent = `${ss}s`;
    clockDayEl.textContent = DAYS_ID[now.getDay()];
    clockDateEl.textContent = `${now.getDate()} ${MONTHS_ID[now.getMonth()]} ${now.getFullYear()}`;
    greetingEl.textContent = getGreeting(now.getHours());

    // Refresh progress & streak smoothly when midnight passes (without deleting any todos/notes)
    const currentDay = todayKey(now);
    if (currentDay !== lastClockDay) {
      lastClockDay = currentDay;
      renderProgress();
    }
  }

  // ==========================================================
  // Progress & Streak
  // ==========================================================
  function getDoneTodayCount() {
    const today = todayKey();
    const fromCurrentTodos = todos.filter((t) => t.done && t.completedDate === today).length;
    const storedToday = Number(stats.completedDates[today]) || 0;
    const best = Math.max(fromCurrentTodos, storedToday);
    if (best > 0) {
      stats.completedDates[today] = best;
    }
    safeWrite(STORAGE_KEYS.stats, stats);
    return best;
  }

  function calculateStreak() {
    const today = todayKey();
    let cursor = (Number(stats.completedDates[today]) || 0) > 0 ? today : prevDateKey(today);
    let streak = 0;
    while ((Number(stats.completedDates[cursor]) || 0) > 0) {
      streak += 1;
      cursor = prevDateKey(cursor);
    }
    return streak;
  }

  function renderProgress() {
    const total = todos.length;
    const done = todos.filter((t) => t.done).length;
    const percent = total === 0 ? 0 : Math.round((done / total) * 100);
    const doneToday = getDoneTodayCount();
    const streak = calculateStreak();

    progressPercentEl.textContent = `${percent}%`;
    progressFractionEl.textContent = `${done} / ${total} tugas`;
    doneTodayBadgeEl.textContent = `Beres hari ini: ${doneToday}`;
    streakCountEl.textContent = `${streak} hari`;

    progressBarFillEl.style.width = `${percent}%`;
    progressBarTrackEl.setAttribute("aria-valuenow", String(percent));

    if (total === 0) {
      progressCaptionEl.textContent = "Tambahkan tugas pertama untuk hari ini";
    } else if (percent === 100) {
      progressCaptionEl.textContent = "Semua tugas beres! Saatnya rehat sebentar";
    } else if (percent >= 60) {
      progressCaptionEl.textContent = "Hampir selesai, ritme yang bagus";
    } else if (percent > 0) {
      progressCaptionEl.textContent = "Pelan tapi pasti, lanjutkan satu per satu";
    } else {
      progressCaptionEl.textContent = "Mulai dari tugas yang paling ringan dulu";
    }
  }

  // ==========================================================
  // To-Do List
  // ==========================================================
  function saveTodos() {
    safeWrite(STORAGE_KEYS.todos, todos);
    renderTodos();
    renderProgress();
    scheduleDiskSave(true);
  }

  function renderTodos() {
    const activeCount = todos.filter((t) => !t.done).length;
    todoActiveCountEl.textContent = `${activeCount} aktif`;

    const visible = todos.filter((t) => {
      if (currentFilter === "active") return !t.done;
      if (currentFilter === "done") return t.done;
      return true;
    });

    todoListEl.innerHTML = "";

    if (visible.length === 0) {
      todoEmptyEl.hidden = false;
      if (currentFilter === "active") {
        todoEmptyTextEl.textContent = "Tidak ada tugas aktif — mantap!";
      } else if (currentFilter === "done") {
        todoEmptyTextEl.textContent = "Belum ada tugas yang dicentang";
      } else {
        todoEmptyTextEl.textContent = "Belum ada tugas. Tulis satu di atas";
      }
      return;
    }

    todoEmptyEl.hidden = true;

    const frag = document.createDocumentFragment();
    visible.forEach((item) => {
      const li = document.createElement("li");
      li.className = `todo-item${item.done ? " is-done" : ""}`;
      li.dataset.id = item.id;

      const checkBtn = document.createElement("button");
      checkBtn.type = "button";
      checkBtn.className = "todo-check";
      checkBtn.setAttribute("aria-label", item.done ? "Tandai belum selesai" : "Tandai selesai");
      checkBtn.innerHTML = `
        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path d="M5 13L9.5 17.5L19 7.5" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>
        </svg>
      `;

      const textSpan = document.createElement("span");
      textSpan.className = "todo-text";
      textSpan.textContent = item.text;

      const delBtn = document.createElement("button");
      delBtn.type = "button";
      delBtn.className = "todo-delete";
      delBtn.setAttribute("aria-label", "Hapus tugas");
      delBtn.title = "Hapus";
      delBtn.innerHTML = `
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path d="M7 7L17 17M17 7L7 17" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/>
        </svg>
      `;

      const toggle = () => {
        const today = todayKey();
        const wasDone = item.done;
        const prevDate = item.completedDate;
        item.done = !item.done;
        item.completedDate = item.done ? today : null;

        if (!wasDone && item.done) {
          stats.completedDates[today] = (Number(stats.completedDates[today]) || 0) + 1;
        } else if (wasDone && !item.done && prevDate === today) {
          const nextCount = Math.max(0, (Number(stats.completedDates[today]) || 0) - 1);
          if (nextCount > 0) {
            stats.completedDates[today] = nextCount;
          } else {
            delete stats.completedDates[today];
          }
        }
        saveTodos();
      };

      checkBtn.addEventListener("click", toggle);
      textSpan.addEventListener("click", toggle);
      delBtn.addEventListener("click", () => {
        todos = todos.filter((t) => t.id !== item.id);
        saveTodos();
      });

      li.append(checkBtn, textSpan, delBtn);
      frag.appendChild(li);
    });

    todoListEl.appendChild(frag);
  }

  todoForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const text = todoInput.value.trim();
    if (!text) return;
    const newTodo = {
      id: uid("t"),
      text,
      done: false,
      completedDate: null,
    };
    todos.unshift(newTodo);
    if (!diskHydrated) {
      pendingNewTodosBeforeHydrate.push(newTodo);
    }
    todoInput.value = "";
    if (currentFilter === "done") {
      setFilter("all");
    }
    saveTodos();
  });

  function setFilter(next) {
    currentFilter = next;
    filterBtns.forEach((btn) => {
      const active = btn.dataset.filter === next;
      btn.classList.toggle("is-active", active);
      btn.setAttribute("aria-selected", String(active));
    });
    renderTodos();
  }

  filterBtns.forEach((btn) => {
    btn.addEventListener("click", () => setFilter(btn.dataset.filter));
  });

  clearDoneBtn.addEventListener("click", () => {
    const hasDone = todos.some((t) => t.done);
    if (!hasDone) return;
    todos = todos.filter((t) => !t.done);
    saveTodos();
  });

  // ==========================================================
  // Sticky Notes (Draggable via Washi Tape)
  // ==========================================================
  function saveNotes(immediate = false) {
    safeWrite(STORAGE_KEYS.notes, notes);
    scheduleDiskSave(immediate);
  }

  function clampNotePos(x, y, noteWidth = 226, noteHeight = 196) {
    const rect = stickyCanvasEl.getBoundingClientRect();
    const maxX = Math.max(8, rect.width - noteWidth - 8);
    const maxY = Math.max(12, rect.height - noteHeight - 8);
    return {
      x: Math.min(Math.max(8, x), maxX),
      y: Math.min(Math.max(12, y), maxY),
    };
  }

  function createStickyElement(note) {
    const el = document.createElement("article");
    el.className = "sticky-note";
    el.dataset.id = note.id;
    el.dataset.color = note.color || "peach";
    el.style.left = `${note.x}px`;
    el.style.top = `${note.y}px`;
    el.style.zIndex = String(note.z || 1);
    el.style.transform = `rotate(${note.rot || 0}deg)`;

    // Top tape drag handle
    const tape = document.createElement("div");
    tape.className = "sticky-tape";
    tape.title = "Tahan & geser untuk memindahkan";

    // Corner actions (cycle color + delete)
    const actions = document.createElement("div");
    actions.className = "sticky-note__actions";

    const colorBtn = document.createElement("button");
    colorBtn.type = "button";
    colorBtn.className = "sticky-action-btn";
    colorBtn.title = "Ganti warna";
    colorBtn.setAttribute("aria-label", "Ganti warna catatan");
    colorBtn.innerHTML = `
      <svg width="13" height="13" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <circle cx="12" cy="12" r="7" stroke="currentColor" stroke-width="2.1"/>
        <path d="M12 5A7 7 0 0 1 19 12H12V5Z" fill="currentColor" opacity="0.5"/>
      </svg>
    `;

    const delBtn = document.createElement("button");
    delBtn.type = "button";
    delBtn.className = "sticky-action-btn";
    delBtn.title = "Hapus catatan";
    delBtn.setAttribute("aria-label", "Hapus catatan");
    delBtn.innerHTML = `
      <svg width="13" height="13" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <path d="M7 7L17 17M17 7L7 17" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/>
      </svg>
    `;

    actions.append(colorBtn, delBtn);

    // Editable textarea
    const textarea = document.createElement("textarea");
    textarea.className = "sticky-textarea";
    textarea.placeholder = "Tulis catatan singkat...";
    textarea.value = note.text || "";
    textarea.setAttribute("aria-label", "Isi sticky note");
    attachLivelyInputGuard(textarea);

    const bringToFront = () => {
      topZIndex += 1;
      note.z = topZIndex;
      el.style.zIndex = String(note.z);
      if (diskHydrated) {
        saveNotes();
      }
    };

    el.addEventListener("pointerdown", () => {
      if (Number(el.style.zIndex) < topZIndex) {
        bringToFront();
      }
    });

    textarea.addEventListener("input", () => {
      note.text = textarea.value;
      saveNotes();
    });

    colorBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      const idx = NOTE_COLORS.indexOf(note.color);
      note.color = NOTE_COLORS[(idx + 1) % NOTE_COLORS.length];
      el.dataset.color = note.color;
      saveNotes();
    });

    delBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      notes = notes.filter((n) => n.id !== note.id);
      el.remove();
      saveNotes();
    });

    // Pointer drag via washi tape
    let dragState = null;

    tape.addEventListener("pointerdown", (e) => {
      e.preventDefault();
      bringToFront();
      tape.setPointerCapture(e.pointerId);
      el.classList.add("is-dragging");
      dragState = {
        pointerId: e.pointerId,
        startX: e.clientX,
        startY: e.clientY,
        origX: note.x,
        origY: note.y,
      };
    });

    tape.addEventListener("pointermove", (e) => {
      if (!dragState || e.pointerId !== dragState.pointerId) return;
      const dx = e.clientX - dragState.startX;
      const dy = e.clientY - dragState.startY;
      const clamped = clampNotePos(
        dragState.origX + dx,
        dragState.origY + dy,
        el.offsetWidth,
        el.offsetHeight
      );
      note.x = Math.round(clamped.x);
      note.y = Math.round(clamped.y);
      el.style.left = `${note.x}px`;
      el.style.top = `${note.y}px`;
    });

    const endDrag = (e) => {
      if (!dragState || e.pointerId !== dragState.pointerId) return;
      el.classList.remove("is-dragging");
      try {
        tape.releasePointerCapture(e.pointerId);
      } catch {
        // Ignore if capture already released
      }
      dragState = null;
      saveNotes();
    };

    tape.addEventListener("pointerup", endDrag);
    tape.addEventListener("pointercancel", endDrag);

    el.append(tape, actions, textarea);
    return el;
  }

  function renderNotes() {
    stickyCanvasEl.innerHTML = "";
    const frag = document.createDocumentFragment();
    notes.forEach((note) => {
      const clamped = clampNotePos(note.x, note.y);
      note.x = Math.round(clamped.x);
      note.y = Math.round(clamped.y);
      frag.appendChild(createStickyElement(note));
    });
    stickyCanvasEl.appendChild(frag);
  }

  colorPickerEl.addEventListener("click", (e) => {
    const btn = e.target.closest(".swatch");
    if (!btn) return;
    selectedNoteColor = btn.dataset.color;
    colorPickerEl.querySelectorAll(".swatch").forEach((s) => {
      s.classList.toggle("is-selected", s === btn);
    });
  });

  addStickyBtn.addEventListener("click", () => {
    const rect = stickyCanvasEl.getBoundingClientRect();
    const offset = (notes.length % 5) * 26;
    const rawX = Math.min(24 + offset, Math.max(16, rect.width - 230));
    const rawY = Math.min(20 + (notes.length % 4) * 24, Math.max(16, rect.height - 196));
    const clamped = clampNotePos(rawX, rawY);
    const rot = Number(((Math.random() - 0.5) * 3.2).toFixed(1));

    topZIndex += 1;
    const newNote = {
      id: uid("n"),
      text: "",
      color: selectedNoteColor,
      x: Math.round(clamped.x),
      y: Math.round(clamped.y),
      rot,
      z: topZIndex,
    };

    notes.push(newNote);
    if (!diskHydrated) {
      pendingNewNotesBeforeHydrate.push(newNote);
    }
    saveNotes();

    const el = createStickyElement(newNote);
    stickyCanvasEl.appendChild(el);
    const ta = el.querySelector(".sticky-textarea");
    if (ta) ta.focus();
  });

  window.addEventListener("resize", () => {
    let changed = false;
    notes.forEach((note) => {
      const clamped = clampNotePos(note.x, note.y);
      if (clamped.x !== note.x || clamped.y !== note.y) {
        note.x = Math.round(clamped.x);
        note.y = Math.round(clamped.y);
        const el = stickyCanvasEl.querySelector(`[data-id="${note.id}"]`);
        if (el) {
          el.style.left = `${note.x}px`;
          el.style.top = `${note.y}px`;
        }
        changed = true;
      }
    });
    if (changed && diskHydrated) saveNotes();
  });

  // ==========================================================
  // Initialize
  // ==========================================================
  attachLivelyInputGuard(todoInput);
  updateClock();
  setInterval(updateClock, 1000);
  renderTodos();
  renderProgress();
  renderNotes();
  hydrateFromDisk();

  window.addEventListener("pagehide", flushStateWithBeacon);
  window.addEventListener("beforeunload", flushStateWithBeacon);
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "hidden") {
      flushStateWithBeacon();
    }
  });
})();
