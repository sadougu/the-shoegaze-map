// Web Worker：在后台线程运行搜索和容错索引构建，避免阻塞主线程。
importScripts('search.js');

let search = null;
let searchArtists = null;

self.onmessage = ({ data }) => {
  if (!data) return;
  if (data.type === 'init') {
    search = createSearch(data.songs, data.credits);
    searchArtists = createArtistSearch(data.artists);
    // 在后台预热容错二元组索引，避免首次拼写错误时卡顿
    setTimeout(() => { if (search) search('qzxj'); }, 50);
    return;
  }
  if (data.type === 'search' && search && searchArtists) {
    const text = data.text;
    const people = searchArtists(text);
    const list = search(text);
    self.postMessage({ type: 'results', id: data.id, text, people, list });
  }
};
