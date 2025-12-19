/* eslint-disable @typescript-eslint/no-explicit-any */

import { convert } from 'html-to-text';

module.exports = async (req, res) => {
  // ========================
  // CORS
  // ========================
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  const { url } = req.body;

  if (!url) {
    return res.status(400).json({
      error: 'Please provide a url',
      usage: '/api/scrape?url=https://example.com',
    });
  }

  let browser

  try {
    // ========================
    // Puppeteer setup
    // ========================
    const isVercel = !!process.env.VERCEL_ENV;
    let puppeteer

    let launchOptions = {
      headless: true,
      args: ['--no-sandbox', '--disable-setuid-sandbox'],
    };

    if (isVercel) {
      const chromium = (await import('@sparticuz/chromium')).default;
      puppeteer = await import('puppeteer-core');

      launchOptions = {
        ...launchOptions,
        args: [
          ...chromium.args,
          '--no-sandbox',
          '--disable-setuid-sandbox',
          '--disable-dev-shm-usage',
          '--disable-gpu',
        ],
        executablePath: await chromium.executablePath(),
        headless: chromium.headless,
      };
    } else {
      puppeteer = await import('puppeteer');
    }

    browser = await puppeteer.launch(launchOptions);
    const page = await browser.newPage();

    await page.setUserAgent(
      'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/114.0.0.0 Safari/537.36'
    );

    // ========================
    // Navigate
    // ========================
    await page.goto(String(url), {
      waitUntil: 'networkidle2',
      timeout: 30000,
    });

    // ========================
    // Extract readable HTML
    // ========================
    const html = await page.evaluate(() => {
      document
        .querySelectorAll('script, style, nav, header, footer, aside')
        .forEach((el) => el.remove());

      return document.body.innerHTML;
    });

    // ========================
    // HTML → TEXT
    // ========================
    const text = convert(html, {
      wordwrap: 130,
      selectors: [
        {
          selector: 'a',
          format: 'anchor',
          options: {
            ignoreHref: true,
            noAnchorUrl: true,
          },
        },
        { selector: '[style*="display:none"i]', format: 'skip' },
        { selector: '[role*="button"i]', format: 'skip' },
        { selector: 'script', format: 'skip' },
        { selector: 'style', format: 'skip' },
        { selector: 'header', format: 'skip' },
        { selector: 'footer', format: 'skip' },
        { selector: 'nav', format: 'skip' },
        { selector: 'aside', format: 'skip' },
        { selector: 'img', format: 'skip' },
      ],
    }).trim();

    // ========================
    // Response
    // ========================
    return res.status(200).json({
      url,
      text,
    });

  } catch (error) {
    console.error('Scraping error:', error);
    return res.status(500).json({
      error: 'Failed to scrape page',
      message: error.message,
    });
  } finally {
    if (browser) {
      await browser.close();
    }
  }
};
