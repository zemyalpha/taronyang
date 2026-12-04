/** 프론트엔드 콘텐츠/SEO 라우터 — dist에만 존재하던 라우트 역이식 (#320, ZEMA-5670) */
import express, { Router } from 'express';
import path from 'path';

export const frontendRouter = Router();

// src 실행(ts-node): backend/src/routes → 루트 frontend/
// dist 실행(node): backend/dist/routes → 루트 frontend/
const frontendPath = path.join(__dirname, '../../../frontend');

// SEO 및 콘텐츠 정적 파일
// blog/daily: .html → extensionless 301 redirect (SEO canonical 통일)
frontendRouter.use('/blog/daily', (req, res, next) => {
  if (req.path.endsWith('.html')) {
    return res.redirect(301, `/blog/daily${req.path.replace(/\.html$/, '')}`);
  }
  next();
});

// blog articles: .html → extensionless 301 redirect (SEO canonical 통일)
frontendRouter.use('/blog', (req, res, next) => {
  if (req.path.endsWith('.html') && req.path !== '/index.html') {
    return res.redirect(301, `/blog${req.path.replace(/\.html$/, '')}`);
  }
  next();
});

// cards: .html → extensionless 301 redirect (SEO canonical 통일)
frontendRouter.use('/cards', (req, res, next) => {
  if (req.path.endsWith('.html') && req.path !== '/index.html') {
    return res.redirect(301, `/cards${req.path.replace(/\.html$/, '')}`);
  }
  next();
});

// blog: 확장자 없는 파일(일운 페이지 등)을 text/html로 서빙 (Content-Type 버그 수정)
frontendRouter.use('/blog', express.static(path.join(frontendPath, 'blog'), {
  extensions: ['html'],
  setHeaders: (res, filePath) => {
    if (!path.extname(filePath)) {
      res.setHeader('Content-Type', 'text/html; charset=utf-8');
    }
  },
}));
frontendRouter.use('/assets', express.static(path.join(frontendPath, 'assets')));
frontendRouter.use('/cards', express.static(path.join(frontendPath, 'cards'), {
  extensions: ['html'],
}));

frontendRouter.get('/sitemap.xml', (_req, res) => {
  res.set('Content-Type', 'application/xml; charset=utf-8');
  res.set('Cache-Control', 'public, max-age=3600');
  res.sendFile(path.join(frontendPath, 'sitemap.xml'));
});

frontendRouter.get('/robots.txt', (_req, res) => {
  res.set('Content-Type', 'text/plain; charset=utf-8');
  res.set('Cache-Control', 'public, max-age=3600');
  res.sendFile(path.join(frontendPath, 'robots.txt'));
});

frontendRouter.get('/rss.xml', (_req, res) => {
  res.set('Content-Type', 'application/rss+xml; charset=utf-8');
  res.set('Cache-Control', 'public, max-age=3600');
  res.sendFile(path.join(frontendPath, 'rss.xml'));
});

frontendRouter.get('/og-image.png', (_req, res) => {
  res.set('Content-Type', 'image/png');
  res.set('Cache-Control', 'public, max-age=86400');
  res.sendFile(path.join(frontendPath, 'og-image.png'));
});

frontendRouter.get('/favicon.ico', (_req, res) => {
  res.set('Content-Type', 'image/png');
  res.set('Cache-Control', 'public, max-age=86400');
  res.sendFile(path.join(frontendPath, 'icons/favicon-32.png'));
});
