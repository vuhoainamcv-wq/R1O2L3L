// src/main.js
import { generateBoard9x9No3InLine } from "./boardGenerator.js";
import { Dice } from "./dice.js";

// --------- generate board safely ----------
function safeGenerate() {
  while (true) {
    try {
      return generateBoard9x9No3InLine(50000);
    } catch (e) {
      console.warn("Retry generate board...", e.message);
    }
  }
}

const { grid } = safeGenerate();

// --------- UI refs ----------
const boardEl = document.getElementById("board");
const scoreEl = document.getElementById("score");
const rollEl = document.getElementById("roll");
const timerEl = document.getElementById("timer");
const movesEl = document.getElementById("moves");
const startTurnBtn = document.getElementById("startTurnBtn");
const modeEl = document.getElementById("mode");

const diceTopEl = document.getElementById("diceTop");
const diceRevealEl = document.getElementById("diceReveal");
const msgEl = document.getElementById("msg");

const diceNetWrapEl = document.getElementById("diceNetWrap");
const diceNetEl = document.getElementById("diceNet");

// NEW: dpad (optional)
const dpadEl = document.getElementById("dpad");

// --------- icons (R/P/S) ----------
const iconMap = {
  R: `<svg viewBox="0 0 64 64" class="ico" aria-label="Rock">
        <path d="M26 30v-8c0-3 2-6 6-6h0c3 0 6 3 6 6v8" />
        <path d="M18 32v-6c0-3 2-6 6-6h0" />
        <path d="M46 32v-6c0-3-2-6-6-6h0" />
        <path d="M18 32v12c0 7 6 12 14 12s14-5 14-12V32" />
      </svg>`,
  P: `<svg viewBox="0 0 64 64" class="ico" aria-label="Paper">
        <path d="M22 30V18c0-3 2-6 5-6h0c3 0 5 3 5 6v12" />
        <path d="M32 30V16c0-3 2-6 5-6h0c3 0 5 3 5 6v14" />
        <path d="M42 30V20c0-3 2-6 5-6h0c3 0 5 3 5 6v20c0 10-8 18-20 18S12 50 12 40V30c0-3 2-6 5-6h0c3 0 5 3 5 6" />
      </svg>`,
  S: `<svg viewBox="0 0 64 64" class="ico" aria-label="Scissors">
        <path d="M22 30V18c0-3 2-6 5-6h0c3 0 5 3 5 6v12" />
        <path d="M32 30V16c0-3 2-6 5-6h0c3 0 5 3 5 6v14" />
        <path d="M18 34v10c0 8 6 14 14 14s14-6 14-14V34" />
        <path d="M18 34h28" />
      </svg>`,
};

// --------- state ----------
let score = 0;
let pawn = { r: 4, c: 4 }; // center

// Dice faces are objects: { sym:'R'|'P'|'S', col:'G'|'Y'|'D' }
let dice = Dice.randomValid();

let rollN = null;
let moves = "";
let turnActive = false;
let timeLeft = 0;
let timerId = null;
let animating = false;
let turnSeq = 0; // prevent timer race

scoreEl.textContent = String(score);
rollEl.textContent = "-";
timerEl.textContent = "-";
movesEl.textContent = JSON.stringify(moves);

// --------- helpers ----------
function isVersus() {
  return modeEl.value === "versus";
}

function rand345() {
  const arr = [3, 4, 5];
  return arr[Math.floor(Math.random() * arr.length)];
}

function setMovesText() {
  movesEl.textContent = JSON.stringify(moves);
}

function stopTimer() {
  if (timerId) clearInterval(timerId);
  timerId = null;
}

function setMsg(text, cls = "neutral") {
  msgEl.className = `hint ${cls}`;
  msgEl.textContent = text;
}

function rpsScore(diceSym, cellSym) {
  const valid = (x) => x === "R" || x === "P" || x === "S";
  if (!valid(diceSym) || !valid(cellSym)) {
    console.warn("Invalid RPS values:", { diceSym, cellSym });
    return 0;
  }
  if (diceSym === cellSym) return 0;
  const beats = { R: "S", S: "P", P: "R" };
  return beats[diceSym] === cellSym ? 1 : -1;
}

function canStepFrom(pos, key) {
  let nr = pos.r;
  let nc = pos.c;

  if (key === "w") nr -= 1;
  else if (key === "s") nr += 1;
  else if (key === "a") nc -= 1;
  else if (key === "d") nc += 1;
  else return null;

  if (nr < 0 || nr >= 9 || nc < 0 || nc >= 9) return null;
  return { r: nr, c: nc };
}

function simulatePath(startPos, moveStr) {
  let pos = { ...startPos };
  for (const ch of moveStr) {
    const next = canStepFrom(pos, ch);
    if (!next) return null;
    pos = next;
  }
  return pos;
}

function colClass(col) {
  return `c${col}`; // CSS should define .cG .cY .cD
}

function renderFaceInto(el, face) {
  // face: {sym,col}
  el.className = `diceface ${colClass(face.col)}`;
  el.innerHTML = iconMap[face.sym];
}

// --------- dice net (practice only) ----------
function renderDiceNet() {
  diceNetWrapEl.style.display = isVersus() ? "none" : "inline-block";
  if (isVersus()) return;

  // cross layout in 4x3 grid slots (0..11)
  //   [ ,  TOP,   ,   ]
  //   [L, FRONT,  R, BACK]
  //   [ , BOTTOM, ,   ]
  const slots = Array.from({ length: 12 }, () => null);

  slots[1] = { label: "TOP", face: dice.top, cls: "isTop" };
  slots[4] = { label: "LEFT", face: dice.left };
  slots[5] = { label: "FRONT", face: dice.front };
  slots[6] = { label: "RIGHT", face: dice.right };
  slots[7] = { label: "BACK", face: dice.back };
  slots[9] = { label: "BOTTOM", face: dice.bottom, cls: "isBottom" };

  diceNetEl.innerHTML = "";
  for (let idx = 0; idx < 12; idx++) {
    const data = slots[idx];
    const div = document.createElement("div");

    if (!data) {
      div.className = "netCell tag";
      div.textContent = "";
    } else {
      const face = data.face;
      div.className = `netCell ${data.cls || ""} ${colClass(face.col)}`.trim();
      div.innerHTML = iconMap[face.sym];
      div.title = data.label;
    }

    diceNetEl.appendChild(div);
  }
}

// --------- render ----------
function render() {
  boardEl.innerHTML = "";

  for (let r = 0; r < 9; r++) {
    for (let c = 0; c < 9; c++) {
      const v = grid[r][c]; // 'R'|'P'|'S'
      const div = document.createElement("div");
      div.className = `cell ${v}`;
      div.innerHTML = iconMap[v];

      if (r === pawn.r && c === pawn.c) div.classList.add("pawn");

      boardEl.appendChild(div);
    }
  }

  // TOP face with color
  renderFaceInto(diceTopEl, dice.top);

  // net (practice)
  renderDiceNet();
}

function endTurnCleanup() {
  turnActive = false;
  rollN = null;
  moves = "";
  setMovesText();
  rollEl.textContent = "-";
  timerEl.textContent = "-";
  stopTimer();
  startTurnBtn.disabled = false;

  // reset reveal panel
  diceRevealEl.textContent = "?";
  diceRevealEl.className = "diceface muted";
}

function endTurnFailTimeout() {
  // Versus timeout: -1 point
  score -= 1;
  scoreEl.textContent = String(score);
  setMsg("-1 (TIMEOUT)", "bad");
  endTurnCleanup();
  setTimeout(() => setMsg("", "neutral"), 700);
}

// --------- replay + scoring ----------
async function replayMoves(moveStr) {
  animating = true;

  for (const ch of moveStr) {
    const next = canStepFrom(pawn, ch);
    if (!next) break;

    pawn = next;
    dice.roll(ch); // rotates face objects (sym+col together)
    render();

    await new Promise((res) => setTimeout(res, 250));
  }

  animating = false;
}

async function submitIfReady() {
  if (!turnActive) return;
  if (moves.length !== rollN) return;

  // lock immediately to avoid timer race
  turnActive = false;
  stopTimer();

  await replayMoves(moves);

  const cellSym = grid[pawn.r][pawn.c];
  const bottomFace = dice.bottom;
  const delta = rpsScore(bottomFace.sym, cellSym);

  console.log("SCORE CHECK", {
    top: dice.top,
    bottom: dice.bottom,
    cell: cellSym,
    delta,
  });

  score += delta;
  scoreEl.textContent = String(score);

  // reveal bottom 1s (colored)
  renderFaceInto(diceRevealEl, bottomFace);

  if (delta === 1) setMsg("+1 (WIN)", "ok");
  else if (delta === 0) setMsg("0 (DRAW)", "neutral");
  else setMsg("-1 (LOSE)", "bad");

  await new Promise((res) => setTimeout(res, 1000));
  setMsg("", "neutral");

  endTurnCleanup();
}

// --------- turn start ----------
function startTurn() {
  if (animating) return;

  turnSeq += 1;
  const myTurn = turnSeq;

  turnActive = true;
  rollN = rand345();
  moves = "";
  setMovesText();

  rollEl.textContent = String(rollN);
  startTurnBtn.disabled = true;

  // clear message + reveal
  setMsg("", "neutral");
  diceRevealEl.textContent = "?";
  diceRevealEl.className = "diceface muted";

  if (isVersus()) {
    timeLeft = 20;
    timerEl.textContent = String(timeLeft);

    stopTimer();
    timerId = setInterval(() => {
      // ignore old timers
      if (myTurn !== turnSeq) {
        stopTimer();
        return;
      }

      timeLeft -= 1;
      timerEl.textContent = String(timeLeft);

      if (timeLeft <= 0) {
        stopTimer();
        if (turnActive) endTurnFailTimeout();
      }
    }, 1000);
  } else {
    stopTimer();
    timerEl.textContent = "∞";
  }
}

startTurnBtn.addEventListener("click", startTurn);

// update net immediately when switch mode
modeEl.addEventListener("change", () => {
  renderDiceNet();
});

// --------- Mobile D-pad hook (NEW) ----------
function fireKey(key) {
  // key should be like: 'w','a','s','d','Backspace'
  const ev = new KeyboardEvent("keydown", { key });
  window.dispatchEvent(ev);
}

if (dpadEl) {
  // click works on many browsers; touchstart prevents 300ms delay + accidental scroll
  dpadEl.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-key]");
    if (!btn) return;
    fireKey(btn.dataset.key);
  });

  dpadEl.addEventListener(
    "touchstart",
    (e) => {
      const btn = e.target.closest("[data-key]");
      if (!btn) return;
      e.preventDefault(); // avoid ghost click + scroll
      fireKey(btn.dataset.key);
    },
    { passive: false }
  );
}

// --------- input ----------
window.addEventListener("keydown", (e) => {
  const k = e.key.toLowerCase();

  // backspace edits buffer
  if (k === "backspace") {
    if (!turnActive || animating) return;
    e.preventDefault();
    moves = moves.slice(0, -1);
    setMovesText();
    return;
  }

  if (!(k === "w" || k === "a" || k === "s" || k === "d")) return;
  if (!turnActive || animating) return;

  e.preventDefault();

  if (moves.length >= rollN) return;

  // validate out-of-bounds based on virtual end
  const virtualEnd = simulatePath(pawn, moves);
  if (!virtualEnd) return;

  const next = canStepFrom(virtualEnd, k);
  if (!next) return;

  moves += k;
  setMovesText();

  // auto submit when full length
  submitIfReady();
});

// --------- initial render ----------
render();
renderDiceNet();