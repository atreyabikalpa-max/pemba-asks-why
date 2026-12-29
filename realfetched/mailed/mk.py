import json,re
S=json.load(open('script.json'))
P=[
(0,"This | *five-year-old girl | is about | to be sent | through the | *mail."),
(1,"Back in | *1914, | her *parents | wanted her | to visit her | *grandma, | but a | *train ticket | across the | *mountains | was too | *expensive."),
(1,"So they checked | the *post office | *rules, | and realized | you could *mail | a package | of up to | *fifty pounds."),
(2,"And since | she weighed | just | *forty-eight | and a *half, | they stuck | *stamps | right onto | her *coat, | and *handed her | over."),
(3,"She then rode | through the | *snowy mountains | in the | *mail car, | surrounded by | *letters | and *boxes, | while her mom's | *cousin, | who was the | *mail clerk, | kept an *eye | on her."),
(4,"And when | the *train | finally | *arrived, | he took her | straight to her | *grandma's door, | and *delivered her | like a | *package."),
(5,"But when the | *post office | *found out, | they had to make | a brand | *new rule, | that you *can't | mail | *people.")]
n=lambda s: ' '.join(re.sub(r'[*|]',' ',s).split())
S.update(title="The Girl Who Was Mailed",lines=[dict(p=p,text=n(c),caps=re.sub(r'\.(?= \||$)','',c)) for p,c in P],lead=.1,outro=.9,gaps=[.28,.3,.3,.3,.35,0],rate=2.95,maxpause=.42,silence=[],music="orchestra",structure="hook, reason, idea, stamps, journey, delivery, punchline",sources=["Smithsonian National Postal Museum","Wikipedia: Charlotte May Pierstorff","KTVB"])
json.dump(S,open('script.json','w'),indent=1); print(sum(len(l['text'].split()) for l in S['lines']),'words')
