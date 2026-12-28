# How the music is made

Every tune is our own, written as notes in these files and played by the free instrument library GeneralUser GS (its licence is in `public/audio/LICENCE.txt`).

- `menu.py`, `sports.py`: the menu tune, the outro, tennis, bowling and golf.
- `film.py`: the swords, the welcome for each player, and strikes in a row.
- `eng.py`: turns notes into sound. It needs FluidSynth, `pyfluidsynth`, `numpy`, `scipy`, `pyloudnorm` and `soundfile`.

`SF2=/path/to/GeneralUser-GS.sf2 python3 run_film.py` writes the pieces to `out/`. In `public/audio/`, a piece that goes round has its last tenth of a second in front and its first quarter of a second behind, so that it loops without a gap. `BEDS` in `public/game/music.js` holds how long each one is.
