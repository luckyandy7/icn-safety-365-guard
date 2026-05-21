import request from "supertest";
import { describe, expect, it } from "vitest";

import { createApp } from "../server/app.js";

describe("API", () => {
  const app = createApp();

  it("returns a populated dashboard payload", async () => {
    const response = await request(app).get("/api/dashboard");

    expect(response.status).toBe(200);
    expect(response.body.overview.activeAlerts).toBeGreaterThan(0);
    expect(response.body.alerts.length).toBeGreaterThan(0);
    expect(response.body.zones.length).toBeGreaterThan(0);
    expect(response.body.playbooks.length).toBeGreaterThan(0);
  });

  it("simulates risk with structured reasons and actions", async () => {
    const response = await request(app).post("/api/simulate").send({
      zoneSensitivity: "restricted",
      overtimeHours: 2,
      consecutiveNightShifts: 2,
      breakCoverage: 0.7,
      taskRepetitionLevel: 0.65,
      workVolumeIndex: 0.72,
      environmentStress: 0.4,
      safety365ResidualRisk: 0.48,
      accessMismatch: true,
      repeatEntryCount: 3,
      dwellOverrunMinutes: 12,
      permitMissing: false,
      nearMissCount: 1,
      pairRequired: true,
      pairAssigned: false
    });

    expect(response.status).toBe(200);
    expect(response.body.compositeRisk).toBeGreaterThan(0);
    expect(response.body.owner).toBeTruthy();
    expect(response.body.responseSlaMinutes).toBeGreaterThan(0);
    expect(response.body.reasons.length).toBeGreaterThan(0);
    expect(response.body.recommendedActions.length).toBeGreaterThan(0);
  });

  it("returns a JSON 404 for unknown api routes", async () => {
    const response = await request(app).get("/api/missing-route");

    expect(response.status).toBe(404);
    expect(response.body.message).toContain("찾을 수 없습니다");
  });
});
