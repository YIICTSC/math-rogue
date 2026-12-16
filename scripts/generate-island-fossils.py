"""Original Island fossil props. Run Blender 4.3+: blender -b -t 2 --python scripts/generate-island-fossils.py."""
from math import cos, sin, tau, pi
from pathlib import Path
import bpy, bmesh

OUT = Path(__file__).resolve().parents[1]/'public/models/gakuro-island/fossils'
OUT.mkdir(parents=True, exist_ok=True)

def mat(name, hexcode):
    c = [int(hexcode[i:i+2],16)/255 for i in (0,2,4)]
    color = tuple(x/12.92 if x<.04045 else ((x+.055)/1.055)**2.4 for x in c)+(1,)
    m=bpy.data.materials.new(name)
    m.use_nodes=True
    p=m.node_tree.nodes.get('Principled BSDF')
    p.inputs['Base Color'].default_value=color
    p.inputs['Roughness'].default_value=.76
    m.diffuse_color=color
    return m

clay=mat('Warm exposed soil','975939')
loam=mat('Layered golden soil','BD8051')
cut=mat('Excavation seam','49303A')
amber=mat('Amber calcite','DC9C54')
cream=mat('Pale fossil ridges','F9D294')
rose=mat('Shale rose','B96F5A')
pale=mat('Ivory enamel','FCE4BC')
tan=mat('Weathered root','AD7260')
dark=mat('Dark walnut','63464E')
mint=mat('Museum teal','4A9F92')
gold=mat('Brass trim','E8AC5B')
root=None

def group(key):
    global root
    bpy.ops.object.select_all(action='SELECT')
    bpy.ops.object.delete(use_global=False)
    root=bpy.data.objects.new(key,None)
    bpy.context.collection.objects.link(root)

def finish(o,name,m):
    o.name=name
    o.data.materials.append(m)
    o.parent=root
    for p in o.data.polygons:p.use_smooth=True
    return o

def egg(name,loc,s,m,segments=14):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=segments,ring_count=8,location=loc)
    o=bpy.context.object
    o.scale=s
    return finish(o,name,m)

def mesh(name,v,f,m):
    data=bpy.data.meshes.new(name)
    data.from_pydata(v,[],f); data.update()
    bm=bmesh.new();bm.from_mesh(data);bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces));bm.to_mesh(data);bm.free()
    o=bpy.data.objects.new(name,data);bpy.context.collection.objects.link(o)
    return finish(o,name,m)

def tube(name,points,m,sides=8,vertical=1):
    v=[];f=[]
    for i,(x,y,z,r) in enumerate(points):
        x0,y0,*_=points[max(0,i-1)]
        x1,y1,*_=points[min(len(points)-1,i+1)]
        px,py=-(y1-y0),x1-x0
        length=(px*px+py*py)**.5 or 1
        v.extend((x+r*cos(tau*j/sides)*px/length,y+r*cos(tau*j/sides)*py/length,z+r*sin(tau*j/sides)*vertical) for j in range(sides))
        if i:
            for j in range(sides):
                k=(j+1)%sides
                f.append(((i-1)*sides+j,i*sides+j,i*sides+k,(i-1)*sides+k))
    f += [tuple(range(sides)),tuple((len(points)-1)*sides+j for j in reversed(range(sides)))]
    return mesh(name,v,f,m)

def slab(name,loc,dimensions,m,bevel=.04):
    bpy.ops.mesh.primitive_cube_add(size=1,location=loc)
    o=bpy.context.object;o.scale=dimensions
    bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
    mod=o.modifiers.new('Soft toy bevel','BEVEL');mod.width=bevel;mod.segments=2
    bpy.ops.object.modifier_apply(modifier=mod.name)
    finish(o,name,m)
    for p in o.data.polygons:p.use_smooth=False
    return o

def export(key):
    bpy.context.view_layer.update()
    ground=min((o.matrix_world @ v.co).z for o in root.children for v in o.data.vertices)
    for o in root.children:o.location.z-=ground
    # Merge same-material components: repeated dig markers cost one draw per material.
    groups={}
    for o in root.children:groups.setdefault(o.data.materials[0].name,[]).append(o)
    for keymat,objects in groups.items():
        if len(objects)<2:continue
        bpy.ops.object.select_all(action="DESELECT")
        for o in objects:o.select_set(True)
        bpy.context.view_layer.objects.active=objects[0]
        bpy.ops.object.join()
        bpy.context.object.name=keymat+" components"
    bpy.ops.export_scene.gltf(filepath=str(OUT/(key+'.glb')),export_format='GLB',export_yup=True,export_animations=False,export_cameras=False,export_lights=False,export_extras=False,export_apply=True)

group('dig-marker')
egg('Exposed soil edge',(0,0,.035),(.405,.32,.035),clay)
egg('Loose soil mound',(0,0,.055),(.355,.276,.066),loam)
for i,(a,b) in enumerate([((-.21,-.08),(.23,.10)),((-.01,-.16),(.01,.17)),((-.1,.12),(.11,-.07))]):
    tube('Dark seam '+str(i),[(a[0],a[1],.114,.009),((a[0]+b[0])*.45,(a[1]+b[1])*.45,.125,.028),(b[0],b[1],.114,.009)],cut,6,.55)
for i,(x,y) in enumerate([(-.28,.08),(.22,.145),(.18,-.18),(-.15,-.19),(.29,-.02)]):
    egg('Rounded loose pebble '+str(i),(x,y,.086),(.038,.028,.023),cream if i%2 else clay,10)
export('dig-marker')

group('fossil-ammonite')
p=[]
for i in range(49):
    t=i/48; a=3.55*pi*t-.68; r=.025+.272*t
    p.append((r*cos(a),r*sin(a),.119,.019+.079*t))
tube('Single coiled chamber shell',p,amber,10,1.12)
for i in range(12,49,3):
    x,y,z,r=p[i]; dx=p[i][0]-p[i-1][0];dy=p[i][1]-p[i-1][1];L=(dx*dx+dy*dy)**.5
    rib=egg('Raised chamber rib '+str(i),(x,y,z+r*.70),(r*.73,.015+r*.12,r*.37),cream,10)
    rib.rotation_euler[2]=__import__('math').atan2(dx,-dy)
export('fossil-ammonite')

group('fossil-trilobite')
egg('Continuous oval cuticle',(0,0,.082),(.225,.308,.056),rose)
egg('Arched cephalon',(0,.166,.134),(.193,.145,.094),cream)
for i in range(7):
    t=i/6;y=.059-.26*t
    egg('Paired articulated thorax rib '+str(i),(0,y,.127-.033*t),(.209*(1-.33*t),.030,.063-.010*t),amber if i%2 else cream,12)
egg('Central axial keel',(0,-.03,.153),(.057,.199,.058),rose)
egg('Eye left',(-.103,.204,.195),(.037,.025,.032),tan,10)
egg('Eye right',(.103,.204,.195),(.037,.025,.032),tan,10)
export('fossil-trilobite')

group('fossil-shark-tooth')
rows=[(-.22,-.016,.22,.047),(-.15,-.008,.186,.073),(-.047,.014,.138,.065),(.061,.044,.093,.051),(.158,.066,.052,.032),(.243,.077,.022,.016),(.284,.074,.004,.005)]
v=[]; f=[]
for i,(y,x,w,h) in enumerate(rows):
    v.extend((x+w*cos(tau*j/10),y,.082+h*sin(tau*j/10)) for j in range(10))
    if i:
        for j in range(10):
            k=(j+1)%10;f.append(((i-1)*10+j,(i-1)*10+k,i*10+k,i*10+j))
f.extend([tuple(reversed(range(10))),tuple(range(60,70))])
mesh('Broad curved enamel crown',v,f,pale)
egg('Root shoulder left',(-.124,-.208,.078),(.116,.081,.066),tan)
egg('Root shoulder right',(.102,-.208,.078),(.127,.079,.068),tan)
for s in [-1,1]:
    for i in range(5):
        y,x,w,h=rows[i]
        n=egg('Blunt serration '+str(s)+' '+str(i),(x+s*w*.96,y,.088),(.023-.002*i,.037-.003*i,.025),cream,10)
        n.rotation_euler[2]=s*.33
export('fossil-shark-tooth')

group('museum-small-plinth')
slab('Weighted walnut base',(0,0,.067),(.78,.69,.134),dark)
slab('Inset teal body',(0,.015,.214),(.63,.55,.27),mint,.056)
slab('Rounded walnut support',(0,.015,.358),(.72,.65,.076),dark,.027)
slab('Brass specimen deck',(0,.015,.402),(.65,.58,.028),gold,.012)
placard=slab('Angled blank label holder',(0,-.31,.214),(.29,.035,.115),gold,.012)
placard.rotation_euler[0]=-.27
export('museum-small-plinth')
