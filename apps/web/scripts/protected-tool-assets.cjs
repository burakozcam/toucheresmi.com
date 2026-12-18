'use strict';
// Shared by the server route, release preflight and legacy-file cleanup.
const protectedToolAssets = Object.freeze({
  'pdf-tools.html': '',
  'pdf-page-editor.html': 'edit',
  'pdf-page-editor.js': 'edit',
  'pdf-text-editor.html': 'text-edit',
  'pdf-text-editor.js': 'text-edit',
  'pdf-text-edit-core.js': 'text-edit',
});
function assertNoPublicTools(webRoot) {
  const fs = require('node:fs'), path = require('node:path'), names = Object.keys(protectedToolAssets);
  const walk = dir => {
    for (const entry of fs.readdirSync(dir, {withFileTypes:true})) {
      const file = path.join(dir, entry.name);
      if (entry.isSymbolicLink()) throw Error('Public symlink reddedildi: ' + file);
      if (entry.isDirectory()) walk(file);
      else if (names.some(name => entry.name.toLowerCase().startsWith(name))) throw Error('Korumalı PDF dosyası public altında: ' + file);
    }
  };
  walk(path.join(webRoot, 'public'));
}
module.exports = { protectedToolAssets, assertNoPublicTools };
