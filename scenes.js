// 曲风地图上 12 个分区的介绍。键是分区的中文名（build_map.py 的 REGIONS），成员由 build_map.py 算出，这里只写介绍和代表乐队。
//   id     网址里的名字：#scene-uk-1990s，图片是 assets/scenes/<id>.webp
//   dark   图片偏暗，标题用白字；at 是图片裁切时对准的位置
//   art    图片：作者、标题、年份、收藏处、出处。全部是公有领域或 CC0，见 docs/images.md
//   stars  代表乐队，按这个顺序；about 三种语言，自己写的；from 资料来源
const SCENES = {
  '英国 90 年代': {
    id: 'uk-1990s', dark: true, at: '50% 40%',
    art: ['J. M. W. Turner', 'The Burning of the Houses of Lords and Commons', '1835', 'Cleveland Museum of Art', 'https://www.clevelandart.org/art/1942.647'],
    stars: ['my bloody valentine', 'Slowdive', 'Ride', 'Lush', 'Cocteau Twins', 'The Jesus and Mary Chain'],
    about: {
      zh: '自赏从这里开始。八十年代末，一批英国和爱尔兰乐队把吉他叠成一整面墙，人声埋在里面，台上只顾低头踩效果器，于是有了 shoegaze（盯鞋）这个半开玩笑的名字。他们多半来自伦敦、牛津和雷丁一带，常去看彼此的演出，唱片大多出在 Creation 和 4AD；1991 年《Melody Maker》干脆管他们叫“自我庆祝的圈子”。同年的《Loveless》成了标杆，可没过几年，油渍摇滚和英伦摇滚就盖过了他们。',
      en: 'This is where shoegaze began. In the late 1980s a run of British and Irish bands stacked guitars into a solid wall, buried the voices inside it, and spent their gigs looking down at their effects pedals, which earned them a half-mocking name. Many came from London, Oxford and Reading, turned up at one another’s shows, and released records on Creation or 4AD. In 1991 Melody Maker called them “the scene that celebrates itself”. Loveless, from the same year, became the benchmark, but grunge and Britpop soon drowned them out.',
      ja: 'シューゲイザーはここから始まりました。1980年代の終わり、イギリスとアイルランドのバンドがギターを壁のように重ね、声をその中に沈め、足元のエフェクターばかり見て演奏したことから、からかい半分にこう呼ばれます。多くはロンドン、オックスフォード、レディング周辺の出身で、互いのライブに通い、作品は Creation や 4AD から出ていました。1991年、Melody Maker 誌は彼らを「自分たちを祝うシーン」と呼びます。同年の『Loveless』が基準になりますが、まもなくグランジとブリットポップに押し流されました。' },
    from: [['Wikipedia: Shoegaze', 'https://en.wikipedia.org/wiki/Shoegaze'], ['Uncut', 'https://uncut.co.uk/features/going-blank-history-shoegaze-102240/2'], ['Wikipedia: Loveless', 'https://en.wikipedia.org/wiki/Loveless_(album)']],
  },
  '美国 90 年代': {
    id: 'us-1990s', at: '60% 62%',
    art: ['Fitz Henry Lane', 'Harbor of Boston, with the City in the Distance', 'c. 1846–47', 'Cleveland Museum of Art', 'https://www.clevelandart.org/art/2004.35'],
    stars: ['Mazzy Star', 'Galaxie 500', 'Yo La Tengo', 'Drop Nineteens', 'Swirlies', 'Duster'],
    about: {
      zh: '在九十年代的美国，同样的声音更常被叫作“梦幻流行”。波士顿是重镇：Galaxie 500 用慢速和回声打了底，1990 年 Drop Nineteens 和 Swirlies 先后在这里成立，一个更硬朗，一个更古怪。西岸的 Mazzy Star 走得最远，慵懒的《Fade into You》成了那个年代少有的大热单曲。比起英国同行，他们更靠近独立摇滚、慢核和迷幻民谣，彼此也谈不上一个圈子。',
      en: 'In 1990s America the same sound more often went by the name dream pop. Boston was a stronghold: Galaxie 500 had laid the ground with slow tempos and echo, and in 1990 both Drop Nineteens and Swirlies formed there, one tougher, the other stranger. Out west, Mazzy Star travelled furthest, and the languid “Fade into You” became one of the few real hits of the style. These bands leaned closer to indie rock, slowcore and psychedelic folk than their British cousins, and never quite formed a single scene.',
      ja: '1990年代のアメリカでは、同じ音が「ドリームポップ」と呼ばれることのほうが多くありました。拠点のひとつがボストンです。Galaxie 500 がゆっくりしたテンポと残響で下地を作り、1990年には Drop Nineteens と Swirlies がこの街で結成されました。前者は骨太で、後者は一風変わっています。西海岸の Mazzy Star はもっとも遠くまで届き、気だるい「Fade into You」はこのスタイルには珍しいヒット曲になりました。イギリス勢に比べ、インディーロックやスロウコア、サイケデリックなフォークに近く、ひとつのシーンと呼べるほどまとまってはいませんでした。' },
    from: [['Wikipedia: Drop Nineteens', 'https://en.wikipedia.org/wiki/Drop_Nineteens'], ['Bandcamp Daily', 'https://daily.bandcamp.com/scene-report/nineties-indie-rock-boston-list'], ['Wikipedia: Mazzy Star', 'https://en.wikipedia.org/wiki/Mazzy_Star']],
  },
  '日本 90–00 年代': {
    id: 'japan-1990s-2000s', at: '50% 30%',
    art: ['歌川広重', '三島 朝霧', 'c. 1833', 'The Metropolitan Museum of Art', 'https://www.metmuseum.org/art/collection/search/36520'],
    stars: ['SUPERCAR', 'フィッシュマンズ', 'COALTAR OF THE DEEPERS', 'cruyff in the bedroom', 'Spangle call Lilli line', '死んだ僕の彼女'],
    about: {
      zh: '1991 年底 my bloody valentine 第一次到日本演出，种子就此落下。COALTAR OF THE DEEPERS 同年成立，把自赏和激流金属、电子乐搅在一起；1998 年起步的 cruyff in the bedroom 则专心守着吉他音墙。SUPERCAR 从喧闹的吉他出发，2000 年的《Futurama》之后，电子乐成了主角。Fishmans 出身雷鬼和 dub，不算自赏，但那种漂浮感让他们和这一带离得很近。',
      en: 'My Bloody Valentine first played Japan at the end of 1991, and the seed was planted. COALTAR OF THE DEEPERS, formed that same year, stirred shoegaze together with thrash metal and electronics, while cruyff in the bedroom, who started in 1998, stayed loyal to the wall of guitars. SUPERCAR set out with noisy guitars, and from Futurama in 2000 electronics took the lead. Fishmans came out of reggae and dub and were never a shoegaze band, but their floating quality puts them close by.',
      ja: '1991年の終わりに my bloody valentine が初来日し、種がまかれました。同じ年に結成された COALTAR OF THE DEEPERS は、シューゲイザーにスラッシュメタルやエレクトロニカを混ぜ合わせます。1998年に始まった cruyff in the bedroom は、ギターの轟音をまっすぐに守り続けました。SUPERCAR は轟音ギターから出発し、2000年の『Futurama』からは電子音が主役になります。フィッシュマンズはレゲエとダブの出身でシューゲイザーではありませんが、あの浮遊感のおかげで、地図ではすぐ近くにいます。' },
    from: [['TOKION', 'https://tokion.jp/en/2021/05/06/my-bloody-valentine/'], ['World Literature Today', 'https://worldliteraturetoday.org/blog/culture/japanese-shoegaze-revival-toby-isaac'], ['Wikipedia: Supercar', 'https://en.wikipedia.org/wiki/Supercar_(band)']],
  },
  '00–10 年代复兴': {
    id: '2000s-2010s-revival', dark: true, at: '45% 40%',
    art: ['Johan Christian Dahl', 'Copenhagen Harbor by Moonlight', '1846', 'The Metropolitan Museum of Art', 'https://www.metmuseum.org/art/collection/search/439343'],
    stars: ['The Radio Dept.', 'Broadcast', 'Engineers', 'Amusement Parks on Fire', 'Pia Fraus', 'Air Formation'],
    about: {
      zh: '《Loveless》之后，自赏冷清了将近十年。进入两千年代，欧洲的新乐队把它捡了起来，声音往往更干净、更轻快，媒体叫它 nu gaze，这个词据说出自 My Vitriol 主唱 2001 年的一句玩笑。瑞典隆德的 The Radio Dept. 用 2003 年的《Lesser Matters》把噪音裹进柔软的流行旋律；伯明翰的 Broadcast 从老电子乐和六十年代迷幻里找灵感；塔林的 Pia Fraus 则让爱沙尼亚也有了自己的梦幻吉他。',
      en: 'After Loveless, shoegaze went quiet for the best part of a decade. In the 2000s new European bands picked it up again, often cleaner and lighter on their feet. The press called it nu gaze, a term usually traced to a joke by My Vitriol’s singer in 2001. The Radio Dept., from Lund in Sweden, wrapped noise in soft pop melodies on Lesser Matters in 2003. Broadcast, from Birmingham, drew on early electronics and 1960s psychedelia, and Pia Fraus gave Tallinn dreamy guitars of its own.',
      ja: '『Loveless』のあと、シューゲイザーは十年近く静まり返ります。2000年代に入ると、ヨーロッパの新しいバンドがふたたび拾い上げました。音はより澄んでいて軽やかなことが多く、メディアは「ニューゲイザー」と呼びます。この言葉は、2001年に My Vitriol のボーカルが口にした冗談が元だとされています。スウェーデンのルンド出身の The Radio Dept. は、2003年の『Lesser Matters』でノイズを柔らかなメロディーに包みました。バーミンガムの Broadcast は初期の電子音楽と60年代サイケに着想を得て、Pia Fraus はタリンの街に夢見心地のギターを鳴らしました。' },
    from: [['Wikipedia: Nu gaze', 'https://en.wikipedia.org/wiki/Nu_gaze'], ['FLOOD', 'https://floodmagazine.com/215049/where-did-shoegaze-go-between-2000-and-2010/'], ['Wikipedia: Lesser Matters', 'https://en.wikipedia.org/wiki/Lesser_Matters']],
  },
  '黑金自赏与后摇': {
    id: 'blackgaze-post-rock', dark: true, at: '30% 78%',
    art: ['Caspar David Friedrich', 'Two Men Contemplating the Moon', 'c. 1825–30', 'The Metropolitan Museum of Art', 'https://www.metmuseum.org/art/collection/search/438417'],
    stars: ['Alcest', 'Amesoeurs', 'Les Discrets', 'Jesu', 'Boris', 'Lantlôs'],
    about: {
      zh: '把黑金属的急鼓和嘶吼，泡进自赏的光晕里，就是黑金自赏。源头通常追到法国人 Neige：他在 2000 年用 Alcest 之名做黑金属，几年后转向自赏，2007 年的《Souvenirs d’un autre monde》给这种声音定了型，身边的 Amesoeurs 和 Les Discrets 也走在同一条路上。另一头是更慢、更重的一路：Godflesh 解散后成立的 Jesu、东京的 Boris。2013 年美国 Deafheaven 的《Sunbather》让它真正出圈，他们在地图上落在旁边的美国分区。',
      en: 'Take the blast beats and screams of black metal and steep them in the glow of shoegaze, and you get blackgaze. It is usually traced to Neige, a Frenchman who started Alcest as a black metal project in 2000 and turned towards shoegaze a few years later. Souvenirs d’un autre monde set the template in 2007, with Amesoeurs and Les Discrets close at hand. A slower, heavier strand runs alongside it: Jesu, formed after Godflesh split, and Boris from Tokyo. Deafheaven’s Sunbather brought the style to a wide audience in 2013; on this map they sit next door, among the American bands.',
      ja: 'ブラックメタルの激しいドラムと叫びを、シューゲイザーの光の中に浸したのがブラックゲイズです。源流とされるのはフランスの Neige。2000年に Alcest をブラックメタルのプロジェクトとして始め、数年後にシューゲイザーへ向かいました。2007年の『Souvenirs d’un autre monde』が形を決め、すぐそばに Amesoeurs や Les Discrets がいます。もう一方には、もっと遅く重い流れがあります。Godflesh の解散後に生まれた Jesu、東京の Boris です。2013年の Deafheaven『Sunbather』で広く知られるようになりましたが、彼らは地図では隣のアメリカ側にいます。' },
    from: [['Wikipedia: Blackgaze', 'https://en.wikipedia.org/wiki/Blackgaze'], ['Kerrang!', 'https://kerrang.com/a-marriage-of-metal-extremity-and-atmospheric-dreaminess'], ['Louder', 'https://loudersound.com/features/how-alcest-invented-blackgaze-bringing-spirituality-to-black-metal']],
  },
  '美国噪音自赏': {
    id: 'us-noise', at: '60% 55%',
    art: ['William Merritt Chase', 'Gray Day on the Bay', 'c. 1886', 'Cleveland Museum of Art', 'https://www.clevelandart.org/art/1957.423'],
    stars: ['A Place to Bury Strangers', 'Asobi Seksu', 'DIIV', 'Deafheaven', 'Nothing', 'Whirr'],
    about: {
      zh: '这一片把音量推到了头。2002 年前后的纽约，A Place to Bury Strangers 以震耳的现场出名，Asobi Seksu 则在噪音里放进甜美的歌声，让冷清已久的自赏重新有人听。到了一〇年代，费城的 Nothing、加州的 Whirr 等一批乐队带着朋克和金属的底子进来，声音更厚更沉；旧金山起家的 Deafheaven 干脆接上了黑金属。布鲁克林的 DIIV 是柔和的一端，吉他清亮，回声很长。',
      en: 'This corner turns the volume all the way up. In New York in the early 2000s, A Place to Bury Strangers became known for punishing live shows, while Asobi Seksu set sweet vocals inside the noise and helped bring listeners back to a style that had gone quiet. In the 2010s a wave of bands with roots in punk and metal made it thicker and heavier, among them Nothing from Philadelphia and Whirr from California, and Deafheaven, who began in San Francisco, joined it to black metal. Brooklyn’s DIIV sit at the gentler end, with bright guitars and long echoes.',
      ja: '音量を限界まで上げた一帯です。2000年代初めのニューヨークで、A Place to Bury Strangers は耳をつんざくライブで知られるようになり、Asobi Seksu はノイズの中に甘い歌声を置いて、しばらく静かだったこの音楽に聴き手を呼び戻しました。2010年代には、パンクやメタルを土台に持つバンドが加わり、音はさらに厚く重くなります。フィラデルフィアの Nothing、カリフォルニアの Whirr などです。サンフランシスコで始まった Deafheaven はブラックメタルとつなげてしまいました。ブルックリンの DIIV は穏やかな側にいて、ギターは明るく、残響が長く伸びます。' },
    from: [['Stereogum', 'https://stereogum.com/2209014/the-new-wave-of-american-shoegaze/columns/sounding-board'], ['FLOOD', 'https://floodmagazine.com/215049/where-did-shoegaze-go-between-2000-and-2010/'], ['Wikipedia: A Place to Bury Strangers', 'https://en.wikipedia.org/wiki/A_Place_to_Bury_Strangers']],
  },
  '北美梦幻流行': {
    id: 'north-american-dream-pop', dark: true, at: '50% 55%',
    art: ['Frederic Edwin Church', 'Twilight in the Wilderness', '1860', 'Cleveland Museum of Art', 'https://www.clevelandart.org/art/1965.233'],
    stars: ['Beach House', 'Cigarettes After Sex', 'Washed Out', 'Wild Nothing', 'Alvvays', 'Men I Trust'],
    about: {
      zh: '噪音退到远处，留下的是旋律、合成器和一层柔光。巴尔的摩的 Beach House 用 2010 年的《Teen Dream》让梦幻流行重新成为热门词；前一年夏天，Washed Out 的《Feel It All Around》带起了 chillwave，像一卷褪色的度假录像带。Wild Nothing 也在 2009 年从弗吉尼亚的大学城起步，很快被厂牌 Captured Tracks 签下。后来的 Cigarettes After Sex、多伦多的 Alvvays 和蒙特利尔的 Men I Trust，把这种声音带给了更多人。',
      en: 'The noise falls back here, leaving melody, synthesizers and a layer of soft light. Beach House, from Baltimore, put dream pop back into circulation with Teen Dream in 2010. The summer before, Washed Out’s “Feel It All Around” had set off chillwave, like a faded holiday tape. Wild Nothing also started in 2009, in a Virginia college town, and were soon signed by Captured Tracks. Later Cigarettes After Sex, Alvvays in Toronto and Men I Trust in Montreal took the sound to a far bigger audience.',
      ja: 'ノイズは遠くへ退き、メロディーとシンセサイザー、そして柔らかな光が残ります。ボルチモアの Beach House は2010年の『Teen Dream』で、ドリームポップをふたたび注目の言葉にしました。その前年の夏には Washed Out の「Feel It All Around」がチルウェイヴの火付け役になります。色あせた休暇のビデオのような音です。Wild Nothing も2009年にバージニア州の大学町で始まり、すぐに Captured Tracks と契約しました。その後、Cigarettes After Sex、トロントの Alvvays、モントリオールの Men I Trust が、この響きをさらに多くの人へ届けています。' },
    from: [['Wikipedia: Beach House', 'https://en.wikipedia.org/wiki/Beach_House'], ['Wikipedia: Chillwave', 'https://en.wikipedia.org/wiki/Chillwave'], ['Wikipedia: Dream pop', 'https://en.wikipedia.org/wiki/Dream_pop']],
  },
  '日韩新世代': {
    id: 'new-japan-korea', dark: true, at: '60% 40%',
    art: ['小林清親', '池の端花火', '1881', 'The Metropolitan Museum of Art', 'https://www.metmuseum.org/art/collection/search/712976'],
    stars: ['きのこ帝国', '羊文学', 'For Tracy Hyde', '揺らぎ', 'MASS OF THE FERMENTING DREGS', '明日の叙景'],
    about: {
      zh: '一〇年代以来最热闹的一片，几乎全是日本乐队。很多人听日本自赏是从 きのこ帝国 开始的，他们在 2012 年推出《渦になる》；For Tracy Hyde 把自赏和日本流行乐揉得很亮，影响了后来一批新人；羊文学则一路走到了主流。这里的边界很松：神户的 MASS OF THE FERMENTING DREGS 带着后硬核的冲劲，明日の叙景 从黑金属出发，RAY 是一支把自赏当招牌的偶像团体。近年短视频和流媒体又替它们找来了大批海外听众。',
      en: 'The busiest patch of the map since the 2010s, and almost all of it Japanese. For many listeners the way in was Kinoko Teikoku, who released Uzu ni Naru in 2012. For Tracy Hyde gave shoegaze a bright J-pop shine that shaped the bands after them, and Hitsujibungaku went all the way to the mainstream. The borders are loose: MASS OF THE FERMENTING DREGS, from Kobe, have the drive of post-hardcore, Asunojokei start from black metal, and RAY are an idol group with shoegaze as their calling card. Short videos and streaming have since brought them a large audience abroad.',
      ja: '2010年代以降でいちばんにぎやかな一帯で、ほとんどが日本のバンドです。2012年に『渦になる』を出した きのこ帝国 は、多くの人にとって入り口になりました。For Tracy Hyde はシューゲイザーとJ-POPを明るく溶け合わせ、あとに続くバンドに影響を与えます。羊文学はメインストリームまで駆け上がりました。境目はゆるやかです。神戸の MASS OF THE FERMENTING DREGS にはポストハードコアの勢いがあり、明日の叙景 はブラックメタルから出発し、RAY はシューゲイザーを看板に掲げるアイドルグループです。近年はショート動画と配信を通じて、海外にも多くの聴き手がいます。' },
    from: [['World Literature Today', 'https://worldliteraturetoday.org/blog/culture/japanese-shoegaze-revival-toby-isaac'], ['Tokyo Weekender', 'https://www.tokyoweekender.com/entertainment/music/for-tracy-hyde-japanese-shoegaze-royalty/'], ['Wikipedia: Ray', 'https://en.wikipedia.org/wiki/Ray_(girl_group)']],
  },
  '华语自赏': {
    id: 'chinese-language', at: '40% 50%',
    art: ['米友仁', '雲山圖', '1130', 'Cleveland Museum of Art', 'https://www.clevelandart.org/art/1933.220'],
    stars: ['缺省', 'Lucid Express', 'Forsaken Autumn', 'The White Tulips', 'RUBUR', 'City Flanker'],
    about: {
      zh: '“自赏”这个译名带着点自嘲：低着头，像是只演给自己看。国内的自赏乐队两千年代中期才陆续出现，一〇年代中期最热闹。上海的 Forsaken Autumn 成立于 2011 年，成员还办起了东亚自赏音乐节；厦门 The White Tulips 2015 年的《Fondle》后来重发了黑胶；2016 年在北京成立的缺省，从自赏慢慢走向梦幻流行；香港则有 Lucid Express。圈子不大，靠生煎唱片这样的小厂牌和合辑连在一起。',
      en: 'The Chinese name for shoegaze, zishang, means something like admiring oneself, a small joke about bands who look down and seem to play for nobody else. Groups devoted to it only appeared on the mainland in the mid-2000s, and the mid-2010s were the liveliest years. Forsaken Autumn formed in Shanghai in 2011, and a member went on to found the East Asia Shoegaze Festival. The White Tulips, from Xiamen, made Fondle in 2015, later reissued on vinyl. Default, formed in Beijing in 2016, drifted from shoegaze towards dream pop, and Hong Kong has Lucid Express. It is a small circle, held together by labels such as Shengjian Records and by compilations.',
      ja: '中国語ではシューゲイザーを「自賞」と呼びます。うつむいて、自分のためだけに演奏しているように見える、という軽い自嘲を含んだ訳語です。中国大陸に専門のバンドが現れたのは2000年代半ばで、2010年代半ばがもっともにぎやかでした。上海の Forsaken Autumn は2011年に結成され、メンバーは東アジアのシューゲイザー・フェスも立ち上げます。アモイの The White Tulips が2015年に出した『Fondle』は、のちにアナログ盤で再発されました。2016年に北京で結成された 缺省 は、シューゲイザーから少しずつドリームポップへ。香港には Lucid Express がいます。小さな輪ですが、生煎唱片のようなレーベルとコンピレーションがつないでいます。' },
    from: [['Concrete Avalanche', 'https://jakenewby.substack.com/p/a-beginners-guide-to-chinese-shoegaze'], ['Sixth Tone', 'https://www.sixthtone.com/news/1000854']],
  },
  '世界各地新声': {
    id: 'new-voices-worldwide', dark: true, at: '78% 40%',
    art: ['NASA Earth Observatory / NOAA', 'City Lights 2012', '2012', 'NASA', 'https://images.nasa.gov/details/GSFC_20171208_Archive_e001589'],
    stars: ['Parannoul', 'Asian Glow', 'Hatchie', 'Fazerdaze', 'Just Mustard', 'Slow Crush'],
    about: {
      zh: '这一片不靠地理，靠网络。首尔的 Parannoul 一直用化名，2021 年独自做出的《To See the Next Part of the Dream》从网上传遍各地；同年他和韩国的 Asian Glow、巴西的 sonhos tomam conta 合出了一张分轨专辑，三个人分处两个大洲。澳大利亚的 Hatchie、新西兰的 Fazerdaze 偏向明亮的梦幻流行，爱尔兰的 Just Mustard 和比利时的 Slow Crush 则更阴沉。自赏早已不属于某个城市。',
      en: 'What holds this patch together is the internet, not geography. Parannoul, from Seoul, works under a pseudonym; To See the Next Part of the Dream, a one-person record from 2021, travelled the world online. Later that year came a split album with Asian Glow, also from South Korea, and sonhos tomam conta from Brazil. Hatchie in Australia and Fazerdaze in New Zealand lean towards bright dream pop, while Just Mustard from Ireland and Slow Crush from Belgium are darker. Shoegaze no longer belongs to any one city.',
      ja: 'この一帯をつないでいるのは、地理ではなくインターネットです。ソウルの Parannoul は本名を伏せて活動しています。2021年にひとりで作った『To See the Next Part of the Dream』は、ネットを通じて世界に広まりました。同じ年には、韓国の Asian Glow、ブラジルの sonhos tomam conta とスプリット・アルバムも出しています。オーストラリアの Hatchie とニュージーランドの Fazerdaze は明るいドリームポップ寄り、アイルランドの Just Mustard とベルギーの Slow Crush はもっと暗い音です。シューゲイザーは、もうどこかひとつの街のものではありません。' },
    from: [['Wikipedia: Parannoul', 'https://en.wikipedia.org/wiki/Parannoul'], ['Wikipedia: Downfall of the Neon Youth', 'https://en.wikipedia.org/wiki/Downfall_of_the_Neon_Youth'], ['Stereogum', 'https://www.stereogum.com/2164978/parannoul-asian-glow-sonhos-tomam-conta/music']],
  },
  '英国与欧洲新声': {
    id: 'new-uk-europe', at: '50% 40%',
    art: ['James McNeill Whistler', 'Nocturne: The Thames at Battersea', '1878', 'The Metropolitan Museum of Art', 'https://www.metmuseum.org/art/collection/search/337702'],
    stars: ['bdrmm', 'Wolf Alice', 'NewDad', 'Whitelands', 'deary', 'Ulrich Schnauss'],
    about: {
      zh: '自赏在老家重新热了起来。赫尔的 bdrmm 2020 年在厂牌 Sonic Cathedral 发了首张专辑，这家公司多年来一直替自赏招魂；伦敦的 Whitelands 和 deary 合作过单曲，Whitelands 还在 2024 年给 Slowdive 暖场，新老两代就这样接上了。戈尔韦的 NewDad 和伦敦的 Wolf Alice 更靠近独立摇滚。这一片也收着几位前辈，比如住在伦敦的德国人 Ulrich Schnauss，他用合成器做出了吉他音墙的感觉。',
      en: 'Shoegaze is warming up again in its old home. bdrmm, from Hull, released their first album in 2020 on Sonic Cathedral, a label that has spent years keeping the flame alive. In London, Whitelands and deary have shared a single, and Whitelands opened for Slowdive in 2024, joining one generation to the next. NewDad from Galway and Wolf Alice from London sit nearer to indie rock. A few elders live here too, among them Ulrich Schnauss, a German in London who builds the feel of a guitar wall out of synthesizers.',
      ja: 'シューゲイザーが、生まれ故郷でまた熱を帯びています。ハルの bdrmm は2020年、長年この音楽を支えてきたレーベル Sonic Cathedral からデビュー・アルバムを出しました。ロンドンの Whitelands と deary は一緒にシングルを作り、Whitelands は2024年に Slowdive の前座も務めて、新旧の世代がつながりました。ゴールウェイの NewDad とロンドンの Wolf Alice は、もう少しインディーロック寄りです。先輩格も何組かいます。ロンドンに住むドイツ人の Ulrich Schnauss は、ギターの壁のような響きをシンセサイザーで作り出します。' },
    from: [['Clash', 'https://www.clashmusic.com/reviews/bdrmm-bedroom/'], ['Epigram', 'https://epigram.org.uk/in-conversation-with-whitelands/'], ['The Quietus', 'https://thequietus.com/?p=252850']],
  },
  '美国新自赏': {
    id: 'new-us-shoegaze', dark: true, at: '50% 45%',
    art: ['Winslow Homer', 'Moonlight, Wood Island Light', '1894', 'The Metropolitan Museum of Art', 'https://www.metmuseum.org/art/collection/search/11127'],
    stars: ['Wisp', 'julie', 'feeble little horse', 'fleshwater', 'Hotline TNT', 'Horsegirl'],
    about: {
      zh: '这一代人很多是在手机上听到自赏的。2023 年前后，新歌老歌一起在 TikTok 上走红，Wisp 这样的新人很快就有了几百万次播放。他们的声音不再追求光滑：洛杉矶的 julie 粗粝松散，匹兹堡的 feeble little horse 把失真和俏皮的小曲拼在一起，波士顿的 fleshwater 带着硬核的力道，纽约的 Hotline TNT 则是一层压一层的吉他。慢核、情绪摇滚甚至乡村的影子，也都混了进来。',
      en: 'Many of this generation first heard shoegaze on a phone. Around 2023, songs old and new took off together on TikTok, and newcomers such as Wisp soon had millions of plays. Polish is no longer the point. julie, from Los Angeles, are rough and loose; feeble little horse, from Pittsburgh, splice distortion with playful little tunes; fleshwater, from Boston, hit with the force of hardcore; and Hotline TNT, from New York, pile guitar upon guitar. Traces of slowcore, emo and even country have found their way in.',
      ja: 'この世代の多くは、スマートフォンでシューゲイザーに出会いました。2023年ごろ、新旧の曲がそろって TikTok で広まり、Wisp のような新人もたちまち何百万回と再生されました。なめらかさは、もう目標ではありません。ロサンゼルスの julie は粗くゆるやかで、ピッツバーグの feeble little horse は歪みと遊び心のある小さなメロディーをつなぎ合わせ、ボストンの fleshwater にはハードコアの力強さがあり、ニューヨークの Hotline TNT はギターを幾重にも重ねます。スロウコアやエモ、カントリーの影まで混ざり込んでいます。' },
    from: [['Stereogum: TikTok', 'https://stereogum.com/2245469/tiktok-has-made-shoegaze-bigger-than-ever/columns/sounding-board'], ['Stereogum: New Wave', 'https://stereogum.com/2209014/the-new-wave-of-american-shoegaze/columns/sounding-board'], ['Vice', 'https://www.vice.com/en/article/gen-z-shoegaze-comeback']],
  },
};
if (typeof module !== 'undefined') module.exports = SCENES;
