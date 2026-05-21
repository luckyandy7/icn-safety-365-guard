import { startTransition, useState } from "react";

import type { SimulationInput, SimulationResult } from "../../shared/types";
import { api } from "../lib/api";

const defaultInput: SimulationInput = {
  zoneSensitivity: "restricted",
  overtimeHours: 2,
  consecutiveNightShifts: 2,
  breakCoverage: 0.72,
  taskRepetitionLevel: 0.6,
  workVolumeIndex: 0.7,
  environmentStress: 0.4,
  safety365ResidualRisk: 0.52,
  accessMismatch: true,
  repeatEntryCount: 3,
  dwellOverrunMinutes: 18,
  permitMissing: false,
  nearMissCount: 1,
  pairRequired: true,
  pairAssigned: false
};

interface ScenarioSimulatorProps {
  initialResult: SimulationResult;
}

export function ScenarioSimulator({ initialResult }: ScenarioSimulatorProps) {
  const [input, setInput] = useState<SimulationInput>(defaultInput);
  const [result, setResult] = useState(initialResult);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSimulate() {
    setPending(true);
    setError(null);

    try {
      const next = await api.simulate(input);
      startTransition(() => {
        setResult(next);
      });
    } catch (caughtError) {
      setError(caughtError instanceof Error ? caughtError.message : "시뮬레이션 요청에 실패했습니다.");
    } finally {
      setPending(false);
    }
  }

  return (
    <section className="panel simulator-panel">
      <div className="panel-heading panel-heading-spaced">
        <div>
          <p className="eyebrow">Scenario Simulator</p>
          <h2>복합위험 개입 시뮬레이터</h2>
          <p className="section-copy">보호구역 맥락, 작업부하, Safety365 잔여 위험을 합쳐 대응 단계와 담당 조직을 즉시 확인합니다.</p>
        </div>
        <div className="hero-actions">
          <button className="ghost-button" onClick={() => setInput(defaultInput)}>
            기본값 복원
          </button>
          <button className="primary-button" onClick={handleSimulate} disabled={pending}>
            {pending ? "계산 중..." : "위험 재계산"}
          </button>
        </div>
      </div>

      <div className="simulator-layout">
        <div className="simulator-controls">
          <label>
            구역 민감도
            <select
              value={input.zoneSensitivity}
              onChange={(event) => setInput({ ...input, zoneSensitivity: event.target.value as SimulationInput["zoneSensitivity"] })}
            >
              <option value="general">general</option>
              <option value="restricted">restricted</option>
              <option value="sterile">sterile</option>
              <option value="airside">airside</option>
            </select>
          </label>
          <RangeField
            label="초과근무"
            value={input.overtimeHours}
            min={0}
            max={6}
            step={0.5}
            suffix="h"
            onChange={(value) => setInput({ ...input, overtimeHours: value })}
          />
          <RangeField
            label="연속 야간근무"
            value={input.consecutiveNightShifts}
            min={0}
            max={5}
            step={1}
            suffix="회"
            onChange={(value) => setInput({ ...input, consecutiveNightShifts: value })}
          />
          <RangeField
            label="휴게 확보율"
            value={input.breakCoverage}
            min={0.4}
            max={1}
            step={0.01}
            suffix="%"
            displayValue={`${Math.round(input.breakCoverage * 100)}`}
            onChange={(value) => setInput({ ...input, breakCoverage: value })}
          />
          <RangeField
            label="반복작업"
            value={input.taskRepetitionLevel}
            min={0}
            max={1}
            step={0.01}
            suffix="%"
            displayValue={`${Math.round(input.taskRepetitionLevel * 100)}`}
            onChange={(value) => setInput({ ...input, taskRepetitionLevel: value })}
          />
          <RangeField
            label="작업량"
            value={input.workVolumeIndex}
            min={0}
            max={1}
            step={0.01}
            suffix="%"
            displayValue={`${Math.round(input.workVolumeIndex * 100)}`}
            onChange={(value) => setInput({ ...input, workVolumeIndex: value })}
          />
          <RangeField
            label="환경 스트레스"
            value={input.environmentStress}
            min={0}
            max={1}
            step={0.01}
            suffix="%"
            displayValue={`${Math.round(input.environmentStress * 100)}`}
            onChange={(value) => setInput({ ...input, environmentStress: value })}
          />
          <RangeField
            label="Safety365 잔여 위험"
            value={input.safety365ResidualRisk}
            min={0}
            max={1}
            step={0.01}
            suffix="%"
            displayValue={`${Math.round(input.safety365ResidualRisk * 100)}`}
            onChange={(value) => setInput({ ...input, safety365ResidualRisk: value })}
          />
          <RangeField
            label="반복 재출입"
            value={input.repeatEntryCount}
            min={0}
            max={6}
            step={1}
            suffix="회"
            onChange={(value) => setInput({ ...input, repeatEntryCount: value })}
          />
          <RangeField
            label="체류 초과"
            value={input.dwellOverrunMinutes}
            min={0}
            max={60}
            step={1}
            suffix="분"
            onChange={(value) => setInput({ ...input, dwellOverrunMinutes: value })}
          />

          <div className="toggle-grid">
            <ToggleButton
              label="구역/시간 불일치"
              active={input.accessMismatch}
              onClick={() => setInput({ ...input, accessMismatch: !input.accessMismatch })}
            />
            <ToggleButton
              label="작업허가 누락"
              active={input.permitMissing}
              onClick={() => setInput({ ...input, permitMissing: !input.permitMissing })}
            />
            <ToggleButton
              label="2인 1조 필요"
              active={input.pairRequired}
              onClick={() => setInput({ ...input, pairRequired: !input.pairRequired })}
            />
            <ToggleButton
              label="2인 1조 배정"
              active={input.pairAssigned}
              onClick={() => setInput({ ...input, pairAssigned: !input.pairAssigned })}
            />
          </div>
        </div>

        <div className="simulator-result">
          <div className={`sim-result-hero severity-${result.severity}`}>
            <p>복합위험 점수</p>
            <strong>{result.compositeRisk}</strong>
            <span>{result.severity.toUpperCase()}</span>
          </div>
          <div className="result-split">
            <div>
              <p>이상출입 위험</p>
              <strong>{result.accessRisk}</strong>
            </div>
            <div>
              <p>작업조건 위험</p>
              <strong>{result.workloadRisk}</strong>
            </div>
            <div>
              <p>담당 / SLA</p>
              <strong>{result.responseSlaMinutes}분</strong>
            </div>
          </div>
          <div className="result-owner">
            <p>즉시 대응 담당</p>
            <strong>{result.owner}</strong>
          </div>
          <div className="result-block">
            <h3>판단 근거</h3>
            <ul className="stack-list">
              {result.reasons.map((reason) => (
                <li key={reason}>{reason}</li>
              ))}
            </ul>
          </div>
          <div className="result-block">
            <h3>권고 조치</h3>
            <ul className="stack-list">
              {result.recommendedActions.map((action) => (
                <li key={action}>{action}</li>
              ))}
            </ul>
          </div>
          {error ? <p className="error-copy">{error}</p> : null}
        </div>
      </div>
    </section>
  );
}

interface RangeFieldProps {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  suffix: string;
  onChange: (value: number) => void;
  displayValue?: string;
}

function RangeField({ label, value, min, max, step, suffix, onChange, displayValue }: RangeFieldProps) {
  return (
    <label>
      <span className="label-row">
        {label}
        <strong>
          {displayValue ?? value}
          {suffix}
        </strong>
      </span>
      <input type="range" min={min} max={max} step={step} value={value} onChange={(event) => onChange(Number(event.target.value))} />
    </label>
  );
}

function ToggleButton({ label, active, onClick }: { label: string; active: boolean; onClick: () => void }) {
  return (
    <button type="button" className={`toggle-button ${active ? "active" : ""}`} onClick={onClick}>
      <span>{label}</span>
      <strong>{active ? "ON" : "OFF"}</strong>
    </button>
  );
}
