// SyncStream 0.2.0 — direct stream configured locally in Nuvio.
// The GitHub repository intentionally contains no private media URLs or access tokens.
// Supported for authorized media only. On-device settings are not an encrypted vault.

function onSettings() {
  return [
    { type: 'header', label: 'Private playback configuration' },
    { type: 'info', label: 'Enter an authorized direct media URL on this device. Do not paste a Sync.com sharing page URL: use a direct playback URL. Never commit signed URLs to GitHub.' },
    { type: 'text', key: 'tmdbId', label: 'TMDB ID', placeholder: '317342', description: 'Match this title only. Numbers only.' },
    { type: 'text', key: 'season', label: 'Season', placeholder: '1', description: 'For a TV show; leave blank for movies.' },
    { type: 'text', key: 'episode', label: 'Episode', placeholder: '1', description: 'For a TV show; leave blank for movies.' },
    { type: 'text', key: 'directUrl', label: 'Direct playback URL', placeholder: 'https://...', description: 'Stored locally by Nuvio. Signed URLs can expire; update this field if playback stops.' },
    { type: 'toggle', key: 'enableConfiguredStream', label: 'Enable configured stream', defaultValue: true, description: 'Return this stream only when the TMDB ID and episode match.' }
  ];
}

function getStreams(tmdbId, mediaType, season, episode) {
  var settings = (typeof SCRAPER_SETTINGS !== 'undefined' && SCRAPER_SETTINGS) || {};
  if (settings.enableConfiguredStream === false) return Promise.resolve([]);
  var directUrl = String(settings.directUrl || '').trim();
  var configuredId = String(settings.tmdbId || '').trim();
  if (!configuredId || !/^\d+$/.test(configuredId) || configuredId !== String(tmdbId || '').trim()) return Promise.resolve([]);
  if (!/^https:\/\/[^\s]+$/i.test(directUrl)) return Promise.resolve([]);
  if (mediaType === 'tv') {
    if (String(settings.season || '').trim() !== String(season)) return Promise.resolve([]);
    if (String(settings.episode || '').trim() !== String(episode)) return Promise.resolve([]);
  } else if (mediaType !== 'movie') {
    return Promise.resolve([]);
  }
  var label = mediaType === 'tv' ? 'S' + String(season).padStart(2, '0') + 'E' + String(episode).padStart(2, '0') : 'Movie';
  return Promise.resolve([{ name: 'SyncStream', title: 'SyncStream • ' + label + ' • Direct', url: directUrl, quality: '1080p' }]);
}

module.exports = { onSettings: onSettings, getStreams: getStreams };
