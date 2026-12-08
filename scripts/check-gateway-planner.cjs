const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');

// A shared gateway deployment must use this planner build and its artwork.
const dist = path.resolve(__dirname, '..', 'dist');
const gateway = path.resolve(process.argv[2] || path.join(__dirname, '..', '..', 'nort-fat-loss-reset', 'deploy-combined'));
const staged = path.join(gateway, 'workout-planner');
function read(file) {
  if (!fs.existsSync(file) || !fs.statSync(file).isFile()) throw new Error(`Missing planner file: ${file}`);
  return fs.readFileSync(file);
}
function same(relative) {
  const source = read(path.join(dist, relative));
  const target = read(path.join(staged, relative));
  const sha = value => crypto.createHash('sha256').update(value).digest('hex');
  if (sha(source) !== sha(target)) throw new Error(`Stale planner file: ${relative}`);
}
try {
  same('index.html');
  const html = read(path.join(dist, 'index.html')).toString('utf8');
  const assets = [...html.matchAll(/(?:src|href)=["'](\.?\/?assets\/[^"']+\.(?:js|css))["']/g)].map(match => match[1].replace(/^\.\//, '').replace(/^\//, ''));
  if (!assets.length) throw new Error('Planner build has no JS or CSS references.');
  for (const asset of assets) same(asset);
  for (const directory of ['exercises-premium', 'exercises']) {
    const sourceDir = path.join(dist, directory);
    if (!fs.existsSync(sourceDir)) throw new Error(`Missing planner build artwork: ${sourceDir}`);
    const files = fs.readdirSync(sourceDir).filter(file => /\.(?:png|svg)$/i.test(file));
    if (!files.length || (directory === 'exercises-premium' && files.filter(file => file.endsWith('.png')).length < 44)) throw new Error(`Incomplete planner build artwork: ${directory}`);
    for (const file of files) same(path.join(directory, file));
  }
  console.log(`Planner gateway check passed: index, ${assets.length} assets and exercise artwork match the current build.`);
} catch (error) {
  console.error(`Planner gateway check failed: ${error.message}`);
  process.exitCode = 1;
}
