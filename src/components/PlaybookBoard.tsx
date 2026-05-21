import type { PlaybookStage } from "../../shared/types";

const severityLabel: Record<PlaybookStage["severity"], string> = {
  interest: "관심",
  caution: "주의",
  warning: "경고",
  critical: "긴급"
};

export function PlaybookBoard({ items }: { items: PlaybookStage[] }) {
  return (
    <div className="playbook-grid">
      {items.map((item, index) => (
        <article className="playbook-card" key={item.severity}>
          <div className="playbook-topline">
            <span className={`severity-pill severity-${item.severity}`}>{severityLabel[item.severity]}</span>
            <span>{String(index + 1).padStart(2, "0")}</span>
          </div>
          <div className="playbook-sla">{item.slaMinutes}분 이내</div>
          <h3>{item.objective}</h3>
          <p>{item.trigger}</p>
          <div className="playbook-owner">담당: {item.owner}</div>
          <ul className="stack-list compact">
            {item.actions.map((action) => (
              <li key={action}>{action}</li>
            ))}
          </ul>
        </article>
      ))}
    </div>
  );
}
