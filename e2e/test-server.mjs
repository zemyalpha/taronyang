import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { join, extname, resolve, sep } from 'node:path';

// GitHub #329 — GH Pages 프로젝트 사이트 프리뷰 등가물 파라미터화.
// - SERVE_ROOT: 서빙할 트리 (기본 frontend/. 야간 E2E는 gh-pages-build/ 사용)
// - PORT: 리슨 포트 (기본 8000, 기존 동작 유지)
// - SITE_PREFIX: 예: /taronyang — 설정 시 접두 경로(/taronyang/...)와
//   무접두 경로(/...)를 모두 동일 콘텐츠로 서빙한다. GH Pages 프리뷰에서
//   루트-절대 href(/blog/...)가 오리진 루트로 해석되는 동작과 일치시키기 위함.
//   미설정 시 기존과 완전히 동일하게 동작한다.
const PORT = Number(process.env.PORT || 8000);
const SITE_PREFIX = (process.env.SITE_PREFIX || '').replace(/\/+$/, '');
const ROOT = resolve(join(process.cwd(), process.env.SERVE_ROOT || 'frontend'));

function isPathSafe(filePath) {
  return filePath === ROOT || filePath.startsWith(ROOT + sep);
}

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.ico': 'image/x-icon',
  '.webmanifest': 'application/manifest+json',
  '.xml': 'application/xml; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
};

createServer(async (req, res) => {
  try {
    let urlPath = decodeURIComponent(req.url.split('?')[0]);
    if (SITE_PREFIX) {
      if (urlPath === SITE_PREFIX) {
        urlPath = '/';
      } else if (urlPath.startsWith(SITE_PREFIX + '/')) {
        urlPath = urlPath.slice(SITE_PREFIX.length);
      }
    }
    if (urlPath === '/') urlPath = '/index.html';

    let filePath = resolve(join(ROOT, urlPath));

    if (!isPathSafe(filePath)) {
      res.writeHead(403, { 'Content-Type': 'text/plain' });
      res.end('Forbidden');
      return;
    }

    // Try exact file first
    let info;
    try {
      info = await stat(filePath);
    } catch {
      // Clean URL fallback: /tarot -> tarot.html
      filePath = resolve(join(ROOT, urlPath + '.html'));
      if (!isPathSafe(filePath)) {
        res.writeHead(403, { 'Content-Type': 'text/plain' });
        res.end('Forbidden');
        return;
      }
      try {
        info = await stat(filePath);
      } catch {
        res.writeHead(404, { 'Content-Type': 'text/plain' });
        res.end('Not Found');
        return;
      }
    }

    if (info.isDirectory()) {
      filePath = resolve(join(filePath, 'index.html'));
    }

    const data = await readFile(filePath);
    res.writeHead(200, { 'Content-Type': MIME[extname(filePath)] || 'application/octet-stream' });
    res.end(data);
  } catch (err) {
    res.writeHead(500, { 'Content-Type': 'text/plain' });
    res.end('Server Error');
  }
}).listen(PORT, () => {
  console.log(
    `Static server running on http://localhost:${PORT}${SITE_PREFIX ? ` (prefix: ${SITE_PREFIX}, root paths also served)` : ''}`
  );
});
