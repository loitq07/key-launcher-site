const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const output = path.join(root, 'dist');

// Only these files are public. In particular, api/ and its regional table stay server-side.
const publicFiles = [
    'index.html',
    'activate.html',
    'blog',
    'privacy-policy.html',
    'tos.html',
    'robots.txt',
    'sitemap.xml',
    'app.js',
    'navigation.js',
    'demo.js',
    'walkthrough.js',
    'config.js',
    'i18n.js',
    'review-translations.js',
    'media-translations.js',
    'css',
    'assets',
    '.well-known'
];

if (fs.existsSync(output) && fs.lstatSync(output).isSymbolicLink()) {
    throw new Error('Refusing to replace a linked output directory');
}
if (path.dirname(output) !== root || path.basename(output) !== 'dist') {
    throw new Error('Build output must stay within this project');
}
fs.rmSync(output, { recursive: true, force: true });
fs.mkdirSync(output);
for (const file of publicFiles) {
    fs.cpSync(path.join(root, file), path.join(output, file), {
        recursive: true,
        filter: (src) => !src.replace(/\\/g, '/').includes('assets/legacy')
    });
}
console.log('Built public site in dist/; server pricing is excluded.');
