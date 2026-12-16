"""Create the original texture-free P6 wall notice board with a deterministic GLB."""
import json
import math
import struct
from pathlib import Path

outfile = Path(__file__).resolve().parents[1] / "public/models/gakuro-island/school/island-school-notice-board.glb"
blob = bytearray()
gltf = {"asset":{"version":"2.0", "generator":"Math Rogue deterministic school-board mesh"},
        "scene":0, "scenes":[{"nodes":[0]}], "nodes":[], "materials":[], "meshes":[],
        "accessors":[], "bufferViews":[], "buffers":[]}

def ring(w, h, radius, z):
    # Counter-clockwise around the board when seen from +Z, with 4 segments per corner.
    return [(round(cx + radius*math.cos(math.radians(i+j*22.5)),8),
             round(.30+cy+radius*math.sin(math.radians(i+j*22.5)),8),z)
            for cx,cy,i in [(w/2-radius,h/2-radius,0),(-w/2+radius,h/2-radius,90),
                            (-w/2+radius,-h/2+radius,180),(w/2-radius,-h/2+radius,270)]
            for j in range(5)]

def slab(sections):
    rings=[ring(*s) for s in sections]
    front,back=rings[-1],rings[0]
    tris=[]
    n=len(front)
    for i in range(n):
        j=(i+1)%n
        tris.extend([((0,.30,front[0][2]),front[i],front[j]),((0,.30,back[0][2]),back[j],back[i])])
        for lo,hi in zip(rings,rings[1:]):
            tris.extend([(lo[i],lo[j],hi[j]),(lo[i],hi[j],hi[i])])
    return tris

def color(s):
    c=[int(s[i:i+2],16)/255 for i in (0,2,4)]
    return [round(q/12.92 if q<=.04045 else ((q+.055)/1.055)**2.4,8) for q in c]+[1]

def normal(a,b,c):
    u=[y-x for x,y in zip(a,b)]
    v=[y-x for x,y in zip(a,c)]
    cross=[u[(i+1)%3]*v[(i+2)%3]-u[(i+2)%3]*v[(i+1)%3] for i in range(3)]
    length=math.hypot(*cross)
    return tuple(round(x/length,8) for x in cross)

def accessor(data,kind,ctype,fmt,bounds=False,target=34962):
    vals=[v for point in data for v in point]
    body=struct.pack('<'+fmt*len(vals),*vals)
    offset=len(blob)
    blob.extend(body)
    blob.extend(b' '*((-len(blob))%4))
    idx=len(gltf["bufferViews"])
    gltf["bufferViews"].append({"buffer":0,"byteOffset":offset,"byteLength":len(body),"target":target})
    a={"bufferView":idx,"componentType":ctype,"count":len(data),"type":kind}
    if bounds:
        axes=list(zip(*data))
        a.update(min=list(map(min,axes)),max=list(map(max,axes)))
    gltf["accessors"].append(a)
    return len(gltf["accessors"])-1

def mesh(name,hex_color,tris):
    pos=[];norm=[];indices=[];lookup={}
    for a,b,c in tris:
        n=normal(a,b,c)
        for vertex in (a,b,c):
            key=(vertex,n)
            if key not in lookup:
                lookup[key]=len(pos);pos.append(vertex);norm.append(n)
            indices.append((lookup[key],))
    k=len(gltf["meshes"])
    gltf["materials"].append({"name":name,"pbrMetallicRoughness":{"baseColorFactor":color(hex_color),"metallicFactor":0,"roughnessFactor":.93}})
    gltf["meshes"].append({"name":name,"primitives":[
        {"attributes":{"POSITION":accessor(pos,"VEC3",5126,"f",True),"NORMAL":accessor(norm,"VEC3",5126,"f")},
         "indices":accessor(indices,"SCALAR",5123,"H",target=34963),"material":k}]})
    return len(tris)

# Tapered back, rounded wood rim, and shallow recessed inset.
def frame_without_center():
    sections=[(.882,.582,.047,0),(.90,.60,.054,.012),(.90,.60,.054,.046),(.878,.578,.043,.060),(.792,.486,.030,.060),(.778,.472,.025,.055)]
    return slab(sections)
frame=mesh("rounded_cedar_frame","bc8d61",frame_without_center())
panel=mesh("blank_sage_notice_surface","c9d9b7",slab([(.777,.471,.025,.0555),(.777,.471,.025,.056)]))
gltf["nodes"]=[
    {"name":"island-school-notice-board","children":[1,2,3]},
    {"name":"rounded_cedar_frame","mesh":0},
    {"name":"blank_sage_notice_surface","mesh":1},
    {"name":"socket_notice_surface","translation":[0,.30,.059]},
]
gltf["buffers"].append({"byteLength":len(blob)})
header=json.dumps(gltf,ensure_ascii=True,separators=(",",":")).encode()
header+=b' '*((-len(header))%4)
out=struct.pack("<4sII",b"glTF",2,12+8+len(header)+8+len(blob))
out+=struct.pack("<I4s",len(header),b"JSON")+header+struct.pack("<I4s",len(blob),b"BIN\x00")+blob
outfile.parent.mkdir(parents=True,exist_ok=True)
outfile.write_bytes(out)
print(f"{outfile.name}: {frame+panel} tris, {len(out)} bytes")
