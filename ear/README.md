# The ear

This folder lets the Live page run BirdNET inside the browser, without a server.

| File | Job |
| --- | --- |
| `ear.js` | Background worker: turns 3 seconds of sound into 1,024 numbers, called a fingerprint |
| `tap.js` | Passes the microphone's sound to the page |
| `net.json`, `net.bin` | BirdNET v2.4, the part that makes the fingerprint |
| `head.json`, `head.bin` | BirdNET's own answers for 273 birds of the Western Ghats and 9 other sounds |
| `cards.json` | EchoGhats' ID cards. Empty until they are added |
| `tf*.js`, `*.wasm` | TensorFlow.js 4.22.0 by Google, Apache License 2.0 |

Some hosts, such as claude.ai, do not serve `.bin` files. There the same numbers sit as text in `net64.json` and `head64.json`, and `ear.js` finds them by itself.

## Licence of the BirdNET files

`net.*` and `head.*` are changed copies of BirdNET v2.4 by Stefan Kahl and the BirdNET team (Cornell Lab of Ornithology and Chemnitz University of Technology). BirdNET v2.4 is shared under CC BY-NC-SA 4.0, and these changed copies keep the same licence. The full text is in `LICENSE-BirdNET.txt`. They may not be used for commercial work.

What was changed:

1. The sound-to-picture step was rewritten in plain JavaScript in `ear.js`.
2. The numbers were stored in 16 bits instead of 32 bits, so the download is smaller.
3. The list of 6,522 sounds was cut to 282. The birds are those that BirdNET's own location model expects in the Western Ghats, plus the project's endemic birds that BirdNET knows.

Checked on 19 real pieces of sound: the fingerprints match the original model with a cosine similarity of 0.99999 or higher.
