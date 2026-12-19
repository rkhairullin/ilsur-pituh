import {
  deal,
  play,
  moves,
  turn,
  defending,
  pass,
  bot,
  name,
  suit,
  file,
  pack,
  rank,
} from "./engine.ts";
import { BackgroundMusic } from "../../shared/music/player.ts";

import { rules } from "./rules.js";
import { phrase } from "./phrases.js";
const $ = (id) => document.getElementById(id);
const back = "/durak/back.webp",
  enemy = "/durak/opponent.webp";
const music = new BackgroundMusic(["/durak/lounge.mp3"]);
let cardsAudio;
function rustle(delay) {
  if (!cardsAudio) return;
  const ctx = cardsAudio;
  const buffer = ctx.createBuffer(
    1,
    Math.round(ctx.sampleRate * 0.17),
    ctx.sampleRate,
  );
  const samples = buffer.getChannelData(0);
  // A soft paper slide followed by the edge tapping the felt.
  let low = 0,
    mid = 0;
  for (let i = 0; i < samples.length; i++) {
    const t = i / ctx.sampleRate;
    mid += 0.41 * (Math.random() * 2 - 1 - mid);
    low += 0.12 * (mid - low);
    const slide = Math.exp(-(((t - 0.052) / 0.032) ** 2));
    const tap = Math.exp(-(((t - 0.121) / 0.009) ** 2));
    samples[i] = 0.11 * (mid - low) * slide + 0.22 * low * tap;
  }
  const source = ctx.createBufferSource();
  source.buffer = buffer;
  source.playbackRate.value = 0.88 + Math.random() * 0.24;
  source.connect(ctx.destination);
  source.start(ctx.currentTime + delay / 1000);
}
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
const wait = (ms) =>
  new Promise((done) => setTimeout(done, reduced.matches ? 10 : ms));
let sound = localStorage.getItem("durak-music") !== "off";
let state,
  selected = null,
  busy = true,
  started,
  round,
  drag;
const modal = $("modal"),
  inside = $("inside");
function show(html) {
  inside.innerHTML = html;
  if (!modal.open) modal.showModal();
  inside.scrollTop = modal.scrollTop = 0;
}
function audio() {
  $("music").textContent = sound ? "♫" : "♩̸";
  $("music").setAttribute("aria-pressed", String(sound));
  if (sound && state && !document.hidden) {
    music.start();
    try {
      cardsAudio ??= new AudioContext();
      void cardsAudio.resume().catch(() => {});
    } catch {
      // The round can continue without Web Audio.
    }
  } else {
    music.pause();
    void cardsAudio?.close().catch(() => {});
    cardsAudio = undefined;
  }
}
$("music").onclick = () => {
  sound = !sound;
  localStorage.setItem("durak-music", sound ? "on" : "off");
  audio();
};
document.addEventListener("visibilitychange", audio);

let voice =
  localStorage.getItem("durak-voice") === "on" && !!window.speechSynthesis;
function say(event) {
  const text = phrase(event);
  if (voice && !document.hidden) {
    const msg = new SpeechSynthesisUtterance(text);
    msg.lang = "ru-RU";
    speechSynthesis.cancel();
    speechSynthesis.speak(msg);
  }
  return text;
}
function voiceControl() {
  if (!window.speechSynthesis) return;
  const button = document.createElement("button");
  const label = () =>
    (button.textContent = "Голос Ильсура · " + (voice ? "вкл" : "выкл"));
  button.onclick = () => {
    voice = !voice;
    localStorage.setItem("durak-voice", voice ? "on" : "off");
    label();
    if (voice) $("bubble").textContent = say("hello");
    else speechSynthesis.cancel();
  };
  label();
  $("how").after(button);
}
const links =
  '<button id="how">Как играть</button><a target="_blank" href="/durak/rating">Рейтинг игроков ↗</a><a href="/">Все игры</a>';
function help() {
  show(
    '<div id="rules">' +
      rules +
      '</div><button class="primary" id="close">Понятно</button>',
  );
  $("close").onclick = () => (state ? modal.close() : welcome());
}
$("help").onclick = help;
$("menu").onclick = () => {
  show(
    '<h2>Пауза</h2><button class="primary" id="close">Продолжить</button><button id="again">Сдать заново</button>' +
      links,
  );
  $("close").onclick = () => modal.close();
  $("how").onclick = help;
  voiceControl();
  $("again").onclick = () => {
    show(
      '<h2>Завершить партию?</h2><p>Текущая игра не попадёт в рейтинг.</p><button class="primary" id="keep">Продолжить</button><button id="restart">Начать заново</button>',
    );
    $("keep").onclick = () => modal.close();
    $("restart").onclick = () => location.reload();
  };
};
modal.oncancel = (e) => {
  if (!state || state.result !== null) e.preventDefault();
};
function welcome() {
  show(
    '<img class="hero" src="' +
      enemy +
      '" alt="Ильсур"><h1>Дурак</h1><small>Подкидной · 36 карт</small><button class="primary" id="go">Раздать карты</button>' +
      links,
  );
  $("go").onclick = start;
  $("how").onclick = help;
}
async function load() {
  show(
    '<h2>Тасуем колоду…</h2><progress max="38" value="0"></progress><small id="progress">Готовим стол</small>',
  );
  let count = 0;
  try {
    await Promise.all(
      [enemy, back, ...pack.map(file)].map(async (url) => {
        const image = new Image();
        image.src = url;
        await image.decode();
        if ($("progress")) {
          inside.querySelector("progress").value = ++count;
          $("progress").textContent = count + " из 38";
        }
      }),
    );
    if (sound) void music.preload();
    welcome();
  } catch {
    show(
      '<h2>Не все карты загрузились</h2><button class="primary" id="retry">Повторить</button>',
    );
    $("retry").onclick = load;
  }
}
const img = (c) =>
  '<img class="card" draggable="false" alt="' +
  (c === null ? "Рубашка" : name(c)) +
  '" src="' +
  (c === null ? back : file(c)) +
  '">';
function piles() {
  const { deck, trump, out, hands } = state;
  $("count").textContent = "Ильсур · " + hands[1].length;
  $("stock").innerHTML =
    '<div class="pile">' +
    (deck.length ? img(deck.at(-1)) : "") +
    (deck.length > 1 ? img(null) : "") +
    '</div><div class="label"><i class="' +
    (trump % 2 ? "" : "red") +
    '">' +
    "♥♣♦♠"[trump] +
    "</i> · " +
    deck.length +
    "</div>";
  $("discard").innerHTML =
    '<div class="pile">' +
    (out.length ? img(null) + img(null) : "") +
    '</div><div class="label">Бито · ' +
    out.length +
    "</div>";
}
function layout() {
  const hand = $("hand"),
    w = hand.clientWidth,
    h = hand.clientHeight,
    n = hand.children.length;
  if (!n) return;
  const cap = Math.max(8, Math.floor(w / 43)),
    rows = Math.ceil(n / cap),
    cols = Math.ceil(n / rows);
  const size = Math.min(
    w * 0.31,
    h / (1.4 + 0.56 * (rows - 1)),
    w / (1 + 0.42 * (cols - 1)),
  );
  const dy = rows === 1 ? 0 : (h - size * 1.4) / (rows - 1);
  const buttons = Array.from(hand.children);
  const index = buttons.findIndex((el) => el.classList.contains("selected"));
  // Reserve a full card width without covering adjacent corner indices.
  const spread =
    rows === 1 && index >= 0 && index < n - 1 && n > 2 && w < size * n;
  buttons.forEach((el, i) => {
    const row = Math.floor(i / cols),
      len = Math.min(cols, n - row * cols),
      gap = spread
        ? (w - 2 * size) / (n - 2)
        : Math.min(size * 1.04, (w - size) / Math.max(1, len - 1));
    const left = spread
      ? i * gap + (i > index ? size - gap : 0)
      : (w - size - gap * (len - 1)) / 2 + (i % cols) * gap;
    Object.assign(el.style, {
      width: size + "px",
      height: size * 1.4 + "px",
      left: left + "px",
      top: (rows === 1 ? h - size * 1.4 : dy * row) + "px",
    });
  });
}
new ResizeObserver(layout).observe($("hand"));
function render() {
  piles();
  let table = "";
  const cards = state.table;
  for (let i = 0; i < cards.length;) {
    const paired = i + 1 < (state.taking || cards.length);
    table +=
      '<div class="pair">' +
      img(cards[i++]) +
      (paired ? img(cards[i++]) : "") +
      "</div>";
  }
  $("table").innerHTML = table;
  $("table").classList.toggle("crowded", $("table").children.length > 3);
  const cost = (c) => (suit(c) === state.trump ? 4 : suit(c)) * 10 + rank(c);
  $("hand").innerHTML = [...state.hands[0]]
    .sort((a, b) => cost(a) - cost(b))
    .map((c) => '<button data-c="' + c + '">' + img(c) + "</button>")
    .join("");
  controls();
}
function controls() {
  const human = turn(state) === 0 && !busy,
    legal = moves(state),
    def = defending(state),
    first = !state.table.length;
  const choice = selected !== null;
  for (const el of $("hand").children) {
    const c = +el.dataset.c;
    el.className =
      choice && selected === c
        ? "selected"
        : human && !legal.includes(c)
          ? "muted"
          : "";
    el.disabled = !human || !legal.includes(c);
  }
  layout();
  $("status").textContent =
    (human ? "Твой ход" : "Ильсур") + " · У тебя " + state.hands[0].length;
  $("hint").textContent = !human
    ? "Идёт игра…"
    : choice
      ? "Выбрано " + name(selected)
      : first
        ? "Выбери карту"
        : def
          ? legal.length === 1
            ? "Крыть нечем"
            : "Побей " + name(state.table.at(-1))
          : state.taking
            ? "Ильсур берёт"
            : legal.length === 1
              ? "Можно завершить"
              : "Подкинешь ещё?";
  const action = $("action");
  action.disabled = !human || (!choice && first);
  action.dataset.move = choice
    ? first || def
      ? "play"
      : "throw"
    : def
      ? "take"
      : state.taking
        ? "pass"
        : "discard";
  action.textContent = choice
    ? def
      ? "Побить"
      : first
        ? "Ходить"
        : "Подкинуть"
    : def
      ? "Взять"
      : state.taking
        ? "Пас"
        : "Бито";
}
$("action").onclick = () => step(selected ?? pass);
const cardEl = (c) => $("hand").querySelector('[data-c="' + c + '"]');
$("hand").onpointerdown = (e) => {
  const el = e.target.closest("button:enabled");
  if (!el || busy || !e.isPrimary) return;
  el.setPointerCapture(e.pointerId);
  drag = { el, y: e.clientY, x: e.clientX };
};
$("hand").onpointermove = (e) => {
  if (!drag || !e.isPrimary) return;
  const dy = e.clientY - drag.y;
  if (dy >= -8) {
    drag.el.style.transform = "";
    return;
  }
  Object.assign(drag.el.style, {
    zIndex: 10,
    transition: "none",
    transform: "translate(" + (e.clientX - drag.x) + "px," + dy + "px)",
  });
};
function release(e) {
  if (!drag || !e.isPrimary) return;
  const { el, y } = drag;
  const from = rect(el);
  drag = null;
  el.style.transform = el.style.transition = el.style.zIndex = "";
  if (e.type === "pointerup" && e.clientY < y - 42) step(+el.dataset.c, from);
}
$("hand").onpointerup = $("hand").onpointercancel = release;
$("hand").onclick = (e) => {
  const el = e.target.closest("button:enabled");
  if (!el || busy) return;
  const c = +el.dataset.c;
  if (selected === c) step(c);
  else {
    selected = c;
    controls();
  }
};
$("felt").onclick = (e) => {
  if (!e.target.closest("button") && selected !== null) {
    selected = null;
    controls();
  }
};
function rect(el) {
  return el.getBoundingClientRect();
}
async function fly(src, from, to, delay = 0, duration = 300) {
  rustle(delay);
  if (reduced.matches || !from || !to) return;
  const node = new Image();
  node.src = src;
  Object.assign(node.style, {
    position: "fixed",
    left: "0",
    top: "0",
    width: "80px",
    pointerEvents: "none",
    zIndex: 20,
    filter: "drop-shadow(2px 5px 6px #0006)",
  });
  document.body.append(node);
  const pose = (r, angle) =>
    "translate(" +
    (r.x + r.width / 2 - 40) +
    "px," +
    (r.y + r.height / 2 - 56) +
    "px) rotate(" +
    angle +
    "deg) scale(" +
    Math.min(r.width / 80, r.height / 112) +
    ")";
  await node.animate(
    [{ transform: pose(from, -12) }, { transform: pose(to, 3) }],
    { duration, delay, fill: "both", easing: "ease-out" },
  ).finished;
  node.remove();
}
async function draw(list) {
  const from = rect($("stock").firstChild);
  await Promise.all(
    list.map(async ([side, c], i) => {
      const el = side ? $("enemy") : cardEl(c);
      if (!side) el.style.visibility = "hidden";
      await fly(back, from, rect(el), i * 85, 260);
      el.style.visibility = "";
    }),
  );
}
function post(id, body) {
  return fetch("/api/games/durak/rounds/" + id, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(8000),
  })
    .then((r) => r.ok)
    .catch(() => false);
}
async function start() {
  modal.close();
  busy = true;
  selected = null;
  const cards = deal();
  state = cards;
  audio();
  round =
    crypto.randomUUID?.() ??
    Array.from(
      crypto.getRandomValues(new Uint8Array(16)),
      (v, i) =>
        ([4, 6, 8, 10].includes(i) ? "-" : "") +
        v.toString(16).padStart(2, "0"),
    ).join("");
  started = post(round, {});
  $("bubble").textContent = say("hello");
  render();
  await draw(
    cards.hands[0].flatMap((c, i) => [
      [0, c],
      [1, cards.hands[1][i]],
    ]),
  );
  await next();
}
async function next() {
  if (state.result !== null) {
    finish();
    return;
  }
  if (turn(state) === 0) {
    busy = false;
    controls();
    return;
  }
  await wait(720);
  while (modal.open || document.hidden)
    await new Promise((done) => setTimeout(done, 150));
  await step(bot(state));
}
async function step(c, origin) {
  const side = turn(state);
  if ((busy && !side) || !moves(state).includes(c)) return;
  busy = true;
  selected = null;
  controls();
  const defend = defending(state),
    taking = state.taking;
  if ((side && !(taking && c === pass)) || (defend && c === pass))
    $("bubble").textContent = say(
      c === pass
        ? defend
          ? side
            ? "take"
            : "tease"
          : "pass"
        : defend
          ? "beat"
          : state.table.length
            ? "more"
            : "attack",
    );
  if (c !== pass) {
    const el = side ? $("enemy") : cardEl(c),
      from = origin ?? rect(el);
    play(state, c);
    render();
    const dest = $("table").lastChild.lastChild;
    dest.style.visibility = "hidden";
    await fly(file(c), from, rect(dest));
    dest.style.visibility = "";
  } else if (defend) {
    play(state, c);
    render();
    await wait(320);
  } else {
    const dest = rect(
      taking ? $(side ? "hand" : "enemy") : $("discard").firstChild,
    );
    const list = [...$("table").querySelectorAll("img")];
    await Promise.all(
      list.map(async (el, i) => {
        el.style.visibility = "hidden";
        await fly(el.src, rect(el), dest, i * 35);
      }),
    );
    const before = state.deck.slice();
    play(state, c);
    render();
    await draw(
      before
        .slice(0, before.length - state.deck.length)
        .map((card) => [state.hands[0].includes(card) ? 0 : 1, card]),
    );
  }
  await next();
}
function finish() {
  const result = state.result,
    caught = result === 0 ? state.hands[1].length : 0;
  const score = result === 0 ? 100 + 10 * caught : result === 1 ? 0 : 50;
  const id = round;
  show(
    "<h2>" +
      (result === 0 ? "Победа!" : result === 1 ? "Ильсур победил" : "Ничья") +
      "</h2><p>«" +
      say(result === 0 ? "lose" : result === 1 ? "win" : "draw") +
      "»</p><strong>" +
      score +
      ' очков</strong><p id="saved">Сохраняем результат…</p><button id="go" class="primary">Ещё партию</button><a target="_blank" href="/durak/rating">Рейтинг игроков ↗</a><a href="/">Все игры</a>',
  );
  $("go").onclick = start;
  started.then(async (ok) => {
    const saved =
      (ok || (await post(id, {}))) && (await post(id, { caught, score }));
    if (round === id && $("saved"))
      $("saved").textContent = saved
        ? "Результат в рейтинге"
        : "Не удалось сохранить результат";
  });
}
audio();
load();
