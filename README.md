# The Shoegaze Map

**English** · [中文](README.zh-CN.md) · [日本語](README.ja.md)

[![The Shoegaze Map](docs/screenshot-en.jpg)](https://sadougu.github.io/the-shoegaze-map/)

**https://sadougu.github.io/the-shoegaze-map/**

**Find your next shoegaze or dream pop song.**

Few people listen to this music, so streaming apps tend to suggest the same handful of bands. This site is made for it. Start from a song you love and get 20 more, each by a different band, with the reasons they match.

23,512 songs, 423 bands. Free, no account needed.

## What you can do

- **Find similar songs.** Every song has a list of 20, each by a different band, with a score and the reasons: similar sound, same city, shared members, same era. The closest songs by the same band have a list of their own.
- **Browse the sound map.** Bands that sound alike sit close together. Filter it by genre, era or country, or switch to a plain list.
- **Read about 12 scenes**, such as the UK in the 1990s, Japan in the 2000s or Chinese-language shoegaze, with key bands and sources.
- **Browse the world map.** See which bands come from 198 cities.
- **Search** songs, bands, records, cities and genres in English, Chinese or Japanese. Typos are fine.
- **Go and listen.** 18,837 songs open directly in Apple Music. Most also open on Spotify and Bandcamp, as the song itself or the record it is on. Where there is no direct page, as with most YouTube Music links, you get search results.
- **Save songs and bands**, then copy the list or download it as a CSV file. The list stays in your browser.

The interface is in English, Chinese and Japanese.

## How songs are matched

Each pair of songs is compared on six things:

| | Weight | What is compared |
| --- | --- | --- |
| Genre | 3 | How much the two bands' genres overlap |
| Era | 2 | Years between the original releases |
| Sound | 1.5 | Timbre, loudness, rhythm, key and other measurements of the recording |
| Scene | 1.5 | Same city, same country or same region |
| Length, version | 0.5 each | Running time; studio, live, remix and so on |

Shared members, writers or producers push the score up. Being by the same band does not count.

**0 is what two songs picked at random would score, and 100 is a match on every count.** Checked against real listening histories from ListenBrainz, about half of the bands that score 80 or more are often played together, compared with fewer than one in ten at 20.

Some limits to know about:

- Just over half the songs have sound measurements. Most of the rest borrow them from the same band's songs of the same period.
- The measurements describe a whole recording. They know nothing about melody or lyrics.
- Genre tags come from volunteers and are sometimes wrong.

## Contributing

**To suggest a band or report a mistake**, such as a wrong date, a wrong genre or a broken link, [open an issue](https://github.com/sadougu/the-shoegaze-map/issues). One sentence is enough, in English, Chinese or Japanese.

**To improve the site's code**, send a pull request. This repository holds the finished site, so there is nothing to build: open `index.html` through any local web server, for example `python3 -m http.server`.

`songs.js`, `artists.js` and everything in `similar/` are generated from a separate database. Changes to those files are lost at the next update, so please open an issue instead.

If the site helped you find a song you love, a star on this repository helps more people find it.

See the [release notes](RELEASE_NOTES.md) for what has changed.

## Data and licences

| Data | Source | Licence |
| --- | --- | --- |
| Sound measurements | [AcousticBrainz](https://acousticbrainz.org) | CC0 |
| Bands, records, songs | The Shoegaze Library, [MusicBrainz](https://musicbrainz.org) | MusicBrainz core data: CC0 |
| Genre tags | [MusicBrainz](https://musicbrainz.org) | [CC BY-NC-SA 3.0](https://creativecommons.org/licenses/by-nc-sa/3.0/) |
| Listener counts | [ListenBrainz](https://listenbrainz.org) | CC0 |
| Listening links | MusicBrainz, Apple’s [iTunes Lookup](https://performance-partners.apple.com/search-api), web search | Only addresses and IDs are stored |
| City coordinates | [Wikidata](https://www.wikidata.org), [GeoNames](https://www.geonames.org) | CC0, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |
| Terrain and borders | [Natural Earth](https://www.naturalearthdata.com) | Public domain |
| Pictures on scene pages | [The Met](https://www.metmuseum.org), [Cleveland Museum of Art](https://www.clevelandart.org), [NASA](https://images.nasa.gov), credited on each page | Public domain or CC0 |

Genres and similarity results are derived from the MusicBrainz genre tags, so `artists.js`, `songs.js` and `similar/` are shared under CC BY-NC-SA 3.0: credit the source, no commercial use, same licence for derivatives. City names and coordinates were adapted from the sources above. Borders are only for orientation. The other background images were made with Gemini.
