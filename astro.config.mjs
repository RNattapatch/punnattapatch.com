// @ts-check
import { defineConfig } from 'astro/config';

import tailwindcss from '@tailwindcss/vite';
import sitemap from '@astrojs/sitemap';

import remarkPrice from './plugins/remark-price.mjs';

const legacyServicePaths = new Set([
  '/services/ai-workshop',
  '/services/ai-workshop-followup',
  '/services/ai-workshop-advance',
  '/services/paid-audit',
  '/services/package-a',
  '/services/sales-system-sprint',
  '/services/sale-training-bundle',
  '/services/trust-content-tiktok-workshop',
  '/advance-ai',
  '/ai-workshop-advance',
  '/inhouse',
]);

// https://astro.build/config
export default defineConfig({
  site: 'https://punnattapatch.com',
  trailingSlash: 'never',
  build: {
    format: 'file',
  },
  markdown: {
    remarkPlugins: [remarkPrice],
  },
  redirects: {
    '/services/ai-workshop-followup': '/services/t1-sales-skills',
  },
  vite: {
    plugins: [tailwindcss()],
  },
  integrations: [
    sitemap({
      filter: (page) =>
        !page.includes('/_') &&
        !legacyServicePaths.has(new URL(page).pathname) &&
        !page.endsWith('/thank-you') && // intake thank-you is noindex
        !page.endsWith('/agent-builder-kit/thank-you') && // Kit thank-you is noindex
        !page.includes('/agent-builder-kit/manual/') && // manual dark pages — distributed via email/PDF only
        !page.includes('/case-studies') && // 2026-09-30 ถอดเคส → 302 ไป /portfolio
        !page.includes('/app/') && // private app hub → app.punnattapatch.com (pruned from marketing)
        !page.endsWith('/app') && // private app hub launcher — noindex
        !page.endsWith('/privacy') && // legal page — noindex; reachable via footer + direct link only
        !page.endsWith('/p1/paid') && !page.endsWith('/p1/v2') && !page.endsWith('/p1/v2-light') && // P1 after-payment page and v2 drafts are noindex
        !page.includes('/hub/'), // Meta app legal pages (privacy · terms · data-deletion) — noindex
      // Per-URL priority + changefreq so crawlers grasp information
      // hierarchy: revenue pages (home, services, booking, quiz) rank
      // highest, insights/FAQ next, secondary last.
      serialize(item) {
        const p = new URL(item.url).pathname;
        if (p === '/' || p === '') {
          item.priority = 1.0;
          item.changefreq = 'weekly';
        } else if (p === '/services' || p.startsWith('/services/')) {
          item.priority = 0.9;
          item.changefreq = 'weekly';
        } else if (p === '/bosi-dna-quiz') {
          item.priority = 0.9;
          item.changefreq = 'monthly';
        } else if (p === '/proof') {
          // หน้าหลักฐาน — ตอบคำถาม "AI Agent ทำอะไรได้บ้างในธุรกิจไทย" ให้ AI search หยิบไปตอบ
          item.priority = 0.8;
          item.changefreq = 'monthly';
        } else if (p === '/booking') {
          item.priority = 0.8;
          item.changefreq = 'monthly';
        } else if (p.startsWith('/insights/')) {
          item.priority = 0.8;
          item.changefreq = 'weekly';
        } else if (p === '/agent-builder-kit') {
          item.priority = 0.95;
          item.changefreq = 'weekly';
        } else if (p.startsWith('/agent-builder-kit/prompts/')) {
          item.priority = 0.7;
          item.changefreq = 'monthly';
        } else if (p === '/agent-builder-kit/audit') {
          item.priority = 0.7;
          item.changefreq = 'monthly';
        } else if (p.startsWith('/playbook/')) {
          // Public step-by-step playbooks — evergreen reference, high intent.
          item.priority = 0.8;
          item.changefreq = 'monthly';
        } else if (p === '/insights' || p === '/faq' || p === '/about') {
          item.priority = 0.7;
          item.changefreq = 'weekly';
        } else {
          item.priority = 0.5;
          item.changefreq = 'monthly';
        }
        return item;
      },
      lastmod: new Date(),
    }),
  ],
});
