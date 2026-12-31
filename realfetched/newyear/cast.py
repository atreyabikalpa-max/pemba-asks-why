import subprocess,io,os,sys
from PIL import Image
R='/home/claude/rb/repo'
def g(p): 
    r=subprocess.run(['git','-C',R,'show','HEAD:'+p],capture_output=True); return r.stdout if r.returncode==0 else None
for c in sys.argv[1:]:
    n=c.split('/')[1]; b=f'Assets/Avatars/{c}'; D=f'/home/claude/ma/human/{n}'; os.makedirs(D,exist_ok=True)
    ls=subprocess.run(['git','-C',R,'ls-tree','--name-only','HEAD',b+'/Textures/'],capture_output=True,text=True).stdout.split(); ids=set()
    for f in ls:
        q=os.path.basename(f)
        if not q.endswith('.tga'): continue
        ids.add(q.split('_')[0]); im=Image.open(io.BytesIO(g(f)))
        if 'opacity' in q: im.resize((1024,1024)).save(f'{D}/{q[:-4]}.png')
        else: im.convert('RGB').resize((1024,1024) if 'normal' in q or 'spec' in q else (2048,2048)).save(f'{D}/{q[:-4]}.jpg',quality=92)
    open(f'{D}/{n}_facial.fbx','wb').write(g(f'{b}/Export/{n}_facial.fbx')); print(n,ids,[os.path.basename(f)[:-4] for f in ls if 'opac' in f])
