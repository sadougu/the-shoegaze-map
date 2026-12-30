// 界面语言：中文、英文、日文。加一种语言 = 在 UI 里加一份，并在 WORDS、REGIONS 的每行末尾加一列。
//   I18N.t(键, ...参数)   界面文字          I18N.tag / region / reason(中文)   数据里的中文 -> 当前语言
// 数据（曲风、推荐理由、地图分区）存的是中文，显示时才翻译，所以换语言不用重新生成。乐队名保持原文；日文歌在英文界面里显示乐队自己的英文名，见 app.js 的 titled。
const I18N = (() => {
  const LANGS = ['zh', 'en', 'ja'], TAG = { zh: 'zh-CN', en: 'en', ja: 'ja' };
  const licence = '<a href="https://creativecommons.org/licenses/by-nc-sa/3.0/">CC BY-NC-SA 3.0</a>';
  const geonames = '<a href="https://www.geonames.org/">GeoNames</a>（<a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>）';
  const repo = (path, text) => `<a href="https://github.com/sadougu/the-shoegaze-map${path}">${text}</a>`;
  const plural = (n, one) => `${n.toLocaleString('en')} ${one}${n === 1 ? '' : 's'}`;

  const UI = {
    zh: {
      surprise: '随便来一首', surpriseCity: '随便去一座城市', saved: '收藏', save: w => `收藏：${w}`, unsave: w => `取消收藏：${w}`, share: '分享这一页', copied: '链接已复制', notCopied: '没能复制，请从地址栏复制',
      savedSongs: '歌曲', savedBands: '乐队', savedEmpty: '还没有收藏。点歌名旁的书签，就会出现在这里。', savedWhere: '收藏只存在这台设备的浏览器里，不会上传。',
      copyList: '复制歌单', listCopied: '已复制', csv: '下载 CSV', clearSaved: '清空', cleared: '已清空。', undo: '撤销', shut: '关闭', saveAll: n => `收藏这 ${n} 首`, allSaved: '这些都收藏了',
      viewMode: '地图或列表', viewMap: '地图', viewList: '列表', onMap: '在曲风地图上看', order: '排序', orders: { heard: '按听众数', name: '按名字', year: '发片先后' }, sift: '筛选', wipe: '清除筛选', wider: '更多…', fewer: '收起', showBands: n => `看这 ${n} 支乐队`, nobody: '没有同时符合这些条件的乐队。', noPlaceYet: '地点不明',
      facet: { tags: '曲风', era: '年代', family: '大类', lands: '国家/地区', fame: '听众', shops: '能直达' }, fame: ['10 万以上', '1 万到 10 万', '1 千到 1 万', '1 千以下'],
      era: '年代', eraName: d => `${d} 年代`, eraShort: d => String(d).slice(2), eraHelp: d => `${d} 年代发过唱片的乐队`, unfilter: n => `${n} 支乐队，取消筛选`, tagHelp: w => `看所有${w}乐队`,
      secBands: '乐队', secTags: '曲风', secScenes: '场景', scene: '场景', openScene: '点开看介绍', sceneFrom: y => `${y} 年起`, stars: '代表乐队', sceneRest: n => `其余 ${n} 支`, otherScenes: '其他场景', sceneNote: '分区是按相似度自动划出来的，名字是我们取的，和通行的流派划分不完全一样。', sceneArt: '图：', sceneFree: '公有领域。', sceneRead: '资料：', secPlaces: '地点', secAlbums: '唱片', secSongs: '歌曲', findPlace: '找城市或国家', noPlace: '没有找到这个地点。', score: v => `相似度 ${v}，满分 100`,
      home: '回到首页', intro: '选一首你喜欢的歌，找到和它最像的歌。<br>423 支自赏和梦幻流行乐队，可以按曲风看，也可以按城市看。', try: '试试',
      tile1: '相似歌曲', tile1x: '综合声音、流派、年代等，列出最像的 20 首和理由',
      tile2x: '越相似，离得越近；还能按年代、曲风看',
      tile3: '可直达 Apple Music', tile3x: '多数也能直达 Spotify 和 Bandcamp',
      mapLead: '每个点是一支乐队，越相似，离得越近。拖动、缩放，点一支乐队看它的唱片和相近的乐队。',
      navSound: '曲风地图', navWorld: '世界地图', tile4x: '看乐队来自哪些城市；点城市看当地乐队',
      worldHelp: '世界地图：按城市标出乐队。方向键移动，加减号缩放；旁边的列表有同样的内容。',
      worldNote: (c, p, x) => `${c} 支乐队的地点，其中 ${p} 支精确到城市。点圆或下面的城市，看当地有哪些乐队。${x ? `另有 ${x} 支地点不明。` : ''}`,
      keyCity: '城市', keyRough: '只知道国家或州省', keySize: '圆越大，乐队越多', bands: n => `${n} 支乐队`, all: '看所有城市',
      rough: '（具体城市不详）', basis: { based: '所在地', formed: '成立地', born: '出生地' }, more: n => `等 ${n} 支`,
      ask: '搜歌曲、乐队、唱片、城市、曲风', matches: '搜索结果', loading: '载入中',
      mapHelp: '曲风地图：曲风相近的乐队排在一起。方向键移动，加减号缩放；也可以用搜索框找乐队。',
      widen: '全屏看地图', narrow: '退出全屏', zoomIn: '放大', zoomOut: '缩小', whole: '看全图',
      shoegaze: '自赏', dreamPop: '梦幻流行', other: '其他曲风', scale: '越近越相似，点越大听众越多',
      similar: '最相似的歌', kin: '同一支乐队里最像的', near: '相近的乐队',
      song: '歌曲', album: '唱片', artist: '艺人', open: w => `打开：${w}`, openAlbum: w => `打开所在的唱片：${w}`, find: w => `搜索：${w}`,
      noYear: '年份未知', formed: y => `${y} 年成立`, heard: n => `<strong>${n.toLocaleString('en')}</strong> 位 ListenBrainz 用户听过`, unheard: '没有听众数据', count: (r, s) => `${r} 张唱片，${s} 首歌`,
      none: (a, s) => `没有找到。库里有 ${a} 位艺人、${s.toLocaleString('en')} 首歌。`,
      note: '这支乐队没有声音数据，结果只依据流派、年代、场景、人员等资料，分不清它的哪首歌更像。',
      noteKin: '这首歌没有声音数据，用同一支乐队年份最近的几首歌来估计它的声音。',
      retry: '重试', noData: '页面没有载入完整', needFiles: '有文件没有载入，可能是网络中断了。', noList: '这首歌的推荐没有载入。',
      foot: '关于数据和链接',
      foot1: '实心按钮和玫红色链接直达该平台的页面；歌曲没有自己的页面时，打开它所在的唱片。其余打开该平台的搜索结果。',
      foot2: '相似度综合声音、流派、年代、场景和共同人员算出：0 分是随便挑两首歌的水平，100 分是各项完全一致。一半多的歌有声音数据，其余多数用同一支乐队的其他歌估计。每支乐队只列最像的一首，同一支乐队的歌另列一栏。',
      foot3: `声音：AcousticBrainz；歌曲：the-shoegaze-library、MusicBrainz（流派标签 ${licence}）；听众数：ListenBrainz；城市坐标：Wikidata、${geonames}；地形和国界：Natural Earth，国界仅作示意；背景图：Gemini 生成，场景页的画作和照片属于公有领域，出处见各页。`,
      issues: `推荐乐队、发现错误，欢迎提 ${repo('/issues', 'Issue')}`, starFoot: repo('', '在 GitHub 点个星'), notes: repo('/blob/main/RELEASE_NOTES.zh-CN.md', '更新记录'),
      star: `找到喜欢的歌了？${repo('', '在 GitHub 给这张星图点颗星')}，让更多人看到它。`,
      version: { live: '现场', demo: 'Demo', remix: '混音', acoustic: '不插电', instrumental: '器乐' }, brackets: v => `（${v}）`,
      kind: { album: '专辑', ep: 'EP', mini_album: '迷你专辑', single: '单曲', compilation: '合辑', reissue: '再版', split: '合作唱片', live: '现场专辑', demo: 'Demo' },
      list: words => words.join('、'), place: (country, city) => [country, city].filter(Boolean).join(' '),
    },
    en: {
      surprise: 'Surprise me', surpriseCity: 'Take me to a random city', saved: 'Saved', save: w => `Save: ${w}`, unsave: w => `Remove from saved: ${w}`, share: 'Share this page', copied: 'Link copied', notCopied: 'Couldn’t copy. Please copy it from the address bar',
      savedSongs: 'Songs', savedBands: 'Bands', savedEmpty: 'Nothing saved yet. Click the bookmark beside a song and it will show up here.', savedWhere: 'Saved only in this browser on this device. Nothing is uploaded.',
      copyList: 'Copy list', listCopied: 'Copied', csv: 'Download CSV', clearSaved: 'Clear', cleared: 'Cleared.', undo: 'Undo', shut: 'Close', saveAll: n => `Save ${n === 1 ? 'this song' : `these ${n} songs`}`, allSaved: 'All saved',
      viewMode: 'Map or list', viewMap: 'Map', viewList: 'List', onMap: 'See it on the sound map', order: 'Order', orders: { heard: 'Most heard', name: 'A–Z', year: 'Oldest first' }, sift: 'Filter', wipe: 'Clear all', wider: 'More…', fewer: 'Fewer', showBands: n => `Show ${plural(n, 'band')}`, nobody: 'No band matches all of these.', noPlaceYet: 'Place unknown',
      facet: { tags: 'Style', era: 'Era', family: 'Family', lands: 'Country / region', fame: 'Listeners', shops: 'Direct links' }, fame: ['100,000 or more', '10,000 to 100,000', '1,000 to 10,000', 'Under 1,000'],
      era: 'Era', eraName: d => `${d}s`, eraShort: d => `${String(d).slice(2)}s`, eraHelp: d => `Bands with a record from the ${d}s`, unfilter: n => `${plural(n, 'band')}, clear the filter`, tagHelp: w => `See every ${w} band`,
      secBands: 'Bands', secTags: 'Genres', secScenes: 'Scenes', scene: 'Scene', openScene: 'Click to read about it', sceneFrom: y => `since ${y}`, stars: 'Key bands', sceneRest: n => `The other ${n}`, otherScenes: 'Other scenes', sceneNote: 'The areas are drawn automatically by similarity and named by us, so they don’t match the usual genre lines exactly.', sceneArt: 'Picture: ', sceneFree: 'Public domain.', sceneRead: 'Sources: ', secPlaces: 'Places', secAlbums: 'Records', secSongs: 'Songs', findPlace: 'Find a city or country', noPlace: 'No such place on the map.', score: v => `Similarity ${v} out of 100`,
      home: 'Back to the start page', intro: 'Pick a song you love and find the ones most like it.<br>423 shoegaze and dream pop bands, on a map by similarity and a map by city.', try: 'Try',
      tile1: 'Similar songs', tile1x: 'The 20 closest matches by sound, genre, era and more, with the reasons why',
      tile2x: 'The more alike, the closer they sit. Filter by era or genre',
      tile3: 'Direct to Apple Music', tile3x: 'Most also open directly on Spotify and Bandcamp',
      mapLead: 'Each dot is a band, and the more alike two bands are, the closer they sit. Drag, zoom, and click a band to see its records and its neighbours.',
      navSound: 'Sound map', navWorld: 'World map', tile4x: 'See which cities bands come from. Click a city for its bands',
      worldHelp: 'World map with bands placed by city. Arrow keys move, plus and minus zoom. The list beside it has the same content.',
      worldNote: (c, p, x) => `Where ${c} bands come from; ${p} are placed to the city. Click a circle, or a city below, to see its bands.${x ? ` The location of ${x} more is unknown.` : ''}`,
      keyCity: 'City', keyRough: 'Only country or region known', keySize: 'Bigger = more bands', bands: n => plural(n, 'band'), all: 'Show all cities',
      rough: ' (city unknown)', basis: { based: 'based here', formed: 'formed here', born: 'born here' }, more: n => `and more, ${n} in all`,
      ask: 'Song, band, record, city, genre', matches: 'Search results', loading: 'Loading',
      mapHelp: 'Sound map: bands that sound alike sit together. Arrow keys move, plus and minus zoom. You can also find a band with the search box.',
      widen: 'Open the map full screen', narrow: 'Close full screen', zoomIn: 'Zoom in', zoomOut: 'Zoom out', whole: 'Show the whole map',
      shoegaze: 'Shoegaze', dreamPop: 'Dream pop', other: 'Other genres', scale: 'Closer = more alike, bigger = more listeners',
      similar: 'Most similar songs', kin: 'Closest by the same band', near: 'Similar bands',
      song: 'Song', album: 'Album', artist: 'Artist', open: w => `Open: ${w}`, openAlbum: w => `Open the album with: ${w}`, find: w => `Search: ${w}`,
      noYear: 'year unknown', formed: y => `formed ${y}`, heard: n => `<strong>${n.toLocaleString('en')}</strong> ${n === 1 ? 'listener' : 'listeners'} on ListenBrainz`, unheard: 'No listener data', count: (r, s) => `${plural(r, 'release')}, ${plural(s, 'song')}`,
      none: (a, s) => `No match. The library has ${plural(a, 'artist')} and ${plural(s, 'song')}.`,
      note: 'There is no sound data for this band, so the matches use only genre, era, scene and people. They can’t tell its songs apart by sound.',
      noteKin: 'There is no sound data for this song, so its sound is estimated from the band’s songs closest to it in time.',
      retry: 'Try again', noData: 'The page didn’t load fully', needFiles: 'Some files are missing. The connection may have dropped.', noList: 'The matches for this song didn’t load.',
      foot: 'About the data and links',
      foot1: 'Solid buttons and rose-coloured links open that service’s own page, or the album when a song has no page of its own. The others open its search results.',
      foot2: 'Similarity combines sound, genre, era, scene and shared people: 0 is what two songs picked at random would score, 100 is a match on every count. Just over half the songs have sound data; most of the rest borrow it from the same band’s other songs. Each band appears once with its closest song, and songs by the same band are listed separately.',
      foot3: `Sound: AcousticBrainz. Songs: the-shoegaze-library, MusicBrainz (genre tags ${licence}). Listeners: ListenBrainz. City coordinates: Wikidata, ${geonames}. Terrain and borders: Natural Earth; borders are only for orientation. Background images: made with Gemini; the pictures on scene pages are in the public domain and credited there.`,
      issues: `Suggest a band or report a mistake: ${repo('/issues', 'open an issue')}`, starFoot: repo('', 'Star it on GitHub'), notes: repo('/blob/main/RELEASE_NOTES.md', 'Release notes'),
      star: `Found something you like? ${repo('', 'Give this map a star on GitHub')} and help more people find it.`,
      version: { live: 'live', demo: 'demo', remix: 'remix', acoustic: 'acoustic', instrumental: 'instrumental' }, brackets: v => ` (${v})`,
      kind: { album: 'album', ep: 'EP', mini_album: 'mini-album', single: 'single', compilation: 'compilation', reissue: 'reissue', split: 'split', live: 'live album', demo: 'demo' },
      list: words => words.join(', '), place: (country, city) => [city, country].filter(Boolean).join(', '),
    },
    ja: {
      surprise: 'おまかせで1曲', surpriseCity: 'おまかせで都市へ', saved: '保存リスト', save: w => `保存：${w}`, unsave: w => `保存を取り消す：${w}`, share: 'このページを共有', copied: 'リンクをコピーしました', notCopied: 'コピーできませんでした。アドレス欄からコピーしてください',
      savedSongs: '曲', savedBands: 'バンド', savedEmpty: 'まだ何も保存していません。曲名の横のしおりを押すと、ここに並びます。', savedWhere: '保存先はこの端末のブラウザだけです。アップロードはしません。',
      copyList: 'リストをコピー', listCopied: 'コピーしました', csv: 'CSV を保存', clearSaved: 'すべて消す', cleared: 'すべて消しました。', undo: '元に戻す', shut: '閉じる', saveAll: n => `この${n}曲を保存`, allSaved: 'すべて保存済み',
      viewMode: 'マップかリスト', viewMap: 'マップ', viewList: 'リスト', onMap: '音の地図で見る', order: '並べ替え', orders: { heard: '人気順', name: '名前順', year: '古い順' }, sift: '絞込', wipe: 'すべて解除', wider: 'もっと見る', fewer: '閉じる', showBands: n => `${n}組を見る`, nobody: '条件をすべて満たすバンドはありません。', noPlaceYet: '場所は不明',
      facet: { tags: 'ジャンル', era: '年代', family: '大きな分類', lands: '国・地域', fame: 'リスナー数', shops: '直接リンク' }, fame: ['10万人以上', '1万〜10万人', '1千〜1万人', '1千人未満'],
      era: '年代', eraName: d => `${d}年代`, eraShort: d => String(d).slice(2), eraHelp: d => `${d}年代に作品を出したバンド`, unfilter: n => `${n}組、絞り込みを解除`, tagHelp: w => `${w}のバンドをすべて見る`,
      secBands: 'バンド', secTags: 'ジャンル', secScenes: 'シーン', scene: 'シーン', openScene: '押すと紹介が見られます', sceneFrom: y => `${y}年から`, stars: '代表的なバンド', sceneRest: n => `ほかの${n}組`, otherScenes: 'ほかのシーン', sceneNote: '区分けは似ている度合いから自動で決め、名前はこちらで付けたものです。一般的なジャンル分けとは少し違います。', sceneArt: '画像：', sceneFree: 'パブリックドメイン。', sceneRead: '参考：', secPlaces: '場所', secAlbums: '作品', secSongs: '曲', findPlace: '都市や国を探す', noPlace: 'その場所は見つかりませんでした。', score: v => `類似度 ${v}点（100点満点）`,
      home: 'トップに戻る', intro: '好きな曲を選ぶと、いちばん似ている曲が見つかります。<br>シューゲイザーとドリームポップの423組を、2種類の地図で見られます。', try: '例',
      tile1: '似ている曲', tile1x: '音、ジャンル、年代などから、近い20曲と理由を表示',
      tile2x: '似ているほど近くに。年代やジャンルでも見られます',
      tile3: 'Apple Music へ直行', tile3x: '多くは Spotify や Bandcamp にも直行できます',
      mapLead: '点のひとつひとつがバンドです。似ているほど近くに並んでいます。動かして、拡大して、気になるバンドを押すと作品と近いバンドが見られます。',
      navSound: '音の地図', navWorld: '世界地図', tile4x: 'バンドの出身都市がわかります。都市を押すと地元のバンド一覧',
      worldHelp: '世界地図：バンドを都市ごとに表示しています。矢印キーで移動、プラスとマイナスで拡大・縮小。横の一覧にも同じ内容があります。',
      worldNote: (c, p, x) => `${c}組の場所を表示しています。そのうち${p}組は都市までわかっています。円か下の都市を押すと、地元のバンドが見られます。${x ? `ほかに${x}組は場所が不明です。` : ''}`,
      keyCity: '都市', keyRough: '国や州だけ判明', keySize: '円が大きいほどバンドが多い', bands: n => `${n}組`, all: 'すべての都市を見る',
      rough: '（都市は不明）', basis: { based: '拠点', formed: '結成地', born: '出身地' }, more: n => `ほか、計${n}組`,
      ask: '曲・バンド・作品・都市・ジャンル', matches: '検索結果', loading: '読み込み中',
      mapHelp: '音の地図：曲調の近いバンドが集まっています。矢印キーで移動、プラスとマイナスで拡大・縮小。検索欄からもバンドを探せます。',
      widen: 'マップを全画面で見る', narrow: '全画面を閉じる', zoomIn: '拡大', zoomOut: '縮小', whole: '全体を表示',
      shoegaze: 'シューゲイザー', dreamPop: 'ドリームポップ', other: 'その他', scale: '近いほど似ていて、点が大きいほどリスナーが多い',
      similar: 'よく似ている曲', kin: '同じバンドで近い曲', near: '近いバンド',
      song: '曲', album: 'アルバム', artist: 'アーティスト', open: w => `開く：${w}`, openAlbum: w => `収録アルバムを開く：${w}`, find: w => `検索：${w}`,
      noYear: '年不明', formed: y => `${y}年結成`, heard: n => `<strong>${n.toLocaleString('en')}</strong> 人が ListenBrainz で再生`, unheard: 'リスナー数のデータなし', count: (r, s) => `${r}作品・${s}曲`,
      none: (a, s) => `見つかりませんでした。収録しているのは${a}組のアーティスト、${s.toLocaleString('en')}曲です。`,
      note: 'このバンドには音のデータがないため、ジャンル・年代・シーン・人物の情報だけで選んでいます。曲ごとの音の違いは反映されません。',
      noteKin: 'この曲には音のデータがないため、同じバンドの年代が近い曲から音を推定しています。',
      retry: '再試行', noData: 'ページを最後まで読み込めませんでした', needFiles: '読み込めなかったファイルがあります。通信が途切れたのかもしれません。', noList: 'この曲のおすすめを読み込めませんでした。',
      foot: 'データとリンクについて',
      foot1: '塗りつぶしのボタンとローズ色のリンクは、各サービスの該当ページを直接開きます。曲のページがないときは収録アルバムを開きます。それ以外は検索結果を開きます。',
      foot2: '類似度は、音、ジャンル、年代、シーン、共通する人物から計算しています。0点は無作為に選んだ2曲の水準、100点はすべての項目が一致した場合です。音のデータがあるのは半分強の曲で、残りの多くは同じバンドのほかの曲から推定しています。1組につき最も近い1曲だけを載せ、同じバンドの曲は別の欄にまとめています。',
      foot3: `音：AcousticBrainz／曲：the-shoegaze-library、MusicBrainz（ジャンルタグは ${licence}）／リスナー数：ListenBrainz／都市の座標：Wikidata、${geonames}／地形と国境：Natural Earth（国境は目安です）／背景画像：Gemini で生成。シーンのページの絵と写真はパブリックドメインで、出典は各ページにあります`,
      issues: `バンドの推薦やまちがいの報告は ${repo('/issues', 'Issue')} へどうぞ`, starFoot: repo('', 'GitHub で星をつける'), notes: repo('/blob/main/RELEASE_NOTES.ja.md', '更新履歴'),
      star: `好きな曲は見つかりましたか？${repo('', 'GitHub でこの星図に星をつけて')}もらえると、ほかの人にも見つけてもらいやすくなります。`,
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
    LANGS, UI,
    get lang() { return lang; },
    get locale() { return TAG[lang]; },
    t: (key, ...values) => { const v = UI[lang][key]; return typeof v === 'function' ? v(...values) : v; },
    tag: zh => words.get(zh)?.[column()] ?? zh,                 // 没有译文时显示原文，不留空
    scenes: zh => areas.get(zh) || [zh],
    names: zh => words.get(zh) || [zh],                          // 三种语言的叫法，给搜索用
    region: zh => areas.get(zh)?.[column()] ?? zh,
    reason: zh => {
      if (lang === 'zh') return zh;
      const text = UI[lang].list(zh.split('、').map(part => {
        const m = /^(和这支乐队的)?声音很像（前 (\d+)%）$/.exec(part);
        return m ? (lang === 'en' ? `sounds ${m[1] ? 'like this band' : 'alike'} (top ${m[2]}%)` : `${m[1] ? 'このバンドと' : ''}音が似ている（上位${m[2]}%）`) : part.split('+').map(api.tag).join(' + ');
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
