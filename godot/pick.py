import sys,struct,subprocess,zlib,io,zipfile
# One file out of a big zip on the web, without fetching the rest: python3 pick.py URL name folder
u=sys.argv[1]; want=[sys.argv[2]]; to=sys.argv[3]
def rng(a,b): return subprocess.run(['curl','-sSL','--retry','3','-r',f'{a}-{b}',u],capture_output=True,check=True).stdout
h=subprocess.run(['curl','-sSL','-r','0-0','-D','-','-o','/dev/null',u],capture_output=True,text=True).stdout
size=int([l for l in h.lower().splitlines() if l.startswith('content-range')][-1].split('/')[1])
class R(io.RawIOBase):
    def __init__(s): s.p=0
    def seekable(s): return True
    def readable(s): return True
    def seek(s,o,w=0): s.p=[o,s.p+o,size+o][w]; return s.p
    def tell(s): return s.p
    def readinto(s,b):
        if s.p>=size: return 0
        d=rng(s.p,min(size,s.p+len(b))-1); b[:len(d)]=d; s.p+=len(d); return len(d)
z=zipfile.ZipFile(io.BufferedReader(R(),1<<22))
for n in z.namelist():
    if not want: print(n,z.getinfo(n).file_size)
    elif n.split('/')[-1] in want: open(to+'/'+n.split('/')[-1],'wb').write(z.read(n)); print('got',n)
