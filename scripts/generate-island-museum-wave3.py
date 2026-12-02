"""Build the original island props: blender -b -t 2 --python scripts/generate-island-museum-wave3.py."""
from pathlib import Path
import bpy
from mathutils import Vector

OUT=Path(__file__).resolve().parents[1]/'public/models/gakuro-island/museum'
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

dark=material('Walnut trim','62444C')
teal=material('Museum teal','4A9F92')
wood=material('Light timber','CF956B')
brass=material('Brass label trim','E6AF5D')
cream=material('Fossil ivory','EDD0A6')
slate=material('Sandstone shadow','B48667')
green=material('Habitat moss','729864')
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

def transparent(name, hexcode, alpha):
    m=material(name,hexcode)
    m.node_tree.nodes.get('Principled BSDF').inputs['Alpha'].default_value=alpha
    # BLENDED exports standard glTF alphaMode BLEND instead of transmission.
    m.surface_render_method='BLENDED'
    return m

glass=transparent('Removable aquarium glass','D4F6FF',.18)
water=transparent('Removable aquarium water','70C7CB',.30)
case_glass=transparent('Removable case glass','F0FAFF',.17)
paper=material('Blank warm label face','FBEDD6')

group('museum-skeleton-display')
slab('Long bevel plinth',(0,0,.069),(1.766,.735,.138),dark,.045)
slab('Inset sandstone top',(0,0,.151),(1.664,.652,.045),slate,.02)
for x in [-.38,.44]:
    rod('Subtle metal exhibit support',(x,.035,.175),(x,.035,.579),.018,brass,8,5)
# Horizontally readable imaginary museum skeleton: no claimed species or anatomical reconstruction.
spine=[(-.754,.055,.438),(-.618,.045,.495),(-.473,.038,.543),(-.332,.027,.596),(-.183,.012,.654),(-.005,0,.698),(.149,.008,.712),(.282,.022,.714),(.405,.034,.759),(.48,.053,.834)]
for i,(a,b) in enumerate(zip(spine,spine[1:])):
    rod('Vertebral connection',a,b,max(.025,.037+i*.002),cream,8,4)
for i,p in enumerate(spine):
    egg('Low dorsal process',(p[0],p[1],p[2]+.035),(.038,.047,.064),cream,segments=8,rings=5)
for i,x in enumerate([-.16,-.053,.057,.168,.271]):
    d=[.10,.135,.157,.145,.112][i]
    h=[.634,.667,.688,.697,.708][i]
    for sign in [-1,1]:
        a=(x,sign*.041,h);b=(x+.019,sign*d,h-.095);c=(x+.054,sign*d*.73,h-.179)
        rod('Rounded upper rib',a,b,.022,cream,8,4)
        rod('Rounded lower rib',b,c,.019,cream,8,4)
for sign in [-1,1]:
    # Fore and hind limbs use separate silhouettes without adding rig or animations.
    rod('Hip to knee',(-.153,sign*.080,.602),(-.248,sign*.182,.403),.043,cream,10,6)
    rod('Knee to ankle',(-.248,sign*.182,.403),(-.196,sign*.210,.260),.030,cream,8,4)
    egg('Broad hind foot',(-.160,sign*.219,.204),(.086,.036,.026),cream,segments=8,rings=5)
    rod('Fore limb',(.268,sign*.097,.631),(.348,sign*.154,.449),.029,cream,8,4)
    rod('Fore shin',(.348,sign*.154,.449),(.401,sign*.177,.272),.023,cream,8,4)
    egg('Small front foot',(.421,sign*.183,.198),(.064,.032,.019),cream,segments=8,rings=5)
egg('High domed skull',(.552,.04,.861),(.149,.108,.102),cream,segments=14,rings=7)
egg('Wide blunt snout',(.648,.043,.835),(.117,.073,.048),cream)
rod('Lower jaw rail',(.518,.037,.758),(.722,.039,.762),.023,cream,8,4)
for sign in [-1,1]:
    egg('Dark stylized orbit',(.553,.04+sign*.091,.887),(.052,.023,.036),dark,segments=8,rings=5)
export('museum-skeleton-display',[('socket_skeleton_label',(.56,-.258,.174)),('socket_skeleton_focus',(.07,0,.734))])

group('museum-label-lectern')
slab('Weighted teal foot',(0,0,.030),(.41,.29,.060),teal,.028)
slab('Tapered walnut post',(0,.002,.18),(.087,.083,.27),dark,.025)
top=slab('Framed blank label panel',(0,-.021,.319),(.399,.23,.045),brass,.021)
top.rotation_euler.x=.44
label=slab('Unprinted label inset',(0,-.030,.341),(.343,.176,.010),paper,.012)
label.rotation_euler.x=.44
export('museum-label-lectern',[('socket_label_content',(0,-.033,.348),.44)])

group('museum-aquarium-module')
slab('Weighted timber cabinet',(0,0,.132),(1.479,.705,.264),dark,.046)
slab('Rounded teal cabinet front',(0,-.355,.137),(1.281,.043,.178),teal,.02)
slab('Under tank trim',(0,0,.278),(1.449,.678,.044),brass,.018)
for x in [-.656,.656]:
    for y in [-.286,.286]:
        slab('Tank corner upright',(x,y,.590),(.065,.065,.604),teal,.024)
for y in [-.286,.286]:
    slab('Long tank lid edge',(0,y,.896),(1.390,.065,.063),teal,.032)
for x in [-.656,.656]:
    slab('Short tank lid edge',(x,0,.896),(.065,.556,.063),teal,.032)
# Grouping same material gives each layer exactly one named mesh. The engine can
# hide glass on low graphics settings while keeping water, tank trim and fish.
for y in [-.279,.279]:
    slab('Aquarium glass face',(0,y,.584),(1.287,.010,.565),glass,.008)
for x in [-.637,.637]:
    slab('Aquarium glass side',(x,0,.584),(.010,.55,.565),glass,.008)
slab('Aquarium water volume',(0,0,.552),(1.242,.53,.490),water,.018)
export('museum-aquarium-module',[('socket_aquarium_swim_center',(0,0,.555)),('socket_aquarium_label',(0,-.355,.245))],[(glass.name,'layer_aquarium_glass'),(water.name,'layer_aquarium_water')])

group('museum-insect-vitrine')
slab('Low walnut case frame',(0,0,.154),(.827,.621,.308),dark,.047)
slab('Teal raised specimen rim',(0,0,.323),(.791,.585,.061),teal,.018)
slab('Natural moss platform',(0,.027,.365),(.658,.441,.044),green,.024)
for x in [-.34,.34]:
    for y in [-.228,.228]:
        slab('Corner cap',(x,y,.536),(.041,.041,.317),teal,.014)
for y in [-.228,.228]:
    slab('Clear vitrine face',(0,y,.536),(.665,.009,.304),case_glass,.005)
for x in [-.34,.34]:
    slab('Clear vitrine side',(x,0,.536),(.009,.451,.304),case_glass,.005)
slab('Clear vitrine top',(0,0,.692),(.694,.469,.009),case_glass,.005)
export('museum-insect-vitrine',[('socket_vitrine_specimen',(0,.027,.387)),('socket_vitrine_label',(.236,-.250,.355))],[(case_glass.name,'layer_vitrine_glass')])
