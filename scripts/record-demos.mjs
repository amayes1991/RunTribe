// Records the feature demo videos shown on the home page.
//
// Prerequisites: the API and frontend running locally against a database
// seeded with scripts/seed-demo.mjs. Re-seed before each run, since the
// scenes join groups, log runs and add shoes. See README → "Feature demo videos".
//
// Usage (from scripts/):  npm install && npm run record [-- <scene>]
// Scenes: groups, chat, log-run, shoes. Outputs to runtribe/public/videos.
// Encoding uses `ffmpeg` on PATH (or $FFMPEG); without it the raw
// recordings are left in scripts/.demo-recordings.

import { chromium } from 'playwright';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const RAW = path.join(HERE, '.demo-recordings');
const OUT = path.join(HERE, '..', 'runtribe', 'public', 'videos');
const BASE = process.env.APP_URL || 'http://localhost:3000';
const EXE = process.env.CHROMIUM_PATH; // optional: use an existing Chromium
const FFMPEG = process.env.FFMPEG || 'ffmpeg';
const VIEW = { width: 1280, height: 800 };
const only = process.argv[2];

const overlay = () => {
  const install = () => {
    if (document.getElementById('__demo_cursor')) return;
    const st = document.createElement('style');
    st.textContent = `nextjs-portal{display:none!important}
      #__demo_cursor{position:fixed;z-index:2147483647;width:22px;height:22px;margin:-11px 0 0 -11px;border-radius:50%;
        background:rgba(102,255,0,.35);border:2px solid #66ff00;pointer-events:none;transition:transform .12s;left:-50px;top:-50px}
      #__demo_cursor.down{transform:scale(.6);background:rgba(102,255,0,.8)}
      #__demo_caption{position:fixed;z-index:2147483646;left:50%;bottom:28px;transform:translateX(-50%);max-width:80%;
        background:rgba(10,10,10,.88);color:#fff;font:600 20px/1.3 system-ui,-apple-system,sans-serif;padding:12px 22px;
        border-radius:12px;border:1px solid #66ff00;pointer-events:none;opacity:0;transition:opacity .3s}`;
    document.head.appendChild(st);
    const c = document.createElement('div'); c.id = '__demo_cursor'; document.body.appendChild(c);
    const cap = document.createElement('div'); cap.id = '__demo_caption'; document.body.appendChild(cap);
    if (window.__lastCaption) { cap.textContent = window.__lastCaption; cap.style.opacity = 1; }
    addEventListener('mousemove', e => { c.style.left = e.clientX + 'px'; c.style.top = e.clientY + 'px'; }, true);
    addEventListener('mousedown', () => c.classList.add('down'), true);
    addEventListener('mouseup', () => c.classList.remove('down'), true);
  };
  if (document.readyState === 'loading') addEventListener('DOMContentLoaded', install); else install();
};

async function setup(browser, name) {
  const ctx = await browser.newContext({
    viewport: VIEW, storageState: AUTH,
    recordVideo: { dir: path.join(RAW, name), size: VIEW },
  });
  await ctx.route(/googletagmanager|google-analytics/, r => r.abort());
  await ctx.addInitScript(overlay);
  const page = await ctx.newPage();
  let mouse = { x: 640, y: 400 };
  const h = {
    page,
    pause: (ms = 900) => page.waitForTimeout(ms),
    async caption(text) {
      await page.evaluate(t => {
        window.__lastCaption = t;
        const el = document.getElementById('__demo_caption');
        if (el) { el.textContent = t; el.style.opacity = t ? 1 : 0; }
      }, text);
    },
    async moveTo(loc) {
      await loc.scrollIntoViewIfNeeded();
      await page.waitForTimeout(250);
      const b = await loc.boundingBox();
      const x = b.x + b.width / 2, y = b.y + b.height / 2;
      await page.mouse.move(x, y, { steps: 22 });
      mouse = { x, y };
      await page.waitForTimeout(250);
    },
    async click(loc) { await h.moveTo(loc); await page.mouse.down(); await page.waitForTimeout(90); await page.mouse.up(); await page.waitForTimeout(400); },
    async type(loc, text) { await h.click(loc); await loc.pressSequentially(text, { delay: 45 }); await page.waitForTimeout(250); },
    async scrollTo(loc) {
      await page.evaluate(el => el.scrollIntoView({ behavior: 'smooth', block: 'center' }), await loc.elementHandle());
      await page.waitForTimeout(1100);
    },
    async go(path) { await page.goto(BASE + path, { waitUntil: 'networkidle' }); await page.mouse.move(mouse.x, mouse.y); await page.waitForTimeout(600); },
  };
  return { ctx, h };
}

const scenes = {
  async 'groups'(h) {
    const p = h.page;
    await h.go('/groups');
    await h.caption('Browse running groups in your community');
    await h.pause(1800);
    await h.caption('Join a group with one click');
    const track = p.locator('div.rounded-lg, div[class*=rounded]').filter({ hasText: 'Tuesday Track Club' }).filter({ has: p.getByRole('button', { name: 'Join Group' }) }).last();
    await h.click(track.getByRole('button', { name: 'Join Group' }));
    await h.pause(1500);
    await h.caption('Open a group to see its upcoming runs');
    const riverside = p.locator('div[class*=rounded]').filter({ hasText: 'Riverside Dawn Patrol' }).filter({ has: p.getByRole('link', { name: 'View' }) }).last();
    await h.click(riverside.getByRole('link', { name: 'View' }));
    await p.waitForLoadState('networkidle');
    await h.pause(1500);
    const going = p.getByRole('button', { name: 'Going', exact: true }).first();
    await h.scrollTo(going);
    await h.caption('RSVP so the group knows you’re coming');
    await h.pause(800);
    await h.click(going);
    await h.pause(1800);
  },

  async 'chat'(h) {
    const p = h.page;
    await h.go('/groups');
    const riverside = p.locator('div[class*=rounded]').filter({ hasText: 'Riverside Dawn Patrol' }).filter({ has: p.getByRole('link', { name: 'View' }) }).last();
    await h.caption('Every group has its own real-time chat');
    await h.click(riverside.getByRole('link', { name: 'View' }));
    await p.waitForLoadState('networkidle');
    await h.pause(1000);
    await h.click(p.getByRole('button', { name: 'Message Group' }));
    await h.pause(1200);
    const box = p.getByPlaceholder('Type your message...');
    await h.scrollTo(box);
    await h.caption('Coordinate with your tribe before the run');
    await h.type(box, 'I’m in for Saturday! Meeting at the boathouse?');
    await h.pause(400);
    await p.keyboard.press('Enter');
    await h.pause(900);
    await h.caption('Messages arrive instantly for everyone in the group');
    await h.scrollTo(p.getByText('Anyone want to carpool from downtown?'));
    await h.pause(2400);
  },

  async 'log-run'(h) {
    const p = h.page;
    await h.go('/myruns');
    await h.caption('Your stats at a glance');
    await h.pause(1800);
    await h.caption('Log a new run in seconds');
    await h.click(p.getByRole('button', { name: /Log New Run/ }));
    await h.pause(700);
    const form = p.locator('form').first();
    await h.type(form.getByPlaceholder('Morning Run, Long Run, etc.'), 'Sunday Long Run');
    await h.type(form.getByPlaceholder('5.0'), '8');
    await h.type(form.getByPlaceholder('00:45:30'), '01:12:00');
    await h.type(form.getByPlaceholder('8:30/mile'), '9:00/mile');
    await h.type(form.getByPlaceholder('Central Park, NYC'), 'Riverside Park');
    const shoe = form.locator('select').first();
    await h.moveTo(shoe);
    const opt = await shoe.locator('option', { hasText: 'Daily Trainer' }).getAttribute('value');
    await shoe.selectOption(opt);
    await h.pause(500);
    await h.type(form.getByPlaceholder('How did the run feel? Any highlights or challenges?'), 'Felt strong the whole way. Negative split!');
    await h.caption('Save it and your totals update automatically');
    await h.click(form.getByRole('button', { name: 'Log Run' }));
    await p.waitForLoadState('networkidle');
    await h.pause(800);
    await p.evaluate(() => window.scrollTo({ top: 0, behavior: 'smooth' }));
    await h.pause(2600);
  },

  async 'shoes'(h) {
    const p = h.page;
    await h.go('/shoes');
    await h.caption('Track the mileage on every pair of shoes');
    await h.pause(1800);
    await h.click(p.getByRole('button', { name: 'Add New Shoe' }));
    await h.pause(700);
    await h.caption('Add a pair and set a retirement goal');
    await h.type(p.getByPlaceholder('e.g., Daily Trainers'), 'Trail Crusher');
    await h.type(p.getByPlaceholder('e.g., Nike'), 'Hoka');
    await h.type(p.getByPlaceholder('e.g., 500'), '450');
    await h.click(p.locator('button[type=submit]').first());
    await p.waitForLoadState('networkidle');
    await h.caption('Retire shoes when they’ve done their miles');
    await h.moveTo(p.getByRole('button', { name: 'Deactivate' }).last());
    await h.pause(2600);
  },
};

const browser = await chromium.launch(EXE ? { executablePath: EXE } : {});
const AUTH = path.join(RAW, 'auth.json');
fs.mkdirSync(RAW, { recursive: true });
fs.mkdirSync(OUT, { recursive: true });

{
  const ctx = await browser.newContext({ viewport: VIEW });
  const p = await ctx.newPage();
  await p.goto(BASE + '/login', { waitUntil: 'networkidle' });
  await p.fill('input[type=email]', 'demo@runtribe.test');
  await p.fill('input[type=password]', 'DemoRun2026!');
  await p.click('button[type=submit]');
  await p.waitForURL(/dashboard/);
  await ctx.storageState({ path: AUTH });
  await ctx.close();
}

for (const [name, fn] of Object.entries(scenes)) {
  if (only && only !== name) continue;
  fs.rmSync(path.join(RAW, name), { recursive: true, force: true });
  const { ctx, h } = await setup(browser, name);
  const t0 = Date.now();
  try { await fn(h); } catch (e) {
    console.error(`${name}: FAILED - ${e.message}`);
    await ctx.close();
    process.exitCode = 1;
    continue;
  }
  await ctx.close();
  const raw = path.join(RAW, name, fs.readdirSync(path.join(RAW, name))[0]);
  console.log(`${name}: recorded in ${((Date.now() - t0) / 1000).toFixed(1)}s`);
  encode(name, raw);
}
await browser.close();

// Trim the blank first second, encode VP9 WebM, and grab a poster frame.
function encode(name, raw) {
  try {
    execFileSync(FFMPEG, ['-v', 'error', '-y', '-ss', '1.0', '-i', raw, '-an', '-c:v', 'libvpx-vp9',
      '-crf', '34', '-b:v', '0', '-row-mt', '1', path.join(OUT, `${name}.webm`)]);
    execFileSync(FFMPEG, ['-v', 'error', '-y', '-ss', '3.0', '-i', raw, '-frames:v', '1', '-q:v', '4',
      path.join(OUT, `${name}.jpg`)]);
    console.log(`${name}: wrote runtribe/public/videos/${name}.webm and .jpg`);
  } catch (e) {
    console.warn(`${name}: ffmpeg unavailable or failed (${e.message.split('\n')[0]}); raw video at ${raw}`);
  }
}
