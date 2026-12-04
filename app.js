"use strict";

const byId = (id) => document.getElementById(id);
const wheel = byId("wheel");
const wheelSky = byId("wheel-sky");
const form = byId("cast");
const recipientInput = byId("recipient");
const spin = byId("spin");
const stardust = byId("stardust");
const copy = byId("copy");
const copyActions = byId("copy-actions");
const copyFeedback = byId("copy-feedback");
const manualCopy = byId("manual-copy");
const resultLabel = byId("result-label");
const resultTitle = byId("result-title");
const resultText = byId("result-text");
const seal = byId("seal");
const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");

const sparklePath = "M0 -10Q2 -2 10 0Q2 2 0 10Q-2 2 -10 0Q-2 -2 0 -10Z";
const emblems = {
  moon: [
    "M1 -17A16 16 0 1 0 15 9Q-6 13 1 -17Z",
    "M11 -16q0 6 6 6q-6 0-6 6q0-6-6-6q6 0 6-6Z",
  ],
  chalice: [
    "M-14 -14H14C13 2 6 5 0 5S-13 2 -14 -14Z",
    "M0 5v10m-9 2h18m-21-26h24",
  ],
  hourglass: [
    "M-12 -16h24m-24 32h24M-9 -16v5q0 5 9 11q9 6 9 11v5m0-32v5q0 5-9 11q-9 6-9 11v5",
    "M-7 14L0 6l7 8Z",
  ],
  crystalBall: [
    "M-9 9a13 13 0 1 1 18 0m-16-3q-4-4-2-9",
    "M-9 10H9l4 6h-26Z",
    "M-4 -1h.1m3.9 0h.1m3.9 0h.1",
  ],
  cards: [
    "M-7 -16l-11 5l8 24l5 -2M-3 -17h17v30H-3Z",
    "M5 -12q0 8 6 10q-6 2-6 10q0-8-6-10q6-2 6-10Z",
  ],
  palm: [
    "M-7 16Q-15 9-16 0q1-3 4-1l4 5l-3-15q0-4 4-3l4 12l-1-15q2-4 5-1L3-3l2-13q2-3 5-1L9-1l3-10q3-3 5 0L14 4q-1 7-6 12Z",
    "M-5 5q6-5 12 0q-6 6-12 0Zm6 0h.1",
  ],
};

const slice = 360 / categories.length;
const deck = categories.flatMap((category, index) =>
  category.curses.map(([title, text]) => ({ index, title, text })),
);
let remaining = [];
let lastCurse;
let rotation = 0;
let copyText = "";
let spinning = false;

function svg(tag, attributes, text = "") {
  const node = document.createElementNS("http://www.w3.org/2000/svg", tag);
  for (const [key, value] of Object.entries(attributes)) node.setAttribute(key, value);
  if (text) node.textContent = text;
  return node;
}

function point(angle, radius) {
  const radians = (angle - 90) * Math.PI / 180;
  return [210 + radius * Math.cos(radians), 210 + radius * Math.sin(radians)];
}

function renderWheel() {
  categories.forEach(({ name, symbol, color }, index) => {
    const angle = slice * index;
    const start = point(angle - slice / 2, 210);
    const end = point(angle + slice / 2, 210);
    const [x, y] = point(angle, 138);
    const group = svg("g", { transform: `translate(${x} ${y}) rotate(${angle})` });
    const icon = svg("g", { class: "wheel-icon", transform: "translate(0 -10) scale(1.35)" });
    for (const d of emblems[symbol]) icon.append(svg("path", { d }));
    group.append(
      icon,
      svg("text", { "text-anchor": "middle", y: 29 }, name),
    );
    wheel.append(
      svg("path", {
        d: `M210 210 L${start.join(" ")} A210 210 0 0 1 ${end.join(" ")} Z`,
        fill: color, stroke: "#d5a963", "stroke-width": 2,
      }),
      group,
    );
  });
}

function renderWheelSky() {
  const frame = wheel.parentElement;
  const radius = frame.offsetWidth / 2;
  const centerX = frame.offsetLeft + radius;
  const stars = document.createDocumentFragment();
  for (let row = 0; row < 20; row++) {
    const dy = radius * (-.68 + row * .08);
    const y = frame.offsetTop + radius + dy;
    // Fit three stars on each side between the arch border and the wheel's edge.
    const edge = Math.sqrt((radius + 8) ** 2 - dy ** 2);
    for (const [side, border] of [[-1, 17], [1, wheelSky.clientWidth - 17]]) {
      for (let col = 0; col < 3; col++) {
        const fraction = (col + .3 + ((row * 7 + col * 3 + side + 1) % 5) * .1) / 3;
        const x = border + (centerX + side * edge - border) * fraction;
        const size = .19 + ((row * 5 + col * 7 + side + 1) % 6) * .042;
        stars.append(svg("path", {
          d: sparklePath,
          transform: `translate(${x} ${y}) scale(${size})`,
        }));
      }
    }
  }
  wheelSky.replaceChildren(stars);
}

function renderSpellbook() {
  byId("curse-count").textContent = `· ${deck.length} tiny curses`;
  for (const category of categories) {
    const section = document.createElement("section");
    const heading = document.createElement("h3");
    const list = document.createElement("ul");
    heading.textContent = category.name;
    for (const [title, text] of category.curses) {
      const item = document.createElement("li");
      const name = document.createElement("strong");
      name.textContent = title;
      item.append(name, ` — ${text}`);
      list.append(item);
    }
    section.append(heading, list);
    byId("catalog").append(section);
  }
}

function renderStardust() {
  for (let i = 0; i < 16; i++) {
    const [x, y] = point(i * 22.5 + 9, i % 2 ? 158 : 185);
    stardust.append(svg("path", {
      d: sparklePath,
      transform: `translate(${x} ${y}) scale(${i % 2 ? .65 : 1})`,
    }));
  }
}

function drawCurse() {
  if (!remaining.length) remaining = [...deck];
  // Don't repeat the last card at the boundary between two rounds.
  const previous = remaining.indexOf(lastCurse);
  let index = Math.floor(Math.random() * (remaining.length - Number(previous !== -1)));
  if (previous !== -1 && index >= previous) index++;
  [lastCurse] = remaining.splice(index, 1);
  return lastCurse;
}

recipientInput.addEventListener("input", () => recipientInput.setCustomValidity(""));

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (spinning || spin.disabled) return;
  const recipient = recipientInput.value.trim();
  if (!recipient) {
    recipientInput.setCustomValidity("Enter a first name or nickname before spinning.");
    recipientInput.reportValidity();
    return;
  }

  const curse = drawCurse();
  const target = (360 - curse.index * slice) % 360;
  const finish = rotation + 5 * 360 + (360 + target - rotation) % 360;
  spinning = true;
  spin.setAttribute("aria-disabled", "true");
  spin.setAttribute("aria-label", "Spinning the Wheel of Destiny");
  copyText = "";
  copyActions.hidden = true;
  manualCopy.hidden = true;
  manualCopy.value = "";
  copyFeedback.textContent = "";
  resultLabel.textContent = "FORTUNE TICKET";
  resultTitle.textContent = "The wheel is deciding…";
  resultText.textContent = "";
  seal.textContent = "☾";

  wheel.style.transform = `rotate(${target}deg)`;
  if (!reducedMotion.matches) {
    await wheel.animate(
      [{ transform: `rotate(${rotation}deg)` }, { transform: `rotate(${finish}deg)` }],
      { duration: 2500, easing: "cubic-bezier(.15, .68, .18, 1)" },
    ).finished;
  }
  rotation = target;

  resultLabel.textContent = `For ${recipient}`;
  resultTitle.textContent = curse.title;
  resultText.textContent = curse.text;
  seal.textContent = "✦";
  copyText = `✦ A tiny curse for ${recipient}: ${curse.title}\n${curse.text}\n— Sarah's Cute Lil Curses`;
  copyActions.hidden = false;
  spin.setAttribute("aria-label", "Spin the Wheel of Destiny again");
  spinning = false;
  spin.removeAttribute("aria-disabled");
  if (!reducedMotion.matches) {
    stardust.animate(
      [
        { transform: "scale(.35) rotate(-12deg)", opacity: 0 },
        { opacity: 1, offset: .24 },
        { transform: "scale(1.3) rotate(12deg)", opacity: 0 },
      ],
      { duration: 850, easing: "ease-out" },
    );
  }
  if (document.activeElement === spin || document.activeElement === document.body || form.contains(document.activeElement)) {
    document.querySelector(".ticket").scrollIntoView({ block: "nearest" });
  }
});

copy.addEventListener("click", async () => {
  const message = copyText;
  try {
    await navigator.clipboard.writeText(message);
    if (message !== copyText) return;
    manualCopy.hidden = true;
    copyFeedback.textContent = "Copied!";
  } catch {
    if (message !== copyText) return;
    manualCopy.value = message;
    manualCopy.hidden = false;
    manualCopy.focus();
    manualCopy.select();
    copyFeedback.textContent = "Clipboard unavailable. Copy the selected text.";
  }
});

document.querySelector('a[href="#spellbook"]').addEventListener("click", () => {
  byId("spellbook").open = true;
});

renderWheel();
new ResizeObserver(renderWheelSky).observe(wheelSky);
renderSpellbook();
renderStardust();
spin.disabled = false;
