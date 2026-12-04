/** dist/src 라우트 패리티 매니페스트 체크 (#320, ZEMA-5670) */
const parity: {
  run: (opts?: { requireDist?: boolean }) => string[];
  findMissingRoutes: (needles: string[], files: string[]) => string[];
} = require('../../scripts/route-parity.js');

describe('라우트 매니페스트 패리티 (#320)', () => {
  it('매니페스트에 등록된 모든 라우트가 src(및 빌드된 dist)에 존재한다', () => {
    expect(parity.run()).toEqual([]);
  });

  it('존재하지 않는 라우트 니들은 누락으로 탐지된다 (가드 동작 확인)', () => {
    const missing = parity.findMissingRoutes(["'/nonexistent-route'"], ['src/index.ts']);
    expect(missing).toEqual(["'/nonexistent-route'"]);
  });
});
