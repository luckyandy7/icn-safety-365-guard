import type { AlertItem } from "../../shared/types";

const severityLabel: Record<AlertItem["severity"], string> = {
  interest: "관심",
  caution: "주의",
  warning: "경고",
  critical: "긴급"
};

const statusLabel: Record<AlertItem["status"], string> = {
  watch: "모니터링",
  investigating: "대응 중",
  stabilized: "안정화"
};

export function AlertTable({ alerts }: { alerts: AlertItem[] }) {
  return (
    <div className="alert-table-wrap">
      <table className="alert-table">
        <thead>
          <tr>
            <th>등급</th>
            <th>상태</th>
            <th>시각</th>
            <th>구역 / 점수</th>
            <th>작업자 / 근무조</th>
            <th>판단 근거</th>
            <th>담당 / SLA</th>
            <th>권고 조치</th>
          </tr>
        </thead>
        <tbody>
          {alerts.map((alert) => (
            <tr key={alert.id}>
              <td>
                <span className={`severity-pill severity-${alert.severity}`}>{severityLabel[alert.severity]}</span>
              </td>
              <td>{statusLabel[alert.status]}</td>
              <td>{formatTime(alert.timestamp)}</td>
              <td>
                <strong>{alert.zone}</strong>
                <p className="table-subcopy">
                  복합 {alert.score} / 출입 {alert.accessRisk} / 작업 {alert.workloadRisk}
                </p>
              </td>
              <td>
                <strong>{alert.workerName}</strong>
                <p className="table-subcopy">{alert.team}</p>
              </td>
              <td>
                <ul className="inline-list">
                  {alert.reasons.slice(0, 3).map((reason) => (
                    <li key={reason}>{reason}</li>
                  ))}
                </ul>
              </td>
              <td>
                <strong>{alert.owner}</strong>
                <p className="table-subcopy">{alert.responseSlaMinutes}분 이내</p>
              </td>
              <td>
                <ul className="inline-list">
                  {alert.recommendedActions.slice(0, 2).map((action) => (
                    <li key={action}>{action}</li>
                  ))}
                </ul>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function formatTime(value: string) {
  return new Intl.DateTimeFormat("ko-KR", {
    hour: "2-digit",
    minute: "2-digit",
    month: "2-digit",
    day: "2-digit"
  }).format(new Date(value));
}
