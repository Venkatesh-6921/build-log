import { streakText } from "../lib/dates";
import { StreakMascot } from "./StreakMascot";

export function Masthead({ dateLabel, streak, longest, loggedToday }) {
  return (
    <header className="masthead">
      <div className="masthead__text">
        <p className="brand">
          <span className="brand__mark" aria-hidden="true" />
          Build log
        </p>
        <h1>{dateLabel}</h1>
        <div className="streak">
          <p className="streak__now" key={streak}>
            {streakText(streak)}
          </p>
          {longest > 0 ? (
            <p
              className="streak__longest"
              data-longest={longest}
              title="The longest run of consecutive days with an entry"
            >
              Longest <strong>{longest}</strong> {longest === 1 ? "day" : "days"}
            </p>
          ) : null}
        </div>
      </div>

      <StreakMascot loggedToday={loggedToday} streak={streak} />
    </header>
  );
}
