// Rebuilds index.html from src/: the page template, the converter and the page script.
// Run: node build.js
const fs = require('fs');
const path = require('path');
const src = f => fs.readFileSync(path.join(__dirname, 'src', f), 'utf8');
const marker = '/* BUILD: convert.js and ui.js go here */\n';
const page = src('page.html');
if (!page.includes(marker)) throw new Error('Build marker missing from src/page.html');
const convert = src('convert.js').split('\n').filter(l => !l.startsWith('if (typeof module')).join('\n');
fs.writeFileSync(path.join(__dirname, 'index.html'), page.replace(marker, () => convert + '\n' + src('ui.js')));
console.log('Wrote index.html');
