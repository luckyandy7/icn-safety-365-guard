import { z } from "zod";

import type {
  AccessEvent,
  AlertItem,
  AlertStatus,
  Severity,
  SimulationInput,
  SimulationResult,
  WorkerProfile,
  ZoneSensitivity
} from "../shared/types.js";

const zoneSensitivityWeight: Record<ZoneSensitivity, number> = {
  general: 8,
  restricted: 15,
  sterile: 22,
  airside: 28
};

const severityOrder: Severity[] = ["interest", "caution", "warning", "critical"];

const ownerBySeverity: Record<Severity, string> = {
  interest: "현장 반장",
  caution: "안전관리감독자",
  warning: "안전통제실",
  critical: "보안상황실 + 안전총괄"
};

const statusBySeverity: Record<Severity, AlertStatus> = {
  interest: "watch",
  caution: "watch",
  warning: "investigating",
  critical: "investigating"
};

const slaBySeverity: Record<Severity, number> = {
  interest: 60,
  caution: 30,
  warning: 15,
  critical: 5
};

export const simulationInputSchema = z.object({
  zoneSensitivity: z.enum(["general", "restricted", "sterile", "airside"]),
  overtimeHours: z.number().min(0).max(8),
  consecutiveNightShifts: z.number().int().min(0).max(7),
  breakCoverage: z.number().min(0).max(1),
  taskRepetitionLevel: z.number().min(0).max(1),
  workVolumeIndex: z.number().min(0).max(1),
  environmentStress: z.number().min(0).max(1),
  safety365ResidualRisk: z.number().min(0).max(1),
  accessMismatch: z.boolean(),
  repeatEntryCount: z.number().int().min(0).max(8),
  dwellOverrunMinutes: z.number().min(0).max(120),
  permitMissing: z.boolean(),
  nearMissCount: z.number().int().min(0).max(10),
  pairRequired: z.boolean(),
  pairAssigned: z.boolean()
});

export function severityFromScore(score: number): Severity {
  if (score < 40) {
    return "interest";
  }

  if (score < 60) {
    return "caution";
  }

  if (score < 80) {
    return "warning";
  }

  return "critical";
}

export function scoreWorkloadRisk(worker: WorkerProfile) {
  const fatigueDrivers: string[] = [];
  const musculoskeletalDrivers: string[] = [];
  const actions = new Set<string>();

  let fatigueRisk = 14;
  let musculoskeletalRisk = 12;

  if (worker.overtimeHours > 1) {
    fatigueRisk += worker.overtimeHours * 9;
    fatigueDrivers.push(`초과근무 ${worker.overtimeHours.toFixed(1)}시간 누적`);
    actions.add("다음 교대의 고위험 작업 배정을 낮추고 잔업을 분산합니다.");
  }

  if (worker.consecutiveNightShifts > 1) {
    fatigueRisk += worker.consecutiveNightShifts * 6.5;
    fatigueDrivers.push(`연속 야간근무 ${worker.consecutiveNightShifts}회`);
    actions.add("연속 야간근무를 끊고 회복 휴식 시간을 우선 보장합니다.");
  }

  if (worker.breakCoverage < 0.8) {
    const restGap = (1 - worker.breakCoverage) * 34;
    fatigueRisk += restGap;
    musculoskeletalRisk += restGap * 0.32;
    fatigueDrivers.push(`휴게 확보율 ${(worker.breakCoverage * 100).toFixed(0)}%`);
    actions.add("휴게시간을 즉시 확보하고 작업 순서를 재배열합니다.");
  }

  if (worker.taskRepetitionLevel > 0.55) {
    musculoskeletalRisk += worker.taskRepetitionLevel * 30;
    musculoskeletalDrivers.push(`고반복 작업 비중 ${(worker.taskRepetitionLevel * 100).toFixed(0)}%`);
    actions.add("동일 동작 반복 작업을 순환 배치로 전환합니다.");
  }

  if (worker.workVolumeIndex > 0.6) {
    const load = worker.workVolumeIndex * 25;
    fatigueRisk += load * 0.7;
    musculoskeletalRisk += load * 0.5;
    fatigueDrivers.push(`시간대별 작업량 지수 ${(worker.workVolumeIndex * 100).toFixed(0)}`);
    actions.add("피크 시간대에 보조 인력과 지원 장비를 추가합니다.");
  }

  if (worker.environmentStress > 0.55) {
    const stress = worker.environmentStress * 18;
    fatigueRisk += stress;
    musculoskeletalRisk += stress * 0.45;
    fatigueDrivers.push(`환경 스트레스 ${(worker.environmentStress * 100).toFixed(0)}점`);
    actions.add("기상·온습도 조건에 따라 작업 시간을 쪼개고 회복 시간을 늘립니다.");
  }

  if (worker.safety365ResidualRisk > 0.45) {
    const residual = worker.safety365ResidualRisk * 24;
    fatigueRisk += residual * 0.35;
    musculoskeletalRisk += residual * 0.65;
    musculoskeletalDrivers.push(`Safety365 잔여 위험 ${(worker.safety365ResidualRisk * 100).toFixed(0)}점`);
    actions.add("Safety365 고위험 작업 개선대책을 즉시 다시 적용합니다.");
  }

  if (worker.pairRequired && !worker.pairAssigned) {
    fatigueRisk += 8;
    musculoskeletalRisk += 13;
    musculoskeletalDrivers.push("2인 1조 필요 작업 단독 수행");
    actions.add("2인 1조 재확인 전까지 단독 작업을 중지합니다.");
  }

  if (worker.nearMissCount > 0) {
    fatigueRisk += worker.nearMissCount * 4;
    musculoskeletalRisk += worker.nearMissCount * 2.5;
    fatigueDrivers.push(`최근 near-miss ${worker.nearMissCount}건`);
    actions.add("최근 near-miss 패턴을 반영해 작업 전 브리핑을 강화합니다.");
  }

  if (worker.trainingFreshness < 0.7) {
    const trainingGap = (1 - worker.trainingFreshness) * 10;
    fatigueRisk += trainingGap * 0.4;
    musculoskeletalRisk += trainingGap * 0.7;
    musculoskeletalDrivers.push("교육·리마인드 주기 장기화");
    actions.add("교대 전 체크리스트와 리마인드 교육을 재실시합니다.");
  }

  const fatigue = clamp(Math.round(fatigueRisk));
  const musculoskeletal = clamp(Math.round(musculoskeletalRisk));
  const workloadRisk = clamp(Math.round(fatigue * 0.54 + musculoskeletal * 0.46));

  return {
    fatigueRisk: fatigue,
    musculoskeletalRisk: musculoskeletal,
    workloadRisk,
    reasons: [...fatigueDrivers, ...musculoskeletalDrivers].slice(0, 6),
    recommendedActions: Array.from(actions).slice(0, 5)
  };
}

export function scoreAccessRisk(event: AccessEvent) {
  const drivers: string[] = [];
  const actions = new Set<string>();
  let accessRisk = 10 + zoneSensitivityWeight[event.zoneSensitivity] * 0.72;

  if (!event.withinScheduledWindow) {
    accessRisk += 18;
    drivers.push("근무표와 맞지 않는 시간대 접근");
    actions.add("당일 근무표와 배치 계획을 즉시 대조합니다.");
  }

  if (!event.scheduledForZone) {
    accessRisk += 20;
    drivers.push("업무 배치와 맞지 않는 구역 접근");
    actions.add("업무 구역 변경 승인 여부를 확인합니다.");
  }

  if (event.repeatedEntriesIn90m >= 3) {
    accessRisk += Math.min(18, event.repeatedEntriesIn90m * 3);
    drivers.push(`90분 내 반복 재출입 ${event.repeatedEntriesIn90m}회`);
    actions.add("반복 재출입 사유를 현장관리자가 즉시 확인합니다.");
  }

  const dwellOverrun = Math.max(0, event.dwellMinutes - event.maxExpectedDwellMinutes);
  if (dwellOverrun > 0) {
    accessRisk += Math.min(14, dwellOverrun * 0.55);
    drivers.push(`예상 체류시간 대비 ${dwellOverrun}분 초과 체류`);
    actions.add("체류 초과 사유를 확인하고 출입 종료 여부를 재검증합니다.");
  }

  if (!event.permitConfirmed) {
    accessRisk += 22;
    drivers.push("사전 작업허가 또는 승인 누락");
    actions.add("작업허가와 임시 승인 상태를 재검증합니다.");
  }

  return {
    accessRisk: clamp(Math.round(accessRisk)),
    reasons: drivers,
    recommendedActions: Array.from(actions).slice(0, 4)
  };
}

export function buildAlert(event: AccessEvent, worker: WorkerProfile): AlertItem {
  const access = scoreAccessRisk(event);
  const workload = scoreWorkloadRisk(worker);
  const compositeRisk = scoreCompositeRisk({
    accessRisk: access.accessRisk,
    workloadRisk: workload.workloadRisk,
    zoneSensitivity: event.zoneSensitivity,
    nearMissCount: worker.nearMissCount,
    safety365ResidualRisk: worker.safety365ResidualRisk
  });
  const severity = severityFromScore(compositeRisk);

  const reasons = dedupe([...access.reasons, ...workload.reasons]).slice(0, 6);
  const recommendedActions = dedupe([...access.recommendedActions, ...workload.recommendedActions, escalationAction(severity)]).slice(0, 6);

  const summary =
    access.accessRisk >= workload.workloadRisk
      ? `${worker.name}의 보호구역 접근 맥락이 평소 패턴과 다르고, 작업조건 위험이 동시에 높아 대응 우선순위가 상승했습니다.`
      : `${worker.team} 근무조의 작업부하와 근골격 부담이 높아진 상태에서 보호구역 접근 이상 징후가 겹쳐 운영위험이 커졌습니다.`;

  const title =
    severity === "critical"
      ? "복합위험 긴급 대응"
      : severity === "warning"
        ? "보호구역·작업조건 동시 경고"
        : severity === "caution"
          ? "사전 개입 필요"
          : "관심 모니터링";

  return {
    id: event.id,
    severity,
    status: statusBySeverity[severity],
    score: compositeRisk,
    accessRisk: access.accessRisk,
    workloadRisk: workload.workloadRisk,
    responseSlaMinutes: slaBySeverity[severity],
    owner: ownerBySeverity[severity],
    timestamp: event.timestamp,
    zone: event.zone,
    zoneSensitivity: event.zoneSensitivity,
    workerName: worker.name,
    team: worker.team,
    title,
    summary,
    reasons,
    recommendedActions
  };
}

export function simulateCompositeRisk(input: SimulationInput): SimulationResult {
  const worker: WorkerProfile = {
    id: "simulation-worker",
    name: "시뮬레이션",
    team: "가상 근무조",
    role: "고위험 작업",
    taskType: "복합 작업",
    zone: "시뮬레이션 구역",
    shiftType: "night",
    hoursWorked: 8 + input.overtimeHours,
    overtimeHours: input.overtimeHours,
    consecutiveNightShifts: input.consecutiveNightShifts,
    breakCoverage: input.breakCoverage,
    taskRepetitionLevel: input.taskRepetitionLevel,
    workVolumeIndex: input.workVolumeIndex,
    environmentStress: input.environmentStress,
    pairRequired: input.pairRequired,
    pairAssigned: input.pairAssigned,
    permitCoverage: input.permitMissing ? 0.3 : 1,
    nearMissCount: input.nearMissCount,
    trainingFreshness: 0.78,
    safety365ResidualRisk: input.safety365ResidualRisk
  };

  const event: AccessEvent = {
    id: "simulation-event",
    workerId: worker.id,
    workerName: worker.name,
    team: worker.team,
    zone: "시뮬레이션 구역",
    zoneSensitivity: input.zoneSensitivity,
    timestamp: new Date().toISOString(),
    scheduledForZone: !input.accessMismatch,
    withinScheduledWindow: !input.accessMismatch,
    repeatedEntriesIn90m: input.repeatEntryCount,
    dwellMinutes: 20 + input.dwellOverrunMinutes,
    maxExpectedDwellMinutes: 20,
    permitConfirmed: !input.permitMissing
  };

  const access = scoreAccessRisk(event);
  const workload = scoreWorkloadRisk(worker);
  const compositeRisk = scoreCompositeRisk({
    accessRisk: access.accessRisk,
    workloadRisk: workload.workloadRisk,
    zoneSensitivity: input.zoneSensitivity,
    nearMissCount: input.nearMissCount,
    safety365ResidualRisk: input.safety365ResidualRisk
  });
  const severity = severityFromScore(compositeRisk);

  return {
    accessRisk: access.accessRisk,
    workloadRisk: workload.workloadRisk,
    compositeRisk,
    severity,
    owner: ownerBySeverity[severity],
    responseSlaMinutes: slaBySeverity[severity],
    reasons: dedupe([...access.reasons, ...workload.reasons]).slice(0, 6),
    recommendedActions: dedupe([...access.recommendedActions, ...workload.recommendedActions, escalationAction(severity)]).slice(0, 6)
  };
}

export function severityWeight(severity: Severity) {
  return severityOrder.indexOf(severity) + 1;
}

function scoreCompositeRisk(input: {
  accessRisk: number;
  workloadRisk: number;
  zoneSensitivity: ZoneSensitivity;
  nearMissCount: number;
  safety365ResidualRisk: number;
}) {
  return clamp(
    Math.round(
      input.accessRisk * 0.42 +
        input.workloadRisk * 0.36 +
        zoneSensitivityWeight[input.zoneSensitivity] * 0.7 +
        input.nearMissCount * 4 +
        input.safety365ResidualRisk * 18
    )
  );
}

function escalationAction(severity: Severity) {
  switch (severity) {
    case "critical":
      return "출입 재확인과 작업 일시 중지 또는 대체인력 투입 여부를 즉시 검토합니다.";
    case "warning":
      return "2인 1조 재확인과 작업 순서 재조정을 우선 시행합니다.";
    case "caution":
      return "휴게 확보와 작업허가 재점검을 같은 교대 내에 완료합니다.";
    default:
      return "패턴을 모니터링하면서 다음 교대 전 브리핑에 반영합니다.";
  }
}

function clamp(value: number) {
  return Math.max(0, Math.min(100, value));
}

function dedupe(items: string[]) {
  return Array.from(new Set(items));
}
