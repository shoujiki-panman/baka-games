import onnx, onnxruntime as o, time, numpy as np, cv2, glob
from onnxruntime.quantization import quantize_dynamic, QuantType
m=onnx.load('dad.onnx');print([ (i.name,[d.dim_param or d.dim_value for d in i.type.tensor_type.shape.dim]) for i in list(m.graph.input)+list(m.graph.output)],m.opset_import[0].version)
so=o.SessionOptions();so.graph_optimization_level=o.GraphOptimizationLevel.ORT_ENABLE_BASIC;so.optimized_model_filepath='dad_opt.onnx'
s=o.InferenceSession('dad.onnx',so)
m=onnx.load('dad_opt.onnx')
from collections import Counter;print(Counter(n.op_type for n in m.graph.node))
quantize_dynamic('dad_opt.onnx','dq.onnx',weight_type=QuantType.QUInt8,op_types_to_quantize=['MatMul','Gemm'],per_channel=False)
import os;print(os.path.getsize('dq.onnx'))
