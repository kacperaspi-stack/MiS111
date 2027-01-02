// Skleja src/ w jeden plik index.html, który działa bez internetu: node build.js
const fs = require('fs'), path = require('path');
const src = f => fs.readFileSync(path.join(__dirname, 'src', f));
const font = (family, file, weight, range) => `@font-face{font-family:"${family}";src:url(data:font/woff2;base64,${src('fonts/' + file).toString('base64')}) format("woff2");font-weight:${weight};font-display:swap${range ? ';unicode-range:' + range : ''}}`;
const LATIN = 'U+0000-00FF,U+2000-206F,U+2212', EXT = 'U+0100-02BA,U+1E00-1E9F';
const fonts = [
  font('Grenze Gotisch', 'grenze-gotisch-latin-wght-normal.woff2', '100 900', LATIN),
  font('Grenze Gotisch', 'grenze-gotisch-latin-ext-wght-normal.woff2', '100 900', EXT),
  ...[600, 800].flatMap(w => [font('Barlow Semi Condensed', `barlow-semi-condensed-latin-${w}-normal.woff2`, w, LATIN), font('Barlow Semi Condensed', `barlow-semi-condensed-latin-ext-${w}-normal.woff2`, w, EXT)])
].join('\n');
const css = src('style.css').toString().replace('/*FONTS*/', () => fonts);
const js = ['engine.js', 'symbols.js', 'story.js', 'audio.js', 'app.js'].map(f => src(f).toString()).join('\n');
fs.writeFileSync(path.join(__dirname, 'index.html'), src('index.html').toString().replace('/*CSS*/', () => css).replace('/*JS*/', () => js));
