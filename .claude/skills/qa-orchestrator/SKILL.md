---
name: qa-orchestrator
description: "타로냥 QA 하네스 오케스트레이터. E2E 회귀 스윕, 버그 리포트 처리, 기능·PR 검증, QA 결과 보고 전체 파이프라인을 조율한다. 'QA', '테스트', '회귀 스윕', '버그 확인/재현/수정', 'E2E' 요청 시 사용. 후속 작업 — QA 재실행, 회귀 다시 돌리기, 특정 기능만 재검증, 이전 QA 결과 업데이트·수정·보완·개선 요청 시에도 반드시 이 스킬을 사용."
---

# QA Orchestrator — 타로냥 QA 파이프라인

QA 업무를 재현 → 조사 → 분류 → 수정/에스컬레이션 → 검증 → 보고 파이프라인으로 실행한다. 모든 커뮤니케이션은 한국어로.

## 실행 모드: 하이브리드

| Phase | 모드 | 이유 |
|-------|------|------|
| Phase 2 (재현+조사) | 서브 에이전트 병렬 | E2E 실행과 코드 조사는 독립적이라 병렬이 이득 |
| Phase 3-4 (수정·검증) | 메인 직접 + 서브 1명(qa-fixer) | 순차 의존 — 이전 결과가 다음 입력 |

지원 도구에 팀 기능(TeamCreate/SendMessage)이 있으면 팀 모드로 전환 가능하지만, 기본은 파일 기반 서브 에이전트 파이프라인이다. 모든 Agent/Task 호출에는 지원 시 `model: "opus"`를 명시한다.

## 에이전트 구성

| 에이전트 | 정의 파일 | 역할 | 사용 스킬 |
|---------|----------|------|----------|
| qa-e2e-runner | `.claude/agents/qa-e2e-runner.md` | E2E 실행·실패 분류 | qa-e2e |
| qa-bug-investigator | `.claude/agents/qa-bug-investigator.md` | 경계면 교차 분석·근본 원인 | qa-bug-analysis |
| qa-fixer | `.claude/agents/qa-fixer.md` | 단순 수정·테스트 작성·PR | qa-e2e |

## 워크플로우

### Phase 0: 컨텍스트 확인 (후속 작업 지원)

`_workspace/` 존재 여부로 실행 모드를 결정한다:
- **미존재** → 초기 실행. Phase 1로 진행
- **존재 + 부분 재검증 요청** ("특정 기능만 다시") → 해당 Phase만 재실행. 기존 산출물 경로를 에이전트 프롬프트에 전달해 이전 결과를 읽고 반영하게 한다
- **존재 + 새 버그·새 입력** → 기존 `_workspace/`를 `_workspace_{YYYYMMDD_HHMMSS}/`로 이동 후 초기 실행

### Phase 1: 입력 분류

요청을 세 가지 유형으로 분류하고 파이프라인을 조정한다:

| 유형 | Phase 2 구성 | Phase 3 초점 |
|------|-------------|-------------|
| 회귀 스윕 | qa-e2e-runner만 | 실패 건만 조사·분류 |
| 버그 리포트 | qa-e2e-runner(재현) + qa-bug-investigator 병렬 | 원인 확정 → 수정 또는 에스컬레이션 |
| 기능·PR 검증 | qa-e2e-runner(전체) + qa-bug-investigator(변경 경계면) | 누락 테스트 작성 → qa-fixer |

작업 디렉토리에 `_workspace/`를 생성하고 입력(버그 리포트·PR 링크·요청 원문)을 `_workspace/00_input.md`로 저장한다.

### Phase 2: 병렬 재현·조사

**실행 모드: 서브 에이전트** — 단일 메시지에서 동시 호출(`run_in_background` 권장):

| 에이전트 | 입력 | 출력 파일 |
|---------|------|----------|
| qa-e2e-runner | 실행 범위·서버 모드 | `_workspace/02_e2e-runner_results.md` |
| qa-bug-investigator | 버그 리포트·실패 분류 | `_workspace/02_bug-investigator_findings.md` |

데이터 전달: 반환값(요약) + 파일(상세). 조사가 E2E 결과를 필요로 하면 순차로 전환 — e2e-runner 완료 후 결과 파일 경로를 넘겨 bug-investigator를 재호출한다.

### Phase 3: 분류·조치

실패/발견 건별 조치:

- `env` → 환경 정리(포트·모드 전환) 후 Phase 2 재실행 (1회만)
- `test-defect` → qa-fixer가 스펙만 수정
- `bug-simple` → qa-fixer가 수정 + `zema-{이슈번호}` 회귀 스펙 작성
- `bug-complex` → **수정 시도 금지**. `_workspace/03_escalation.md`에 근본 원인 리포트를 작성하고 CTO에게 에스컬레이션 (Paperclip 태스크 코멘트·이슈 링크 포함)
- `flake` → 동일 커맨드 1회 재실행으로 재현성 확인 후 기록

### Phase 4: 검증·PR

**실행 모드: 메인 + qa-fixer**

1. 수정이 있으면 qa-fixer가 격리 워크트리(`git worktree add <경로> origin/main -b <브랜치>`)에서 작업하고 PR 생성 — 병합은 인간이 한다(자기 병합 금지)
2. 전체 회귀 스윕 재실행으로 수정 검증
3. 백엔드 코드 건드림이 있으면 `npm test` + `npm run typecheck` + `npm run lint` 추가 — 프로덕션 코드 수정이면 CTO 리뷰 태그
4. PR 설명에 검증 증거(실행 커맨드·결과 요약·스크린샷 경로) 포함

### Phase 5: 보고·정리

- `_workspace/05_qa-report.md` — 최종 요약 (통과/실패/수정/에스컬레이션/잔여 리스크/재현 불가 항목)
- `_workspace/`는 보존한다 (사후 검증·감사 추적). 사용자에게 한국어 요약 보고
- Paperclip 태스크가 진행 중이면 결과를 코멘트로 보고하고 상태를 정확히 갱신

## 데이터 흐름

```
[입력: 버그 리포트/요청]
        │ 00_input.md
        ▼
[Phase 2 병렬] qa-e2e-runner ──02_e2e-runner_results.md──┐
              qa-bug-investigator ──02_bug-investigator_findings.md──┤
        │                                                 ▼
        │                                    [메인: 분류·판정]
        ▼                                                 │
  env → 재실행                                    simple │ complex
        │                                                 │    ▼
        │                                          qa-fixer  03_escalation.md → CTO
        │                                          수정+PR+검증
        ▼                                                 ▼
[Phase 5] 05_qa-report.md + 한국어 요약
```

## 에러 핸들링

| 상황 | 전략 |
|------|------|
| 서브 에이전트 실패·중지 | 1회 재시도, 재실패 시 해당 결과 없이 진행하고 보고서에 누락 명시 |
| 포트·서버 환경 문제 (run-e2e.sh 종료 코드 2) | env 분류 — 가이드대로 해결(E2E_PORT 변경 등) 후 재실행 1회 |
| 재현 불가 | "재현 불가 + 조건 추정 + 재현 조건 제안"으로 보고. 추측으로 수정 금지 |
| 라이브 백엔드 쓰기 위험 감지 | 즉시 중단 → 안전 대안(포트 변경·읽기 전용 스펙 한정)으로 전환 |
| 결과 파일 누락 | 재호출 1회, 실패 시 부분 결과로 통합하고 누락 명시 |

## 테스트 시나리오

### 정상 흐름 (버그 리포트 처리)

1. 입력: "결제 verify 버튼 누르면 에러 토스트가 뜬다"
2. Phase 1: 버그 리포트 유형 분류, `_workspace/00_input.md` 저장
3. Phase 2: qa-e2e-runner(pricing 스펙 static 모드 재현) ∥ qa-bug-investigator(`payment.ts` ↔ `pricing.html` 경계면 분석) 병렬
4. Phase 3: 근본 원인 확정 → `bug-simple` 분류 → qa-fixer가 수정 + 회귀 스펙 작성
5. Phase 4: 회귀 스윕 통과 → PR 생성 → 리뷰 요청 (병합은 인간)
6. Phase 5: `_workspace/05_qa-report.md` + 한국어 요약

### 에러 흐름 (환경 문제)

1. Phase 2에서 run-e2e.sh 종료 코드 2 — 포트 8000을 알 수 없는 프로세스가 점유
2. `env` 분류 → `E2E_PORT=8123` static 모드로 전환해 1회 재실행
3. 성공 → 파이프라인 계속, 최종 보고서에 환경 이슈와 해결 내역 기록
4. 재실행도 실패 → 환경 문제를 명시하고 종료 (테스트 결과 없이 "검증 불가" 보고)
