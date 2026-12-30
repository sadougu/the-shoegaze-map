# The Shoegaze Map

[English](README.md) · **中文** · [日本語](README.ja.md)

[![The Shoegaze Map](docs/screenshot-zh.jpg)](https://sadougu.github.io/the-shoegaze-map/)

**https://sadougu.github.io/the-shoegaze-map/**

**找到下一首想听的自赏。**

自赏和梦幻流行听的人不多，流媒体推来推去，常常还是那几支乐队。这个网站专门为它们而做：从一首你喜欢的歌出发，找到 20 首相近的，来自 20 支不同的乐队，还告诉你像在哪里。

423 支乐队，23,512 首歌。免费，不用注册。

## 能做什么

- **找相似的歌**：每首歌列出 20 首，来自 20 支不同的乐队，附分数和理由，比如声音很像、同城、有共同成员、年代相近。同一支乐队里最像的歌另列一栏。
- **看曲风地图**：听起来像的乐队排在一起。可以按曲风、年代、国家筛选，也可以换成列表。
- **读 12 个场景的介绍**：比如英国 90 年代、日本 90–00 年代、华语自赏，有代表乐队和资料出处。
- **看世界地图**：看 198 座城市各有哪些乐队。
- **搜索**：歌曲、乐队、唱片、城市、曲风都能搜，中文、英文、日文都可以，打错字也能找到。
- **直接去听**：18,837 首歌可以直达 Apple Music；大多数歌也能直达 Spotify 和 Bandcamp，打开歌曲或它所在的唱片。没有直达页的，包括多数 YouTube Music 链接，会打开搜索结果。
- **收藏**：收藏歌曲和乐队，可以复制歌单或下载 CSV。收藏只存在你自己的浏览器里。

界面有中文、英文、日文三种语言。

## 相似度怎么算

两首歌比六样东西：

| | 权重 | 比什么 |
| --- | --- | --- |
| 流派 | 3 | 两支乐队的流派有多少重合 |
| 年代 | 2 | 首次发行隔了多少年 |
| 声音 | 1.5 | 音色、响度、节奏、调性等对录音的测量 |
| 场景 | 1.5 | 同城、同国或同一区域 |
| 时长、版本 | 各 0.5 | 长短；录音室版、现场、混音等 |

有共同的成员、词曲作者或制作人会加分。是不是同一支乐队不算分。

**0 分是随便挑两首歌的水平，100 分是各项完全一致。** 对照 ListenBrainz 上真实的收听记录：80 分以上的乐队，大约一半真的常被一起听；20 多分的不到一成。

有几点局限：

- 一半多的歌有声音数据，其余多数用同一支乐队同时期的歌来估计。
- 声音数据描述的是整首录音，不懂旋律和歌词。
- 流派标签由志愿者标注，偶尔有错。

## 参与改进

**想推荐乐队，或者发现年份、流派、链接有错**，请[提 Issue](https://github.com/sadougu/the-shoegaze-map/issues)，写一句话就行，中文、英文、日文都可以。

**想改网页代码**，欢迎提 PR。这个仓库放的是做好的网页，没有构建步骤：用任意一个本地网页服务打开 `index.html` 就行，比如 `python3 -m http.server`。

`songs.js`、`artists.js` 和 `similar/` 里的文件是从另一个数据库生成的，直接改会在下次更新时被覆盖，所以资料问题请提 Issue。

如果你在这里找到了喜欢的歌，给这个仓库点颗星，能让更多人看到它。

改过什么，见[更新记录](RELEASE_NOTES.zh-CN.md)。

## 数据来源和许可

| 数据 | 来源 | 许可 |
| --- | --- | --- |
| 声音测量 | [AcousticBrainz](https://acousticbrainz.org) | CC0 |
| 乐队、唱片、歌曲 | The Shoegaze Library、[MusicBrainz](https://musicbrainz.org) | MusicBrainz 核心数据为 CC0 |
| 流派标签 | [MusicBrainz](https://musicbrainz.org) | [CC BY-NC-SA 3.0](https://creativecommons.org/licenses/by-nc-sa/3.0/) |
| 听众数 | [ListenBrainz](https://listenbrainz.org) | CC0 |
| 听歌链接 | MusicBrainz、Apple 的 [iTunes Lookup](https://performance-partners.apple.com/search-api)、搜索引擎 | 只存网址和编号 |
| 城市坐标 | [Wikidata](https://www.wikidata.org)、[GeoNames](https://www.geonames.org) | CC0、[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |
| 地形和国界 | [Natural Earth](https://www.naturalearthdata.com) | 公有领域 |
| 场景页的图片 | [大都会艺术博物馆](https://www.metmuseum.org)、[克利夫兰艺术博物馆](https://www.clevelandart.org)、[NASA](https://images.nasa.gov)，出处见各页 | 公有领域或 CC0 |

流派和相似结果由 MusicBrainz 的流派标签推算而来，所以 `artists.js`、`songs.js` 和 `similar/` 按 CC BY-NC-SA 3.0 共享：须署名、不得商用、衍生作品用相同许可。城市名称和坐标根据上面的来源整理。国界仅作示意。其余背景图由 Gemini 生成。
