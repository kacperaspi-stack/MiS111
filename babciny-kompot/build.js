// Skleja src/ w jeden plik index.html, który działa bez internetu: node build.js
const fs = require('fs'), path = require('path');
const src = f => fs.readFileSync(path.join(__dirname, 'src', f));
const font = (family, file, weight, range) => `@font-face{font-family:"${family}";src:url(data:font/woff2;base64,${src('fonts/' + file).toString('base64')}) format("woff2");font-weight:${weight};font-display:swap${range ? ';unicode-range:' + range : ''}}`;
const fonts = [
  font('Shrikhand', 'shrikhand-latin-400-normal.woff2', 400, 'U+0000-00FF,U+2000-206F'),
  font('Shrikhand', 'shrikhand-latin-ext-400-normal.woff2', 400, 'U+0100-02BA'),
  font('Baloo 2', 'baloo-2-latin-ext-wght-normal.woff2', '400 800', 'U+0100-02BA,U+1E00-1E9F'),
  font('Baloo 2', 'baloo-2-latin-wght-normal.woff2', '400 800', 'U+0000-00FF,U+2000-206F,U+2212')
].join('\n');
const css = src('style.css').toString().replace('/*FONTS*/', () => fonts);
const js = ['engine.js', 'symbols.js', 'audio.js', 'app.js'].map(f => src(f).toString()).join('\n');
fs.writeFileSync(path.join(__dirname, 'index.html'), src('index.html').toString().replace('/*CSS*/', () => css).replace('/*JS*/', () => js));
