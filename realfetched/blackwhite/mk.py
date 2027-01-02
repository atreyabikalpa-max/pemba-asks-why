import json,re,os
S=json.load(open('script.json'))
P=[
(0,"This picture | is *black | and *white. | In *fifteen | *seconds, | you'll see it | in full *color."),
(1,"Watch. | I'm *flipping | the colors. | Now *stare | at the *dot, | and don't | move | your *eyes."),
(2,"Keep *staring. | The sky | is *orange, | and the faces | are *blue. | *Ignore it. | Just the *dot."),
(3,"*Three. | *Two. | *One."),
(4,"*Blue sky. | *Green grass. | A *red balloon."),
(5,"Now move | your *eyes. | It all *disappears, | because the color | was *never | there."),
(6,"Here's *why. | Your eye | has cells for | *red, | *green, | and *blue light. | Staring at | an *orange sky | wore out | the *red | and *green | ones."),
(7,"So when | the picture | turned *gray, | only *blue | was still | *awake, | and you saw | a *blue sky."),
(8,"Don't *believe me? | Play it again | with *one eye | closed, | then *switch eyes | at the end. | The color | is *gone.")]
n=lambda s: ' '.join(re.sub(r'[*|]',' ',s).split())
g=json.load(open('gaps.json')) if os.path.exists('gaps.json') else [.22,.5,1.6,.35,1.3,.3,.25,.28,0]
S.update(title="Black and White",lines=[dict(p=p,text=n(c),caps=re.sub(r'\.(?= \||$)','',c)) for p,c in P],lead=.08,outro=1.1,gaps=g,rate=3.0,maxpause=.5,silence=[],music="orchestra",structure="hook, rules, stare, reveal, twist, why, proof/replay",sources=["Zaidi et al. 2012, Current Biology 22(3): Neural locus of color afterimages","Communications Psychology 2025: The non-opponent nature of colour afterimages (cone adaptation)"])
json.dump(S,open('script.json','w'),indent=1); print(sum(len(l['text'].split()) for l in S['lines']),'words')
