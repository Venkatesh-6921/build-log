import { motion, useReducedMotion } from "motion/react";

import { fromKey, shortDate, weekdays } from "../lib/dates";

// The month as a calendar, not a strip. A filled tile is a day you wrote
// something, and it can be picked to read that day alone. Empty days are not
// controls: there is nothing to read on them.
export function MonthCalendar({ month, selectedDay, onPickDay }) {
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
        role="group"
        aria-label={`Days in ${month.label} that have an entry`}
      >
        {month.cells.map((cell, index) => {
          const shared = {
            initial: reduce ? false : { opacity: 0, scale: 0.7 },
            animate: { opacity: 1, scale: 1 },
            transition: {
              duration: 0.34,
              delay: reduce ? 0 : index * 0.008,
              ease: [0.22, 1, 0.36, 1],
            },
          };
          const classes = [
            "calendar__day",
            cell.count > 0 ? "is-filled" : "",
            cell.count > 1 ? "is-heavy" : "",
            cell.isRest ? "is-rest" : "",
            cell.isToday ? "is-today" : "",
            cell.isFuture ? "is-future" : "",
            cell.key === selectedDay ? "is-selected" : "",
          ]
            .filter(Boolean)
            .join(" ");
          if (cell.blank) {
            return (
              <span
                key={cell.key}
                className="calendar__day is-blank"
                aria-hidden="true"
              />
            );
          }

          const title = `${shortDate.format(fromKey(cell.key))}: ${
            cell.count > 0 ? `${cell.count} logged` : "no entry"
          }${cell.isRest ? ", rest day" : ""}`;

          if (cell.count === 0 || cell.isFuture) {
            return (
              <motion.span
                key={cell.key}
                className={classes}
                title={title}
                aria-hidden="true"
                {...shared}
              >
                <span className="calendar__number">{cell.day}</span>
              </motion.span>
            );
          }

          return (
            <motion.button
              key={cell.key}
              type="button"
              className={classes}
              data-date={cell.key}
              data-count={cell.count}
              title={title}
              aria-label={`${shortDate.format(fromKey(cell.key))}, ${
                cell.count === 1 ? "1 entry" : `${cell.count} entries`
              }${cell.isRest ? ", rest day" : ""}`}
              aria-pressed={cell.key === selectedDay}
              onClick={() => onPickDay(cell.key)}
              whileHover={reduce ? undefined : { y: -2 }}
              whileTap={reduce ? undefined : { scale: 0.96 }}
              {...shared}
            >
              <span className="calendar__number">{cell.day}</span>
              <span className="calendar__dot" />
            </motion.button>
          );
        })}
      </div>
    </section>
  );
}
