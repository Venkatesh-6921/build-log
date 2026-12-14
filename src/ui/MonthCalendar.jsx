import { motion, useReducedMotion } from "motion/react";
import { ChevronLeft, ChevronRight } from "lucide-react";

import { fromKey, shortDate, weekdays } from "../lib/dates";
import { moodById } from "../lib/moods";

// The month as a calendar, not a strip. A filled tile is a day you wrote
// something, and it can be picked to read that day alone. Empty days are not
// controls: there is nothing to read on them. The arrows walk back through
// earlier months; the notebook does not go forward into days that never were.
export function MonthCalendar({
  month,
  selectedDay,
  onPickDay,
  onPrev,
  onNext,
  canNext,
  direction = 1,
}) {
  const reduce = useReducedMotion();

  return (
    <section className="calendar" aria-label="Calendar">
      <div className="calendar__head">
        <div className="calendar__month">
          <button
            className="calendar__arrow"
            type="button"
            onClick={onPrev}
            aria-label="Previous month"
            title="Previous month"
          >
            <ChevronLeft size={16} strokeWidth={2} aria-hidden="true" />
          </button>
          <h2 className="calendar__title">{month.label}</h2>
          <button
            className="calendar__arrow"
            type="button"
            onClick={onNext}
            disabled={!canNext}
            aria-label="Next month"
            title={canNext ? "Next month" : "This is the current month"}
          >
            <ChevronRight size={16} strokeWidth={2} aria-hidden="true" />
          </button>
        </div>
        <p className="calendar__count">
          {month.logged} of {month.days} days
        </p>
      </div>

      <div className="calendar__weekdays" aria-hidden="true">
        {weekdays.map((label, index) => (
          <span key={`${label}-${index}`}>{label}</span>
        ))}
      </div>

      <motion.div
        key={month.label}
        className="calendar__grid"
        role="group"
        aria-label={`Days in ${month.label} that have an entry`}
        initial={
          reduce
            ? false
            : { opacity: 0, x: direction * 16, rotateY: direction * -7 }
        }
        animate={{ opacity: 1, x: 0, rotateY: 0 }}
        transition={{ duration: 0.26, ease: [0.22, 1, 0.36, 1] }}
        style={{ transformPerspective: 1000 }}
      >
        {month.cells.map((cell, index) => {
          const shared = {
            initial: reduce ? false : { opacity: 0, scale: 0.72 },
            animate: { opacity: 1, scale: 1 },
            transition: {
              duration: 0.3,
              delay: reduce ? 0 : Math.min(index * 0.006, 0.16),
              ease: [0.22, 1, 0.36, 1],
            },
          };
          const mood = moodById(cell.mood);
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
          }${mood ? `, felt ${mood.label.toLowerCase()}` : ""}${
            cell.isRest ? ", rest day" : ""
          }`;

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
              data-mood={cell.mood || "none"}
              title={title}
              aria-label={`${shortDate.format(fromKey(cell.key))}, ${
                cell.count === 1 ? "1 entry" : `${cell.count} entries`
              }${mood ? `, felt ${mood.label.toLowerCase()}` : ""}${
                cell.isRest ? ", rest day" : ""
              }`}
              aria-pressed={cell.key === selectedDay}
              onClick={() => onPickDay(cell.key)}
              whileHover={reduce ? undefined : { y: -2 }}
              whileTap={reduce ? undefined : { scale: 0.96 }}
              {...shared}
            >
              <span className="calendar__number">{cell.day}</span>
              <span className="calendar__dot" data-mood={cell.mood || "none"} />
            </motion.button>
          );
        })}
      </motion.div>
    </section>
  );
}
