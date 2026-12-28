import json,re
S=json.load(open('script.json'))
P=[
(0,"All the *doors | and *windows | were *locked."),
(0,"The *old man | inside had | been *killed."),
(0,"But how did | the *killer | *escape?"),
(1,"This *really happened, | in *Denver, | *1941."),
(1,"*Philip Peters | was | *seventy-three, | and he was | living *alone, | because his *wife | was in the | *hospital | with a | *broken hip."),
(1,"One evening, | his *neighbors | were expecting | him for *dinner, | but he *never | showed up."),
(2,"They got *worried, | and that | *same night, | he was found | *dead | in his own | *home."),
(2,"The *police | searched | *every room, | but *nobody | was there, | and *nothing | was *broken."),
(2,"They did notice | a small *trapdoor | in the closet | *ceiling, | but it looked | far *too small | for a | *grown man, | so they | *moved on."),
(3,"When his *wife | came home | with a | *housekeeper, | the *noises | started."),
(4,"They heard | strange *tapping | at *night, | and *food | kept | *disappearing | from the | *kitchen."),
(4,"Then one day, | the *housekeeper | saw a *door | slowly | *opening, | and a *thin, | *white hand | came | *around it."),
(5,"She was sure | the house was | *haunted, | so she *quit."),
(5,"His wife | *moved away too, | and the house | was left | *empty."),
(5,"But the | *neighbors | kept seeing | *lights | turning on | *inside."),
(6,"So the *police | kept | *watching it."),
(6,"*Nine months | after the | *murder, | two *detectives | were standing | in the house | when they heard | a *lock | *click | *upstairs."),
(6,"They *ran up, | pulled open | the *closet, | and saw | two *legs | *disappearing | into that | tiny *trapdoor."),
(6,"They *grabbed him, | and pulled | him *down."),
(7,"His name was | *Theodore Coneys, | a *homeless man | who had known | Philip | *years before."),
(7,"He had | *sneaked in | to steal *food, | found the | *trapdoor, | and *secretly | moved into | the *attic, | *five weeks | *before | the *murder."),
(7,"Then Philip | *caught him | at the | *refrigerator, | and Coneys | *killed him."),
(7,"But he | *never escaped."),
(7,"He just *climbed | back into | the *attic, | and *lived there | for *nine | *more months, | coming down | at *night | to *steal food."),
(8,"So *tonight, | if you hear | something | *moving | above your *bed, | are you *sure | you live | *alone?"),
(8,"*Follow, | for the next | *true story.")]
n=lambda s: ' '.join(re.sub(r'[*|]',' ',s).split())
S.update(lines=[dict(p=p,text=n(c),caps=re.sub(r'[.,](?= \||$)',lambda m:m.group(0) if m.group(0)==',' else '',c)) for p,c in P],lead=.15,outro=1.1,gaps=[.75,.6,.65,.7,.7,.7,.95,.95,0],rate=2.48,maxpause=.85,silence=[],music="orchestra",structure="hook, lead, body1, loop, body2, loop, body3 twist + full answer, cta",sources=["Denver Public Library: Tale of the Denver Spider Man","9NEWS Denver","Wikipedia: Theodore Edward Coneys","Historical Crime Detective: doors and windows locked, trapdoor noted, routine checks, lock click, pulled down"])
json.dump(S,open('script.json','w'),indent=1); print(sum(len(l['text'].split()) for l in S['lines']),'words')
