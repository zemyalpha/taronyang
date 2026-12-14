# Taronyang (타로냥)

AI 타로/운세 웹앱. frontend/는 정적(바닐라 JS, Cloudflare Pages/GH Pages 배포), backend/는 Express + TypeScript + SQLite.

## 하네스: QA

**목표:** E2E 검증·버그 조사·수정·보고를 재현 가능한 QA 파이프라인으로 수행한다.

**트리거:** QA·테스트·회귀·버그 관련 작업 요청 시 `qa-orchestrator` 스킬(`.claude/skills/qa-orchestrator/SKILL.md`)을 사용하라. E2E 실행·스펙 작성만 필요하면 `qa-e2e` 스킬을, 원인 분석만 필요하면 `qa-bug-analysis` 스킬을 직접 쓸 수 있다. 단순 질문은 직접 응답 가능.

**변경 이력:**
| 날짜 | 변경 내용 | 대상 | 사유 |
|------|----------|------|------|
| 2026-12-03 | 초기 구성 — 에이전트 3종(qa-e2e-runner, qa-bug-investigator, qa-fixer), 스킬 3종(qa-orchestrator, qa-e2e, qa-bug-analysis), run-e2e.sh | 전체 | 이슈 #335 |
