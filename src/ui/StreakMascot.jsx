import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";

import { moodById } from "../lib/moods";
import { MoodGlyph } from "./MoodFace";

// Two animals, one rig: same canvas, same head anchor, same notebook. The
// panda holds today's page; the red panda is still waiting for one.
// Idle motion lives in styles.css so it can respect prefers-reduced-motion.

// A thought bubble, drawn inside the 168x168 frame so it bobs with the animal
// instead of floating over it as a separate layer.
function MoodBubble({ mood, fresh = false }) {
  const info = moodById(mood);
  if (!info) return null;

  return (
    <g transform="translate(4 3)" aria-hidden="true">
      <g
        className="mascot__mood"
        data-fresh={fresh ? "true" : "false"}
        style={{ color: info.color }}
      >
        <rect
          x="0"
          y="0"
          width="46"
          height="35"
          rx="11"
          fill="#FBFCFA"
          stroke="#B9C7C1"
          strokeWidth="1.5"
        />
        <circle cx="41" cy="7" r="2.6" fill={info.color} />
        <g transform="translate(11 5.5)">
          <MoodGlyph mood={mood} />
        </g>
        <circle
          cx="35"
          cy="41"
          r="3.4"
          fill="#FBFCFA"
          stroke="#B9C7C1"
          strokeWidth="1.4"
        />
        <circle
          cx="41"
          cy="47"
          r="1.9"
          fill="#FBFCFA"
          stroke="#B9C7C1"
          strokeWidth="1.2"
        />
      </g>
    </g>
  );
}

function Panda({ crown = false, mood = "", moodFresh = false }) {
  return (
    <svg
      className="mascot__art"
      viewBox="0 0 168 168"
      fill="none"
      aria-hidden="true"
    >
      <ellipse className="mascot__shadow" cx="84" cy="151" rx="35" ry="6.5" />

      <g className="mascot__bob">
        <g className="mascot__body">
          <ellipse cx="84" cy="118" rx="36" ry="30" fill="#F7F3EA" />
          <ellipse cx="95" cy="122" rx="21" ry="23" fill="#E9E1D3" />
          <ellipse
            cx="56"
            cy="116"
            rx="9.5"
            ry="15"
            fill="#EFE8DB"
            transform="rotate(20 56 116)"
          />
          <ellipse
            cx="112"
            cy="116"
            rx="9.5"
            ry="15"
            fill="#EFE8DB"
            transform="rotate(-20 112 116)"
          />

          <g className="mascot__prop" transform="rotate(-5 84 132)">
            <rect
              x="69"
              y="121"
              width="30"
              height="22"
              rx="3"
              fill="#FFFFFF"
              stroke="#D8CDBB"
              strokeWidth="1.5"
            />
            <path
              d="M75 128h18M75 133h12M75 138h15"
              stroke="#B9C7C1"
              strokeWidth="1.6"
              strokeLinecap="round"
            />
          </g>

          <circle cx="65" cy="132" r="7" fill="#EFE8DB" />
          <circle cx="103" cy="132" r="7" fill="#EFE8DB" />
        </g>

        {/* Pencil, tucked behind the right ear */}
        <g className="mascot__prop" transform="rotate(26 121 40)">
          <rect x="117" y="16" width="7" height="34" rx="2" fill="#3E6B5A" />
          <path d="M117 50h7l-3.5 8z" fill="#E7CDA8" />
          <path d="M119.5 56.5h2l-1 2.5z" fill="#1E2925" />
          <rect x="117" y="16" width="7" height="5" rx="2" fill="#E8B04B" />
        </g>

        <g className="mascot__blanket">
          <path d="M48 114q36-13 72 0v24q-36 14-72 0Z" fill="#DCE7E1" />
          <path
            d="M48 114q36-13 72 0"
            stroke="#B9CEC4"
            strokeWidth="2"
            fill="none"
          />
          <path
            d="M48 123q36-12 72 0M62 117v22M84 111v30M106 117v22"
            stroke="#A8C4B7"
            strokeWidth="2"
            strokeLinecap="round"
            fill="none"
          />
        </g>

        <g className="mascot__head">
          <g className="mascot__ear mascot__ear--left">
            <circle cx="45" cy="50" r="15" fill="#1E2925" />
            <circle cx="45" cy="50" r="6.5" fill="#3B4A43" />
          </g>
          <g className="mascot__ear mascot__ear--right">
            <circle cx="123" cy="50" r="15" fill="#1E2925" />
            <circle cx="123" cy="50" r="6.5" fill="#3B4A43" />
          </g>

          <ellipse cx="84" cy="82" rx="42" ry="37" fill="#F7F3EA" />
          <ellipse cx="96" cy="94" rx="27" ry="23" fill="#EDE5D8" />

          <ellipse
            cx="64"
            cy="80"
            rx="12"
            ry="15"
            fill="#22302B"
            transform="rotate(16 64 80)"
          />
          <ellipse
            cx="104"
            cy="80"
            rx="12"
            ry="15"
            fill="#22302B"
            transform="rotate(-16 104 80)"
          />

          <g className="mascot__eyes">
            <circle cx="65" cy="81" r="5.4" fill="#FFFFFF" />
            <circle cx="103" cy="81" r="5.4" fill="#FFFFFF" />
            <circle cx="66" cy="82" r="3" fill="#1E2925" />
            <circle cx="102" cy="82" r="3" fill="#1E2925" />
            <circle cx="67.2" cy="80.6" r="1.2" fill="#FFFFFF" />
            <circle cx="103.2" cy="80.6" r="1.2" fill="#FFFFFF" />
          </g>

          <g
            className="mascot__lids"
            stroke="#F7F3EA"
            strokeWidth="2.4"
            strokeLinecap="round"
            fill="none"
          >
            <path d="M60 80q5 5 10 0" />
            <path d="M98 80q5 5 10 0" />
          </g>

          <path d="M80 95q4-3 8 0-4 6-8 0Z" fill="#1E2925" />
          <path
            d="M84 100q-4 5-8 1M84 100q4 5 8 1"
            stroke="#1E2925"
            strokeWidth="2"
            strokeLinecap="round"
          />

          <ellipse cx="50" cy="97" rx="6.5" ry="4.2" fill="#E9B4A8" opacity="0.55" />
          <ellipse cx="118" cy="97" rx="6.5" ry="4.2" fill="#E9B4A8" opacity="0.55" />
        </g>

        {crown ? (
          <g transform="rotate(-4 84 40)" aria-hidden="true">
            <g className="mascot__crown">
              <g transform="translate(60 18) scale(0.75)">
                <path
                  d="M5 30 11 9l13 11L32 3l8 17 13-11 6 21Z"
                  fill="#E8B04B"
                  stroke="#B8862F"
                  strokeWidth="2"
                  strokeLinejoin="round"
                />
                <path
                  d="M5 30h54v6H5Z"
                  fill="#D9A23C"
                  stroke="#B8862F"
                  strokeWidth="2"
                />
                <circle cx="32" cy="13" r="2.6" fill="#F7E6BF" />
              </g>
            </g>
          </g>
        ) : null}

        <MoodBubble mood={mood} fresh={moodFresh} />

        <g className="mascot__fx">
          <path
            d="M136 20l2.4 6.2 6.2 2.4-6.2 2.4-2.4 6.2-2.4-6.2-6.2-2.4 6.2-2.4z"
            fill="#E8B04B"
          />
          <circle cx="30" cy="40" r="2.6" fill="#7FA894" />
          <circle cx="148" cy="64" r="2" fill="#7FA894" />
        </g>
      </g>
    </svg>
  );
}

function RedPanda({ crown = false, mood = "", moodFresh = false }) {
  return (
    <svg
      className="mascot__art"
      viewBox="0 0 168 168"
      fill="none"
      aria-hidden="true"
    >
      <ellipse className="mascot__shadow" cx="84" cy="151" rx="35" ry="6.5" />

      <g className="mascot__bob">
        <g className="mascot__tail">
          <ellipse
            cx="132"
            cy="122"
            rx="12"
            ry="9"
            fill="#C4703F"
            transform="rotate(-18 132 122)"
          />
          <ellipse
            cx="144"
            cy="112"
            rx="11"
            ry="9"
            fill="#7A3F22"
            transform="rotate(-42 144 112)"
          />
          <ellipse
            cx="146"
            cy="98"
            rx="10"
            ry="8.5"
            fill="#C4703F"
            transform="rotate(-72 146 98)"
          />
          <ellipse
            cx="138"
            cy="88"
            rx="8.5"
            ry="7.5"
            fill="#7A3F22"
            transform="rotate(-24 138 88)"
          />
        </g>

        <g className="mascot__body">
          <ellipse cx="84" cy="118" rx="34" ry="29" fill="#C4703F" />
          <ellipse cx="84" cy="125" rx="18" ry="18" fill="#F5EADB" />
          <ellipse
            cx="58"
            cy="116"
            rx="9"
            ry="14"
            fill="#A3572E"
            transform="rotate(20 58 116)"
          />
          <ellipse
            cx="110"
            cy="116"
            rx="9"
            ry="14"
            fill="#A3572E"
            transform="rotate(-20 110 116)"
          />

          <g className="mascot__prop" transform="rotate(4 84 132)">
            <rect
              x="70"
              y="122"
              width="28"
              height="20"
              rx="3"
              fill="#FFF9EF"
              stroke="#D8CDBB"
              strokeWidth="1.5"
            />
            <path d="M78 122v20" stroke="#3E6B5A" strokeWidth="2.4" />
          </g>

          <circle cx="65" cy="132" r="7" fill="#F5EADB" />
          <circle cx="103" cy="132" r="7" fill="#F5EADB" />
        </g>

        <g className="mascot__blanket">
          <path d="M48 114q36-13 72 0v24q-36 14-72 0Z" fill="#DCE7E1" />
          <path
            d="M48 114q36-13 72 0"
            stroke="#B9CEC4"
            strokeWidth="2"
            fill="none"
          />
          <path
            d="M48 123q36-12 72 0M62 117v22M84 111v30M106 117v22"
            stroke="#A8C4B7"
            strokeWidth="2"
            strokeLinecap="round"
            fill="none"
          />
        </g>

        <g className="mascot__head">
          <g className="mascot__ear mascot__ear--left">
            <path d="M47 62l6-27 19 12z" fill="#C4703F" />
            <path d="M52 58l3.6-16 10.4 7z" fill="#F5EADB" />
          </g>
          <g className="mascot__ear mascot__ear--right">
            <path d="M121 62l-6-27-19 12z" fill="#C4703F" />
            <path d="M116 58l-3.6-16-10.4 7z" fill="#F5EADB" />
          </g>

          <ellipse cx="84" cy="82" rx="38" ry="34" fill="#C4703F" />
          <path d="M46 84l10-8-12 18z" fill="#F5EADB" opacity="0.8" />
          <path d="M122 84l-10-8 12 18z" fill="#F5EADB" opacity="0.8" />

          <ellipse cx="69" cy="67" rx="8" ry="5" fill="#F5EADB" />
          <ellipse cx="99" cy="67" rx="8" ry="5" fill="#F5EADB" />

          <g className="mascot__eyes">
            <circle cx="70" cy="77" r="3.4" fill="#1E2925" />
            <circle cx="98" cy="77" r="3.4" fill="#1E2925" />
            <circle cx="71.2" cy="75.8" r="1.1" fill="#FFFFFF" />
            <circle cx="99.2" cy="75.8" r="1.1" fill="#FFFFFF" />
          </g>

          <g
            className="mascot__lids"
            stroke="#1E2925"
            strokeWidth="2.4"
            strokeLinecap="round"
            fill="none"
          >
            <path d="M65 76q5 5 10 0" />
            <path d="M93 76q5 5 10 0" />
          </g>

          <ellipse cx="84" cy="92" rx="15.5" ry="11" fill="#F5EADB" />
          <path d="M81 89q3-2.4 6 0-3 4.6-6 0Z" fill="#1E2925" />
          <path
            d="M84 95q-3 4-6 .8M84 95q3 4 6 .8"
            stroke="#1E2925"
            strokeWidth="1.8"
            strokeLinecap="round"
          />

          <ellipse cx="58" cy="88" rx="5.5" ry="3.6" fill="#E9B4A8" opacity="0.45" />
          <ellipse cx="110" cy="88" rx="5.5" ry="3.6" fill="#E9B4A8" opacity="0.45" />
        </g>

        {crown ? (
          <g transform="rotate(-4 84 43)" aria-hidden="true">
            <g className="mascot__crown">
              <g transform="translate(60 21) scale(0.75)">
                <path
                  d="M5 30 11 9l13 11L32 3l8 17 13-11 6 21Z"
                  fill="#E8B04B"
                  stroke="#B8862F"
                  strokeWidth="2"
                  strokeLinejoin="round"
                />
                <path
                  d="M5 30h54v6H5Z"
                  fill="#D9A23C"
                  stroke="#B8862F"
                  strokeWidth="2"
                />
                <circle cx="32" cy="13" r="2.6" fill="#F7E6BF" />
              </g>
            </g>
          </g>
        ) : null}

        <MoodBubble mood={mood} fresh={moodFresh} />

        <g className="mascot__fx" fill="#9AA8A1">
          <circle cx="130" cy="34" r="2.2" />
          <circle cx="139" cy="29" r="2.2" />
          <circle cx="148" cy="34" r="2.2" />
        </g>
      </g>
    </svg>
  );
}

export function StreakMascot({
  loggedToday,
  streak,
  curious = false,
  hop = 0,
  crown = false,
  sleepy = false,
  resting = false,
  mood = "",
}) {
  const reduce = useReducedMotion();
  const [hopping, setHopping] = useState(false);
  const seenMood = useRef(mood);
  const [moodFresh, setMoodFresh] = useState(false);

  // A save is a small event, not a state: hop once, then settle back down.
  useEffect(() => {
    if (!hop || reduce) return;
    setHopping(true);
    const id = window.setTimeout(() => setHopping(false), 700);
    return () => window.clearTimeout(id);
  }, [hop, reduce]);

  // The thought bubble pops when the mood is newly chosen, not on reload.
  useEffect(() => {
    if (!mood || mood === seenMood.current) {
      seenMood.current = mood;
      return;
    }
    seenMood.current = mood;
    setMoodFresh(true);
    const id = window.setTimeout(() => setMoodFresh(false), 760);
    return () => window.clearTimeout(id);
  }, [mood]);

  const drowsy = sleepy || resting;
  const moodInfo = moodById(mood);
  const days = `${streak} day${streak === 1 ? "" : "s"}`;
  const status =
    resting && !loggedToday
      ? `Rest day. ${days} in a row kept safe.`
      : loggedToday
        ? `Today is logged. ${days} in a row.${
            crown ? " A paper crown for seven days." : ""
          }${moodInfo ? ` Feeling ${moodInfo.label.toLowerCase()}.` : ""}`
        : "Nothing logged today yet.";

  return (
    <div
      className={hopping ? "mascot is-hopping" : "mascot"}
      data-state={loggedToday ? "logged" : "open"}
      data-animal={loggedToday ? "panda" : "red-panda"}
      data-curious={curious ? "true" : "false"}
      data-crown={crown ? "true" : "false"}
      data-sleepy={drowsy ? "true" : "false"}
      data-resting={resting ? "true" : "false"}
      data-mood={mood || "none"}
    >
      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={loggedToday ? "panda" : "red-panda"}
          className="mascot__stage"
          initial={reduce ? false : { opacity: 0, scale: 0.88, y: 6 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={reduce ? {} : { opacity: 0, scale: 0.92, y: -4 }}
          transition={{ type: "spring", stiffness: 300, damping: 24 }}
        >
          {loggedToday ? (
            <Panda crown={crown} mood={mood} moodFresh={moodFresh} />
          ) : (
            <RedPanda crown={crown} mood={mood} moodFresh={moodFresh} />
          )}
        </motion.div>
      </AnimatePresence>

      {drowsy ? (
        <span className="mascot__zzz" aria-hidden="true">
          <span>z</span>
          <span>z</span>
        </span>
      ) : null}

      <p className="sr-only" role="status">
        {status}
      </p>
    </div>
  );
}
