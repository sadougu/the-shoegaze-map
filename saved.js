// 收藏：歌和乐队的 ID，只存在这台设备的浏览器里；存不了（隐私模式）时关掉页面就没了。
//   createSaved(有效(id)) -> { songs(), bands(), has(id), toggle(id), add([id…]), clear() -> 撤销函数, onchange }
//   toCSV([[格…]…])        带 BOM，Excel 打开不乱码
function createSaved(valid) {
  const KEY = 'shoegaze-map-saved';
  let ids = [];
  const read = () => { try { ids = [...new Set(JSON.parse(localStorage.getItem(KEY)) || [])].filter(id => typeof id === 'string'); } catch {} };
  const write = next => { ids = next; try { localStorage.setItem(KEY, JSON.stringify(ids)); } catch {} api.onchange(); };
  const isSong = id => id.startsWith('song-'), known = () => ids.filter(valid);          // 曲库更新后不在了的 ID 留着，只是不显示
  const api = {
    songs: () => known().filter(isSong), bands: () => known().filter(id => !isSong(id)),
    has: id => ids.includes(id),
    toggle: id => write(ids.includes(id) ? ids.filter(x => x !== id) : [id, ...ids]),     // 新收藏的排在前面
    add: list => write([...list.filter(id => !ids.includes(id)), ...ids]),
    clear: () => { const old = ids; write([]); return () => write([...ids, ...old.filter(id => !ids.includes(id))]); },
    onchange: () => {},
  };
  read();
  if (typeof addEventListener === 'function') addEventListener('storage', e => { if (e.key === KEY || e.key === null) { ids = []; read(); api.onchange(); } });      // 别的标签页改了
  return api;
}

const toCSV = rows => '\ufeff' + rows.map(row => row.map(x => /[",\r\n]/.test(x) ? `"${String(x).replace(/"/g, '""')}"` : x).join(',')).join('\r\n') + '\r\n';
if (typeof module !== 'undefined') module.exports = { createSaved, toCSV };
