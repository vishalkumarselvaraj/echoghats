# EchoGhats

EchoGhats listens to bird sounds from the Western Ghats, names the birds it knows, and says "Unknown?" when it is not sure.

This repository holds the project website: https://vishalkumarselvaraj.github.io/echoghats/

It is a final-year student project and a prototype, not a survey tool.

## What is on the website

| Page | What you can do there |
| --- | --- |
| Home | See how one bird call becomes one name, and hear a real call |
| Live | Listen with the microphone, or check a sound file, and get an answer for every 3 seconds |
| Dashboard | See every answer on a map, a timeline and a table, and name the unknown sounds |
| Birds | Look up all 104 birds with an ID card: 18 endemics and 86 others |
| Results | Read the project's own test scores from Weeks 3 to 5 |

## How the Live page works

1. The browser takes the sound from the microphone and cuts it into pieces of 3 seconds.
2. BirdNET v2.4 turns each piece into a fingerprint of 1,024 numbers. This runs inside the browser, so the sound never leaves the computer.
3. The page compares the fingerprint with the ID card of each bird. The closest card gives the name.
4. If even the closest card is not close enough (similarity below 0.629), the answer is "Unknown?".

The ID cards are made from three notebook files: `train_emb.npy` and `train_emb_table.csv` (Week 3), and `species_counts.csv` (Week 1). Choose them once at the bottom of the Live page. Until then, the page shows BirdNET's own guess and does not save it to the dashboard.

To give every visitor the ID cards, press "Download as one small file" and put that `cards.json` in the `ear/` folder.

Answers, names and ID cards are kept in your own browser, not on a server.

## Open it on your own computer

A web page cannot load its sounds and pictures when you double-click the file, so start a small local server first.

1. Install Python from https://www.python.org if you do not have it.
2. Open a terminal in this folder and run `python -m http.server 8000`.
3. Open http://localhost:8000 in your browser.

There is nothing to build. The site is plain HTML, CSS and JavaScript.

## What each file does

| File | Job |
| --- | --- |
| `index.html` | The words and boxes on every page |
| `style.css` | Colours, sizes and layout |
| `app.js` | Buttons, charts, map, sound player |
| `live.js` | The Live page: microphone, moving sound picture, answers |
| `ear/` | BirdNET for the browser, and the ID cards. See `ear/README.md` |
| `data.js` | The project's results and bird names |
| `map.js` | The outline of the hills and states |
| `media.js` | Credits for every photo and sound |
| `img/`, `audio/` | Photos and bird calls |

## Credits

- Learning data: BirdCLEF 2024.
- Forest test data: Ramesh et al. 2025, [Zenodo 16881041](https://doi.org/10.5281/zenodo.16881041), CC BY 4.0.
- Sound fingerprints: BirdNET v2.4, by the K. Lisa Yang Center for Conservation Bioacoustics at Cornell and Chemnitz University of Technology. The model files in `ear/` are under [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/): free to share for non-commercial use, with credit and the same licence. `ear/README.md` lists what was changed.
- TensorFlow.js, Apache License 2.0, runs the model.
- Map shapes: Natural Earth.
- Photos and bird calls: Wikimedia Commons. Each one has its own licence, author and link in `media.js` and at the bottom of the website. Photos are cropped and resized, and some sounds are shortened or made louder. The changed versions keep the same licence as the original.
