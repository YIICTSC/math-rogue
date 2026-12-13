"""Author Learning Rogue's biology club senior as a separate, skinned showcase asset.
Blender 4.3: blender -b --factory-startup -P scripts/gakuro-monsters/senior.py -- /tmp/senior
The directory receives an editable .blend and an uncompressed game GLB. No shared assets change.
Coordinates are X right, Y up, Z forward, in metres (converted on entry to Blender).
"""
import sys
from pathlib import Path
from math import cos, sin, tau, pi, sqrt, exp
import bpy
from mathutils import Vector as V

out = Path(sys.argv[sys.argv.index("--")+1]).resolve()
out.mkdir(parents=True, exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.view_settings.view_transform = 'Standard'

def vec(p):
    x,y,z = p
    return V((x,-z,y))

def rgb(ink):
    def linear(x):
        c = x/255
        return c/12.92 if c <= .04045 else ((c+.055)/1.055)**2.4
    return [linear((ink>>n)&255) for n in (16,8,0)] + [1.]

skin, shadow, blush = 0xffd8bf, 0xd68f76, 0xf19c8d
hair, shade, glint = 0x7b402b, 0x4e2a24, 0xbe7047
olive, leaf, seam, pine = 0x798046, 0x949754, 0x545d32, 0x414829
navy, blue, deep = 0x343856, 0x355f90, 0x1f2239
cream, gold, boot = 0xfff1d5, 0xe6ad5c, 0x55342a
black, amber = 0x301e24, 0xb76941

arm = bpy.data.armatures.new('SeniorRig')
rig = bpy.data.objects.new('SeniorRig', arm)
scene.collection.objects.link(rig)
bpy.context.view_layer.objects.active = rig
rig.select_set(True)
bpy.ops.object.mode_set(mode='EDIT')
def bone(name, a, b, parent=None):
    e = arm.edit_bones.new(name)
    e.head, e.tail = vec(a),vec(b)
    if parent: e.parent = arm.edit_bones[parent]
    return name

bone("Root",(0,0,0),(0,.12,0))
bone("Pelvis",(0,.77,0),(0,.91,0),"Root")
bone("Back",(0,.91,0),(0,1.08,0),"Pelvis")
bone("Chest",(0,1.08,0),(0,1.25,0),"Back")
bone("Neck",(0,1.25,0),(0,1.32,0),"Chest")
bone("Head",(0,1.32,0),(0,1.59,0),"Neck")
bone("Tail",(0,1.626,-.156),(.05,1.445,-.26),"Head")
bone("Bag",(.17,.93,0),(.204,.75,.04),"Back")
for side,s in [('R',-1),('L',1)]:
    shoulder, elbow = (s*.15,1.222,0), (s*.223, .96 if s>0 else 1.013, .047)
    wrist = (.15,.935,.202) if s>0 else (-.30,1.084,.254)
    hand = (.065,.948,.259) if s>0 else (-.327,1.097,.306)
    bone('Clavicle'+side,(0,1.22,0),shoulder,'Chest')
    bone('Upper'+side,shoulder,elbow,'Clavicle'+side)
    bone('Fore'+side,elbow,wrist,'Upper'+side)
    bone('Hand'+side,wrist,hand,'Fore'+side)
    bone('Fingers'+side,hand,(hand[0],hand[1]-.06,hand[2]),'Hand'+side)
    hip, knee, ankle = (s*.079,.803,0),(s*.089,.459,.016),(s*.102,.096,-.007)
    bone('Thigh'+side,hip,knee,'Pelvis')
    bone('Shin'+side,knee,ankle,'Thigh'+side)
    bone('Foot'+side,ankle,(s*.102,.047,.105),'Shin'+side)
    bone('Toe'+side,(s*.102,.047,.105),(s*.102,.04,.153),'Foot'+side)
bone('Rabbit',(.105,.946,.217),(.108,1.143,.201),'HandL')
bone('Ears',(.108,1.143,.201),(.14,1.26,.21),'Rabbit')
bone('NetGrip',(-.319,1.094,.299),(-.319,1.134,.299),'HandR')
bpy.ops.object.mode_set(mode='OBJECT')

# Custom section surfaces, not a collection of primitives. All vertex weights
# and expression deltas stay editable, including those along the elbow seams.
cloth = bpy.data.materials.new('SeniorPalette')
cloth.use_nodes = True
nodes = cloth.node_tree.nodes
shader = nodes.get('Principled BSDF')
shader.inputs['Roughness'].default_value = .83
shader.inputs['Specular IOR Level'].default_value = .18
attr = nodes.new('ShaderNodeVertexColor')
attr.layer_name = 'Palette'
cloth.node_tree.links.new(attr.outputs['Color'],shader.inputs['Base Color'])
verts, faces, inks, weights, blink, smile = [], [], [], [], {}, {}
joint = 'Head'

def vertex(p,ink):
    n = len(verts)
    verts.append(vec(p))
    inks.append(rgb(ink))
    weights.append({joint:1.} if isinstance(joint,str) else joint(p))
    return n

def loft(rows, closed=True, cap=True):
    for a,b in zip(rows,rows[1:]):
        for i in range(0 if closed else 1,len(a)):
            faces.append((a[i-1],a[i],b[i],b[i-1]))
    if closed and cap:
        faces.append(tuple(reversed(rows[0])))
        faces.append(tuple(rows[-1]))

def surface(sections,ink,n=16,deform=None):
    rows=[]
    for row in sections:
        x,y,z,w,d = row[:5]
        rowink = row[5] if len(row)>5 else ink
        pts=[]
        for k in range(n):
            a = k*tau/n
            p = (x+w*sin(a),y,z+d*cos(a))
            if deform: p = deform(p,a)
            pts.append(vertex(p,rowink))
        rows.append(pts)
    loft(rows)

def oval(x,y,z,w,h,d,ink,n=12,rows=7):
    surface([(x,y+h*sin(a),z,w*cos(a),d*cos(a)) for a in
            [(k/rows-.5)*3.06 for k in range(rows+1)]],ink,n)

def sweep(path,ink,n=9,normal=(0,0,1)):
    # Variable elliptical sections follow hand-drawn guide rails, with
    # orientation fixed at each control, so ribbon tips can bend and taper.
    rings=[]
    for i,node in enumerate(path):
        p = V(node[:3])
        tangent = (V(path[min(i+1,len(path)-1)][:3])-V(path[max(i-1,0)][:3])).normalized()
        u = tangent.cross(V(normal)).normalized()
        if u.length<.01: u=tangent.cross(V((1,0,0))).normalized()
        v = u.cross(tangent)
        a = node[3]
        b = node[4] if len(node)>4 else a
        rings.append([vertex(p + (u*(sin(j*tau/n)*a)+v*(cos(j*tau/n)*b)),ink) for j in range(n)])
    loft(rings)

def parts(name):
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(verts, [], faces)
    mesh.materials.append(cloth)
    mesh.update()
    obj = bpy.data.objects.new(name,mesh)
    scene.collection.objects.link(obj)
    color = mesh.color_attributes.new(name='Palette',type='BYTE_COLOR',domain='POINT')
    for i,ink in enumerate(inks): color.data[i].color = ink
    for f in mesh.polygons: f.use_smooth = len(f.vertices)==4
    groups={}
    for i,blend in enumerate(weights):
        for key,w in blend.items():
            if key not in groups: groups[key]=obj.vertex_groups.new(name=key)
            if w>0: groups[key].add([i],w,'REPLACE')
    if blink or smile:
        obj.shape_key_add(name='Basis')
        for label,target in [('Blink',blink),('Smile',smile)]:
            key = obj.shape_key_add(name=label)
            for i,p in target.items(): key.data[i].co=vec(p)
    obj.parent = rig
    obj.modifiers.new(name='Skin',type='ARMATURE').object = rig
    verts.clear(); faces.clear(); inks.clear(); weights.clear(); blink.clear(); smile.clear()
    return obj
