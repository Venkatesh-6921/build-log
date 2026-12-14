import { AnimatePresence, motion, useReducedMotion } from "motion/react";

// Two animals, one rig: same canvas, same head anchor, same notebook. The
// panda holds today's page; the red panda is still waiting for one.
// Idle motion lives in styles.css so it can respect prefers-reduced-motion.

function Panda() {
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

        <g className="mascot__head">
          <circle cx="45" cy="50" r="15" fill="#1E2925" />
          <circle cx="123" cy="50" r="15" fill="#1E2925" />
          <circle cx="45" cy="50" r="6.5" fill="#3B4A43" />
          <circle cx="123" cy="50" r="6.5" fill="#3B4A43" />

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

function RedPanda() {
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

        <g className="mascot__head">
          <path d="M47 62l6-27 19 12z" fill="#C4703F" />
          <path d="M121 62l-6-27-19 12z" fill="#C4703F" />
          <path d="M52 58l3.6-16 10.4 7z" fill="#F5EADB" />
          <path d="M116 58l-3.6-16-10.4 7z" fill="#F5EADB" />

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

        <g className="mascot__fx" fill="#9AA8A1">
          <circle cx="130" cy="34" r="2.2" />
          <circle cx="139" cy="29" r="2.2" />
          <circle cx="148" cy="34" r="2.2" />
        </g>
      </g>
    </svg>
  );
}

export function StreakMascot({ loggedToday, streak }) {
  const reduce = useReducedMotion();

  return (
    <div
      className="mascot"
      data-state={loggedToday ? "logged" : "open"}
      data-animal={loggedToday ? "panda" : "red-panda"}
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
          {loggedToday ? <Panda /> : <RedPanda />}
        </motion.div>
      </AnimatePresence>

      <p className="sr-only" role="status">
        {loggedToday
          ? `Today is logged. ${streak} day streak.`
          : "Nothing logged today yet."}
      </p>
    </div>
  );
}
