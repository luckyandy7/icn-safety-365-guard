import { describe, expect, it } from "vitest";

import { simulateCompositeRisk } from "../server/risk-engine.js";

describe("simulateCompositeRisk", () => {
  it("raises a critical score when access and workload signals stack", () => {
    const result = simulateCompositeRisk({
      zoneSensitivity: "airside",
      overtimeHours: 4,
      consecutiveNightShifts: 4,
      breakCoverage: 0.55,
      taskRepetitionLevel: 0.82,
      workVolumeIndex: 0.9,
      environmentStress: 0.76,
      safety365ResidualRisk: 0.88,
      accessMismatch: true,
      repeatEntryCount: 5,
      dwellOverrunMinutes: 35,
      permitMissing: true,
      nearMissCount: 2,
      pairRequired: true,
      pairAssigned: false
    });

    expect(result.compositeRisk).toBeGreaterThanOrEqual(80);
    expect(result.severity).toBe("critical");
    expect(result.owner).toBe("보안상황실 + 안전총괄");
    expect(result.reasons).toContain("근무표와 맞지 않는 시간대 접근");
  });

  it("keeps the score materially lower for aligned operations", () => {
    const result = simulateCompositeRisk({
      zoneSensitivity: "general",
      overtimeHours: 0.5,
      consecutiveNightShifts: 0,
      breakCoverage: 0.96,
      taskRepetitionLevel: 0.18,
      workVolumeIndex: 0.25,
      environmentStress: 0.1,
      safety365ResidualRisk: 0.12,
      accessMismatch: false,
      repeatEntryCount: 0,
      dwellOverrunMinutes: 0,
      permitMissing: false,
      nearMissCount: 0,
      pairRequired: false,
      pairAssigned: true
    });

    expect(result.compositeRisk).toBeLessThan(45);
    expect(["interest", "caution"]).toContain(result.severity);
  });
});
