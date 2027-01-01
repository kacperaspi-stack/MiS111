# Laur i Łomot

Turowa gra przeglądarkowa o walkach gladiatorów. Jeden plik HTML, bez bibliotek i bez internetu.

## Jak zagrać

Otwórz `index.html` w przeglądarce. Zapisy trzymane są w `localStorage`, można je też eksportować jako tekst.

## Jak zmieniać

`index.html` powstaje z plików w `src/`. Po zmianie uruchom `node build.js`.

| Plik | Co zawiera |
| --- | --- |
| `src/1data.js` | `GameData`: przedmioty, rywale, teksty i wszystkie liczby balansu |
| `src/2engine.js` | `CombatEngine`: zasady walki i AI, bez zależności od przeglądarki |
| `src/3audio.js` | `AudioEngine`: dźwięki syntezowane w Web Audio |
| `src/4save.js` | `SaveManager`: sloty, kontrola poprawności, eksport i import |
| `src/5rig.js` | `Rig`: warstwowa postać, broń, zbroje, ikony |
| `src/6render.js` | `Renderer`: sceny, tłum, animacje walki |
| `src/7ui.js` | `UIController`: ekrany, sklepy, przebieg walki |

`node tests/sim.js 60` rozgrywa całe kariery pięcioma stylami gry i wypisuje procent wygranych z każdym rywalem. W grze klawisz F9 otwiera panel balansu.
