// Public playback diagnostic only; no private links.
function getStreams(tmdbId, mediaType, season, episode) {
  if (mediaType !== 'movie' && mediaType !== 'tv') return Promise.resolve([]);
  return Promise.resolve([{name:'SyncStream Test',title:'PUBLIC TEST VIDEO - Big Buck Bunny (not the selected title)',url:'https://storage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4',quality:'720p'}]);
}
module.exports = {getStreams:getStreams};
