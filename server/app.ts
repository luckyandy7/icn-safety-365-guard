import express from "express";
import cors from "cors";

import { buildDashboardData } from "./data/demoData.js";
import { simulateCompositeRisk, simulationInputSchema } from "./risk-engine.js";

export function createApp() {
  const app = express();
  let dashboard = buildDashboardData();

  app.use(cors());
  app.use(express.json({ limit: "256kb" }));

  app.get("/api/health", (_request, response) => {
    response.json({ ok: true, generatedAt: dashboard.generatedAt });
  });

  app.get("/api/dashboard", (_request, response) => {
    response.json(dashboard);
  });

  app.get("/api/alerts", (_request, response) => {
    response.json({ generatedAt: dashboard.generatedAt, items: dashboard.alerts });
  });

  app.get("/api/zones", (_request, response) => {
    response.json({ generatedAt: dashboard.generatedAt, items: dashboard.zones });
  });

  app.get("/api/playbooks", (_request, response) => {
    response.json({ generatedAt: dashboard.generatedAt, items: dashboard.playbooks });
  });

  app.post("/api/refresh-demo", (_request, response) => {
    dashboard = buildDashboardData();
    response.json(dashboard);
  });

  app.post("/api/simulate", (request, response) => {
    const result = simulationInputSchema.safeParse(request.body);
    if (!result.success) {
      response.status(400).json({
        message: "잘못된 시뮬레이션 입력입니다.",
        issues: result.error.issues
      });
      return;
    }

    response.json(simulateCompositeRisk(result.data));
  });

  app.use("/api", (_request, response) => {
    response.status(404).json({
      message: "요청한 API 경로를 찾을 수 없습니다."
    });
  });

  app.use((error: unknown, _request: express.Request, response: express.Response, _next: express.NextFunction) => {
    console.error(error);
    response.status(500).json({
      message: "서버 내부 오류가 발생했습니다."
    });
  });

  return app;
}
