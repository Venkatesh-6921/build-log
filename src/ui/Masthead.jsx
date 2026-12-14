import { streakText } from "../lib/dates";
import { StreakMascot } from "./StreakMascot";

export function Masthead({ dateLabel, streak, loggedToday }) {
  return (
    <header className="masthead">
      <div className="masthead__text">
        <p className="brand">
          <span className="brand__mark" aria-hidden="true" />
          Build log
        </p>
        <h1>{dateLabel}</h1>
        <p className="streak" key={streak}>
          {streakText(streak)}
        </p>
      </div>

      <StreakMascot loggedToday={loggedToday} streak={streak} />
    </header>
  );
}
