// The postcard as a PNG. Canvas lives here so the dialog stays plain React.

import { fromKey, fullDate, shortDate } from "./dates";
import { moodById } from "./moods";

const MIST = "#ECF0EE";
const PAPER = "#FBFCFA";
const INK = "#1E2925";
const MUTED = "#5B6A64";
const LINE = "#D3DDD8";
const ACCENT = "#3E6B5A";
const ACCENT_DEEP = "#2E5445";
const GOLD = "#E8B04B";
const GOLD_DEEP = "#A97F2F";

const SANS = '"Schibsted Grotesk Variable", "Segoe UI", system-ui, sans-serif';
const SERIF = '"Literata Variable", Georgia, serif';

const sans = (weight, size) => `${weight} ${size}px ${SANS}`;
const serif = (weight, size) => `${weight} ${size}px ${SERIF}`;

function rounded(ctx, x, y, width, height, radius) {
  const r = Math.min(radius, width / 2, height / 2);
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + width, y, x + width, y + height, r);
  ctx.arcTo(x + width, y + height, x, y + height, r);
  ctx.arcTo(x, y + height, x, y, r);
  ctx.arcTo(x, y, x + width, y, r);
  ctx.closePath();
}

function ellipse(ctx, x, y, rx, ry, rotation = 0) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, rotation, 0, Math.PI * 2);
  ctx.fill();
}

function wrapLines(ctx, text, maxWidth, maxLines) {
  const lines = wrapAll(ctx, text, maxWidth);
  if (lines.length <= maxLines) return lines;

  const kept = lines.slice(0, maxLines);
  let last = kept[maxLines - 1];
  while (last.length > 1 && ctx.measureText(`${last}…`).width > maxWidth) {
    last = last.slice(0, -1);
  }
  kept[maxLines - 1] = `${last.trimEnd()}…`;
  return kept;
}

function wrapAll(ctx, text, maxWidth) {
  const words = String(text)
    .replace(/\s+/g, " ")
    .trim()
    .split(" ")
    .filter(Boolean);
  if (words.length === 0) return [];

  const lines = [];
  let line = "";
  for (const word of words) {
    const next = line ? `${line} ${word}` : word;
    if (!line || ctx.measureText(next).width <= maxWidth) line = next;
    else {
      lines.push(line);
      line = word;
    }
  }
  if (line) lines.push(line);
  return lines;
}

function drawPandaStamp(ctx, cx, cy, radius) {
  ctx.save();

  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.fillStyle = "#F7F3EA";
  ctx.fill();
  ctx.setLineDash([9, 7]);
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = ACCENT;
  ctx.stroke();
  ctx.setLineDash([]);

  ctx.fillStyle = INK;
  ellipse(ctx, cx - radius * 0.55, cy - radius * 0.6, radius * 0.28, radius * 0.28);
  ellipse(ctx, cx + radius * 0.55, cy - radius * 0.6, radius * 0.28, radius * 0.28);

  ctx.fillStyle = "#F7F3EA";
  ellipse(ctx, cx, cy + radius * 0.05, radius * 0.68, radius * 0.58);

  ctx.fillStyle = "#22302B";
  ellipse(ctx, cx - radius * 0.3, cy + radius * 0.02, radius * 0.21, radius * 0.27, 0.24);
  ellipse(ctx, cx + radius * 0.3, cy + radius * 0.02, radius * 0.21, radius * 0.27, -0.24);

  ctx.fillStyle = "#FFFFFF";
  ellipse(ctx, cx - radius * 0.28, cy + radius * 0.07, radius * 0.065, radius * 0.065);
  ellipse(ctx, cx + radius * 0.28, cy + radius * 0.07, radius * 0.065, radius * 0.065);

  ctx.fillStyle = INK;
  ctx.beginPath();
  ctx.moveTo(cx - radius * 0.07, cy + radius * 0.34);
  ctx.quadraticCurveTo(
    cx,
    cy + radius * 0.27,
    cx + radius * 0.07,
    cy + radius * 0.34
  );
  ctx.quadraticCurveTo(cx, cy + radius * 0.44, cx - radius * 0.07, cy + radius * 0.34);
  ctx.fill();

  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.8;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(cx, cy + radius * 0.43);
  ctx.quadraticCurveTo(
    cx - radius * 0.1,
    cy + radius * 0.56,
    cx - radius * 0.2,
    cy + radius * 0.46
  );
  ctx.moveTo(cx, cy + radius * 0.43);
  ctx.quadraticCurveTo(
    cx + radius * 0.1,
    cy + radius * 0.56,
    cx + radius * 0.2,
    cy + radius * 0.46
  );
  ctx.stroke();

  ctx.fillStyle = "rgba(233, 180, 168, 0.5)";
  ellipse(ctx, cx - radius * 0.46, cy + radius * 0.32, radius * 0.09, radius * 0.06);
  ellipse(ctx, cx + radius * 0.46, cy + radius * 0.32, radius * 0.09, radius * 0.06);

  ctx.restore();
}

function drawCard(ctx, card) {
  const W = 1080;
  const H = 1350;

  ctx.fillStyle = MIST;
  ctx.fillRect(0, 0, W, H);

  ctx.fillStyle = "rgba(30, 41, 37, 0.09)";
  for (let x = 18; x < W; x += 36) {
    for (let y = 18; y < H; y += 36) {
      ctx.beginPath();
      ctx.arc(x, y, 1.1, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  ctx.save();
  ctx.shadowColor = "rgba(30, 41, 37, 0.18)";
  ctx.shadowBlur = 36;
  ctx.shadowOffsetY = 12;
  rounded(ctx, 54, 54, W - 108, H - 108, 26);
  ctx.fillStyle = PAPER;
  ctx.fill();
  ctx.restore();

  rounded(ctx, 54, 54, W - 108, H - 108, 26);
  ctx.strokeStyle = LINE;
  ctx.lineWidth = 2;
  ctx.stroke();

  // Brand mark and name.
  ctx.save();
  ctx.translate(150, 150);
  ctx.rotate(-0.14);
  rounded(ctx, -9, -9, 18, 18, 5);
  ctx.fillStyle = ACCENT;
  ctx.fill();
  ctx.restore();

  ctx.fillStyle = INK;
  ctx.font = sans(650, 34);
  ctx.textBaseline = "alphabetic";
  ctx.fillText("Build log", 178, 162);

  ctx.fillStyle = MUTED;
  ctx.font = sans(500, 26);
  ctx.textAlign = "right";
  ctx.fillText(`Week of ${card.label}`, 930, 162);
  ctx.textAlign = "left";

  drawPandaStamp(ctx, 870, 330, 88);

  // The number is the headline.
  ctx.fillStyle = INK;
  ctx.font = sans(700, 150);
  ctx.fillText(String(card.daysWritten), 150, 414);
  const numberWidth = ctx.measureText(String(card.daysWritten)).width;

  ctx.fillStyle = MUTED;
  ctx.font = sans(500, 38);
  ctx.fillText(
    card.daysWritten === 1 ? "day written" : "days written",
    150 + numberWidth + 22,
    400
  );

  const projectText =
    card.projects.length === 0
      ? "No projects tagged"
      : card.projects.length === 1
        ? `In ${card.projects[0]}`
        : card.projects.length === 2
          ? `In ${card.projects[0]} and ${card.projects[1]}`
          : `Across ${card.projects.length} projects`;
  ctx.font = sans(500, 30);
  ctx.fillText(
    `${card.entries} ${card.entries === 1 ? "entry" : "entries"}. ${projectText}.`,
    150,
    470
  );

  // Seven days, one tile each.
  const cell = 104;
  const gap = 14;
  const startX = (W - (cell * 7 + gap * 6)) / 2;
  const top = 548;

  card.days.forEach((day, index) => {
    const x = startX + index * (cell + gap);
    rounded(ctx, x, top, cell, cell, 18);
    if (day.count > 1) ctx.fillStyle = ACCENT_DEEP;
    else if (day.count === 1) ctx.fillStyle = ACCENT;
    else ctx.fillStyle = "#E6EBE8";
    ctx.fill();

    ctx.fillStyle = day.count > 0 ? "#F2F7F3" : MUTED;
    ctx.font = sans(600, 34);
    ctx.textAlign = "center";
    ctx.fillText(String(day.day), x + cell / 2, top + 62);

    ctx.fillStyle = MUTED;
    ctx.font = sans(600, 21);
    ctx.fillText(day.name, x + cell / 2, top + cell + 32);
    ctx.textAlign = "left";

    if (day.isRest) {
      ctx.beginPath();
      ctx.moveTo(x + cell, top);
      ctx.lineTo(x + cell, top + 22);
      ctx.lineTo(x + cell - 22, top);
      ctx.closePath();
      ctx.fillStyle = GOLD;
      ctx.fill();
    }

    if (day.isToday) {
      rounded(ctx, x + 1.5, top + 1.5, cell - 3, cell - 3, 17);
      ctx.strokeStyle = GOLD_DEEP;
      ctx.lineWidth = 3;
      ctx.stroke();
    }
  });

  ctx.strokeStyle = LINE;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(150, 752);
  ctx.lineTo(930, 752);
  ctx.stroke();

  ctx.fillStyle = MUTED;
  ctx.font = sans(600, 24);
  ctx.fillText(
    card.best ? "Best line of the week" : "One line from the week",
    150,
    814
  );

  const quote = card.line || "Nothing written this week yet.";
  ctx.fillStyle = card.line ? INK : MUTED;
  ctx.font = serif(500, 40);
  const lines = wrapLines(ctx, quote, 780, 4);
  lines.forEach((line, index) => {
    ctx.fillText(line, 150, 876 + index * 58);
  });

  if (card.lineDate) {
    ctx.fillStyle = MUTED;
    ctx.font = sans(500, 24);
    ctx.fillText(
      shortDate.format(fromKey(card.lineDate)),
      150,
      876 + lines.length * 58 + 8
    );
  }

  ctx.strokeStyle = LINE;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(150, 1138);
  ctx.lineTo(930, 1138);
  ctx.stroke();

  ctx.fillStyle = MUTED;
  ctx.font = sans(500, 23);
  ctx.fillText("Saved in the browser. Nothing leaves the machine.", 150, 1194);
  ctx.fillText("venkatesh-6921.github.io/build-log", 150, 1234);
}

function drawStar(ctx, cx, cy, outer) {
  ctx.beginPath();
  for (let index = 0; index < 10; index += 1) {
    const radius = index % 2 === 0 ? outer : outer * 0.46;
    const angle = -Math.PI / 2 + (index * Math.PI) / 5;
    const x = cx + Math.cos(angle) * radius;
    const y = cy + Math.sin(angle) * radius;
    if (index === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.fill();
}

function drawQuoteCard(ctx, entry) {
  const W = 1080;
  const H = 1350;

  ctx.fillStyle = MIST;
  ctx.fillRect(0, 0, W, H);

  ctx.fillStyle = "rgba(30, 41, 37, 0.09)";
  for (let x = 18; x < W; x += 36) {
    for (let y = 18; y < H; y += 36) {
      ctx.beginPath();
      ctx.arc(x, y, 1.1, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  ctx.save();
  ctx.shadowColor = "rgba(30, 41, 37, 0.18)";
  ctx.shadowBlur = 36;
  ctx.shadowOffsetY = 12;
  rounded(ctx, 54, 54, W - 108, H - 108, 26);
  ctx.fillStyle = PAPER;
  ctx.fill();
  ctx.restore();

  rounded(ctx, 54, 54, W - 108, H - 108, 26);
  ctx.strokeStyle = LINE;
  ctx.lineWidth = 2;
  ctx.stroke();

  // Brand mark and name.
  ctx.save();
  ctx.translate(150, 150);
  ctx.rotate(-0.14);
  rounded(ctx, -9, -9, 18, 18, 5);
  ctx.fillStyle = ACCENT;
  ctx.fill();
  ctx.restore();

  ctx.fillStyle = INK;
  ctx.font = sans(650, 34);
  ctx.textBaseline = "alphabetic";
  ctx.fillText("Build log", 178, 162);

  ctx.fillStyle = MUTED;
  ctx.font = sans(500, 24);
  ctx.textAlign = "right";
  ctx.fillText(fullDate.format(fromKey(entry.date)), 930, 162);
  ctx.textAlign = "left";

  drawPandaStamp(ctx, 870, 300, 84);

  ctx.font = sans(600, 23);
  if (entry.best) {
    ctx.fillStyle = GOLD_DEEP;
    drawStar(ctx, 160, 310, 11);
    ctx.fillText("Best line", 180, 318);
  } else {
    ctx.fillStyle = MUTED;
    ctx.fillText("From the log", 150, 318);
  }

  const maxWidth = 780;
  const maxHeight = 560;
  let size = 58;
  let lines = [];
  let lineHeight = Math.round(size * 1.3);
  for (;;) {
    ctx.font = serif(500, size);
    lines = wrapAll(ctx, entry.text, maxWidth);
    lineHeight = Math.round(size * 1.3);
    if (lines.length * lineHeight <= maxHeight || size <= 30) break;
    size -= 4;
  }

  const maxLines = Math.max(1, Math.floor(maxHeight / lineHeight));
  if (lines.length > maxLines) {
    lines = lines.slice(0, maxLines);
    let last = lines[maxLines - 1];
    while (
      last.length > 1 &&
      ctx.measureText(`${last}…`).width > maxWidth
    ) {
      last = last.slice(0, -1);
    }
    lines[maxLines - 1] = `${last.trimEnd()}…`;
  }

  const block = lines.length * lineHeight;
  const quoteTop = 430 + Math.min(90, Math.max(0, (maxHeight - block) / 2));
  ctx.fillStyle = INK;
  ctx.font = serif(500, size);
  ctx.textBaseline = "top";
  lines.forEach((line, index) => {
    ctx.fillText(line, 150, quoteTop + index * lineHeight);
  });
  ctx.textBaseline = "alphabetic";

  ctx.strokeStyle = LINE;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(150, 1046);
  ctx.lineTo(930, 1046);
  ctx.stroke();

  const bits = [];
  if (entry.project) bits.push(entry.project);
  const mood = moodById(entry.mood);
  if (mood) bits.push(`Felt ${mood.label.toLowerCase()}`);
  if (bits.length) {
    ctx.fillStyle = ACCENT_DEEP;
    ctx.font = sans(600, 26);
    ctx.fillText(bits.join("  ·  "), 150, 1112);
  }

  ctx.fillStyle = MUTED;
  ctx.font = sans(500, 23);
  ctx.fillText("Saved in the browser. Nothing leaves the machine.", 150, 1208);
  ctx.fillText("venkatesh-6921.github.io/build-log", 150, 1248);
}

async function cardBlob(draw, label) {
  if (document.fonts?.ready) {
    try {
      await document.fonts.ready;
    } catch {
      // A fallback font still makes a readable card.
    }
  }

  const canvas = document.createElement("canvas");
  canvas.width = 1080;
  canvas.height = 1350;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error(`This browser cannot draw the ${label}.`);

  draw(ctx);

  const blob = await new Promise((resolve) => canvas.toBlob(resolve, "image/png"));
  if (!blob) throw new Error(`The ${label} image could not be made.`);
  return blob;
}

async function saveBlobPng(blob, filename) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.append(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export async function downloadPostcard(card) {
  const blob = await cardBlob((ctx) => drawCard(ctx, card), "postcard");
  await saveBlobPng(blob, `build-log-week-${card.end}.png`);
}

export async function downloadQuoteCard(entry) {
  if (!entry?.text) throw new Error("There is no entry to draw.");
  const blob = await cardBlob((ctx) => drawQuoteCard(ctx, entry), "quote card");
  await saveBlobPng(blob, `build-log-line-${entry.date}.png`);
}
