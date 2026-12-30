// 页面逻辑：搜索、歌曲页、艺人页、外部链接。数据在 songs.js、artists.js、similar/，都由 build_web.py 生成。
{
  // 首页的示例：Slowdive、my bloody valentine、Mazzy Star、羊文学
  const SAMPLES = ['song-80448dd90fa0bd54a1', 'song-b1a75770d5780f681b', 'song-mb-e8c153dc2068ca84', 'song-mb-a893cc6dcf93d54b'];
  const $ = id => document.getElementById(id);
  const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
  const { t, tag } = I18N;
  const country = (code, locale = I18N.locale) => new Intl.DisplayNames([locale], { type: 'region' }).of(code);
  const q = $('q'), hits = $('hits'), fresh = $('fresh');
  const main = document.querySelector('main');

  const fail = (text, retry) => {
    $('msg').hidden = false; $('list').innerHTML = '';
    $('msg').innerHTML = `<p>${esc(text)}</p><button type="button">${t('retry')}</button>`;
    $('msg').querySelector('button').onclick = retry;
  };

  if ([typeof LIBRARY, typeof ATLAS, typeof WORLD, typeof RELIEF, typeof createSearch, typeof createView, typeof createMap, typeof createGlobe].includes('undefined')) {
    $('now').hidden = main.hidden = false; $('song').hidden = $('map').hidden = true;
    $('title').textContent = t('noData');
    fail(t('needFiles'), () => location.reload());
  } else {
    const { songs, credits, releases, shards } = LIBRARY, { artists, regions, tracks, places } = ATLAS;
    places.forEach(p => { p.bands = []; });
    artists.forEach((a, i) => { if (a.place >= 0) places[a.place].bands.push(i); });
    places.forEach(p => p.bands.sort((x, y) => artists[y].heard - artists[x].heard));
    const songNo = new Map(songs.map((s, i) => [s[0], i])), artistNo = new Map(artists.map((a, i) => [a.id, i]));
    const search = createSearch(songs, credits), searchArtists = createArtistSearch(artists);
    const by = s => credits[s[2]][0], names = s => by(s).map(i => artists[i].name).join(' / ');
    const langOf = i => artists[i].lang ? ` lang="${artists[i].lang}"` : '', lang = s => langOf(by(s)[0]);
    const kind = s => s[6] ? t('brackets', t('version')[s[6]]) : '';
    const detail = s => [bare(releases[s[3]][0]), s[4] || t('noYear'), s[5]].filter(Boolean).join(' · ');
    const band = i => `<a href="#${artists[i].id}"${langOf(i)}>${esc(artists[i].name)}</a>`;
    // 地点：[中文, 英文, 日文] 里取当前语言；只知道国家或州省的加注
    const city = p => p.name[I18N.LANGS.indexOf(I18N.lang)], rough = p => p.level !== 'city';
    const placeName = i => { const p = places[i]; return (p.level === 'country' ? country(p.iso) : city(p)) + (rough(p) ? t('rough') : ''); };
    const place = a => a.place >= 0 && a.country ? t('place', country(a.country), places[a.place].level === 'country' || city(places[a.place]) === country(a.country) ? '' : city(places[a.place])) : a.country ? t('place', country(a.country), a.city === country(a.country, 'en') ? '' : a.city) : a.city;
    // 英文界面里，名字不含拉丁字母的乐队附上罗马字或英文名：きのこ帝国 -> Kinoko Teikoku
    const latin = a => {
      if (I18N.lang !== 'en' || /[a-z]/i.test(a.name)) return '';
      const score = k => 2 * /\s/.test(k) + /[A-Z]/.test(k) - /^\W+$/.test(k) * 9;
      return a.keys.split('\n').filter(k => /^[\x20-\x7e\u00c0-\u024f]+$/.test(k)).sort((x, y) => score(y) - score(x) || x.length - y.length)[0] || '';
    };
    const heard = a => a.heard ? t('heard', a.heard) : t('unheard');     // 决定地图上点的大小；0 表示没查到，不是没人听
    const about = (a, tags = 9) => [latin(a), place(a), a.formed && t('formed', a.formed), t('list', a.tags.slice(0, tags).map(tag))].filter(Boolean).join(' · ');

    // ── 外部平台：有登记的直达页就直达，否则打开那个平台的搜索 ──
    const SERVICES = [
      ['apple', 'Apple Music', (t) => `https://music.apple.com/search?term=${t}`],
      ['youtube', 'YouTube Music', (t) => `https://music.youtube.com/search?q=${t}`],
      ['bandcamp', 'Bandcamp', (t, what) => `https://bandcamp.com/search?q=${t}&item_type=${{ song: 't', album: 'a', artist: 'b' }[what]}`],
    ];
    const OUT = '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 17 17 7M9 7h8v8"/></svg>';
    const FIND = '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6"/><path d="m15 15 5 5"/></svg>';
    // 去掉“(2021 Domino digital edition)”这类版次说明：显示更清爽，搜索也不会落空
    const bare = t => t.replace(/\s*[([（［][^()[\]（）［］]*(?:re-?master|re-?issue|edition|digital|deluxe|expanded|anniversary|apple music|\blp\b|premiere|version|\bver\b)[^()[\]（）［］]*[)\]）］]/gi, '').trim() || t;
    const links = (what, words, direct, title = '') => `<div class="go">${title && `<span>${title}</span>`}${SERVICES.map(([key, name, find]) => {
      const to = direct && direct[key];
      return `<a href="${esc(to || find(encodeURIComponent(words), what))}" target="_blank" rel="noopener"${to ? ' class="direct"' : ''} title="${esc(t(to ? 'open' : 'find', words))}"><span>${name.replace(' Music', '<span class="m"> Music</span>')}</span>${to ? OUT : FIND}</a>`;
    }).join('')}</div>`;
    const appleSong = s => { const m = /^(?:(\w\w):)?(\d+)\.(\d+)$/.exec(s[10]); return m && { apple: `https://music.apple.com/${m[1] || 'us'}/album/${m[2]}?i=${m[3]}` }; };
    const songLinks = (s, title) => links('song', `${names(s)} ${bare(s[1])}`, appleSong(s), title);
    const albumLinks = (r, who, title) => links('album', `${who} ${bare(releases[r][0])}`, releases[r][3], title);

    const map = createMap({
      box: $('map'), canvas: $('sky'), tip: $('tip'), legend: $('key'), artists, regions, regionName: I18N.region,
      describe: i => [artists[i].name, about(artists[i], 3), heard(artists[i]).replace(/<[^>]+>/g, '')],
      onPick: i => { widen(false); go(artists[i].id); }
    });

    // ── 世界地图页 ──
    const placeNo = new Map(places.map((p, i) => ['place-' + p.id, i]));
    const globe = createGlobe({
      box: $('globeBox'), canvas: $('globe'), tip: $('gtip'), legend: $('gkey'), world: WORLD, relief: RELIEF, places, name: placeName,
      describe: (list, title) => {
        const all = list.flatMap(i => places[i].bands), few = all.slice(0, 6).map(i => artists[i].name).join('、');
        return [`${title} · ${t('bands', all.length)}`, few + (all.length > 6 ? ' ' + t('more', all.length) : '')];
      },
      onPick: list => { widen(false); list.length === 1 ? go('place-' + places[list[0]].id) : go('world', { places: list.map(i => places[i].id) }); }
    });
    const local = i => { const a = artists[i];
      return `<li><a href="#${a.id}"${langOf(i)}>${esc(a.name)}</a><small>${esc([t('basis')[a.basis], a.formed && t('formed', a.formed), t('list', a.tags.slice(0, 3).map(tag))].filter(Boolean).join(' · '))}</small></li>`; };
    const SITE_TITLE = 'The Shoegaze Map';
    const setTitle = name => { document.title = name ? `${name} - ${SITE_TITLE}` : SITE_TITLE; };
    // list：选中的地点；空的就按国家列出所有城市
    const showWorld = list => {
      const known = places.reduce((n, p) => n + p.bands.length, 0), exact = places.reduce((n, p) => n + (rough(p) ? 0 : p.bands.length), 0);
      $('where').textContent = !list.length ? t('navWorld') : list.length === 1 ? placeName(list[0]) : `${placeName(list[0])} +${list.length - 1}`;
      setTitle($('where').textContent);
      $('whereNote').innerHTML = !list.length ? t('worldNote', known, exact, artists.length - known)
        : `${t('bands', list.reduce((n, i) => n + places[i].bands.length, 0))} · <a href="#world" data-to="world">${t('all')}</a>`;
      const town = i => `<a href="#place-${places[i].id}" data-p="${i}"${rough(places[i]) ? ' class="rough"' : ''}>${esc(placeName(i))}${places[i].bands.length > 1 ? ` <b>${places[i].bands.length}</b>` : ''}</a>`;
      if (list.length) {
        $('places').innerHTML = list.map(i => `<div class="land">${list.length > 1 ? `<h3>${esc(placeName(i))} <span>${places[i].bands.length}</span></h3>` : ''}<ul class="locals">${places[i].bands.map(local).join('')}</ul></div>`).join('');
      } else {
        const lands = new Map();
        places.forEach((p, i) => { if (p.bands.length) lands.set(p.iso, [...(lands.get(p.iso) || []), i]); });
        const count = l => l.reduce((n, i) => n + places[i].bands.length, 0);
        $('places').innerHTML = [...lands].sort((a, b) => count(b[1]) - count(a[1])).map(([iso, l]) => `<div class="land"><h3>${esc(country(iso))} <span>${count(l)}</span></h3>
          <div class="towns">${l.sort((a, b) => rough(places[a]) - rough(places[b]) || places[b].bands.length - places[a].bands.length).map(town).join('')}</div></div>`).join('');
      }
      globe.show(list);
    };

    // ── 搜索 ──
    let found = [], active = 0;
    const options = () => [...hits.querySelectorAll('[role=option]')];
    const close = () => { hits.hidden = true; q.setAttribute('aria-expanded', 'false'); q.removeAttribute('aria-activedescendant'); };
    const mark = i => {
      active = i;
      options().forEach((el, k) => { el.setAttribute('aria-selected', k === i); if (k === i) { el.scrollIntoView({ block: 'nearest' }); q.setAttribute('aria-activedescendant', el.id); } });
    };
    const suggest = () => {
      if (!q.value.trim()) return close();
      const people = searchArtists(q.value), list = search(q.value);
      found = [...people.map(p => artists[p.artist].id), ...list.map(n => songs[n][0])];
      const bands = people.map((p, i) => `<div id="hit${i}" role="option" data-i="${i}"${langOf(p.artist)}>${esc(artists[p.artist].name)}</div>`).join('');
      hits.innerHTML = (bands && `<div class="bands">${bands}</div>`) + list.map((n, k) => { const s = songs[n], i = k + people.length;
        return `<div id="hit${i}" role="option" data-i="${i}"><b${lang(s)}>${esc(s[1])}</b>${kind(s)}<small${lang(s)}>${esc(names(s))} · ${esc(detail(s))}</small></div>`;
      }).join('') || `<div class="none">${t('none', artists.length, songs.length)}</div>`;
      hits.hidden = false; hits.scrollTop = 0; q.setAttribute('aria-expanded', 'true');
      if (!found.length) return;
      // 默认选第一首歌；输入的就是乐队名、或者像乐队名而没有同名的歌时，选乐队
      const typed = fold(q.value), first = people[0], title = list.length && fold(songs[list[0]][1]);
      const wantsBand = first && (fold(artists[first.artist].name) === typed || first.likely && title !== typed);
      mark(wantsBand || !list.length ? 0 : people.length);
    };
    const pick = i => { if (i in found) { close(); q.blur(); go(found[i]); } };
    q.addEventListener('input', suggest);
    q.addEventListener('focus', () => { q.select(); suggest(); });
    q.addEventListener('blur', close);
    q.addEventListener('keydown', e => {
      if (e.isComposing || e.keyCode === 229) return;          // 输入法选字时的回车不算
      const step = { ArrowDown: 1, ArrowUp: -1 }[e.key];
      if (step && hits.hidden) { e.preventDefault(); suggest(); }
      else if (step && found.length) { e.preventDefault(); mark((active + step + found.length) % found.length); }
      else if (e.key === 'Enter' && !hits.hidden) { e.preventDefault(); pick(active); }
      else if (e.key === 'Escape') close();
    });
    hits.addEventListener('mousedown', e => e.preventDefault());   // 点选时不让输入框先失焦
    hits.addEventListener('mousemove', e => { const el = e.target.closest('[data-i]'); if (el && +el.dataset.i !== active) mark(+el.dataset.i); });
    hits.addEventListener('click', e => { const el = e.target.closest('[data-i]'); if (el) pick(+el.dataset.i); });

    // ── 歌曲页 ──
    let current;                                                // 歌曲或艺人的 ID；首页是空字符串
    const waiting = {};
    const load = k => SIMILAR[k] ? Promise.resolve(SIMILAR[k]) : waiting[k] ??= new Promise((ok, no) => {
      const el = document.createElement('script');
      el.src = `similar/${String(k).padStart(3, '0')}.js`;
      el.onload = () => ok(SIMILAR[k]);
      el.onerror = () => { delete waiting[k]; el.remove(); no(); };
      document.head.append(el);
    });
    const list = async () => {
      const id = current, n = songNo.get(id);
      if (n === undefined) return;
      let data;
      try { data = await load(n % shards); }
      catch { if (id === current) fail(t('noList'), list); return; }
      if (id !== current) return;                              // 等待时又选了别的歌
      const flat = data.rows[n][+fresh.checked], rows = [], others = [];
      for (let i = 0; i < flat.length; i += 3) {
        const s = songs[flat[i]], v = flat[i + 1];
        others.push(...by(s));
        rows.push(`<li data-a="${by(s)[0]}"><div class="pt" style="--w:${v}%">${v}<i></i></div><div>
          <a class="t" href="#${s[0]}"${lang(s)}>${esc(s[1])}${kind(s)}</a>
          <small>${by(s).map(band).join(' / ')} · <span${lang(s)}>${esc(detail(s))}</span></small>
          <small class="why">${esc(I18N.reason(data.reasons[flat[i + 2]]))}</small>${songLinks(s)}</div></li>`);
      }
      $('msg').hidden = true;
      $('list').innerHTML = rows.join('');
      map.focus(by(songs[n])[0], [...new Set(others)]);
    };
    const showSong = n => {
      const s = songs[n], who = by(s)[0];
      $('title').textContent = s[1] + kind(s);
      $('title').lang = artists[who].lang;
      $('meta').innerHTML = `${by(s).map(band).join(' / ')} · <a href="#${artists[who].id}?album=${s[3]}" data-album="${s[3]}"${lang(s)}>${esc(bare(releases[s[3]][0]))}</a> · ${[s[4] || t('noYear'), s[5]].filter(Boolean).join(' · ')}`;
      $('heard').hidden = true;
      $('note').hidden = !!s[7];
      $('note').textContent = t('note');
      $('links').innerHTML = songLinks(s, t('song')) + albumLinks(s[3], names(s), t('album'));
      $('song').hidden = false; $('band').hidden = true;
      list();
    };

    // ── 首页 ──
    const showHome = () => {
      $('nSongs').textContent = songs.length.toLocaleString('en'); $('nBands').textContent = artists.length;
      $('nPlaces').textContent = places.filter(p => p.bands.length && !rough(p)).length;
      $('nDirect').textContent = songs.filter(s => s[10]).length.toLocaleString('en');
      $('samples').innerHTML = SAMPLES.filter(id => songNo.has(id)).map(id => { const s = songs[songNo.get(id)]; return `<a href="#${id}"${lang(s)}>${esc(s[1])}<span class="who"> – ${esc(names(s))}</span></a>`; }).join('');
      map.focus(-1, []);
    };

    // ── 艺人页 ──
    const showArtist = i => {
      const a = artists[i], total = new Set(a.albums.flatMap(r => tracks[r])).size;
      $('msg').hidden = true; $('song').hidden = true; $('band').hidden = false; $('note').hidden = true;
      $('title').textContent = a.name; $('title').lang = a.lang;
      $('meta').innerHTML = esc(about(a)) + (a.place >= 0 ? ` · <a href="#place-${places[a.place].id}">${t('navWorld')}</a>` : '');
      $('heard').hidden = false; $('heard').innerHTML = heard(a);
      $('links').innerHTML = links('artist', a.name, a.links, t('artist'));
      $('near').innerHTML = a.near.map(band).join('');
      $('count').textContent = t('count', a.albums.length, total);
      const plain = a.albums.map(r => bare(releases[r][0]));
      $('albums').innerHTML = a.albums.map((r, k) => { const [title, year, type] = releases[r];
        const twice = plain.indexOf(plain[k]) !== plain.lastIndexOf(plain[k]);       // 同名的两个版本，保留版次说明好区分
        return `<li id="r${r}"><h4${langOf(i)}>${esc(twice ? title : plain[k])} <span>${[year || t('noYear'), t('kind')[type]].filter(Boolean).join(' · ')}</span></h4>${albumLinks(r, a.name)}
          <p${langOf(i)}>${tracks[r].map(n => `<a href="#${songs[n][0]}">${esc(songs[n][1])}${kind(songs[n])}</a>`).join('')}</p></li>`;
      }).join('');
      map.focus(i, a.near);
    };

    const FILTERS = new Set(['shoegaze', 'dream_pop', 'other']);
    const CHECK = '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg>';
    let currentPlaces = [], currentAlbum = '', activeFilter = '';
    let navTrail = [], navIndex = -1, toastTimer = 0;
    const sameList = (a, b) => a.length === b.length && a.every((v, i) => v === b[i]);
    const parseHash = (raw = location.hash) => {
      const body = raw.startsWith('#') ? raw.slice(1) : raw;
      const qIdx = body.indexOf('?');
      const rawId = qIdx < 0 ? body : body.slice(0, qIdx);
      const params = new URLSearchParams(qIdx < 0 ? '' : body.slice(qIdx + 1));
      const id = songNo.has(rawId) || artistNo.has(rawId) || placeNo.has(rawId) || rawId === 'world' ? rawId : '';
      const isWorld = id === 'world' || placeNo.has(id);
      const rawFilter = params.get('filter') || '';
      const filter = !isWorld && FILTERS.has(rawFilter) ? rawFilter : '';
      const rawAlbum = params.get('album');
      const album = artistNo.has(id) && rawAlbum !== null && /^\d+$/.test(rawAlbum) && artists[artistNo.get(id)].albums.includes(+rawAlbum) ? rawAlbum : '';
      const placeIds = [];
      if (id === 'world' && params.get('places')) {
        const seen = new Set();
        for (const pid of params.get('places').split(',')) {
          const idx = placeNo.get('place-' + pid.trim());
          if (idx !== undefined && !seen.has(idx)) { seen.add(idx); placeIds.push(idx); }
        }
      }
      return { id, album, places: placeIds, filter };
    };
    const buildHash = ({ id = '', album = '', places: placeIds = [], filter = '' }) => {
      const params = new URLSearchParams();
      if (id === 'world' && placeIds.length) params.set('places', placeIds.map(p => typeof p === 'number' ? places[p].id : p).join(','));
      if (artistNo.has(id) && album !== '' && album !== undefined && album !== null) params.set('album', String(album));
      if (!(id === 'world' || placeNo.has(id)) && FILTERS.has(filter)) params.set('filter', filter);
      const qs = params.toString();
      return qs ? `${id}?${qs}` : id;
    };
    const applyFilter = (next, whole = false) => {
      activeFilter = FILTERS.has(next) ? next : '';
      $('key').querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', String(x.dataset.f === activeFilter)));
      map.filter(activeFilter);
      if (whole && activeFilter) map.whole();
    };
    const labelFor = entry => {
      if (!entry.id) return t('navSound');
      if (entry.id === 'world') return !entry.places.length ? t('navWorld') : entry.places.length === 1 ? placeName(entry.places[0]) : `${placeName(entry.places[0])} +${entry.places.length - 1}`;
      if (placeNo.has(entry.id)) return placeName(placeNo.get(entry.id));
      if (artistNo.has(entry.id)) return artists[artistNo.get(entry.id)].name;
      if (songNo.has(entry.id)) { const s = songs[songNo.get(entry.id)]; return s[1] + kind(s); }
      return t('navSound');
    };
    const renderCrumb = () => {
      const trail = navIndex >= 0 ? navTrail.slice(0, navIndex + 1) : [];
      const shown = trail.length > 3 ? [trail[0], ...trail.slice(-2)] : trail;
      const html = shown.map((item, idx) => {
        const text = esc(labelFor(item));
        if (idx === shown.length - 1) return `<span aria-current="page">${text}</span>`;
        return `<a href="#${esc(item.hash)}">${text}</a><span class="slash" aria-hidden="true">/</span>`;
      }).join('');
      $('nowCrumb').innerHTML = html;
      $('earthCrumb').innerHTML = html;
    };
    const updateTrail = (hash, id, placeList) => {
      const entry = { hash, id, places: [...placeList], visited: true };
      if (!id) {
        navTrail = [entry];
        navIndex = 0;
      } else if (navIndex > 0 && navTrail[navIndex - 1].hash === hash) {
        navIndex--;
        navTrail[navIndex].visited = true;
      } else if (navIndex >= 0 && navIndex + 1 < navTrail.length && navTrail[navIndex + 1].hash === hash) {
        navIndex++;
        navTrail[navIndex].visited = true;
      } else if (navIndex >= 0 && navTrail[navIndex].hash === hash) {
        navTrail[navIndex].places = [...placeList];
      } else {
        navTrail = navTrail.slice(0, navIndex + 1);
        if (!navTrail.length) {
          const isPlace = placeNo.has(id) || (id === 'world' && placeList.length);
          navTrail.push(isPlace ? { hash: 'world', id: 'world', places: [], visited: false } : { hash: '', id: '', places: [], visited: false });
        }
        navTrail.push(entry);
        navIndex = navTrail.length - 1;
      }
    };
    const render = () => {
      const world = current === 'world' || placeNo.has(current);
      document.body.classList.toggle('home', !current); document.body.classList.toggle('world', world);
      $('now').hidden = main.hidden = !current || world; $('map').hidden = world; $('earth').hidden = !world;
      world ? $('toWorld').setAttribute('aria-current', 'page') : $('toWorld').removeAttribute('aria-current');
      if (world) {
        showWorld(placeNo.has(current) ? [placeNo.get(current)] : currentPlaces);
      } else if (!current) {
        showHome();
        setTitle('');
      } else if (artistNo.has(current)) {
        showArtist(artistNo.get(current));
        setTitle($('title').textContent);
      } else {
        showSong(songNo.get(current));
        setTitle($('title').textContent);
      }
      renderCrumb();
    };
    const go = (id, opts = {}) => {
      const isWorld = id === 'world' || placeNo.has(id);
      const album = typeof opts === 'string' || typeof opts === 'number' ? opts : opts.album;
      const nextHash = buildHash({
        id,
        album,
        places: opts.places || [],
        filter: isWorld ? '' : (opts.filter !== undefined ? opts.filter : activeFilter)
      });
      q.value = '';
      const targetHash = nextHash ? `#${nextHash}` : '';
      if (location.hash === targetHash || (!nextHash && !location.hash)) route(false);
      else location.hash = nextHash;
    };
    const route = (isInit = false) => {
      const parsed = parseHash(location.hash);
      const normHash = buildHash(parsed);
      const changed = parsed.id !== current || !sameList(parsed.places, currentPlaces);
      current = parsed.id;
      currentPlaces = parsed.places;
      currentAlbum = parsed.album;
      applyFilter(parsed.filter);
      updateTrail(normHash, current, currentPlaces);
      if (changed) render(); else renderCrumb();
      document.querySelectorAll('#albums .mark').forEach(el => el.classList.remove('mark'));
      const target = currentAlbum && $(`r${currentAlbum}`);
      if (target) { target.classList.add('mark'); target.scrollIntoView(); }
      else if (!isInit) scrollTo(0, 0);
      if (current) $($('earth').hidden ? 'title' : 'where').focus({ preventScroll: true });
    };
    addEventListener('hashchange', () => route(false));
    document.addEventListener('click', e => {
      const a = e.target.closest('a[href^="#"]');
      if (!a || e.metaKey || e.ctrlKey || e.shiftKey) return;
      e.preventDefault();
      const to = a.dataset.to;                                 // 首页的三块说明：去搜索框、去地图、打开一首示例
      if (to === 'q') q.focus();
      else if (to === 'world') go('world');
      else if (to === 'map') { if (current) go(''); $('map').scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' }); }
      else if (to) go(SAMPLES[0]);
      else {
        const parsed = parseHash(a.hash);
        go(parsed.id, { album: a.dataset.album ?? parsed.album, places: parsed.places, filter: a.hash.includes('filter=') ? parsed.filter : undefined });
      }
    });
    const goBack = () => {
      if (navIndex > 0 && navTrail[navIndex - 1].visited) { history.back(); return; }
      const isPlace = placeNo.has(current) || (current === 'world' && currentPlaces.length);
      go(isPlace ? 'world' : '');
    };
    $('nowBack').onclick = goBack;
    $('earthBack').onclick = goBack;
    const copyText = async text => {
      if (navigator.clipboard?.writeText) {
        try { await navigator.clipboard.writeText(text); return true; } catch {}
      }
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.cssText = 'position:fixed;left:-9999px;opacity:0';
      document.body.append(ta);
      ta.select();
      let ok = false;
      try { ok = document.execCommand('copy'); } catch {}
      ta.remove();
      return ok;
    };
    const showToast = (el, ok) => {
      clearTimeout(toastTimer);
      for (const box of [$('nowToast'), $('earthToast')]) { box.classList.remove('show', 'err'); box.innerHTML = ''; }
      el.classList.toggle('err', !ok);
      el.innerHTML = (ok ? CHECK : '') + `<span>${esc(t(ok ? 'copied' : 'copyFailed'))}</span>`;
      el.classList.add('show');
      toastTimer = setTimeout(() => { el.classList.remove('show', 'err'); el.innerHTML = ''; }, 2000);
    };
    for (const [btn, toast] of [[$('nowCopy'), $('nowToast')], [$('earthCopy'), $('earthToast')]]) {
      btn.onclick = async () => showToast(toast, await copyText(location.href));
    }
    for (const [on, off] of [['mouseover', 'mouseleave'], ['focusin', 'focusout']]) {    // 指着列表里的歌，地图上亮出那支乐队
      $('list').addEventListener(on, e => { const li = e.target.closest('li'); if (li) map.hint(+li.dataset.a); });
      $('list').addEventListener(off, () => map.hint(-1));
      $('places').addEventListener(on, e => { const a = e.target.closest('[data-p]'); if (a) globe.hint(+a.dataset.p); });
      $('places').addEventListener(off, () => globe.hint(-1));
      $('near').addEventListener(on, e => { const a = e.target.closest('a'); if (a) map.hint(artistNo.get(a.hash.slice(1))); });
      $('near').addEventListener(off, () => map.hint(-1));
    }

    // ── 地图上的按钮 ──
    const widen = (on, box = $('map')) => {
      for (const [frame, button] of [[$('map'), $('wide')], [$('globeBox'), $('gwide')]]) {
        const full = on && frame === box;
        frame.classList.toggle('full', full); button.title = t(full ? 'narrow' : 'widen'); button.setAttribute('aria-label', button.title);
      }
      document.body.style.overflow = on ? 'hidden' : '';
    };
    for (const [frame, button] of [[$('map'), $('wide')], [$('globeBox'), $('gwide')]]) button.onclick = () => widen(!frame.classList.contains('full'), frame);
    addEventListener('keydown', e => { if (e.key === 'Escape') widen(false); });
    $('in').onclick = () => map.zoom(1.7); $('out').onclick = () => map.zoom(1 / 1.7); $('whole').onclick = () => map.whole();
    $('gin').onclick = () => globe.zoom(1.9); $('gout').onclick = () => globe.zoom(1 / 1.9); $('gwhole').onclick = () => globe.whole();
    $('key').addEventListener('click', e => {
      const b = e.target.closest('button');
      if (!b) return;
      const on = b.getAttribute('aria-pressed') !== 'true';
      applyFilter(on ? b.dataset.f : '', on);
      const nextHash = buildHash({ id: current, album: currentAlbum, filter: activeFilter });
      history.replaceState(null, '', nextHash ? `#${nextHash}` : location.pathname + location.search);
      if (navIndex >= 0 && navTrail[navIndex]) navTrail[navIndex].hash = nextHash;
    });

    try { fresh.checked = localStorage.getItem('fresh') === '1'; } catch {}
    fresh.addEventListener('change', () => { try { localStorage.setItem('fresh', +fresh.checked); } catch {} list(); });
    I18N.onchange = () => { const box = document.querySelector('.full'); close(); render(); widen(!!box, box || undefined); };
    route(true);
    if (!current && matchMedia('(hover:hover)').matches) q.focus({ preventScroll: true });
    setTimeout(() => search('qzxj'), 800);                      // 提前建好容错索引，免得第一次拼错时卡一下

    // 网页更新时保留正在输入的文字
    window.claude?.hot?.snapshot(() => ({ q: q.value }));
    window.claude?.hot?.ready?.(d => { if (d?.q) { q.value = d.q; if (document.activeElement === q) suggest(); } });
  }
}
