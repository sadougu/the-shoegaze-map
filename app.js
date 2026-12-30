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

  if ([typeof LIBRARY, typeof ATLAS, typeof WORLD, typeof RELIEF, typeof SAVED_UTILS, typeof createSearch, typeof createView, typeof createMap, typeof createGlobe].includes('undefined')) {
    $('now').hidden = main.hidden = false; $('song').hidden = $('map').hidden = true;
    $('title').textContent = t('noData');
    fail(t('needFiles'), () => location.reload());
  } else {
    const { songs, credits, releases, shards } = LIBRARY, { artists, regions, tracks, places } = ATLAS;
    places.forEach(p => { p.bands = []; });
    artists.forEach((a, i) => { if (a.place >= 0) places[a.place].bands.push(i); });
    places.forEach(p => p.bands.sort((x, y) => artists[y].heard - artists[x].heard));
    const songNo = new Map(songs.map((s, i) => [s[0], i])), artistNo = new Map(artists.map((a, i) => [a.id, i]));
    let storage;
    try { storage = localStorage; } catch {}
    const savedStore = SAVED_UTILS.createSavedStore({
      storage,
      isSong: id => songNo.has(id),
      isArtist: id => artistNo.has(id),
    });
    const BOOKMARK = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 2h12a2 2 0 0 1 2 2v18l-8-4.5L4 22V4a2 2 0 0 1 2-2z"/></svg>';
    const isSaved = (type, id) => type === 'song' ? savedStore.hasSong(id) : savedStore.hasArtist(id);
    const bmLabel = (on, name) => t(on ? 'removeItem' : 'saveItem', name);
    const bmBtn = (type, id, name) => {
      const on = isSaved(type, id), label = bmLabel(on, name);
      return `<button type="button" class="bm-btn" data-save-type="${type}" data-save-id="${esc(id)}" data-save-name="${esc(name)}" aria-pressed="${on}" aria-label="${esc(label)}" title="${esc(label)}">${BOOKMARK}</button>`;
    };
    const nowSave = $('nowSave'), savedBtn = $('savedBtn'), savedCount = $('savedCount');
    const savedDrawer = $('savedDrawer'), savedBackdrop = $('savedBackdrop'), savedItems = $('savedItems');
    const tabSongs = $('tabSongs'), tabBands = $('tabBands'), clearSavedBtn = $('clearSavedBtn'), closeDrawerBtn = $('closeDrawerBtn');
    const exportBtn = $('exportBtn'), exportMenu = $('exportMenu'), toast = $('toast');
    let drawerTab = 'songs', visibleSongs = [], toastTimer;

    const showToast = msg => {
      clearTimeout(toastTimer);
      toast.textContent = msg;
      toast.hidden = false;
      toastTimer = setTimeout(() => { toast.hidden = true; }, 2400);
    };
    const updateNowSave = (type, id, name) => {
      const on = isSaved(type, id), label = bmLabel(on, name);
      nowSave.hidden = false;
      nowSave.dataset.saveType = type;
      nowSave.dataset.saveId = id;
      nowSave.dataset.saveName = name;
      nowSave.setAttribute('aria-pressed', String(on));
      nowSave.setAttribute('aria-label', label);
      nowSave.title = label;
      nowSave.querySelector('span').textContent = t(on ? 'savedState' : 'save');
    };
    const closeExportMenu = (restoreFocus = false) => {
      if (exportMenu.hidden) return;
      exportMenu.hidden = true;
      exportBtn.setAttribute('aria-expanded', 'false');
      if (restoreFocus) exportBtn.focus();
    };
    const renderDrawer = () => {
      const songIds = savedStore.getSongs(), artistIds = savedStore.getArtists();
      tabSongs.textContent = t('savedSongsTab', songIds.length);
      tabBands.textContent = t('savedBandsTab', artistIds.length);
      tabSongs.setAttribute('aria-selected', String(drawerTab === 'songs'));
      tabBands.setAttribute('aria-selected', String(drawerTab === 'bands'));
      savedItems.setAttribute('aria-labelledby', drawerTab === 'songs' ? 'tabSongs' : 'tabBands');
      const activeIds = drawerTab === 'songs' ? songIds : artistIds;
      clearSavedBtn.hidden = !activeIds.length;
      if (drawerTab === 'songs') {
        savedItems.innerHTML = songIds.length ? `<ul class="saved-list">${songIds.map(id => {
          const s = songs[songNo.get(id)], title = s[1] + kind(s), rm = bmLabel(true, title);
          return `<li><a class="saved-link" href="#${esc(id)}"><strong${lang(s)}>${esc(title)}</strong><small${lang(s)}>${esc(names(s))} · ${esc(bare(releases[s[3]][0]))}</small></a><button type="button" class="saved-rm" data-remove-type="song" data-remove-id="${esc(id)}" aria-label="${esc(rm)}" title="${esc(rm)}">×</button></li>`;
        }).join('')}</ul>` : `<p class="saved-empty">${esc(t('emptySongs'))}</p>`;
      } else {
        savedItems.innerHTML = artistIds.length ? `<ul class="saved-list">${artistIds.map(id => {
          const i = artistNo.get(id), a = artists[i], rm = bmLabel(true, a.name);
          return `<li><a class="saved-link" href="#${esc(id)}"><strong${langOf(i)}>${esc(a.name)}</strong><small>${esc(about(a, 2))}</small></a><button type="button" class="saved-rm" data-remove-type="artist" data-remove-id="${esc(id)}" aria-label="${esc(rm)}" title="${esc(rm)}">×</button></li>`;
        }).join('')}</ul>` : `<p class="saved-empty">${esc(t('emptyBands'))}</p>`;
      }
      savedDrawer.querySelectorAll('[data-export-src="saved"]').forEach(b => { b.disabled = !songIds.length; });
    };
    const syncSaveUI = () => {
      const total = savedStore.total();
      savedCount.textContent = String(total);
      savedCount.classList.toggle('empty', total === 0);
      document.querySelectorAll('[data-save-id]').forEach(btn => {
        const type = btn.dataset.saveType, id = btn.dataset.saveId, name = btn.dataset.saveName || '';
        const on = isSaved(type, id), label = bmLabel(on, name);
        btn.setAttribute('aria-pressed', String(on));
        btn.setAttribute('aria-label', label);
        btn.title = label;
        if (btn === nowSave) btn.querySelector('span').textContent = t(on ? 'savedState' : 'save');
      });
      renderDrawer();
    };
    const openDrawer = () => {
      closeExportMenu();
      renderDrawer();
      savedBackdrop.hidden = false;
      savedDrawer.hidden = false;
      savedBtn.setAttribute('aria-expanded', 'true');
      closeDrawerBtn.focus();
    };
    const closeDrawer = (restoreFocus = true) => {
      if (savedDrawer.hidden) return;
      savedBackdrop.hidden = true;
      savedDrawer.hidden = true;
      savedBtn.setAttribute('aria-expanded', 'false');
      if (restoreFocus) savedBtn.focus();
    };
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
      onPick: list => { widen(false); list.length === 1 ? go('place-' + places[list[0]].id) : showWorld(list); }
    });
    const local = i => { const a = artists[i];
      return `<li><div class="local-info"><a href="#${a.id}"${langOf(i)}>${esc(a.name)}</a><small>${esc([t('basis')[a.basis], a.formed && t('formed', a.formed), t('list', a.tags.slice(0, 3).map(tag))].filter(Boolean).join(' · '))}</small></div>${bmBtn('artist', a.id, a.name)}</li>`; };
    // list：选中的地点；空的就按国家列出所有城市
    const showWorld = list => {
      const known = places.reduce((n, p) => n + p.bands.length, 0), exact = places.reduce((n, p) => n + (rough(p) ? 0 : p.bands.length), 0);
      $('where').textContent = !list.length ? t('navWorld') : list.length === 1 ? placeName(list[0]) : `${placeName(list[0])} +${list.length - 1}`;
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
      visibleSongs = [];
      for (let i = 0; i < flat.length; i += 3) {
        const idx = flat[i], s = songs[idx], v = flat[i + 1];
        visibleSongs.push({ index: idx, score: v });
        others.push(...by(s));
        rows.push(`<li data-a="${by(s)[0]}"><div class="pt" style="--w:${v}%">${v}<i></i></div><div>
          <a class="t" href="#${s[0]}"${lang(s)}>${esc(s[1])}${kind(s)}</a>
          <small>${by(s).map(band).join(' / ')} · <span${lang(s)}>${esc(detail(s))}</span></small>
          <small class="why">${esc(I18N.reason(data.reasons[flat[i + 2]]))}</small>${songLinks(s)}</div>${bmBtn('song', s[0], s[1] + kind(s))}</li>`);
      }
      $('msg').hidden = true;
      $('list').innerHTML = rows.join('');
      exportBtn.disabled = !visibleSongs.length;
      map.focus(by(songs[n])[0], [...new Set(others)]);
    };
    const showSong = n => {
      const s = songs[n], who = by(s)[0];
      visibleSongs = [];
      exportBtn.disabled = true;
      closeExportMenu();
      $('title').textContent = s[1] + kind(s);
      $('title').lang = artists[who].lang;
      updateNowSave('song', s[0], s[1] + kind(s));
      $('meta').innerHTML = `${by(s).map(band).join(' / ')} · <a href="#${artists[who].id}" data-album="${s[3]}"${lang(s)}>${esc(bare(releases[s[3]][0]))}</a> · ${[s[4] || t('noYear'), s[5]].filter(Boolean).join(' · ')}`;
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
      closeExportMenu();
      $('msg').hidden = true; $('song').hidden = true; $('band').hidden = false; $('note').hidden = true;
      $('title').textContent = a.name; $('title').lang = a.lang;
      updateNowSave('artist', a.id, a.name);
      $('meta').innerHTML = esc(about(a)) + (a.place >= 0 ? ` · <a href="#place-${places[a.place].id}">${t('navWorld')}</a>` : '');
      $('heard').hidden = false; $('heard').innerHTML = heard(a);
      $('links').innerHTML = links('artist', a.name, a.links, t('artist'));
      $('near').innerHTML = a.near.map(k => `<span class="near-chip">${band(k)}${bmBtn('artist', artists[k].id, artists[k].name)}</span>`).join('');
      $('count').textContent = t('count', a.albums.length, total);
      const plain = a.albums.map(r => bare(releases[r][0]));
      $('albums').innerHTML = a.albums.map((r, k) => { const [title, year, type] = releases[r];
        const twice = plain.indexOf(plain[k]) !== plain.lastIndexOf(plain[k]);       // 同名的两个版本，保留版次说明好区分
        return `<li id="r${r}"><h4${langOf(i)}>${esc(twice ? title : plain[k])} <span>${[year || t('noYear'), t('kind')[type]].filter(Boolean).join(' · ')}</span></h4>${albumLinks(r, a.name)}
          <p${langOf(i)}>${tracks[r].map(n => `<a href="#${songs[n][0]}">${esc(songs[n][1])}${kind(songs[n])}</a>`).join('')}</p></li>`;
      }).join('');
      map.focus(i, a.near);
    };

    const render = () => {
      const world = current === 'world' || placeNo.has(current);
      document.body.classList.toggle('home', !current); document.body.classList.toggle('world', world);
      $('now').hidden = main.hidden = !current || world; $('map').hidden = world; $('earth').hidden = !world;
      world ? $('toWorld').setAttribute('aria-current', 'page') : $('toWorld').removeAttribute('aria-current');
      world ? showWorld(placeNo.has(current) ? [placeNo.get(current)] : []) : !current ? showHome() : artistNo.has(current) ? showArtist(artistNo.get(current)) : showSong(songNo.get(current));
    };
    const show = id => { if (id !== current) { current = id; render(); } };
    const go = (id, album) => {
      show(id); location.hash = id; q.value = '';
      const target = album !== undefined && $(`r${album}`);
      document.querySelectorAll('#albums .mark').forEach(el => el.classList.remove('mark'));
      if (target) { target.classList.add('mark'); target.scrollIntoView(); } else scrollTo(0, 0);
      if (id) $($('earth').hidden ? 'title' : 'where').focus({ preventScroll: true });
    };
    const route = () => { const id = location.hash.slice(1); show(songNo.has(id) || artistNo.has(id) || placeNo.has(id) || id === 'world' ? id : ''); };
    addEventListener('hashchange', route);
    // ── 收藏与导出交互 ──
    const songToExportItem = (n, score) => {
      const s = songs[n], title = s[1] + kind(s), artist = names(s);
      return {
        title,
        artist,
        album: bare(releases[s[3]][0]),
        year: s[4] || '',
        similarity: score ?? '',
        duration: s[5] || '',
        appleUrl: appleSong(s)?.apple || '',
        fallbackUrl: `https://music.youtube.com/search?q=${encodeURIComponent(`${artist} ${bare(s[1])}`)}`,
      };
    };
    const copyText = async text => {
      if (navigator.clipboard?.writeText) {
        try { await navigator.clipboard.writeText(text); return true; } catch {}
      }
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.cssText = 'position:fixed;opacity:0;pointer-events:none';
      document.body.append(ta);
      ta.select();
      let ok = false;
      try { ok = document.execCommand('copy'); } catch {}
      ta.remove();
      return ok;
    };
    const downloadFile = (content, filename, mime) => {
      const blob = new Blob([content], { type: mime });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.append(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    };
    const runExport = async (format, source) => {
      const items = source === 'saved'
        ? savedStore.getSongs().map(id => songToExportItem(songNo.get(id)))
        : visibleSongs.map(({ index, score }) => songToExportItem(index, score));
      if (!items.length) return;
      if (format === 'copy') {
        const ok = await copyText(SAVED_UTILS.formatPlainText(items));
        showToast(ok ? t('copied', items.length) : t('copyFailed'));
        return;
      }
      const seedSong = songNo.has(current) ? songs[songNo.get(current)] : null;
      const stem = source === 'saved' ? 'shoegaze-map-saved' : `shoegaze-map-${SAVED_UTILS.slugify(seedSong ? seedSong[1] : 'similar')}-similar`;
      if (format === 'csv') downloadFile(SAVED_UTILS.formatCSV(items), `${stem}.csv`, 'text/csv;charset=utf-8');
      else if (format === 'txt') downloadFile(SAVED_UTILS.formatTXT(items), `${stem}.txt`, 'text/plain;charset=utf-8');
      else if (format === 'm3u') downloadFile(SAVED_UTILS.formatM3U(items), `${stem}.m3u`, 'audio/x-mpegurl;charset=utf-8');
      showToast(t('downloaded', format.toUpperCase()));
    };

    savedBtn.addEventListener('click', () => { if (savedDrawer.hidden) openDrawer(); else closeDrawer(true); });
    closeDrawerBtn.addEventListener('click', () => closeDrawer(true));
    savedBackdrop.addEventListener('click', () => closeDrawer(true));
    clearSavedBtn.addEventListener('click', () => {
      const changed = drawerTab === 'songs' ? savedStore.clearSongs() : savedStore.clearArtists();
      if (changed) { syncSaveUI(); showToast(t('cleared')); }
    });
    for (const tabBtn of [tabSongs, tabBands]) {
      tabBtn.addEventListener('click', () => { drawerTab = tabBtn.dataset.tab; renderDrawer(); });
      tabBtn.addEventListener('keydown', e => {
        if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
          e.preventDefault();
          const next = tabBtn === tabSongs ? tabBands : tabSongs;
          drawerTab = next.dataset.tab;
          renderDrawer();
          next.focus();
        }
      });
    }
    exportBtn.addEventListener('click', () => {
      const open = exportMenu.hidden;
      exportMenu.hidden = !open;
      exportBtn.setAttribute('aria-expanded', String(open));
      if (open) exportMenu.querySelector('[role=menuitem]')?.focus();
    });
    exportMenu.addEventListener('keydown', e => {
      const items = [...exportMenu.querySelectorAll('[role=menuitem]')];
      const idx = items.indexOf(document.activeElement);
      if (e.key === 'ArrowDown') { e.preventDefault(); items[(idx + 1) % items.length]?.focus(); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); items[(idx - 1 + items.length) % items.length]?.focus(); }
    });

    document.addEventListener('click', e => {
      const saveTarget = e.target.closest('[data-save-id]');
      if (saveTarget) {
        const type = saveTarget.dataset.saveType, id = saveTarget.dataset.saveId;
        if (type === 'song') savedStore.toggleSong(id);
        else savedStore.toggleArtist(id);
        syncSaveUI();
        return;
      }
      const rmTarget = e.target.closest('[data-remove-id]');
      if (rmTarget) {
        if (rmTarget.dataset.removeType === 'song') savedStore.removeSong(rmTarget.dataset.removeId);
        else savedStore.removeArtist(rmTarget.dataset.removeId);
        syncSaveUI();
        return;
      }
      const expTarget = e.target.closest('[data-export]');
      if (expTarget) {
        closeExportMenu();
        runExport(expTarget.dataset.export, expTarget.dataset.exportSrc);
        return;
      }
      if (!exportMenu.hidden && !e.target.closest('.export-wrap')) closeExportMenu();
      const a = e.target.closest('a[href^="#"]');
      if (!a || e.metaKey || e.ctrlKey || e.shiftKey) return;
      e.preventDefault();
      if (a.closest('#savedDrawer')) closeDrawer(false);
      const to = a.dataset.to;                                 // 首页的三块说明：去搜索框、去地图、打开一首示例
      if (to === 'q') q.focus();
      else if (to === 'world') { if (current === 'world') showWorld([]); else go('world'); }
      else if (to === 'map') { if (current) go(''); $('map').scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' }); }
      else go(to ? SAMPLES[0] : a.hash.slice(1), a.dataset.album);
    });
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
    addEventListener('keydown', e => {
      if (e.key !== 'Escape') return;
      if (!exportMenu.hidden) { closeExportMenu(true); return; }
      if (!savedDrawer.hidden) { closeDrawer(true); return; }
      widen(false);
    });
    $('in').onclick = () => map.zoom(1.7); $('out').onclick = () => map.zoom(1 / 1.7); $('whole').onclick = () => map.whole();
    $('gin').onclick = () => globe.zoom(1.9); $('gout').onclick = () => globe.zoom(1 / 1.9); $('gwhole').onclick = () => globe.whole();
    $('key').addEventListener('click', e => {
      const b = e.target.closest('button');
      if (!b) return;
      const on = b.getAttribute('aria-pressed') !== 'true';
      $('key').querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', on && x === b));
      map.filter(on ? b.dataset.f : ''); if (on) map.whole();
    });

    try { fresh.checked = localStorage.getItem('fresh') === '1'; } catch {}
    fresh.addEventListener('change', () => { try { localStorage.setItem('fresh', +fresh.checked); } catch {} list(); });
    I18N.onchange = () => { const box = document.querySelector('.full'); close(); closeExportMenu(); render(); syncSaveUI(); widen(!!box, box || undefined); };
    syncSaveUI();
    route();
    if (matchMedia('(hover:hover)').matches) q.focus({ preventScroll: true });
    setTimeout(() => search('qzxj'), 800);                      // 提前建好容错索引，免得第一次拼错时卡一下

    // 网页更新时保留正在输入的文字
    window.claude?.hot?.snapshot(() => ({ q: q.value }));
    window.claude?.hot?.ready?.(d => { if (d?.q) { q.value = d.q; if (document.activeElement === q) suggest(); } });
  }
}
