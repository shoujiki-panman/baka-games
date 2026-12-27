import os,json,struct,shutil
G='/home/claude/game/'; A=G+'assets/'
fs=sorted(f for f in os.listdir(A) if f.endswith(('.bin','.mp3','.json')) and f!='data.bin'); off=0; ents=[]
for f in fs: d=open(A+f,'rb').read(); ents.append((f,off,d)); off+=(len(d)+7)&~7
hdr=lambda base: json.dumps({f:[base+o,len(d)] for f,o,d in ents},separators=(',',':')).encode()
H=(len(hdr(10**7))+4+64+7)&~7; out=struct.pack('<I',H-4)+hdr(H).ljust(H-4,b' ')
for f,o,d in ents: assert len(out)==H+o; out+=d.ljust((len(d)+7)&~7,b'\0')
open(A+'data.bin','wb').write(out); s=open(G+'src/js/pack.js').read(); import re; s=re.sub(r'total = [\d.e]+',f'total = {len(out)}',s); open(G+'src/js/pack.js','w').write(s)
shutil.rmtree(G+'dist',ignore_errors=True); os.makedirs(G+'dist/js'); os.makedirs(G+'dist/assets/s')
for f in ('index.html','three.module.min.js','three.core.min.js'): shutil.copy(G+'src/'+f,G+'dist/')
for f in os.listdir(G+'src/js'): shutil.copy(G+'src/js/'+f,G+'dist/js/')
for f in os.listdir(A):
    if f.endswith(('.jpg','.webp')) or f=='data.bin': shutil.copy(A+f,G+'dist/assets/')
for f in os.listdir(A+'s'): shutil.copy(A+'s/'+f,G+'dist/assets/s/')
print(len(out))
