The people and their movements are not stored here (345 MB). They come from github.com/microsoft/Microsoft-Rocketbox (MIT).
Put them in `human/`:
- `human/<Avatar>/<Avatar>_facial.fbx` and its textures, with .tga converted to .jpg (opacity maps to .png): Male_Adult_01, Medical_Male_02, Medical_Female_03
- `human/anim/<clip>.fbx` from Assets/Animations, without ".max": the clips listed in `loadClips` in src/shots.js
Then run `python tools/suits.py` to make the climbing suits. Voice: `tools/voice2.py --ref voices/ref_am_michael.wav`, then `tools/assemble2.py`, `tools/mix.py .`, `render.sh`.
