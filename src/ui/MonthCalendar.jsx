import { motion, useReducedMotion } from "motion/react";

import { fromKey, shortDate, weekdays } from "../lib/dates";

// The month as a calendar, not a strip: every day is a little tile with its
// number on it. Filled tiles are days you wrote something.
export function MonthCalendar({ month }) {
  const reduce = useReducedMotion();

  return (
    <section className="calendar" aria-label="This month">
      <div className="calendar__head">
        <h2 className="calendar__title">{month.label}</h2>
        <p className="calendar__count">
          {month.logged} of {month.days} days
        </p>
      </div>

      <div className="calendar__weekdays" aria-hidden="true">
        {weekdays.map((label, index) => (
          <span key={`${label}-${index}`}>{label}</span>
        ))}
      </div>

      <div
        className="calendar__grid"
        role="img"
        aria-label={`${month.logged} of ${month.days} days this month have an entry`}
      >
        {month.cells.map((cell, index) =>
          cell.blank ? (
            <span
              key={cell.key}
              className="calendar__day is-blank"
              aria-hidden="true"
            />
          ) : (
            <motion.span
              key={cell.key}
              className={[
                "calendar__day",
                cell.count > 0 ? "is-filled" : "",
                cell.count > 1 ? "is-heavy" : "",
                cell.isToday ? "is-today" : "",
                cell.isFuture ? "is-future" : "",
              ]
                .filter(Boolean)
                .join(" ")}
              title={`${shortDate.format(fromKey(cell.key))}: ${
                cell.count > 0 ? `${cell.count} logged` : "no entry"
              }`}
              aria-hidden="true"
              initial={reduce ? false : { opacity: 0, scale: 0.7 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{
                duration: 0.34,
                delay: reduce ? 0 : index * 0.008,
                ease: [0.22, 1, 0.36, 1],
              }}
              whileHover={reduce ? undefined : { y: -2 }}
            >
              <span className="calendar__number">{cell.day}</span>
              {cell.count > 0 ? <span className="calendar__dot" /> : null}
            </motion.span>
          )
        )}
      </div>
    </section>
  );
}
