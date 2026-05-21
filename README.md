# ICN Safety365+ Guard

인천공항 보호구역 이상출입 신호와 작업조건 기반 피로·근골격 부담 신호를 결합해, 사고 직전 개입 우선순위를 제안하는 풀스택 PoC입니다.  
영상 자세추정, 생체정보, 웨어러블 없이 공항이 이미 보유할 수 있는 운영 데이터만으로 데모가 돌아가도록 구성했습니다.

![시스템 운영 흐름](docs/system-flow.svg)

## 핵심 목표

- 보호구역 출입 맥락과 작업부하를 따로 보지 않고 하나의 복합위험 점수로 연결합니다.
- 권한 위반 탐지에 그치지 않고 담당 조직, SLA, 현장 조치까지 바로 보여줍니다.
- 실데이터 없이도 합성 운영데이터로 제안서·시연·공모전 검증이 가능하게 했습니다.
- 질환 진단이 아니라 사고 가능성을 높이는 작업상태 위험의 선제 개입에 초점을 맞췄습니다.

## 포함 기능

- 보호구역 이상출입 위험 점수화
- 초과근무, 연속 야간근무, 휴게 확보율, 반복작업, 작업량, 환경 스트레스 기반 작업조건 위험 점수화
- Safety365 잔여 위험과 near-miss 이력을 반영한 복합위험 산정
- 구역별 우선순위, 교대별 부하, 시간대별 추세 대시보드
- 심각도별 경보 큐와 운영 플레이북
- 관리자용 복합위험 시뮬레이터
- Express API와 React/Vite 프런트엔드 통합 서버

## 기술 스택

- Frontend: React 19, TypeScript, Vite, Recharts, Lucide React
- Backend: Express 5, TypeScript
- Validation: Zod
- Test: Vitest, Supertest
- Runtime: Node.js 20 이상

## 빠른 실행

```bash
npm install
npm run dev
```

개발 서버:

- 프런트엔드: `http://localhost:5173`
- 백엔드 API: `http://localhost:8787`

프로덕션 빌드와 실행:

```bash
npm run build
npm start
```

프로덕션 서버는 빌드된 프런트엔드를 함께 서빙합니다.

- 앱: `http://localhost:8787`
- 헬스체크: `http://localhost:8787/api/health`

## 검증 명령

```bash
npm run typecheck
npm test
npm run build
```

현재 테스트 범위:

- 위험 산정 엔진의 critical/low-risk 케이스 검증
- 합성 대시보드 데이터의 seed 기반 재현성 검증
- 대시보드 API, 시뮬레이션 API, API 404 JSON 응답 검증

## 배포 패키지 생성

```bash
npm run package:deploy
```

생성 위치:

- `release/icn-safety-365-guard-deploy.zip`

배포 패키지에는 `dist`, `package.json`, `package-lock.json`, `README.md`가 포함됩니다. Git에는 `dist/`와 `release/`를 올리지 않도록 `.gitignore`에 제외했습니다.

## 시스템 구조

```text
ICN Safety365+ Guard
├─ src/                    React 대시보드와 UI 컴포넌트
├─ server/                 Express API, 합성 데이터, 위험 산정 엔진
├─ shared/                 프런트엔드와 백엔드가 공유하는 TypeScript 타입
├─ tests/                  Vitest/Supertest 테스트
├─ scripts/                배포 zip 패키징 스크립트
├─ docs/                   SVG 다이어그램
├─ dist/                   빌드 산출물, Git 제외
└─ release/                배포 zip 산출물, Git 제외
```

주요 파일:

- `server/risk-engine.ts`: 이상출입 위험, 작업조건 위험, 복합위험, 심각도, 담당/SLA 산정
- `server/data/demoData.ts`: 합성 작업자, 출입 이벤트, 구역, 교대, 경보, 플레이북 생성
- `server/app.ts`: Express API 라우팅과 검증 오류 응답
- `server/index.ts`: 프로덕션 정적 파일 서빙과 서버 실행
- `src/App.tsx`: 운영 대시보드 화면
- `src/components/ScenarioSimulator.tsx`: 복합위험 시뮬레이터
- `shared/types.ts`: API 응답과 입력 타입 정의

## 데이터 흐름

1. 합성 작업자 프로필과 출입 이벤트를 생성합니다.
2. 출입 이벤트는 근무표 일치 여부, 구역 배정 여부, 반복 재출입, 체류 초과, 작업허가 누락을 기준으로 이상출입 위험을 산정합니다.
3. 작업자 프로필은 초과근무, 연속 야간근무, 휴게 확보율, 반복작업, 작업량, 환경 스트레스, Safety365 잔여 위험을 기준으로 작업조건 위험을 산정합니다.
4. 두 점수에 구역 민감도, near-miss, Safety365 잔여 위험을 더해 복합위험 점수를 계산합니다.
5. 복합위험 점수는 `interest`, `caution`, `warning`, `critical` 단계로 변환됩니다.
6. 단계별 담당 조직, SLA, 판단 근거, 권고 조치를 대시보드와 API에 제공합니다.

![위험 산정 및 대응 흐름](docs/risk-response-flow.svg)

## 위험 산정 기준

심각도 기준:

| 점수 구간 | 심각도 | 기본 상태 | 담당 |
| --- | --- | --- | --- |
| 0-39 | `interest` | `watch` | 현장 반장 |
| 40-59 | `caution` | `watch` | 안전관리감독자 |
| 60-79 | `warning` | `investigating` | 안전통제실 |
| 80-100 | `critical` | `investigating` | 보안상황실 + 안전총괄 |

복합위험은 다음 신호를 함께 사용합니다.

- 이상출입 위험: 보호구역 민감도, 근무표 불일치, 배정 구역 불일치, 반복 재출입, 체류 초과, 작업허가 누락
- 작업조건 위험: 초과근무, 연속 야간근무, 휴게 부족, 반복작업, 작업량, 환경 스트레스, 2인 1조 미배정, near-miss, 교육 최신성, Safety365 잔여 위험
- 복합 보정: 구역 민감도, near-miss 건수, Safety365 잔여 위험

## API

### `GET /api/health`

서버 상태와 현재 데모 데이터 생성 시각을 반환합니다.

```json
{
  "ok": true,
  "generatedAt": "2026-05-21T11:56:33.734Z"
}
```

### `GET /api/dashboard`

대시보드 전체 데이터를 반환합니다.

포함 항목:

- `overview`: 핵심 지표와 제안서용 설명
- `alerts`: 경보 큐
- `zones`: 구역별 우선순위
- `shifts`: 교대별 작업조건 위험
- `trends`: 시간대별 위험 추세
- `scenarios`: 운영 시나리오 카드
- `playbooks`: 심각도별 조치 플레이북

### `GET /api/alerts`

경보 목록만 반환합니다.

### `GET /api/zones`

구역 우선순위 목록만 반환합니다.

### `GET /api/playbooks`

운영 플레이북 목록만 반환합니다.

### `POST /api/refresh-demo`

합성 데이터를 새로 생성하고 전체 대시보드 데이터를 반환합니다.

### `POST /api/simulate`

관리자 시뮬레이터 입력값으로 복합위험 결과를 계산합니다.

요청 예시:

```bash
curl -X POST http://localhost:8787/api/simulate \
  -H 'Content-Type: application/json' \
  --data '{
    "zoneSensitivity": "airside",
    "overtimeHours": 3,
    "consecutiveNightShifts": 3,
    "breakCoverage": 0.55,
    "taskRepetitionLevel": 0.78,
    "workVolumeIndex": 0.86,
    "environmentStress": 0.7,
    "safety365ResidualRisk": 0.64,
    "accessMismatch": true,
    "repeatEntryCount": 4,
    "dwellOverrunMinutes": 25,
    "permitMissing": true,
    "nearMissCount": 2,
    "pairRequired": true,
    "pairAssigned": false
  }'
```

응답 예시:

```json
{
  "accessRisk": 100,
  "workloadRisk": 93,
  "compositeRisk": 100,
  "severity": "critical",
  "owner": "보안상황실 + 안전총괄",
  "responseSlaMinutes": 5,
  "reasons": ["근무표와 맞지 않는 시간대 접근"],
  "recommendedActions": ["당일 근무표와 배치 계획을 즉시 대조합니다."]
}
```

## 프런트엔드 화면 구성

- 운영 현황: 활성 경보, 고위험 구역, 개입률, near-miss 감소 예상치
- Top Priority Alert: 최우선 경보, 담당 조직, SLA, 핵심 사유, 즉시 조치
- 우선 구역: 구역별 복합위험, 이상출입률, 작업조건 위험, 운영 포커스
- 경보 큐: 심각도 필터와 경보 상세
- 조치 플레이북: 심각도별 목표, 트리거, 담당, SLA, 실행 항목
- 시뮬레이터: 구역 민감도와 작업조건 값을 조정해 대응 단계 확인

## 현실 적용 범위와 제외 범위

PoC에 포함한 전제:

- 운영데이터 기반 선제 개입 우선순위 추천
- 공항 보호구역과 작업조건 위험의 결합 판단
- 설명 가능한 사유와 권고 조치 제공
- 합성 데이터 기반 즉시 시연

의도적으로 제외한 범위:

- 영상 자세추정
- 생체정보와 웨어러블 데이터
- 실제 공항 시스템 커넥터
- 인증/권한 관리
- 질환 진단 또는 개인 건강 판정

## 운영 시 참고 사항

- 현재 데이터는 `server/data/demoData.ts`에서 생성되는 합성 데이터입니다.
- `POST /api/refresh-demo`를 호출하면 경보와 구역 우선순위가 새 seed로 갱신됩니다.
- 실제 도입 시에는 출입관리, 작업허가, 근무표, Safety365, near-miss 기록을 데이터 커넥터로 연결해야 합니다.
- 개인정보와 민감정보를 다루지 않는 운영 우선순위 모델로 유지하는 것이 PoC의 핵심 설계 방향입니다.

## 문제 해결

### `npm` 명령이 없다는 오류가 나는 경우

Node.js 20 이상과 npm이 PATH에 잡혀 있는지 확인합니다.

```bash
node --version
npm --version
```

### 포트가 이미 사용 중인 경우

기본 백엔드 포트는 `8787`입니다. 다른 포트를 쓰려면 `PORT`를 지정합니다.

```bash
PORT=8790 npm start
```

개발 모드에서는 `vite.config.ts`의 프록시 대상도 같은 포트로 맞춰야 합니다.

### 빌드 산출물이 보이지 않는 경우

프로덕션 실행 전에는 반드시 빌드가 필요합니다.

```bash
npm run build
npm start
```

## 라이선스

현재 프로젝트는 PoC 제출·시연 목적의 비공개 프로젝트로 가정합니다. 공개 저장소로 전환할 경우 라이선스 파일을 별도로 추가하세요.
