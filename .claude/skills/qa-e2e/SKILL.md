---
name: qa-e2e
description: "타로냥 E2E(Playwright) 테스트 실행·작성 시 반드시 사용. test:e2e 실행, playwright 실행, e2e 디렉토리 작업, 회귀 스윕, E2E 스펙 추가·수정, 테스트 서버(test-server.mjs)·포트 문제 해결에 모두 적용. E2E나 프론트엔드 동작 검증을 언급하면 이 스킬을 먼저 읽을 것."
---

# QA E2E — 실행 환경과 테스트 컨벤션

## 핵심 지식: 서버 모드 이원화

이 프로젝트의 Playwright 설정(`playwright.config.ts`)에는 `webServer`가 없다. baseURL(기본 `http://localhost:8000`, `E2E_BASE_URL`로 오버라이드)에 무엇이 떠 있는지가 실행 환경을 결정한다:

| 모드 | 8000 포트 상태 | 테스트 대상 | 제약 |
|------|--------------|------------|------|
| **static** | 비어 있음 → `e2e/test-server.mjs` 자동 기동 | `frontend/` 정적 파일 (clean URL 폴백 내장) | API 없음 — API 의존 스펙은 `page.route` 목킹 필요 |
| **backend** | 실제 백엔드 응답(`/api/health` OK) | 프론트 + 실제 API | **쓰기 스펙이 실제 DB에 기록** — 라이브 백엔드면 주의 |
| **external** | `E2E_BASE_URL` 직접 지정 | 스테이징·터널 URL | 서버 오케스트레이션 생략 |

**판단은 스크립트에 맡겨라.** 서버를 수동으로 띄우고 죽이는 과정이 환경 버그의 온상이다. 이 프로젝트의 8000 포트는 Mac mini 라이브 프로덕션 백엔드가 점유하고 있을 수 있다.

## 실행: run-e2e.sh

```bash
# 전체 회귀 스윕 (모드 자동 판정)
bash .claude/skills/qa-e2e/scripts/run-e2e.sh

# 특정 spec만, 정적 서버
bash .claude/skills/qa-e2e/scripts/run-e2e.sh static e2e/main.spec.ts

# 살아있는 백엔드 대상 (읽기 전용 스펙 권장)
bash .claude/skills/qa-e2e/scripts/run-e2e.sh backend e2e/tarot.spec.ts

# 스테이징/터널 대상 (서버 오케스트레이션 생략)
E2E_BASE_URL="https://<대상 URL>" bash .claude/skills/qa-e2e/scripts/run-e2e.sh

# 모드 판정만 확인 (테스트 미실행)
bash .claude/skills/qa-e2e/scripts/run-e2e.sh --check

# 포트 충돌 시 대체 포트로 static 실행
E2E_PORT=8123 bash .claude/skills/qa-e2e/scripts/run-e2e.sh static
```

스크립트 동작: 포트/헬스 체크 → 모드 판정 → (static이면 test-server.mjs 기동·종료 관리) → `npx playwright test` 실행.

- 종료 코드 **2 = 환경 오류**(포트 점유·헬스 실패), 테스트 실패와 구분하라
- static 서버는 스크립트가 시작한 것만 스크립트가 종료한다. 이미 떠 있는 프로세스는 건드리지 않는다

### 주의사항

- **워크트리·신규 클론에서는 먼저 루트 `npm install`** (`@playwright/test`는 root devDependency)
- **라이브 백엔드 위반 모드 주의**: `auth.spec.ts`(signup), `api.spec.ts`(signup/login)는 실제 DB에 쓴다. 대상이 라이브 프로덕션이면 읽기 전용 스펙으로 한정하거나 static 모드로 전환하라
- `retries: 0`, `fullyParallel: false` — 실패 재현성이 원칙. 재시도로 우연한 통과를 만들지 않는다
- 실패 시 `test-results/`의 스크린샷·트레이스가 증거다

## 백엔드 단위 테스트 (참고)

`npm test`(backend Jest, `backend/src/__tests__/` 약 259 테스트), `npm run typecheck`(`tsc --noEmit`), `npm run lint`은 백엔드 변경 검증용. E2E와 별개로 판단·실행한다. CI(ci.yml)는 백엔드 lint/tsc/jest만 돌린다 — **E2E는 CI에 없다**는 점을 전제하고 로컬 검증을 누락하지 마라.

## 새 테스트 작성

작성·수정 전에 [references/conventions.md](references/conventions.md)를 반드시 읽어라 — 이 프로젝트의 파일명·이름·셀렉터·목킹·인증·대기 컨벤션(기존 20개 스펙에서 추출)이 정리되어 있다.
