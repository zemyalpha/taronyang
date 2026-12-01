import { defineConfig } from '@playwright/test';

// GitHub #324 — CI 스모크 E2E 서브셋
// 대상: 현재 main 저장소 빌드에서 전량 통과하는 스펙 (LLM/외부 의존 없음, 빠른 실행)
// 스모크에 스펙을 추가하려면 해당 스펙이 main에서 전량 통과하는 상태여야 한다.
// 풀 실행은 야간 워크플로우 (.github/workflows/e2e-nightly.yml)가 담당한다.
const baseURL = process.env.BASE_URL || 'http://localhost:8000';

// 스모크 대상 스펙 파일 (정규식, testMatch 기준)
const SMOKE_SPECS = [
  'analytics\\.spec\\.ts',      // API 요약/이벤트 수집 + 프론트 analytics.js 통합
  'main\\.spec\\.ts',            // 랜딩/주요 페이지 스모크
  'zema-3013-tarot-error-detail\\.spec\\.ts', // 타로 에러 상세 처리
];

export default defineConfig({
  testDir: './e2e',
  testMatch: SMOKE_SPECS.map((p) => new RegExp(p)),
  timeout: 30000,
  expect: { timeout: 10000 },
  fullyParallel: false,
  retries: 1,
  reporter: 'list',
  use: {
    baseURL,
    headless: true,
    actionTimeout: 8000,
  },
  projects: [
    { name: 'chromium', use: { browserName: 'chromium' } },
  ],
});
