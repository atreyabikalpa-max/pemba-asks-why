import json,subprocess
for it in range(3):
    L=json.load(open('data/lines.json'))['lines']; W=json.load(open('data/words.json'))
    g=json.load(open('script.json'))['gaps']
    f=lambda w,l:[x for x in W if x['line']==l and x['w'].lower().startswith(w)][0]
    H=f('happy',5)['s']; go=f('go',3)['e']; l4=f('seventeen',4)['s']; n=f('nine',4)['e']
    print('go end',go,'17 at',round(l4-(H-10),2),'nine end',round(n-(H-10),2),'count',round(H-go,2),'total',L[-1]['end'])
    TG=go+.10; g[3]+=TG+3.65-l4; g[4]+=(TG+10-H)-(TG+3.65-l4)
    json.dump(g,open('gaps.json','w')); subprocess.run(['python3','mk.py']); subprocess.run('/home/claude/venv/bin/python tools/assemble2.py >/tmp/as.log 2>&1',shell=True)
