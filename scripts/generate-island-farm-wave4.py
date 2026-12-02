"""Build the original island props: blender -b -t 2 --python scripts/generate-island-farm-wave4.py."""
from pathlib import Path
from math import atan2, cos, sin, tau, pi
import bmesh
import bpy
from mathutils import Vector

OUT=Path(__file__).resolve().parents[1]/'public/models/gakuro-island/farm'
OUT.mkdir(parents=True,exist_ok=True)

def material(name,color):
    c=[int(color[i:i+2],16)/255 for i in (0,2,4)]
    rgb=tuple(x/12.92 if x<.04045 else ((x+.055)/1.055)**2.4 for x in c)+(1,)
    m=bpy.data.materials.new(name)
    m.use_nodes=True
    p=m.node_tree.nodes.get('Principled BSDF')
    p.inputs['Base Color'].default_value=rgb
    p.inputs['Roughness'].default_value=.81
    return m

loam=material('Warm seed husk','E3B65E')
seed=material('Cotyledon green','95AE66')
leaf=material('Plant leaf green','4B985B')
stem=material('Stem dark green','497250')
vein=material('Soft green vein','8DB765')
skin=material('Tomisato rind spring green','79A85B')
stripe=material('Tomisato rind forest stripe','356D47')
tomato_red=material('Ripe tomato red','D95549')
carrot_orange=material('Carrot orange','E58942')
carrot_bands=material('Carrot growth highlights','EEA353')
can_blue=material('Watering can blue teal','62B3AB')
can_dark=material('Watering can petrol trim','447C7B')
can_cream=material('Watering can cream rose','F1CB89')
root=None



def group(key):
    global root
    bpy.ops.object.select_all(action='SELECT')
    bpy.ops.object.delete(use_global=False)
    root=bpy.data.objects.new(key,None)
    bpy.context.collection.objects.link(root)

def part(o,name,mat,smooth=True):
    o.name=name
    o.parent=root
    o.data.materials.append(mat)
    for p in o.data.polygons:p.use_smooth=smooth
    return o

def egg(name,p,s,mat,angle=0,segments=14,rings=8):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=segments,ring_count=rings,location=p)
    o=bpy.context.object
    o.scale=s
    o.rotation_euler.z=angle
    return part(o,name,mat)

def rod(name,a,b,r,mat,segments=12,rings=8):
    a,b=Vector(a),Vector(b)
    o=egg(name,(a+b)*.5,(r,r,(b-a).length*.5+r*.48),mat,segments=segments,rings=rings)
    o.rotation_euler=(b-a).to_track_quat('Z','Y').to_euler()
    return o

def slab(name,p,d,mat,rounding=.02):
    bpy.ops.mesh.primitive_cube_add(size=1,location=p)
    o=bpy.context.object
    o.scale=d
    bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
    mod=o.modifiers.new('Round corners','BEVEL');mod.width=rounding;mod.segments=2 if rounding>=.03 else 1
    bpy.ops.object.modifier_apply(modifier=mod.name)
    return part(o,name,mat,False)

def export(key,sockets=(),layers=()):
    bpy.context.view_layer.update()
    ground=min((o.matrix_world@v.co).z for o in root.children for v in o.data.vertices)
    for o in root.children:o.location.z-=ground
    meshes={}
    for o in sorted(root.children,key=lambda x:x.name):
        meshes.setdefault(o.data.materials[0].name,[]).append(o)
    for matname,objects in meshes.items():
        if len(objects)==1:continue
        bpy.ops.object.select_all(action='DESELECT')
        for o in objects:o.select_set(True)
        bpy.context.view_layer.objects.active=objects[0]
        bpy.ops.object.join()
        bpy.context.object.name=matname+' components'
    for material_name,node_name in layers:
        parts=[o for o in root.children if o.data.materials[0].name==material_name]
        assert len(parts)==1, (material_name, len(parts))
        parts[0].name=node_name
    for name,p,*rotation in sockets:
        e=bpy.data.objects.new(name,None)
        bpy.context.collection.objects.link(e)
        e.parent=root
        e.location=p
        if rotation:e.rotation_euler.x=rotation[0]
    bpy.ops.export_scene.gltf(filepath=str(OUT/(key+'.glb')),export_format='GLB',export_yup=True,export_animations=False,export_cameras=False,export_lights=False,export_extras=False,export_apply=True)

def custom_mesh(name,verts,faces,materials,face_material=None):
    data=bpy.data.meshes.new(name)
    data.from_pydata(verts,[],faces)
    o=bpy.data.objects.new(name,data)
    bpy.context.collection.objects.link(o)
    part(o,name,materials[0])
    for mat in materials[1:]:data.materials.append(mat)
    if face_material:
        for p,i in zip(data.polygons,face_material):p.material_index=i
    bm=bmesh.new()
    bm.from_mesh(data)
    bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces))
    bm.to_mesh(data);bm.free();data.update()
    return o

def loop(name,points,r,mat,radial=8):
    v=[]
    for i,(x,y,z) in enumerate(points):
        a=Vector(points[(i+1)%len(points)])-Vector(points[(i-1)%len(points)])
        t=a.normalized()
        side=t.cross(Vector((0,1,0))).normalized()
        normal=side.cross(t).normalized()
        v.extend(tuple(Vector((x,y,z))+r*cos(tau*j/radial)*side+r*sin(tau*j/radial)*normal) for j in range(radial))
    f=[(i*radial+j,i*radial+(j+1)%radial,((i+1)%len(points))*radial+(j+1)%radial,((i+1)%len(points))*radial+j) for i in range(len(points)) for j in range(radial)]
    return custom_mesh(name,v,f,[mat])

def blade(name,a,b,width,mat=leaf):
    a,b=Vector(a),Vector(b)
    d=b-a
    side=Vector((-d.y,d.x,0)).normalized()*width
    if side.length<.001:side=Vector((width,0,0))
    # Folded smooth card with two shelves; actual mesh, not an image.
    q=a+d*.45
    verts=[tuple(a),tuple(q+side),tuple(q+d*.15+side*.54),tuple(b),tuple(q+d*.15-side*.54),tuple(q-side),tuple(q+Vector((0,0,width*.46))),tuple(q-Vector((0,0,width*.12)))]
    f=[]
    for i in range(6):
        f.extend(((i,(i+1)%6,6),((i+1)%6,i,7)))
    return custom_mesh(name,verts,f,[mat])

group('farm-crop-planted')
shell=egg('Seed under soil',(-.012,-.005,.028),(.078,.045,.029),loam,-.30,10,6)
egg('First curved cotyledon',(.045,.003,.035),(.075,.031,.024),seed,.43,10,6)
export('farm-crop-planted')

group('farm-carrot-sprout')
for i in range(5):
    a=i*tau/5
    tip=(.14*cos(a),.12*sin(a),.168+(i%3)*.019)
    rod('Carrot delicate stem',(0,0,.012),tip,.011,stem,8,4)
    mid=(tip[0]*.63,tip[1]*.63,tip[2]*.70)
    for sign in [-1,1]:
        blade('Carrot feathery frond',mid,(tip[0]+sign*.040,tip[1]+sign*.025,tip[2]),.022)
export('farm-carrot-sprout')

group('farm-tomato-sprout')
rod('Tomato main shoot',(0,0,.007),(.019,.008,.243),.019,stem,8,5)
for j in range(2):
    for i in range(3):
        a=(i+j*.5)*tau/3
        z=.12+j*.079
        tip=(.135*cos(a),.127*sin(a),z+.063)
        blade('Tomato long foliage',(.01,0,z),tip,.052)
export('farm-tomato-sprout')

group('farm-tomisato-watermelon-sprout')
rod('Trailing melon vine',(-.125,-.04,.013),(.12,.025,.064),.018,stem,8,5)
for i,(x,y,z) in enumerate([(-.15,.10,.11),(.03,-.15,.095),(.165,.09,.125)]):
    for direction in [-1,0,1]:
        blade('Watermelon lobed leaf',(x*.36,y*.28,.025),(x+.071*direction,y+.034*abs(direction),z-.021*abs(direction)),.040,leaf if i!=1 else seed)
export('farm-tomisato-watermelon-sprout')

group('farm-carrot-ripe')
verts=[]
rings=[(.035,.013),(.058,.041),(.101,.071),(.153,.096),(.175,.102),(.204,.105),(.217,.094),(.235,.066)]
steps=16
for z,r in rings:
    verts.extend((.024*z+r*cos(i*tau/steps),.015*z+r*.84*sin(i*tau/steps),z) for i in range(steps))
faces=[tuple(range(steps-1,-1,-1))]
mats=[0]
for j in range(len(rings)-1):
    for i in range(steps):
        faces.append((j*steps+i,j*steps+(i+1)%steps,(j+1)*steps+(i+1)%steps,(j+1)*steps+i))
        mats.append(1 if j in (1,4) and (i+j)%5<2 else 0)
faces.append(tuple((len(rings)-1)*steps+i for i in range(steps)));mats.append(0)
custom_mesh('Carrot crown taper with growth scars',verts,faces,[carrot_orange,carrot_bands],mats)
for i in range(7):
    a=i*tau/7
    tip=(.15*cos(a),.138*sin(a),.36+(i%3)*.029)
    rod('Carrot crown stem',(0,0,.214),tip,.012,stem,8,4)
    for side in [-1,1]:
        blade('Finely divided carrot frond',(tip[0]*.58,tip[1]*.58,.30),(tip[0]+side*.037,tip[1]+side*.046,tip[2]),.025)
export('farm-carrot-ripe')

group('farm-tomato-ripe')
rod('Tomato main vine',(0,0,.008),(.018,.01,.412),.022,stem,8,5)
for i,(x,y,z,s) in enumerate([(-.126,-.082,.175,.114),(.132,-.067,.21,.10),(-.086,.099,.273,.102),(.102,.055,.33,.085)]):
    egg('Round ripe tomato',(x,y,z),(s,s*.91,s*.81),tomato_red,.19*i,14,7)
    rod('Tomato fruit stem',(.005,0,z+.084),(x,y,z+s*.72),.014,stem,8,4)
    for j in range(5):
        a=j*tau/5
        blade('Tomato star calyx',(x,y,z+s*.75),(x+.064*cos(a),y+.054*sin(a),z+s*.86),.017,stem)
for i in range(5):
    a=i*tau/5
    blade('Tomato pointed foliage',(0,0,.32),(.196*cos(a),.167*sin(a),.42+(.02 if i%2 else 0)),.062)
export('farm-tomato-ripe')

group('farm-tomisato-watermelon-ripe')
# The bands follow the watermelon shell topology, so they stay visible from
# all angles without decals, UV sampling, or additional meshes in draw.
w=42;h=14;v=[];f=[];ids=[]
center=(.052,-.026,.184);r=(.239,.215,.177)
v.append((center[0],center[1],center[2]-r[2]))
for j in range(1,h):
    p=-pi/2+j*pi/h
    for i in range(w):
        base=i*tau/w
        a=base+.039*sin(p*4+base*6)+.019*cos(p*8+base*8)
        v.append((center[0]+r[0]*cos(p)*cos(a),center[1]+r[1]*cos(p)*sin(a),center[2]+r[2]*sin(p)))
v.append((center[0],center[1],center[2]+r[2]))
for i in range(w):
    nxt=(i+1)%w
    f.append((0,1+nxt,1+i));ids.append(1 if i%7 in (3,4) else 0)
    for j in range(h-2):
        q=1+j*w
        f.append((q+i,q+nxt,q+w+nxt,q+w+i))
        ids.append(1 if i%7 in (3,4) else 0)
    q=1+(h-2)*w
    f.append((q+i,q+nxt,len(v)-1));ids.append(1 if i%7 in (3,4) else 0)
custom_mesh('Watermelon organic striped rind',v,f,[skin,stripe],ids)
for a,b in [((-.32,-.08,.015),(-.21,-.02,.043)),((-.21,-.02,.043),(-.08,.112,.069)),((-.08,.112,.069),(.025,.058,.218)),((.025,.058,.218),(.052,-.026,.36)),((.052,-.026,.36),(.023,-.013,.397))]:
    rod('Trailing vine and fruit stem',a,b,.015,stem,8,5)
for x,y,z in [(-.31,.055,.099),(-.18,-.16,.086),(-.058,.246,.091),(.178,.172,.093)]:
    for direction in [-1,0,1]:
        blade('Three lobes of watermelon leaf',(x*.67,y*.60,max(.023,z-.053)),(x+direction*.060,y-.033*abs(direction),z-.010*abs(direction)),.041)
export('farm-tomisato-watermelon-ripe')

group('tool-round-watering-can')
egg('Round body',(0,0,.154),(.164,.132,.148),can_blue,0,18,10)
slab('Quiet stable foot',(0,0,.021),(.215,.169,.042),can_dark,.025)
egg('Rounded filler lid',(0,0,.299),(.086,.07,.032),can_dark)
egg('Filler lid handle',(0,0,.338),(.042,.046,.021),can_cream,0,12,5)
handle=[(-.158+.105*cos(i*tau/18),.008,.169+.101*sin(i*tau/18)) for i in range(18)]
loop('Open carry grip',handle,.025,can_dark)
rod('Broad pour spout',(.116,.003,.113),(.326,.03,.231),.035,can_blue,12,7)
o=egg('Rounded spout rose',(.34,.033,.239),(.043,.056,.053),can_cream,0,12,7)
o.rotation_euler.y=-.32
for i,(y,z) in enumerate([(0,.026),(-.022,.008),(.022,.008),(-.018,-.014),(.018,-.014)]):
    egg('Recessed drain dimple '+str(i),(.375,.033+y,.239+z),(.008,.007,.008),can_dark,0,8,4)
export('tool-round-watering-can',[('socket_can_grip',(-.248,.008,.249)),('socket_can_pour',(.388,.033,.263))])
