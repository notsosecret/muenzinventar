/* Ersetzt die Claude-Anbindung. Ohne Import: erfundene Beispielmünzen im Speicher. Mit Import: die eigene Sammlung in der IndexedDB dieses Browsers.
   Nur mit eigenem API-Schlüssel gehen Fotos und Angaben an die Claude API, sonst wird nichts verschickt. */
{
let key = '';
try {key = localStorage.getItem('muenz-schluessel') || ''} catch {}
window.__ki = !!key;
const ki = () => import(new URL(window.__kijs, document.baseURI));
const METAL = {
  gold: ['#fff3bf', '#e2b13c', '#8a5a0c'],
  silber: ['#ffffff', '#b9bfc6', '#5d646c'],
  bi: ['#fff3bf', '#d8b24a', '#7d5c16'],
};
/* Gezeichnete Münze: Rand, Umschrift, Nennwert */
const coin = (tone, legend, big, small) => {
  const [a, b, c] = METAL[tone], ring = tone === 'bi';
  const beads = Array.from({length: 60}, (_, i) => {
    const w = i * Math.PI / 30;
    return `<circle cx="${(200 + 176 * Math.cos(w)).toFixed(1)}" cy="${(200 + 176 * Math.sin(w)).toFixed(1)}" r="3.4"/>`;
  }).join('');
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400" width="400" height="400"><defs>
<radialGradient id="g" cx=".34" cy=".28" r=".95"><stop offset="0" stop-color="${a}"/><stop offset=".5" stop-color="${b}"/><stop offset="1" stop-color="${c}"/></radialGradient>
<radialGradient id="h" cx=".66" cy=".72" r=".95"><stop offset="0" stop-color="${ring ? '#fff' : a}"/><stop offset=".55" stop-color="${ring ? '#bcc1c7' : b}"/><stop offset="1" stop-color="${ring ? '#6a7178' : c}"/></radialGradient>
<path id="t" d="M200 200m-138 0a138 138 0 1 1 276 0a138 138 0 1 1 -276 0"/></defs>
<rect width="400" height="400" fill="#1d1a20"/><circle cx="200" cy="200" r="190" fill="url(#g)"/><g fill="${c}" opacity=".55">${beads}</g>
<circle cx="200" cy="200" r="112" fill="url(#h)" stroke="${c}" stroke-opacity=".45" stroke-width="2"/>
<g fill="${c}" font-family="Georgia,serif" text-anchor="middle"><text font-size="29" letter-spacing="5"><textPath href="#t" startOffset="25%">${legend}</textPath></text>
<text x="200" y="${small ? 222 : 236}" font-size="${big.length > 3 ? 62 : 104}" font-weight="700">${big}</text>${small ? `<text x="200" y="262" font-size="27" letter-spacing="3">${small}</text>` : ''}</g></svg>`;
  return 'data:image/svg+xml,' + encodeURIComponent(svg);
};
const now = Date.now(), WHY = 'Erfundener Beispielwert für die Demo, keine echte Bewertung.';
const D = [
  ['20 Franken Vreneli', 'Schweiz', '20 Franken', '1935', 'Bern', 'Gold', 6.45, 900, 'vz', 1, 640, 700, coin('gold', 'HELVETIA · 1935', '20', 'FRANKEN')],
  ['Wiener Philharmoniker 1 oz', 'Österreich', '1,50 Euro', '2015', 'Wien', 'Silber', 31.1, 999, 'st', 5, 42, 48, coin('silber', 'ÖSTERREICH · 2015', '1,50', 'EURO')],
  ['Sovereign Georg V.', 'Großbritannien', '1 Pfund', '1912', 'London', 'Gold', 7.99, 917, 'ss', 1, 800, 860, coin('gold', 'BRITANNIA · 1912', '1', 'POUND')],
  ['Morgan-Dollar', 'USA', '1 Dollar', '1881', 'San Francisco (S)', 'Silber', 26.73, 900, 'vz', 2, 45, 80, coin('silber', 'E PLURIBUS · 1881', '1', 'DOLLAR')],
  ['Maria-Theresien-Taler, Nachprägung', 'Österreich', '1 Taler', '1780', 'Wien', 'Silber', 28.07, 833, 'vz', 3, 29, 36, coin('silber', 'M · THERESIA · 1780', '1', 'TALER')],
  ['2 Euro Gedenkmünze', 'Finnland', '2 Euro', '2004', 'Vantaa', 'Kupfer-Nickel, Nickel-Messing', 8.5, null, 'vz', 1, 15, 30, coin('bi', 'SUOMI · 2004', '2', 'EURO')],
  ['Britannia 1 oz', 'Großbritannien', '2 Pfund', '2021', 'Llantrisant', 'Silber', 31.1, 999, 'st', 4, 41, 47, coin('silber', 'BRITANNIA · 2021', '2', 'POUNDS')],
  ['5 Mark Kaiserreich', 'Deutschland', '5 Mark', '1907', 'Berlin (A)', 'Silber', 27.78, 900, 'ss', 1, 38, 60, coin('silber', 'DEUTSCHES REICH · 1907', '5', 'MARK')],
].map(([title, country, denomination, year, mint, metal, weight, fineness, grade, quantity, low, high, pic], i) => ['coins/demo' + i, {
  title, country, denomination, year, mint, metal, weight, fineness, grade, quantity, low, high, why: WHY, sources: [], photos: [pic], thumb: pic, views: {[pic]: pic}, flip: '', from: ['demo' + i],
  melt: fineness ? Math.round(weight * fineness / 1000 * (metal === 'Gold' ? 108 : 1.24) * 100) / 100 : null, web: false, deep: 1, valuedAt: now, createdAt: now - i * 1000,
}]);
const store = new Map(), subs = [], pics = new Map();
let mine = null, broke = null;

/* Speicher im Browser: Münzen und Fotos, dazu wann importiert wurde */
const open = () => new Promise((ok, no) => {
  const q = indexedDB.open('muenzinventar', 1);
  q.onupgradeneeded = () => {for (const n of ['coins', 'photos', 'meta']) q.result.createObjectStore(n)};
  q.onsuccess = () => ok(q.result);
  q.onerror = () => no(q.error);
});
const once = async (names, mode, f) => {
  const base = await open();
  try {
    return await new Promise((ok, no) => {
      const t = base.transaction(names, mode), out = f(t);
      t.oncomplete = () => ok(out?.result);
      t.onerror = t.onabort = () => no(t.error);
    });
  } finally {base.close()}
};
/* Safari verliert manchmal kurz die Verbindung zum Speicher, etwa nach der Dateiauswahl: dann noch einmal versuchen */
const tx = async (names, mode, f) => {
  for (let n = 0; ; n++) try {return await once(names, mode, f)} catch (e) {
    if (n > 2 || !['UnknownError', 'InvalidStateError', 'AbortError'].includes(e?.name)) throw e;
    await new Promise(r => setTimeout(r, 300 * (n + 1)));
  }
};
const all = async name => {
  const keys = await tx(name, 'readonly', t => t.objectStore(name).getAllKeys());
  const vals = await tx(name, 'readonly', t => t.objectStore(name).getAll());
  return keys.map((k, i) => [k, vals[i]]);
};
/* Fotos liegen als Bytes im Speicher, weil Safari Blobs dort nicht zuverlässig hält */
const show = (id, {bytes, type}) => pics.set(id, URL.createObjectURL(new Blob([bytes], {type})));
window.__bild = id => pics.get(id);
/* Große Fotos erst holen, wenn sie gebraucht werden: Alle auf einmal sind für ein Handy zu viel */
window.__bereit = async id => {
  if (!mine || !id || pics.has(id)) return;
  try {const p = await tx('photos', 'readonly', t => t.objectStore('photos').get(id)); if (p && !pics.has(id)) show(id, p)} catch {}
};

/* Die Seite holt Fotos mit fetch. Noch nicht geladene liegen nur im Speicher und werden hier nachgereicht */
const net = window.fetch.bind(window);
if (key) window.fetch = async (u, ...a) => {
  if (typeof u !== 'string' || /^[a-z]+:/i.test(u)) return net(u, ...a);
  await window.__bereit(u);
  return pics.has(u) ? net(pics.get(u), ...a) : net(u, ...a);
};

/* ZIP ohne Kompression lesen, Foto für Foto, damit auch große Dateien auf dem Handy gehen */
const unzip = async file => {
  const view = async (a, b) => new DataView(await file.slice(a, b).arrayBuffer());
  const from = Math.max(0, file.size - 66000), tail = await view(from, file.size);
  let e = tail.byteLength - 22;
  while (e >= 0 && tail.getUint32(e, true) !== 0x06054b50) e--;
  if (e < 0) throw {text: 'Das ist keine Exportdatei. Wähle die ZIP-Datei aus dem Münzinventar bei Claude.'};
  const count = tail.getUint16(e + 10, true), at = tail.getUint32(e + 16, true), dir = await view(at, at + tail.getUint32(e + 12, true));
  const files = new Map();
  for (let i = 0, p = 0; i < count; i++) {
    const n = dir.getUint16(p + 28, true), name = new TextDecoder().decode(new Uint8Array(dir.buffer, p + 46, n));
    files.set(name, {packed: dir.getUint16(p + 10, true), size: dir.getUint32(p + 20, true), off: dir.getUint32(p + 42, true)});
    p += 46 + n + dir.getUint16(p + 30, true) + dir.getUint16(p + 32, true);
  }
  return {files, read: async name => {
    const f = files.get(name);
    if (!f) return null;
    if (f.packed && f.packed !== 8) throw {text: 'Diese ZIP-Datei kann hier nicht gelesen werden.'};
    const h = await view(f.off, f.off + 30), a = f.off + 30 + h.getUint16(26, true) + h.getUint16(28, true), part = file.slice(a, a + f.size);
    return f.packed ? new Response(part.stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer() : part.arrayBuffer();
  }};
};
const web = l => (Array.isArray(l) ? l : []).filter(x => x && /^https?:\/\//.test(x.url));
const IMAGE = /^image\/(jpeg|png|webp|svg\+xml)$/;
const bring = async (file, note) => {
  const z = await unzip(file), names = [...z.files.keys()], main = names.find(n => /(^|\/)muenzen\.json$/.test(n) && !n.startsWith('__MACOSX'));
  if (!main) throw {text: 'In dieser ZIP-Datei ist keine Münzliste. Wähle die Datei aus „Mit Bildern exportieren“.'};
  let data;
  try {data = JSON.parse(new TextDecoder().decode(await z.read(main)))} catch {data = null}
  if (data?.format !== 'muenzinventar' || !Array.isArray(data.coins) || !data.coins.length) throw {text: 'Die Münzliste in dieser Datei ist nicht lesbar.'};
  const root = main.slice(0, -'muenzen.json'.length), list = Object.entries(data.photos || {}), run = crypto.randomUUID() + '/';
  let miss = 0;
  navigator.storage?.persist?.().catch(() => {});
  /* Neue Fotos erst dazulegen, dann alles auf einmal umschalten: Bricht der Import ab, bleibt die alte Sammlung ganz */
  try {
    for (const [i, [id, f]] of list.entries()) {
      note(`Foto ${i + 1} von ${list.length} …`);
      const bytes = await z.read(root + f.file);
      if (bytes) await tx('photos', 'readwrite', t => {t.objectStore('photos').put({bytes, type: IMAGE.test(f.type) ? f.type : 'image/jpeg'}, run + id)}); else miss++;
    }
    const pic = id => id ? run + id : id;
    /* Hier erfasste Münzen bleiben, bis sie bestimmt in der Datei zurückkommen */
    const back = id => data.coins.some(c => c && (c.id === id || Array.isArray(c.from) && c.from.some(f => f === id || String(f).startsWith(id + '-'))));
    /* Nur hier erfasste Münzen in der Datei: Das ist die kleine Datei für Claude. Sie ergänzt, statt die Sammlung zu ersetzen */
    const part = !!mine && data.coins.every(c => c?.here || c?.extra?.length);
    const kept = [...store].map(([k, v]) => [k.slice(6), v]).filter(([id, v]) => (part || v.here) && !back(id));
    /* Zweite Seiten, die Claude noch nicht hat, bleiben am Eintrag */
    const wait = new Map();
    for (const [k, v] of store) {
      const open = (v.extra || []).filter(p => !data.coins.some(c => c?.got?.includes(p) || c?.extra?.includes(p))), to = data.coins.find(c => c && (c.id === k.slice(6) || c.from?.includes?.(k.slice(6))));
      if (open.length && to && !v.here) wait.set(to.id, [...(wait.get(to.id) || []), ...open]);
    }
    const held = new Set([...wait.values(), ...[...store].filter(([k]) => k.startsWith('scans/')).map(([, v]) => v.photos || [])].flat());
    for (const id of kept.flatMap(([, v]) => [v.thumb, ...(v.photos || []), ...(v.labels || []), ...(v.extra || []), ...Object.values(v.views || {})]).filter(Boolean)) held.add(id);
    if (!mine) for (const id of held) {
      const b = await (await fetch(pics.get(id))).blob(), p = {bytes: await b.arrayBuffer(), type: b.type};
      await tx('photos', 'readwrite', t => {t.objectStore('photos').put(p, id)});
    }
    const coins = data.coins.filter(c => c && typeof c === 'object').map(({id, views, ...c}) => [String(id || crypto.randomUUID()), {...c, thumb: pic(c.thumb), photos: (Array.isArray(c.photos) ? c.photos : []).map(pic), ...Object.fromEntries(['labels', 'front', 'back', 'whole', 'extra'].filter(k => Array.isArray(c[k])).map(k => [k, c[k].map(pic)])), ...(Array.isArray(c.pieces) ? {pieces: c.pieces.map(x => ({...x, f: pic(x?.f), b: pic(x?.b)}))} : {}), sources: web(c.sources), prices: web(c.prices)}]);
    /* Zu welchem Foto eine zweite Seite gehört: Die Fotos heißen nach dem Import neu */
    const ids = list.map(([id]) => id), again = old => {const id = ids.find(i => String(old).endsWith(i)); return id && pic(id)};
    for (const [id, c] of coins) {
      const map = Object.fromEntries(Object.entries(c.extraTo || {}).map(([p, to]) => [pic(p), pic(to)]));
      if (wait.has(id)) {
        c.extra = [...(c.extra || []), ...wait.get(id)];
        const before = Object.assign({}, ...[...store.values()].map(v => v.extraTo || {}));
        for (const p of wait.get(id)) {const to = before[p] && again(before[p]); if (to) map[p] = to}
      }
      if (Object.keys(map).length) c.extraTo = map; else delete c.extraTo;
    }
    await tx(['coins', 'photos', 'meta'], 'readwrite', t => {
      t.objectStore('coins').clear();
      for (const [k, v] of [...coins, ...kept]) t.objectStore('coins').put(v, k);
      const p = t.objectStore('photos'), q = p.getAllKeys();
      q.onsuccess = () => {for (const k of q.result) if (!k.startsWith(run) && !held.has(k)) p.delete(k)};
      t.objectStore('meta').put({at: Date.now(), exportedAt: part ? mine.exportedAt : data.exportedAt, miss}, 'import');
    });
    const stay = kept.filter(([, v]) => v.here).length;
    return `Import fertig: ${coins.length === 1 ? 'eine Münze' : coins.length + ' Einträge'} mit ${list.length - miss} Bildern.${stay ? ` ${stay === 1 ? 'Eine hier erfasste Münze ist' : stay + ' hier erfasste Münzen sind'} geblieben.` : ''}`;
  } catch (e) {
    await tx('photos', 'readwrite', t => {const p = t.objectStore('photos'), q = p.getAllKeys(); q.onsuccess = () => {for (const k of q.result) if (k.startsWith(run)) p.delete(k)}}).catch(() => {});
    throw e;
  }
};

/* Ohne Zugang erfasste Münzen und Fotos werden zu Aufträgen für Claude, sobald es einen Schlüssel gibt */
const adopt = async () => {
  const jobs = [], gone = [], change = [], sheaf = new Map();
  for (const [k, c] of store) {
    if (!k.startsWith('coins/')) continue;
    const id = k.slice(6);
    if (c.here && c.title === 'Noch nicht bestimmt' && c.photos?.length) {
      const hint = [c.note, ...[['country', 'Land'], ['denomination', 'Nennwert'], ['year', 'Jahr'], ['mint', 'Prägestätte'], ['metal', 'Metall'], ['grade', 'Erhaltung']].filter(([f]) => c[f]).map(([f, l]) => `${l}: ${c[f]}`), c.quantity > 1 ? 'Stückzahl: ' + c.quantity : ''].filter(Boolean).join('\n').slice(0, 2000);
      const labels = c.labels || [], photos = [...c.photos, ...labels], tags = labels.map((_, i) => c.photos.length + i);
      const pack = c.batch && !c.many && c.photos.length === 1 && hint === (c.note || '') ? c.batch + hint : '', o = sheaf.get(pack);
      if (pack && o && o.photos.length + photos.length <= 40) {
        o.pairs = true;
        o.src ||= o.photos.map(() => o.first);
        o.tags.push(...tags.map(t => t + o.photos.length));
        o.src.push(...photos.map(() => id));
        o.photos.push(...photos);
      } else {
        const j = {first: id, createdAt: c.createdAt || Date.now(), one: !c.many, hint, photos, tags, err: ''};
        jobs.push(j);
        if (pack) sheaf.set(pack, j);
      }
      gone.push(k);
    } else if (!c.here && c.extra?.length) {
      for (const p of c.extra) jobs.push({createdAt: Date.now(), one: true, hint: '', side: id, ...(c.extraTo?.[p] ? {to: c.extraTo[p]} : {}), photos: [p], tags: [], err: ''});
      change.push([k, {...c, extra: []}]);
    }
  }
  if (!jobs.length) return;
  const list = jobs.map(({first, tags, ...j}) => ['scans/' + (first && !j.pairs ? first : crypto.randomUUID()), {...j, ...(tags.length ? {tags} : {})}]);
  await tx(['coins', 'meta'], 'readwrite', t => {
    const s = t.objectStore('coins'), m = t.objectStore('meta');
    for (const k of gone) s.delete(k.slice(6));
    for (const [k, v] of change) s.put(v, k.slice(6));
    for (const [k, v] of list) m.put(v, k);
  });
  for (const k of gone) store.delete(k);
  for (const [k, v] of [...change, ...list]) store.set(k, v);
};

const ready = (async () => {
  try {mine = await tx('meta', 'readonly', t => t.objectStore('meta').get('import')) || null} catch {}
  if (mine) try {
    for (const [id, c] of await all('coins')) store.set('coins/' + id, c);
    for (const [k, v] of await all('meta')) if (String(k).startsWith('scans/')) store.set(k, v);
    if (key) await adopt();
    for (const [k, c] of store) await window.__bereit(k.startsWith('scans/') ? c.photos?.[0] : c.thumb);
  } catch (e) {broke = e} else for (const [k, v] of D) store.set(k, v);
})();

const snap = c => {const docs = [...store].filter(([k]) => k.startsWith(c + '/')).map(([k, v]) => ({id: k.split('/')[1], data: () => ({...v})})); return {docs, empty: !docs.length, metadata: {fromCache: false}}};
const fire = () => subs.forEach(([c, f]) => f(snap(c)));
const keep = (k, v) => {
  if (!mine) return null;
  const coin = k.startsWith('coins/'), name = coin ? 'coins' : 'meta', id = coin ? k.slice(6) : k;
  return tx(name, 'readwrite', t => {const s = t.objectStore(name); v ? s.put(v, id) : s.delete(id)});
};
/* Ein Auftrag läuft nur in einem Fenster. Die Sperre endet mit dem Schließen der Seite */
const locks = new Set();
const lock = async k => {
  if (locks.has(k)) return true;
  if (!await tx('meta', 'readonly', t => t.objectStore('meta').get(k))) {store.delete(k); return false}
  const got = !navigator.locks || await new Promise(ok => navigator.locks.request('muenz-' + k, {ifAvailable: true}, l => {ok(!!l); return l ? new Promise(() => {}) : null}).catch(() => ok(true)));
  if (got) locks.add(k);
  return got;
};
const db = {
  collection: c => ({onSnapshot(f) {subs.push([c, f]); setTimeout(() => f(snap(c)))}}),
  doc: k => ({
    set: async d => {const v = k.startsWith('coins/') && !store.has(k) ? {...d, here: true} : {...d}; await keep(k, v); store.set(k, v); fire()},
    update: async d => {const v = {...store.get(k), ...d}; await keep(k, v); store.set(k, v); fire()},
    delete: async () => {await keep(k, null); store.delete(k); fire()},
    acquire: async () => ({acquired: key ? await lock(k) : false}),
  }),
};
const assets = {
  upload: async b => {
    const id = crypto.randomUUID(), p = {bytes: await b.arrayBuffer(), type: b.type};
    if (mine) try {await tx('photos', 'readwrite', t => {t.objectStore('photos').put(p, id)})} catch (e) {throw e?.name === 'QuotaExceededError' ? {code: 'quota_exceeded'} : e}
    show(id, p);
    return {id};
  },
  delete: async id => {if (mine) await tx('photos', 'readwrite', t => {t.objectStore('photos').delete(id)})},
};
const downloads = {save: async ({filename, data}) => {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(data instanceof Blob ? data : new Blob([data], {type: 'text/csv'}));
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 60000);
}};
/* Geschätzte Kosten seit dem Einrichten, nur zur Anzeige */
const cost = add => {
  let c = 0;
  try {c = +localStorage.getItem('muenz-kosten') || 0; if (add) localStorage.setItem('muenz-kosten', c += add)} catch {}
  return c;
};
let ai = null;
const sample = async () => {if (!key || !mine) return null; ai ||= (await ki()).connect(key, x => {cost(x); window.__kosten?.()}); return ai};
window.claude = {use: async n => {await ready; return n === 'sample' ? sample() : ({db, assets, downloads})[n] ?? null}};

/* Kasten oben auf der Seite: Import, Hinweis zum Speicherort, Entfernen. Der Import geht sofort, auch wenn die Sammlung noch lädt oder nicht lesbar ist */
addEventListener('DOMContentLoaded', async () => {
  const $ = i => document.getElementById(i), day = t => new Date(t).toLocaleDateString('de-DE');
  const say = t => {$('imnote').textContent = t};
  const why = e => ({
    QuotaExceededError: 'Im Browser ist nicht genug Speicherplatz frei.',
    NotReadableError: 'Die Datei konnte nicht gelesen werden. Liegt sie in iCloud, öffne erst die App „Dateien“ und lade sie dort herunter.',
    NotFoundError: 'Die Datei wurde nicht gefunden. Liegt sie in iCloud, öffne erst die App „Dateien“ und lade sie dort herunter.',
  })[e?.name] || `Der Import hat nicht geklappt. Fehler: ${[e?.name, e?.message].filter(Boolean).join(', ') || 'unbekannt'}.`;
  let warned = false;
  /* Mit Claude-Zugang wächst die Sammlung hier weiter: vor dem Ersetzen einmal nachfragen */
  const pick = () => {
    if (key && !warned && [...store.keys()].some(k => k.startsWith('coins/'))) {
      warned = true;
      look();
      return say('Der Import ersetzt die Sammlung auf dieser Seite, auch Werte und Änderungen von hier. Nur hier neu erfasste Münzen bleiben. Sichere sie vorher mit „Mit Bildern exportieren“. Zum Importieren noch einmal tippen.');
    }
    $('imfile').click();
  };
  const busy = on => {for (const i of ['impick', 'imdel', 'imtop']) $(i).disabled = on; if (!on) $('imtop').textContent = 'Importieren'};
  const look = () => {$('imbox').hidden = false; $('imbox').scrollIntoView({block: 'nearest'})};
  $('impick').onclick = $('imtop').onclick = pick;
  $('imfile').onchange = async e => {
    const f = e.target.files[0];
    if (!f) return;
    busy(true);
    look();
    say('Datei wird gelesen …');
    try {
      await ready;
      const done = await bring(f, t => {say(t); $('imtop').textContent = t});
      try {localStorage.removeItem('muenz-box-eigene'); sessionStorage.setItem('muenz-import', done)} catch {}
      location.reload();
    } catch (x) {
      say(`${x?.text || why(x)} An deiner Sammlung wurde nichts geändert.`);
      e.target.value = '';
      busy(false);
      look();
    }
  };
  await ready;
  /* Claude-Zugang: eigener API-Schlüssel, bleibt in diesem Browser */
  const access = document.createElement('button'), usd = () => cost().toLocaleString('de-DE', {minimumFractionDigits: 2, maximumFractionDigits: 2});
  const kiDraw = () => {
    $('kitext').textContent = key ? `Claude ist eingerichtet: Neue Fotos werden hier bestimmt und bewertet. Dafür gehen Fotos und Angaben der Münzen an Anthropic. Kosten bisher geschätzt ${usd()} US-Dollar, genau stehen sie in der Claude Console.` : 'Mit einem eigenen API-Schlüssel bestimmt und bewertet Claude deine Münzen direkt auf dieser Seite, ohne Datei. Das wird nach Verbrauch abgerechnet und ist nicht im Claude-Abo enthalten. Der Schlüssel bleibt in diesem Browser und geht nur an Anthropic, zusammen mit Fotos und Angaben der Münzen.';
    $('kineu').hidden = $('kigo').hidden = !!key;
    $('kidel').hidden = !key;
  };
  window.__kosten = kiDraw;
  kiDraw();
  access.type = 'button';
  access.id = 'kishow';
  access.textContent = key ? 'Claude-Zugang und Kosten' : 'Claude-Zugang einrichten';
  access.onclick = () => {$('kibox').hidden = false; $('kibox').scrollIntoView({block: 'center'})};
  document.querySelector('footer').append(access);
  let kiShut = false;
  try {kiShut = localStorage.getItem('muenz-box-ki') === '1'} catch {}
  $('kibox').hidden = !!key || !mine || kiShut;
  $('kix').onclick = () => {$('kibox').hidden = true; try {localStorage.setItem('muenz-box-ki', '1')} catch {}};
  $('kibox').onsubmit = async e => {
    e.preventDefault();
    const k = $('kikey').value.trim(), tell = t => {$('kimsg').textContent = t};
    if (!/^sk-ant-[\w-]{20,}$/.test(k)) return tell('Das ist kein vollständiger API-Schlüssel. Er beginnt mit „sk-ant-“.');
    $('kigo').disabled = true;
    tell('Schlüssel wird geprüft …');
    try {
      const bad = await (await ki()).check(k);
      if (bad) throw bad;
      if (!mine) await tx('meta', 'readwrite', t => {t.objectStore('meta').put({at: Date.now(), own: true}, 'import')});
      localStorage.setItem('muenz-schluessel', k);
      navigator.storage?.persist?.().catch(() => {});
      location.reload();
    } catch (x) {
      $('kigo').disabled = false;
      tell(x?.code === 'not_granted' ? 'Anthropic nimmt diesen Schlüssel nicht an. Kopiere ihn noch einmal vollständig.' : x?.code ? 'Der Schlüssel konnte gerade nicht geprüft werden. Prüfe deine Verbindung und versuch es noch einmal.' : 'Der Schlüssel konnte in diesem Browser nicht gespeichert werden. Im privaten Modus geht das nicht.');
    }
  };
  $('kidel').onclick = () => {try {localStorage.removeItem('muenz-schluessel')} catch {} location.reload()};
  if (key) $('kinote').textContent = 'Du kannst auch viele Fotos auf einmal wählen. Bestimmung und Wertsuche gehen über deinen Claude-Zugang und kosten Guthaben.';
  if (mine) {
    $('imtext').textContent = `${mine.own ? 'Deine Sammlung' : `Deine importierte Sammlung${mine.exportedAt ? `, Stand ${day(mine.exportedAt)}` : ''}`}. Sie liegt nur in diesem Browser auf diesem Gerät. Sichere sie ab und zu mit „Mit Bildern exportieren“: Safari kann Daten löschen, wenn du die Seite länger als sieben Tage nicht öffnest.${key ? '' : ' Neue Münzen kannst du hier fotografieren. Bestimmen und bewerten kann sie nur Claude.'}`;
    $('impick').textContent = 'Neue Datei importieren';
    $('imdel').hidden = false;
  }
  /* Geschlossen bleibt geschlossen, auch nach dem Neuladen. Der Knopf unten auf der Seite öffnet den Kasten wieder */
  const boxKey = mine ? 'muenz-box-eigene' : 'muenz-box-demo', show = document.createElement('button');
  const shut = on => {$('imbox').hidden = on; show.hidden = !on; try {on ? localStorage.setItem(boxKey, '1') : localStorage.removeItem(boxKey)} catch {}};
  show.type = 'button';
  show.id = 'imshow';
  show.textContent = mine ? 'Import und Speicherort' : 'Eigene Sammlung importieren';
  show.onclick = () => {shut(false); $('imbox').scrollIntoView({block: 'center'}); $('impick').focus({preventScroll: true})};
  document.querySelector('footer').append(show);
  let closed = false, news = '';
  try {closed = localStorage.getItem(boxKey) === '1'; news = sessionStorage.getItem('muenz-import') || ''; sessionStorage.removeItem('muenz-import')} catch {}
  if (!$('imtop').disabled) {
    shut(closed);
    if (broke) {look(); say(`Die gespeicherte Sammlung konnte nicht gelesen werden (${broke.name || 'Fehler'}). Lade die Seite neu oder importiere deine Exportdatei noch einmal.`)}
    else if (news) {look(); say(news + (mine?.miss ? ` ${mine.miss} Fotos fehlten in der Datei.` : ''))}
  }
  $('imx').onclick = () => shut(true);
  let sure = false;
  $('imdel').onclick = async () => {
    if (!sure) {sure = true; $('imdel').textContent = 'Wirklich aus diesem Browser entfernen?'; return}
    await tx(['coins', 'photos', 'meta'], 'readwrite', t => {for (const n of ['coins', 'photos', 'meta']) t.objectStore(n).clear()});
    location.reload();
  };
});
}
