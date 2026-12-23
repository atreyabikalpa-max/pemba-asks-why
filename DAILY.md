# Daily episode runbook

Goal: one new, finished Pemba episode a day on YouTube channel **Pemba Asks Why** (`UC8IkhSXbd9s937yzBinfLSQ`), then on Pemba's TikTok, Instagram and Facebook Page. A longer widescreen video every Sunday. Never touch the channel The_unseen9.

## 0. Anything waiting?
If an entry in `published` has status `pending upload`, its film is finished but Zapier refused the upload. List the channel's uploads first: if that title is already there, just record its id. If not, publish it now with the details in `pending` (section 6), then post it to TikTok and Instagram if its `tiktok` / `instagram` fields are missing, then set `youtube`, status `public`, remove `pending`, commit and push. Do this before anything else.

## Growth rules (from channel data, 23 Dec 2026)
The closest match, a made-for-kids 3D channel that started 20 Oct 2026, had every one of its first 9 videos stay under 20,000 views. Its first video over a million came around upload 16, after it moved from letters and shapes to **weird things happening to a body**. Four of its 50 videos passed 6 million: an eyelash in the eye, a lizard licking its own eyeball, growing shark teeth, a lizard dropping its tail. Same length (32 to 38 s), one a day, same time every day.
- **Say the weird thing itself, never a polite question.** Title = the strangest true moment in under 60 characters, one or two words in capitals, one or two emojis, true. "This Gecko's Tail FELL OFF... and It's Still Wiggling!" and not "Why do geckos drop their tails?". No "Pemba Asks Why" in the title: the channel name already shows it. The question goes in the first line of the description, for search.
- Rotate three kinds: (a) something gross or strange in **your own body**, (b) an animal doing something **bizarre**, (c) **what if it happened to Pemba** (his tongue, ears, teeth, tail become an animal's). A Himalayan animal about once a week. No sky, weather, letters or counting for now.
- Something strange must be happening **to Pemba** in the first frame, already moving, clear with the sound off.
- Learn from topics, never copy: no other channel's title, script, shots or characters. If that channel already covered a question, find a different one (eyelashes, shark teeth, eyeball licking, hyena jaws, chameleon tongue, trapped ear water and cube-shaped wombat poop are taken).

## 1. Pick
If `scripts/` holds a file whose question is not in `published`, use the lowest number: it is a finished script with title, look, twist and sources. Check its facts again quickly, then build it. When fewer than 3 are left, write 5 more there the same way (section 3).

Otherwise read `episodes.json`. Take the first idea that is not in `published`. If fewer than 5 ideas are left, add 10 new ones (questions a 4 to 7 year old asks). Everyday harmless body questions are good (hiccups, wrinkly fingers). Skip illness, injury, medicine, scary, religious, political, or that a child could copy and get hurt.

If an entry in `published` already has today's date (Asia/Kathmandu), stop after section 0: today's episode exists.

## 2. Check the facts
Find the answer in at least two reliable sources (NASA, FAO, university, museum, encyclopedia). Write them in `script.json` under `sources`. If two sources do not agree, pick another idea.

## 3. Script: a tiny comedy, not a lesson
11 or 12 short lines, 75 to 90 words, 28 to 36 seconds. Models: `scripts/*.json`. Episodes 1 and 2 are the OLD way (the narrator lectures, nothing surprises after second 10): do not copy their structure.
1. **0 to 2 s, disaster.** Pemba shouts about something ridiculous that is happening to him right now.
2. **2 to 6 s, wrong guess.** He or the narrator names it; Pemba guesses wrong or panics more.
3. **6 to 18 s, the reveal.** Go inside or very close. One fact only, shown, not described.
4. **18 to 26 s, "but here's the weird part".** A second surprise bigger than the first. No script without one: write it in `twist` first, and if the twist is dull, pick another question.
5. **Last 4 s, Pemba pays for it.** He tries it himself and it goes wrong, straight back into the first frame. No moral, no "so remember, kids".
- Pemba and the narrator **talk to each other**: he speaks 5 or more times, never more than two narrator lines in a row except at the reveal. The narrator teases him kindly.
- At most 14 words a line, one picture per line, a new picture at least every 3 seconds. Words a 5 year old uses.
- Read it aloud as a parent. If you did not smile twice, rewrite it. If any line could be cut without missing it, cut it.
- Keep "scientists think" where it is a theory. If sources disagree on a number, leave the number out.
- Avoid word pairs that blur when spoken ("wool falls" was heard as "wolf falls"). New setting, joke and camera work every time.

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
bash render.sh "renders/episode.mp4"                   # about 10 to 20 minutes on 2 cores at the default res 0.75 (looks the same as res 1). Run it in the background; run the same command again to resume
```
**Be quick (the owner asked for this).** Do slow things side by side, never one after the other:
- Install and `voice.py` run in the background from the first minute, while you write `shots.js`. Record 2 takes a line; redo only the lines that fail.
- Reuse sets and characters from `src/core/` with new props, light and camera work. Sculpt at most one or two new things a day.
- Test pictures at `res=0.4&aa=0`, one full sheet per round. Fix everything you see in one go: aim for 3 rounds, not 10. The quality gate in section 5 stays the same.
- While the film renders, write the title, captions, Story card and the parents' line. Upload to Buffer while YouTube is processing.
- Aim to be live on every platform within 90 minutes of starting. The widescreen copy comes after that. Note the real minutes of each step in `RESULTS.md` once a week.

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
   Title: from the script file, by the growth rules. Description: the plain question first, then 2 sentences, then hashtags starting with #shorts. Category 27, `made_for_kids: true`, `privacy_status: public`, language en.
3. If Zapier answers 429, wait 75 seconds, list the uploads playlist `UU8IkhSXbd9s937yzBinfLSQ`, and retry only if the video is not there (up to 3 tries). Still refused: save the entry with status `pending upload` and a `pending` block, as in section 0, and say so. The upload allowance resets at midnight US Pacific time. Upload once only. If the result is unclear, list the channel's uploads before trying again.
4. **TikTok and Instagram, through the Buffer connector** (organization `6b2b4e7b980c16b8f3aa8ab5`). Do this only after the YouTube upload is public. If YouTube refused it as `pending upload` but the film passed the quality gate, still post here.
   - TikTok channel `6b2b508301be4a856cc07414` and Instagram channel `6b2b4fe801be4a856cc06efc`, plus the Facebook Page below. These three only.
   - First make the version for parents: `bash hook.sh share.mp4 parents.mp4 "<line>"`. It puts one line over the first 2.4 seconds. Up to 9 words, different every day, about THIS film, for example "Your kid WILL ask you this one day", "Bet you don't know this one either", "Show this to a kid who hates bath time". Look at a frame at 1 s. YouTube gets the clean film without it.
   - Host `parents.mp4` with `publish_file.sh` only after the YouTube upload has finished (it replaces the earlier file). `upload_asset` with that link, wait until it is `ready`, then `create_post` once per channel: `mode: shareNow`, `schedulingType: automatic`. TikTok: `metadata.tiktok.isAiGenerated: true`. Instagram: `metadata.instagram` = `type: reel`, `shouldShareToFeed: true`, `isAiGenerated: true`.
   - These apps are for people aged 13 and over, so write the caption **to parents**, 3 short lines: (1) the weird fact in one sentence; (2) a reason to send it to someone, because sends and watch time are what Instagram says it ranks by: "Send this to a parent whose kid asks why 400 times a day", fitted to the topic and different every day; (3) "What did your kid ask today? The best question becomes an episode." Use line 3 on about every second post and "Follow for tomorrow: <weird thing>" on the others, then 5 hashtags (TikTok: #parenting #kidsoftiktok #scienceforkids #redpanda + 1 topic tag; Instagram: #parenting #momlife #scienceforkids #redpanda + 1 topic tag).
   - Check with `get_post` until each is `sent` or `error`. Before any retry, use `list_posts` to be sure it did not go out. Never post the same film twice on one channel.
   - **Cover:** the cover is what people see on the profile. Episode 2's was only brown hair. Pick a moment where Pemba's shocked face is big and the strange thing is visible, look at that frame, and set it on every platform: `assets: [{"video": {"id": ..., "metadata": {"thumbnailOffset": <milliseconds>}}}]`. The very first frame of the film must also show Pemba, never only a texture or an empty set.
   - **Facebook:** post the parents' version to the Page "Pemba asks why", Buffer channel `6b2bc13201be4a856cc7064c` (`metadata.facebook.type: reel`, Instagram's caption). This Page only. Save the post id as `facebook` in `episodes.json`.
   - **Story for parents (Instagram, and the Facebook page if there is one):** after the reel is `sent`, make the card, look at it, commit it as `episodes/<slug>/story.jpg`, push, `upload_asset` with its raw.githubusercontent.com link (use the commit SHA), then `create_post` with `type: story`, `shouldShareToFeed: false`, `isAiGenerated: true`, `mode: shareNow`. One story a day. Card: `QS='&nocap=1&aa=0&fxaa=1&nob=1' node tools/capture.mjs frames review/f 0.5` (pick a moment with Pemba's face in the lower half and no labels), then `python story.py review/f/t0.50.jpg "<Question>" story.jpg`.
   - Films kept private on YouTube because of a failed check are not posted here at all.
5. Save `script.json`, `shots.js`, `data/` (without mix.wav), new `src/core` files and a cover to `episodes/<slug>/`, add the video to `published` (with the `youtube`, `tiktok`, `instagram` and `facebook` post ids) and remove the idea in `episodes.json`, commit, push to `main`. Do not commit the MP4 to `main`.

6. **Widescreen copy for the Sunday video.** After everything above is posted and saved, in the episode folder: move `renders/pieces` away, then `QS='&wide=1&res=0.75&aa=0&fxaa=1&nob=1&shadow=1024' FRESH=1 bash render.sh renders/wide.mp4` (run in the background, resumable without FRESH). First look at a sheet with the same QS (`sheet review/w.jpg 2 5`): nobody cut off, nothing missing at the sides. Then `bash wide_store.sh put renders/wide.mp4 <two-digit episode number>`. If this fails, say so but never hold back the daily episode for it.

## 6b. Sunday long video (Sundays, after the daily episode)
Longer videos bring watch hours, which is how the channel qualifies for ad income. `bash wide_store.sh get /tmp/wide`, then join the films not yet used in an earlier long video with `bash sunday.sh /tmp/sunday.mp4 <films, strongest first>`. Needs at least 5 films and more than 3 minutes 10 seconds; with fewer, wait for next Sunday. Watch a frame every 5 seconds before publishing. Upload once through `publish_file.sh` and Zapier: title `<strongest question> + More Funny Animal and Science Questions | Pemba Asks Why`, description with chapter times starting at 0:00, no #shorts, category 27, `made_for_kids: true`, public. YouTube only. Record it in `episodes.json` under `long` (date, youtube id, episode numbers), then `wide_store.sh drop` those numbers.

## Limits on marketing
Allowed: our own posts on our own accounts. Never: spend money, buy or trade followers, views or likes, post in other people's groups or comments, message strangers, copy other channels, or write fake reviews or comments. Every episode needs its own setting, joke, camera work and script: YouTube does not pay for repetitive, template-made videos.

## 7. Sunday review
On Sundays, before picking, read the results: YouTube views, average percentage watched and subscribers gained per video (YouTube Analytics `v2/reports`, `ids=channel==MINE`, through the same Zapier connection) and Buffer `list_posts` with metrics. If the owner passed on questions from commenters, put real children's questions at the top of `ideas` (never use a child's name). Compare the new-style films (from episode 3) with episodes 1 and 2. Write one short dated paragraph in `RESULTS.md`: what held attention, what did not. Move ideas like the best performers to the top of `ideas`, and change the growth rules only when at least 7 videos support the change.
