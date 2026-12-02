"""Build the original island props: blender -b -t 2 --python scripts/generate-island-housing-wave5.py."""
from pathlib import Path
from math import sin,cos,pi
import bmesh
import bpy
from mathutils import Vector

OUT=Path(__file__).resolve().parents[1]/'public/models/gakuro-island/housing'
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

cloth=material('Olive rounded tent canvas','73966B')
tent_edge=material('Golden canvas bound seams','E4BB79')
tent_front=material('Pale canvas wall','C2D1A4')
mat_dark=material('Dark walnut and seams','654B44')
cream=material('Warm ivory plaster and trim','F2DEB8')
roof=material('Forest shingle green','497F71')
wood=material('Light cedar door and base','BD8A63')
glass=material('Painted sky-blue window panes','6CB6BC')
red=material('Island vermilion enamel','C2605C')
gold=material('Honey brass details','E5B56D')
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

def poly(name,ps,faces,mat,smooth=False):
    mesh=bpy.data.meshes.new(name)
    mesh.from_pydata(ps,[],faces)
    bm=bmesh.new();bm.from_mesh(mesh)
    bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces))
    bm.to_mesh(mesh);bm.free();mesh.update()
    o=bpy.data.objects.new(name,mesh);bpy.context.collection.objects.link(o)
    return part(o,name,mat,smooth)

def extrude(name,outline,y0,y1,mat,rounding=0):
    # Profile points are Blender X,Z; front is negative Blender Y (+Z in Three).
    n=len(outline)
    ps=[(x,y,z) for y in [y0,y1] for x,z in outline]
    fs=[tuple(range(n)),tuple(range(n,2*n))]+[(i,(i+1)%n,(i+1)%n+n,i+n)for i in range(n)]
    o=poly(name,ps,fs,mat)
    if rounding:
        bpy.context.view_layer.objects.active=o
        mod=o.modifiers.new('Soft bevel','BEVEL');mod.width=rounding;mod.segments=2
        bpy.ops.object.modifier_apply(modifier=mod.name)
    return o

def arch(half,bottom,shoulder,top,segments=8):
    return [(-half,bottom),(half,bottom)]+[(half*cos(pi*i/segments),shoulder+(top-shoulder)*sin(pi*i/segments)) for i in range(segments+1)]

def pitched_bands(name,profile,front,back,depth_profile,mat):
    # Continuous front/back rounded eaves and an underside return.
    rings=[]
    for y,scale,dz in depth_profile:
        rings.append([(x*scale,y,z+dz)for x,z in profile])
    n=len(profile)
    ps=sum(rings,[])
    fs=[tuple(range(n)),tuple(range((len(rings)-1)*n,len(rings)*n))]
    for j in range(len(rings)-1):
        fs.extend((j*n+i,j*n+(i+1)%n,(j+1)*n+(i+1)%n,(j+1)*n+i)for i in range(n))
    return poly(name,ps,fs,mat,True)

group('island-home-canvas-tent')
slab('Low front ground mat',(0,-.265,.022),(.455,.401,.044),wood,.025)
profile=[(-.425,.072),(-.407,.127),(-.343,.278),(-.252,.46),(-.116,.627),(-.049,.690),(0,.711),(.049,.690),(.116,.627),(.252,.46),(.343,.278),(.407,.127),(.425,.072),(.362,.053),(0,.139),(-.362,.053)]
pitched_bands('Rounded curved canvas shell',profile,-.405,.393,[(-.382,.965,-.014),(-.358,1,0),(.357,1,0),(.382,.965,-.014)],cloth)
gable=[(-.363,.062),(-.294,.249),(-.197,.429),(-.073,.605),(0,.66),(.073,.605),(.197,.429),(.294,.249),(.363,.062)]
extrude('Front breathable canvas panel',gable,-.388,-.340,tent_front,.012)
extrude('Rear canvas panel',gable,.345,.380,tent_front,.012)
extrude('Golden sewn awning rim',arch(.185,.072,.235,.476),-.416,-.376,tent_edge,.009)
extrude('Recessed readable doorway',arch(.149,.080,.229,.434),-.434,-.413,mat_dark,.007)
for sign in [-1,1]:
    pts=[(sign*.19,.106),(sign*.17,.158),(sign*.132,.294),(sign*.086,.380),(sign*.032,.444),(sign*.052,.291),(sign*.098,.188),(sign*.139,.118)]
    extrude('Parted front canvas flaps',pts,-.447,-.422,cloth,.007)
    rod('Soft stitched roof piping',(sign*.394,-.405,.115),(sign*.101,-.403,.610),.010,tent_edge,8,4)
    rod('Low soft tie with no tile spill',(sign*.329,-.377,.188),(sign*.432,-.389,.053),.009,tent_edge,8,4)
    egg('Ground canvas loop',(sign*.432,-.389,.045),(.017,.019,.023),mat_dark,0,10,5)
slab('Tiny blank tent plate',(0,-.393,.506),(.142,.029,.069),wood,.011)
export('island-home-canvas-tent',[('socket_home_door',(0,-.471,.044)),('socket_home_sign',(0,-.410,.506))])

group('island-home-starter-house')
slab('Rounded close-fitting stone foot',(0,0,.045),(.886,.739,.09),wood,.025)
slab('Cream small cottage walls',(0,.004,.369),(.809,.680,.650),cream,.031)
gable=[(-.403,.670),(0,.981),(.403,.670)]
extrude('Cream gable faces',gable,-.338,.353,cream,.013)
profile=[(-.471,.676),(-.466,.716),(-.442,.754),(-.38,.782),(-.144,.954),(-.05,1.023),(0,1.048),(.05,1.023),(.144,.954),(.38,.782),(.442,.754),(.466,.716),(.471,.676),(.428,.664),(0,.967),(-.428,.664)]
pitched_bands('Soft green roof overhang',profile,-.425,.426,[(-.425,.97,-.012),(-.395,1,0),(.395,1,0),(.425,.97,-.012)],roof)
slab('Compact wooden front step',(0,-.391,.025),(.325,.188,.050),wood,.026)
extrude('Front door with subtly arched head',arch(.126,.053,.414,.491),-.364,-.331,wood,.015)
extrude('Inset door center',arch(.096,.074,.396,.457),-.382,-.360,mat_dark,.008)
egg('Small brass handle',(.060,-.391,.223),(.014,.010,.013),gold,0,10,5)
for sign in [-1,1]:
    x=sign*.266
    slab('Window cutout frame',(x,-.350,.406),(.204,.033,.210),wood,.023)
    slab('Sky-colored window',(x,-.375,.413),(.154,.023,.151),glass,.013)
    slab('Ivory center mullion',(x,-.394,.413),(.019,.014,.151),cream,.007)
    slab('Ivory crossbar',(x,-.393,.413),(.145,.014,.020),cream,.007)
    slab('Rounded window sill',(x,-.391,.314),(.202,.059,.027),cream,.010)
slab('Empty sign above entrance',(0,-.363,.566),(.171,.047,.076),cream,.015)
export('island-home-starter-house',[('socket_home_door',(0,-.487,.051)),('socket_home_sign',(0,-.390,.566))])

group('island-home-mailbox')
slab('Low plate at the post foot',(0,0,.025),(.250,.217,.050),mat_dark,.024)
slab('Single solid cedar post',(0,0,.209),(.099,.098,.399),wood,.021)
extrude('Rounded red mail shell',arch(.173,.353,.448,.569),-.157,.156,red,.014)
extrude('Shaded front lid',arch(.148,.363,.444,.543),-.169,-.149,cream,.008)
slab('Dark letter slot',(0,-.185,.463),(.158,.018,.031),mat_dark,.011)
slab('Brass pull',(0,-.186,.388),(.058,.026,.019),gold,.008)
rod('Narrow rounded side flag',(.179,-.010,.420),(.184,-.010,.577),.012,mat_dark,8,4)
slab('Small rounded mail flag',(.183,-.041,.564),(.039,.083,.045),gold,.015)
export('island-home-mailbox',[('socket_mail_slot',(0,-.201,.463)),('socket_home_sign',(0,-.191,.427))])
