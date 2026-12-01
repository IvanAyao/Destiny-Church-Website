// Pulls the latest videos from the Destiny Church PH YouTube channel's public
// feed and writes them to data/videos.json for the Watch and Home pages.
// No API key needed. Runs in GitHub Actions on a schedule (see .github/workflows).
import { readFile, writeFile, mkdir } from 'node:fs/promises';

const HANDLE = process.env.YT_HANDLE || 'DESTINYCHURCHPH';
const CHANNEL_ID = process.env.YT_CHANNEL_ID || 'UCMu0Bte_r2VzEx8Fpj0sIQA';
const OUT = new URL('../data/videos.json', import.meta.url);
const UA = { 'User-Agent': 'Mozilla/5.0 (compatible; DestinyChurchSite/1.0)', 'Accept-Language': 'en' };

const decode = (s = '') => s
  .replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'")
  .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(+n));
const pick = (xml, re) => { const m = xml.match(re); return m ? decode(m[1]).trim() : ''; };

async function resolveChannelId() {
  if (CHANNEL_ID) return CHANNEL_ID;
  const html = await (await fetch(`https://www.youtube.com/@${HANDLE}`, { headers: UA })).text();
  const m = html.match(/"externalId":"(UC[\w-]{22})"/) || html.match(/channel\/(UC[\w-]{22})/);
  if (!m) throw new Error('Could not find channel id for @' + HANDLE);
  return m[1];
}

// "November 29, 2026 | 10AM Sunday Service | Give Thanks" -> type + topic
const DATE_PART = /^(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\.?\s+\d{1,2},?\s+\d{4}$/i;
function classify(rawTitle) {
  const parts = rawTitle.split('|').map((p) => p.trim()).filter(Boolean);
  const rest = parts.filter((p) => !DATE_PART.test(p));
  const lower = rawTitle.toLowerCase();
  let type = 'Teachings';
  if (/sunday service|sunday celebration/.test(lower)) type = 'Sunday Services';
  else if (/prayer meeting|dawn prayer|prayer/.test(lower)) type = 'Prayer Meetings';
  else if (/professional/.test(lower)) type = 'Young Pros';
  else if (/\bsod\b|student|youth|campus/.test(lower)) type = 'Students';
  else if (/worship night|concert/.test(lower)) type = 'Worship';

  let topic = rest.length > 1 ? rest[rest.length - 1] : (rest[0] || rawTitle);
  let label = rest.length > 1 ? rest.slice(0, -1).join(' · ') : '';
  let speaker = '';
  const sp = topic.match(/^(.*?)\s+[-–]\s+((?:Ps|Ptr|Pastor|Bro|Sis|Rev|Dr)\.?\s.+)$/i);
  if (sp) { topic = sp[1]; speaker = sp[2]; }
  const series = topic.includes(':') ? topic.split(':')[0].trim() : '';
  const tidy = (s) => (s === s.toUpperCase() && /[A-Z]/.test(s) ? s.toLowerCase().replace(/(^|[\s(])(\S)/g, (_, a, b) => a + b.toUpperCase()) : s);
  return { type, topic: tidy(topic).replace(/\.$/, ''), label: tidy(label), speaker, series };
}

async function main() {
  const id = await resolveChannelId();
  const res = await fetch(`https://www.youtube.com/feeds/videos.xml?channel_id=${id}`, { headers: UA });
  if (!res.ok) throw new Error('Feed request failed: ' + res.status);
  const xml = await res.text();
  const channelTitle = pick(xml, /<title>([^<]*)<\/title>/);
  const seen = new Set();
  const videos = [];
  for (const entry of xml.split('<entry>').slice(1)) {
    const vid = pick(entry, /<yt:videoId>([^<]+)<\/yt:videoId>/);
    const title = pick(entry, /<title>([^<]*)<\/title>/);
    if (!vid || !title || seen.has(title)) continue;
    seen.add(title);
    const published = pick(entry, /<published>([^<]+)<\/published>/);
    const description = pick(entry, /<media:description>([\s\S]*?)<\/media:description>/).slice(0, 400);
    const views = Number(pick(entry, /<media:statistics views="(\d+)"/)) || 0;
    videos.push({ id: vid, title, ...classify(title), published, description, views, thumb: `https://i.ytimg.com/vi/${vid}/hqdefault.jpg` });
  }
  if (!videos.length) throw new Error('Feed returned no videos');

  let previous = null;
  try { previous = JSON.parse(await readFile(OUT, 'utf8')); } catch {}
  const sameVideos = previous && JSON.stringify(previous.videos.map((v) => [v.id, v.title])) === JSON.stringify(videos.map((v) => [v.id, v.title]));
  const data = {
    channel: { id, handle: '@' + HANDLE, title: channelTitle, url: `https://www.youtube.com/@${HANDLE}` },
    updated: sameVideos ? previous.updated : new Date().toISOString(),
    videos: sameVideos ? previous.videos.map((v, i) => ({ ...v, views: videos[i].views })) : videos,
  };
  await mkdir(new URL('../data/', import.meta.url), { recursive: true });
  await writeFile(OUT, JSON.stringify(data, null, 2) + '\n');
  console.log(`Synced ${videos.length} videos from ${channelTitle} (${sameVideos ? 'no new uploads' : 'updated'})`);
}

main().catch((e) => { console.error(e.message); process.exit(1); });
