# EchoGhats

EchoGhats listens to bird sounds from the Western Ghats, names the birds it knows, and says "Unknown?" when it is not sure.

This repository holds the project website. It is a final-year student project and a prototype, not a survey tool.

## What is on the website

| Page | What you can do there |
| --- | --- |
| Home | See how one bird call becomes one name, and hear a real call |
| Dashboard | See every answer on a map, a timeline and a table, and name the unknown sounds |
| Birds | Look up the 18 endemic birds in the project |
| Results | Read the project's own test scores from Weeks 3 to 5 |
| Sound lab | Turn any sound file into a picture |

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
| `data.js` | The project's results and bird names |
| `map.js` | The outline of the hills and states |
| `media.js` | Credits for every photo and sound |
| `img/`, `audio/` | Photos and bird calls |

## Credits

- Learning data: BirdCLEF 2024.
- Forest test data: Ramesh et al. 2025, [Zenodo 16881041](https://doi.org/10.5281/zenodo.16881041), CC BY 4.0.
- Sound fingerprints: BirdNET v2.4, by the K. Lisa Yang Center for Conservation Bioacoustics at Cornell and Chemnitz University of Technology.
- Map shapes: Natural Earth.
- Photos and bird calls: Wikimedia Commons. Each one has its own licence, author and link in `media.js` and at the bottom of the website. Photos are cropped and resized, and some sounds are shortened or made louder. The changed versions keep the same licence as the original.
