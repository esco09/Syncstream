// Isolated proof of concept. Does not change the installed Nuvio provider.
// Run: SYNC_SHARE_URL="https://ln5.sync.com/..." SYNC_FILE_NAME="Academy Days" npm test
import { chromium } from 'playwright';
const shareUrl = process.env.SYNC_SHARE_URL;
const fileName = process.env.SYNC_FILE_NAME || '';
const allowedShare = (host) => /^(?:[a-z0-9-]+\.)?sync\.com$/i.test(host);
const allowedVideo = (host) => /^(?:[a-z0-9-]+\.)?syncusercontent[0-9]*\.com$/i.test(host);
if (!shareUrl) { console.error('Missing SYNC_SHARE_URL.'); process.exit(2); }
let source;
try { source = new URL(shareUrl); } catch { console.error('Invalid share URL.'); process.exit(2); }
if (source.protocol !== 'https:' || !allowedShare(source.hostname) || source.username || source.password) {
  console.error('Expected an HTTPS Sync.com share URL.'); process.exit(2);
}
const manual = process.env.SYNC_MANUAL_TEST === '1';
const browser = await chromium.launch({headless:!manual});
const context = await browser.newContext({acceptDownloads:false});
const page = await context.newPage();
let captured = '';
const isVideo = (value) => {
  try { const u = new URL(value); return u.protocol === 'https:' && allowedVideo(u.hostname); }
  catch { return false; }
};
const onResponse = async (response) => {
  if (captured || !isVideo(response.url())) return;
  const headers = await response.allHeaders().catch(() => ({}));
  const type = (headers['content-type'] || '').toLowerCase();
  if (response.status() === 206 || (response.ok() && /video\/|application\/octet-stream/.test(type))) {
    captured = response.url();
  }
};
context.on('page', (p) => { p.on('response', onResponse); });
page.on('response', onResponse);
try {
  await page.goto(shareUrl, {waitUntil:'domcontentloaded',timeout:45000});
  if (manual) {
    console.log('Browser opened. In the visible test browser, navigate: Arc 1 > Academy Days MKV > Open in browser.');
    console.log('The test watches only for a playable video response. It will NOT print URLs or access tokens.');
  } else {
  // SET 1 share page contains Arc 1; the MKV is inside that folder.
  const arc = page.getByText(/\bArc\s*1\b/i).first();
  await arc.waitFor({timeout:20000});
  await arc.dblclick({timeout:10000});
  if (fileName) {
    const target = page.getByText(fileName,{exact:false}).first();
    await target.waitFor({timeout:20000});
    await target.dblclick({timeout:10000});
  }
  const open = page.getByText(/open in browser/i).first();
  if (await open.count()) await open.click({timeout:10000});
  }
  const deadline = Date.now() + (manual ? 120000 : 25000);
  while (!captured && Date.now() < deadline) {
    for (const p of context.pages()) {
      if (isVideo(p.url())) { captured = p.url(); break; }
    }
    if (!captured) await new Promise(resolve => setTimeout(resolve,500));
  }
  if (captured) {
    console.log(JSON.stringify({ok:true,videoHost:new URL(captured).hostname,detail:'A playable URL candidate was observed. Playback in Nuvio remains unverified.'}));
  } else {
    console.log(JSON.stringify({ok:false,detail:'No video URL observed. Browser interaction, share permission, login, or dynamic page handling may differ.'}));
    process.exitCode = 1;
  }
} catch(err) {
  console.error(JSON.stringify({ok:false,error:String(err.message || err)}));
  process.exitCode = 1;
} finally { await browser.close(); }
