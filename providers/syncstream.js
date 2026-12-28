// SyncStream v0.3.2 — multi-episode local configuration.
// No Sync.com access tokens or media URLs are committed to GitHub.
// This build does not implement undocumented Sync.com signing APIs.

function onSettings() {
  var fields = [
    {type:'header',label:'SyncStream — episode-by-episode links'},
    {type:'info',label:'Each episode has its own URL box. Paste a direct HTTPS video link only. Old combined episode entries are preserved below and still work.'},
    {type:'text',key:'tmdbId',label:'TMDB ID',placeholder:'317342',description:'Rebuild of Naruto TMDB ID: 317342.'}
  ];
  var episodeCounts = [17, 5, 3, 23, 19, 1, 4, 2];
  for (var season = 1; season <= episodeCounts.length; season++) {
    fields.push({type:'header',label:'Season ' + season + ' — individual episodes'});
    for (var episode = 1; episode <= episodeCounts[season - 1]; episode++) {
      var code = 'S' + ('0'+season).slice(-2) + 'E' + ('0'+episode).slice(-2);
      fields.push({type:'text',key:'url_' + code,label:code + ' — direct playback URL',placeholder:'https://...',description:'Paste this episode\'s direct HTTPS video URL. Leave empty if unused.'});
    }
  }
  fields.push(
    {type:'header',label:'Existing links — kept for compatibility'},
    {type:'text',key:'episodeEntries',label:'Existing combined episode links',placeholder:'S01E01|https://... ; S01E02|https://...',description:'Old links continue to work. New individual episode fields take priority. Do not clear this until you have verified each new link.'},
    {type:'header',label:'Optional remote index'},
    {type:'text',key:'indexUrl',label:'JSON episode index URL (optional)',placeholder:'https://your-private-endpoint.example/episodes.json',description:'Advanced: HTTPS endpoint returning an episodes array. Never expose private tokens publicly.'},
    {type:'header',label:'Legacy single episode'},
    {type:'text',key:'season',label:'Legacy season',placeholder:'1'},
    {type:'text',key:'episode',label:'Legacy episode',placeholder:'1'},
    {type:'text',key:'directUrl',label:'Legacy direct playback URL',placeholder:'https://...'},
    {type:'toggle',key:'enableConfiguredStream',label:'Enable configured streams',defaultValue:true}
  );
  return fields;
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
  var code = 'S' + ('0' + season).slice(-2) + 'E' + ('0' + episode).slice(-2);
  var url = String(s['url_' + code] || '').trim() || lookup[key] || '';
  if (!url && Number(s.season) === Number(season) && Number(s.episode) === Number(episode)) url = String(s.directUrl || '').trim();
  var indexUrl = String(s.indexUrl || '').trim();
  function makeResult(link) {
    if (!validUrl(link)) return [];
    var label = 'S' + ('0' + season).slice(-2) + 'E' + ('0' + episode).slice(-2);
    return [{name:'SyncStream',title:'SyncStream • ' + label + ' • Direct',url:link,quality:'1080p'}];
  }
  if (validUrl(url)) return Promise.resolve(makeResult(url));
  if (!validUrl(indexUrl) || typeof fetch !== 'function') return Promise.resolve([]);
  return fetch(indexUrl).then(function(response) {
    if (!response.ok) return [];
    return response.json().then(function(data) {return makeResult(selectFromJson(data,tmdbId,season,episode));});
  }).catch(function() {return [];});
}
module.exports = {onSettings:onSettings,getStreams:getStreams};
