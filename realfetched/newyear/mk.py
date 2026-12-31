import json,re
S=json.load(open('script.json'))
P=[
(0,"You have | *ten seconds | to catch | *midnight."),
(1,"A *New Year's | *countdown | is about | to start, | but after | *three numbers, | the clock | goes *blank."),
(2,"So keep | *counting | in your head, | and when | you think | it's *midnight, | *shout, | *Happy | *New Year!"),
(3,"And don't let me | *trick you. | *Ready? | *Go!"),
(4,"*Seventeen. | *Four. | Wait, was that | your *phone? | *Nine."),
(5,"*Happy | *New Year!"),
(6,"Now, if you | shouted | too *early, | I have | *bad news."),
(7,"In one study, | people counted | *two minutes | in their heads. | The under *thirties | stopped about | *five seconds | early, | but the over *fifties | stopped more than | *thirty seconds | early."),
(8,"So if you | were *early, | you count | like a *grandparent. | Were you | *early, | *late, | or *perfect?")]
n=lambda s: ' '.join(re.sub(r'[*|]',' ',s).split())
g=json.load(open('gaps.json')) if __import__('os').path.exists('gaps.json') else [.22,.25,.22,4,1.0,1.35,.25,.28,0]
S.update(title="The Midnight Test",lines=[dict(p=p,text=n(c),caps=re.sub(r'\.(?= \||$)','',c)) for p,c in P],lead=.08,outro=1.1,gaps=g,rate=3.0,maxpause=.5,silence=[],music="orchestra",structure="hook, rules, demo, trick, countdown, blank, midnight, twist, question",sources=["Ferreira et al. 2016, Arquivos de Neuro-Psiquiatria 74(4): Time perception and age"])
json.dump(S,open('script.json','w'),indent=1); print(sum(len(l['text'].split()) for l in S['lines']),'words')
