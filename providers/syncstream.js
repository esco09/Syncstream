// SyncStream v0.3.0 — multi-episode local configuration.
// No Sync.com access tokens or media URLs are committed to GitHub.
// This build does not implement undocumented Sync.com signing APIs.

function onSettings() {
  return [
    {type:'header',label:'Multi-episode configuration'},
    {type:'info',label:'Set the TMDB ID once, then add multiple direct URLs. Nuvio stores this configuration locally. This test does not scrape Sync.com folder share links.'},
    {type:'text',key:'tmdbId',label:'TMDB ID',placeholder:'317342',description:'The same TMDB ID for all configured episodes.'},
    {type:'text',key:'episodeEntries',label:'Episode links',placeholder:'S01E01|https://... ; S01E02|https://...',description:'Separate entries with semicolons. Each entry uses S01E01|DIRECT_URL. Only enter authorized direct media URLs. Do not enter the Sync.com folder/page URL.'},
    {type:'header',label:'Optional remote index'},
    {type:'text',key:'indexUrl',label:'JSON episode index URL (optional)',placeholder:'https://your-private-endpoint.example/episodes.json',description:'Advanced: HTTPS endpoint returning an episodes array. This URL must not expose a public credential; do not use a public GitHub file with signed URLs.'},
    {type:'header',label:'Legacy single episode (optional)'},
    {type:'text',key:'season',label:'Legacy season',placeholder:'1'},
    {type:'text',key:'episode',label:'Legacy episode',placeholder:'1'},
    {type:'text',key:'directUrl',label:'Legacy direct playback URL',placeholder:'https://...',description:'For compatibility with the v0.2.0 single-episode configuration. Stored only in this version.'},
    {type:'toggle',key:'enableConfiguredStream',label:'Enable configured streams',defaultValue:true}
  ];
}

function validUrl(value) {
  return typeof value === 'string' && /^https:\/\/[^\s]+$/i.test(value);
}

function extractEntries(raw) {
  var result = {};
  var rows = String(raw || '').split(/[;\r\n]+/);
  for (var i = 0; i < rows.length; i++) {
    var row = rows[i].trim();
    var m = row.match(/^(?:S(\d{1,2})E(\d{1,3})|\s*(\d{1,2})\s*[,\/:-]\s*(\d{1,3}))\s*\|\s*(https:\/\/\S+)$/i);
    if (!m) continue;
    var sn = Number(m[1] || m[3]), ep = Number(m[2] || m[4]);
    if (!Number.isInteger(sn) || !Number.isInteger(ep)) continue;
    if (sn < 0 || ep < 1) continue;
    result[sn + ':' + ep] = m[5];
  }
  return result;
}

function selectFromJson(data, tmdbId, season, episode) {
  if (!data || typeof data !== 'object') return '';
  if (data.tmdbId != null && String(data.tmdbId) !== String(tmdbId)) return '';
  var episodes = Array.isArray(data) ? data : data.episodes;
  if (!Array.isArray(episodes)) return '';
  for (var i = 0; i < episodes.length; i++) {
    var item = episodes[i] || {};
    if (Number(item.season) === Number(season) && Number(item.episode) === Number(episode) && validUrl(item.url)) return item.url;
  }
  return '';
}

function getStreams(tmdbId, mediaType, season, episode) {
  var s = (typeof SCRAPER_SETTINGS !== 'undefined' && SCRAPER_SETTINGS) || {};
  if (s.enableConfiguredStream === false || String(s.tmdbId || '').trim() !== String(tmdbId || '').trim()) return Promise.resolve([]);
  if (mediaType !== 'tv') return Promise.resolve([]);
  var key = Number(season) + ':' + Number(episode);
  var lookup = extractEntries(s.episodeEntries);
  var url = lookup[key] || '';
  if (!url && Number(s.season) === Number(season) && Number(s.episode) === Number(episode)) url = String(s.directUrl || '').trim();
  var indexUrl = String(s.indexUrl || '').trim();
  function makeResult(link) {
    if (!validUrl(link)) return [];
    var label = 'S' + ('0' + season).slice(-2) + 'E' + ('0' + episode).slice(-2);
    return [{name:'SyncStream Multi-Episode Test',title:'SyncStream • ' + label + ' • Direct',url:link,quality:'1080p'}];
  }
  if (validUrl(url)) return Promise.resolve(makeResult(url));
  if (!validUrl(indexUrl) || typeof fetch !== 'function') return Promise.resolve([]);
  return fetch(indexUrl).then(function(response) {
    if (!response.ok) return [];
    return response.json().then(function(data) {return makeResult(selectFromJson(data,tmdbId,season,episode));});
  }).catch(function() {return [];});
}
module.exports = {onSettings:onSettings,getStreams:getStreams};
