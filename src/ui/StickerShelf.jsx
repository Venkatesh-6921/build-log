import { useEffect, useRef } from "react";

import { stickerBoard } from "../lib/stickers";

// Five stickers on one slim rail. Earned ones keep their colour; locked ones
// are dashed and say what would unlock them.
function StickerArt({ id }) {
  if (id === "first-mark") {
    return (
      <svg viewBox="0 0 44 44" fill="none" aria-hidden="true">
        <path
          d="M22 34V17"
          stroke="#3E6B5A"
          strokeWidth="2.8"
          strokeLinecap="round"
        />
        <path
          d="M22 26c-7 0-10-3.6-10-7 5 0 9 2.2 10 7Z"
          fill="#7FA894"
        />
        <path
          d="M22 21c6.5 0 9.5-3.4 9.5-6.6-4.7 0-8.5 2-9.5 6.6Z"
          fill="#3E6B5A"
        />
        <path
          d="M15 34h14"
          stroke="#B9C7C1"
          strokeWidth="2"
          strokeLinecap="round"
        />
      </svg>
    );
  }

  if (id === "seven-days") {
    return (
      <svg viewBox="0 0 44 44" fill="none" aria-hidden="true">
        <g strokeWidth="2.6" strokeLinecap="round">
          <path d="M9 13v18M14 13v18M19 13v18M24 13v18" stroke="#3E6B5A" />
          <path d="M8 29 28 13" stroke="#A97F2F" />
          <path d="M30 13v18M35 13v18" stroke="#3E6B5A" />
        </g>
      </svg>
    );
  }

  if (id === "three-projects") {
    return (
      <svg viewBox="0 0 44 44" fill="none" aria-hidden="true">
        <rect x="10" y="17" width="6" height="18" rx="1.5" fill="#3E6B5A" />
        <rect x="18" y="12" width="6" height="23" rx="1.5" fill="#7FA894" />
        <rect x="26" y="19" width="6" height="16" rx="1.5" fill="#A97F2F" />
        <path
          d="M9 35h24"
          stroke="#B9C7C1"
          strokeWidth="2"
          strokeLinecap="round"
        />
      </svg>
    );
  }

  if (id === "first-backup") {
    return (
      <svg viewBox="0 0 44 44" fill="none" aria-hidden="true">
        <rect x="10" y="18" width="24" height="17" rx="2" fill="#E8B04B" />
        <path
          d="M10 24h24M22 18v17"
          stroke="#B8862F"
          strokeWidth="2"
        />
        <path
          d="M17 18c0-4.5 2.6-7 5-7s5 2.5 5 7"
          stroke="#3E6B5A"
          strokeWidth="2"
          strokeLinecap="round"
        />
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 44 44" fill="none" aria-hidden="true">
      <path
        d="M27 9a13 13 0 1 0 8 23 10.5 10.5 0 1 1-8-23Z"
        fill="#3E6B5A"
      />
      <circle cx="31" cy="13" r="1.7" fill="#E8B04B" />
      <circle cx="36" cy="20" r="1.2" fill="#E8B04B" />
      <path
        d="M11 34h11"
        stroke="#B9C7C1"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function StickerShelf({ entries, longest, projectCount, lastExport }) {
  const board = stickerBoard({ entries, longest, projectCount, lastExport });
  const earned = board.filter((sticker) => sticker.earned).length;
  const next = board.find((sticker) => !sticker.earned);

  // Only a sticker that just became earned pops. A page load is not an event.
  const earnedIds = board.filter((sticker) => sticker.earned).map((sticker) => sticker.id);
  const seen = useRef(earnedIds);
  const fresh = new Set(earnedIds.filter((id) => !seen.current.includes(id)));
  useEffect(() => {
    seen.current = earnedIds;
  });

  return (
    <section className="shelf" aria-label="Sticker shelf">
      <div className="shelf__head">
        <h2 className="shelf__title">Sticker shelf</h2>
        <p className="shelf__count">
          {earned} of {board.length}
        </p>
      </div>

      <ul className="shelf__list">
        {board.map((sticker) => (
          <li
            key={sticker.id}
            className="shelf__item"
            data-earned={sticker.earned ? "true" : "false"}
            data-fresh={fresh.has(sticker.id) ? "true" : "false"}
            title={
              sticker.earned
                ? `${sticker.name}, earned`
                : `${sticker.name}: ${sticker.hint}`
            }
          >
            <span className="shelf__disc">
              <StickerArt id={sticker.id} />
            </span>
            <span className="shelf__name">{sticker.name}</span>
            <span className="sr-only">
              {sticker.earned ? "Earned." : `Locked. ${sticker.hint}.`}
            </span>
          </li>
        ))}
      </ul>

      <p className="shelf__next">
        {next ? `Next: ${next.hint}` : "All five earned. The shelf is full."}
      </p>
    </section>
  );
}
