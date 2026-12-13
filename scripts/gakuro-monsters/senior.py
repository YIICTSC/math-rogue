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
    if joint in ('Head','Tail') and len(path)>=5 and len(path[0])==5 and path[0][3]>.014:
        rail=path
        path=[]
        for k in range(len(rail)-1):
            a,b,c,d=(rail[max(0,min(j,len(rail)-1))] for j in (k-1,k,k+1,k+2))
            for t in (0,1/3,2/3):
                path.append(tuple(.5*((2*y)+(-x+z)*t+(2*x-5*y+4*z-w)*t*t+
                    (-x+3*y-3*z+w)*t*t*t) for x,y,z,w in zip(a,b,c,d)))
        path.append(rail[-1])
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

# Bone-local radial sections taper the face in two directions, narrowing the
# jawline independently of the forehead. Nose and cheekbones are part of it.
joint = 'Head'
profile = [
(1.292,.012,.021,.079),(1.300,.043,.060,.053),(1.315,.076,.098,.032),
(1.34,.109,.127,.017),(1.37,.136,.144,.009),(1.4,.147,.152,.004),
(1.423,.152,.156,0),(1.438,.154,.157,0),(1.454,.155,.158,0),
(1.472,.156,.159,0),(1.49,.156,.160,0),(1.52,.155,.157,0),
(1.55,.15,.151,0),(1.59,.129,.128,0),(1.62,.094,.094,0),
(1.64,.048,.055,0),(1.645,.009,.01,0)]
def front(x,y):
    return (.158-.5*x*x/.155) - max(0,1.42-y)**2*3.2
def features(p,a):
    x,y,z=p
    if z>0:
        z+=.014*exp(-((x/.014)**2+((y-1.410)/.016)**2))
        z+=.005*exp(-(((abs(x)-.084)/.034)**2+((y-1.403)/.021)**2))
    return x,y,z
surface([(0,y,z,w,d) for y,w,d,z in profile],skin,48,features)
for s in (-1,1):
    oval(.149*s,1.419,.002,.024,.037,.02,skin)
    oval(.157*s,1.42,.014,.012,.021,.01,shadow,8,5)
parts('SeniorFace')

for s in (-1,1):
    def eye(cx,cy,rx,ry,ink,depth,n=20):
        rows=[]
        for radius in (.04,.65,1):
            row=[]
            for k in range(n):
                t=k*tau/n
                x=s*(cx+rx*sin(t)*radius)
                y=cy+ry*cos(t)*radius
                z=front(x,y)+.002+.55*depth+.001*(1-radius)
                i=vertex((x,y,z),ink)
                blink[i]=(x,1.445,front(x,y)-.046)
                row.append(i)
            rows.append(row)
        if s<0: rows.reverse()
        loft(rows,True,False)
    eye(.066,1.454,.041,.031,0xfff6eb,.004)
    eye(.063,1.455,.027,.032,black,.007)
    eye(.063,1.453,.024,.029,0x4c6736,.010)
    eye(.063,1.446,.022,.021,0x8bad42,.013)
    eye(.063,1.456,.0135,.023,0x293622,.016)
    eye(.062,1.436,.009,.005,0xe1eb75,.019,10)
    eye(.063-.009*s,1.468,.008,.009,0xffffff,.020,14)
    eye(.063+.011*s,1.444,.004,.004,0xfffdf4,.020,8)
    before=len(verts)
    sweep([(s*x,y,front(x,y)+.010,r,.005) for x,y,r in [
        (.024,1.460,.001),(.036,1.477,.004),(.061,1.486,.005),(.086,1.485,.006),
        (.106,1.477,.006),(.118,1.484,.0006)]],black,7)
    for i in range(before,len(verts)):
        x,mz,y=verts[i]
        blink[i]=(x,y-.04+.017*((abs(x)-.066)/.045)**2,-mz)
    sweep([(s*x,y,front(x,y)+.006,r,.003) for x,y,r in [
        (.032,1.510,.0006),(.055,1.517,.004),(.081,1.519,.004),(.103,1.511,.0007)]],shade,6)
    for n in range(3):
        x=.079+n*.009
        sweep([(s*x,1.413,front(x,1.413)+.005,.001),
               (s*(x-.004),1.403,front(x,1.403)+.006,.0016)],blush,5)
before=len(verts)
sweep([(x,1.366+.003*(x/.024)**2,front(x,1.366)+.006,.001 if abs(x)>.02 else .0025,.002)
       for x in [-.024,-.014,0,.014,.024]],0x8c4942,7)
for i in range(before,len(verts)):
    x,mz,y=verts[i]
    smile[i]=(x*1.35,y-.004+.009*(x/.025)**2,-mz)
parts('SeniorExpression')

# Chestnut fringe, individual side-locks and high ponytail, tied in navy.
# A section of the cap is open along the brows, continuing behind the ears.
rows=[]
for k in range(15):
    row=[]
    for i in range(48):
        t=tau*i/48
        a=.023+(.5-.5*cos(pi*k/14))*(1.35+1.05*(1-cos(t))*.5-.115*max(0,cos(t))**2)
        r=1+.014*cos(13*t+1.3*a)
        row.append(vertex((.171*sin(t)*sin(a)*r,1.468+.215*cos(a),-.008+.186*cos(t)*sin(a)*r),
                          hair if k<10 else shade))
    rows.append(row)
loft(rows[::-1],True,False)
for s in [-1,1]:
    for i in range(4):
        a=.27+i*.39
        sweep([(s*.018,1.661,-.048,.027,.014),
               (s*.097*sin(a),1.654,.105*cos(a),.042,.021),
               (s*.154*sin(a),1.605,.157*cos(a),.047,.023),
               (s*.168*sin(a),1.535,.171*cos(a),.041,.022),
               (s*.161*sin(a)-.018,1.53-(i==0)*.021-.012*i,.184*cos(a),.023,.012),
               (s*.156*sin(a)-.036,1.516-(i==0)*.016-.01*i,.189*cos(a),.001,.001)],
              [0x84432d,0x8a4931,0x763521,0x713d2a][i],10,(s*sin(a),0,cos(a)))
    sweep([(s*.118,1.591,.09,.023,.018),(s*.137,1.516,.099,.034,.029),
           (s*.141,1.436,.088,.026,.021),(s*.145,1.369,.096,.019,.014),
           (s*.131,1.301,.124,.001,.001)],hair,10)
    sweep([(s*.145,1.548,.013,.021,.015),(s*.165,1.493,.009,.022,.016),
           (s*.145,1.407,.057,.003,.003)],shade,10)
    for i in range(3):
        angle=.28+i*.42
        sweep([(s*.154*sin(angle),1.624,.18*cos(angle),.001),
               (s*.162*sin(angle),1.609,.184*cos(angle),.004),
               (s*.168*sin(angle),1.594,.189*cos(angle),.001)],glint,6)
oval(0,1.678,-.025,.044,.012,.05,hair)
oval(0,1.602,-.177,.066,.055,.045,navy)
for s in [-1,1]:
    sweep([(0,1.612,-.19,.015,.021),(s*.054,1.631,-.19,.038,.022),
           (s*.076,1.646,-.19,.022,.019)],blue,9)
joint='Tail'
for i in range(9):
    t=i*tau/9
    sweep([(0,1.608,-.196,.029,.028),(.064*sin(t),1.591+.028*cos(t),-.258,.043,.045),
           (.084*sin(t),1.542,-.268+.044*cos(t),.051,.039),
           (.069*sin(t)+.021,1.429,-.247+.041*cos(t),.041,.038),
           (.097*sin(t)+.051,1.329,-.269+.071*cos(t),.039,.032),
           (.108*sin(t)+.058,1.259-.023*sin(3*t),-.257+.069*cos(t),.026,.016),
           (.077*sin(t)+.039,1.220+.038*cos(3*t),-.200+.048*cos(t),.001,.001)],
           [hair,0x9a5336,shade][i%3],9)
parts('SeniorHair')

joint='Neck'
surface([(0,1.218,0,.066,.059),(0,1.249,0,.05,.055),(0,1.347,0,.048,.055)],skin)
def torso(p):
    t=max(0,min(1,(p[1]-1.006)/.14))
    return {'Back':1-t,'Chest':t}
joint=torso
surface([(0,.808,0,.162,.116),(0,.859,0,.158,.11),(0,.912,0,.132,.092),
         (0,1.021,0,.121,.092),(0,1.102,.004,.14,.11),(0,1.18,.003,.161,.108),
         (0,1.224,0,.144,.085),(0,1.247,0,.085,.068)],navy,24)
surface([(0,1.17,.015,.068,.1),(0,1.237,.011,.091,.089),(0,1.267,0,.069,.077)],0xfff8ee)
for s in [-1,1]:
    # Open-front canvas parka with a turned-up hem and faceted pockets.
    rows=[]
    for y,w,d,tone in [(.785,.184,.142,seam),(.795,.19,.144,olive),(.83,.187,.143,leaf),
          (.837,.185,.142,olive),(.94,.159,.118,olive),(1.004,.153,.125,olive),
          (1.119,.174,.142,olive),(1.203,.191,.119,olive),(1.237,.161,.104,leaf),
          (1.263,.074,.083,olive)]:
        row=[]
        for k in range(21):
            a=.415+k*(pi-.398)/20
            row.append(vertex((s*w*sin(a),y,d*cos(a)),tone if k>0 else seam))
        rows.append(row)
    if s<0:rows.reverse()
    loft(rows,False,False)
    sweep([(s*.068,.793,.131,.006),(s*.064,.94,.114,.005),
           (s*.061,1.004,.12,.005),(s*.071,1.119,.133,.005),
           (s*.076,1.203,.109,.005),(s*.064,1.24,.095,.007)],leaf,7)
    sweep([(s*.089,.901,.122,.013,.004),(s*.119,.907,.096,.014,.006),
           (s*.159,.926,.047,.011,.005)],seam,8)
    sweep([(s*.071,1.246,.082,.014,.012),(s*.057,1.211,.117,.025,.011),
           (s*.057,1.168,.124,.001,.001)],0xfffbeb)
    sweep([(.004*s,1.198,.131,.014,.01),(.039*s,1.188,.139,.027,.014),
           (.054*s,1.180,.136,.018,.011)],blue)
    sweep([(.012*s,1.184,.131,.013,.006),(.017*s,1.149,.138,.016,.009),
           (.035*s,1.108,.132,.014,.005)],0x2d497c)
    sweep([(s*.085,1.24,.079,.017),(s*.1,1.19,.119,.005),
           (s*.092,1.121,.127,.003)],seam,6)
    oval(s*.092,1.111,.131,.006,.014,.006,gold,7,4)
oval(0,1.191,.145,.016,.02,.012,navy)
for i in range(5):
    oval(.011,.866+.057*i,.118,.007,.007,.004,gold,7,4)
# Draped hood, collar lining and brushed seam.
surface([(0,1.058,-.116,.057,.035),(0,1.098,-.117,.126,.054),
         (0,1.185,-.094,.161,.087),(0,1.25,-.072,.192,.1),
         (0,1.273,-.075,.183,.086,leaf),(0,1.254,-.074,.149,.07,pine),
         (0,1.196,-.085,.092,.034,pine)],olive,24)
for s in (-1,1):
    sweep([(s*.13,1.254,-.1,.052,.043),(s*.153,1.246,0,.042,.04),
           (s*.126,1.221,.084,.034,.025),(s*.072,1.161,.135,.016,.01)],
          leaf,9,(0,1,0))
# Accordion pleats and the two-tone woven hem.
joint='Pelvis'
def fold(p,a):
    x,y,z=p
    r=1+(.9-y)*.267*cos(a*18)
    return x*r,y,z*r
surface([(0,.644,0,.202,.158,deep),(0,.656,0,.201,.157,navy),
         (0,.674,0,.197,.153,navy),(0,.68,0,.196,.152,0xa77e57),
         (0,.685,0,.195,.151,navy),(0,.799,0,.169,.128,navy),
         (0,.876,0,.143,.109,deep)],navy,72,fold)
# Leather satchel and its distinctive paw clasp.
joint=torso
sweep([(.196,.853,.109,.018,.009),(.149,1.015,.092,.017,.007),
       (.13,1.126,.123,.017,.009),(.143,1.229,.079,.018,.011),
       (.148,1.269,.011,.016,.012),(.144,1.24,-.121,.018,.012),
       (.167,1.08,-.131,.021,.009),(.205,.846,-.091,.018,.012)],boot)
joint='Bag'
def square(p,a):
    x,y,z=p
    return (.223+(x-.223)*(1+.29*sin(2*a)**2),y,z*(1+.29*sin(2*a)**2))
surface([(.223,.703,0,.045,.079),(.223,.715,0,.051,.093),
         (.223,.875,0,.056,.094,amber),(.223,.894,0,.054,.083,boot)],0x94512c,24,square)
surface([(.223,.785,0,.058,.096),(.223,.795,0,.059,.099),
         (.223,.888,0,.058,.099),(.223,.902,0,.052,.084)],0xefaa65,24,square)
oval(.284,.832,0,.007,.018,.024,boot,8,5)
for i in range(4):
    oval(.284,.86-.008*(abs(i-1.5)),.017*(i-1.5),.005,.009,.006,boot,8,4)
for s,side in [(-1,'R'),(1,'L')]:
    x=s*.103
    joint='Thigh'+side
    surface([(s*.089,.437,.015,.044,.054),(s*.088,.47,.014,.05,.055),
             (s*.086,.509,.012,.054,.059),(s*.08,.711,0,.077,.074),
             (s*.079,.804,0,.075,.071)],skin)
    joint='Shin'+side
    surface([(x,.085,-.008,.033,.038),(x,.127,-.008,.036,.04),
             (x,.223,-.008,.042,.048),(s*.096,.313,-.007,.053,.059),
             (s*.093,.378,.007,.045,.048),(s*.093,.39,.007,.046,.049,navy),
             (s*.093,.402,.007,.046,.049,navy),(s*.093,.405,.007,.044,.046,skin),
             (s*.09,.447,.015,.043,.053,skin),(s*.089,.461,.015,.047,.052,skin)],deep)
    joint='Foot'+side
    surface([(x,.007,.035,.049,.108,black),(x,.025,.035,.055,.114,black),
             (x,.036,.035,.057,.117,boot),(x,.057,.033,.055,.113,boot),
             (x,.071,.029,.05,.107,boot),(x,.082,.006,.046,.077,boot),
             (x,.098,-.007,.044,.059,black),(x,.108,-.01,.042,.049,boot)],boot,20)
    sweep([(x-.046,.063,.067,.006),(x-.026,.081,.072,.011),
           (x,.085,.073,.01),(x+.026,.081,.072,.011),(x+.046,.063,.067,.006)],amber,6)
    joint='Upper'+side
    elbow=(s*.223,.96 if s>0 else 1.013,.047)
    wrist=(.15,.935,.202) if s>0 else (-.30,1.084,.254)
    sweep([(s*.142,1.247,.001,.024),(s*.161,1.227,.002,.063),
           (s*.18,1.18,.008,.077),(s*.194,1.13,.016,.072),
           (s*.211,1.068,.032,.064),(*elbow,.067)],olive,14)
    # Sleeve emblem: a hand-stitched star blossom.
    for i in range(5):
        a=i*tau/5
        oval(.264*s,1.128+.017*sin(a),.026+.017*cos(a),.006,.009,.009,cream,7,4)
    oval(.265*s,1.128,.026,.008,.01,.01,gold,7,4)
    joint='Fore'+side
    start=V(elbow); end=V(wrist)
    sweep([(*(start+(end-start)*t),w) for t,w in
         [(-.2,.027),(-.1,.057),(0,.071),(.24,.074),(.36,.068),(.43,.071),
          (.64,.061),(.74,.062),(.85,.051)]],olive,14,(1,0,0))
    sweep([(*(start+(end-start)*t),w) for t,w in [(.79,.056),(.84,.056),(.98,.049),(1,.045)]],
          seam,14,(1,0,0))
    joint='Hand'+side
    x,y,z=(.106,.94,.24) if s>0 else (-.319,1.094,.299)
    oval(x,y,z,.052,.038,.047,skin)
    joint='Fingers'+side
    for i in range(4):
        oval(x-.029+.013*i,y-.008 if s>0 else y+.026-i*.016,
             z+.026,.022,.011,.022,skin,8,5)
    joint='Hand'+side
    oval(x+.022*s,y+.019,z+.027,.019,.022,.02,skin,9,5)
# The rescued companion rests in the crook of her left arm.
joint='Rabbit'
fur=0xe4a15e
oval(.106,1.006,.216,.082,.089,.074,fur,16,8)
oval(.09,1.005,.252,.06,.079,.049,cream)
oval(.100,1.105,.22,.088,.076,.073,fur,16,9)
oval(.099,1.083,.27,.066,.04,.033,cream)
for s in [-1,1]:
    oval(.104+.041*s,1.008,.288,.018,.031,.021,cream,8,6)
    oval(.098+.039*s,1.111,.284,.009,.011,.009,black,9,6)
    oval(.095+.039*s,1.115,.292,.003,.003,.003,0xffffff,6,4)
    joint='Ears'
    sweep([(.1+.028*s,1.153,.216,.015),(.1+.05*s,1.201,.218,.029,.02),
           (.1+.076*s,1.256,.192,.021,.014),(.1+.081*s,1.269,.185,.006)],fur)
    sweep([(.1+.036*s,1.165,.233,.005),(.1+.05*s,1.201,.235,.014,.006),
           (.1+.073*s,1.244,.212,.006,.005)],blush,8)
    joint='Rabbit'
oval(.099,1.092,.303,.009,.006,.004,0x86442d,8,5)
parts('SeniorFieldUniform')

scene.render.fps=24
scene.frame_end=97
for f in range(1,98,8):
    t=tau*(f-1)/96
    for key,angles in {
        'Head':(.035*sin(2*t),.046*cos(t),.08*sin(t)),
        'Chest':(.014*sin(2*t),0,.014*sin(t)),
        'Tail':(.079*sin(2*t-.72),0,.088*cos(t+.2)),
        'ForeR':(.113*sin(t),0,.038*cos(t)),
        'Ears':(.08*sin(3*t),.047*cos(4*t),0),
        'Bag':(.031*sin(2*t),.014*cos(t),0),
    }.items():
        pb=rig.pose.bones[key]
        pb.rotation_mode='XYZ'
        pb.rotation_euler=angles
        pb.keyframe_insert(data_path="rotation_euler",frame=f)
rig.animation_data.action.name='FieldReady'
scene.frame_set(1)
scene.render.image_settings.file_format='PNG'
scene.render.engine='CYCLES'
scene.cycles.samples=6
scene.cycles.use_denoising=False
scene.render.resolution_x=550
scene.render.resolution_y=688
scene.render.resolution_percentage=100
world=scene.world=bpy.data.worlds.new('Pearl')
world.use_nodes=True
world.node_tree.nodes.get('Background').inputs['Color'].default_value=(.87,.89,.93,1)
world.node_tree.nodes.get('Background').inputs['Strength'].default_value=.68
for p,energy,size in [((-2,-3,4),220,4),((2,1,3),145,3)]:
    bpy.ops.object.light_add(type='AREA',location=p)
    light=bpy.context.object
    light.data.energy=energy
    light.data.size=size
    light.rotation_euler=(V((0,0,1))-light.location).to_track_quat('-Z','Y').to_euler()
bpy.ops.object.camera_add(location=(0,-4,1))
cam=scene.camera=bpy.context.object
cam.data.type='ORTHO'
def frame(angle,close=False):
    target=V((0,0,1.45 if close else .855))
    cam.location=target+V((4*sin(angle),-4*cos(angle),.19))
    cam.rotation_euler=(target-cam.location).to_track_quat('-Z','Y').to_euler()
    cam.data.ortho_scale=.61 if close else 1.83
frame(-.34)
bpy.ops.wm.save_as_mainfile(filepath=str(out/'senior.blend'))
bpy.ops.export_scene.gltf(filepath=str(out/'senior-raw.glb'), export_format='GLB',
    export_animations=True, export_animation_mode='ACTIVE_ACTIONS',
    export_frame_range=True, export_frame_step=4, export_morph_normal=False,
    export_lights=False, export_cameras=False,export_yup=True)
if '--proof' in sys.argv:
    for name,a in [('front',0),('face',-.3),('side',1.57),('back',pi),('turn',.55)]:
        frame(a,name=='face')
        scene.render.filepath=str(out/(name+'.png'))
        bpy.ops.render.render(write_still=True)
