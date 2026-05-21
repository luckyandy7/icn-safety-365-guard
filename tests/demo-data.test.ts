import { describe, expect, it } from "vitest";

import { buildDashboardData } from "../server/data/demoData.js";

describe("buildDashboardData", () => {
  it("produces deterministic data for the same seed", () => {
    const left = buildDashboardData(123);
    const right = buildDashboardData(123);

    expect(left.alerts.map((alert) => alert.score)).toEqual(right.alerts.map((alert) => alert.score));
    expect(left.zones.map((zone) => zone.compositeRisk)).toEqual(right.zones.map((zone) => zone.compositeRisk));
  });

  it("changes the generated scenario mix for different seeds", () => {
    const left = buildDashboardData(123);
    const right = buildDashboardData(456);

    expect(left.alerts.map((alert) => alert.score)).not.toEqual(right.alerts.map((alert) => alert.score));
  });

  it("contains proposal-oriented product sections", () => {
    const dashboard = buildDashboardData(123);

    expect(dashboard.playbooks.length).toBeGreaterThanOrEqual(4);
    expect(dashboard.scenarios.length).toBeGreaterThanOrEqual(3);
    expect(dashboard.alerts.length).toBeGreaterThan(0);
  });
});
