#!/usr/bin/env python3
"""contact sheet: world_grid.py prefix n cols out"""
import cv2,numpy as np,sys
p,n,c,o=sys.argv[1],int(sys.argv[2]),int(sys.argv[3]),sys.argv[4]; i=[cv2.imread(f'{p}{k}.png') for k in range(n)]
while len(i)%c: i.append(i[0]*0)
cv2.imwrite(o,np.vstack([np.hstack(i[k:k+c]) for k in range(0,len(i),c)]))
