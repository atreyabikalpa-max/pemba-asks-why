# Daily episode runbook

Goal: one new, finished Pemba episode a day on YouTube channel **Pemba Asks Why** (`UC8IkhSXbd9s937yzBinfLSQ`). Never touch the channel The_unseen9.

## 1. Pick
Read `episodes.json`. Take the first idea that is not in `published`. If fewer than 5 ideas are left, add 10 new ones (questions a 4 to 7 year old asks). Skip anything medical, scary, religious, political, or that a child could copy and get hurt.

If an entry in `published` already has today's date (Asia/Kathmandu), stop: today's episode exists.

## 2. Check the facts
Find the answer in at least two reliable sources (NASA, FAO, university, museum, encyclopedia). Write them in `script.json` under `sources`. If two sources do not agree, pick another idea.

## 3. Script
11 to 13 lines, 85 to 110 words, 35 to 45 seconds. Look at `episodes/ep2-yak/script.json` for the format.
- Line 0 is Pemba screaming in the middle of a ridiculous problem. Line 1 is his question. The narrator explains one true thing. Pemba speaks 3 or 4 times. The last line gives kids something to do, then a visual joke leads back into the first frame.
- Easy English, warm, full sentences. New setting, new joke and new camera moves every time: do not reuse the last episode's structure shot for shot.
- Avoid word pairs that blur when spoken ("wool falls" was heard as "wolf falls").

## 4. Build
```bash
python3.11 -m venv ~/venv && ~/venv/bin/pip install -q -r requirements.txt && source ~/venv/bin/activate
bash new_episode.sh ep3-sun && cd ../ep3-sun          # write script.json, then src/shots.js (study episodes/*/shots.js)
python tools/voice.py                                  # about 1 minute per take on 2 cores
python tools/assemble.py && python tools/words.py .    # every line must score 0.9+, or be a harmless spelling difference
export SOFTWARE_GL=1
QS='&res=0.5&aa=4&nob=1&shadow=1024' node tools/capture.mjs sheet review/a.jpg 1.05 13    # LOOK at it, fix, repeat
QS='&res=0.35&aa=0' node tools/capture.mjs check       # must say CHECK OK
QS='&res=0.35&aa=0' node tools/capture.mjs cues && python tools/mix.py .
bash render.sh "renders/episode.mp4"                   # 30 to 50 minutes on 2 cores; wait for it
```
Useful parts: `Critter` (Pemba, and a friend with other colours), `valley(E, { day: true })` or night, `space(E)`, `makeMoon`, `Yak`, `puffs` (wool, clouds), `snow`, and `sdf.js` to sculpt anything new. Put reusable new characters or places in `src/core/` and copy them back to this repo.

## 5. Quality gate: every point must pass
- A frame every second looked at: nobody cropped, nothing floating or cutting through, captions readable and spelled right, picture matches the words.
- 1080x1920, 35 to 59 seconds, has sound, loudness about -14 LUFS.
- The final film transcribed with Whisper matches the script.
- Facts confirmed by two sources.

If a point fails, fix it. If it cannot be fixed today, upload as `private` and say exactly why.

## 6. Publish
1. `bash publish_file.sh "<mp4>"` prints a direct link.
2. Zapier, YouTube `upload_video`, connection `0299e51e-aaa3-8a91-813b-51b4441d0ae1`. **First confirm with `find_channel` (no parameters) on that connection that the channel is Pemba Asks Why.**
   Title: `<Question> <one emoji> Pemba Asks Why`. Description: 2 or 3 sentences, then hashtags starting with #shorts. Category 27, `made_for_kids: true`, `privacy_status: public`, language en.
3. Upload once only. If the result is unclear, list the channel's uploads before trying again.
4. Save `script.json`, `shots.js`, `data/` (without mix.wav), new `src/core` files and a cover to `episodes/<slug>/`, add the video to `published` and remove the idea in `episodes.json`, commit, push to `main`. Do not commit the MP4 to `main`.
