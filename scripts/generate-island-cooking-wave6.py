"""Build the original island props: blender -b -t 2 --python scripts/generate-island-cooking-wave6.py."""
from pathlib import Path
from math import sin,cos,tau,pi
import bmesh
import bpy
from mathutils import Vector

OUT=Path(__file__).resolve().parents[1]/'public/models/gakuro-island/cooking'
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

ivory=material('Warm ivory ceramic','F5E5C8')
salad_green=material('Salad leaf green','4C955F')
tomato_red=material('Ripe tomato skin','DA514C')
tomato_cut=material('Fresh tomato cut face','EB8070')
soup_orange=material('Silky carrot orange','E99548')
soup_glaze=material('Glazed teal soup bowl','589793')
sorbet_pink=material('Watermelon sorbet pink','E67F84')
sorbet_rind=material('Melon cup green exterior','6AAB74')
sorbet_pith=material('Pale glaze edge','C6DF9C')
wood=material('Warm cedar countertop','C78E65')
teal=material('Island kitchen mint paint','4A998E')
dark=material('Grill slate and cocoa accents','644E49')
brass=material('Rounded brass handles','E5B66F')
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

def poly(name,points,faces,material,smooth=False):
    mesh=bpy.data.meshes.new(name);mesh.from_pydata(points,[],faces)
    bm=bmesh.new();bm.from_mesh(mesh)
    bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces))
    bm.to_mesh(mesh);bm.free();mesh.update()
    o=bpy.data.objects.new(name,mesh);bpy.context.collection.objects.link(o)
    return part(o,name,material,smooth)

def wheel(name,profile,m,at=(0,0,0),steps=20,oval=1):
    x,y,z=at
    verts=[(x+r*cos(tau*i/steps),y+r*oval*sin(tau*i/steps),z+h) for r,h in profile for i in range(steps)]
    caps=[tuple(reversed(range(steps))),tuple((len(profile)-1)*steps+i for i in range(steps))]
    faces=caps+[(j*steps+i,j*steps+(i+1)%steps,(j+1)*steps+(i+1)%steps,(j+1)*steps+i)for j in range(len(profile)-1)for i in range(steps)]
    return poly(name,verts,faces,m,True)

def leaf(name,at,angle,length,width,m):
    px,py,pz=at
    dirs=[(0,0,0),(.45,-.38,.025),(.80,-.24,.034),(1,0,.025),(.72,.33,.022),(.30,.42,.014),(.52,.0,.050),(.49,.0,.004)]
    pts=[(px+length*x*cos(angle)-width*y*sin(angle),py+length*x*sin(angle)+width*y*cos(angle),pz+z) for x,y,z in dirs]
    faces=[(i,(i+1)%6,6) for i in range(6)]+[((i+1)%6,i,7) for i in range(6)]
    return poly(name,pts,faces,m,True)

def curved_seed_arc(name,center,angle,m):
    # Small raised seed grooves emphasize the tomato cross-sections.
    for i,k in enumerate([-.015,.004,.021]):
        x,y,z=center
        egg(name+str(i),(x+k*cos(angle),y+k*sin(angle),z),(.008,.003,.003),m,angle,8,4)

group('dish-tomato-salad')
wheel('Wide round ivory plate',[(.12,0),(.167,.005),(.212,.020),(.232,.043),(.229,.062),(.205,.057),(.173,.028),(.039,.025)],ivory,steps=24,oval=.94)
for i in range(7):
    a=tau*i/7
    leaf('Layered fresh salad leaf',(.026*cos(a),.029*sin(a),.046),a,.177 if i%2 else .157,.128,salad_green)
for i,(x,y,ang) in enumerate([(-.107,-.045,.33),(.002,-.083,-.28),(.085,.024,.18),(-.027,.079,-.6)]):
    egg('Round red tomato slice edge',(x,y,.096),(.071,.047,.021),tomato_red,ang,14,6)
    egg('Sunlit tomato section',(x,y,.111),(.061,.039,.012),tomato_cut,ang,12,6)
    curved_seed_arc('Tomato seed mark '+str(i),(x,y,.123),ang+.45,ivory)
export('dish-tomato-salad')

group('dish-carrot-soup')
wheel('Hand-turned glazed bowl',[(.113,0),(.145,.010),(.177,.070),(.201,.117),(.200,.136),(.185,.143),(.171,.126),(.127,.048),(.026,.043)],soup_glaze,steps=24,oval=.96)
wheel('Visible smooth soup surface',[(.148,.109),(.176,.121),(.179,.128),(.177,.131),(.04,.133)],soup_orange,steps=22,oval=.96)
v=[]
for i in range(33):
    t=i/32;ang=t*2.15*tau
    for side in [-1,1]:
        r=.013+t*.095+side*(.002+.005*sin(pi*t))
        v.append((r*cos(ang)-.011,r*sin(ang)+.006,.135))
faces=[(i*2,i*2+1,(i+1)*2+1,(i+1)*2)for i in range(32)]
poly('Cream swirl on the soup',v,faces,ivory)
for i in range(3):leaf('Soup parsley garnish',(.042,-.035,.137),i*tau/3,.041,.042,salad_green)
export('dish-carrot-soup')

group('dish-watermelon-sorbet')
wheel('Small melon-colored dessert cup',[(.087,0),(.125,.009),(.143,.059),(.171,.112),(.179,.145),(.173,.156),(.153,.147),(.121,.061),(.04,.050)],sorbet_rind,steps=22,oval=.97)
wheel('Pale glazed cup rim',[(.173,.143),(.178,.150),(.172,.158),(.157,.158),(.152,.149)],sorbet_pith,steps=22,oval=.97)
for i,(x,y,z,r) in enumerate([(-.068,-.038,.173,.091),(.075,-.033,.167,.085),(.005,.069,.207,.104)]):
    egg('Rounded melon ice scoop',(x,y,z),(r,r*.96,r*.88),sorbet_pink,0,16,8)
    for j in range(3):
        a=(j+i*.45)*tau/3
        o=egg('Dark toasted seed accent',(x+r*.52*cos(a),y+r*.52*sin(a),z+r*.75),(.010,.005,.006),dark,a+.4,10,5)
for i in range(2):leaf('Refreshing mint leaf',(.012,.076,.256),i*1.7+.1,.085,.065,salad_green)
export('dish-watermelon-sorbet')

group('island-kitchen-station')
slab('Cedar rounded countertop',(0,0,.578),(.865,.659,.085),wood,.036)
slab('Warm low cabinet base',(0,.017,.259),(.747,.513,.512),teal,.033)
slab('Continuous cocoa footboard',(0,.015,.039),(.813,.565,.078),dark,.032)
slab('Inset left cabinet panel',(-.190,-.25,.303),(.319,.029,.358),wood,.020)
slab('Inset right cabinet panel',(.185,-.25,.303),(.319,.029,.358),wood,.020)
for x in [-.069,.066]:
    rod('Cabinet pull',(x,-.281,.299),(x,-.281,.365),.016,brass,8,5)
slab('Dark kitchen hob',(-.199,.023,.629),(.339,.363,.033),dark,.025)
wheel('Wide circular hob ring',[(.102,.002),(.116,.006),(.115,.013),(.102,.018),(.091,.012)],brass,(-.199,.039,.644),steps=18)
slab('Rounded chopping or serving pad',(.215,.026,.637),(.334,.354,.031),ivory,.022)
slab('Faint raised counter back',(0,.292,.659),(.792,.071,.088),teal,.025)
for i,x in enumerate([-.259,-.148]):egg('Round hob control '+str(i),(x,-.149,.653),(.021,.022,.015),brass,0,10,5)
export('island-kitchen-station',[('socket_kitchen_cook',(-.199,.039,.668)),('socket_kitchen_plate',(.215,.026,.6525))])
