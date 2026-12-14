import { test, expect } from '@playwright/test';

/**
 * #318 회귀 가드 — 이슈 트리아지에서 실제 제품 버그였으나 기존 스펙에 커버리지가 없던 두 항목:
 *
 * 1. /history, /mypage skip-nav — #main-content에 id + tabindex="-1"이 있어야
 *    프로그래매틱 포커스가 가능 (WCAG 2.1 AA). d1efb14 패치가 두 페이지에선
 *    누락됐고 4개월간 감지 안 됨 (zema-2863은 blog/index/faq/tarot만 커버).
 * 2. SW 첫방문 controllerchange 자동 리로드 — 신규 설치·claim은 reload 없이
 *    진행되어야 함 (예고 없는 새로고침 + "Execution context destroyed" 플레이크).
 */

test.describe('#318 — /history, /mypage skip-nav (WCAG)', () => {
  const cases: { label: string; path: string }[] = [
    { label: '/history', path: '/history' },
    { label: '/mypage', path: '/mypage' },
  ];

  for (const c of cases) {
    test.describe(c.label, () => {
      test('skip-nav 링크가 focusable #main-content를 가리킴', async ({ page }) => {
        if (c.path === '/mypage') {
          // 비로그인 시 클라이언트가 /login으로 리다이렉트하므로 인증 상태를 시뮬레이션
          await page.addInitScript(() => localStorage.setItem('token', 'qa-guard-token'));
          await page.route('**/api/auth/me', route =>
            route.fulfill({
              status: 200,
              contentType: 'application/json',
              body: JSON.stringify({ email: 'qa@example.com', nickname: 'QA' }),
            })
          );
        }
        await page.goto(c.path, { waitUntil: 'domcontentloaded' });

        const skipLink = page.locator('a.skip-nav');
        await expect(skipLink).toHaveCount(1);
        await expect(skipLink).toHaveAttribute('href', '#main-content');

        const mainContent = page.locator('#main-content');
        await expect(mainContent).toHaveCount(1);
        await expect(mainContent).toHaveAttribute('tabindex', '-1');
      });

      test('skip-nav 활성화 → #main-content로 포커스 이동', async ({ page }) => {
        if (c.path === '/mypage') {
          await page.addInitScript(() => localStorage.setItem('token', 'qa-guard-token'));
          await page.route('**/api/auth/me', route =>
            route.fulfill({
              status: 200,
              contentType: 'application/json',
              body: JSON.stringify({ email: 'qa@example.com', nickname: 'QA' }),
            })
          );
        }
        await page.goto(c.path, { waitUntil: 'domcontentloaded' });

        const skipLink = page.locator('a.skip-nav');
        const mainContent = page.locator('#main-content');

        await skipLink.focus();
        await skipLink.press('Enter');
        // tabindex="-1" 덕분에 프로그래매틱 포커스가 이동해야 함 (#318: 누락이 버그였음)
        await expect(mainContent).toBeFocused();
      });
    });
  }
});

test.describe('#318 — SW 첫방문 자동 리로드 없음', () => {
  test('신규 컨텍스트 SW claim 후 추가 네비게이션 0건', async ({ page }) => {
    await page.goto('/');
    await page.evaluate(() => navigator.serviceWorker.ready);

    // claim까지 대기 (신규 설치 → 활성화 → clients.claim)
    await expect
      .poll(() => page.evaluate(() => Boolean(navigator.serviceWorker.controller)), { timeout: 10000 })
      .toBe(true);

    // claim 이후 리로드가 발생한다면 이 윈도우 안에서 발생해야 함
    const extraNavigations: string[] = [];
    page.on('framenavigated', frame => {
      if (frame === page.mainFrame()) extraNavigations.push(frame.url());
    });
    await page.waitForTimeout(2500);

    expect(
      extraNavigations,
      `예고 없는 자동 리로드 감지: ${extraNavigations.join(', ')}`
    ).toEqual([]);
  });
});
