// 页面逻辑：搜索、歌曲页、艺人页、外部链接。数据在 songs.js、artists.js、similar/，都由 build_web.py 生成。
{
  // 首页的示例：Slowdive、my bloody valentine、Mazzy Star、羊文学
  const SAMPLES = ['song-80448dd90fa0bd54a1', 'song-b1a75770d5780f681b', 'song-mb-e8c153dc2068ca84', 'song-mb-a893cc6dcf93d54b'];
  const $ = id => document.getElementById(id);
  const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
  const { t, tag } = I18N;
  const country = (code, locale = I18N.locale) => code === 'TW' && locale.startsWith('zh') ? '台湾省' : new Intl.DisplayNames([locale], { type: 'region' }).of(code);
  const q = $('q'), hits = $('hits');
  const main = document.querySelector('main');

  const fail = (text, retry) => {
    $('song').removeAttribute('aria-busy');
    $('msg').hidden = false; $('list').innerHTML = ''; $('kin').hidden = $('star').hidden = true;
    $('msg').innerHTML = `<p>${esc(text)}</p><button type="button">${t('retry')}</button>`;
    $('msg').querySelector('button').onclick = retry;
  };

  if ([typeof LIBRARY, typeof ATLAS, typeof createSearch, typeof createView, typeof createMap, typeof createHaze, typeof createSaved, typeof SCENES].includes('undefined')) {
    $('now').hidden = main.hidden = false; $('song').hidden = $('map').hidden = $('acts').hidden = $('peek').hidden = true;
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
    // 日文歌在英文界面里显示英文名（s[11]，没有就是空的），原名跟在后面
    const english = s => I18N.lang === 'en' && s[11], titled = s => english(s) || s[1], titleLang = s => english(s) ? ' lang="en"' : lang(s);
    const origin = s => english(s) ? `<span class="origin"${lang(s)}>${esc(s[1])}</span>` : '';
    const both = s => s[11] ? `<span class="origin"${english(s) ? lang(s) : ' lang="en"'}>${esc(english(s) ? s[1] : s[11])}</span>` : '';       // 搜索结果里两个名字都写，免得不知道为什么搜到它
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
    const byCount = list => [...list.reduce((m, k) => m.set(k, (m.get(k) || 0) + 1), new Map())].sort((x, y) => y[1] - x[1]).map(x => x[0]);
    const calm = () => matchMedia('(prefers-reduced-motion:reduce)').matches;
    const about = (a, tags = 9) => [latin(a), place(a), a.formed && t('formed', a.formed), t('list', a.tags.slice(0, tags).map(tag))].filter(Boolean).join(' · ');

    // ── 外部平台：有登记的直达页就直达，否则打开那个平台的搜索 ──
    const SERVICES = [
      ['apple', 'Apple Music', (t) => `https://music.apple.com/search?term=${t}`],
      ['spotify', 'Spotify', (t) => `https://open.spotify.com/search/${t}`],
      ['youtube', 'YouTube Music', (t) => `https://music.youtube.com/search?q=${t}`],
      ['bandcamp', 'Bandcamp', (t, what) => `https://bandcamp.com/search?q=${t}&item_type=${{ song: 't', album: 'a', artist: 'b' }[what]}`],
    ];
    const OUT = '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 17 17 7M9 7h8v8"/></svg>';
    const FIND = '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6"/><path d="m15 15 5 5"/></svg>';
    // 去掉“(2021 Domino digital edition)”这类版次说明：显示更清爽，搜索也不会落空
    const bare = t => t.replace(/\s*[([（［][^()[\]（）［］]*(?:re-?master|re-?issue|edition|digital|deluxe|expanded|anniversary|apple music|\blp\b|premiere|version|\bver\b)[^()[\]（）［］]*[)\]）］]/gi, '').trim() || t;
    const links = (what, words, direct, title = '', { onAlbum = {}, exact } = {}) => `<div class="go">${title && `<span>${title}</span>`}${SERVICES.map(([key, name, find]) => {
      const to = direct && direct[key];
      return `<a href="${esc(to || exact?.[key] || find(encodeURIComponent(words), what))}" target="_blank" rel="noopener"${to ? ' class="direct"' : ''} title="${esc(t(onAlbum[key] ? 'openAlbum' : to ? 'open' : 'find', words))}"><span>${name.replace(' Music', '<span class="m"> Music</span>')}</span>${to ? OUT : FIND}</a>`;
    }).join('')}</div>`;
    const appleSong = s => { const m = /^(?:(\w\w):)?(\d+)\.(\d+)$/.exec(s[10]); return m && { apple: `https://music.apple.com/${m[1] || 'us'}/album/${m[2]}?i=${m[3]}` }; };
    // 歌在各平台能直接打开的页面：先是这首歌自己的，再是它所在的唱片（主要那张没有，就看收了它的别的唱片）
    const PAGES = { spotify: x => `https://open.spotify.com/track/${x}`, youtube: x => `https://music.youtube.com/watch?v=${x}`, bandcamp: x => `https://${x.replace('/', '.bandcamp.com/')}` };
    const albumsOf = songs.map(s => [s[3]]);
    tracks.forEach((list, r) => list.forEach(n => { if (albumsOf[n][0] !== r) albumsOf[n].push(r); }));
    const songPages = s => {
      const n = songNo.get(s[0]), out = { ...appleSong(s) }, onAlbum = {};
      for (const [key] of SERVICES) {
        const own = LIBRARY.pages[key]?.[n], album = albumsOf[n].map(r => releases[r][3]?.[key]).find(Boolean);
        if (own) out[key] = PAGES[key](own); else if (!out[key] && album) { out[key] = album; onAlbum[key] = true; }
      }
      const isrc = LIBRARY.pages.isrc[n];
      return { direct: out, onAlbum, exact: isrc && { spotify: `https://open.spotify.com/search/isrc%3A${isrc}` } };       // Spotify 网页按 ISRC 搜，只会出这一首
    };
    const songLinks = (s, title) => { const p = songPages(s); return links('song', `${names(s)} ${bare(s[1])}`, p.direct, title, p); };
    const albumLinks = (r, who, title) => links('album', `${who} ${bare(releases[r][0])}`, releases[r][3], title);

    // ── 收藏 ──
    const saved = createSaved(id => songNo.has(id) || artistNo.has(id));
    const BOOKMARK = '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M6.5 4h11v16.5L12 16.2 6.5 20.5Z"/></svg>';
    const isSong = id => songNo.has(id);
    const nameOf = id => songNo.has(id) ? titled(songs[songNo.get(id)]) : artists[artistNo.get(id)].name;
    const keep = id => `<button class="keep" type="button" data-save="${id}">${BOOKMARK}</button>`;
    let undo = null;                                            // 清空之后，关掉收藏夹之前都能撤销
    const drawSaved = () => {
      document.querySelectorAll('[data-save]').forEach(b => {
        const id = b.dataset.save, on = saved.has(id);
        b.setAttribute('aria-pressed', on); b.title = t(on ? 'unsave' : 'save', nameOf(id)); b.setAttribute('aria-label', b.title);
      });
      const some = saved.songs(), bands = saved.bands(), n = some.length + bands.length;
      document.querySelectorAll('.toSaved').forEach(b => {
        b.lastElementChild.textContent = n; b.lastElementChild.hidden = !n;
        if (b.matches('.pill')) b.hidden = !n; else { b.title = t('saved') + (n ? ` ${n}` : ''); b.setAttribute('aria-label', b.title); }
      });
      const shown = [...$('list').querySelectorAll('[data-save]')].map(b => b.dataset.save), left = shown.filter(id => !saved.has(id)).length;
      $('saveAll').hidden = !shown.length; $('saveAll').disabled = !left; $('saveAll').innerHTML = BOOKMARK + (left ? t('saveAll', left) : t('allSaved'));
      if (!$('shelf').open) return;
      const row = (id, attr, title, small) => `<li><div><a${isSong(id) ? ' class="song"' : ''} href="#${id}"${attr}>${esc(title)}</a><small>${esc(small)}</small></div>${keep(id)}</li>`;
      const part = (name, rows) => rows.length ? `<h3>${name} <span>${rows.length}</span></h3><ul>${rows.join('')}</ul>` : '';
      $('shelfList').innerHTML = part(t('savedSongs'), some.map(id => { const s = songs[songNo.get(id)]; return row(id, titleLang(s), titled(s) + (s[6] ? t('brackets', t('version')[s[6]]) : ''), `${names(s)} · ${detail(s)}`); }))
        + part(t('savedBands'), bands.map(id => { const i = artistNo.get(id); return row(id, langOf(i), artists[i].name, about(artists[i], 2)); }))
        || `<p>${undo ? `${t('cleared')} <button type="button" class="pill" id="undo">${t('undo')}</button>` : t('savedEmpty')}</p>`;
      $('shelfList').querySelectorAll('[data-save]').forEach(b => { b.setAttribute('aria-pressed', true); b.title = t('unsave', nameOf(b.dataset.save)); b.setAttribute('aria-label', b.title); });
      $('copyList').disabled = $('csv').disabled = !some.length; $('clearSaved').disabled = !n;
    };
    saved.onchange = drawSaved;
    let toastTimer = 0;
    const toast = text => { $('toast').textContent = text; $('toast').classList.add('on'); clearTimeout(toastTimer); toastTimer = setTimeout(() => $('toast').classList.remove('on'), 2200); };
    const copy = async text => {
      try { await navigator.clipboard.writeText(text); return true; } catch {}
      const box = document.createElement('textarea');           // 不给用剪贴板接口时的老办法；放在收藏夹里，免得被它挡住焦点
      box.value = text; box.style.cssText = 'position:fixed;opacity:0'; ($('shelf').open ? $('shelf') : document.body).append(box); box.select();
      let ok = false; try { ok = document.execCommand('copy'); } catch {}
      box.remove(); return ok;
    };
    $('copyList').onclick = async () => {
      const ok = await copy(saved.songs().map(id => { const s = songs[songNo.get(id)]; return `${names(s)} - ${s[1]}`; }).join('\n'));
      $('copyList').textContent = t(ok ? 'listCopied' : 'notCopied'); setTimeout(() => { $('copyList').textContent = t('copyList'); }, 1800);
    };
    $('csv').onclick = () => {
      const rows = saved.songs().map(id => { const s = songs[songNo.get(id)]; return [s[1], s[11] || '', names(s), bare(releases[s[3]][0]), s[4] || '', appleSong(s)?.apple || '']; });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob([toCSV([['Title', 'English title', 'Artist', 'Album', 'Year', 'Apple Music'], ...rows])], { type: 'text/csv' })); a.download = 'the-shoegaze-map.csv';
      a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    };
    $('clearSaved').onclick = () => { undo = saved.clear(); drawSaved(); $('undo').focus(); };
    $('shut').onclick = () => $('shelf').close();
    $('shelf').addEventListener('close', () => { undo = null; document.body.style.overflow = ''; });
    $('shelf').addEventListener('click', e => {
      if (e.target === $('shelf') && e.clientX < $('shelf').getBoundingClientRect().left) $('shelf').close();      // 点旁边的空白处关掉
      if (e.target.closest('#undo')) { const back = undo; undo = null; back(); $('shut').focus(); }
    });
    $('saveAll').onclick = () => saved.add([...$('list').querySelectorAll('[data-save]')].map(b => b.dataset.save));

    const map = createMap({
      box: $('map'), canvas: $('sky'), tip: $('tip'), legend: $('key'), artists, regions, regionName: I18N.region,
      describe: i => i >= artists.length ? [I18N.region(regions[i - artists.length][0]), t('bands', regions[i - artists.length][3]), t('openScene')] : [artists[i].name, about(artists[i], 3), heard(artists[i]).replace(/<[^>]+>/g, '')],
      onPick: i => { widen(false); go(i < artists.length ? artists[i].id : sceneId(i - artists.length)); }
    });

    const haze = createHaze({ sky: $('haze'), cover: $('cover'), cloud: map.cloud, span: map.span, color: map.color, artists });
    const focus = (i, others) => { map.focus(i, others); haze.at(i, others); };

    // ── 分区页：地图上的 12 个分区，介绍和图片在 scenes.js ──
    const sceneId = k => 'scene-' + SCENES[regions[k][0]].id;
    const sceneNo = new Map(regions.map((r, k) => [sceneId(k), k]));
    const inScene = regions.map((_, k) => artists.map((a, i) => i).filter(i => artists[i].region === k).sort((x, y) => artists[y].heard - artists[x].heard));
    const nameNo = new Map(artists.map((a, i) => [a.name, i]));
    const showScene = k => {
      const [zh, x, y] = regions[k], s = SCENES[zh], mine = inScene[k], stars = s.stars.map(n => nameNo.get(n)).filter(i => i !== undefined), rest = mine.filter(i => !stars.includes(i));
      const years = mine.map(i => Math.min(...artists[i].albums.map(r => releases[r][1] || 9999))).filter(y => y < 9999).sort((a, b) => a - b), picture = `url("assets/scenes/${s.id}.webp")`;
      const where = byCount(mine.map(i => artists[i].country).filter(Boolean)).slice(0, 3).map(c => country(c));
      $('scene').classList.toggle('dark', !!s.dark);
      $('picture').style.backgroundImage = $('scenery').style.backgroundImage = picture; $('picture').style.backgroundPosition = $('scenery').style.backgroundPosition = s.at;
      $('sceneName').textContent = I18N.region(zh); name(I18N.region(zh));
      $('sceneFacts').textContent = [t('bands', mine.length), t('sceneFrom', years[0]), t('list', where)].join(' · ');
      $('sceneAbout').textContent = s.about[I18N.lang];
      const dot = i => `style="--c:${map.color[artists[i].family]}"`;
      $('stars').innerHTML = stars.map(i => { const a = artists[i]; return `<li><a href="#${a.id}" data-n="${i}" ${dot(i)}><strong${langOf(i)}>${esc(a.name)}</strong><small>${esc([latin(a), place(a)].filter(Boolean).join(' · '))}</small><small class="styles">${esc(t('list', a.tags.slice(0, 2).map(tag)))}</small></a></li>`; }).join('');
      $('restName').textContent = t('sceneRest', rest.length);
      $('rest').innerHTML = rest.map(i => `<a href="#${artists[i].id}" data-n="${i}" ${dot(i)}${langOf(i)}>${esc(artists[i].name)}</a>`).join('');
      $('others').innerHTML = regions.map((r, n) => n === k ? '' : `<a href="#${sceneId(n)}">${esc(I18N.region(r[0]))}</a>`).join('');
      $('sceneNote').innerHTML = `<p>${t('sceneNote')}</p><p>${t('sceneArt')}</p><p>${t('sceneRead')}${s.from.map(([n, u]) => `<a href="${esc(u)}" target="_blank" rel="noopener">${esc(n)}</a>`).join(' · ')}</p>`;
      map.focus(-1, [], new Set(mine)); haze.at(-1, [], [x, y]);
    };
    // 换页时，新内容像照片慢慢对上焦
    const develop = (...els) => { if (!calm()) els.forEach((el, n) => el.animate(el.offsetHeight > 1200       // 很长的列表只淡入：整条做模糊太费显卡
      ? [{ opacity: 0 }, { opacity: 1 }]
      : [{ opacity: 0, filter: 'blur(14px)' }, { opacity: 1, filter: 'blur(0)' }], { duration: 620, delay: n * 90, easing: 'cubic-bezier(.2,.7,.2,1)', fill: 'backwards' })); };

    // ── 世界地图页 ──
    const placeNo = new Map(places.map((p, i) => ['place-' + p.id, i]));
    // 网址 -> 选中的地点：world 是空数组，places-Q84,Q90 是一群离得近的城市；不是世界地图的页面返回 null
    const placesOf = id => id === 'world' ? [] : placeNo.has(id) ? [placeNo.get(id)]
      : id?.startsWith('places-') ? [...new Set(id.slice(7).split(',').map(x => placeNo.get('place-' + x)))].filter(i => i !== undefined && places[i].bands.length) : null;
    const scripts = {};
    const loadScript = src => scripts[src] ??= new Promise((ok, no) => {
      const el = document.createElement('script');
      el.src = src + VERSION;                                  // 公开版由 make_site.py 填上 ?v=…，更新后浏览器不会拿旧文件来凑
      el.onload = ok;
      el.onerror = () => { delete scripts[src]; el.remove(); no(); };
      document.head.append(el);
    });
    let globe = null, globeReady = null, worldToken = 0;
    const ensureGlobe = () => globe ? Promise.resolve(globe) : globeReady ??= Promise.all(['globe.js', 'world.js', 'relief.js'].map(loadScript)).then(() => globe = createGlobe({
      box: $('globeBox'), canvas: $('globe'), tip: $('gtip'), legend: $('gkey'), world: WORLD, relief: RELIEF, places, name: placeName,
      describe: (list, title) => {
        const all = list.flatMap(i => places[i].bands), few = all.slice(0, 6).map(i => artists[i].name).join('、');
        return [`${title} · ${t('bands', all.length)}`, few + (all.length > 6 ? ' ' + t('more', all.length) : '')];
      },
      onPick: list => { widen(false); go(list.length === 1 ? 'place-' + places[list[0]].id : 'places-' + list.map(i => places[i].id).join(',')); }
    })).catch(err => { globeReady = null; throw err; });
    const loadWorld = list => {
      const token = ++worldToken;
      $('gmsg').hidden = true;
      ensureGlobe().then(g => {
        if (token !== worldToken || !placesOf(current)) return;
        $('gmsg').hidden = true;
        g.show(list);
      }, () => {
        if (token !== worldToken || !placesOf(current)) return;
        $('gmsg').hidden = false;
        $('gmsg').innerHTML = `<p>${esc(t('needFiles'))}</p><button type="button">${esc(t('retry'))}</button>`;
        $('gmsg').querySelector('button').onclick = () => loadWorld(list);
      });
    };
    const local = i => { const a = artists[i];
      return `<li><a href="#${a.id}"${langOf(i)}>${esc(a.name)}</a><small>${esc([t('basis')[a.basis], a.formed && t('formed', a.formed), t('list', a.tags.slice(0, 3).map(tag))].filter(Boolean).join(' · '))}</small></li>`; };
    // 地点和国家的三种语言叫法，给筛选和搜索用
    const nations = [...new Set(places.filter(p => p.bands.length).map(p => p.iso))], nationKeys = new Map();
    const nationNames = iso => nationKeys.get(iso) || nationKeys.set(iso, ['zh-CN', 'en', 'ja'].map(l => country(iso, l))).get(iso);
    const crowd = l => l.reduce((n, i) => n + places[i].bands.length, 0);
    const town = i => `<a href="#place-${places[i].id}" data-p="${i}"${rough(places[i]) ? ' class="rough"' : ''}>${esc(placeName(i))}${places[i].bands.length > 1 ? ` <b>${places[i].bands.length}</b>` : ''}</a>`;
    const sought = () => {
      const word = fold($('findPlace').value.trim());
      return word ? places.map((_, i) => i).filter(i => places[i].bands.length && [...places[i].name, ...nationNames(places[i].iso)].some(k => k && fold(k).includes(word))) : null;
    };
    const drawTowns = picked => {
      const lands = new Map();
      places.forEach((p, i) => { if (p.bands.length && (!picked || picked.includes(i))) lands.set(p.iso, [...(lands.get(p.iso) || []), i]); });
      $('places').innerHTML = [...lands].sort((a, b) => crowd(b[1]) - crowd(a[1])).map(([iso, l]) => `<div class="land"><h3><button class="nation" type="button" data-iso="${iso}">${esc(country(iso))} <span>${crowd(l)}</span></button></h3>
        <div class="towns">${l.sort((a, b) => rough(places[a]) - rough(places[b]) || places[b].bands.length - places[a].bands.length).map(town).join('')}</div></div>`).join('') || `<p>${t('noPlace')}</p>`;
    };
    let seekTimer = 0;
    const seek = () => { const picked = sought(); drawTowns(picked); loadWorld(picked || []); };           // 地图飞到找到的地方
    $('findPlace').addEventListener('input', () => { clearTimeout(seekTimer); seekTimer = setTimeout(() => { if (current === 'world') seek(); }, 200); });
    const visit = iso => { const again = $('findPlace').value === country(iso); if (current !== 'world') go('world'); $('findPlace').value = again ? '' : country(iso); seek(); };
    $('places').addEventListener('click', e => { const b = e.target.closest('.nation'); if (b) { visit(b.dataset.iso); if (matchMedia('(min-width:1000px)').matches) scrollTo({ top: 0, behavior: calm() ? 'auto' : 'smooth' }); } });
    // list：选中的地点；空的就按国家列出所有城市
    const showWorld = list => {
      const known = places.reduce((n, p) => n + p.bands.length, 0), exact = places.reduce((n, p) => n + (rough(p) ? 0 : p.bands.length), 0);
      $('where').textContent = !list.length ? t('navWorld') : list.length === 1 ? placeName(list[0]) : `${placeName(list[0])} +${list.length - 1}`;
      $('whereNote').innerHTML = !list.length ? t('worldNote', known, exact, artists.length - known)
        : `${t('bands', list.reduce((n, i) => n + places[i].bands.length, 0))} · <a href="#world" data-to="world">${t('all')}</a>`;
      $('findPlace').hidden = !!list.length;
      if (!list.length) return seek();
      $('places').innerHTML = (list.length > 1 ? `<div id="chips">${list.map(town).join('')}</div>` : '') + list.map(i => `<div class="land">${list.length > 1 ? `<h3>${esc(placeName(i))} <span>${places[i].bands.length}</span></h3>` : ''}<ul class="locals">${places[i].bands.map(local).join('')}</ul></div>`).join('');
      loadWorld(list);
    };

    // ── 搜索 ──
    let found = [], active = 0, timer = 0;
    const cancel = () => { if (timer) { clearTimeout(timer); timer = 0; } };
    const options = () => [...hits.querySelectorAll('[role=option]')];
    const close = () => { cancel(); hits.hidden = true; q.setAttribute('aria-expanded', 'false'); q.removeAttribute('aria-activedescendant'); };
    const mark = i => {
      active = i;
      options().forEach((el, k) => { el.setAttribute('aria-selected', k === i); if (k === i) { el.scrollIntoView({ block: 'nearest' }); q.setAttribute('aria-activedescendant', el.id); } });
    };
    // 除了乐队和歌，还能搜曲风、城市、国家、唱片。只列名字对得上的，不做容错，免得乱
    const albumList = artists.flatMap((a, i) => a.albums.map(r => ({ i, r })));
    // “消失在水中 Disappearing Into The Water”这样两种文字并排的，只写一半也能找到
    const halves = title => /^([\u3041-\u30ff\u3400-\u9fff\uac00-\ud7a3]{2,}) +([A-Za-z][\w ,.'’&!?-]{5,})$/.exec(title)?.slice(1) || [];
    const searchAlbums = createNameSearch(albumList.map(({ i, r }) => { const a = artists[i], title = bare(releases[r][0]); return { keys: [title, ...halves(title), `${a.name} ${title}`, `${title} ${a.name}`], weight: a.heard + (releases[r][2] === 'album' ? 1e7 : 0) }; }), .7);
    const spots = [...nations.map(iso => ({ iso, keys: nationNames(iso), n: crowd(places.map((_, i) => i).filter(i => places[i].iso === iso)) })),
      ...places.flatMap((p, i) => p.bands.length && !rough(p) ? [{ i, keys: p.name, n: p.bands.length }] : [])];
    const searchPlaces = createNameSearch(spots.map(x => ({ keys: x.keys, weight: x.n })), .65);
    const tagList = [...new Set(artists.flatMap(a => a.tags))].map(zh => ({ zh, n: artists.filter(a => a.tags.includes(zh)).length }));
    const searchTags = createNameSearch(tagList.map(x => ({ keys: I18N.names(x.zh), weight: x.n })), .65);
    const searchScenes = createNameSearch(regions.map((r, k) => ({ keys: I18N.scenes(r[0]), weight: r[3] })), .6);
    const suggest = () => {
      cancel();
      if (!q.value.trim()) return close();
      const people = searchArtists(q.value), list = search(q.value), tags = searchTags(q.value, 2), spot = searchPlaces(q.value), records = searchAlbums(q.value, 2), areas = searchScenes(q.value, 2);
      found = [];
      const option = (hit, attr, html) => `<div id="hit${found.length}" role="option" data-i="${found.push(hit) - 1}"${attr}>${html}</div>`;
      const group = (name, items, chips) => { const cat = `<div class="cat" aria-hidden="true">${name}</div>`; return items.length ? `<div role="group" aria-label="${name}">${chips ? `<div class="bands">${cat}${items.join('')}</div>` : cat + items.join('')}</div>` : ''; };
      const count = n => `<span>${n}</span>`;
      hits.innerHTML = group(t('secBands'), people.map(p => option({ id: artists[p.artist].id }, langOf(p.artist), esc(artists[p.artist].name))), true)
        + group(t('secTags'), tags.map(({ n }) => option({ tag: tagList[n].zh }, '', esc(tag(tagList[n].zh)) + count(tagList[n].n))), true)
        + group(t('secScenes'), areas.map(({ n }) => option({ id: sceneId(n) }, '', esc(I18N.region(regions[n][0])) + count(regions[n][3]))), true)
        + group(t('secPlaces'), spot.map(({ n }) => { const x = spots[n]; return option(x.iso ? { iso: x.iso } : { id: 'place-' + places[x.i].id }, '', esc(x.iso ? country(x.iso) : placeName(x.i)) + count(x.n)); }), true)
        + group(t('secAlbums'), records.map(({ n }) => { const { i, r } = albumList[n], [title, year, type] = releases[r];
          return option({ id: artists[i].id, album: r }, '', `<b${langOf(i)}>${esc(bare(title))}</b><small${langOf(i)}>${esc([artists[i].name, year || t('noYear'), t('kind')[type]].filter(Boolean).join(' · '))}</small>`); }))
        + group(t('secSongs'), list.map(n => { const s = songs[n]; return option({ id: s[0] }, '', `<b class="song"${titleLang(s)}>${esc(titled(s))}</b>${kind(s)}${both(s)}<small${lang(s)}>${esc(names(s))} · ${esc(detail(s))}</small>`); }))
        || `<div class="none">${t('none', artists.length, songs.length)}</div>`;
      hits.hidden = false; hits.scrollTop = 0; q.setAttribute('aria-expanded', 'true');
      $('said').textContent = found.length ? '' : hits.textContent;
      if (!found.length) return;
      // 默认选第一首歌；输入的就是乐队名、或者像乐队名而没有同名的歌时，选乐队
      const typed = fold(q.value), first = people[0], top = list.length && songs[list[0]], title = top && [top[1], top[11] || '', ...top[9]].map(fold).includes(typed) ? typed : '';
      const wantsBand = first && (fold(artists[first.artist].name) === typed || first.likely && title !== typed);
      const other = title === typed ? -1 : [...tags, ...areas, ...spot, ...records].findIndex(x => x.exact);          // 输入的正好是曲风、地名或唱片名，又没有同名的歌
      mark(wantsBand ? 0 : other >= 0 ? people.length + other : list.length ? found.length - list.length : 0);
    };
    const flush = () => { if (timer) suggest(); };
    const schedule = () => {
      cancel();
      if (!q.value.trim()) return close();
      timer = setTimeout(suggest, 120);
    };
    const pick = i => {
      if (!(i in found)) return;
      const hit = found[i];
      close(); q.blur();
      if (hit.tag) { q.value = ''; explore(hit.tag); } else if (hit.iso) { q.value = ''; $('findPlace').value = ''; visit(hit.iso); scrollTo(0, 0); } else go(hit.id, hit.album);
    };
    q.addEventListener('input', schedule);
    q.addEventListener('focus', () => { q.select(); suggest(); });
    q.addEventListener('blur', close);
    q.addEventListener('keydown', e => {
      if (e.isComposing || e.keyCode === 229) return;          // 输入法选字时的回车不算
      const step = { ArrowDown: 1, ArrowUp: -1 }[e.key];
      if (step && (hits.hidden || timer)) { e.preventDefault(); suggest(); }
      else if (step && found.length) { e.preventDefault(); mark((active + step + found.length) % found.length); }
      else if (e.key === 'Enter') { flush(); if (!hits.hidden) { e.preventDefault(); pick(active); } }
      else if (e.key === 'Escape') close();
    });
    hits.addEventListener('mousedown', e => e.preventDefault());   // 点选时不让输入框先失焦
    hits.addEventListener('mousemove', e => { const el = e.target.closest('[data-i]'); if (el && +el.dataset.i !== active) mark(+el.dataset.i); });
    hits.addEventListener('click', e => { const el = e.target.closest('[data-i]'); if (el) pick(+el.dataset.i); });

    // ── 歌曲页 ──
    let current, album;                                         // 歌曲或艺人的 ID，首页是空字符串；album 是艺人页上要标出的唱片
    // 开着旧网页时网站更新了：歌曲编号可能变了，新的推荐配旧的歌曲表会列错，所以刷新一次；刷新后还对不上就当作没载入
    const renew = () => {
      try { if (sessionStorage.getItem('renewed') === LIBRARY.edition) return false; sessionStorage.setItem('renewed', LIBRARY.edition); } catch { return false; }
      location.reload();
      return true;
    };
    const waiting = {};
    const load = k => SIMILAR[k] ? Promise.resolve(SIMILAR[k]) : waiting[k] ??= new Promise((ok, no) => {
      const el = document.createElement('script');
      const drop = () => { delete waiting[k]; delete SIMILAR[k]; el.remove(); no(); };
      el.src = `similar/${String(k).padStart(3, '0')}.js${VERSION}`;
      el.onload = () => SIMILAR[k]?.edition === LIBRARY.edition ? ok(SIMILAR[k]) : renew() || drop();
      el.onerror = drop;
      document.head.append(el);
    });
    const SKELETONS = [[40, 62, 78, 44], [48, 70, 66, 40], [36, 54, 72, 48], [44, 66, 62, 40], [32, 58, 74, 44]];
    const loadingRows = () => `<li class="loading" role="status" aria-live="polite">${esc(t('loading'))}</li>` +
      SKELETONS.map(([a, b, c, d]) => `<li class="sk" aria-hidden="true"><div class="pt"><span class="sk-n"></span><span class="sk-b"></span></div><div><span class="sk-t" style="width:${a}%"></span><span class="sk-m" style="width:${b}%"></span><span class="sk-m" style="width:${c}%"></span><span class="sk-l" style="width:${d}%"></span></div></li>`).join('');
    const list = async () => {
      const id = current, n = songNo.get(id);
      if (n === undefined) return;
      const k = n % shards;
      if (!SIMILAR[k]) {
        $('msg').hidden = true;
        $('song').setAttribute('aria-busy', 'true');
        $('list').innerHTML = loadingRows(); $('saveAll').hidden = $('kin').hidden = $('star').hidden = true;
        const who = by(songs[n])[0]; haze.at(who, artists[who].near);
      }
      let data;
      try { data = await load(k); }
      catch { if (id === current) fail(t('noList'), list); return; }
      if (id !== current) return;                              // 等待时又选了别的歌
      const others = [];
      const [rows, kin] = data.rows[n].map(flat => { const out = []; for (let i = 0; i < flat.length; i += 3) {      // 别的乐队，同一支乐队
        const s = songs[flat[i]], v = flat[i + 1];
        others.push(...by(s));
        out.push(`<li data-a="${by(s)[0]}"><div class="pt" role="img" aria-label="${t('score', v)}" style="--v:${v};--c:${map.color[artists[by(s)[0]].family]}">${v}<i></i></div><div>
          <a class="t" href="#${s[0]}"${titleLang(s)}>${esc(titled(s))}${kind(s)}${origin(s)}</a>
          <small>${by(s).map(band).join(' / ')} · <span${lang(s)}>${esc(detail(s))}</span></small>
          <small class="why">${esc(I18N.reason(data.reasons[flat[i + 2]]))}</small>${songLinks(s)}</div>${keep(s[0])}</li>`);
      } return out; });
      $('msg').hidden = true;
      $('song').removeAttribute('aria-busy');
      $('list').innerHTML = rows.join(''); $('kin').hidden = !kin.length; $('star').hidden = false; $('own').innerHTML = kin.join(''); drawSaved();
      focus(by(songs[n])[0], [...new Set(others)].slice(0, 10));      // 每首都来自不同的乐队，全连上星座会太乱
    };
    const name = text => { document.title = text ? `${text} – The Shoegaze Map` : 'The Shoegaze Map'; };
    const slug = r => fold(bare(releases[r][0]));               // 唱片在网址里的写法；编号会随曲库更新变，名字不会
    const showSong = n => {
      const s = songs[n], who = by(s)[0];
      $('title').className = 'song'; $('title').textContent = titled(s) + kind(s); name(`${titled(s)}${kind(s)} · ${names(s)}`);
      $('title').lang = english(s) ? 'en' : artists[who].lang;
      $('meta').innerHTML = `${english(s) ? `<span class="origin first"${lang(s)}>${esc(s[1])}</span>` : ''}${by(s).map(band).join(' / ')} · <a href="#${artists[who].id}/${encodeURIComponent(slug(s[3]))}" data-album="${s[3]}"${lang(s)}>${esc(bare(releases[s[3]][0]))}</a> · ${[s[4] || t('noYear'), s[5]].filter(Boolean).join(' · ')}`;
      $('heard').hidden = $('tags').hidden = true; $('save').dataset.save = s[0];
      $('note').hidden = s[7] === 1;
      $('note').textContent = t(s[7] ? 'noteKin' : 'note');
      $('links').innerHTML = songLinks(s, t('song')) + albumLinks(s[3], names(s), t('album'));
      $('song').hidden = false; $('band').hidden = true;
      list();
    };

    // ── 首页 ──
    const showHome = () => {
      $('nSongs').textContent = songs.length.toLocaleString('en'); $('nBands').textContent = artists.length;
      $('nPlaces').textContent = places.filter(p => p.bands.length && !rough(p)).length;
      $('nDirect').textContent = songs.filter(s => s[10]).length.toLocaleString('en');
      $('samples').innerHTML = SAMPLES.filter(id => songNo.has(id)).map(id => { const s = songs[songNo.get(id)]; return `<a href="#${id}"${titleLang(s)}>${esc(titled(s))}<span class="who"> – ${esc(names(s))}</span></a>`; }).join('');
      name(''); focus(-1, []);
    };

    // ── 艺人页 ──
    const showArtist = i => {
      const a = artists[i], total = new Set(a.albums.flatMap(r => tracks[r])).size;
      $('msg').hidden = true; $('song').hidden = true; $('band').hidden = false; $('note').hidden = true;
      $('title').className = ''; $('title').textContent = a.name; $('title').lang = a.lang; name(a.name); $('save').dataset.save = a.id;
      $('meta').innerHTML = [esc(latin(a)), a.place >= 0 ? `<a href="#place-${places[a.place].id}">${esc(place(a))}</a>` : esc(place(a)), a.formed && t('formed', a.formed)].filter(Boolean).join(' · ');
      $('tags').hidden = false;
      const scene = regions[a.region] ? `<a class="toScene" href="#${sceneId(a.region)}">${esc(I18N.region(regions[a.region][0]))}</a>` : '';
      $('tags').innerHTML = scene + a.tags.map(zh => `<button type="button" data-tag="${esc(zh)}" title="${esc(t('tagHelp', tag(zh)))}">${esc(tag(zh))}</button>`).join('');
      $('heard').hidden = false; $('heard').innerHTML = heard(a);
      $('links').innerHTML = links('artist', a.name, a.links, t('artist'));
      $('near').innerHTML = a.near.map(band).join('');
      $('count').textContent = t('count', a.albums.length, total);
      const plain = a.albums.map(r => bare(releases[r][0]));
      $('albums').innerHTML = a.albums.map((r, k) => { const [title, year, type] = releases[r];
        const twice = plain.indexOf(plain[k]) !== plain.lastIndexOf(plain[k]);       // 同名的两个版本，保留版次说明好区分
        return `<li id="r${r}"><div class="yr">${year || '—'}</div><div><h4${langOf(i)}>${esc(twice ? title : plain[k])} <span>${[!year && t('noYear'), t('kind')[type]].filter(Boolean).join(' · ')}</span></h4>${albumLinks(r, a.name)}
          <p${langOf(i)}>${tracks[r].map(n => `<a href="#${songs[n][0]}"${english(songs[n]) ? ` lang="en" title="${esc(songs[n][1])}"` : ''}>${esc(titled(songs[n]))}${kind(songs[n])}</a>`).join('')}</p></div></li>`;
      }).join('');
      focus(i, a.near); drawSaved();
    };

    const render = () => {
      const at = placesOf(current), world = !!at, scene = sceneNo.has(current);
      document.body.classList.toggle('scene', scene); $('scene').hidden = !scene; gather(sceneNo.get(current));
      document.body.classList.toggle('home', !current); document.body.classList.toggle('world', world);
      $('now').hidden = main.hidden = !current || world || scene; $('map').hidden = world; $('earth').hidden = !world;
      world ? $('toWorld').setAttribute('aria-current', 'page') : $('toWorld').removeAttribute('aria-current');
      const dice = document.querySelector('.lucky[data-label]');         // 在世界地图上，随机的是城市，不是歌
      dice.dataset.label = world ? 'surpriseCity' : 'surprise'; dice.title = t(dice.dataset.label); dice.setAttribute('aria-label', dice.title);
      if (world) { showWorld(at); name($('where').textContent); } else if (scene) showScene(sceneNo.get(current)); else !current ? showHome() : artistNo.has(current) ? showArtist(artistNo.get(current)) : showSong(songNo.get(current));
    };
    let lastSound = '';                                         // 去世界地图之前看的歌或乐队，点“曲风地图”时回到它
    const show = id => {
      if (id === current) return;
      if (document.querySelector('.full')) widen(false);
      if ($('shelf').open) $('shelf').close();
      current = id; album = undefined; $('findPlace').value = '';
      if (!placesOf(id)) lastSound = id;
      render();
      if (id) develop(...placesOf(id) ? [document.querySelector('.side')] : sceneNo.has(id) ? [$('scene')] : [$('now'), main]);
    };
    const land = r => {                                         // 标出并滚到这张唱片；没有就回到页首
      document.querySelectorAll('#albums .mark').forEach(el => el.classList.remove('mark'));
      const target = r !== undefined && $(`r${r}`);
      if (target) { target.classList.add('mark'); target.scrollIntoView(); } else scrollTo(0, 0);
    };
    const go = (id, r) => {
      show(id); album = r === undefined ? undefined : +r; location.hash = album === undefined ? id : `${id}/${encodeURIComponent(slug(album))}`; q.value = '';
      land(album);
      if (id) $(sceneNo.has(id) ? 'sceneName' : $('earth').hidden ? 'title' : 'where').focus({ preventScroll: true });
    };
    const route = () => {
      let [id, record] = location.hash.slice(1).split('/');
      try { id = decodeURIComponent(id); record = record && decodeURIComponent(record); } catch {}
      const r = record && artistNo.has(id) ? artists[artistNo.get(id)].albums.find(r => slug(r) === record) : undefined, old = current, same = album !== undefined && r !== undefined && slug(album) === slug(r);
      show(songNo.has(id) || artistNo.has(id) || sceneNo.has(id) || placesOf(id) ? id : '');
      if (r !== undefined && !(old === current && same)) { album = r; land(r); }
    };
    addEventListener('hashchange', route);
    document.addEventListener('click', async e => {
      const b = e.target.closest('button');
      if (b?.dataset.save) return saved.toggle(b.dataset.save);
      if (b?.dataset.tag) return explore(b.dataset.tag);
      if (b?.matches('.toSaved')) { $('shelf').showModal(); document.body.style.overflow = 'hidden'; return drawSaved(); }
      if (b?.matches('.lucky')) return lucky();
      if (b?.matches('.share')) {
        if (navigator.share && matchMedia('(pointer:coarse)').matches) return navigator.share({ title: document.title, url: location.href }).catch(() => {});
        return toast(t(await copy(location.href) ? 'copied' : 'notCopied'));
      }
      const a = e.target.closest('a[href^="#"]');
      if (!a || e.metaKey || e.ctrlKey || e.shiftKey) return;
      e.preventDefault();
      if ($('shelf').open) $('shelf').close();
      if (document.querySelector('.full')) widen(false);
      const to = a.dataset.to;                                 // 首页的三块说明：去搜索框、去地图、打开一首示例
      if (to === 'q') q.focus();
      else if (to === 'world') go('world');
      else if (to === 'map') {                                  // 首页往下滚到地图；别的页面全屏打开，关掉还在原来那首歌
        if (placesOf(current)) go(lastSound);
        if (current) widen(true); else $('map').scrollIntoView({ behavior: calm() ? 'auto' : 'smooth' });
      }
      else go(to ? SAMPLES[0] : a.hash.slice(1), a.dataset.album);
    });
    for (const [on, off] of [['mouseover', 'mouseleave'], ['focusin', 'focusout']]) {    // 指着列表里的歌，地图上亮出那支乐队
      for (const id of ['list', 'own']) $(id).addEventListener(on, e => { const li = e.target.closest('li'); if (li?.dataset.a !== undefined) map.hint(+li.dataset.a); });
      for (const id of ['list', 'own']) $(id).addEventListener(off, () => map.hint(-1));
      $('places').addEventListener(on, e => { const a = e.target.closest('[data-p]'); if (a) globe?.hint(+a.dataset.p); });
      $('places').addEventListener(off, () => globe?.hint(-1));
      $('near').addEventListener(on, e => { const a = e.target.closest('a'); if (a) map.hint(artistNo.get(a.hash.slice(1))); });
      $('near').addEventListener(off, () => map.hint(-1));
      $('scene').addEventListener(on, e => { const a = e.target.closest('[data-n]'); map.hint(a ? +a.dataset.n : -1); });
      $('scene').addEventListener(off, () => map.hint(-1));
    }
    // 随便来一首：只挑有声音数据、能直达 Apple Music 的，推荐更准，也马上能听；在世界地图上就随便去一座城市
    const lucky = () => {
      const pool = placesOf(current) ? places.filter(p => p.bands.length && !rough(p)).map(p => 'place-' + p.id) : songs.filter(s => s[7] === 1 && s[10] && !s[6]).map(s => s[0]);
      let id; do id = pool[Math.floor(Math.random() * pool.length)]; while (id === current);
      go(id);
    };

    // ── 地图上的按钮 ──
    let opener = null;
    const widen = (on, box = $('map')) => {
      const was = document.querySelector('.full');
      document.querySelectorAll('[data-behind]').forEach(el => { el.inert = false; delete el.dataset.behind; });
      if (on) for (let el = box; el !== document.body; el = el.parentElement) for (const x of el.parentElement.children) if (x !== el && !x.matches('script,dialog,#toast')) { x.inert = true; x.dataset.behind = ''; }      // 全屏时按 Tab 不会跑到后面去
      if (on && !was) opener = document.activeElement;
      for (const [frame, button] of [[$('map'), $('wide')], [$('globeBox'), $('gwide')]]) {
        const full = on && frame === box;
        frame.classList.toggle('full', full); button.title = t(full ? 'narrow' : 'widen'); button.setAttribute('aria-label', button.title);
      }
      document.body.style.overflow = on ? 'hidden' : '';
      if (on && !was) (box === $('map') ? $('wide') : $('gwide')).focus({ preventScroll: true });
      else if (!on && was) opener?.focus({ preventScroll: true });
    };
    $('peek').onclick = () => widen(true);
    for (const [frame, button] of [[$('map'), $('wide')], [$('globeBox'), $('gwide')]]) button.onclick = () => widen(!frame.classList.contains('full'), frame);
    addEventListener('keydown', e => {
      if (e.key === 'Escape' && document.querySelector('.full')) widen(false);
      if (e.key !== '/' || e.metaKey || e.ctrlKey || e.altKey || $('shelf').open || e.target.closest?.('input,textarea')) return;
      e.preventDefault(); if (document.querySelector('.full')) widen(false); q.focus();
    });
    $('in').onclick = () => map.zoom(1.7); $('out').onclick = () => map.zoom(1 / 1.7); $('whole').onclick = () => map.whole();
    $('gin').onclick = () => globe?.zoom(1.9); $('gout').onclick = () => globe?.zoom(1 / 1.9); $('gwhole').onclick = () => globe?.whole();
    // 筛选：各项可以叠加，地图和列表共用。年代看的是发过唱片的年代，不是成立年份，后者有四成乐队不知道。
    //   one 只能选一个；or 选几个就是“任意一个符合”；其余是“全都符合”
    const ERAS = [1980, 1990, 2000, 2010, 2020], FAME = [[1e5, 1e9], [1e4, 1e5], [1e3, 1e4], [1, 1e3]];
    const decades = artists.map(a => new Set(a.albums.map(r => Math.floor((releases[r][1] || 0) / 10) * 10)));
    const firstYear = artists.map(a => Math.min(...a.albums.map(r => releases[r][1] || 9999), 9999));
    const FAMILY = { shoegaze: ['shoegaze', '#c2487f'], dream_pop: ['dreamPop', '#3f74d6'], other: ['other', '#b07a12'], '': ['', '#8b8496'] };
    const FACETS = {
      tags: { all: byCount(artists.flatMap(a => a.tags)), has: (i, v) => artists[i].tags.includes(v), say: tag },
      era: { one: true, all: ERAS.map(String), has: (i, v) => decades[i].has(+v), say: v => t('eraName', v) },
      family: { one: true, all: ['shoegaze', 'dream_pop', 'other'], has: (i, v) => artists[i].family === v, say: v => t(FAMILY[v][0]) },
      lands: { or: true, all: byCount(artists.map(a => a.country).filter(Boolean)), has: (i, v) => artists[i].country === v, say: v => country(v), few: 10 },
      fame: { one: true, all: ['0', '1', '2', '3'], has: (i, v) => artists[i].heard >= FAME[v][0] && artists[i].heard < FAME[v][1], say: v => t('fame')[v] },
      shops: { all: ['apple', 'spotify', 'youtube', 'bandcamp'], has: (i, v) => !!artists[i].links?.[v], say: v => SERVICES.find(x => x[0] === v)[1] },
    };
    const none = () => Object.fromEntries(Object.keys(FACETS).map(k => [k, []]));
    let only = none(), picked = null, listed = false, order = 'heard', wide = false;      // wide：国家全部列出来
    const fits = (i, skip) => Object.entries(FACETS).every(([k, f]) => k === skip || !only[k].length || only[k][f.or ? 'some' : 'every'](v => f.has(i, v)));
    const all = artists.map((_, i) => i);
    let everyone = all;                                         // 筛选和列表从哪些乐队里挑：场景页只算它的成员
    const gather = k => {
      const next = k === undefined ? all : inScene[k];
      if (next === everyone) return;
      everyone = next;
      if (picked) sift({}); else if (listed) drawKey();
    };
    const drawKey = () => {
      $('key').querySelectorAll('[data-f]').forEach(b => b.setAttribute('aria-pressed', only.family.includes(b.dataset.f)));
      $('eras').innerHTML = (I18N.lang === 'en' ? '' : `<em aria-hidden="true">${t('era')}</em>`) + ERAS.map(d => `<button type="button" data-d="${d}" aria-pressed="${only.era.includes(String(d))}" title="${t('eraHelp', d)}" aria-label="${t('eraHelp', d)}">${t('eraShort', d)}</button>`).join('');
      $('unfilter').hidden = !picked; if (picked) { $('unfilter').textContent = `${t('bands', picked.size)} ×`; $('unfilter').setAttribute('aria-label', t('unfilter', picked.size)); }
      const words = [...only.tags.map(tag), ...only.tags.length ? [] : only.family.map(FACETS.family.say), ...only.era.map(FACETS.era.say), only.lands.map(FACETS.lands.say).join(' / ')].filter(Boolean);
      if (words.length) $('mark').innerHTML = words.map(esc).join('<br>');       // 地图底下的大字；取消筛选时先淡出，字留着
      $('mark').classList.toggle('on', !!words.length); if (words.length) $('mark').classList.toggle('many', words.join('').length > 12 || words.length > 2);
      $('asMap').setAttribute('aria-pressed', !listed); $('asList').setAttribute('aria-pressed', listed);
      drawRoll();
    };

    // ── 列表和它的筛选面板 ──
    const drawFacets = () => {
      const chosen = Object.values(only).flat().length, n = picked ? picked.size : everyone.length;
      $('sifter').innerHTML = `${t('sift')}${chosen ? ` <b>${chosen}</b>` : ''}`;
      $('facets').innerHTML = `<div class="tally"><strong role="status">${t('bands', n)}</strong><button type="button" class="wipe"${chosen ? '' : ' hidden'}>${t('wipe')}</button></div>` + Object.entries(FACETS).map(([k, f]) => {
        const pool = everyone.filter(i => fits(i, f.one || f.or ? k : ''));       // 选上它之后会剩几支
        const shown = f.few && !wide ? f.all.filter((v, x) => x < f.few || only[k].includes(v)) : f.all;
        return `<section role="group" aria-label="${t('facet')[k]}"><h4>${t('facet')[k]}</h4><div>${shown.map(v => { const on = only[k].includes(v), left = pool.filter(i => f.has(i, v)).length;
          return `<button type="button" data-k="${k}" data-v="${esc(v)}" aria-pressed="${on}"${left || on ? '' : ' disabled'}>${k === 'family' ? `<i style="background:${FAMILY[v][1]}"></i>` : ''}${esc(f.say(v))}<span>${left}</span></button>`; }).join('')}${f.few ? `<button type="button" class="wider">${t(wide ? 'fewer' : 'wider')}</button>` : ''}</div></section>`;
      }).join('') + `<button type="button" class="pill strong done">${t('showBands', n)}</button>`;
    };
    const drawRoll = () => {
      $('roll').hidden = !listed; $('roll').parentElement.classList.toggle('list', listed); $('sky').inert = listed;
      if (!listed) return;
      $('sorter').innerHTML = ['heard', 'name', 'year'].map(k => `<option value="${k}"${k === order ? ' selected' : ''}>${t('orders')[k]}</option>`).join('');
      drawFacets();
      const some = everyone.filter(i => !picked || picked.has(i)), byName = (a, b) => artists[a].name.localeCompare(artists[b].name, I18N.locale), byHeard = (a, b) => artists[b].heard - artists[a].heard;
      some.sort(order === 'name' ? byName : order === 'year' ? (a, b) => firstYear[a] - firstYear[b] || byHeard(a, b) : byHeard);
      $('rows').innerHTML = some.map(i => { const a = artists[i], year = firstYear[i] < 9999 ? firstYear[i] : '';
        return `<li><a href="#${a.id}"><i style="background:${FAMILY[a.family][1]}"></i><span><strong${langOf(i)}>${esc(a.name)}</strong><small>${esc([latin(a), place(a)].filter(Boolean).join(' · ') || t('noPlaceYet'))}</small><small class="styles">${esc(t('list', a.tags.slice(0, 3).map(tag)))}</small></span>${order === 'year' ? `<b>${year}</b>` : a.heard ? `<b title="${esc(heard(a).replace(/<[^>]+>/g, ''))}">${a.heard.toLocaleString('en')}</b>` : ''}</a></li>`; }).join('') || `<li class="nobody">${t('nobody')}</li>`;
    };
    const sift = change => {
      only = { ...only, ...change };
      picked = Object.values(only).some(l => l.length) ? new Set(everyone.filter(i => fits(i))) : null;
      map.filter(picked); if (picked && everyone === all) map.whole();
      drawKey(); $('rows').scrollTop = 0;
    };
    const flip = (k, v) => sift({ [k]: only[k].includes(v) ? only[k].filter(x => x !== v) : FACETS[k].one ? [v] : [...only[k], v] });
    const explore = zh => {                                     // 全屏看一种曲风的所有乐队
      const from = placesOf(current) ? lastSound : current;       // 从世界地图或场景页出来，才看得到全部乐队
      if (from !== current || sceneNo.has(from)) go(sceneNo.has(from) ? '' : from);
      widen(true); sift({ ...none(), tags: [zh] });
    };
    const again = (box, key) => box.querySelector(key)?.focus({ preventScroll: true });      // 重画之后，焦点回到刚才那个按钮
    $('key').addEventListener('click', e => {
      const b = e.target.closest('button');
      if (!b) return;
      if (b.id === 'unfilter') { sift(none()); $('wide').focus({ preventScroll: true }); }
      else if (b.dataset.d) { flip('era', b.dataset.d); again($('eras'), `[data-d="${b.dataset.d}"]`); }
      else flip('family', b.dataset.f);
    });
    $('facets').addEventListener('click', e => {
      const b = e.target.closest('button'), top = $('facets').scrollTop;
      if (!b) return;
      if (b.matches('.done')) { $('roll').classList.remove('open'); $('sifter').setAttribute('aria-expanded', false); return $('sifter').focus(); }
      if (b.matches('.wipe')) { sift(none()); again($('facets'), 'button:not([hidden],:disabled)'); }
      else if (b.matches('.wider')) { wide = !wide; drawFacets(); again($('facets'), '.wider'); }
      else { flip(b.dataset.k, b.dataset.v); again($('facets'), `[data-k="${b.dataset.k}"][data-v="${CSS.escape(b.dataset.v)}"]`); }
      $('facets').scrollTop = top;
    });
    $('sifter').onclick = () => $('sifter').setAttribute('aria-expanded', $('roll').classList.toggle('open'));
    $('sorter').onchange = () => { order = $('sorter').value; drawRoll(); $('rows').scrollTop = 0; };
    $('asMap').onclick = () => { listed = false; drawKey(); }; $('asList').onclick = () => { listed = true; drawKey(); };

    I18N.onchange = () => { const box = document.querySelector('.full'); close(); render(); drawKey(); drawSaved(); if (box) widen(true, box); };
    drawKey(); drawSaved(); route();
    if (!current && !calm() && 'IntersectionObserver' in window) {
      map.wait();
      const look = new IntersectionObserver(([e]) => { if (e.isIntersecting) { look.disconnect(); map.dawn(); } }, { threshold: .15 });
      look.observe($('sky'));
    }
    if (matchMedia('(hover:hover)').matches) q.focus({ preventScroll: true });

    // 网页更新时保留正在输入的文字
    window.claude?.hot?.snapshot(() => ({ q: q.value }));
    window.claude?.hot?.ready?.(d => { if (d?.q) { q.value = d.q; if (document.activeElement === q) suggest(); } });
  }
}
