# What did a merge drop? Several chats push to main at once, so this lists every run of words that one side of a merge had added and the merge left out.
# python3 tools/lost.py origin/main --since=2026-12-31T05:50:00Z   (needs the full history: git fetch --unshallow). Most of what it shows was replaced on purpose: judge each by the notes.
import subprocess as s,sys,re,functools
def g(*a): return s.run(['git',*a],capture_output=True).stdout.decode('utf8','replace')
N=4
T=re.compile(r"\w+|[^\w\s]")
@functools.lru_cache(None)
def sh(ref,f):
    t=T.findall(g('show',f'{ref}:{f}')); return frozenset(tuple(t[i:i+N]) for i in range(len(t)-N+1))
@functools.lru_cache(None)
def toks(ref,f): return T.findall(g('show',f'{ref}:{f}'))
EXT=('.ts','.cjs','.mjs','.md','.py','.sh','.html','.css','.gd')
tip=g('rev-parse',sys.argv[1]).strip()
for m in g('rev-list','--merges',*sys.argv[1:]).split():
    p=g('rev-parse',m+'^1',m+'^2').split(); base=g('merge-base',*p).strip()
    for i in (0,1):
        for f in g('diff','--name-only',base,p[i]).split('\n'):
            if not f.endswith(EXT) or 'src/acts/' in f or f in('src/oakman.ts','src/ways.ts','src/pot.ts'): continue
            if not g('diff','--name-only',p[i],m,'--',f): continue
            other=sh(p[1-i],f)
            t=toks(p[i],f); b=sh(base,f); r=sh(m,f)
            bad=[k for k in range(len(t)-N+1) if (x:=tuple(t[k:k+N])) not in b and x not in r]
            runs=[]
            for k in bad:
                if runs and k<=runs[-1][1]+N: runs[-1][1]=k
                else: runs.append([k,k])
            runs=[(a,e) for a,e in runs if e-a>=N+2]
            for a,e in runs:
                txt=' '.join(t[max(0,a-3):e+N+3]); print(f'{m[:7]} p{i+1} {f} [{e-a}] {txt[:420]}')
