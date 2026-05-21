import type {
  AccessEvent,
  DashboardResponse,
  PlaybookStage,
  ScenarioCard,
  ShiftSnapshot,
  ShiftType,
  TrendPoint,
  WorkerProfile,
  ZoneSensitivity
} from "../../shared/types.js";
import { buildAlert, scoreWorkloadRisk, severityWeight } from "../risk-engine.js";

const zoneCatalog: Array<{ zone: string; zoneSensitivity: ZoneSensitivity; operatorFocus: string }> = [
  { zone: "T2 수하물 이송 코어", zoneSensitivity: "sterile", operatorFocus: "수하물 피크 시간대와 반복작업 부담을 함께 관리" },
  { zone: "계류장 램프 서측", zoneSensitivity: "airside", operatorFocus: "항공기 도착 웨이브와 야간 인력 피로를 동시 감시" },
  { zone: "화물터미널 B동", zoneSensitivity: "restricted", operatorFocus: "승인 누락과 화물 상하차 고반복 작업을 동시 확인" },
  { zone: "보안순찰 동선 A", zoneSensitivity: "restricted", operatorFocus: "정상 순찰 동선 대비 비정상 체류를 조기 탐지" },
  { zone: "항공등화 유지보수 구역", zoneSensitivity: "airside", operatorFocus: "고위험 작업허가와 단독작업 여부를 우선 확인" },
  { zone: "입국장 제한구역 연결통로", zoneSensitivity: "sterile", operatorFocus: "민감구역 접근과 근무표 불일치를 함께 모니터링" },
  { zone: "일반시설 지원 허브", zoneSensitivity: "general", operatorFocus: "저위험 구역에서도 작업부하 급상승 패턴을 선별" }
];

const roleBlueprints = [
  {
    team: "Ramp Alpha",
    role: "램프 지원",
    taskType: "항공기 턴어라운드 지원",
    zone: "계류장 램프 서측",
    pairRequired: true,
    repetitionBase: 0.58,
    loadBase: 0.81,
    environmentBase: 0.75,
    residualBase: 0.52
  },
  {
    team: "Baggage Flow",
    role: "수하물 처리",
    taskType: "수하물 투입·정렬",
    zone: "T2 수하물 이송 코어",
    pairRequired: false,
    repetitionBase: 0.86,
    loadBase: 0.83,
    environmentBase: 0.42,
    residualBase: 0.46
  },
  {
    team: "Cargo Delta",
    role: "화물 상하차",
    taskType: "ULD 상하차",
    zone: "화물터미널 B동",
    pairRequired: true,
    repetitionBase: 0.75,
    loadBase: 0.74,
    environmentBase: 0.57,
    residualBase: 0.55
  },
  {
    team: "Patrol Echo",
    role: "보안 순찰",
    taskType: "보호구역 순찰",
    zone: "보안순찰 동선 A",
    pairRequired: false,
    repetitionBase: 0.32,
    loadBase: 0.58,
    environmentBase: 0.36,
    residualBase: 0.28
  },
  {
    team: "Airfield Ops",
    role: "항공등화 유지보수",
    taskType: "등화 점검·수리",
    zone: "항공등화 유지보수 구역",
    pairRequired: true,
    repetitionBase: 0.43,
    loadBase: 0.7,
    environmentBase: 0.78,
    residualBase: 0.62
  },
  {
    team: "Border Support",
    role: "출입통제 지원",
    taskType: "입국장 제한구역 지원",
    zone: "입국장 제한구역 연결통로",
    pairRequired: false,
    repetitionBase: 0.38,
    loadBase: 0.62,
    environmentBase: 0.35,
    residualBase: 0.34
  },
  {
    team: "Facility Support",
    role: "시설 유지보수",
    taskType: "일반시설 유지보수",
    zone: "일반시설 지원 허브",
    pairRequired: false,
    repetitionBase: 0.42,
    loadBase: 0.52,
    environmentBase: 0.3,
    residualBase: 0.26
  }
];

const names = [
  "김도윤",
  "박서준",
  "이하린",
  "최예준",
  "정지우",
  "한유진",
  "윤시우",
  "오민재",
  "송하은",
  "임준호",
  "강서연",
  "조현우",
  "신채원",
  "배지호",
  "유아린",
  "문도현",
  "남서윤",
  "홍민석",
  "서하율",
  "노시온",
  "장지안",
  "고태윤",
  "권서하",
  "전유찬",
  "심하은",
  "정도윤",
  "서민석",
  "유준서"
];

export function buildDashboardData(seed = createSeed()): DashboardResponse {
  const rng = mulberry32(seed);
  const workers = createWorkers(rng);
  const workerMap = new Map(workers.map((worker) => [worker.id, worker]));
  const workloadMap = new Map(workers.map((worker) => [worker.id, scoreWorkloadRisk(worker)]));
  const accessEvents = createAccessEvents(rng, workers);
  const alerts = accessEvents
    .map((event) => buildAlert(event, workerMap.get(event.workerId)!))
    .sort((left, right) => right.score - left.score)
    .slice(0, 12);

  const zones = zoneCatalog.map((zoneInfo) => {
    const zoneWorkers = workers.filter((worker) => worker.zone === zoneInfo.zone);
    const zoneAlerts = alerts.filter((alert) => alert.zone === zoneInfo.zone);
    const relatedEvents = accessEvents.filter((event) => event.zone === zoneInfo.zone);
    const zoneWorkloadAvg = average(zoneWorkers.map((worker) => workloadMap.get(worker.id)!.workloadRisk));
    const zoneCompositeAvg = average(zoneAlerts.map((alert) => alert.score));
    const anomalyRate =
      relatedEvents.reduce((sum, event) => sum + (event.repeatedEntriesIn90m >= 3 || !event.withinScheduledWindow || !event.permitConfirmed ? 1 : 0), 0) /
      Math.max(1, relatedEvents.length);
    const keyDrivers = dedupe(
      zoneAlerts.flatMap((alert) => alert.reasons.slice(0, 2))
    ).slice(0, 3);

    return {
      zone: zoneInfo.zone,
      zoneSensitivity: zoneInfo.zoneSensitivity,
      compositeRisk: Math.round(zoneCompositeAvg || zoneWorkloadAvg * 0.82),
      accessAnomalyRate: Math.round(anomalyRate * 100),
      workloadRisk: Math.round(zoneWorkloadAvg),
      alertCount: zoneAlerts.length,
      activeWorkers: zoneWorkers.length,
      keyDrivers,
      operatorFocus: zoneInfo.operatorFocus
    };
  });

  const shifts = buildShiftSnapshots(workers, workloadMap, alerts);
  const trends = buildTrendSeries(alerts, workers);
  const scenarios = buildScenarios(alerts);

  return {
    generatedAt: new Date().toISOString(),
    overview: {
      headline: "보호구역 맥락과 작업조건을 한 화면에서 엮어, 사고 전 우선 개입 지점을 선제적으로 찾는 운영형 AI 안전플랫폼",
      narrative:
        "권한 유무만 보는 출입관리와 정적 위험성평가를 넘어서, 시간대·작업허가·교대패턴·Safety365 결과·near-miss 이력을 결합한 복합위험 운영모델로 재구성했습니다.",
      activeAlerts: alerts.length,
      criticalAlerts: alerts.filter((alert) => alert.severity === "critical").length,
      highRiskZones: zones.filter((zone) => zone.compositeRisk >= 70).length,
      interventionRate: 76,
      averageCompositeRisk: Math.round(average(alerts.map((alert) => alert.score))),
      predictedNearMissReduction: 27,
      deploymentReadiness: "기존 운영데이터 기반 PoC 즉시 실증 가능",
      recommendedFocus: "야간 항공등화·계류장 램프·수하물 코어를 1차 실증 구역으로 우선 적용"
    },
    alerts,
    zones,
    shifts,
    trends,
    scenarios,
    playbooks: buildPlaybooks()
  };
}

function createWorkers(rng: () => number): WorkerProfile[] {
  const workers: WorkerProfile[] = [];
  const shiftTypes: ShiftType[] = ["day", "swing", "night"];

  roleBlueprints.forEach((blueprint, groupIndex) => {
    for (let index = 0; index < 5; index += 1) {
      const workerIndex = groupIndex * 5 + index;
      const shiftType = shiftTypes[(groupIndex + index) % shiftTypes.length];
      const overtimeHours = round(0.2 + rng() * (shiftType === "night" ? 3.2 : 2.2));
      workers.push({
        id: `worker-${workerIndex + 1}`,
        name: names[workerIndex % names.length],
        team: blueprint.team,
        role: blueprint.role,
        taskType: blueprint.taskType,
        zone: blueprint.zone,
        shiftType,
        hoursWorked: round(7.8 + overtimeHours),
        overtimeHours,
        consecutiveNightShifts: shiftType === "night" ? Math.floor(1 + rng() * 4) : Math.floor(rng() * 2),
        breakCoverage: round(0.56 + rng() * 0.4),
        taskRepetitionLevel: round(blueprint.repetitionBase + (rng() - 0.5) * 0.18),
        workVolumeIndex: round(blueprint.loadBase + (rng() - 0.5) * 0.18),
        environmentStress: round(blueprint.environmentBase + (rng() - 0.5) * 0.18),
        pairRequired: blueprint.pairRequired,
        pairAssigned: blueprint.pairRequired ? rng() > 0.16 : true,
        permitCoverage: round(0.72 + rng() * 0.28),
        nearMissCount: Math.floor(rng() * 3),
        trainingFreshness: round(0.62 + rng() * 0.32),
        safety365ResidualRisk: round(blueprint.residualBase + (rng() - 0.5) * 0.16)
      });
    }
  });

  return workers;
}

function createAccessEvents(rng: () => number, workers: WorkerProfile[]): AccessEvent[] {
  const events: AccessEvent[] = [];
  const now = Date.now();

  const seededEvents: Array<Partial<AccessEvent> & { workerId: string }> = [
    {
      workerId: "worker-5",
      zone: "항공등화 유지보수 구역",
      zoneSensitivity: "airside",
      scheduledForZone: false,
      withinScheduledWindow: false,
      repeatedEntriesIn90m: 4,
      dwellMinutes: 48,
      maxExpectedDwellMinutes: 18,
      permitConfirmed: false
    },
    {
      workerId: "worker-2",
      zone: "T2 수하물 이송 코어",
      zoneSensitivity: "sterile",
      scheduledForZone: true,
      withinScheduledWindow: false,
      repeatedEntriesIn90m: 3,
      dwellMinutes: 36,
      maxExpectedDwellMinutes: 20,
      permitConfirmed: true
    },
    {
      workerId: "worker-13",
      zone: "화물터미널 B동",
      zoneSensitivity: "restricted",
      scheduledForZone: false,
      withinScheduledWindow: true,
      repeatedEntriesIn90m: 5,
      dwellMinutes: 52,
      maxExpectedDwellMinutes: 25,
      permitConfirmed: false
    },
    {
      workerId: "worker-24",
      zone: "입국장 제한구역 연결통로",
      zoneSensitivity: "sterile",
      scheduledForZone: false,
      withinScheduledWindow: false,
      repeatedEntriesIn90m: 4,
      dwellMinutes: 43,
      maxExpectedDwellMinutes: 22,
      permitConfirmed: false
    }
  ];

  seededEvents.forEach((seed, index) => {
    const worker = workers.find((candidate) => candidate.id === seed.workerId)!;
    events.push({
      id: `event-seeded-${index + 1}`,
      workerId: worker.id,
      workerName: worker.name,
      team: worker.team,
      zone: seed.zone ?? worker.zone,
      zoneSensitivity: seed.zoneSensitivity ?? "restricted",
      timestamp: new Date(now - (index + 1) * 23 * 60 * 1000).toISOString(),
      scheduledForZone: seed.scheduledForZone ?? true,
      withinScheduledWindow: seed.withinScheduledWindow ?? true,
      repeatedEntriesIn90m: seed.repeatedEntriesIn90m ?? 1,
      dwellMinutes: seed.dwellMinutes ?? 20,
      maxExpectedDwellMinutes: seed.maxExpectedDwellMinutes ?? 20,
      permitConfirmed: seed.permitConfirmed ?? true
    });
  });

  for (let index = 0; index < 24; index += 1) {
    const worker = workers[Math.floor(rng() * workers.length)];
    const workerZoneInfo = zoneCatalog.find((zone) => zone.zone === worker.zone)!;
    const alternateZoneInfo = zoneCatalog[Math.floor(rng() * zoneCatalog.length)];
    const risky = rng() > 0.58;
    const dwellBaseline = 16 + Math.floor(rng() * 16);

    events.push({
      id: `event-${index + 1}`,
      workerId: worker.id,
      workerName: worker.name,
      team: worker.team,
      zone: risky && rng() > 0.45 ? alternateZoneInfo.zone : worker.zone,
      zoneSensitivity: risky && rng() > 0.45 ? alternateZoneInfo.zoneSensitivity : workerZoneInfo.zoneSensitivity,
      timestamp: new Date(now - (index + 5) * 14 * 60 * 1000).toISOString(),
      scheduledForZone: risky ? rng() > 0.34 : true,
      withinScheduledWindow: risky ? rng() > 0.38 : true,
      repeatedEntriesIn90m: risky ? 2 + Math.floor(rng() * 4) : Math.floor(rng() * 2),
      dwellMinutes: dwellBaseline + (risky ? 8 + Math.floor(rng() * 26) : Math.floor(rng() * 8)),
      maxExpectedDwellMinutes: dwellBaseline,
      permitConfirmed: risky ? rng() > 0.32 : true
    });
  }

  return events;
}

function buildShiftSnapshots(
  workers: WorkerProfile[],
  workloadMap: Map<string, ReturnType<typeof scoreWorkloadRisk>>,
  alerts: DashboardResponse["alerts"]
): ShiftSnapshot[] {
  return (["day", "swing", "night"] as ShiftType[]).map((shiftType) => {
    const shiftWorkers = workers.filter((worker) => worker.shiftType === shiftType);
    const workload = shiftWorkers.map((worker) => workloadMap.get(worker.id)!);
    const shiftAlerts = alerts.filter((alert) => shiftWorkers.some((worker) => worker.name === alert.workerName));

    return {
      shiftType,
      avgFatigueRisk: Math.round(average(workload.map((item) => item.fatigueRisk))),
      avgMusculoskeletalRisk: Math.round(average(workload.map((item) => item.musculoskeletalRisk))),
      avgCompositeRisk: Math.round(average(shiftAlerts.map((alert) => alert.score)) || average(workload.map((item) => item.workloadRisk))),
      overloadedTeams: new Set(shiftWorkers.filter((worker) => workloadMap.get(worker.id)!.workloadRisk >= 68).map((worker) => worker.team)).size,
      highestPressureTask:
        shiftWorkers
          .slice()
          .sort((left, right) => workloadMap.get(right.id)!.workloadRisk - workloadMap.get(left.id)!.workloadRisk)[0]
          ?.taskType ?? "작업 없음",
      recommendedAction:
        shiftType === "night"
          ? "야간조에 휴게 확보와 2인 1조 점검을 우선 배정"
          : shiftType === "swing"
            ? "물량 피크 시간대에 보조 인력을 전진 배치"
            : "출입허가와 작업허가 적합성 사전 점검 강화"
    };
  });
}

function buildTrendSeries(alerts: DashboardResponse["alerts"], workers: WorkerProfile[]): TrendPoint[] {
  const avgAlertRisk = average(alerts.map((alert) => alert.score));
  const avgWorkloadRisk = average(workers.map((worker) => scoreWorkloadRisk(worker).workloadRisk));
  const labels = ["00시", "03시", "06시", "09시", "12시", "15시", "18시", "21시"];

  return labels.map((label, index) => {
    const wave = Math.sin((index / labels.length) * Math.PI * 1.55);
    const accessRisk = Math.round(avgAlertRisk * 0.78 + wave * 11 + index * 1.1);
    const workloadRisk = Math.round(avgWorkloadRisk * 0.9 + (index > 4 ? 9 : 3) + wave * 5);
    const compositeRisk = Math.round(accessRisk * 0.49 + workloadRisk * 0.51);

    return {
      label,
      accessRisk: clamp(accessRisk),
      workloadRisk: clamp(workloadRisk),
      compositeRisk: clamp(compositeRisk),
      interventions: Math.max(1, Math.round((compositeRisk / 25) * (index > 4 ? 1.1 : 0.9)))
    };
  });
}

function buildScenarios(alerts: DashboardResponse["alerts"]): ScenarioCard[] {
  return alerts.slice(0, 4).map((alert, index) => ({
    id: `scenario-${index + 1}`,
    title:
      index === 0
        ? "야간 항공등화 구역 복합위험"
        : index === 1
          ? "수하물 코어 반복 재출입"
          : index === 2
            ? "입국장 제한구역 승인 누락"
            : "화물터미널 작업허가 누락",
    description: alert.summary,
    zone: alert.zone,
    shiftType: index === 0 ? "night" : index === 1 ? "swing" : "day",
    score: alert.score,
    trigger: alert.reasons[0] ?? "복합위험 상승",
    responseDesign:
      alert.severity === "critical"
        ? "보안상황실과 안전총괄이 동시에 개입하고, 작업 일시중지 여부를 판단"
        : "현장관리자가 휴게·작업순서·작업허가 상태를 같은 교대 내에 정리"
  }));
}

function buildPlaybooks(): PlaybookStage[] {
  return [
    {
      severity: "interest",
      objective: "패턴 감시와 사전 브리핑 반영",
      trigger: "정상 패턴 이탈이 경미하지만 반복 가능성이 보일 때",
      owner: "현장 반장",
      slaMinutes: 60,
      actions: ["다음 교대 브리핑에 패턴 반영", "작업허가와 배치계획 점검", "휴게·작업순서 재확인"]
    },
    {
      severity: "caution",
      objective: "같은 교대 내 사전 개입",
      trigger: "이상출입과 작업부하가 동시에 상승하되 긴급 중단 전 단계일 때",
      owner: "안전관리감독자",
      slaMinutes: 30,
      actions: ["휴게시간 즉시 확보", "2인 1조 적정성 재확인", "작업허가와 배치 정보 재검증"]
    },
    {
      severity: "warning",
      objective: "고위험 작업 투입 조정",
      trigger: "민감구역 접근과 피로·근골격 부담이 동시에 높게 나타날 때",
      owner: "안전통제실",
      slaMinutes: 15,
      actions: ["작업 전환 또는 순서 조정", "관리자 현장 확인", "추가 승인·보조인력 투입"]
    },
    {
      severity: "critical",
      objective: "사고 직전 상태 차단",
      trigger: "승인 누락·비정상 체류·고부하 작업상태가 겹쳐 즉시 개입이 필요할 때",
      owner: "보안상황실 + 안전총괄",
      slaMinutes: 5,
      actions: ["출입 재확인", "작업 일시 중지 여부 판단", "대체인력 투입 또는 현장 통제", "조치 이력 기록"]
    }
  ];
}

function average(values: number[]) {
  if (values.length === 0) {
    return 0;
  }

  return values.reduce((sum, value) => sum + value, 0) / values.length;
}

function dedupe(values: string[]) {
  return Array.from(new Set(values));
}

function round(value: number) {
  return Math.round(value * 100) / 100;
}

function clamp(value: number) {
  return Math.max(0, Math.min(100, value));
}

function createSeed() {
  return Math.floor(Math.random() * 1_000_000_000);
}

function mulberry32(seed: number) {
  return function generator() {
    let next = (seed += 0x6d2b79f5);
    next = Math.imul(next ^ (next >>> 15), next | 1);
    next ^= next + Math.imul(next ^ (next >>> 7), next | 61);
    return ((next ^ (next >>> 14)) >>> 0) / 4294967296;
  };
}
