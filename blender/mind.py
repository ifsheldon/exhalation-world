"""Pneumatic memory and a suspended lattice of hinged gold leaf."""

from kit import *

Z = Vector((0,0,1))
CORE = Vector((0,0,3.679))


def radial(angle):
    return Vector((cos(angle),sin(angle),0))


def _spinal_column():
    group("Mind | Regulator and cranial bed")
    for z1,z2,r,finish in [
        (2.765,2.915,.306,'bronze'),(2.91,3.00,.342,'dark'),(2.968,3.028,.353,'brass'),
        (3.015,3.076,.312,'black'),(3.075,3.247,.23,'bronze'),(3.225,3.257,.24,'brass'),
        (3.239,3.54,.171,'dark'),(3.441,3.484,.218,'gold')]:
        cyl("Cerebral regulator",Z*z1,Z*z2,r,finish,.007,n=64)
    for z,r in [(2.852,.306),(2.93,.342),(3.043,.314),(3.462,.218)]:
        ring("Gasket",Z*z,r,.01,'gold')
    for i in range(40):
        a = tau*i/40
        p = radial(a)
        q = radial(a+.22)
        m = ('copper','steel','brass','black')[i%4]
        pipe("Pneumatic nerve",[Z*3.024+p*.264,Z*3.158+p*.247,Z*3.315+q*.192,
                                Z*3.493+q*.198],.016,m,res=1)
    # Six lower memory bundles stay seated inside the original outline of the head.
    for i in range(6):
        a = -.22 + i*.716
        p = radial(a)
        o = p*.329
        cyl("Memory | in situ",o+Z*3.01,o+Z*3.358,.12,'bronze',.012,n=32)
        for j in range(16):
            r = radial(j*tau/16)
            v = o + .121*r
            cyl("Tube",v+Z*3.09,v+Z*3.325,.015,'gold' if j%3 else 'dark',n=8)
        for z in (3.058,3.082,3.298,3.313,3.345):
            ring("Reeding",o+Z*z,.129,.009,'brass',n=28)
        ball("Valve housing",o+Z*3.347,(.119,.119,.064),'brass')
        cyl("Port",o+Z*3.384,o+Z*3.416,.047,'dark',.005,n=12)
        pipe("Short feed",[o+Z*3.414,p*.359+Z*3.47,p*.259+Z*3.505,p*.181+Z*3.424],
             .024,'copper')


def _lattice(point, cols, rows, seed, wire, foil, frame):
    """Tessellate a curving bank. Each foil is hinged at one end to the row above."""
    rng = random.Random(seed)
    verts, faces, alloys = [], [], []
    for row in range(rows+1):
        pipe("Wire | hinge",[point(i/(2*cols),row/rows) for i in range(2*cols+1)],
             wire,frame,smooth=False,res=1)
    for col in range(cols+1):
        pipe("Wire | warp",[point(col/cols,i/(2*rows)) for i in range(2*rows+1)],
             wire*.75,'brass',smooth=False,res=0)
    for i in range(cols):
        u = (i+.5)/cols
        for j in range(rows):
            v = (j+1)/rows
            p = point(u,v)
            x = (point((i+1)/cols,v)-point(i/cols,v))*.427
            y = point(u,v-1/rows)-p
            if x.length < .0001:
                continue
            tilt = .18 + .54*(1+sin(11*u+6*v+seed+.5*sin(j))) + rng.uniform(-.23,.23)
            d = Quaternion(x.normalized(),-tilt) @ y*.94
            # Form a creased, chamfered corner on the free edge of each leaf.
            k = len(verts)
            tip = p + d + .042*d.cross(x.normalized())
            verts.extend([p-x,p+x,p+.81*d+x,p+.81*d-x,tip+.73*x,tip-.73*x])
            faces.extend([(k,k+1,k+2,k+3),(k+3,k+2,k+4,k+5)])
            alloys.extend([rng.choices([0,1,2,3],weights=(60,20,16,4))[0]]*2)
    obj = mesh('Leaf array | individual hinged vanes',verts,faces,foil[0])
    for m in foil[1:]:
        obj.data.materials.append(m)
    obj.data.polygons.foreach_set('material_index',alloys)


def _engine(foil):
    group('Mind | Cognition engine')
    # A central groove separates two banks of folded vanes.
    def surface(a,b,s=1):
        twist = a+.16*sin(3*b+2*a)+.057*sin(7*b+4*a)
        radius = (cos(b)**.73)*(1-.071*cos(10*a))*(1+.029*sin(12*b+4*a))
        x = .403*radius*cos(twist)
        cleft = exp(-(x/.059)**2)
        y = .374*radius*sin(twist)*(1-.158*cleft)
        z = .335*sin(b) + (.065-.119*cleft)*max(0,sin(b))
        return CORE + Vector((x,y,z))*s
    ball("Air distributor",CORE,(.207,.201,.261),'bronze',n=48)
    for i in range(10):
        a = tau*i/10
        def field(u,v):
            return surface(a+.061+.507*u,-1.22+v*2.696)
        _lattice(field,10,33,i,.00155,foil,'gold')
        path=[surface(a,-1.39+j*2.94/64) for j in range(65)]
        pipe("Capillary | outer",path,.011,'bronze',False)
        for j in (-1,1):
            pipe("Capillary | rim",[surface(a+j*.034,-1.3+k*2.81/64,1.015)
                                    for k in range(65)],.0043,'gold',False)
        for j in range(8):
            b = (j-3.5)*.303
            p = surface(a,b,1.009)
            v = (p-CORE).normalized()
            cyl("Rotor • seat",p-.013*v,p+.007*v,.021,'bronze',n=16)
            cyl("Rotor • crown",p+.005*v,p+.012*v,.016,'gold',n=12)
            cyl("Rotor • axle",p+.012*v,p+.014*v,.008,'teal',n=8)
        for j in range(5):
            ps = [surface(a+.13*j,-1.3+t*2.58/32,.861) for t in range(33)]
            pipe("Internal duct",ps,.009,'gold' if j%2 else 'bronze',False,res=1)
        # Keep the rear of the lattice clear for the microscope.
        if i in (2, 3):
            continue
        p = surface(a,-.27,1.035)
        v = (p-CORE).normalized()
        root = Z*3.376+radial(a)*.31
        q = p+v*.049-Z*.068
        pipe('Cilia | inlet',[root,root+radial(a)*.09+Z*.013,q,p+v*.026],.014,'copper')
        cyl('Cylinder | gunmetal',p-v*.022,p+v*.028,.033,'dark',.004,n=24)
        cyl('Piston | brass',p+v*.02,p+v*.038,.026,'gold',.002,n=24)
        ring('Packing nut',p+v*.013,.032,.004,'silver',v,24)
    ball("Apical distributor",CORE+Z*.291,(.068,.071,.041),'bronze')
    for s in (-1,1):
        for j in range(3):
            path=[CORE+Vector((s*(.019*j+.008+.012*sin(t*8)),
                               .35*sin(t),(.316+.015*j)*cos(t))) for t in
                  (-2.16+i*.08 for i in range(55))]
            pipe('Commissure | flexor',path,.006,'gold' if j==2 else 'copper',False)
    for k in range(6):
        p = CORE + radial(k*tau/6)*.268
        light('Leaf • scattered light',p,None,.65,(1,.415,.078),.054,'POINT')


# Each lobe's inward-facing window displays a field of flutter valves.
PLACEMENT = [
    ((-1.85,-.16,3.385), -.25),
    ((-1.7,.53,4.135), .63),
    ((-1.04,1.065,4.535), -.43),
    ((.32,.76,4.681), .19),
    ((1.355,.696,4.301), -.51),
    ((1.94,.026,3.635), .44),
]


def _memory(idx, origin, angle, foil):
    # Shared axis for the inner reservoir, reed band and two cast cheek covers.
    group(f"Mind | Memory {idx+1:02d}")
    c = Vector(origin)
    yaw = atan2(-c.y,-c.x)
    yaw += (.25,-.19,.22,.45,.31,-.32)[idx]
    n = radial(yaw)
    u = Z.cross(n)
    axis = Z*cos(angle) + u*sin(angle)
    x = u*cos(angle) - Z*sin(angle)

    def pos(a,b,k=1):
        rr = (.81+.278*cos(1.81*b)-.042*sin(3*b))*k
        return c+axis*(.265*b)+rr*(.153*n*cos(a)+.198*x*sin(a))

    def rim(a,b):
        return pos(a,b,1.045)
    _lattice(lambda i,j: pos((i-.5)*2.62,-.835+1.67*j),18,17,idx+17,.002,foil,'brass')
    cyl('Local reservoir',c-axis*.234,c+axis*.241,.107,'dark',.011)
    for i in range(27):
        a = i*tau/27
        pipe('Pneumatic reed',[pos(a,j*.2,.814) for j in range(-5,6)],
             .012, 'copper' if i%3 else 'gold',False,res=1)
    # Vaulted outer covers are separated by apertures revealing the air tubes.
    for i in range(7):
        a = 1.34+i*.521
        def fluting(t,b):
            return rim(a+.049*sin(b*pi)+t*.425,b)
        vs = [fluting(k/7,j/12) for j in range(-12,13) for k in range(8)]
        fs = [(8*j+i,8*j+i+1,8*j+i+9,8*j+i+8) for j in range(24) for i in range(7)]
        obj = mesh('Memory | fluted shell',vs,fs,'brass' if i%2==0 else 'bronze',True)
        obj.modifiers.new("Casting", 'SOLIDIFY').thickness=.009
        for t in (.05,.95):
            pipe("Shell | chasing",[fluting(t,b/16) for b in range(-16,17)],
                 .004,'gold',False,res=1)
        if i%2==0:
            for j in range(5):
                b = (j-2)*.223
                pipe("Shell | vent",[fluting(.5+(k-3)/10,b-.015*cos(k*pi/3))
                                      for k in range(7)], .007,'black',False,res=1)
    for side in (-1,1):
        for b,t,m in [(.86,.014,"bronze"),(.93,.006,'gold'),(1,.009,'gold')]:
            pipe('End ring',[rim(i*tau/48,b*side) for i in range(48)],t,m,False,True,res=2)
        cap = c+axis*.254*side
        ball("End casting",cap,(.126,.156,.043),'brass',
             Matrix((n,x,axis)).transposed().to_quaternion())
        cyl('Union nut',cap+axis*.022*side,cap+axis*.075*side,.06,'dark',.003,n=12)
        ring("Olive",cap+axis*.055*side,.058,.009,'gold',axis)
        for j in range(2):
            pipe("Guard",[pos(side*(1.31+.109*j),b/20,1.08) for b in range(-19,20)],
                 .009,'brass',False,res=1)
        for k in range(3):
            v = (k-1)*.41
            p = pos(side*1.36,v)
            q = p + side*x*.037
            cyl("Relief port",p,q,.019,'gold',.003,n=12)
            cyl("Ceramic socket",q,q+side*x*.004,.012,'teal',n=16)
    bottom = c-axis*.321
    high = c+axis*.321
    # Two thin suspension wires keep the valve bank from turning.
    for sign in (-1,1):
        base = high+x*sign*.045
        goal = Vector((high.x+sign*.063,high.y,5.192))
        cyl("Silk suspension",base,goal,.0045,'steel',n=8)
        ball("Cable ferrule",base,.012,'gold',n=12)
    cyl('Spreader',high-.054*x,high+.054*x,.012,'gold',n=12)
    return bottom, high


def _umbilical(idx, end):
    # Air never stops flowing. Multiple lines remain connected at each cutaway.
    via = radial(atan2(end.y,end.x))
    side = 1 if end.x > 0 else -1
    p = Vector((side*.277,.122,3.103+(.095*(idx%3))))
    sag = [.364,.17,.136,.049,.293,.389][idx]
    for j in range(4):
        y = Vector((0,(j-1.5)*.039,0))
        d = end + y*.68
        low = min(3.245,end.z)-sag-j*.036
        span = (abs(end.x)+abs(end.y))*.5
        path = [p+y, p+via*.217+y+Z*.035,
                Vector((side*min(.74,span),end.y*.38,low))+y,
                Vector((end.x*.84,end.y*.86,low-.073))+y,
                d-via*.037-Z*.15,d]
        if idx in (2,3):
            path[2] = Vector((side*.49,.568,3.162-j*.046))+y
            path[3] = Vector((side*max(abs(end.x)*.83,.476),end.y+.105,3.429-j*.088))+y
        r = (.016,.019,.012,.009)[j]
        pipe('Extended air line',path,r,('copper','black','brass','burgundy')[j])
        for k in (1,4):
            v = (path[k+1]-path[k-1]).normalized()
            cyl("Line ferrule",path[k]-.029*v,path[k]+.029*v,r+.005,'brass',.002,n=12)


def _gantry(tops):
    group("Rig | Suspension frame")
    h = 5.192
    for y in (-.31,1.41):
        for z,r,m in [(h,.029,'brass'),(h+.083,.014,'bronze')]:
            cyl("Scaffold",(-2.155,y,z),(2.155,y,z),r,m)
    for s in (-1,1):
        x = 2.118*s
        for z in (h,h+.083):
            cyl("Scaffold",(x,-.32,z),(x,1.824,z),.023,'brass')
        cyl("Gantry column",(x,1.75,-2.44),(x,1.75,h+.146),.054,'dark',.009)
        for z in (-2.441,-2.315,-2.28,1.096,2.313,4.52,4.58,h-.032,h+.057):
            cyl("Column | collar",(x,1.75,z),(x,1.75,z+.045),
                .093 if z>0 else .144,'brass',.009)
        for v in [Vector((-s*.58,-.34,0)),Vector((0,-.94,0))]:
            pt = Vector((x,1.75,h))
            pipe("Knee brace",[pt-Z*.82,pt-Z*.37+v*.18,pt-Z*.094+v*.58,pt+v],.023,'bronze')
        ball("Column capital",(x,1.75,h+.15),.081,'gold')
        for y in (-.31,1.41):
            cyl("Binder",(x,y,h-.031),(x,y,h+.12),.049,"bronze",.008)
    for p in tops:
        x,y=p.x,p.y
        cyl("Slider",(x,-.34,h),(x,1.435,h),.016,'dark')
        for dy in (-.31,1.41,y):
            box("Slide block",(x,dy,h),(.097,.103,.079),'brass',.012)
        cyl("Cable drum",(x-.086,y,h),(x+.086,y,h),.025,'bronze',.004)
        for s in (-1,1):
            ring("Sheave",(x+s*.076,y,h),.027,.006,'gold',(1,0,0),24)


def build():
    _spinal_column()
    foil = [material('Leaf | high carat','#ffca48',.94,.204,.12),
            material('Leaf | annealed','#db8721',.94,.226,.08),
            material('Leaf | pale','#fff09a',.92,.18,.15),
            material('Leaf | caustic','#ffcd52',.77,.14,1.72)]
    _engine(foil)
    tops, ports = [], []
    for idx,(origin,angle) in enumerate(PLACEMENT):
        end,top = _memory(idx,origin,angle,foil)
        _umbilical(idx,end)
        tops.append(top)
        ports.append(end)
    group("Mind | Interconnecting air lines")
    for i,(p,q) in enumerate(zip(ports,ports[1:])):
        if i==2:
            continue
        drop = .26 if i in (0,4) else .127
        for j in range(2):
            offset = Vector((0,.125+j*.038,-drop-j*.105))
            pipe("Memory | crossover",
                 [p,p+offset,p.lerp(q,.5)+offset*1.53,q+offset,q],
                 .009 if j else .012,'bronze' if j else 'teal')
    _gantry(tops)
