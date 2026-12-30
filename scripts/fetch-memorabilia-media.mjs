import fs from 'node:fs/promises';
import path from 'node:path';

const ROOT = path.resolve(process.cwd());
const AUDIO_DIR = path.join(ROOT, 'public', 'audio', 'themes');
const PHOTO_DIR = path.join(ROOT, 'public', 'memorabilia');

const USER_AGENT = 'SitcomMultiverse3D/1.0 (https://localhost; educational showcase)';

const THEME_SPECS = [
  {
    id: 'office',
    label: 'The Office',
    queries: [
      'The Office Theme The Scrantones',
      'The Office Theme Jay Ferguson',
      'The Office Theme Television',
    ],
    score: (r) => {
      const t = (r.trackName || '').toLowerCase();
      const a = (r.artistName || '').toLowerCase();
      const c = (r.collectionName || '').toLowerCase();
      let s = 0;
      if (t.includes('the office')) s += 5;
      if (t.includes('theme')) s += 3;
      if (a.includes('scrantones') || a.includes('jay ferguson') || a.includes('ferguson')) s += 6;
      if (c.includes('the office')) s += 4;
      if (t.includes('remix') || t.includes('lofi') || t.includes('lo-fi') || t.includes('trap') || t.includes('8-bit') || t.includes('piano')) s -= 6;
      if (a.includes('karaoke') || a.includes('tribute') || a.includes('cover')) s -= 4;
      return s;
    },
  },
  {
    id: 'friends',
    label: 'Friends',
    queries: ["I'll Be There For You The Rembrandts"],
    score: (r) => {
      const t = (r.trackName || '').toLowerCase();
      const a = (r.artistName || '').toLowerCase();
      let s = 0;
      if (t.includes("i'll be there for you") || t.includes('be there for you')) s += 6;
      if (a.includes('rembrandts')) s += 10;
      if (t.includes('live') || t.includes('karaoke') || t.includes('acoustic')) s -= 5;
      return s;
    },
  },
  {
    id: 'newgirl',
    label: 'New Girl',
    queries: [
      'Hey Girl Zooey Deschanel',
      'New Girl Theme Zooey Deschanel',
      'Hey Girl New Girl Theme',
    ],
    score: (r) => {
      const t = (r.trackName || '').toLowerCase();
      const a = (r.artistName || '').toLowerCase();
      const c = (r.collectionName || '').toLowerCase();
      let s = 0;
      if (t.includes('hey girl')) s += 5;
      if (a.includes('zooey deschanel') || a.includes('deschanel')) s += 10;
      if (c.includes('new girl') || t.includes('new girl')) s += 6;
      if (t.includes('karaoke') || t.includes('8-bit') || t.includes('piano')) s -= 6;
      if (a.includes('tribute') || a.includes('karaoke')) s -= 5;
      return s;
    },
  },
  {
    id: 'b99',
    label: 'Brooklyn Nine-Nine',
    queries: [
      'Brooklyn Nine-Nine Theme Dan Marfisi',
      'Brooklyn Nine-Nine Theme',
      'Brooklyn 99 Theme Song',
    ],
    score: (r) => {
      const t = (r.trackName || '').toLowerCase();
      const a = (r.artistName || '').toLowerCase();
      const c = (r.collectionName || '').toLowerCase();
      let s = 0;
      if (t.includes('brooklyn nine-nine') || t.includes('brooklyn 99')) s += 6;
      if (t.includes('theme')) s += 4;
      if (a.includes('marfisi') || a.includes('brautbar')) s += 10;
      if (c.includes('brooklyn nine-nine')) s += 4;
      if (t.includes('lofi') || t.includes('trap') || t.includes('8-bit') || t.includes('remix')) s -= 6;
      if (a.includes('karaoke')) s -= 5;
      return s;
    },
  },
  {
    id: 'tbbt',
    label: 'The Big Bang Theory',
    queries: [
      'Big Bang Theory Theme Barenaked Ladies',
      'History of Everything Barenaked Ladies',
    ],
    score: (r) => {
      const t = (r.trackName || '').toLowerCase();
      const a = (r.artistName || '').toLowerCase();
      let s = 0;
      if (a.includes('barenaked ladies')) s += 10;
      if (t.includes('big bang theory') || t.includes('history of everything')) s += 6;
      if (t.includes('live') || t.includes('karaoke')) s -= 5;
      return s;
    },
  },
  {
    id: 'himym',
    label: 'How I Met Your Mother',
    queries: ['Hey Beautiful The Solids'],
    score: (r) => {
      const t = (r.trackName || '').toLowerCase();
      const a = (r.artistName || '').toLowerCase();
      let s = 0;
      if (t.includes('hey beautiful')) s += 6;
      if (a.includes('the solids') || a.includes('solids')) s += 10;
      if (t.includes('karaoke') || t.includes('live')) s -= 5;
      return s;
    },
  },
  {
    id: 'psych',
    label: 'Psych',
    queries: [
      'I Know You Know The Friendly Indians',
      'I Know You Know Psych',
    ],
    score: (r) => {
      const t = (r.trackName || '').toLowerCase();
      const a = (r.artistName || '').toLowerCase();
      let s = 0;
      if (t.includes('i know you know')) s += 6;
      if (a.includes('friendly indians')) s += 10;
      if (t.includes('spanish') || t.includes('bollywood') || t.includes('christmas') || t.includes('karaoke')) s -= 4;
      return s;
    },
  },
];

const PHOTO_SPECS = [
  {
    id: 'office',
    label: 'The Office Cast',
    explicitTitles: [],
    searches: [
      'The Office cast PaleyFest',
      'The Office cast Emmy',
      'Steve Carell Rainn Wilson Jenna Fischer John Krasinski',
      'The Office NBC panel',
      'Dunder Mifflin cast',
    ],
    mustIncludeAny: ['office', 'carell', 'krasinski', 'rainn', 'fischer', 'helms', 'kaling', 'novak', 'baumgartner'],
    avoidWords: ['building', 'desk', 'logo', 'sign', 'mug', 'chair', 'map', 'painting', 'screenshot', 'post office', 'box office', 'oval office', 'microsoft', 'home office', 'us office', 'foreign office', 'passport', 'cabinet', 'stamp', 'book', 'comic'],
  },
  {
    id: 'friends',
    label: 'Friends Cast',
    explicitTitles: [],
    searches: [
      'Friends cast 1995 OR 1999 OR 2004',
      'Central Perk couch cast Friends',
      'Jennifer Aniston Courteney Cox Lisa Kudrow',
      'Friends sitcom cast Warner Bros',
      'Central Perk Warner Bros Studio Tour',
    ],
    mustIncludeAny: ['friends', 'central perk', 'aniston', 'courteney cox', 'kudrow', 'leblanc', 'schwimmer', 'matthew perry'],
    avoidWords: ['logo', 'poster', 'svg', 'icon', 'sign', 'friends of', 'boyfriends', 'girlfriends', 'quaker', 'best friends', 'friends meeting', 'society of friends', 'painting'],
  },
  {
    id: 'newgirl',
    label: 'New Girl Cast',
    explicitTitles: [],
    searches: [
      'New Girl cast PaleyFest',
      'New Girl cast Comic-Con',
      'Zooey Deschanel Jake Johnson Max Greenfield',
      'New Girl FOX cast',
      'Max Greenfield Lamorne Morris Hannah Simone',
    ],
    mustIncludeAny: ['new girl', 'deschanel', 'jake johnson', 'greenfield', 'lamorne', 'hannah simone'],
    avoidWords: ['logo', 'poster', 'svg', 'doll', 'statue', 'painting'],
  },
  {
    id: 'b99',
    label: 'Brooklyn Nine-Nine Cast',
    explicitTitles: [],
    searches: [
      'Brooklyn Nine-Nine cast Comic-Con',
      'Brooklyn Nine-Nine PaleyFest',
      'Andy Samberg Terry Crews Andre Braugher',
      'Brooklyn Nine-Nine panel',
      'Melissa Fumero Stephanie Beatriz Joe Lo Truglio',
    ],
    mustIncludeAny: ['brooklyn nine-nine', 'brooklyn 99', 'samberg', 'braugher', 'terry crews', 'beatriz', 'fumero', 'lo truglio'],
    avoidWords: ['logo', 'poster', 'svg', 'bridge', 'station', 'nypd car'],
  },
  {
    id: 'tbbt',
    label: 'The Big Bang Theory Cast',
    explicitTitles: [
      'File:Cast of The Big Bang Theory 05.jpg',
      'File:San Diego Comic-Con 2009, The Big Bang Theory Panel, Kaley Cuoco & Jim Parsons.jpg',
      'File:Mayim Bialik and Jim Parsons at PaleyFest 2013.jpg',
    ],
    searches: [
      'Cast of The Big Bang Theory',
      'The Big Bang Theory Comic-Con panel',
      'The Big Bang Theory PaleyFest',
    ],
    mustIncludeAny: ['big bang theory', 'parsons', 'cuoco', 'galecki', 'helberg', 'nayyar', 'bialik'],
    avoidWords: ['logo', 'poster', 'svg', 'universe', 'cosmology', 'equation'],
  },
  {
    id: 'himym',
    label: 'How I Met Your Mother Cast',
    explicitTitles: [],
    searches: [
      'How I Met Your Mother cast Comic-Con',
      'How I Met Your Mother PaleyFest',
      'Josh Radnor Neil Patrick Harris Jason Segel',
      'Cobie Smulders Alyson Hannigan Comic-Con',
      'Neil Patrick Harris Josh Radnor',
    ],
    mustIncludeAny: ['how i met your mother', 'himym', 'radnor', 'neil patrick harris', 'smulders', 'segel', 'hannigan'],
    avoidWords: ['logo', 'poster', 'svg', 'umbrella'],
  },
  {
    id: 'psych',
    label: 'Psych Cast',
    explicitTitles: [
      'File:Psych Cast Comic Con.jpg',
      'File:Cast of Psych at Comic-Con 2009.jpg',
    ],
    searches: [
      'Psych cast Comic-Con',
      'James Roday Dule Hill Comic-Con',
      'Psych panel Comic-Con',
    ],
    mustIncludeAny: ['psych', 'roday', 'dule', 'dulé', 'omundson', 'lawson', 'bernsen'],
    avoidWords: ['logo', 'poster', 'svg', 'psychology', 'psychic'],
  },
];

async function fetchJson(url) {
  const res = await fetch(url, { headers: { 'User-Agent': USER_AGENT } });
  if (!res.ok) throw new Error(`HTTP ${res.status} for ${url}`);
  return res.json();
}

async function downloadFile(url, outPath) {
  const res = await fetch(url, { headers: { 'User-Agent': USER_AGENT } });
  if (!res.ok) throw new Error(`HTTP ${res.status} downloading ${url}`);
  const buf = Buffer.from(await res.arrayBuffer());
  await fs.writeFile(outPath, buf);
  return buf.length;
}

async function fetchThemes() {
  await fs.mkdir(AUDIO_DIR, { recursive: true });
  const results = [];
  for (const spec of THEME_SPECS) {
    let best = null;
    let bestScore = -999;
    const seen = new Set();
    for (const q of spec.queries) {
      const url = `https://itunes.apple.com/search?term=${encodeURIComponent(q)}&media=music&entity=song&limit=12`;
      try {
        const data = await fetchJson(url);
        for (const r of data.results || []) {
          if (!r.previewUrl || seen.has(r.trackId)) continue;
          seen.add(r.trackId);
          const sc = spec.score(r);
          if (sc > bestScore) {
            bestScore = sc;
            best = r;
          }
        }
      } catch (err) {
        console.warn(`[THEME] query failed for ${spec.id} (${q}):`, err.message);
      }
      if (bestScore >= 12) break;
    }
    if (!best) {
      console.error(`[THEME] MISS for ${spec.id}`);
      results.push({ id: spec.id, ok: false });
      continue;
    }
    const outPath = path.join(AUDIO_DIR, `${spec.id}.m4a`);
    const bytes = await downloadFile(best.previewUrl, outPath);
    console.log(
      `[THEME] ${spec.id}: "${best.trackName}" — ${best.artistName} (${best.collectionName || 'Single'}) | score=${bestScore} | ${Math.round(bytes / 1024)} KB`
    );
    results.push({
      id: spec.id,
      ok: bytes > 80_000,
      bytes,
      trackName: best.trackName,
      artistName: best.artistName,
      collectionName: best.collectionName,
      previewUrl: best.previewUrl,
    });
  }
  return results;
}

async function getCommonsImageInfo(titles) {
  if (!titles.length) return [];
  const url =
    `https://commons.wikimedia.org/w/api.php?action=query&format=json&origin=*&prop=imageinfo` +
    `&iiprop=url|size|mime|extmetadata&iiurlwidth=1024&titles=${encodeURIComponent(titles.join('|'))}`;
  const data = await fetchJson(url);
  const pages = Object.values(data.query?.pages || {});
  return pages
    .filter((p) => p.imageinfo?.[0] && !p.missing)
    .map((p) => ({
      title: p.title,
      info: p.imageinfo[0],
    }));
}

async function searchCommonsFiles(query) {
  const url =
    `https://commons.wikimedia.org/w/api.php?action=query&format=json&origin=*&generator=search` +
    `&gsrnamespace=6&gsrlimit=18&gsrsearch=${encodeURIComponent(query)}` +
    `&prop=imageinfo&iiprop=url|size|mime|extmetadata&iiurlwidth=1024`;
  const data = await fetchJson(url);
  return Object.values(data.query?.pages || {})
    .filter((p) => p.imageinfo?.[0])
    .map((p) => ({
      title: p.title,
      info: p.imageinfo[0],
    }));
}

function scorePhoto(item, spec) {
  const info = item.info;
  if (info.mime !== 'image/jpeg') return -999;
  const w = info.width || 0;
  const h = info.height || 0;
  if (w < 600 || h < 380) return -999;
  const ratio = w / h;
  if (ratio < 0.9 || ratio > 2.35) return -50;
  const desc = (info.extmetadata?.ImageDescription?.value || '').replace(/<[^>]+>/g, ' ').toLowerCase();
  const titleLow = item.title.toLowerCase();
  const combined = `${titleLow} ${desc}`;
  for (const bad of spec.avoidWords) {
    if (titleLow.includes(bad)) return -100;
  }
  let s = 0;
  if (spec.mustIncludeAny.some((kw) => combined.includes(kw))) s += 10;
  else return -20;
  if (titleLow.includes('cast') || desc.includes('cast')) s += 8;
  if (titleLow.includes('panel') || desc.includes('panel')) s += 5;
  if (titleLow.includes('comic-con') || titleLow.includes('comic con') || titleLow.includes('paleyfest')) s += 5;
  if (ratio >= 1.25 && ratio <= 1.85) s += 5;
  if (w >= 1000) s += 3;
  // Slightly prefer group photos over solo portraits
  if (combined.includes(' and ') || combined.includes(',')) s += 3;
  if (titleLow.includes('cropped') || titleLow.includes('headshot')) s -= 3;
  return s;
}

async function fetchPhotos() {
  await fs.mkdir(PHOTO_DIR, { recursive: true });
  const manifest = {};
  for (const spec of PHOTO_SPECS) {
    const candidates = new Map();
    if (spec.explicitTitles.length) {
      const explicit = await getCommonsImageInfo(spec.explicitTitles);
      for (const item of explicit) {
        candidates.set(item.title, { item, score: 100 + Math.max(0, scorePhoto(item, spec)) });
      }
    }
    for (const q of spec.searches) {
      try {
        const list = await searchCommonsFiles(q);
        for (const item of list) {
          if (candidates.has(item.title)) continue;
          const sc = scorePhoto(item, spec);
          if (sc >= 5) candidates.set(item.title, { item, score: sc });
        }
      } catch (err) {
        console.warn(`[PHOTO] search failed for ${spec.id} (${q}):`, err.message);
      }
    }
    const sorted = [...candidates.values()].sort((a, b) => b.score - a.score);
    const chosen = [];
    const seenUrls = new Set();
    for (const entry of sorted) {
      if (chosen.length >= 2) break;
      const dlUrl = entry.item.info.thumburl || entry.item.info.url;
      if (!dlUrl || seenUrls.has(dlUrl)) continue;
      seenUrls.add(dlUrl);
      const slot = chosen.length + 1;
      const outPath = path.join(PHOTO_DIR, `${spec.id}_${slot}.jpg`);
      try {
        const bytes = await downloadFile(dlUrl, outPath);
        if (bytes < 15_000) continue;
        const meta = entry.item.info.extmetadata || {};
        const artist = (meta.Artist?.value || 'Wikimedia Commons').replace(/<[^>]+>/g, '').trim().slice(0, 80);
        const license = (meta.LicenseShortName?.value || 'CC').trim();
        const width = entry.item.info.thumbwidth || entry.item.info.width;
        const height = entry.item.info.thumbheight || entry.item.info.height;
        console.log(`[PHOTO] ${spec.id}_${slot}.jpg: ${entry.item.title} (${width}x${height}, ${Math.round(bytes / 1024)} KB, ${license}, score=${entry.score})`);
        chosen.push({
          file: `/memorabilia/${spec.id}_${slot}.jpg`,
          title: entry.item.title.replace(/^File:/, '').replace(/\.[^.]+$/, ''),
          width,
          height,
          artist,
          license,
          bytes,
        });
      } catch (err) {
        console.warn(`[PHOTO] failed download ${entry.item.title}:`, err.message);
      }
    }
    manifest[spec.id] = chosen;
  }
  await fs.writeFile(path.join(PHOTO_DIR, 'manifest.json'), JSON.stringify(manifest, null, 2));
  return manifest;
}

const themes = await fetchThemes();
console.log('---');
const photos = await fetchPhotos();
console.log('---');
console.log(`Themes OK: ${themes.filter((t) => t.ok).length}/7`);
console.log(`Photos OK: ${Object.values(photos).flat().length}/14`);
