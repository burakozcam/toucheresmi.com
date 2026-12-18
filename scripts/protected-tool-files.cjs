'use strict';
const {protectedToolAssets, assertNoPublicTools} = require('../apps/web/scripts/protected-tool-assets.cjs');
const names = Object.keys(protectedToolAssets);
// Known historical web-visible locations only. Never recurse into uploads or storage.
const legacyToolPaths = names.flatMap(name => ['public/araclar/', 'araclar/', 'public/'].flatMap(prefix => ['', '.gz', '.br'].map(suffix => prefix + name + suffix)));
module.exports = {names, legacyToolPaths, assertNoPublicTools};
