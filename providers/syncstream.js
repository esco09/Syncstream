// Public playback diagnostic only; no private links.
function getStreams(tmdbId, mediaType, season, episode) {
 if (mediaType !== 'movie' && mediaType !== 'tv') return Promise.resolve([]);
 return Promise.resolve([{name:'SyncStream Test',title:'TEST 2 - MDN Flower MP4',url:'https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4',quality:'SD'},{name:'SyncStream Test',title:'TEST 3 - Apple HLS sample',url:'https://devstreaming-cdn.apple.com/videos/streaming/examples/img_bipbop_adv_example_ts/master.m3u8',quality:'Auto'}]);
}
module.exports = {getStreams:getStreams};
