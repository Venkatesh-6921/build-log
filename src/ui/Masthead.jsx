import { streakText } from "../lib/dates";
import { StreakMascot } from "./StreakMascot";
import { StreakVine } from "./StreakVine";

export function Masthead({
  dateLabel,
  streak,
  longest,
  loggedToday,
  curious,
  hop,
  crown,
  sleepy,
  resting,
  canRest,
  onRest,
  mood,
}) {
  return (
    <header className="masthead">
      <div className="masthead__text">
        <p className="brand">
          <span className="brand__mark" aria-hidden="true" />
          Build log
        </p>
        <h1>{dateLabel}</h1>
        <div className="streak">
          <p className="streak__now" key={resting ? `${streak}-rest` : streak}>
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
          {resting ? (
            <p className="streak__rest">Rest day. The run is safe.</p>
          ) : null}
          {canRest ? (
            <button
              className="streak__rest-action"
              type="button"
              onClick={onRest}
              title="Use this month's rest day. Your run is safe and does not grow."
            >
              Rest today
            </button>
          ) : null}
          <StreakVine streak={streak} resting={resting} />
        </div>
      </div>

      <StreakMascot
        loggedToday={loggedToday}
        streak={streak}
        curious={curious}
        hop={hop}
        crown={crown}
        sleepy={sleepy}
        resting={resting}
        mood={mood}
      />
    </header>
  );
}
