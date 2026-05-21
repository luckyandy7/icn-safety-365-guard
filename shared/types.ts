export type Severity = "interest" | "caution" | "warning" | "critical";

export type ZoneSensitivity = "general" | "restricted" | "sterile" | "airside";

export type ShiftType = "day" | "swing" | "night";

export type AlertStatus = "watch" | "investigating" | "stabilized";

export interface WorkerProfile {
  id: string;
  name: string;
  team: string;
  role: string;
  taskType: string;
  zone: string;
  shiftType: ShiftType;
  hoursWorked: number;
  overtimeHours: number;
  consecutiveNightShifts: number;
  breakCoverage: number;
  taskRepetitionLevel: number;
  workVolumeIndex: number;
  environmentStress: number;
  pairRequired: boolean;
  pairAssigned: boolean;
  permitCoverage: number;
  nearMissCount: number;
  trainingFreshness: number;
  safety365ResidualRisk: number;
}

export interface AccessEvent {
  id: string;
  workerId: string;
  workerName: string;
  team: string;
  zone: string;
  zoneSensitivity: ZoneSensitivity;
  timestamp: string;
  scheduledForZone: boolean;
  withinScheduledWindow: boolean;
  repeatedEntriesIn90m: number;
  dwellMinutes: number;
  maxExpectedDwellMinutes: number;
  permitConfirmed: boolean;
}

export interface ZoneSnapshot {
  zone: string;
  zoneSensitivity: ZoneSensitivity;
  compositeRisk: number;
  accessAnomalyRate: number;
  workloadRisk: number;
  alertCount: number;
  activeWorkers: number;
  keyDrivers: string[];
  operatorFocus: string;
}

export interface ShiftSnapshot {
  shiftType: ShiftType;
  avgFatigueRisk: number;
  avgMusculoskeletalRisk: number;
  avgCompositeRisk: number;
  overloadedTeams: number;
  highestPressureTask: string;
  recommendedAction: string;
}

export interface TrendPoint {
  label: string;
  accessRisk: number;
  workloadRisk: number;
  compositeRisk: number;
  interventions: number;
}

export interface AlertItem {
  id: string;
  severity: Severity;
  status: AlertStatus;
  score: number;
  accessRisk: number;
  workloadRisk: number;
  responseSlaMinutes: number;
  owner: string;
  timestamp: string;
  zone: string;
  zoneSensitivity: ZoneSensitivity;
  workerName: string;
  team: string;
  title: string;
  summary: string;
  reasons: string[];
  recommendedActions: string[];
}

export interface ScenarioCard {
  id: string;
  title: string;
  description: string;
  zone: string;
  shiftType: ShiftType;
  score: number;
  trigger: string;
  responseDesign: string;
}

export interface PlaybookStage {
  severity: Severity;
  objective: string;
  trigger: string;
  owner: string;
  slaMinutes: number;
  actions: string[];
}

export interface DashboardResponse {
  generatedAt: string;
  overview: {
    headline: string;
    narrative: string;
    activeAlerts: number;
    criticalAlerts: number;
    highRiskZones: number;
    interventionRate: number;
    averageCompositeRisk: number;
    predictedNearMissReduction: number;
    deploymentReadiness: string;
    recommendedFocus: string;
  };
  alerts: AlertItem[];
  zones: ZoneSnapshot[];
  shifts: ShiftSnapshot[];
  trends: TrendPoint[];
  scenarios: ScenarioCard[];
  playbooks: PlaybookStage[];
}

export interface SimulationInput {
  zoneSensitivity: ZoneSensitivity;
  overtimeHours: number;
  consecutiveNightShifts: number;
  breakCoverage: number;
  taskRepetitionLevel: number;
  workVolumeIndex: number;
  environmentStress: number;
  safety365ResidualRisk: number;
  accessMismatch: boolean;
  repeatEntryCount: number;
  dwellOverrunMinutes: number;
  permitMissing: boolean;
  nearMissCount: number;
  pairRequired: boolean;
  pairAssigned: boolean;
}

export interface SimulationResult {
  accessRisk: number;
  workloadRisk: number;
  compositeRisk: number;
  severity: Severity;
  owner: string;
  responseSlaMinutes: number;
  reasons: string[];
  recommendedActions: string[];
}
