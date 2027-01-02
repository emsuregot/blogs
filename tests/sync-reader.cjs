// Run from Blogs with node tests/sync-reader.cjs ../notes/view.js [--write].
// Edit the shared tail in common.js. Keep Notes independently deployable.
const fs = require('node:fs');
const path = process.argv[2];
if (!path || !path.endsWith('view.js')) throw Error('Provide the Notes view.js path');
const marker = '/* JEFFNET Pergamon · shared light palette */';
function split(file) {
  const blocks = fs.readFileSync(file,'utf8').split(marker);
  if (blocks.length !== 2) throw Error('Reader marker missing or ambiguous in '+file);
  return blocks;
}
const [,source] = split('common.js');
const [prefix,current] = split(path);
if (source !== current) {
  if (process.argv[3] !== '--write') throw Error('Reader copies have diverged. Review changes before syncing.');
  fs.writeFileSync(path,prefix+marker+source);
}
console.log('Shared reader matches');
