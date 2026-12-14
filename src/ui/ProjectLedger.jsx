// The projects index. No state, no storage: give it rows and it draws them.
import { relativeDay } from "../lib/dates";

export function ProjectLedger({ ledger, active, onPick }) {
  if (ledger.rows.length === 0) return null;

  return (
    <section className="ledger" aria-label="Projects">
      <div className="ledger__head">
        <h2 className="ledger__title">Projects</h2>
        <span className="ledger__hint">pick one to read it alone</span>
      </div>

      <ul className="ledger__list">
        <li>
          <button
            type="button"
            className={active === "all" ? "ledger__row is-active" : "ledger__row"}
            aria-pressed={active === "all"}
            onClick={() => onPick("all")}
          >
            <span className="ledger__name">All projects</span>
            <span className="ledger__count">
              {ledger.entries} {ledger.entries === 1 ? "entry" : "entries"}
            </span>
            <span className="ledger__when">
              {ledger.newest ? relativeDay(ledger.newest, ledger.today) : ""}
            </span>
          </button>
        </li>

        {ledger.rows.map((row) => {
          const isActive = active.toLowerCase() === row.key;
          return (
            <li key={row.key}>
              <button
                type="button"
                className={isActive ? "ledger__row is-active" : "ledger__row"}
                aria-pressed={isActive}
                onClick={() => onPick(row.name)}
              >
                <span className="ledger__name">{row.name}</span>
                <span className="ledger__count">
                  {row.count} {row.count === 1 ? "entry" : "entries"}
                </span>
                <span className="ledger__when">{row.when}</span>
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
