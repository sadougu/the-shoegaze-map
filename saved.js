// Saved list persistence (localStorage with safe in-memory fallback) and playlist export formatters.
const SAVED_UTILS = (() => {
  const DEFAULT_KEY = 'shoegaze-map:saved:v1';

  function createSavedStore({ storage, key = DEFAULT_KEY, isSong = () => true, isArtist = () => true } = {}) {
    let songs = [];
    let artists = [];

    const uniqueValid = (arr, check) => {
      if (!Array.isArray(arr)) return [];
      const seen = new Set();
      const out = [];
      for (const id of arr) {
        if (typeof id === 'string' && !seen.has(id) && check(id)) {
          seen.add(id);
          out.push(id);
        }
      }
      return out;
    };

    try {
      const raw = storage && storage.getItem(key);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object') {
          songs = uniqueValid(parsed.songs, isSong);
          artists = uniqueValid(parsed.artists, isArtist);
        }
      }
    } catch {}

    const persist = () => {
      try {
        if (storage) storage.setItem(key, JSON.stringify({ v: 1, songs, artists }));
        return true;
      } catch {
        return false;
      }
    };

    return {
      getSongs: () => songs.slice(),
      getArtists: () => artists.slice(),
      total: () => songs.length + artists.length,
      hasSong: id => songs.includes(id),
      hasArtist: id => artists.includes(id),
      toggleSong(id) {
        if (!isSong(id)) return false;
        const idx = songs.indexOf(id);
        const added = idx === -1;
        if (added) songs.push(id);
        else songs.splice(idx, 1);
        persist();
        return added;
      },
      toggleArtist(id) {
        if (!isArtist(id)) return false;
        const idx = artists.indexOf(id);
        const added = idx === -1;
        if (added) artists.push(id);
        else artists.splice(idx, 1);
        persist();
        return added;
      },
      removeSong(id) {
        const idx = songs.indexOf(id);
        if (idx === -1) return false;
        songs.splice(idx, 1);
        persist();
        return true;
      },
      removeArtist(id) {
        const idx = artists.indexOf(id);
        if (idx === -1) return false;
        artists.splice(idx, 1);
        persist();
        return true;
      },
      clearSongs() {
        if (!songs.length) return false;
        songs = [];
        persist();
        return true;
      },
      clearArtists() {
        if (!artists.length) return false;
        artists = [];
        persist();
        return true;
      },
    };
  }

  function csvCell(value) {
    let s = value === null || value === undefined ? '' : String(value);
    const trimmed = s.replace(/^[\t\r\n ]+/, '');
    if (/^[=+\-@\t\r]/.test(s) || /^[=+\-@]/.test(trimmed)) {
      s = `'${s}`;
    }
    if (/[",\r\n]/.test(s) || s.startsWith("'")) {
      return `"${s.replace(/"/g, '""')}"`;
    }
    return s;
  }

  function parseDuration(str) {
    if (!str || typeof str !== 'string') return -1;
    const parts = str.trim().split(':').map(Number);
    if (parts.some(n => !Number.isFinite(n) || n < 0)) return -1;
    if (parts.length === 2) return parts[0] * 60 + parts[1];
    if (parts.length === 3) return parts[0] * 3600 + parts[1] * 60 + parts[2];
    return -1;
  }

  function formatPlainText(tracks) {
    return tracks.map(tr => `${tr.artist} - ${tr.title}`).join('\n');
  }

  function formatTXT(tracks) {
    return formatPlainText(tracks) + (tracks.length ? '\n' : '');
  }

  function formatCSV(tracks) {
    const header = ['Title', 'Artist', 'Album', 'Year', 'Similarity', 'Apple Music URL'].map(csvCell).join(',');
    const lines = tracks.map(tr => [
      tr.title,
      tr.artist,
      tr.album || '',
      tr.year || '',
      tr.similarity ?? '',
      tr.appleUrl || '',
    ].map(csvCell).join(','));
    return '\uFEFF' + [header, ...lines].join('\r\n') + '\r\n';
  }

  function formatM3U(tracks) {
    const lines = ['#EXTM3U'];
    for (const tr of tracks) {
      const sec = parseDuration(tr.duration);
      const label = `${tr.artist} - ${tr.title}`.replace(/[\r\n]+/g, ' ');
      lines.push(`#EXTINF:${sec},${label}`);
      lines.push(tr.appleUrl || tr.fallbackUrl || '');
    }
    return lines.join('\n') + '\n';
  }

  function slugify(str) {
    const cleaned = String(str || '')
      .normalize('NFKD')
      .replace(/[^\p{L}\p{N}]+/gu, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 48);
    return cleaned || 'playlist';
  }

  return {
    DEFAULT_KEY,
    createSavedStore,
    csvCell,
    parseDuration,
    formatPlainText,
    formatTXT,
    formatCSV,
    formatM3U,
    slugify,
  };
})();

if (typeof module !== 'undefined') module.exports = SAVED_UTILS;
