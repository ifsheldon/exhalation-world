"""The detachable cranial plates and the restrained porcelain face."""
from kit import *


def _patch(name, point, w, h, mat, thickness=.01, edge=.003):
    vs = [point(i/w, j/h) for j in range(h+1) for i in range(w+1)]
    indices = (j*(w+1)+i for j in range(h) for i in range(w))
    fs = [(k,k+1,k+w+2,k+w+1) for k in indices]
    obj = mesh(name,vs,fs,mat,smooth=True)
    solid = obj.modifiers.new("Spun shell", 'SOLIDIFY')
    solid.thickness = thickness
    bevel = obj.modifiers.new("Polished return", 'BEVEL')
    bevel.width = edge
    bevel.segments = 3
    return obj


def _mask(a, v, proud=0):
    # Map a continuous cheek, bridge, lip and jaw onto the split cranial shell.
    u = abs(a)
    bottom = 2.635 + .27*(1-cos(a))**1.4
    top = 3.442 - .14*(1-cos(a)) - .045*exp(-(a/.21)**2)
    z = bottom*(1-v) + top*v
    def bump(t, w):
        return exp(-((z-t)/w)**2)
    w = .49 - .17*exp(-((v+.04)/.31)**2) - .088*exp(-(v/.09)**2)
    x = w*sin(a)
    depth = .455 + .027*bump(2.706,.088) + .015*bump(2.845,.09) - .016*bump(2.76,.04)
    relief = (
        .087*bump(3.079,.15)*exp(-(a/.138)**2)
        + .080*bump(2.967,.057)*exp(-(a/.175)**2)
        + .038*bump(2.95,.032)*exp(-((u-.145)/.081)**2)
        + .023*bump(2.83,.067)*exp(-(a/.34)**2)
        + .034*bump(2.99,.082)*exp(-((u-.65)/.34)**2)
        + .036*bump(3.318,.062)*exp(-((u-.43)/.41)**2)
        - .028*bump(3.166,.12)*exp(-((u-.46)/.30)**2)
        - .043*bump(2.86,.106)*exp(-((u-.83)/.3)**2))
    y = -.015 - depth*cos(a) - relief
    return Vector((x+proud*sin(a),y-proud*cos(a),z))


def _tailor(s):
    def seam(name, av, r, mat, h=.001):
        pipe(name, [_mask(s*a,v,h) for a,v in av], r, mat, res=2)

    seam('Cheek | cut', [(.386,.219),(.582,.224),(.89,.326),(1.10,.438),
                        (1.29,.47),(1.55,.47)],.009,'dark')
    seam('Cheek | gold wire',[(.492,.204),(.61,.207),(.899,.307),(1.115,.424)],
         .004,'gold',.002)
    seam('Lower jaw joint',[(.556,.00),(.52,.072),(.479,.134),(.386,.219)],.006,'bronze')
    seam('Temple | cut',[(.70,1),(.85,.923),(.93,.824),(.934,.706),(.918,.584),
                         (.991,.51),(1.16,.462)],.008,'bronze')
    for i in range(5):
        a = 1.052+i*.067
        seam('Radiator',[(a-.017,.606),(a,.712),(a-.074,.826)],.011,'dark')
        seam('Radiator fin',[(a+.011,.622),(a+.021,.712),(a-.05,.82)],.005,'gold')
    for a,v in [(.524,.26),(.846,.38),(1.012,.442),(.846,.855),(.68,.957),(.642,.128)]:
        xyz = _mask(s*a,v,.003)
        axis = Vector((s*sin(a),-cos(a),0))
        cyl("Flush pin",xyz-axis*.008,xyz+axis*.005,.014,'brass',.002,n=16)
        cyl("Socket",xyz+axis*.005,xyz+axis*.0055,.006,'dark',n=6)
    # The tiny lip joint follows the curvature of the front plate.
    seam('Labial joint',[(0,.213),(.081,.218),(.199,.215),(.32,.212),(.39,.218)],.0075,'black')
    seam('Labial bevel',[(0,.201),(.084,.206),(.202,.204),(.308,.203)],.004,'gold')
    seam('Nasal port',[(.058,.378),(.102,.379),(.141,.39)],.007,'bronze')


def _eye(s):
    x,z = s*.205,3.165
    front = (0,-1,0)
    def spindle(name,y1,y2,r,mat,b=.003,n=64):
        cyl(name,(x,y1,z),(x,y2,z),r,mat,b,n=n)
    # Set the ocular housings into the curved mask.
    ball('Orbit',(x,-.345,z),(.179,.119,.175),'dark',n=48)
    spindle("Ocular flange",-.347,-.435,.156,"bronze",.008)
    spindle("Ebonite seat",-.431,-.465,.145,"black",.007)
    for r,t,y,m in [(.146,.009,-.444,'brass'), (.122,.012,-.465,'gold'),
                    (.103,.005,-.477,'silver'), (.091,.004,-.48,'bronze')]:
        ring("Objective | milled rim",(x,y,z),r,t,m,front,64)
    spindle('Obsidian iris',-.445,-.476,.104,'black')
    iris = material('Iris • beryl', '#4ae5d6', .57, .19, emission=.69)
    for k in range(36):
        a = k*tau/36
        p = (x+cos(a)*.078,-.479,z+sin(a)*.078)
        q = (x+cos(a+.126)*.046,-.48,z+sin(a+.126)*.046)
        cyl('Iris ray',p,q,.0036,iris if k%3 else 'gold',n=8)
        if k%3 == 0:
            ball('Bezel stud',(x+.136*sin(a),-.466,z+.136*cos(a)),.0054,'silver',n=12)
    ring("Iris • limbus",(x,-.48,z),.079,.004,iris,front)
    ball('Quartz cornea',(x,-.477,z),(.094,.029,.094),'glass',n=48)
    spindle('Pupil',-.478,-.483,.046,'black')
    arc = [(x+.169*cos(k*pi/28),-.403+.051*s*cos(k*pi/28),z+.17*sin(k*pi/28)) for k in range(29)]
    pipe('Supraorbital rim',arc,.012,'brass',False)


def _brace(s):
    # A double-flanged split collar captures the face by its ears.
    axis=(s,0,0)
    center=Vector((0,-.008,3.027))
    def p(t):
        return center + Vector((s*t,0,0))
    for a,b,r,m in [(.36,.487,.177,'black'),(.474,.514,.165,'brass'),
                    (.511,.558,.145,'dark'),(.552,.572,.132,'gold'),
                    (.571,.588,.102,'teal'),(.586,.606,.067,'bronze'),
                    (.602,.644,.039,'steel')]:
        cyl('Temporal clamp', p(a),p(b),r,m,.006,n=48)
    for a,r,m in [(.527,.14,'bronze'),(.547,.14,'gold'),(.589,.083,'brass')]:
        ring('Pivot ring',p(a),r,.006,m,axis)
    for k in range(12):
        a = tau*k/12
        v = Vector((0,.115*cos(a),.115*sin(a)))
        cyl('Recessed bolt',p(.569)+v,p(.578)+v,.009,'dark',n=6)
    cyl('Clamp key',p(.633),p(.659),.048,'gold',.003,n=8)
    rail = [(s*.534,-.004,3.026),(s*.549,.305,2.96),
            (s*.478,.532,2.82),(s*.405,.62,2.37),(s*.405,.62,.98)]
    pipe("Chair | cranial brace",rail,.049,"dark")
    pipe("Chair | edge line",[(x+s*.047,y,z) for x,y,z in rail],.011,"brass")
    for z in (2.03,2.239,2.308):
        cyl("Chair | brace clamp",(s*.405,.62,z),(s*.405,.62,z+.049),.068,"brass",.007)
    cyl("Bracket | tie",(s*.405,.62,1.38),(0,.62,1.38),.06,"dark",.008)


def _plates():
    group('Anatomist | Three removed plates')
    # Two side covers lie on the velvet. The rounded top/rear shell stands on its rim.
    velvet = material('Velvet | oxblood','#491c20',rough=.85)
    box('Parts cloth',(2.26,-1.443,.953),(1.23,1.2,.026),velvet,.012,rot=(0,0,-.025))
    for i in (0,1):
        def side(u,v):
            a = -u*tau
            t = .0002 + v
            return (2.123+.244*i+.432*cos(a)*t,
                    -1.729-.075*i+.211*sin(a)*t,
                    .976+.064*i+.066*(1-t**2)-.041*i*cos(a)*t)
        _patch('Temporal cover',side,56,12,'ivory',.01)
        for v in (.926,1):
            pipe('Inlaid piping',[side(i/60,v) for i in range(60)],.006,'brass',False,True)
    def crown(u,v):
        a = (u-.5)*pi
        b = v*2.09
        return (2.28+.49*sin(a),-1.035-.456*cos(a)*cos(b),.976+.51*cos(a)*sin(b))
    _patch('Crown | cranial cover',crown,64,36,'ivory',.016)
    for v in (0,.043,.932,1):
        pipe('Crown | return',[crown(i/72,v) for i in range(73)],.008,'brass',False)
    for u in (.262,.738):
        pipe('Crown | bead',[crown(u,i/30) for i in range(31)],.006,'bronze',False)
        for v in (.107,.877):
            ball('Rivet',crown(u,v),.015,'gold',n=16)


def build():
    group("Anatomist | Visage")
    _patch("Visage | titanium",lambda u,v: _mask((u-.5)*3.14,v),168,104,'ivory',.027,.004)
    for v in (0,1):
        pipe("Visage | rolled edge",[_mask((i/96-.5)*pi,v) for i in range(97)],.013,'brass',False)
    for s in (-1,1):
        _eye(s)
        _tailor(s)
        _brace(s)
        pipe("Cut rim",[_mask(s*pi/2,i/36) for i in range(37)],.013,'brass',False)
    for j in (0,1):
        pipe("Brow | diadem",[_mask((i/64-.5)*1.43,.973-j*.022,.002) for i in range(65)],
             .0047 if j==0 else .0023, 'gold' if j==0 else 'bronze',False)
    ball("Brow | bezel",_mask(0,.91,.003),(.035,.021,.046),'gold')
    ball("Brow | cabochon",_mask(0,.91,.013),(.023,.017,.033),'teal')
    _plates()
