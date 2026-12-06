/** frontendRouter 라우트 스윙 — dist에서 역이식한 라우트의 동작 검증 (#320, ZEMA-5670) */
import express from 'express';
import request from 'supertest';
import { frontendRouter } from '../routes/frontend';

function createTestApp() {
  const app = express();
  app.use(frontendRouter);
  return app;
}

describe('GET /blog — 정적 서빙 + .html 301 리다이렉트', () => {
  const app = createTestApp();

  it('GET /blog/ → blog/index.html 서빙 (200, text/html)', async () => {
    const res = await request(app).get('/blog/');
    expect(res.status).toBe(200);
    expect(res.headers['content-type']).toMatch(/text\/html/);
  });

  it('GET /blog/how-to-read-tarot-beginner → 무확장자 .html 서빙 (200)', async () => {
    const res = await request(app).get('/blog/how-to-read-tarot-beginner');
    expect(res.status).toBe(200);
    expect(res.headers['content-type']).toMatch(/text\/html/);
  });

  it('GET /blog/how-to-read-tarot-beginner.html → 301 무확장자 리다이렉트', async () => {
    const res = await request(app).get('/blog/how-to-read-tarot-beginner.html');
    expect(res.status).toBe(301);
    expect(res.headers.location).toBe('/blog/how-to-read-tarot-beginner');
  });

  it('GET /blog/index.html → 리다이렉트 제외 로직으로 200 서빙', async () => {
    const res = await request(app).get('/blog/index.html');
    expect(res.status).toBe(200);
  });

  it('GET /blog/daily/2026-06-17 → 일운 페이지 200 (text/html)', async () => {
    const res = await request(app).get('/blog/daily/2026-06-17');
    expect(res.status).toBe(200);
    expect(res.headers['content-type']).toMatch(/text\/html/);
  });

  it('GET /blog/daily/2026-06-17.html → 301 무확장자 리다이렉트', async () => {
    const res = await request(app).get('/blog/daily/2026-06-17.html');
    expect(res.status).toBe(301);
    expect(res.headers.location).toBe('/blog/daily/2026-06-17');
  });
});

describe('GET /cards — 카드 페이지 서빙 (#320 회수 파일)', () => {
  const app = createTestApp();

  it('GET /cards/ → cards/index.html 서빙 (200)', async () => {
    const res = await request(app).get('/cards/');
    expect(res.status).toBe(200);
    expect(res.headers['content-type']).toMatch(/text\/html/);
  });

  it('GET /cards/0-fool → 무확장자 .html 서빙 (200)', async () => {
    const res = await request(app).get('/cards/0-fool');
    expect(res.status).toBe(200);
    expect(res.headers['content-type']).toMatch(/text\/html/);
  });

  it('GET /cards/0-fool.html → 301 무확장자 리다이렉트', async () => {
    const res = await request(app).get('/cards/0-fool.html');
    expect(res.status).toBe(301);
    expect(res.headers.location).toBe('/cards/0-fool');
  });
});

describe('SEO 파일 라우트 — Content-Type + Cache-Control', () => {
  const app = createTestApp();

  it('GET /sitemap.xml → 200, application/xml, max-age=3600', async () => {
    const res = await request(app).get('/sitemap.xml');
    expect(res.status).toBe(200);
    expect(res.headers['content-type']).toBe('application/xml; charset=utf-8');
    expect(res.headers['cache-control']).toBe('public, max-age=3600');
  });

  it('GET /robots.txt → 200, text/plain, max-age=3600', async () => {
    const res = await request(app).get('/robots.txt');
    expect(res.status).toBe(200);
    expect(res.headers['content-type']).toBe('text/plain; charset=utf-8');
    expect(res.headers['cache-control']).toBe('public, max-age=3600');
  });

  it('GET /rss.xml → 200, application/rss+xml, max-age=3600', async () => {
    const res = await request(app).get('/rss.xml');
    expect(res.status).toBe(200);
    expect(res.headers['content-type']).toBe('application/rss+xml; charset=utf-8');
    expect(res.headers['cache-control']).toBe('public, max-age=3600');
  });

  it('GET /og-image.png → 200, image/png, max-age=86400', async () => {
    const res = await request(app).get('/og-image.png');
    expect(res.status).toBe(200);
    expect(res.headers['content-type']).toBe('image/png');
    expect(res.headers['cache-control']).toBe('public, max-age=86400');
  });

  it('GET /favicon.ico → 200, image/png (icons/favicon-32.png), max-age=86400', async () => {
    const res = await request(app).get('/favicon.ico');
    expect(res.status).toBe(200);
    expect(res.headers['content-type']).toBe('image/png');
    expect(res.headers['cache-control']).toBe('public, max-age=86400');
  });
});
