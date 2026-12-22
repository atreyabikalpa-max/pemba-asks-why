# Pemba Asks Why

A short 3D cartoon series for ages 4–7. Pemba, a curious red panda from the Himalayas, asks one question per episode. Everything on screen is drawn in code with three.js, and the voices run locally with Chatterbox.

**Watch episode 1, "Why does the Moon follow me?":** [Pemba Asks Why - Ep 1 Moon.mp4](episodes/ep1-moon/Pemba%20Asks%20Why%20-%20Ep%201%20Moon.mp4)

![Episode 1 cover](episodes/ep1-moon/Pemba%20Ep%201%20cover.jpg)

## What's in here

| Path | What it is |
|---|---|
| `src/core/critter.js` | Pemba's 3D model, fur, face and poses (also his snow-leopard friend) |
| `src/core/night.js` | The valley, the Moon, the space road and the toy car |
| `episodes/*/shots.js` | Each episode's shots, timed to the spoken words |
| `episodes/*/script.json` | Each episode's lines, captions, pauses and sources |
| `voices/voices.json` | Chatterbox settings for the narrator and Pemba |
| `voices/*-sample.wav` | A sample of each finished voice |
| `DAILY.md` | How the daily episode is made and published |
| `src/core/yak.js` | Mister Yak, wool and snow |
| `tools/` | Voice, word timing, sound mix and frame capture |
| `render.sh` | Renders the final MP4 |
| `episodes/` | Finished videos and covers |

## Setup

You need Node.js 22+, Google Chrome, Python 3.11, and ffmpeg with `rubberband` and `libx264`. The scripts run in a Bash shell (Git Bash on Windows).

```bash
python3.11 -m venv .venv
source .venv/bin/activate        # Git Bash on Windows: source .venv/Scripts/activate
pip install -r requirements.txt
```

The first run downloads the Chatterbox and Whisper models. No API keys are needed.

## Rebuild an episode

Run `bash new_episode.sh <name>`, copy that episode's `script.json` and `data/` into the new folder and its `shots.js` into `src/`, then follow steps 4 and 5 of [DAILY.md](DAILY.md).

## Make a new episode

1. **Run `bash new_episode.sh <name>`** for a clean working folder.
2. **Write `script.json`.** One line is one shot.
   - `who`: `"N"` for the narrator, `"P"` for Pemba.
   - `text`: what is said. Write numbers as words. A sentence can run over several lines, but keep the same speaker.
   - `caps`: captions split with `|`, with `*` before the yellow word. Start each caption with a word from the line.
   - `gap`: seconds of silence after the sentence.
   - Remove the old `takes` list, and update `title` and `sources`.
3. **Record the voices:** `python tools/voice.py`. It makes two takes per sentence. Listen to them, then pick favourites in `script.json`, for example `"takes": { "04": 1 }` for line 4, take 1. Line numbers start at 0. To redo a take, delete its file and change the seed in `tools/voice.py`.
4. **Time the words:** run `assemble.py`, then `words.py`, as above.
5. **Draw the shots** in `src/shots.js`. Useful pieces:
   - `cut(i)` is when line `i` starts, and `Wd('word', i)` is when a word is spoken.
   - `P.pose({...})` sets Pemba's arms, legs, head, eyes, mouth and tail. `P.run(...)` is his panic run.
   - `N.moon.place(cam, x, y, size)` puts the Moon at a spot in the picture.
   - `cue(time, 'boing')` adds a sound. The names are listed in `tools/mix.py`.
   - Line numbers in this file belong to episode 1, so update them all.
6. **Check it:** `node tools/capture.mjs check`, then `node tools/capture.mjs sheet review/all.jpg 0.7 13` for a page of frames. Look at every one.
7. **Mix and render** with the last three commands above.

### What makes it a Pemba episode

- Open mid-disaster: Pemba is in a ridiculous problem within the first 3 seconds, then asks his question.
- Teach one true thing, checked against a reliable source listed in `script.json`.
- End on a joke that leads back into the first frame, so the Short loops.
- Mark the video "made for kids" on YouTube.

## The voices

Both characters use Chatterbox's built-in voice with different settings. **No reference clip was used**, so `reference` is `null` for both.

| | Narrator | Pemba |
|---|---|---|
| Exaggeration | 0.62 | 0.95 |
| CFG weight | 0.42 | 0.35 |
| Temperature | 0.8 | 0.8 |
| Pitch | unchanged | ×1.32 |
| Speed | ×0.89 | ×1.009 |

The WAV files in `voices/` are samples of the finished sound. To use a reference clip, set `reference` to a WAV path. Only clone a voice you have permission to use.

## Credits

- Rendering engine, capture, word-timing and sound tools: adapted from the free **Faceless Shorts** Claude skill, whose README says its code is "free to use in your videos". It includes no formal open-source licence, so check with its author before reusing those parts elsewhere.
- [three.js](https://threejs.org): MIT, see `vendor/LICENSE-three.txt`
- Inter font: SIL Open Font License 1.1, see `fonts/LICENSE-Inter.txt`
- [Chatterbox](https://github.com/resemble-ai/chatterbox) by Resemble AI, and faster-whisper: installed separately

No licence has been chosen for this repository yet.
