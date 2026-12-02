"""Build the original island props: blender -b -t 2 --python scripts/generate-island-fossils-wave2.py."""
from math import atan2, cos, sin, tau
from pathlib import Path
import bmesh
import bpy
from mathutils import Vector

OUT=Path(__file__).resolve().parents[1]/'public/models/gakuro-island/fossils'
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

earth=material('Weathered clay','9B6055')
ochre=material('Warm ochre','D39964')
sand=material('Sand vein','F1C38A')
teal=material('Mint green enamel','4A9F92')
dark=material('Walnut trim','62444C')
wood=material('Light wooden handle','D69C62')
brass=material('Golden trim','E6AF5D')
cream=material('Old ivory','F0D0A5')
stone=material('Olive shale','73856B')
frond=material('Fern impression','334D45')
midrib=material('Fern vein highlight','A7B080')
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
    mod=o.modifiers.new('Round corners','BEVEL');mod.width=rounding;mod.segments=2
    bpy.ops.object.modifier_apply(modifier=mod.name)
    return part(o,name,mat,False)

def polygon(name,rings,mat,loop=False):
    # Closed ring geometry with a consistent profile and smooth normals.
    n=len(rings[0]);v=sum(rings,[])
    faces=[] if loop else [tuple(range(n-1,-1,-1)),tuple(range((len(rings)-1)*n,len(rings)*n))]
    for i in range(len(rings) if loop else len(rings)-1):
        for j in range(n):
            k=(j+1)%n
            next_ring=((i+1)%len(rings))*n
            faces.append((i*n+j,i*n+k,next_ring+k,next_ring+j))
    mesh=bpy.data.meshes.new(name);mesh.from_pydata(v,[],faces)
    bm=bmesh.new();bm.from_mesh(mesh)
    bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces));bm.to_mesh(mesh);bm.free();mesh.update()
    obj=bpy.data.objects.new(name,mesh);bpy.context.collection.objects.link(obj)
    return part(obj,name,mat)

def rock(name,sides,rs,mat):
    angles=[i*tau/sides for i in range(sides)]
    return polygon(name,[[(cx+w*cos(a)*(1+.10*sin(3*a+.74)+.06*cos(5*a)),cy+d*sin(a)*(1+.12*cos(3*a+.3)),z) for a in angles] for cx,cy,w,d,z in rs],mat)

def export(key,sockets=()):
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
    for name,p in sockets:
        e=bpy.data.objects.new(name,None)
        bpy.context.collection.objects.link(e)
        e.parent=root
        e.location=p
    bpy.ops.export_scene.gltf(filepath=str(OUT/(key+'.glb')),export_format='GLB',export_yup=True,export_animations=False,export_cameras=False,export_lights=False,export_extras=False,export_apply=True)

group('fossil-unassessed-lump')
rock('Asymmetric sediment nodule',12,[(-.01,-.02,.17,.135,0),(-.045,.005,.291,.219,.06),(.015,.014,.305,.23,.138),(.055,.01,.226,.176,.235),(.105,.01,.104,.116,.286)],earth)
egg('Weathered shoulder',(-.13,.014,.15),(.18,.137,.102),ochre,.34)
egg('Sandy seam north',(-.07,.106,.232),(.145,.028,.017),sand,-.39)
egg('Sandy seam south',(.085,.052,.266),(.087,.028,.016),sand,-.38)
for i,(x,y,z) in enumerate([(.12,-.12,.248),(.197,-.065,.256),(-.186,-.14,.175),(.043,.173,.173),(-.225,.112,.167)]):
    egg('Stone inclusion '+str(i),(x,y,z),(.025,.032,.012),sand,i*.66,10,6)
export('fossil-unassessed-lump')

group('tool-round-shovel')
blade=[(-.102,-.13),(-.146,-.181),(-.147,-.263),(-.112,-.342),(-.059,-.399),(0,-.416),(.059,-.399),(.112,-.342),(.147,-.263),(.146,-.181),(.102,-.13),(0,-.116)]
polygon('Rounded broad scoop', [[(x*s,-.253+(y+.253)*s,z+(.016*abs(x)/.15)) for x,y in blade] for s,z in [(.88,.004),(1,.022),(1,.05),(.85,.064)]],teal)
rod('Smooth timber shaft',(0,-.18,.048),(0,.234,.055),.031,wood)
egg('Golden transition collar',(0,-.115,.059),(.047,.056,.033),brass)
# Toy D-grip, a real opening formed by a low-poly torus around a narrow oval.
grip=[]
for i in range(20):
    a=tau*i/20
    cx=.079*cos(a);cy=.288+.064*sin(a)
    grip.append([(cx+.022*cos(a)*cos(tau*j/8),cy+.022*sin(a)*cos(tau*j/8),.061+.022*sin(tau*j/8)) for j in range(8)])
polygon('Loop handle',grip,teal,loop=True)
export('tool-round-shovel',[('socket_shovel_grip',(0,.235,.061))])

group('museum-identification-table')
for x in [-.265,.265]:
    for y in [-.201,.201]:
        slab('Walnut rounded leg',(x,y,.221),(.104,.104,.442),dark,.027)
slab('Low workbench apron',(0,0,.411),(.657,.49,.111),teal,.024)
slab('Rounded wooden worktop',(0,0,.502),(.786,.628,.116),wood,.031)
slab('Soft square sample pad',(-.09,-.028,.574),(.385,.341,.028),teal,.014)
slab('Back retaining ledge',(0,.252,.587),(.696,.067,.058),dark,.016)
slab('Museum label rail',(.231,-.09,.587),(.183,.121,.054),brass,.022)
slab('Paired tool tray',(.244,.125,.578),(.184,.119,.036),teal,.015)
export('museum-identification-table',[('socket_fossil_sample',(-.09,-.028,.588)),('socket_museum_label',(.231,-.09,.614))])

group('fossil-fern-imprint')
rock('Layered ochre slate',16,[(0,0,.223,.273,0),(.005,.012,.276,.329,.033),(-.011,.017,.263,.311,.083),(-.012,.025,.235,.28,.111)],earth)
rock('Green slate face',16,[(-.012,.026,.236,.28,.102),(-.012,.026,.23,.271,.125)],stone)
stem=[(-.025,-.202,.127),(-.018,-.083,.13),(.001,.041,.13),(.033,.151,.13),(.062,.251,.128)]
for a,b in zip(stem,stem[1:]):rod('Printed central stem',a,b,.009,midrib)
for k in range(7):
    t=k/6; y=-.126+.343*t; x=-.025+.087*t*t
    for side in [-1,1]:
        dx=side*(.173-.123*t); dy=.055+.021*t
        lea=egg('Imprinted paired leaf '+str(k)+' '+str(side),(x+dx*.48,y+dy*.5,.124),((dx*dx+dy*dy)**.5*.54,.022-.014*t,.008),frond,atan2(dy,dx),10,6)
        if k<5:rod('Tiny preserved secondary vein',(x+dx*.1,y+dy*.1,.131),(x+dx*.74,y+dy*.67,.131),.004,midrib,8,4)
export('fossil-fern-imprint')

group('fossil-vertebra')
egg('Rounded centrum',(0,-.055,.105),(.179,.145,.104),cream)
egg('Cap on centrum',(0,-.145,.115),(.149,.068,.071),sand)
rod('Forward dorsal spine',(0,.025,.126),(0,.082,.312),.055,cream)
rod('Left neural arch',(-.113,-.022,.093),(-.101,.066,.18),.058,cream)
rod('Right neural arch',(.113,-.022,.093),(.101,.066,.18),.058,cream)
rod('Arch top bridge',(-.101,.068,.171),(.101,.068,.171),.053,cream)
for s in [-1,1]:
    rod('Wide transverse process',(s*.096,.012,.123),(s*.252,.055,.129),.054,cream)
    egg('Rounded lateral spur',(s*.238,.072,.133),(.058,.051,.047),sand)
    rod('Small lower process',(s*.083,-.045,.081),(s*.143,-.072,.054),.032,cream)
export('fossil-vertebra')
