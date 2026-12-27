# 奥行きAIを配布用に分ける（畳み込みは半精度に）
import onnx,numpy as np,hashlib,os,math,json
from onnx import numpy_helper as nh, helper as he
m=onnx.load('dq.onnx');new=[];keep=[]
for i in m.graph.initializer:
    if i.data_type==1 and np.prod(i.dims)>2000:
        keep.append(nh.from_array(nh.to_array(i).astype('f2'),i.name+'_f16'));new.append(he.make_node('Cast',[i.name+'_f16'],[i.name],to=1))
    else:keep.append(i)
del m.graph.initializer[:];m.graph.initializer.extend(keep);ns=new+list(m.graph.node);del m.graph.node[:];m.graph.node.extend(ns);onnx.save(m,'d8.onnx')
b=open('d8.onnx','rb').read();P=math.ceil(len(b)/2);K='/home/claude/baka-games/kijo/';h=hashlib.md5(b).hexdigest()[:8]
for i in range(2):open(K+f'depth{i}.bin','wb').write(b[i*P:(i+1)*P])
NZ=os.path.getsize(K+'ort.bin');s=open('/home/claude/baka-games/src/kijo/depth-worker.js').read().replace('__MODEL_HASH__',h).replace('__N0__',str(P)).replace('__N1__',str(len(b)-P)).replace('__NZ__',str(NZ));open(K+'depth-worker.js','w').write(s);print((len(b)+NZ)/1e6)
