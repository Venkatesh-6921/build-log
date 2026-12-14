import { useEffect, useRef, useState } from "react";

import { gardenShape, VINE_MAX } from "../lib/garden";

// The current run as a vine: one leaf per day, a flower at seven, a seed when
// there is nothing yet. The stem lengthens with the run and a new leaf pops
// once when the run grows, never on page load.
const STEM = {
  from: [22, 45],
  control: [104, 50],
  to: [214, 16],
};

const lerp = (a, b, t) => a + (b - a) * t;

function pointAt(t) {
  const u = 1 - t;
  return [
    u * u * STEM.from[0] + 2 * u * t * STEM.control[0] + t * t * STEM.to[0],
    u * u * STEM.from[1] + 2 * u * t * STEM.control[1] + t * t * STEM.to[1],
  ];
}

function angleAt(t) {
  const u = 1 - t;
  const dx =
    2 * u * (STEM.control[0] - STEM.from[0]) +
    2 * t * (STEM.to[0] - STEM.control[0]);
  const dy =
    2 * u * (STEM.control[1] - STEM.from[1]) +
    2 * t * (STEM.to[1] - STEM.control[1]);
  return (Math.atan2(dy, dx) * 180) / Math.PI;
}

// The sub-curve from the soil to the growing tip. Splitting a quadratic keeps
// the stem's own shape instead of drawing a straight line to the last leaf.
function stemPath(t) {
  const [fromX, fromY] = STEM.from;
  const controlX = lerp(fromX, STEM.control[0], t);
  const controlY = lerp(fromY, STEM.control[1], t);
  const [tipX, tipY] = pointAt(t);
  return `M${fromX} ${fromY}Q${controlX} ${controlY} ${tipX} ${tipY}`;
}

export function StreakVine({ streak, resting = false }) {
  const shape = gardenShape(streak);
  const seen = useRef(streak);
  const [freshAt, setFreshAt] = useState(-1);

  useEffect(() => {
    if (streak > seen.current) {
      setFreshAt(Math.min(streak, VINE_MAX) - 1);
      const id = window.setTimeout(() => setFreshAt(-1), 900);
      seen.current = streak;
      return () => window.clearTimeout(id);
    }
    seen.current = streak;
  }, [streak]);

  const count = shape.leaves.length;
  const tipT = count === 0 ? 0 : 0.36 + (count / VINE_MAX) * 0.64;
  const firstT = 0.14;
  const lastT = Math.max(firstT + 0.01, tipT - 0.05);
  const [tipX, tipY] = pointAt(tipT);

  const label = shape.seed
    ? "Streak vine: a seed. One entry starts it."
    : `Streak vine: ${count} ${
        count === 1 ? "leaf" : "leaves"
      }, one for each day of the run.${shape.flower ? " A flower at seven days." : ""}`;

  return (
    <div
      className="vine"
      data-seed={shape.seed ? "true" : "false"}
      data-flower={shape.flower ? "true" : "false"}
      data-gold={shape.goldFlower ? "true" : "false"}
      data-resting={resting ? "true" : "false"}
    >
      <svg
        className="vine__art"
        viewBox="0 0 240 64"
        fill="none"
        role="img"
        aria-label={label}
      >
        {shape.seed ? null : (
          <path
            d={stemPath(tipT)}
            stroke="#B9CEC4"
            strokeWidth="2"
            strokeLinecap="round"
          />
        )}

        <g aria-hidden="true">
          <path d="M8 44h26l-3.2 18H11.2Z" fill="#E7D9C4" />
          <path d="M8 44h26" stroke="#C9B79E" strokeWidth="2" />
          <ellipse cx="21" cy="45" rx="9.5" ry="2.2" fill="#8C7A63" />
          {shape.seed ? (
            <path
              d="M21 40.6c2.2 0 3.2 1.6 3.2 3s-1.3 2.5-3.2 2.5-3.2-1.1-3.2-2.5 1-3 3.2-3Z"
              fill="#8C7A63"
            />
          ) : null}
        </g>

        {shape.leaves.map((index) => {
          const t =
            count === 1
              ? (firstT + lastT) / 2
              : firstT + ((lastT - firstT) * index) / (count - 1);
          const [x, y] = pointAt(t);
          const angle = angleAt(t);
          const side = index % 2 === 0 ? -1 : 1;
          const normal = ((angle + 90) * Math.PI) / 180;
          const offset = 2.2 * side;
          const leafX = x + Math.cos(normal) * offset;
          const leafY = y + Math.sin(normal) * offset;
          return (
            <g
              key={index}
              transform={`translate(${leafX.toFixed(2)} ${leafY.toFixed(
                2,
              )}) rotate(${(angle + side * 34).toFixed(2)}) scale(0.8)`}
              aria-hidden="true"
            >
              <g
                className="vine__sway"
                style={{ animationDelay: `${-((index % 5) * 0.63)}s` }}
              >
                <path
                  className="vine__leaf"
                  data-fresh={freshAt === index ? "true" : "false"}
                  d="M0 0C3.4-6.2 9.6-6.2 13 0 9.6 5.4 3.4 5.4 0 0Z"
                  fill={index % 3 === 0 ? "#3E6B5A" : "#7FA894"}
                />
              </g>
            </g>
          );
        })}

        {shape.flower ? (
          <g transform={`translate(${tipX.toFixed(2)} ${tipY.toFixed(2)})`} aria-hidden="true">
            <g className="vine__flower">
              <g fill={shape.goldFlower ? "#E8B04B" : "#F2E6C8"}>
                <circle cx="0" cy="-4.2" r="2.5" />
                <circle cx="4" cy="-1.3" r="2.5" />
                <circle cx="2.5" cy="3.4" r="2.5" />
                <circle cx="-2.5" cy="3.4" r="2.5" />
                <circle cx="-4" cy="-1.3" r="2.5" />
              </g>
              <circle
                cx="0"
                cy="0"
                r="2"
                fill={shape.goldFlower ? "#A97F2F" : "#C98A3F"}
              />
            </g>
          </g>
        ) : null}

        <g className="vine__blanket" aria-hidden="true">
          <path d="M5 41h33v9H5Z" fill="#DCE7E1" />
          <path
            d="M5 46h33M10 41v9M18 41v9M26 41v9M34 41v9"
            stroke="#A8C4B7"
            strokeWidth="1.4"
            strokeLinecap="round"
          />
        </g>
      </svg>
    </div>
  );
}
