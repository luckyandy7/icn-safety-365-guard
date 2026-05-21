import type { DashboardResponse, SimulationInput, SimulationResult } from "../../shared/types";

async function readJson<T>(input: RequestInfo | URL, init?: RequestInit): Promise<T> {
  const response = await fetch(input, {
    headers: {
      "Content-Type": "application/json",
      ...(init?.headers ?? {})
    },
    ...init
  });

  if (!response.ok) {
    const contentType = response.headers.get("content-type") ?? "";
    let message = `Request failed with status ${response.status}`;

    if (contentType.includes("application/json")) {
      const payload = (await response.json()) as { message?: string };
      if (payload.message) {
        message = payload.message;
      }
    } else {
      const payload = await response.text();
      if (payload) {
        message = payload;
      }
    }

    throw new Error(message);
  }

  return response.json() as Promise<T>;
}

export const api = {
  getDashboard() {
    return readJson<DashboardResponse>("/api/dashboard");
  },
  refreshDemo() {
    return readJson<DashboardResponse>("/api/refresh-demo", {
      method: "POST"
    });
  },
  simulate(payload: SimulationInput) {
    return readJson<SimulationResult>("/api/simulate", {
      method: "POST",
      body: JSON.stringify(payload)
    });
  }
};
