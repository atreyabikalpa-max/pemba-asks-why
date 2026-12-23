# Daily episode runbook

Goal: one new, finished Pemba episode a day on YouTube channel **Pemba Asks Why** (`UC8IkhSXbd9s937yzBinfLSQ`), then on Pemba's TikTok, Instagram and (once connected) Facebook page. A longer widescreen video every Sunday. Never touch the channel The_unseen9.

## 0. Anything waiting?
If an entry in `published` has status `pending upload`, its film is finished but Zapier refused the upload. List the channel's uploads first: if that title is already there, just record its id. If not, publish it now with the details in `pending` (section 6), then post it to TikTok and Instagram if its `tiktok` / `instagram` fields are missing, then set `youtube`, status `public`, remove `pending`, commit and push. Do this before anything else.

## Growth rules (from channel data, 23 Dec 2026)
A close match, a made-for-kids 3D channel started in October 2026, reached about 48,000 subscribers with 50 videos of mostly 31 to 38 seconds. Its hits (1 to 7 million views each) were **things that happen to a child's own body** and **animals doing something bizarre**. Its letters, shapes and space videos stayed near 10,000 to 20,000.
- Alternate: one "my body" question, one "strange animal" question. A Himalayan animal about once a week, since that is Pemba's own territory. Sky and weather questions only occasionally.
- Something strange must be happening **to Pemba or right in front of him** in the first frame, already moving, and understandable with the sound off.
- Show the inside or the close-up that a camera cannot: under the skin, inside the ear, between the toes. That reveal is the payoff; hint at it by second 3 and deliver it by about second 15.
- Learn from topics, never copy: no other channel's title, script, shots or characters.

## 1. Pick
Read `episodes.json`. Take the first idea that is not in `published`. If fewer than 5 ideas are left, add 10 new ones (questions a 4 to 7 year old asks). Everyday harmless body questions are good (hiccups, wrinkly fingers). Skip illness, injury, medicine, scary, religious, political, or that a child could copy and get hurt.

If an entry in `published` already has today's date (Asia/Kathmandu), stop after section 0: today's episode exists.

## 2. Check the facts
Find the answer in at least two reliable sources (NASA, FAO, university, museum, encyclopedia). Write them in `script.json` under `sources`. If two sources do not agree, pick another idea.

## 3. Script
9 to 11 lines, 70 to 90 words, 30 to 38 seconds. Look at `episodes/ep2-yak/script.json` for the format.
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
bash render.sh "renders/episode.mp4"                   # 40 to 70 minutes on 2 cores. Run it in the background and wait in 9 minute steps; run the same command again to resume
```
Useful parts: `Critter` (Pemba, and a friend with other colours), `valley(E, { day: true })` or night, `space(E)`, `makeMoon`, `Yak`, `puffs` (wool, clouds), `snow`, and `sdf.js` to sculpt anything new. Put reusable new characters or places in `src/core/` and copy them back to this repo.

Render speed: `aa=4` is over 4 times slower than the default `aa=0&fxaa=1` and looks no better. Time 0.3 s of your heaviest shot first (`node tools/capture.mjs video /tmp/t.mp4 5 5.3`); over 5 seconds a frame means too much geometry. After any change to shots or timing, render with `FRESH=1`.

## 5. Quality gate: every point must pass
- A frame every second looked at: nobody cropped, nothing floating or cutting through, captions readable and spelled right, picture matches the words.
- 1080x1920, 28 to 45 seconds, has sound, loudness about -14 LUFS.
- The final film transcribed with Whisper matches the script.
- Facts confirmed by two sources.

If a point fails, fix it. If it cannot be fixed today, upload as `private` and say exactly why.

## 6. Publish
1. If the film is over 50 MB, re-encode it: `ffmpeg -i in.mp4 -c:v libx264 -preset slow -crf 21 -maxrate 14M -bufsize 28M -pix_fmt yuv420p -c:a copy -movflags +faststart share.mp4`. Then `bash publish_file.sh "<mp4>"` prints a direct link.
2. Zapier, YouTube `upload_video`, connection `0299e51e-aaa3-8a91-813b-51b4441d0ae1`. **First confirm with `find_channel` (no parameters) on that connection that the channel is Pemba Asks Why.**
   Title: `<Question> <one emoji> Pemba Asks Why`. Description: 2 or 3 sentences, then hashtags starting with #shorts. Category 27, `made_for_kids: true`, `privacy_status: public`, language en.
3. If Zapier answers 429, wait 75 seconds, list the uploads playlist `UU8IkhSXbd9s937yzBinfLSQ`, and retry only if the video is not there (up to 3 tries). Still refused: save the entry with status `pending upload` and a `pending` block, as in section 0, and say so. The upload allowance resets at midnight US Pacific time. Upload once only. If the result is unclear, list the channel's uploads before trying again.
4. **TikTok and Instagram, through the Buffer connector** (organization `6b2b4e7b980c16b8f3aa8ab5`). Do this only after the YouTube upload is public. If YouTube refused it as `pending upload` but the film passed the quality gate, still post here.
   - TikTok channel `6b2b508301be4a856cc07414` and Instagram channel `6b2b4fe801be4a856cc06efc`. These two only.
   - `upload_asset` with the direct link from `publish_file.sh`, wait until it is `ready`, then `create_post` once per channel: `mode: shareNow`, `schedulingType: automatic`. TikTok: `metadata.tiktok.isAiGenerated: true`. Instagram: `metadata.instagram` = `type: reel`, `shouldShareToFeed: true`, `isAiGenerated: true`.
   - These apps are for people aged 13 and over, so write the caption **to parents**: one line starting from the child's question, one line about Pemba, one line "Follow for tomorrow's question: <next idea>", then 5 hashtags (TikTok: #parenting #kidsoftiktok #scienceforkids #redpanda + 1 topic tag; Instagram: #parenting #momlife #scienceforkids #redpanda + 1 topic tag).
   - Check with `get_post` until each is `sent` or `error`. Before any retry, use `list_posts` to be sure it did not go out. Never post the same film twice on one channel.
   - **Facebook:** call `list_channels`. If a Facebook page named "Pemba Asks Why" is connected, post the same film there too (`metadata.facebook.type: reel`, Instagram's caption). Any other Facebook page: leave it alone. No page yet: skip it without comment.
   - **Story for parents (Instagram, and the Facebook page if there is one):** after the reel is `sent`, make the card, look at it, commit it as `episodes/<slug>/story.jpg`, push, `upload_asset` with its raw.githubusercontent.com link (use the commit SHA), then `create_post` with `type: story`, `shouldShareToFeed: false`, `isAiGenerated: true`, `mode: shareNow`. One story a day. Card: `QS='&nocap=1&aa=0&fxaa=1&nob=1' node tools/capture.mjs frames review/f 0.5` (pick a moment with Pemba's face in the lower half and no labels), then `python story.py review/f/t0.50.jpg "<Question>" story.jpg`.
   - Films kept private on YouTube because of a failed check are not posted here at all.
5. Save `script.json`, `shots.js`, `data/` (without mix.wav), new `src/core` files and a cover to `episodes/<slug>/`, add the video to `published` (with the `youtube`, `tiktok` and `instagram` post ids) and remove the idea in `episodes.json`, commit, push to `main`. Do not commit the MP4 to `main`.

6. **Widescreen copy for the Sunday video.** After everything above is posted and saved, in the episode folder: move `renders/pieces` away, then `QS='&wide=1&res=0.75&aa=0&fxaa=1&nob=1&shadow=1024' FRESH=1 bash render.sh renders/wide.mp4` (run in the background, resumable without FRESH). First look at a sheet with the same QS (`sheet review/w.jpg 2 5`): nobody cut off, nothing missing at the sides. Then `bash wide_store.sh put renders/wide.mp4 <two-digit episode number>`. If this fails, say so but never hold back the daily episode for it.

## 6b. Sunday long video (Sundays, after the daily episode)
Longer videos bring watch hours, which is how the channel qualifies for ad income. `bash wide_store.sh get /tmp/wide`, then join the films not yet used in an earlier long video with `bash sunday.sh /tmp/sunday.mp4 <films, strongest first>`. Needs at least 5 films and more than 3 minutes 10 seconds; with fewer, wait for next Sunday. Watch a frame every 5 seconds before publishing. Upload once through `publish_file.sh` and Zapier: title `<strongest question> + More Funny Animal and Science Questions | Pemba Asks Why`, description with chapter times starting at 0:00, no #shorts, category 27, `made_for_kids: true`, public. YouTube only. Record it in `episodes.json` under `long` (date, youtube id, episode numbers), then `wide_store.sh drop` those numbers.

## Limits on marketing
Allowed: our own posts on our own accounts. Never: spend money, buy or trade followers, views or likes, post in other people's groups or comments, message strangers, copy other channels, or write fake reviews or comments. Every episode needs its own setting, joke, camera work and script: YouTube does not pay for repetitive, template-made videos.

## 7. Sunday review
On Sundays, before picking, read the results: YouTube views, average percentage watched and subscribers gained per video (YouTube Analytics `v2/reports`, `ids=channel==MINE`, through the same Zapier connection) and Buffer `list_posts` with metrics. Write one short dated paragraph in `RESULTS.md`: what held attention, what did not. Move ideas like the best performers to the top of `ideas`, and change the growth rules only when at least 7 videos support the change.
