import { startTransition, useDeferredValue, useEffect, useEffectEvent, useState } from "react";
import {
  BellRing,
  Radar,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Workflow
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis
} from "recharts";

import type { DashboardResponse } from "../shared/types";
import { AlertTable } from "./components/AlertTable";
import { MetricCard } from "./components/MetricCard";
import { PlaybookBoard } from "./components/PlaybookBoard";
import { ScenarioSimulator } from "./components/ScenarioSimulator";
import { SectionNav } from "./components/SectionNav";
import { ZoneCard } from "./components/ZoneCard";
import { api } from "./lib/api";

type SeverityFilter = "all" | DashboardResponse["alerts"][number]["severity"];

const severityFilters: SeverityFilter[] = ["all", "critical", "warning", "caution", "interest"];

const sectionLinks = [
  { id: "command-center", label: "운영 현황" },
  { id: "zone-priority", label: "우선 구역" },
  { id: "live-alerts", label: "경보 큐" },
  { id: "playbooks", label: "조치 플레이북" },
  { id: "simulator", label: "시뮬레이터" }
];

export default function App() {
  const [dashboard, setDashboard] = useState<DashboardResponse | null>(null);
  const [severityFilter, setSeverityFilter] = useState<SeverityFilter>("all");
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadDashboard = useEffectEvent(async (mode: "initial" | "refresh") => {
    if (mode === "initial") {
      setLoading(true);
    } else {
      setRefreshing(true);
    }

    setError(null);

    try {
      const next = mode === "refresh" ? await api.refreshDemo() : await api.getDashboard();
      startTransition(() => {
        setDashboard(next);
      });
    } catch (caughtError) {
      setError(caughtError instanceof Error ? caughtError.message : "데이터를 불러오지 못했습니다.");
    } finally {
      if (mode === "initial") {
        setLoading(false);
      } else {
        setRefreshing(false);
      }
    }
  });

  useEffect(() => {
    void loadDashboard("initial");
  }, []);

  const deferredSeverityFilter = useDeferredValue(severityFilter);

  if (loading) {
    return (
      <div className="status-screen">
        <div className="status-card">
          <p className="eyebrow">Booting</p>
          <h1>ICN Safety365+ Guard</h1>
          <p>제안서 원문 기준으로 보호구역·작업조건 복합위험 플랫폼을 초기화하는 중입니다.</p>
        </div>
      </div>
    );
  }

  if (error || !dashboard) {
    return (
      <div className="status-screen">
        <div className="status-card">
          <p className="eyebrow">Error</p>
          <h1>대시보드 로딩 실패</h1>
          <p>{error ?? "알 수 없는 오류"}</p>
          <button className="primary-button" onClick={() => void loadDashboard("initial")}>
            다시 시도
          </button>
        </div>
      </div>
    );
  }

  const filteredAlerts =
    deferredSeverityFilter === "all"
      ? dashboard.alerts
      : dashboard.alerts.filter((alert) => alert.severity === deferredSeverityFilter);

  const topAlert = filteredAlerts[0] ?? dashboard.alerts[0];
  const primaryZone = dashboard.zones[0];
  const highestShift = [...dashboard.shifts].sort((left, right) => right.avgCompositeRisk - left.avgCompositeRisk)[0];
  const latestTrend = dashboard.trends[dashboard.trends.length - 1];

  return (
    <div className="app-shell">
      <div className="ambient ambient-left" />
      <div className="ambient ambient-right" />
      <div className="ambient ambient-center" />

      <header className="hero">
        <div className="hero-copy">
          <div className="hero-kicker-row">
            <p className="eyebrow">Operational AI Safety Stack</p>
            <div className="hero-live-pill">
              <span className="hero-live-dot" />
              실시간 데모 모드
            </div>
          </div>
          <div className="hero-headline-block">
            <h1>ICN Safety365+ Guard</h1>
            <p className="hero-summary">{dashboard.overview.headline}</p>
            <p className="hero-summary secondary">{dashboard.overview.narrative}</p>
          </div>
          <div className="hero-actions">
            <button className="primary-button" onClick={() => void loadDashboard("refresh")} disabled={refreshing}>
              <Sparkles size={18} />
              {refreshing ? "새 시나리오 생성 중..." : "새 운영 시나리오 생성"}
            </button>
            <a className="secondary-button" href="#simulator">
              <Workflow size={18} />
              시뮬레이터로 이동
            </a>
          </div>
          <div className="hero-mini-grid">
            <article className="hero-mini-card">
              <span>우선 개입 구역</span>
              <strong>{primaryZone.zone}</strong>
              <p>복합위험 {primaryZone.compositeRisk} / 이상출입 {primaryZone.accessAnomalyRate}%</p>
            </article>
            <article className="hero-mini-card">
              <span>최고 부하 교대</span>
              <strong>{highestShift.shiftType}</strong>
              <p>교대 평균 복합위험 {highestShift.avgCompositeRisk}</p>
            </article>
            <article className="hero-mini-card hero-mini-card-accent">
              <span>최근 시점 위험</span>
              <strong>{latestTrend.compositeRisk}</strong>
              <p>{latestTrend.label} 기준 복합위험 추세</p>
            </article>
          </div>
        </div>

        <div className="hero-panel">
          <div className="hero-panel-topline">
            <span>PoC 모드</span>
            <span>{formatGeneratedAt(dashboard.generatedAt)} 갱신</span>
          </div>
          <div className="hero-score">
            <p>평균 복합위험</p>
            <strong>{dashboard.overview.averageCompositeRisk}</strong>
            <span>권고 중심 운영 AI</span>
          </div>
          <div className="hero-context">
            <p className="hero-context-title">추천 실증 포커스</p>
            <p>{dashboard.overview.recommendedFocus}</p>
          </div>
          <div className="hero-tags">
            <span>{dashboard.overview.deploymentReadiness}</span>
            <span>영상·생체정보 비사용</span>
            <span>설명가능형 운영개입</span>
          </div>
          <div className="hero-signal-stack">
            <article className="hero-signal-card">
              <span>보호구역 신호</span>
              <strong>{topAlert.accessRisk}</strong>
              <p>근무표·작업허가·체류 맥락 기반 이상출입 판단</p>
            </article>
            <article className="hero-signal-card">
              <span>작업조건 신호</span>
              <strong>{topAlert.workloadRisk}</strong>
              <p>교대패턴·휴게·반복작업·Safety365 잔여 위험 반영</p>
            </article>
          </div>
        </div>
      </header>

      <SectionNav items={sectionLinks} />

      <main className="page-content">
        <section className="metrics-grid">
          <MetricCard
            eyebrow="Active Alerts"
            value={`${dashboard.overview.activeAlerts}건`}
            detail={`긴급 ${dashboard.overview.criticalAlerts}건 포함`}
            icon={<BellRing size={22} />}
          />
          <MetricCard
            eyebrow="High-Risk Zones"
            value={`${dashboard.overview.highRiskZones}개`}
            detail="복합위험 70점 이상 구역"
            icon={<ShieldAlert size={22} />}
          />
          <MetricCard
            eyebrow="Intervention Coverage"
            value={`${dashboard.overview.interventionRate}%`}
            detail="AI 권고 기반 선제 개입률"
            icon={<Radar size={22} />}
          />
          <MetricCard
            eyebrow="Predicted Near-Miss Drop"
            value={`${dashboard.overview.predictedNearMissReduction}%`}
            detail="반복 취약패턴 감소 예상치"
            icon={<ShieldCheck size={22} />}
          />
        </section>

        <section className="panel spotlight-panel">
          <div className="panel-heading panel-heading-spaced">
            <div>
              <p className="eyebrow">Top Priority Alert</p>
              <h2>{topAlert.title}</h2>
              <p className="section-copy">{topAlert.summary}</p>
            </div>
            <div className={`spotlight-badge severity-${topAlert.severity}`}>
              <span>{topAlert.severity.toUpperCase()}</span>
              <strong>{topAlert.score}</strong>
            </div>
          </div>
          <div className="spotlight-grid">
            <div>
              <p className="spotlight-label">담당 조직</p>
              <strong>{topAlert.owner}</strong>
              <p className="table-subcopy">{topAlert.responseSlaMinutes}분 이내 대응</p>
            </div>
            <div>
              <p className="spotlight-label">핵심 사유</p>
              <ul className="stack-list compact">
                {topAlert.reasons.slice(0, 3).map((reason) => (
                  <li key={reason}>{reason}</li>
                ))}
              </ul>
            </div>
            <div>
              <p className="spotlight-label">즉시 조치</p>
              <ul className="stack-list compact">
                {topAlert.recommendedActions.slice(0, 3).map((action) => (
                  <li key={action}>{action}</li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        <section id="command-center" className="two-column-grid">
          <article className="panel">
            <div className="panel-heading">
              <div>
                <p className="eyebrow">Command Center</p>
                <h2>시간대별 복합위험 흐름</h2>
                <p className="section-copy">출입 이상과 작업조건 위험이 언제 겹치는지, 그리고 그때 개입 건수가 어떻게 올라가는지 함께 봅니다.</p>
              </div>
            </div>
            <div className="chart-shell">
              <ResponsiveContainer width="100%" height={340}>
                <LineChart data={dashboard.trends}>
                  <CartesianGrid stroke="rgba(255,255,255,0.08)" vertical={false} />
                  <XAxis dataKey="label" tickLine={false} axisLine={false} stroke="#8ca1b3" />
                  <YAxis tickLine={false} axisLine={false} stroke="#8ca1b3" />
                  <Tooltip contentStyle={tooltipStyle} />
                  <Line type="monotone" dataKey="accessRisk" stroke="#5fd1c6" strokeWidth={3} dot={false} />
                  <Line type="monotone" dataKey="workloadRisk" stroke="#f2a65a" strokeWidth={3} dot={false} />
                  <Line type="monotone" dataKey="compositeRisk" stroke="#ff6b4a" strokeWidth={4} dot={false} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </article>

          <article className="panel">
            <div className="panel-heading">
              <div>
                <p className="eyebrow">Shift Pressure</p>
                <h2>교대별 작업부하 구조</h2>
                <p className="section-copy">정적 위험성평가가 놓치기 쉬운 교대 패턴과 작업부하 누적을 한 번에 보여줍니다.</p>
              </div>
            </div>
            <div className="chart-shell">
              <ResponsiveContainer width="100%" height={340}>
                <BarChart data={dashboard.shifts}>
                  <CartesianGrid stroke="rgba(255,255,255,0.08)" vertical={false} />
                  <XAxis dataKey="shiftType" tickLine={false} axisLine={false} stroke="#8ca1b3" />
                  <YAxis tickLine={false} axisLine={false} stroke="#8ca1b3" />
                  <Tooltip contentStyle={tooltipStyle} />
                  <Bar dataKey="avgFatigueRisk" fill="#f2a65a" radius={[10, 10, 0, 0]} />
                  <Bar dataKey="avgMusculoskeletalRisk" fill="#5fd1c6" radius={[10, 10, 0, 0]} />
                  <Bar dataKey="avgCompositeRisk" fill="#ff6b4a" radius={[10, 10, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
            <div className="shift-caption-grid">
              {dashboard.shifts.map((shift) => (
                <div key={shift.shiftType} className="shift-caption-card">
                  <strong>{shift.shiftType}</strong>
                  <p>{shift.recommendedAction}</p>
                </div>
              ))}
            </div>
          </article>
        </section>

        <section id="zone-priority" className="two-column-grid">
          <article className="panel">
            <div className="panel-heading">
              <div>
                <p className="eyebrow">Zone Priority</p>
                <h2>구역별 우선 개입 순위</h2>
              </div>
            </div>
            <div className="zone-grid">
              {dashboard.zones.map((zone) => (
                <ZoneCard key={zone.zone} zone={zone} />
              ))}
            </div>
          </article>

          <article className="panel">
            <div className="panel-heading">
              <div>
                <p className="eyebrow">Scenario Library</p>
                <h2>대표 운영 시나리오</h2>
              </div>
            </div>
            <div className="scenario-list">
              {dashboard.scenarios.map((scenario) => (
                <article className="scenario-card" key={scenario.id}>
                  <div className="scenario-card-topline">
                    <span>{scenario.shiftType}</span>
                    <strong>{scenario.score}</strong>
                  </div>
                  <h3>{scenario.title}</h3>
                  <p>{scenario.description}</p>
                  <div className="scenario-footer">
                    <span>{scenario.zone}</span>
                    <span>{scenario.trigger}</span>
                  </div>
                  <div className="scenario-response">{scenario.responseDesign}</div>
                </article>
              ))}
            </div>
          </article>
        </section>

        <section id="live-alerts" className="panel">
          <div className="panel-heading panel-heading-spaced">
            <div>
              <p className="eyebrow">Live Alerts</p>
              <h2>설명가능한 현장 경보 큐</h2>
            </div>
            <div className="filter-row">
              {severityFilters.map((filter) => (
                <button
                  key={filter}
                  className={`filter-chip ${severityFilter === filter ? "active" : ""}`}
                  onClick={() => setSeverityFilter(filter)}
                >
                  {filter === "all" ? "전체" : filter.toUpperCase()}
                </button>
              ))}
            </div>
          </div>
          <AlertTable alerts={filteredAlerts} />
        </section>

        <section id="playbooks" className="panel">
          <div className="panel-heading">
            <div>
              <p className="eyebrow">Response Playbooks</p>
              <h2>단계별 운영 조치 체계</h2>
              <p className="section-copy">관심, 주의, 경고, 긴급 단계에서 누가 몇 분 안에 무엇을 해야 하는지를 바로 제시합니다.</p>
            </div>
          </div>
          <PlaybookBoard items={dashboard.playbooks} />
        </section>

        <div id="simulator">
          <ScenarioSimulator
            initialResult={{
              accessRisk: 68,
              workloadRisk: 73,
              compositeRisk: 81,
              severity: "critical",
              owner: "보안상황실 + 안전총괄",
              responseSlaMinutes: 5,
              reasons: [
                "근무표와 맞지 않는 시간대 접근",
                "연속 야간근무 2회",
                "고반복 작업 비중 60%",
                "Safety365 잔여 위험 52점"
              ],
              recommendedActions: [
                "당일 근무표와 배치 계획을 즉시 대조합니다.",
                "2인 1조 재확인 전까지 단독 작업을 중지합니다.",
                "출입 재확인과 작업 일시 중지 또는 대체인력 투입 여부를 즉시 검토합니다."
              ]
            }}
          />
        </div>
      </main>
    </div>
  );
}

const tooltipStyle = {
  backgroundColor: "rgba(6, 20, 30, 0.94)",
  border: "1px solid rgba(255,255,255,0.1)",
  borderRadius: 16,
  color: "#f5f5f5"
};

function formatGeneratedAt(value: string) {
  return new Intl.DateTimeFormat("ko-KR", {
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit"
  }).format(new Date(value));
}
