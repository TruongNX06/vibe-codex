"use strict";

const $ = (id) => document.getElementById(id);
const storageKey = "quay-ten.v1";
const localTrack = "co-gai-m52";
const fullTurn = Math.PI * 2;
const pointerAngle = -Math.PI / 2;
const wheelSize = 460;
const center = wheelSize / 2;
const sectorRadius = 216;
const labelRadius = 135;
const themes = {
  default: {
    title: "Vòng quay may mắn",
    browserColor: "#f9faff",
    wheel: {
      sectors: ["#ffe278", "#a5d3ff", "#ffa79a", "#a3e7d3", "#c8b8ff", "#f9c388", "#b0bfff", "#f9aed3"],
      labels: ["#17264a"],
      rim: ["#314a9f", "#22377f", "#1b2b6a"],
      markers: ["#c2d2ff74", "#a9bfffab", "#f3f6ff"],
      divider: "#192c6c52",
      shade: "#25377a22",
      edges: ["#eef3ffbf", "#1c2d6c25"],
      empty: ["#3e5bbb", "#243987", "#c2d3ff96", "#a1b5ff60", "#a0b6ff60"],
    },
  },
  tet: {
    title: "Vòng quay đầu xuân",
    browserColor: "#281317",
    wheel: {
      sectors: ["#962840", "#f7c572", "#b42f42", "#f4a5b5", "#822638", "#ffdd8c", "#a2354b", "#f6cfb0"],
      labels: ["#fff2db", "#471e23"],
      rim: ["#9b5935", "#6f3526", "#50251f"],
      markers: ["#f5cf8b82", "#efbf7aa6", "#ffe7acae"],
      divider: "#77332065",
      shade: "#60102122",
      edges: ["#ffe5aaa8", "#6b1d252c"],
      empty: ["#642c34", "#3b181f", "#dfaa7072", "#d59b675c", "#e8b78162"],
    },
  },
  "mid-autumn": {
    title: "Vòng quay đêm trăng",
    browserColor: "#20192f",
    wheel: {
      sectors: ["#462758", "#efbc68", "#5d2d50", "#f3a56d", "#31395f", "#f3d995", "#592e59", "#f4c480"],
      labels: ["#fff1dd", "#28182d"],
      rim: ["#806052", "#493450", "#2c203b"],
      markers: ["#e5bb7977", "#f9d69594", "#fff0cabc"],
      divider: "#39213773",
      shade: "#21163025",
      edges: ["#ffdf9ea0", "#4c2a5245"],
      empty: ["#4c3455", "#2a2140", "#dfb87d80", "#d9a9715e", "#e9c68d70"],
    },
  },
  christmas: {
    title: "Vòng quay Giáng sinh",
    browserColor: "#142824",
    wheel: {
      sectors: ["#1c483f", "#c8e5de", "#6d293c", "#f2d7a1", "#243f4c", "#d0e2ef", "#215044", "#ecaab3"],
      labels: ["#f3fff7", "#142c27"],
      rim: ["#69877b", "#34564b", "#203b35"],
      markers: ["#afdbbf78", "#ccead4a8", "#e8fff0be"],
      divider: "#172c2865",
      shade: "#162c3426",
      edges: ["#d8f4e1a3", "#193a3148"],
      empty: ["#34584e", "#1b3634", "#abd1b788", "#90b6a26d", "#c4dfca6b"],
    },
  },
};
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
const sortNames = new Intl.Collator("vi", { numeric: true, sensitivity: "base" });
const formatTime = new Intl.DateTimeFormat("vi-VN", { dateStyle: "short", timeStyle: "short" });
const seedNames = ["Minh Anh", "Gia Huy", "Khánh Linh", "Hoàng Nam", "Phương Vy", "Đức Anh", "Bảo Ngọc", "Tuấn Kiệt"];

const entriesField = $("entries");
const wheelCanvas = $("wheel-canvas");
const wheelContext = wheelCanvas.getContext("2d");
const stage = wheelCanvas.closest(".stage");
const spinButton = $("spin");
const hubButton = $("wheel-hub");
const soundButton = $("sound-toggle");
const themeSelect = $("theme-select");
const trackField = $("track");
const previewButton = $("preview");
const songPlayer = $("song-player");
const fullScreenButton = $("fullscreen");
const historyItems = $("history-items");
const resultDialog = $("result-dialog");
const clearDialog = $("clear-dialog");
const tabs = [$("entries-tab"), $("history-tab")];

const wrapAngle = (angle) => ((angle % fullTurn) + fullTurn) % fullTurn;
const state = readState();
const audio = new SpinAudio(state.sound);
const tetDecor = new TetDecor($("tet-decor"));

let contestants = parseEntries(state.draft);
let spinning = false;
let previewTimer = null;
let clearTarget = null;
let songError = "";

function normalizeTheme(theme) {
  return typeof theme === "string" && Object.hasOwn(themes, theme) ? theme : "default";
}

function readState() {
  const defaults = {
    draft: seedNames.join("\n"), rotation: 0, history: [], sound: true, track: "pop", theme: "default",
  };

  try {
    const saved = JSON.parse(localStorage.getItem(storageKey));
    if (!saved || typeof saved !== "object") return defaults;
    return {
      draft: typeof saved.draft === "string" ? saved.draft.replace(/\r\n?/g, "\n") : defaults.draft,
      rotation: Number.isFinite(saved.rotation) ? wrapAngle(saved.rotation) : defaults.rotation,
      history: Array.isArray(saved.history) ? saved.history.filter(isHistoryRecord) : defaults.history,
      sound: typeof saved.sound === "boolean" ? saved.sound : defaults.sound,
      track: ["effects", localTrack].includes(saved.track) || Object.hasOwn(MUSIC_TRACKS, saved.track) ? saved.track : defaults.track,
      theme: normalizeTheme(saved.theme),
    };
  } catch {
    return defaults;
  }
}

function isHistoryRecord(record) {
  return record && typeof record.name === "string" && Number.isFinite(record.time)
    && Math.abs(record.time) <= 8.64e15 && [null, "kept", "removed"].includes(record.decision);
}

function saveState() {
  let saved = true;
  try {
    localStorage.setItem(storageKey, JSON.stringify(state));
  } catch {
    saved = false;
  }

  $("save-status").toggleAttribute("data-error", !saved);
  const label = $("save-label");
  const message = saved ? "Đã tự động lưu" : "Chưa lưu được trên trình duyệt";
  if (label.textContent !== message) label.textContent = message;
}

function renderTheme() {
  const { title, browserColor } = themes[state.theme];
  document.documentElement.dataset.theme = state.theme;
  themeSelect.value = state.theme;
  $("page-title").textContent = title;
  document.querySelector('meta[name="theme-color"]').content = browserColor;
  tetDecor.setVisible(state.theme === "tet");
  drawWheel();
}

function parseEntries(draft) {
  return draft.split("\n").flatMap((line, index) => {
    const name = line.trim();
    return name ? [{ name, line: index }] : [];
  });
}

function pendingResult() {
  const latest = state.history[0];
  return latest?.decision === null ? latest : null;
}

function announce(message) {
  $("announcement").textContent = message;
}

function setIcon(button, icon) {
  button.querySelector("use").setAttribute("href", "#icon-" + icon);
}

function replaceDraft(draft) {
  state.draft = draft;
  state.rotation = 0;
  contestants = parseEntries(draft);
  if (entriesField.value !== draft) entriesField.value = draft;
  saveState();
  setWheelRotation(state.rotation);
  drawWheel();
  renderControls();
}

function renderControls() {
  const busy = spinning || Boolean(pendingResult());
  const hasEntries = contestants.length > 0;

  entriesField.readOnly = busy;
  spinButton.disabled = hubButton.disabled = busy || !hasEntries;
  $("spin-label").textContent = spinning ? "Đang quay…" : "Quay ngay";
  $("shuffle").disabled = $("sort").disabled = busy || contestants.length < 2;
  $("clear-entries").disabled = busy || !state.draft.length;
  $("clear-history").disabled = busy || !state.history.length;
  $("shortcut-hint").hidden = busy || !hasEntries;
  $("empty-hint").hidden = hasEntries;
  $("entry-count").textContent = contestants.length;
  stage.classList.toggle("is-spinning", spinning);
  wheelCanvas.setAttribute("aria-label", hasEntries ? "Vòng quay có " + contestants.length + " tên" : "Vòng quay chưa có tên");
  renderSound();
}

function selectTab(selected, focus = false) {
  for (const tab of tabs) {
    const active = tab === selected;
    tab.setAttribute("aria-selected", String(active));
    tab.tabIndex = active ? 0 : -1;
    $(tab.getAttribute("aria-controls")).hidden = !active;
  }
  if (focus) selected.focus();
}

function renderHistory() {
  const decisions = { kept: "Đã giữ", removed: "Đã loại" };
  const rows = document.createDocumentFragment();

  for (const result of state.history) {
    const row = document.createElement("li");
    row.className = "history-item";

    const person = document.createElement("div");
    person.className = "history-person";
    const name = document.createElement("strong");
    name.textContent = result.name;
    const time = document.createElement("time");
    time.dateTime = new Date(result.time).toISOString();
    time.textContent = formatTime.format(result.time);
    person.append(name, time);

    const decision = document.createElement("span");
    decision.className = "history-decision";
    decision.dataset.decision = result.decision ?? "pending";
    decision.textContent = decisions[result.decision] ?? "Chờ xác nhận";
    row.append(person, decision);
    rows.append(row);
  }

  historyItems.replaceChildren(rows);
  $("history-count").textContent = state.history.length;
  $("empty-history").hidden = state.history.length > 0;
  historyItems.hidden = state.history.length === 0;
}

function randomIndex(count) {
  if (count <= 1) return 0;
  if (!window.crypto?.getRandomValues) return Math.floor(Math.random() * count);

  const sample = new Uint32Array(1);
  const range = 2 ** 32;
  const limit = range - (range % count);
  do {
    window.crypto.getRandomValues(sample);
  } while (sample[0] >= limit);
  return sample[0] % count;
}

function shuffleEntries() {
  const names = contestants.map(({ name }) => name);
  for (let i = names.length - 1; i > 0; i -= 1) {
    const other = randomIndex(i + 1);
    [names[i], names[other]] = [names[other], names[i]];
  }
  replaceDraft(names.join("\n"));
  announce("Đã xáo trộn danh sách.");
}

function sortEntries() {
  const names = contestants.map(({ name }) => name).sort(sortNames.compare);
  replaceDraft(names.join("\n"));
  announce("Đã sắp xếp danh sách theo thứ tự A đến Z.");
}

function drawWheel(labelRotation = state.rotation) {
  if (!wheelContext) return;
  const palette = themes[state.theme].wheel;
  const pixels = Math.max(1, Math.round(wheelCanvas.clientWidth * Math.min(devicePixelRatio || 1, 3)));
  if (wheelCanvas.width !== pixels) wheelCanvas.width = wheelCanvas.height = pixels;

  const ctx = wheelContext;
  const scale = pixels / wheelSize;
  ctx.setTransform(scale, 0, 0, scale, 0, 0);
  ctx.clearRect(0, 0, wheelSize, wheelSize);
  ctx.translate(center, center);

  const rim = ctx.createLinearGradient(0, -center, 0, center);
  rim.addColorStop(0, palette.rim[0]);
  rim.addColorStop(0.5, palette.rim[1]);
  rim.addColorStop(1, palette.rim[2]);
  circle(ctx, center);
  ctx.fillStyle = rim;
  ctx.fill();

  const [markerRing, smallMarker, largeMarker] = palette.markers;
  strokeCircle(ctx, 225, markerRing);
  for (let i = 0; i < 64; i += 1) {
    const angle = i * fullTurn / 64;
    ctx.beginPath();
    ctx.arc(Math.cos(angle) * 223, Math.sin(angle) * 223, i % 8 === 0 ? 1.55 : 0.96, 0, fullTurn);
    ctx.fillStyle = i % 8 === 0 ? largeMarker : smallMarker;
    ctx.fill();
  }

  if (contestants.length === 0) {
    drawEmptyWheel(ctx, palette.empty);
    return;
  }

  const step = fullTurn / contestants.length;
  const startAngle = pointerAngle - step / 2;
  for (let i = 0; i < contestants.length; i += 1) {
    const start = startAngle + i * step;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, sectorRadius, start, start + step);
    ctx.closePath();
    ctx.fillStyle = palette.sectors[i % palette.sectors.length];
    ctx.fill();
  }

  if (contestants.length > 1 && contestants.length < 180) {
    ctx.beginPath();
    for (let i = 0; i < contestants.length; i += 1) {
      const angle = startAngle + i * step;
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(angle) * sectorRadius, Math.sin(angle) * sectorRadius);
    }
    ctx.strokeStyle = palette.divider;
    ctx.lineWidth = 1;
    ctx.stroke();
  }

  const shade = ctx.createRadialGradient(0, 0, 10, 0, 0, sectorRadius);
  shade.addColorStop(0, "#ffffff26");
  shade.addColorStop(0.62, "#ffffff00");
  shade.addColorStop(1, palette.shade);
  circle(ctx, sectorRadius);
  ctx.fillStyle = shade;
  ctx.fill();
  strokeCircle(ctx, sectorRadius, palette.edges[0], 1.5);
  strokeCircle(ctx, sectorRadius - 4, palette.edges[1]);

  const typeSize = Math.min(22, 0.65 * labelRadius * 2 * Math.sin(Math.min(step / 2, Math.PI / 2)));
  if (typeSize >= 9.5) drawLabels(ctx, step, typeSize, labelRotation, palette.labels);
}

function circle(ctx, radius) {
  ctx.beginPath();
  ctx.arc(0, 0, radius, 0, fullTurn);
}

function strokeCircle(ctx, radius, color, width = 1) {
  circle(ctx, radius);
  ctx.lineWidth = width;
  ctx.strokeStyle = color;
  ctx.stroke();
}

function drawEmptyWheel(ctx, [fillCenter, fillEdge, outerLine, middleLine, guideLine]) {
  const shade = ctx.createRadialGradient(0, 0, 15, 0, 0, sectorRadius);
  shade.addColorStop(0, fillCenter);
  shade.addColorStop(1, fillEdge);
  circle(ctx, sectorRadius);
  ctx.fillStyle = shade;
  ctx.fill();
  strokeCircle(ctx, sectorRadius, outerLine, 1.5);
  strokeCircle(ctx, 171, middleLine);
  ctx.setLineDash([3, 7]);
  strokeCircle(ctx, 123, guideLine);
  ctx.setLineDash([]);
}

function drawLabels(ctx, step, typeSize, labelRotation, colors) {
  ctx.font = `750 ${typeSize}px "Bricolage Grotesque", "Segoe UI", sans-serif`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";

  for (let i = 0; i < contestants.length; i += 1) {
    const angle = pointerAngle + i * step;
    ctx.save();
    ctx.rotate(angle);
    ctx.translate(labelRadius, 0);
    if (Math.cos(angle + labelRotation) < -0.001) ctx.rotate(Math.PI);
    ctx.fillStyle = colors[i % colors.length];
    ctx.fillText(fitLabel(ctx, contestants[i].name, 137), 0, 0);
    ctx.restore();
  }
}

function fitLabel(ctx, name, limit) {
  if (ctx.measureText(name).width <= limit) return name;

  const characters = Array.from(name);
  let prefix = "";
  for (const character of characters) {
    if (ctx.measureText(prefix + character + "…").width > limit) break;
    prefix += character;
  }
  return prefix + "…";
}

function setWheelRotation(angle) {
  wheelCanvas.style.transform = "rotate(" + angle + "rad)";
}

function spin() {
  if (spinning || pendingResult() || !contestants.length || clearDialog.open) return;

  spinning = true;
  renderControls();
  announce("Đang quay.");
  startSpinAudio();

  const picked = randomIndex(contestants.length);
  const winner = contestants[picked];
  const step = fullTurn / contestants.length;
  const offset = (Math.random() - 0.5) * step * 0.54;
  const landing = wrapAngle(-picked * step + offset);
  const initial = state.rotation;
  const duration = reduceMotion.matches ? 1000 : 5100;
  const turns = reduceMotion.matches ? 1 : 5;
  const distance = turns * fullTurn + wrapAngle(landing - initial);
  const startedAt = performance.now();
  let previousSector = Math.floor(initial / step + 0.5);
  let frame;

  function move(now) {
    const progress = Math.min(1, Math.max(0, (now - startedAt) / duration));
    const eased = 1 - (1 - progress) ** 3;
    const angle = initial + distance * eased;
    setWheelRotation(angle);

    const sector = Math.floor(angle / step + 0.5);
    if (sector !== previousSector) {
      previousSector = sector;
      audio.tick();
    }

    if (progress < 1) {
      frame = requestAnimationFrame(move);
    } else {
      settle();
    }
  }

  function settle() {
    window.clearTimeout(deadline);
    cancelAnimationFrame(frame);
    finishSpin(winner, landing);
  }

  // A hidden tab can suspend animation frames while timers still run.
  const deadline = window.setTimeout(settle, duration + 120);
  frame = requestAnimationFrame(move);
}

function finishSpin(winner, rotation) {
  spinning = false;
  state.rotation = rotation;
  state.history.unshift({ name: winner.name, line: winner.line, time: Date.now(), decision: null });
  saveState();
  setWheelRotation(rotation);
  drawWheel();
  renderHistory();
  renderControls();
  if (previewTimer === null) audio.stopMusic();
  audio.celebrate();
  showResult(true);
}

function showResult(celebrate) {
  const result = pendingResult();
  if (!result) return;

  $("winner-name").textContent = result.name;
  $("remove-winner").disabled = state.draft.split("\n")[result.line]?.trim() !== result.name;
  resultDialog.showModal();
  if (celebrate && !reduceMotion.matches) playConfetti();
}

function decideWinner(remove) {
  const result = pendingResult();
  if (!result) return;

  if (remove) {
    const lines = state.draft.split("\n");
    if (lines[result.line]?.trim() !== result.name) return;
    lines.splice(result.line, 1);
    result.decision = "removed";
    replaceDraft(lines.join("\n"));
  } else {
    result.decision = "kept";
    saveState();
    renderControls();
  }

  renderHistory();
  resultDialog.close();
  announce(remove ? "Đã loại " + result.name + " khỏi danh sách." : "Đã giữ " + result.name + " trong danh sách.");
  if (contestants.length) {
    spinButton.focus({ preventScroll: true });
  } else {
    selectTab(tabs[0]);
    entriesField.focus({ preventScroll: true });
  }
}

function playConfetti() {
  const canvas = $("confetti");
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  const { clientWidth: width, clientHeight: height } = canvas;
  const scale = Math.min(devicePixelRatio || 1, 2);
  const colors = themes[state.theme].wheel.sectors;
  canvas.width = width * scale;
  canvas.height = height * scale;
  ctx.setTransform(scale, 0, 0, scale, 0, 0);

  const particles = Array.from({ length: 60 }, (_, index) => ({
    x: (index % 2 === 0 ? 0.25 : 0.75) * width,
    y: height * 0.42,
    vx: (Math.random() - 0.5) * 220,
    vy: -95 - Math.random() * 155,
    size: 3 + Math.random() * 4,
    color: colors[index % colors.length],
    angle: Math.random() * fullTurn,
    turn: (Math.random() - 0.5) * 8,
  }));
  let start = null;

  function draw(now) {
    start ??= now;
    const t = (now - start) / 1000;
    ctx.clearRect(0, 0, width, height);
    if (!resultDialog.open || t >= 2) return;

    ctx.globalAlpha = Math.min(0.9, (2 - t) * 1.2);
    for (const particle of particles) {
      ctx.save();
      ctx.translate(particle.x + particle.vx * t, particle.y + particle.vy * t + 160 * t * t);
      ctx.rotate(particle.angle + particle.turn * t);
      ctx.fillStyle = particle.color;
      ctx.fillRect(-particle.size / 2, 0, particle.size, particle.size * 0.65);
      ctx.restore();
    }
    requestAnimationFrame(draw);
  }

  requestAnimationFrame(draw);
}

function askClear(target) {
  clearTarget = target;
  clearDialog.returnValue = "";
  $("clear-title").textContent = target === "entries" ? "Xóa hết tên?" : "Xóa lịch sử quay?";
  $("clear-copy").textContent = target === "entries"
    ? "Tất cả tên người tham gia sẽ bị xóa khỏi vòng quay."
    : "Tất cả kết quả đã lưu sẽ bị xóa.";
  clearDialog.showModal();
}

function startSpinAudio() {
  if (!state.sound || previewTimer !== null) return;
  if (state.track === localTrack) playLocalSong();
  else if (state.track === "effects") audio.startEffects();
  else audio.playMusic(state.track);
}

function renderSound() {
  const local = state.track === localTrack;
  const playing = local ? !songPlayer.paused && !songPlayer.ended : previewTimer !== null;
  const title = local
    ? (playing ? "Tạm dừng Cô gái M52" : "Phát Cô gái M52")
    : (playing ? "Dừng nghe thử" : "Nghe thử");
  let hint = state.track === "effects" ? "Tiếng quay và báo trúng" : "Phát trong lúc quay";
  if (!state.sound) hint = "Âm thanh của app đang tắt";
  if (local) hint = songError || "HuyR và Tùng Viu · Phát offline";

  soundButton.setAttribute("aria-pressed", String(state.sound));
  soundButton.title = state.sound ? "Tắt âm thanh của app" : "Bật âm thanh của app";
  setIcon(soundButton, state.sound ? "volume" : "mute");

  $("music-hint").textContent = hint;
  previewButton.disabled = Boolean(pendingResult())
    || (!local && (!state.sound || state.track === "effects" || (spinning && !playing)));
  previewButton.setAttribute("aria-pressed", String(playing));
  previewButton.setAttribute("aria-label", title);
  previewButton.title = local || state.sound ? title : "Bật âm thanh để nghe thử";
  setIcon(previewButton, playing ? (local ? "pause" : "stop") : "play");
}

function startPreview() {
  if (!audio.playMusic(state.track)) {
    announce("Không thể phát nhạc trên trình duyệt này.");
    return;
  }

  previewTimer = window.setTimeout(stopPreview, 8200);
  renderSound();
}

function stopPreview() {
  if (previewTimer === null) return;

  window.clearTimeout(previewTimer);
  previewTimer = null;
  audio.stopMusic();
  renderSound();
}

function playLocalSong() {
  if (!songPlayer.paused) return;

  audio.silence();
  songError = "";
  songPlayer.play().catch((error) => {
    if (error.name === "AbortError") return;
    songError = error.name === "NotAllowedError"
      ? "Bấm nút phát để nghe bài hát."
      : "Kiểm tra tệp co-gai-m52.mp3 trong thư mục app.";
    renderSound();
    if (state.track === localTrack) announce(songError);
  });
}

function setSound(enabled) {
  state.sound = enabled;
  audio.setEnabled(enabled);
  if (!enabled) {
    stopPreview();
    songPlayer.pause();
  } else if (spinning) {
    startSpinAudio();
  }
  saveState();
  renderSound();
}

async function toggleFullscreen() {
  try {
    if (document.fullscreenElement) await document.exitFullscreen();
    else await document.documentElement.requestFullscreen();
  } catch {
    announce("Không thể chuyển sang toàn màn hình.");
  }
}

entriesField.addEventListener("input", () => replaceDraft(entriesField.value));
$("shuffle").addEventListener("click", shuffleEntries);
$("sort").addEventListener("click", sortEntries);
$("clear-entries").addEventListener("click", () => askClear("entries"));
$("clear-history").addEventListener("click", () => askClear("history"));

for (const [index, tab] of tabs.entries()) {
  tab.addEventListener("click", () => selectTab(tab));
  tab.addEventListener("keydown", (event) => {
    const nextTab = { ArrowLeft: tabs[1 - index], ArrowRight: tabs[1 - index], Home: tabs[0], End: tabs[1] }[event.key];
    if (nextTab instanceof HTMLElement) {
      event.preventDefault();
      selectTab(nextTab, true);
    }
  });
}

spinButton.addEventListener("click", spin);
hubButton.addEventListener("click", spin);
document.addEventListener("keydown", (event) => {
  if (event.code !== "Space" || event.repeat || event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) return;
  if (spinButton.disabled || clearDialog.open || resultDialog.open) return;
  if (event.target.closest?.("input, textarea, select, button, a, [contenteditable]")) return;

  event.preventDefault();
  spin();
});

resultDialog.addEventListener("cancel", (event) => event.preventDefault());
$("keep-winner").addEventListener("click", () => decideWinner(false));
$("remove-winner").addEventListener("click", () => decideWinner(true));
clearDialog.addEventListener("close", () => {
  const target = clearTarget;
  clearTarget = null;
  if (clearDialog.returnValue !== "clear") return;

  if (target === "entries") {
    replaceDraft("");
    entriesField.focus();
    announce("Đã xóa danh sách.");
  } else {
    state.history = [];
    saveState();
    renderHistory();
    renderControls();
    $("history-panel").focus();
    announce("Đã xóa lịch sử quay.");
  }
});

soundButton.addEventListener("click", () => setSound(!state.sound));

themeSelect.addEventListener("change", () => {
  state.theme = normalizeTheme(themeSelect.value);
  renderTheme();
  saveState();
});

trackField.addEventListener("change", () => {
  const wasPreviewing = previewTimer !== null;
  stopPreview();
  songPlayer.pause();
  audio.silence();
  state.track = trackField.value;
  if (wasPreviewing && Object.hasOwn(MUSIC_TRACKS, state.track)) {
    startPreview();
  } else if (spinning) {
    startSpinAudio();
  }
  saveState();
  renderSound();
});

previewButton.addEventListener("click", () => {
  if (state.track === localTrack) {
    if (songPlayer.paused) {
      if (!state.sound) setSound(true);
      playLocalSong();
    } else {
      songPlayer.pause();
    }
  } else if (previewTimer === null) {
    startPreview();
  } else {
    stopPreview();
  }
});

for (const event of ["play", "pause", "ended"]) songPlayer.addEventListener(event, renderSound);

fullScreenButton.hidden = !document.fullscreenEnabled;
fullScreenButton.addEventListener("click", toggleFullscreen);
document.addEventListener("fullscreenchange", () => {
  const active = Boolean(document.fullscreenElement);
  const title = active ? "Thoát toàn màn hình" : "Toàn màn hình";
  fullScreenButton.setAttribute("aria-pressed", String(active));
  fullScreenButton.setAttribute("aria-label", title);
  fullScreenButton.title = title;
  setIcon(fullScreenButton, active ? "contract" : "expand");
});

entriesField.value = state.draft;
trackField.value = state.track;
saveState();
setWheelRotation(state.rotation);
renderTheme();
renderHistory();
renderControls();
showResult(false);

document.fonts.addEventListener("loadingdone", () => drawWheel());

if ("ResizeObserver" in window) {
  const observer = new ResizeObserver(() => drawWheel());
  observer.observe(wheelCanvas);
} else {
  window.addEventListener("resize", () => drawWheel());
}
