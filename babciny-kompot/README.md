# Babciny Kompot

Automat owocowy na wirtualne kredyty demo, bez prawdziwych pieniędzy. Własna nazwa, rysunki, tabela wypłat, taśmy bębnów i dźwięki. Otwórz `index.html` w przeglądarce, działa bez internetu.

- `src/engine.js`: taśmy, wypłaty, losowanie (`crypto.getRandomValues`), symulator
- `src/symbols.js`, `src/audio.js`, `src/app.js`, `src/style.css`: rysunki, dźwięki, gra, wygląd
- `node build.js`: skleja `src/` w `index.html`
- `node tests/sim.js [spiny]`: RTP i częstotliwość trafień, domyślnie 1 000 000 spinów
- `node tests/ui.js`: test gry w przeglądarce (wymaga Playwright)

RTP policzone z taśm: 95,66%. Trafienie w ok. 18% spinów, odchylenie standardowe ok. 9,3 stawki.
Fonty Shrikhand i Baloo 2 na licencji OFL (`src/fonts/`).
