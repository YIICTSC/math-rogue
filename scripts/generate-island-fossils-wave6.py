"""Create six original low-poly exhibit models (Blender 4.x, Python, no inputs)."""
from math import sin, cos, pi, tau
from pathlib import Path
import bmesh
import bpy
from mathutils import Vector

OUT = Path(__file__).resolve().parents[1] / 'public/models/gakuro-island/fossils'
OUT.mkdir(parents=True, exist_ok=True)


def mat(name, srgb):
    c = [int(srgb[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    shader = m.node_tree.nodes.get('Principled BSDF')
    shader.inputs['Base Color'].default_value = tuple(x / 12.92 if x < .04045 else ((x + .055) / 1.055) ** 2.4 for x in c) + (1,)
    shader.inputs['Roughness'].default_value = .84
    return m


clay = mat('Red sandstone', '96654F')
sand = mat('Ochre stone', 'C98E62')
ink = mat('Dark mineral grain', '714735')
neutral = mat('Pale matrix', 'ABA18C')
bone = mat('Pale shell', 'E7D4AB')
ochre = mat('Honey mineral', 'DBAF73')
slate = mat('Blue-gray shale', '637775')
coffee = mat('Dark fossil imprint', '6A493D')
cream = mat('Light growth bands', 'F4DDA7')


def object_mesh(name, vertices, faces, material, smooth=False):
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(vertices, [], faces)
    bm = bmesh.new()
    bm.from_mesh(mesh)
    bmesh.ops.recalc_face_normals(bm, faces=list(bm.faces))
    bm.to_mesh(mesh)
    bm.free()
    mesh.update()
    o = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(o)
    o.data.materials.append(material)
    for p in o.data.polygons:
        p.use_smooth = smooth
    return o


def rings(name, profiles, material, cap=True, smooth=True):
    count = len(profiles[0])
    v = [p for ring in profiles for p in ring]
    faces = [(a*count+i, a*count+(i+1)%count, (a+1)*count+(i+1)%count, (a+1)*count+i)
             for a in range(len(profiles)-1) for i in range(count)]
    if cap:
        faces += [tuple(reversed(range(count))), tuple((len(profiles)-1)*count+i for i in range(count))]
    return object_mesh(name, v, faces, material, smooth)


def rock(name, sx, sy, material):
    return rings(name, [[(sx*rad*cos(a)*(1+.11*cos(3*a)), sy*rad*sin(a)*(1+.08*sin(5*a)), z)
                         for a in [i*tau/13 for i in range(13)]] for rad, z in [(.88, 0), (1, .031), (.90, .075)]], material, smooth=False)


def ellipsoid(name, p, scale, material, yaw=0, count=12, rows=8):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=count, ring_count=rows, location=p)
    o = bpy.context.object
    o.name = name
    o.scale = scale
    o.rotation_euler.z = yaw
    o.data.materials.append(material)
    for face in o.data.polygons:
        face.use_smooth = True
    return o


def rod(name, a, b, radius, material, verts=7):
    a, b = Vector(a), Vector(b)
    diff = b-a
    bpy.ops.mesh.primitive_cylinder_add(vertices=verts, radius=radius, depth=diff.length+.4*radius, location=(a+b)*.5)
    o = bpy.context.object
    o.name = name
    o.rotation_euler = diff.to_track_quat('Z', 'Y').to_euler()
    o.data.materials.append(material)
    return o


def save(key):
    bpy.context.view_layer.update()
    objects = [o for o in bpy.context.scene.objects if o.type == 'MESH']
    min_z = min((o.matrix_world@p.co).z for o in objects for p in o.data.vertices)
    buckets = {}
    for obj in objects:
        obj.location.z -= min_z
        buckets.setdefault(obj.data.materials[0].name, []).append(obj)
    for material, group in buckets.items():
        if len(group) == 1:
            continue
        bpy.ops.object.select_all(action='DESELECT')
        for obj in group:
            obj.select_set(True)
        bpy.context.view_layer.objects.active = group[0]
        bpy.ops.object.join()
        bpy.context.object.name = material
    target = OUT / (key + '.glb')
    bpy.ops.export_scene.gltf(filepath=str(target), export_format='GLB', export_animations=False, export_cameras=False, export_lights=False, export_extras=False)
    bpy.ops.object.select_all(action='SELECT')
    bpy.ops.object.delete(use_global=False)


bpy.ops.object.select_all(action='SELECT')
bpy.ops.object.delete(use_global=False)

# Broken mineralized wood, with concentric broken-end arcs and lengthwise grooves.
angles = [i*tau/30 for i in range(30)]
def end_ring(x, r):
    return [(x+.014*cos(3*a), r*(1+.13*cos(3*a))*cos(a), .157+r*.90*sin(a)) for a in angles]
rings('Rough bark-shaped mineralized fragment', [end_ring(x, r) for x,r in [(-.38,.112), (-.31,.155), (-.13,.167), (.14,.176), (.29,.158)]], clay)
for factor, material in [(1,sand),(.83,ink),(.71,ochre),(.56,ink),(.42,sand),(.29,ink),(.15,cream)]:
    x=.291+(1-factor)*.008
    rings('Growth-ring cross section', [end_ring(x,.154*factor), end_ring(x+.008,.151*factor)], material)
for a in [.48,.86,1.05,1.46,1.72,2.1,2.48]:
    points = [(x,r*(1+.13*cos(3*a))*cos(a),.157+r*.9*sin(a)) for x,r in [(-.32,.151),(-.13,.170),(.14,.179),(.28,.167)]]
    for a0, a1 in zip(points,points[1:]):
        rod('Longitudinal mineral groove',a0,a1,.008,ink)
save('fossil-petrified-wood')

# Curved, broken hollow sections rather than a complete egg, placed on rock.
rock('Egg-bearing matrix',.352,.254,neutral)
for cx,cy,r,rotation in [(-.12,-.045,.191,.28),(.142,.084,.129,-.5),(.132,-.14,.094,1.7)]:
    vertices = []
    n,m=10,6
    for layer in (0,1):
        for j in range(m):
            polar = .44 + j*.15
            for i in range(n):
                a = rotation+(i/(n-1)-.5)*2.24
                rad = r-layer*.012
                p = polar + (max(0,j-m+2)*.13*sin(2.1*i))
                vertices.append((cx+rad*sin(p)*cos(a),cy+rad*sin(p)*sin(a),.071+rad*cos(p)))
    grid = n*m
    quads = [(j*n+i,j*n+i+1,(j+1)*n+i+1,(j+1)*n+i) for i in range(n-1) for j in range(m-1)]
    faces=quads+[tuple(grid+x for x in reversed(f)) for f in quads]
    edge=[*range(n),*(n*j+n-1 for j in range(1,m)),*(n*(m-1)+i for i in range(n-2,-1,-1)),*(n*j for j in range(m-2,0,-1))]
    faces += [(a,b,b+grid,a+grid) for a,b in zip(edge,edge[1:]+edge[:1])]
    object_mesh('Thin broken eggshell wall',vertices,faces,bone,True)
    for i in range(9):
        a=rotation+(i/8-.5)*2.05;p=.66+.19*sin(i*2)
        ellipsoid('Mineral texture on egg surface',(cx+r*sin(p)*cos(a),cy+r*sin(p)*sin(a),.071+r*cos(p)),(.011,.011,.006),ochre,count=7,rows=5)
save('fossil-egg-fragment')

# Echinoid calcite test: paired pores forming five petal-like rows. No modern spines.
rock('Echinoid stone base',.31,.28,clay)
ellipsoid('Rounded spineless shell',(0,0,.115),(.246,.226,.126),ochre,count=26,rows=12)
for i in range(5):
    theta=i*tau/5+.1
    for j in range(2,9):
        p=.11+j*.102
        for side in (-1,1):
            a=theta+side*.15*sin(j*pi/10)
            ellipsoid('Ambulacral pore',(.247*sin(p)*cos(a),.227*sin(p)*sin(a),.115+.128*cos(p)),(.011,.010,.0057),coffee,yaw=a,count=7,rows=4)
save('fossil-echinoid')

# Relief of a benthic arthropod with overlapping plates, paddles, and tapered tail.
rock('Layered eurypterid shale',.406,.238,slate)
ellipsoid('Shield-shaped head',(-.211,.009,.092),(.107,.109,.023),sand)
for side in (-1,1):
    ellipsoid('Head eye',(-.241,side*.052,.112),(.023,.013,.008),coffee,yaw=side*.25)
    for i in range(3):
        x=-.199+i*.037
        rod('Small limb',(x,side*.046,.092),(x-.034,side*(.115+i*.014),.085),.008,ochre)
    rod('Paddle arm joint',(-.126,side*.073,.090),(-.085,side*.145,.085),.012,ochre)
    ellipsoid('Broad swimming paddle',(-.066,side*.169,.085),(.072,.026,.012),bone,yaw=side*.45)
for i in range(8):
    x=-.13+i*.044
    w=.092-i*.0078
    ellipsoid('Overlapping dorsal plate',(x,-.037*(i/7)**2,.093-i*.001),(.044,w,.020-i*.0013),sand if i%2 else ochre,yaw=-.06*i)
rings('Fine curving tail', [[(x,y+r*cos(a),.085+r*sin(a)) for a in angles] for x,y,r in [(.177,-.040,.028),(.24,-.065,.022),(.291,-.061,.010),(.348,-.025,.002)]], ochre)
save('fossil-eurypterid')

# The slender wing remains in a slate impression; longitudinal veins connect
# to a separate fine network of transverse veins instead of a painted texture.
rock('Fine-grain wing stone',.418,.242,slate)
def wing(t, a):
    return (-.328+.676*t, -.090+.255*t+(.094*sin(pi*t)**.80+.006)*(a*2-1), .078+.006*sin(pi*t))
profile = [wing(i/24,a) for a,indices in [(0,range(25)),(1,range(24,-1,-1))] for i in indices]
object_mesh('Slender asymmetrical wing imprint',profile,[tuple(range(len(profile)))],coffee)
for n in range(5):
    a=n*.25
    points=[wing(i/13,a) for i in range(14)]
    for u,v in zip(points,points[1:]):
        rod('Longitudinal wing vein',u,v,.004 if n in (0,4) else .0032,ochre,6)
for i in range(2,13):
    for band in range(4):
        t=i/14+.016*sin(i*2+band)
        rod('Cross-vein',wing(t,band/4),wing(t+.012*(-1)**band,(band+1)/4),.0026,bone,5)
save('fossil-dragonfly-wing')

# Rising screw shape with one continuous coil and hollow opening.
rock('Gastropod stone base',.285,.232,clay)
def coil(p,r_tube):
    ang=p*tau*3.75
    r=.161*(1-p)**1.06+.017
    x,y,z=r*cos(ang),r*sin(ang),.146+.349*p
    return [(x+r_tube*cos(v)*cos(ang),y+r_tube*cos(v)*sin(ang),z+r_tube*sin(v)) for v in [i*tau/12 for i in range(12)]]
profiles=[coil(p,.061*(1-p)**.84+.009) for p in (i/73 for i in range(74))]
profiles=[coil(.012,.033),coil(.005,.052)]+profiles
rings('Tapering, continuous mineralized whorl',profiles,sand)
for i in range(4,63,4):
    p=i/73;a=p*tau*3.75;r=.161*(1-p)**1.06+.017
    b=.061*(1-p)**.84+.009
    ellipsoid('Raised growth stripe',((r+b*.78)*cos(a),(r+b*.78)*sin(a),.151+.349*p),(.014,.021,.028*(1-p)+.006),ochre,yaw=a,count=8,rows=5)
save('fossil-gastropod')
