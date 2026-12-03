const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '../dist/ppapagiannoula.github.io/browser');
const index = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
fs.mkdirSync(path.join(root, 'traces'), { recursive: true });
fs.writeFileSync(path.join(root, 'traces/index.html'), index.replace(/<link rel="canonical"[^>]*>/, '<meta name="robots" content="noindex">'));
fs.writeFileSync(path.join(root, '.nojekyll'), '');
const api = process.env.TRACES_API_URL?.trim() || null;
if (api) {
  const url = new URL(api);
  if (url.protocol !== 'https:' || url.username || url.password || url.search || url.hash) {
    throw new Error('TRACES_API_URL must be an HTTPS API base URL without credentials, query or fragment');
  }
}
fs.writeFileSync(path.join(root, 'traces-config.json'), JSON.stringify({ api }) + '\n');
