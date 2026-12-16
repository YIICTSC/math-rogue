"""Build the original island props: blender -b -t 2 --python scripts/generate-island-fossils-wave4.py."""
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

slate=material('Shale','6E807E')
relief=material('Mineral relief','D4AA79')
matrix=material('Sediment','AD8A66')
ivory=material('Fossilized bone','E5CEA6')
shadow=material('Deep impression','825C4B')
olive=material('Mineralized leaf','A29E59')
def floor(sx,sy,mat=matrix):
    rock('Sedimentary slab',13,[(0,0,sx*.94,sy*.95,0),(.008,0,sx,sy,.027),(0,.01,sx*.94,sy*.91,.072)],mat)

group('fossil-belemnite')
rings=[]
for x,r in [(-.36,.014),(-.30,.039),(-.19,.061),(-.06,.079),(.09,.091),(.25,.107),(.29,.106),(.29,.055),(.20,.026)]:
    rings.append([(x,r*cos(tau*i/18),.108+r*sin(tau*i/18)) for i in range(18)])
polygon('Tapered rostrum and open alveolus',rings,relief)
for a in [.51,1.30,2.0]:
    rod('Calcite streak',(-.07,.079*cos(a),.108+.079*sin(a)),(.232,.103*cos(a),.108+.103*sin(a)),.004,ivory,8,5)
export('fossil-belemnite')

group('fossil-crinoid')
floor(.34,.23,slate)
for i in range(11):
    x=(i-5)*.048;y=.108*cos((i-5)*.25)-.042
    bpy.ops.mesh.primitive_torus_add(major_segments=14,minor_segments=6,major_radius=.033,minor_radius=.012,location=(x,y,.085))
    part(bpy.context.object,'Individual stem columnal',relief if i%3 else ivory).rotation_euler=(0,.04*(i-5),0)
export('fossil-crinoid')

group('fossil-coral')
rock('Reef fragment',15,[(0,0,.26,.19,0),(-.026,.02,.30,.22,.033),(.009,0,.266,.212,.140)],matrix)
for x,y,h,r in [(-.16,-.08,.19,.074),(-.04,-.11,.18,.062),(.115,-.10,.18,.074),(-.196,.057,.17,.066),(-.057,.036,.234,.078),(.09,.033,.215,.071),(.207,.045,.16,.064),(.01,.157,.179,.057)]:
    polygon('Hollow corallite',[[(x+s*r*cos(tau*i/12),y+s*r*sin(tau*i/12),z) for i in range(12)] for z,s in [(h-.08,.67),(h-.025,.91),(h,1),(h-.006,.72),(h-.046,.38)]],relief)
    for i in range(8):
        a=tau*i/8
        rod('Radial septum',(x+r*.24*cos(a),y+r*.24*sin(a),h-.043),(x+r*.75*cos(a),y+r*.75*sin(a),h-.010),.005,ivory,6,4)
export('fossil-coral')

group('fossil-mammoth-molar')
egg('Large curved root',(-.045,0,.066),(.242,.145,.066),shadow)
egg('Worn crown',(0,0,.129),(.32,.161,.103),matrix)
for i in range(8):
    x=(i-3.5)*.074;w=.118+.039*cos((i-3.5)*.42);z=.207-.005*abs(i-3.5)
    for a,b in [((x-.010,-w,z-.044),(x+.018,-w*.52,z)),((x+.018,-w*.52,z),(x-.017,w*.48,z+.013)),((x-.017,w*.48,z+.013),(x+.009,w,z-.036))]:
        rod('Enamel plate',a,b,.024,ivory,8,5)
export('fossil-mammoth-molar')

group('fossil-dinosaur-track')
def segment_dist(x,y,a,b):
    dx=b[0]-a[0];dy=b[1]-a[1];t=min(1,max(0,((x-a[0])*dx+(y-a[1])*dy)/(dx*dx+dy*dy)))
    return ((x-a[0]-dx*t)**2+(y-a[1]-dy*t)**2)**.5
n=36; vertices=[]; shade=[]
for j in range(n+1):
    for i in range(n+1):
        x=(i/n-.5)*.70;y=(j/n-.5)*.58;x*=1-.16*(abs(y)/.29)**4;y*=1-.16*(abs(x)/.35)**4
        d=min(segment_dist(x,y,(0,-.109),p)/r for p,r in [((-.197,.047),.054),((0,.205),.061),((.195,.085),.053)])
        hollow=max(0,min(1,(1.22-d)/.51))
        vertices.append((x,y,.092-.063*hollow+.003*sin(51*x+8*y)*cos(33*y)));shade.append(hollow)
faces=[(j*(n+1)+i,j*(n+1)+i+1,(j+1)*(n+1)+i+1,(j+1)*(n+1)+i) for j in range(n) for i in range(n)]
data=bpy.data.meshes.new('Concave three-toed surface');data.from_pydata(vertices,[],faces);data.update()
track=bpy.data.objects.new('Three-toed impression',data);bpy.context.collection.objects.link(track);part(track,track.name,matrix)
track.data.materials.append(shadow)
for face in data.polygons:face.material_index=int(sum(shade[i] for i in face.vertices)/4>.76)
mod=track.modifiers.new('Stone backing','SOLIDIFY');mod.thickness=.023
export('fossil-dinosaur-track')

group('fossil-bivalve')
for sign in [-1,1]:
    rs=[]
    for depth,spread,height in [(.014,.072,.006),(.09,.157,.055),(.19,.217,.079),(.286,.255,.068),(.34,.267,.014)]:
        rs.append([(spread*cos(tau*i/36)*(1+.043*cos(9*tau*i/36)),depth-.17+.039*cos(tau*i/36),.104+sign*height*sin(tau*i/36)) for i in range(36)])
    polygon('Opposing fossil valve',rs,relief if sign==1 else matrix)
for i in range(11):
    x=(i-5)*.044
    rod('Fan-shaped shell rib',(.019*(i-5),-.106,.149),(x,.120,.181-.006*abs(i-5)),.009,ivory,8,5)
export('fossil-bivalve')

group('fossil-fish-imprint')
floor(.384,.236,slate)
egg('Fish skull case',(-.234,.012,.088),(.092,.067,.018),relief,.19,16,8)
egg('Eye socket',(-.248,.033,.103),(.020,.018,.008),shadow,.2,10,6)
rod('Spine',(-.208,.004,.092),(.253,.013,.086),.013,ivory)
for i in range(12):
    x=-.157+i*.032;span=.092*sin(i*.22+.35)
    for side in [-1,1]:
        rod('Rib proximal',(x,0,.093),(x+.035,side*span*.61,.091),.007,relief,8,5)
        rod('Rib distal',(x+.035,side*span*.61,.091),(x+.069,side*span,.087),.0055,relief,8,5)
for y in [-.073,-.041,.041,.073]:rod('Tail fin ray',(.211,.01,.088),(.322,y,.087),.006,ivory,8,5)
export('fossil-fish-imprint')

group('fossil-ginkgo')
floor(.35,.25)
coords=[(0,-.117)]+[(.294*cos(a),-.108+.283*sin(a)-.048*(abs(a-tau/4)<.17)) for a in [i*tau/60 for i in range(2,29)]]
polygon('Fan shaped leaf with central notch',[[(x,y,z) for x,y in coords] for z in [.068,.080]],olive)
rod('Stalk',(.014,-.181,.075),(0,-.113,.083),.009,ivory,8,5)
for i in range(9):
    a=(i+1)*tau/20;middle=(.105*cos(a),-.11+.105*sin(a),.083)
    rod('Vein before fork',(0,-.114,.083),middle,.0045,ivory,7,5)
    for bend in [-.06,.06]:
        b=a+bend
        rod('Vein after fork',middle,(.263*cos(b),-.108+.243*sin(b)-.038*(abs(b-tau/4)<.16),.084),.0038,ivory,7,5)
export('fossil-ginkgo')
