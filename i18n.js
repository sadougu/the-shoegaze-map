// 界面语言：中文、英文、日文。加一种语言 = 在 UI 里加一份，并在 WORDS、REGIONS 的每行末尾加一列。
//   I18N.t(键, ...参数)   界面文字          I18N.tag / region / reason(中文)   数据里的中文 -> 当前语言
// 数据（曲风、推荐理由、地图分区）存的是中文，显示时才翻译，所以换语言不用重新生成。歌名、乐队名保持原文。
const I18N = (() => {
  const LANGS = ['zh', 'en', 'ja'], TAG = { zh: 'zh-CN', en: 'en', ja: 'ja' };
  const licence = '<a href="https://creativecommons.org/licenses/by-nc-sa/3.0/">CC BY-NC-SA 3.0</a>';
  const geonames = '<a href="https://www.geonames.org/">GeoNames</a>（<a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>）';
  const plural = (n, one) => `${n.toLocaleString('en')} ${one}${n === 1 ? '' : 's'}`;

  const UI = {
    zh: {
      home: '回到首页', intro: '选一首你喜欢的歌，找到和它最像的歌。<br>419 支自赏和梦幻流行乐队，可以按曲风看，也可以按城市看。', try: '试试',
      tile1: '相似歌曲', tile1x: '综合声音、流派、年代等，列出最像的 20 首和理由',
      tile2x: '越相似，离得越近；点乐队看它的唱片',
      tile3: '可直达 Apple Music', tile3x: 'YouTube Music 和 Bandcamp 打开搜索结果',
      mapLead: '每个点是一支乐队，越相似，离得越近。拖动、缩放，点一支乐队看它的唱片和相近的乐队。',
      navSound: '曲风地图', navWorld: '世界地图', tile4x: '看乐队来自哪些城市；点城市看当地乐队',
      worldHelp: '世界地图：按城市标出乐队。方向键移动，加减号缩放；旁边的列表有同样的内容。',
      worldNote: (c, p, x) => `${c} 支乐队的地点，其中 ${p} 支精确到城市。点圆或下面的城市，看当地有哪些乐队。${x ? `另有 ${x} 支地点不明。` : ''}`,
      keyCity: '城市', keyRough: '只知道国家或州省', keySize: '圆越大，乐队越多', bands: n => `${n} 支乐队`, all: '看所有城市',
      rough: '（具体城市不详）', basis: { based: '所在地', formed: '成立地', born: '出生地' }, more: n => `等 ${n} 支`,
      ask: '输入歌名或艺人', matches: '匹配的艺人和歌', loading: '载入中',
      mapHelp: '曲风地图：曲风相近的乐队排在一起。方向键移动，加减号缩放；也可以用搜索框找乐队。',
      widen: '全屏看地图', narrow: '退出全屏', zoomIn: '放大', zoomOut: '缩小', whole: '看全图',
      shoegaze: '自赏', dreamPop: '梦幻流行', other: '其他曲风', uncategorized: '未分类', scale: '越近越相似，点越大听众越多',
      allEras: '全部年代', era80s: '80年代', era90s: '90年代', era00s: '00年代', era10s: '10年代', era20s: '20年代',
      subgenre: '细分曲风', allSubgenres: '全部细分曲风', reset: '重置',
      filterGenre: '按曲风大类筛选', filterEra: '按年代筛选', filterSubgenre: '按细分曲风筛选',
      filterSong: '筛选相似歌曲', filterWorld: '筛选城市和国家',
      similar: '最相似的歌', fresh: '排除同一艺人', studioOnly: '仅录音室版', audioOnly: '仅有声音数据',
      songCount: (n, total) => `${n} / ${total} 首`,
      noMatches: total => `当前筛选隐藏了全部 ${total} 首相似歌曲。`,
      worldFilter: '筛选城市或国家',
      worldCount: (p, b) => `${p} 个地点 · ${b} 支乐队`,
      noPlaces: '没有符合筛选条件的城市或乐队。',
      near: '相近的乐队',
      song: '歌曲', album: '唱片', artist: '艺人', open: w => `打开：${w}`, find: w => `搜索：${w}`,
      noYear: '年份未知', formed: y => `${y} 年成立`, heard: n => `<strong>${n.toLocaleString('en')}</strong> 位 ListenBrainz 用户听过`, unheard: '没有听众数据', count: (r, s) => `${r} 张唱片，${s} 首歌`,
      none: (a, s) => `没有找到。库里有 ${a} 位艺人、${s.toLocaleString('en')} 首歌。`,
      note: '这首歌没有声音数据，结果只依据流派、年代、场景、人员等资料，分不清同一张专辑里哪首更像。',
      retry: '重试', noData: '页面没有载入完整', needFiles: '有文件没有载入，可能是网络中断了。', noList: '这首歌的推荐没有载入。',
      foot: '关于数据和链接',
      foot1: '实心按钮和玫红色链接直达该平台的页面；其余打开该平台的搜索结果。',
      foot2: '相似度满分 100，综合声音、流派、年代、场景和共同人员算出；一半多的歌有声音数据，其余只看后几项。每位艺人最多出现两首。',
      foot3: `声音：AcousticBrainz；歌曲：the-shoegaze-library、MusicBrainz（流派标签 ${licence}）；听众数：ListenBrainz；城市坐标：Wikidata、${geonames}；地形和国界：Natural Earth，国界仅作示意；背景图：Gemini 生成。`,
      version: { live: '现场', demo: 'Demo', remix: '混音', acoustic: '不插电', instrumental: '器乐' }, brackets: v => `（${v}）`,
      kind: { album: '专辑', ep: 'EP', mini_album: '迷你专辑', single: '单曲', compilation: '合辑', reissue: '再版', split: '合作唱片', live: '现场专辑', demo: 'Demo' },
      list: words => words.join('、'), place: (country, city) => [country, city].filter(Boolean).join(' '),
    },
    en: {
      home: 'Back to the start page', intro: 'Pick a song you love and find the ones most like it.<br>419 shoegaze and dream pop bands, on a map by similarity and a map by city.', try: 'Try',
      tile1: 'Similar songs', tile1x: 'The 20 closest matches by sound, genre, era and more, with the reasons why',
      tile2x: 'The more alike, the closer they sit. Click a band for its records',
      tile3: 'Direct to Apple Music', tile3x: 'YouTube Music and Bandcamp open their search results',
      mapLead: 'Each dot is a band, and the more alike two bands are, the closer they sit. Drag, zoom, and click a band to see its records and its neighbours.',
      navSound: 'Sound map', navWorld: 'World map', tile4x: 'See which cities bands come from. Click a city for its bands',
      worldHelp: 'World map with bands placed by city. Arrow keys move, plus and minus zoom. The list beside it has the same content.',
      worldNote: (c, p, x) => `Where ${c} bands come from; ${p} are placed to the city. Click a circle, or a city below, to see its bands.${x ? ` The location of ${x} more is unknown.` : ''}`,
      keyCity: 'City', keyRough: 'Only country or region known', keySize: 'Bigger = more bands', bands: n => plural(n, 'band'), all: 'Show all cities',
      rough: ' (city unknown)', basis: { based: 'based here', formed: 'formed here', born: 'born here' }, more: n => `and more, ${n} in all`,
      ask: 'Song or artist', matches: 'Matching artists and songs', loading: 'Loading',
      mapHelp: 'Sound map: bands that sound alike sit together. Arrow keys move, plus and minus zoom. You can also find a band with the search box.',
      widen: 'Open the map full screen', narrow: 'Close full screen', zoomIn: 'Zoom in', zoomOut: 'Zoom out', whole: 'Show the whole map',
      shoegaze: 'Shoegaze', dreamPop: 'Dream pop', other: 'Other genres', uncategorized: 'Uncategorized', scale: 'Closer = more alike, bigger = more listeners',
      allEras: 'All eras', era80s: '80s', era90s: '90s', era00s: '00s', era10s: '10s', era20s: '20s',
      subgenre: 'Subgenre', allSubgenres: 'All subgenres', reset: 'Reset',
      filterGenre: 'Filter by genre family', filterEra: 'Filter by decade', filterSubgenre: 'Filter by subgenre',
      filterSong: 'Filter similar songs', filterWorld: 'Filter cities and countries',
      similar: 'Most similar songs', fresh: 'Hide same artist', studioOnly: 'Studio only', audioOnly: 'Audio data only',
      songCount: (n, total) => `${n} / ${total}`,
      noMatches: total => `No matches among the ${total} similar songs fit these filters.`,
      worldFilter: 'Filter city or country',
      worldCount: (p, b) => `${plural(p, 'place')} · ${plural(b, 'band')}`,
      noPlaces: 'No cities or bands match these filters.',
      near: 'Similar bands',
      song: 'Song', album: 'Album', artist: 'Artist', open: w => `Open: ${w}`, find: w => `Search: ${w}`,
      noYear: 'year unknown', formed: y => `formed ${y}`, heard: n => `<strong>${n.toLocaleString('en')}</strong> ${n === 1 ? 'listener' : 'listeners'} on ListenBrainz`, unheard: 'No listener data', count: (r, s) => `${plural(r, 'release')}, ${plural(s, 'song')}`,
      none: (a, s) => `No match. The library has ${plural(a, 'artist')} and ${plural(s, 'song')}.`,
      note: 'There is no sound data for this song, so the matches use only genre, era, scene and people. They can’t tell which track on an album is closest.',
      retry: 'Try again', noData: 'The page didn’t load fully', needFiles: 'Some files are missing. The connection may have dropped.', noList: 'The matches for this song didn’t load.',
      foot: 'About the data and links',
      foot1: 'Solid buttons and rose-coloured links open that service’s own page. The others open its search results.',
      foot2: 'Similarity is out of 100, from sound, genre, era, scene and shared people. Just over half the songs have sound data; the rest use the other signals. Each artist appears at most twice.',
      foot3: `Sound: AcousticBrainz. Songs: the-shoegaze-library, MusicBrainz (genre tags ${licence}). Listeners: ListenBrainz. City coordinates: Wikidata, ${geonames}. Terrain and borders: Natural Earth; borders are only for orientation. Background images: made with Gemini.`,
      version: { live: 'live', demo: 'demo', remix: 'remix', acoustic: 'acoustic', instrumental: 'instrumental' }, brackets: v => ` (${v})`,
      kind: { album: 'album', ep: 'EP', mini_album: 'mini-album', single: 'single', compilation: 'compilation', reissue: 'reissue', split: 'split', live: 'live album', demo: 'demo' },
      list: words => words.join(', '), place: (country, city) => [city, country].filter(Boolean).join(', '),
    },
    ja: {
      home: 'トップに戻る', intro: '好きな曲を選ぶと、いちばん似ている曲が見つかります。<br>シューゲイザーとドリームポップの419組を、2種類の地図で見られます。', try: '例',
      tile1: '似ている曲', tile1x: '音、ジャンル、年代などから、近い20曲と理由を表示',
      tile2x: '似ているほど近くに。バンドを押すと作品一覧',
      tile3: 'Apple Music へ直行', tile3x: 'YouTube Music と Bandcamp は検索結果を開きます',
      mapLead: '点のひとつひとつがバンドです。似ているほど近くに並んでいます。動かして、拡大して、気になるバンドを押すと作品と近いバンドが見られます。',
      navSound: '音の地図', navWorld: '世界地図', tile4x: 'バンドの出身都市がわかります。都市を押すと地元のバンド一覧',
      worldHelp: '世界地図：バンドを都市ごとに表示しています。矢印キーで移動、プラスとマイナスで拡大・縮小。横の一覧にも同じ内容があります。',
      worldNote: (c, p, x) => `${c}組の場所を表示しています。そのうち${p}組は都市までわかっています。円か下の都市を押すと、地元のバンドが見られます。${x ? `ほかに${x}組は場所が不明です。` : ''}`,
      keyCity: '都市', keyRough: '国や州だけ判明', keySize: '円が大きいほどバンドが多い', bands: n => `${n}組`, all: 'すべての都市を見る',
      rough: '（都市は不明）', basis: { based: '拠点', formed: '結成地', born: '出身地' }, more: n => `ほか、計${n}組`,
      ask: '曲名・アーティスト名を入力', matches: '一致するアーティストと曲', loading: '読み込み中',
      mapHelp: '音の地図：曲調の近いバンドが集まっています。矢印キーで移動、プラスとマイナスで拡大・縮小。検索欄からもバンドを探せます。',
      widen: 'マップを全画面で見る', narrow: '全画面を閉じる', zoomIn: '拡大', zoomOut: '縮小', whole: '全体を表示',
      shoegaze: 'シューゲイザー', dreamPop: 'ドリームポップ', other: 'その他', uncategorized: '未分類', scale: '近いほど似ていて、点が大きいほどリスナーが多い',
      allEras: '全年代', era80s: '80年代', era90s: '90年代', era00s: '00年代', era10s: '10年代', era20s: '20年代',
      subgenre: 'サブジャンル', allSubgenres: 'すべてのサブジャンル', reset: 'リセット',
      filterGenre: 'ジャンル大分類で絞り込み', filterEra: '年代で絞り込み', filterSubgenre: 'サブジャンルで絞り込み',
      filterSong: '似ている曲を絞り込み', filterWorld: '都市・国で絞り込み',
      similar: 'よく似ている曲', fresh: '同じアーティストを除く', studioOnly: 'スタジオ音源のみ', audioOnly: '音データありのみ',
      songCount: (n, total) => `${n} / ${total}曲`,
      noMatches: total => `表示対象の${total}曲の中に条件に合う曲がありません。`,
      worldFilter: '都市名・国名で絞り込み',
      worldCount: (p, b) => `${p}か所・${b}組`,
      noPlaces: '条件に合う都市やバンドが見つかりません。',
      near: '近いバンド',
      song: '曲', album: 'アルバム', artist: 'アーティスト', open: w => `開く：${w}`, find: w => `検索：${w}`,
      noYear: '年不明', formed: y => `${y}年結成`, heard: n => `<strong>${n.toLocaleString('en')}</strong> 人が ListenBrainz で再生`, unheard: 'リスナー数のデータなし', count: (r, s) => `${r}作品・${s}曲`,
      none: (a, s) => `見つかりませんでした。収録しているのは${a}組のアーティスト、${s.toLocaleString('en')}曲です。`,
      note: 'この曲には音のデータがないため、ジャンル・年代・シーン・人物の情報だけで選んでいます。同じアルバムのどの曲がより近いかは区別できません。',
      retry: '再試行', noData: 'ページを最後まで読み込めませんでした', needFiles: '読み込めなかったファイルがあります。通信が途切れたのかもしれません。', noList: 'この曲のおすすめを読み込めませんでした。',
      foot: 'データとリンクについて',
      foot1: '塗りつぶしのボタンとローズ色のリンクは、各サービスの該当ページを直接開きます。それ以外は検索結果を開きます。',
      foot2: '類似度は100点満点で、音、ジャンル、年代、シーン、共通する人物から計算しています。音のデータがあるのは半分強の曲で、残りはそれ以外の指標だけを使います。1組につき最大2曲まで表示します。',
      foot3: `音：AcousticBrainz／曲：the-shoegaze-library、MusicBrainz（ジャンルタグは ${licence}）／リスナー数：ListenBrainz／都市の座標：Wikidata、${geonames}／地形と国境：Natural Earth（国境は目安です）／背景画像：Gemini で生成`,
      version: { live: 'ライブ', demo: 'デモ', remix: 'リミックス', acoustic: 'アコースティック', instrumental: 'インスト' }, brackets: v => `（${v}）`,
      kind: { album: 'アルバム', ep: 'EP', mini_album: 'ミニアルバム', single: 'シングル', compilation: 'コンピレーション', reissue: '再発盤', split: 'スプリット', live: 'ライブ盤', demo: 'デモ' },
      list: words => words.join('、'), place: (country, city) => [country, city].filter(Boolean).join(' '),
    },
  };

  // 曲风（build_db.py 的 TAGS）和推荐理由（recommend.py 的 why）：中文、英文、日文
  const WORDS = [
    ['自赏', 'shoegaze', 'シューゲイザー'], ['梦幻流行', 'dream pop', 'ドリームポップ'], ['噪音流行', 'noise pop', 'ノイズポップ'],
    ['噪音摇滚', 'noise rock', 'ノイズロック'], ['黑金自赏', 'blackgaze', 'ブラックゲイズ'], ['另类摇滚', 'alternative rock', 'オルタナティブロック'],
    ['独立摇滚', 'indie rock', 'インディーロック'], ['独立流行', 'indie pop', 'インディーポップ'], ['吉他流行', 'guitar pop', 'ギターポップ'],
    ['叮当流行', 'jangle pop', 'ジャングルポップ'], ['低保真', 'lo-fi', 'ローファイ'], ['后摇', 'post-rock', 'ポストロック'],
    ['后朋克', 'post-punk', 'ポストパンク'], ['金属', 'metal', 'メタル'], ['垃圾摇滚', 'grunge', 'グランジ'],
    ['朋克/硬核', 'punk/hardcore', 'パンク／ハードコア'], ['情绪摇滚', 'emo', 'エモ'], ['慢核', 'slowcore', 'スロウコア'],
    ['迷幻', 'psychedelic', 'サイケデリック'], ['电子', 'electronic', 'エレクトロニック'], ['合成器流行', 'synth-pop', 'シンセポップ'],
    ['冷潮', 'chillwave', 'チルウェイヴ'], ['氛围', 'ambient', 'アンビエント'], ['英伦摇滚', 'Britpop', 'ブリットポップ'],
    ['民谣', 'folk', 'フォーク'], ['日本流行', 'J-pop', 'J-POP'], ['摇滚', 'rock', 'ロック'],
    ['同专辑', 'same album', '同じアルバム'], ['同艺人', 'same artist', '同じアーティスト'], ['同城', 'same city', '同じ街'],
    ['同国场景', 'same country', '同じ国'], ['有共同人员', 'people in common', '共通のメンバーや制作者'],
    ['年代相近', 'same era', '年代が近い'], ['时长相近', 'similar length', '長さが近い'],
  ];
  // 地图分区（build_map.py 的 REGIONS）
  const REGIONS = [
    ['日韩新世代', 'New Japan & Korea', '日韓の新世代'], ['日本 90–00 年代', 'Japan, 1990s–2000s', '日本 90〜00年代'],
    ['华语自赏', 'Chinese-language scene', '中国語圏シューゲイザー'], ['英国 90 年代', 'UK, 1990s', '英国 90年代'],
    ['英国与欧洲新声', 'New UK & Europe', '英国・欧州の新世代'], ['00–10 年代复兴', '2000s–2010s revival', '00〜10年代リバイバル'],
    ['黑金自赏与后摇', 'Blackgaze & post-rock', 'ブラックゲイズとポストロック'], ['世界各地新声', 'New voices worldwide', '世界各地の新世代'],
    ['北美梦幻流行', 'North American dream pop', '北米ドリームポップ'], ['美国噪音自赏', 'US noise & shoegaze', '米国ノイズ系シューゲイザー'],
    ['美国 90 年代', 'US, 1990s', '米国 90年代'], ['美国新自赏', 'New US shoegaze', '米国の新世代'],
  ];
  const table = rows => new Map(rows.map(r => [r[0], r])), words = table(WORDS), areas = table(REGIONS);

  let lang;
  try { lang = localStorage.getItem('lang'); } catch {}
  if (!LANGS.includes(lang)) lang = (navigator.languages || [navigator.language]).map(l => l.slice(0, 2)).find(l => LANGS.includes(l)) || 'en';
  const column = () => LANGS.indexOf(lang);

  const api = {
    LANGS, UI, TAGS: WORDS.slice(0, 27).map(r => r[0]),
    get lang() { return lang; },
    get locale() { return TAG[lang]; },
    t: (key, ...values) => { const v = UI[lang][key]; return typeof v === 'function' ? v(...values) : v; },
    tag: zh => words.get(zh)?.[column()] ?? zh,                 // 没有译文时显示原文，不留空
    region: zh => areas.get(zh)?.[column()] ?? zh,
    reason: zh => {
      if (lang === 'zh') return zh;
      const text = UI[lang].list(zh.split('、').map(part => {
        const m = /^声音很像（前 (\d+)%）$/.exec(part);
        return m ? (lang === 'en' ? `sounds alike (top ${m[1]}%)` : `音が似ている（上位${m[1]}%）`) : part.split('+').map(api.tag).join(' + ');
      }));
      return text[0].toUpperCase() + text.slice(1);
    },
    onchange: () => {},
    set(next) {
      lang = next;
      try { localStorage.setItem('lang', lang); } catch {}
      apply(); api.onchange();
    },
  };

  // 页面上写死的文字：data-t 是内容，data-label 是给读屏软件的名字；都来自上面的 UI，不含外部数据
  function apply() {
    document.documentElement.lang = TAG[lang];
    document.querySelectorAll('[data-t]').forEach(el => { el.innerHTML = api.t(el.dataset.t); });
    document.querySelectorAll('[data-label]').forEach(el => {
      const text = api.t(el.dataset.label);
      el.setAttribute('aria-label', text);
      if (el.matches('input')) el.placeholder = text;
      if (el.matches('button')) el.title = text;
    });
    document.querySelectorAll('[data-lang]').forEach(b => b.setAttribute('aria-pressed', b.dataset.lang === lang));
  }
  if (typeof document !== 'undefined') {
    apply();
    document.querySelectorAll('[data-lang]').forEach(b => b.addEventListener('click', () => api.set(b.dataset.lang)));
  }
  return api;
})();
if (typeof module !== 'undefined') module.exports = I18N;
