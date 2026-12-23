"""Build SPRO's red perforated café chair in metres, facing +Z.

Usage: python build_spro_chair.py path/to/spro_chair.glb
The frame and shell share a floor origin so the game can also fit a counter stool.
"""
import sys
from math import cos, pi, sin

import numpy as np
import trimesh

def back_point(u, v):
    # Sweep one curved sheet around the back and both arms. The wings taper
    # toward the seat and the crown rounds down as it approaches the arms.
    angle = u * 1.80
    height = 0.33 - 0.13 * abs(u) ** 3
    return [(0.221 + 0.016 * v) * sin(angle), 0.469 + height * v,
            -(0.197 + 0.060 * v) * cos(angle)]

def perforated_shell():
    vertices, faces = [], []
    cols, rows = 23, 8
    # Eight points around a rectangular cell and its inset oval aperture.
    border = [(1,0),(1,1),(0,1),(-1,1),(-1,0),(-1,-1),(0,-1),(1,-1)]
    for row in range(rows):
        for col in range(cols):
            start = len(vertices)
            cx, cy = -1 + (2 * col + 1) / cols, (row + 0.5) / rows
            for dx, dy in border:
                vertices.append(back_point(cx + dx / cols, cy + dy / (2 * rows)))
            for i in range(8):
                a = i * pi / 4
                vertices.append(back_point(cx + 0.70 * cos(a) / cols, cy + 0.52 * sin(a) / (2 * rows)))
            for i in range(8):
                j = (i + 1) % 8
                faces.extend([[start+i,start+j,start+8+j],[start+i,start+8+j,start+8+i]])
    return trimesh.Trimesh(vertices, faces, process=True)

def seat():
    # Rounded-square injection-molded pan with a shallow dish.
    rings = [(0.93, 0.438), (1.0, 0.448), (1.0, 0.462), (0.92, 0.473), (0.68, 0.460)]
    vertices, faces = [], []
    segments = 48
    for radius, height in rings:
        for i in range(segments):
            a = 2*pi*i/segments
            x, z = cos(a), sin(a)
            vertices.append([0.229*radius*np.sign(x)*abs(x)**0.46, height,
                             0.214*radius*np.sign(z)*abs(z)**0.46])
    for row in range(len(rings)-1):
        for i in range(segments):
            j = (i+1) % segments
            a, b = row*segments+i, row*segments+j
            faces.extend([[a,a+segments,b+segments],[a,b+segments,b]])
    for row, y in [(0,0.438),(len(rings)-1,0.454)]:
        centre = len(vertices)
        vertices.append([0,y,0])
        for i in range(segments):
            a,b = row*segments+i,row*segments+(i+1)%segments
            faces.append([centre,a,b] if row==0 else [centre,b,a])
    return trimesh.Trimesh(vertices, faces)

def build(path):
    mat = trimesh.visual.material.PBRMaterial(name="SPRO lacquer red",
        baseColorFactor=[166,36,46,255], metallicFactor=0.08, roughnessFactor=0.48, doubleSided=True)
    frame = []
    for x in (-1,1):
        for z in (-1,1):
            frame.append(trimesh.creation.cylinder(radius=0.011, sections=10,
                segment=[[x*0.226,0.006,z*0.228],[x*0.178,0.449,z*0.157]]))
    scene = trimesh.Scene()
    for name, mesh in [('frame',trimesh.util.concatenate(frame)),('shell',trimesh.util.concatenate([seat(),perforated_shell()]))]:
        mesh.visual = trimesh.visual.TextureVisuals(material=mat)
        scene.add_geometry(mesh, node_name=name, geom_name=name)
    scene.export(path, include_normals=True)

if __name__ == '__main__':
    build(sys.argv[1])
