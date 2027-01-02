# Wilcze Jagody

Automat owocowy z historią w pięciu rozdziałach, na wirtualne kredyty demo, bez prawdziwych pieniędzy. Własna nazwa, rysunki, bonusy, tabela wypłat, taśmy bębnów i dźwięki. Otwórz `index.html` w przeglądarce, działa bez internetu.

- `src/engine.js`: taśmy, wypłaty, darmowe spiny, skrzynie, losowanie (`crypto.getRandomValues`), dokładne RTP, symulator
- `src/story.js`: teksty i tła rozdziałów, opisy mocy
- `src/symbols.js`, `src/audio.js`, `src/app.js`, `src/style.css`: rysunki, dźwięki, gra, wygląd
- `node build.js`: skleja `src/` w `index.html`
- `node tests/sim.js [spiny]`: RTP i częstotliwość trafień, domyślnie 1 000 000 spinów
- `node tests/ui.js [katalog na zrzuty] [scenariusze]`: test gry w przeglądarce (wymaga Playwright)

RTP policzone z taśm: 95,65% (linie 48,6%, księżyce 5,6%, darmowe spiny 31,3%, skrzynie 10,2%), w rozdziałach od 95,1% do 96,3%. Trafienie w ok. 18,6% spinów, odchylenie standardowe ok. 6,6 stawki.
Fonty Grenze Gotisch i Barlow Semi Condensed na licencji OFL (`src/fonts/`).
