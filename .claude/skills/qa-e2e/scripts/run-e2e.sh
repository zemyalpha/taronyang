#!/usr/bin/env bash
# 타로냥 E2E 실행 스크립트 — 테스트 서버 라이프사이클 관리 + Playwright 실행
#
# 사용법:
#   bash .claude/skills/qa-e2e/scripts/run-e2e.sh [모드] [playwright 인자...]
#   모드: auto(기본) | static | backend
#
#   예) 전체 회귀 스윕(자동 모드):
#         bash .claude/skills/qa-e2e/scripts/run-e2e.sh
#   예) 정적 서버로 특정 spec만:
#         bash .claude/skills/qa-e2e/scripts/run-e2e.sh static e2e/main.spec.ts
#   예) 서버 오케스트레이션만 확인(테스트 미실행):
#         bash .claude/skills/qa-e2e/scripts/run-e2e.sh --check
#
# 환경변수:
#   E2E_BASE_URL — 대상 URL 직접 지정(스테이징/터널). 지정 시 서버 오케스트레이션 생략
#   E2E_PORT     — static 모드 서버 포트(기본 8000)
#
# 종료 코드: 0 = 테스트 실행 완료(통과 여부는 playwright 결과), 2 = 환경 오류
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
if REPO_ROOT="$(git -C "$SCRIPT_DIR" rev-parse --show-toplevel 2>/dev/null)" && [[ -n "$REPO_ROOT" ]]; then
  :
else
  REPO_ROOT="$(cd "$SCRIPT_DIR/../../.." && pwd)"
fi

MODE="auto"
CHECK_ONLY=0
PW_ARGS=()

while [[ $# -gt 0 ]]; do
  case "$1" in
    auto|static|backend) MODE="$1"; shift ;;
    --check) CHECK_ONLY=1; shift ;;
    *) PW_ARGS+=("$1"); shift ;;
  esac
done

SERVER_PID=""
cleanup() {
  if [[ -n "$SERVER_PID" ]] && kill -0 "$SERVER_PID" 2>/dev/null; then
    kill "$SERVER_PID" 2>/dev/null || true
    wait "$SERVER_PID" 2>/dev/null || true
    echo "[run-e2e] 정적 테스트 서버(PID $SERVER_PID) 종료"
  fi
}
trap cleanup EXIT

port_responds() { curl -sf -o /dev/null -m 2 "http://localhost:$1/" 2>/dev/null; }
api_healthy() { curl -sf -o /dev/null -m 3 "http://localhost:$1/api/health" 2>/dev/null; }

run_playwright() {
  local base_url="$1"
  if [[ ${#PW_ARGS[@]} -gt 0 ]]; then
    echo "[run-e2e] playwright 실행: npx playwright test ${PW_ARGS[*]}"
  else
    echo "[run-e2e] playwright 실행: npx playwright test (전체)"
  fi
  (
    cd "$REPO_ROOT"
    PATH="$REPO_ROOT/node_modules/.bin:$PATH" E2E_BASE_URL="$base_url" \
      npx playwright test ${PW_ARGS[@]+"${PW_ARGS[@]}"}
  )
}

# 1) 명시 대상 지정 시 오케스트레이션 생략
if [[ -n "${E2E_BASE_URL:-}" ]]; then
  echo "[run-e2e] 명시 대상: $E2E_BASE_URL (서버 오케스트레이션 생략)"
  if [[ "$CHECK_ONLY" == 1 ]]; then
    echo "MODE=external BASE_URL=$E2E_BASE_URL"
    exit 0
  fi
  run_playwright "$E2E_BASE_URL"
  exit $?
fi

PORT="${E2E_PORT:-8000}"

# 2) 모드 판정
case "$MODE" in
  auto)
    if port_responds "$PORT"; then
      if api_healthy "$PORT"; then
        MODE="backend"
      else
        echo "[run-e2e] 포트 $PORT 이(가) 응답하지만 /api/health 비정상 — 백엔드가 아닌 프로세스가 포트를 점유 중. E2E_PORT 변경 또는 점유 프로세스 확인 후 재시도." >&2
        exit 2
      fi
    else
      MODE="static"
    fi
    ;;
  backend)
    api_healthy "$PORT" || {
      echo "[run-e2e] 백엔드 헬스체크 실패(localhost:$PORT/api/health). 백엔드 기동 후 재시도하거나 static 모드 사용." >&2
      exit 2
    }
    ;;
  static)
    if port_responds "$PORT"; then
      echo "[run-e2e] 포트 $PORT 이미 사용 중 — static 모드 불가. E2E_PORT로 다른 포트 지정 또는 backend 모드 사용." >&2
      exit 2
    fi
    ;;
esac

# 3) 모드별 준비
BASE_URL=""
if [[ "$MODE" == "static" ]]; then
  echo "[run-e2e] static 모드: e2e/test-server.mjs (port $PORT)"
  PORT="$PORT" node "$REPO_ROOT/e2e/test-server.mjs" &
  SERVER_PID=$!
  for _ in 1 2 3 4 5 6 7 8 9 10 11 12 13 14 15 16 17 18 19 20; do
    port_responds "$PORT" && break
    sleep 0.25
  done
  port_responds "$PORT" || { echo "[run-e2e] 정적 서버 기동 실패" >&2; exit 2; }
  BASE_URL="http://localhost:$PORT"
else
  echo "[run-e2e] backend 모드: localhost:$PORT (기존 백엔드 사용)"
  BASE_URL="http://localhost:$PORT"
  echo ""
  echo "  [주의] backend 모드 — 쓰기 API를 호출하는 스펙(auth.spec.ts의 signup, api.spec.ts 등)은"
  echo "  실제 DB에 기록한다. 프로덕션 라이브 백엔드라면 읽기 전용 스펙으로 한정하라:"
  echo "    bash .claude/skills/qa-e2e/scripts/run-e2e.sh backend e2e/main.spec.ts e2e/pages.spec.ts ..."
  echo ""
fi

# 4) 체크 전용 모드
if [[ "$CHECK_ONLY" == 1 ]]; then
  echo "MODE=$MODE BASE_URL=$BASE_URL"
  exit 0
fi

# 5) playwright 실행
run_playwright "$BASE_URL"
