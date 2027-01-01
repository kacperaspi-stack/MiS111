// Skleja src/ w jeden samodzielny plik HTML: node build.js
const fs = require('fs'), path = require('path'), S = path.join(__dirname, 'src');
const js = fs.readdirSync(S).filter(f => /^\d.*\.js$/.test(f)).sort().map(f => fs.readFileSync(path.join(S, f), 'utf8')).join('\n');
const html = fs.readFileSync(path.join(S, 'index.tpl.html'), 'utf8').replace('/*CSS*/', () => fs.readFileSync(path.join(S, 'style.css'), 'utf8')).replace('/*JS*/', () => js);
fs.writeFileSync(path.join(__dirname, 'index.html'), html); console.log('index.html', (html.length / 1024).toFixed(0) + ' KB');
