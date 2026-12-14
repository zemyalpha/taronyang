#!/usr/bin/env node
/**
 * dist/src 라우트 패리티 체크 (#320, ZEMA-5670)
 *
 * 사용: node scripts/route-parity.js [--require-dist]
 *
 * - scripts/route-manifest.json의 라우트 정의가 src/index.ts + src/routes/frontend.ts에
 *   모두 존재하는지 확인한다 (src에서 라우트가 사라지는 것을 잡는다).
 * - backend/dist가 빌드되어 있으면 dist/index.js + dist/routes/frontend.js에도 동일
 *   라우트가 존재하는지 확인한다. 배포 전에는 반드시 `npm run build` 후
 *   `--require-dist`로 실행해 배포 아티팩트와 소스의 라우트가 일치하는지 검증한다.
 * - 원격에 백업 없이 라이브 클론에만 존재했던 회수 파일(frontend/404.html,
 *   frontend/cards/)이 저장소에서 사라지지 않는지 확인한다.
 *
 * 라우트를 의도적으로 추가/제거할 때는 route-manifest.json을 함께 수정한다.
 */
const fs = require('fs');
const path = require('path');

const backendDir = path.join(__dirname, '..');
const repoRoot = path.join(backendDir, '..');

function loadManifest() {
  return JSON.parse(fs.readFileSync(path.join(__dirname, 'route-manifest.json'), 'utf8'));
}

// 니들 내 따옴표는 작은따옴표/큰따옴표 모두 매칭 (tsc 인용부호 차이 흡수)
function needleToRegex(needle) {
  const escaped = needle
    .replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
    .replace(/['"]/g, "['\"]");
  return new RegExp(escaped);
}

function findMissingRoutes(needles, files) {
  const contents = files.map((f) => {
    const p = path.join(backendDir, f);
    return fs.existsSync(p) ? fs.readFileSync(p, 'utf8') : '';
  });
  return needles.filter((needle) => !contents.some((text) => needleToRegex(needle).test(text)));
}

function checkRequiredFiles(requiredFiles) {
  return requiredFiles.filter((f) => !fs.existsSync(path.join(repoRoot, f)));
}

function checkMinDirCounts(minDirCounts) {
  const failures = [];
  for (const [dir, min] of Object.entries(minDirCounts)) {
    const p = path.join(repoRoot, dir);
    if (!fs.existsSync(p)) {
      failures.push(`${dir}: 디렉토리 없음 (최소 ${min}개 필요)`);
      continue;
    }
    const count = fs.readdirSync(p).filter((name) => name.endsWith('.html')).length;
    if (count < min) {
      failures.push(`${dir}: ${count}개 파일 (최소 ${min}개 필요)`);
    }
  }
  return failures;
}

function run({ requireDist = false } = {}) {
  const manifest = loadManifest();
  const problems = [];

  const missingSrc = findMissingRoutes(manifest.routes, ['src/index.ts', 'src/routes/frontend.ts']);
  if (missingSrc.length) {
    problems.push(`src에 라우트 누락: ${missingSrc.join(', ')}`);
  }

  const distExists = fs.existsSync(path.join(backendDir, 'dist/index.js'));
  if (distExists) {
    const missingDist = findMissingRoutes(manifest.routes, ['dist/index.js', 'dist/routes/frontend.js']);
    if (missingDist.length) {
      problems.push(`dist에 라우트 누락 (dist가 낡았거나 수동 수정됨 — npm run build 필요): ${missingDist.join(', ')}`);
    }
  } else if (requireDist) {
    problems.push('dist/index.js 없음 — npm run build 후 실행 필요');
  }

  for (const f of checkRequiredFiles(manifest.requiredFiles)) {
    problems.push(`파일 누락: ${f}`);
  }
  problems.push(...checkMinDirCounts(manifest.minDirCounts || {}));

  return problems;
}

module.exports = { loadManifest, needleToRegex, findMissingRoutes, run };

if (require.main === module) {
  const requireDist = process.argv.includes('--require-dist');
  const problems = run({ requireDist });
  if (problems.length) {
    console.error('라우트 패리티 체크 실패 (#320):');
    for (const p of problems) console.error(`  - ${p}`);
    process.exit(1);
  }
  const distChecked = fs.existsSync(path.join(backendDir, 'dist/index.js')) ? '와 dist' : '';
  console.log(`라우트 패리티 OK: 매니페스트 라우트가 src${distChecked}에 모두 존재`);
}
