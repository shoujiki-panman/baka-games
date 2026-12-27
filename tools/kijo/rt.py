import onnxruntime as o,cv2,numpy as np,glob,json
so=o.SessionOptions();s=o.InferenceSession('d8.onnx',so);L=[]
P=dict(cg1=48,cg2=35.5,cg3=57.4,cg4=26.6,cg5=42.3)
for i,f in enumerate(sorted(glob.glob('real/*.jpg')+glob.glob('real/*.png'))):
    im=cv2.imread(f);n=f.split('/')[-1].split('.')[0]
    if n.startswith('mcp'):im=im[:308];n='x%d'%i
    h,w=im.shape[:2];S=round(392*min(w,h)/max(w,h)/14)*14;W,H=(S,392) if h>w else (392,S)
    x=cv2.resize(im,(W,H),interpolation=cv2.INTER_AREA);cv2.imwrite(f'real_{n}.png',x);x=x[:,:,::-1]/255.;x=((x-[.485,.456,.406])/[.229,.224,.225]).transpose(2,0,1)[None].astype('f4')
    s.run(None,{s.get_inputs()[0].name:x})[0].squeeze().astype('f4').tofile(f'real_{n}.f32');L.append(dict(n=n,w=W,h=H,p=P.get(n)))
json.dump(L,open('real.json','w'))
