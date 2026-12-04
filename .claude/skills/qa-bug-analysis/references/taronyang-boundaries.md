# 타로냥 경계면 체크리스트

이 저장소의 실제 수정 커밋·이슈에서 추출한 경계면 버그 패턴 기반 체크리스트. 버그 조사 시 해당 경계면 섹션을 후보 탐색의 시작점으로 쓴다.

## 1. API 응답 ↔ 프론트엔드 소비

- [ ] 라우트의 `res.json()` shape과 프론트 fetch 후 접근 필드 일치 — 실제 사례: `/api/auth/me`에 `zodiac_sign` 누락 (마이페이지 별자리 표시 실패)
- [ ] 에러 응답 shape — 백엔드는 `{ error, detail? }`, 프론트가 detail을 토스트·채팅 버블에 표시 (zema-3013)
- [ ] 상태코드별 프론트 분기: 401(재로그인 유도), 403, 429(레이트 리밋 안내), 502(결제 서버 오류 — 과거 400↔502 혼동 사례)
- [ ] 래핑 여부 — 배열 직접 반환 vs `{ items: [...] }` 래핑, 프론트 unwrap 일치
- [ ] DB snake_case ↔ API 필드 ↔ 프론트 접근 이름의 3단 일치
- [ ] 쿠키 인증: HttpOnly `token` 쿠키 + 프론트 `localStorage('user')` 병행 — 어느 한쪽만 갱신되는 상태 괴리 (zema-3283)

## 2. 라우팅 ↔ 실제 파일

- [ ] `frontend/*.html` 파일과 `backend/src/index.ts`의 HTML 라우트(`/tarot`, `/daily` ...) 등록 일치
- [ ] **src ↔ dist 라우트 괴리** — 프로덕션은 `backend/dist`로 구동. 빌드 누락 시 라우트 유실 (이슈 #320: blog/faq/cards/SEO 라우트 유실 + 미푸시 prod 파일 회수 사고)
- [ ] clean URL 폴백(`/tarot` → `tarot.html`)과 실제 파일 존재 — static(test-server.mjs)과 Express 양쪽에서 동일한지
- [ ] 블로그 daily 날짜 디렉토리·`today-meta.json`·인덱스 링크 일치
- [ ] `sitemap.xml`/`rss.xml`의 URL이 실제 존재하는 경로인지
- [ ] 아이콘·gzip 등 정적 에셋 라우트 유실 (이슈 #318 회귀 스윕 발견)

## 3. 배포 경로별 API base (3경로)

프론트의 API base 계산이 배포 경로마다 다르다 — 버그 재현 시 **어느 경로인지 먼저 확정**하라:

1. **동일 오리진**(로컬·Express 직접): 대부분 상대 경로 `fetch('/api/...')`. 단 페이지별 관례가 다름 — `tarot.html`은 `apiUrl()` 헬퍼, `mypage.html`은 `origin + '/api'`
2. **GH Pages**: `api-beacon.json` → localStorage 캐시(24h TTL) → 빌드 시점 URL → same-origin 폴백. `window.fetch`를 통째로 가로채 `/api/*`를 리다이렉트 — 터널 URL 회전 시 beacon 갱신 지연이 실제 이슈가 되었다 (ZEMA-2620)
3. **Cloudflare Pages**: `functions/api/[[path]].js` 프록시가 `BACKEND_URL` env로 전달 (헤더 allow-list)

## 4. SW(서비스 워커) 캐시

- [ ] 캐시 전략 변경 시 sw.js의 버전(vN) 갱신 동반 — 과거 버그: admin 전용 API의 SW 캐시 (v8→v9 수정)
- [ ] SW 활성 상태에서 `page.route` 목킹이 우회되지 않는지 (테스트 작성 시, zema-3013 주석 참조)
- [ ] 첫 방문 강제 리로드 이슈 (이슈 #318 발견)

## 5. 상태·할당량·결제

- [ ] 무료 할당량 차감과 LLM 실패 시 롤백 (fix/free-quota-rollback-on-llm-failure)
- [ ] 프리미엄 만료 판정 ↔ 프론트 UI 상태 (만료 구독 우회 사례 존재)
- [ ] 결제 verify: 중복 클릭 가드(쌍방향 버튼 비활성화), imp_uid 검증, TOCTOU
- [ ] OAuth: 콜백 대기 중 더블클릭 방지 (fix/65f7208)

## 6. 빌드 산출물 동기화

- [ ] `backend/src` ↔ `backend/dist` — src 수정 후 빌드·재시작 누락 시 "고쳤는데도 재발"하는 착시가 발생한다. 런타임 서비스는 dist로 구동됨(launchd)
- [ ] `frontend/css/tailwind.css` 재빌드(`npm run build:css`) 누락 여부 (ZEMA-3451 프리컴파일 마이그레이션)
