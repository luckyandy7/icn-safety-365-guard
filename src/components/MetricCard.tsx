import type { ReactNode } from "react";

interface MetricCardProps {
  eyebrow: string;
  value: string;
  detail: string;
  icon: ReactNode;
}

export function MetricCard({ eyebrow, value, detail, icon }: MetricCardProps) {
  return (
    <article className="metric-card">
      <div className="metric-icon">{icon}</div>
      <div className="metric-copy">
        <p className="metric-eyebrow">{eyebrow}</p>
        <strong className="metric-value">{value}</strong>
        <p className="metric-detail">{detail}</p>
      </div>
    </article>
  );
}
