import type { ZoneSnapshot } from "../../shared/types";

const zoneTone: Record<ZoneSnapshot["zoneSensitivity"], string> = {
  general: "zone-tone-general",
  restricted: "zone-tone-restricted",
  sterile: "zone-tone-sterile",
  airside: "zone-tone-airside"
};

export function ZoneCard({ zone }: { zone: ZoneSnapshot }) {
  return (
    <article className={`zone-card ${zoneTone[zone.zoneSensitivity]}`}>
      <div className="zone-card-topline">
        <span className="zone-sensitivity">{zone.zoneSensitivity}</span>
        <span className="zone-workers">{zone.activeWorkers}명 운영</span>
      </div>
      <div className="zone-heading">
        <div>
          <h3>{zone.zone}</h3>
          <p className="zone-focus">{zone.operatorFocus}</p>
        </div>
        <div className="zone-score-badge">{zone.compositeRisk}</div>
      </div>
      <div className="zone-score-row">
        <div>
          <p>복합위험</p>
          <strong>{zone.compositeRisk}</strong>
        </div>
        <div>
          <p>이상출입율</p>
          <strong>{zone.accessAnomalyRate}%</strong>
        </div>
        <div>
          <p>경보</p>
          <strong>{zone.alertCount}건</strong>
        </div>
      </div>
      <div className="zone-meter">
        <div className="zone-meter-fill" style={{ width: `${zone.compositeRisk}%` }} />
      </div>
      <ul className="stack-list compact zone-drivers">
        {zone.keyDrivers.map((driver) => (
          <li key={driver}>{driver}</li>
        ))}
      </ul>
    </article>
  );
}
