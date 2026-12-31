# Release notes

**English** · [中文](RELEASE_NOTES.zh-CN.md) · [日本語](RELEASE_NOTES.ja.md)

Newest first. The site is at https://sadougu.github.io/the-shoegaze-map/

## 31 December 2026: More direct links for the new bands

- The 30 new bands now have 89 more direct links: 57 to Spotify, 24 to Bandcamp and 8 to YouTube Music.
- Correction: the two members of Silvania are from Peru, but they formed the band in Valencia, Spain, in 1990. The map now shows it there.
- Removed a Stella Diana compilation, since the site only includes studio albums and EPs.

## 31 December 2026: Thirty new bands

- The site now has 453 bands and 24,522 songs. Each new band was checked against reviews, articles or an encyclopedia to confirm that it plays shoegaze or dream pop.
- United States: Weekend, The Daysleepers, Highspire, Kraus, Full Body 2, Glixen, The Veldt, Deserta, crushed, The Emerald Down, Wildhoney and Slowness.
- Europe: Seefeel, Serena-Maneesh, Drug Store Romeos, The Nightblooms, Rev Rev Rev, Stella Diana and Silvania.
- Oceania and Asia: Bailterspace, Lowtide, Moscow Olympics, Cosmic Child, Manic Sheep and The Milo.
- Latin America: Loomer, gorduratrans, Adorável Clichê, Fin del Mundo and Sexores. That makes 12 Latin American bands instead of 7, including the first from Argentina and Ecuador.
- If a band is still missing, please [open an issue](https://github.com/sadougu/the-shoegaze-map/issues).

## 31 December 2026: New pictures for the scene pages

- The 12 scene pages now share one series of pictures, like 1990s film snapshots that came out blurred, with a different place for each scene. They were made with Gemini.
- On the world map, the random button now says “Take me to a random city”, which is what it does.

## 31 December 2026: More direct links to Spotify, Bandcamp and YouTube Music

- 67% of songs now open directly on Spotify; before, they could only be searched for. Bandcamp went from 46% to 63% and YouTube Music from 3% to 15%, and 202 more songs open in Apple Music.
- When a song has no page of its own, the link opens the record it is on. On Spotify, another 1,400 songs without either page are searched by recording code, which finds that exact recording.
- The band list can be filtered by bands with a Spotify page.
- The new links come from MusicBrainz, record barcodes and web search, and were checked against the band and record names. If you find a wrong one, please [open an issue](https://github.com/sadougu/the-shoegaze-map/issues).

## 31 December 2026: No mix-ups after an update

- For up to ten minutes after an update, the browser could combine old and new files, showing “undefined” or the wrong similar songs. The site now always loads files that belong together.

## 31 December 2026: Suggest a band or report a mistake

- You can suggest a band or report a mistake by [opening an issue](https://github.com/sadougu/the-shoegaze-map/issues). The link is at the bottom of the site.

## 31 December 2026: More Apple Music links

- 587 more songs open directly in Apple Music, 18,635 in all, and 19 more bands have a direct link, such as Tokyo Shoegazer, Dear Eloise, Fleeting Joys and The Sugarcubes. The old links for some bands had expired, and songs listed under a different language's title were missed. Both are now found by the band's English name and other names, and by matching the lengths of a record's tracks.
- The README is now in English, Chinese and Japanese, and these release notes are linked from the bottom of the site.

## 30 December 2026: Fairer similarity scores

- The 20 matches now come from 20 different bands. The closest songs by the same band have a list of their own. Before, the top two were always by the same band, almost always from the same album.
- Scores run from 0, the level of two songs picked at random, to 100, a match on every count. Being by the same band no longer adds points, so songs by other bands are no longer capped at 67.
- Songs without sound measurements borrow them from the same band's songs of the same period.
- The footer links to this repository. Pull requests are welcome.

## 30 December 2026: Four new bands

- Added Winter, Welcome Strawberry, 河豚子 (Fuguko) and 奶盖儿 MilkGuard: 141 songs, for a total of 423 bands and 23,512 songs.
- Records with both a Chinese and an English title can be found by either one.

## 30 December 2026: Scene pages

- Click any of the 12 areas on the sound map to read about it: an introduction, key bands, the other bands and the sources.

## 30 December 2026: English titles for Japanese songs

- 586 Japanese songs show the English titles the bands use on Apple Music. You can search by either title.
- The band list can be filtered by genre, era, country, listeners and listening links.
- Fixed maps that sometimes went blank.

## 30 December 2026: Saved list and a new design

- Save songs and bands, copy the list or download it as CSV.
- Search also finds records, cities, countries and genres, in three languages.
- The sound map can be filtered by era and genre, shown as a list or opened full screen.
- Added a surprise button, Spotify links, and an address for every record and city that you can share.
- New home page and colours. The sky behind the page follows the sound map, and every band and song has its own constellation.

## 30 December 2026: Faster loading and search

- Six pull requests by google-labs-stitch[bot]: fonts and the world map load only when needed, the sound map draws faster, typing in the search box no longer stutters, old results no longer linger while new ones load, and the search results no longer hide behind the tiles on the home page. ([#1](https://github.com/sadougu/the-shoegaze-map/pull/1), [#2](https://github.com/sadougu/the-shoegaze-map/pull/2), [#4](https://github.com/sadougu/the-shoegaze-map/pull/4), [#7](https://github.com/sadougu/the-shoegaze-map/pull/7), [#10](https://github.com/sadougu/the-shoegaze-map/pull/10), [#20](https://github.com/sadougu/the-shoegaze-map/pull/20))

## 30 December 2026: First release

- 419 bands and 23,371 songs, with similar songs, a sound map and a world map, in Chinese, English and Japanese.
