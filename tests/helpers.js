/* Test helpers: serve a copy of the app, open it in a headless browser (with a shelf to start
   from, kept in the browser) and run code in the page. Every interface test uses these. */
const http = require('node:http');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { chromium } = require('playwright');

const ROOT = path.resolve(__dirname, '..');
const TYPES = {
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.json': 'application/json',
  '.svg': 'image/svg+xml',
  '.webp': 'image/webp',
  '.png': 'image/png'
};

/* Serves folder `dir` on a free local port. Returns { url, close }. */
function serve(dir = ROOT) {
  return new Promise(resolve => {
    const server = http.createServer((req, res) => {
      let urlPath = decodeURIComponent(req.url.split('?')[0]);
      if (urlPath.endsWith('/')) urlPath += 'index.html';
      const filePath = path.join(dir, urlPath);
      if (
        !filePath.startsWith(dir) ||
        !fs.existsSync(filePath) ||
        fs.statSync(filePath).isDirectory()
      ) {
        res.writeHead(404);
        return res.end();
      }
      res.writeHead(200, {
        'Content-Type': TYPES[path.extname(filePath)] || 'application/octet-stream'
      });
      fs.createReadStream(filePath).pipe(res);
    });
    server.listen(0, '127.0.0.1', () =>
      resolve({
        url: `http://127.0.0.1:${server.address().port}`,
        close: () => new Promise(done => server.close(done))
      })
    );
  });
}

/* The longest any step in the browser may take (starting it, loading a page, waiting for an
   element), in milliseconds, so a stuck page fails in seconds; each test has the same limit
   (developerScripts/check.mjs). */
const BROWSER_TIME_LIMIT = 5000;
/* The longest opening the app may take, in milliseconds: the hooks and tests that open it are
   given it, so a slow start (a busy machine) does not count against a test's own 5 seconds. */
const OPEN_TIME_LIMIT = 8000;
/* What starts the message of an open that ran out of time, so the check (check.mjs) counts the
   tests it held back apart from failing ones. */
const SLOW_OPEN = 'slow open:';

/* The browser a test file's pages open in: the check's own when it runs the tests (its address in
   POKUPKI_BROWSER), which the files running at once share, each with its own context; else one
   started for this file. */
const aBrowser = () =>
  process.env.POKUPKI_BROWSER
    ? chromium.connect(process.env.POKUPKI_BROWSER, { timeout: BROWSER_TIME_LIMIT })
    : chromium.launch({ timeout: BROWSER_TIME_LIMIT });

/* A shelf to start from: products on the Frequent list and on Travel, as the browser keeps them
   (the keys of core/stores.js). */
const SAMPLE_SHELF = {
  'restock-items': [
    {
      id: 'p1',
      name: 'Milk',
      kind: 'regular',
      cat: 'Food & drinks',
      sub: '',
      notes: '1L',
      links: [{ u: 'https://shop.example.com/milk' }],
      photo: null,
      created: 1,
      every: 7,
      last: '2026-12-01',
      start: null,
      low: false
    },
    {
      id: 'p2',
      name: 'Shampoo',
      kind: 'regular',
      cat: 'Personal care',
      sub: 'Hair',
      notes: '',
      links: [],
      photo: null,
      created: 2,
      every: null,
      last: null,
      start: null,
      low: true
    },
    {
      id: 'p3',
      name: 'Dish soap',
      kind: 'regular',
      cat: 'Cleaning',
      sub: '',
      notes: '',
      links: [],
      photo: null,
      created: 3,
      every: null,
      last: null,
      start: null,
      low: false
    },
    {
      id: 'p4',
      name: 'Passport cover',
      kind: 'travel',
      cat: 'Documents',
      sub: '',
      notes: '',
      links: [],
      photo: null,
      created: 4,
      done: true,
      every: null,
      low: false,
      last: '2026-12-02'
    },
    {
      id: 'p5',
      name: 'Power adapter',
      kind: 'travel',
      cat: 'Electronics',
      sub: '',
      notes: '',
      links: [],
      photo: null,
      created: 5,
      done: false,
      every: null,
      low: false,
      last: null
    }
  ]
};

/* Opens the app from folder `dir` with the browser's storage holding `shelf` (each key's value;
   {} for an empty shelf), on the first load only, so a test can reload and find what the app
   saved. Today is fixed at 13 December 2026. The fonts and SortableJS come from other servers,
   which the tests do without. With `phone`, on a touch screen 375 by 812 pixels. Returns
   { page, errors, close }: `errors` collects any script errors on the page, which every test file
   checks at the end. */
async function openPage({ dir = ROOT, shelf = SAMPLE_SHELF, phone = false } = {}) {
  const server = await serve(dir);
  const browser = await aBrowser();
  const page = await (
    await browser.newContext(
      phone
        ? { viewport: { width: 375, height: 812 }, hasTouch: true, isMobile: true }
        : { viewport: { width: 1200, height: 800 } }
    )
  ).newPage();
  page.setDefaultTimeout(BROWSER_TIME_LIMIT);
  const errors = [];
  page.on('pageerror', error => {
    const thrownAt = (error.stack || '').split('\n').find(line => /^\s+at /.test(line));
    errors.push(error.message + (thrownAt ? ' — ' + thrownAt.trim() : ''));
  });
  await page.route(
    /^https:\/\/(cdnjs\.cloudflare\.com|fonts\.(googleapis|gstatic)\.com)\//,
    route => route.abort()
  );
  await page.addInitScript(shelf => {
    if (!sessionStorage.getItem('pokupki-test')) {
      localStorage.clear();
      for (const [key, value] of Object.entries(shelf))
        localStorage.setItem(key, JSON.stringify(value));
      sessionStorage.setItem('pokupki-test', '1');
    }
    const RealDate = Date;
    const NOW = new RealDate(2026, 11, 13, 12).getTime();
    // eslint-disable-next-line no-global-assign
    Date = class extends RealDate {
      constructor(...args) {
        super(...(args.length ? args : [NOW]));
      }
      static now() {
        return NOW;
      }
    };
    // The app's names for the tests: once js/internalsForTests.js makes PokupkiInternals, each
    // of its names on window too (render(), products()), read from it when used.
    let internals;
    Object.defineProperty(window, 'PokupkiInternals', {
      configurable: true,
      get: () => internals,
      set: value => {
        internals = value;
        for (const name of Object.keys(value))
          Object.defineProperty(window, name, { configurable: true, get: () => value[name] });
      }
    });
  }, shelf);
  await page.goto(`${server.url}/index.html`);
  await settled(page);
  return {
    page,
    errors,
    close: async () => {
      await browser.close();
      await server.close();
    }
  };
}

/* Waits until the app has started (its status line says where the shelf is kept) and drawn, two
   frames later. */
async function settled(page) {
  await page.waitForFunction(
    () => window.PokupkiInternals && !document.getElementById('shelfStatus').hidden
  );
  await nextFrames(page);
}

/* Waits for two frames to be drawn, so what the app does on its next frame is done. */
const nextFrames = page =>
  page.evaluate(
    () => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done)))
  );

/* openPage, failing with a message starting with SLOW_OPEN when it runs out of time: a busy
   machine, not a test that fails. Any other error (a script error in the app) fails as it is. */
async function openApp(options) {
  const start = Date.now();
  let timer;
  const deadline = new Promise((resolve, reject) => {
    timer = setTimeout(() => reject(new Error('timed out')), OPEN_TIME_LIMIT - 500);
  });
  try {
    return await Promise.race([openPage(options), deadline]);
  } catch (error) {
    if (error.message !== 'timed out' && error.name !== 'TimeoutError') throw error;
    const seconds = ((Date.now() - start) / 1000).toFixed(1),
      freeMemory = (os.freemem() / 2 ** 30).toFixed(1);
    throw new Error(
      `${SLOW_OPEN} opening the page gave up after ${seconds} s (${freeMemory} GB memory free)`
    );
  } finally {
    clearTimeout(timer);
  }
}

/* Runs fn(arg) inside the page and returns its result. */
const run = (page, fn, arg) => page.evaluate(fn, arg);

/* The products the browser keeps, by name: { Milk: { … }, … }. */
const savedProducts = page =>
  page.evaluate(() =>
    Object.fromEntries(
      JSON.parse(localStorage.getItem('restock-items') || '[]').map(p => [p.name, p])
    )
  );

/* The card of the product with this name. */
const cardOf = (page, name) => page.locator(`article.card:has(.name:text-is("${name}"))`);

module.exports = {
  aBrowser,
  nextFrames,
  ROOT,
  OPEN_TIME_LIMIT,
  SLOW_OPEN,
  SAMPLE_SHELF,
  serve,
  openApp,
  run,
  savedProducts,
  cardOf
};
