# E2E 테스트 작성 컨벤션

기존 20개 스펙(약 165 테스트)에서 추출한 규칙. 새 스펙 작성·기존 스펙 수정 시 준수한다. 일관성이 이론적 모범보다 우선한다 — 기존 스타일에서 벗어나는 리팩터링은 별도 이슈로.

## 파일명

- 기능 스펙: `e2e/{기능명}.spec.ts` — 예: `tarot.spec.ts`, `auth.spec.ts`
- 이슈 회귀 스펙: `e2e/zema-{이슈번호}-{짧은설명}.spec.ts` — 예: `zema-3013-tarot-error-detail.spec.ts`
- 버그 수정 PR에는 이슈 회귀 스펙을 남긴다 — 같은 버그의 재발을 잡는 자산이 된다

## 이름

- `test.describe('기능명 또는 ZEMA-XXXX — 설명', ...)` — 한국어
- `test('동작 서술', ...)` — 한국어. 예: `'카테고리 그리드 6개 표시'`, `'CTA 버튼 클릭 → 타로 페이지 이동'`

## 셀렉터

기존 스펙은 CSS ID/클래스 기반이다 (`getByRole`/`getByTestId`/`getByLabel` 사용 0건):

```ts
await expect(page.locator('#step-category')).toBeVisible();
page.locator('.cat-btn').first().click();
await expect(page.locator('#login-error')).toBeVisible();
page.locator('button', { hasText: '카드 뽑기' }).click();
```

- 새 테스트도 동일 스타일 유지
- 새로 작성하는 HTML에는 안정적인 ID/클래스를 먼저 확보한다 (동적 클래스·인라인 스타일에 의존 금지)

## API 목킹 (static 모드)

```ts
await page.route('**/api/tarot/read', (route) =>
  route.fulfill({
    status: 200,
    contentType: 'application/json',
    body: JSON.stringify({ reading: '테스트 해석', cards: [] }),
  })
);
await page.goto('/tarot'); // route는 이동 전에 설정
```

- route는 페이지 이동 **전에** 설정한다
- SW(서비스 워커) 등록 스펙에서는 목킹이 SW를 우회하지 않는지 확인하라 (`zema-3013-tarot-error-detail.spec.ts`의 주석 참조)
- 에러 응답 shape은 백엔드 실제 형식(`{ error, detail? }`)을 따른다

## 인증 테스트 (backend 모드)

고유 이메일로 실제 signup 후 로그인 플로우 검증:

```ts
const email = `test-${Date.now()}@example.com`;
```

- static 모드에서는 인증 의존 UI를 목킹으로 검증한다 (실제 사례: `zema-3283-httponly-cookie.spec.ts`)

## 대기·시간

- `waitForTimeout` 사용 금지 (과거 이슈로 제거됨 — `fix/4426-remove-waitfortimeout` 계열)
- `expect(locator).toHaveText/toHaveCount/toHaveURL` 등 자동 재시도 액션에 맡긴다
- 설정: timeout 30s / expect 10s / actionTimeout 8s / chromium 단일 / `fullyParallel: false` / `retries: 0`

## 실패 분석

- `test-results/` 디렉토리의 스크린샷·트레이스가 기본 증거
- 리포트는 `list` reporter — 실패 위치와 오류 메시지가 그대로 인용 근거가 된다
