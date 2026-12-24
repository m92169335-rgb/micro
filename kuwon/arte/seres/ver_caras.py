"""Retratos de cerca: python3 ver_caras.py salida.png nombre..."""
import sys; A = sys.argv[1:]; sys.argv = ['x']
from foto_seres import *
bpy.ops.wm.read_factory_settings(use_empty=True); n = len(A)-1
for i, k in enumerate(A[1:]): montar(k.split(':')[0], 'quieto', 0, (i-(n-1)/2)*.36, float((k+':24').split(':')[1]), 0, 0, 1.)
foto(A[0], n*.36, .5, (520*n, 640), cam=(0, -4, 1.70), mira=1.68, ort=.36*n)
