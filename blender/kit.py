"""Shared modelling primitives. Angles in radians, sizes are full extents."""
import bpy
from math import *
from mathutils import Vector, Euler, Matrix, Quaternion
import random

# Named materials: ivory, porcelain, gold, brass, bronze, copper, dark, black,
# steel, silver, rubber, teal, glass, lens, burgundy, wood, amber, glow.
# Accept a material name or bpy material. Rotation rot=(x,y,z) Euler or quaternion.
# All geometry calls return the new object, in the current collection.
# group(name) sets the current collection.
# box(name, loc, size, mat, bevel=0, rot=None)
# ball(name, loc, radii, mat, rot=None, n=32)  radii is number or XYZ tuple
# cyl(name, a, b, r, mat, bevel=0, n=32, r2=None)  r at a, optional r2 at b
# ring(name, loc, r, tube, mat, axis=(0,0,1), n=48)  torus
# pipe(name, points, r, mat, smooth=True, cyclic=False, res=3)  bezier or polyline
# mesh(name, verts, faces, mat, smooth=False, bevel=0)
# material(name, color, metal=0, rough=.4, emission=0, transmission=0) color hex sRGB "#aabbcc" or RGB linear
# light(name, loc, target, power, color, size, kind='AREA') color RGB linear

_palette = {}
_group = None
_templates = {}
_Z = Vector((0, 0, 1))


def group(name):
    global _group
    _group = bpy.data.collections.get(name)
    if _group is None:
        _group = bpy.data.collections.new(name)
        bpy.context.scene.collection.children.link(_group)
    return _group


def link(obj):
    (_group or bpy.context.scene.collection).objects.link(obj)
    return obj


def _rgb(value):
    if isinstance(value, str):
        srgb = bytes.fromhex(value.lstrip("#"))
        return tuple(((c/255 + .055)/1.055)**2.4 if c > 10 else c/3294.6 for c in srgb)
    return tuple(value)


def material(name, color, metal=0, rough=.4, emission=0, transmission=0):
    if name in _palette:
        return _palette[name]
    m = bpy.data.materials.new(name)
    _palette[name] = m
    rgba = (*_rgb(color), 1)
    m.diffuse_color = rgba
    m.metallic = metal
    m.roughness = rough
    m.use_nodes = True
    p = m.node_tree.nodes.get('Principled BSDF')
    for k, v in [('Base Color', rgba), ('Metallic', metal), ('Roughness', rough),
                 ('Emission Color', rgba), ('Emission Strength', emission),
                 ('Transmission Weight', transmission)]:
        p.inputs[k].default_value = v
    return m


def _surface(m, patina):
    # Object-space variations keep the grain the same size on large and small parts.
    tree = m.node_tree
    p = tree.nodes.get('Principled BSDF')
    p.location.x += 120
    tex = tree.nodes.new('ShaderNodeTexCoord')
    tex.location = (-1080, 50)
    for i, scale in enumerate([7.5, 380]):
        noise = tree.nodes.new('ShaderNodeTexNoise')
        noise.location = (-840, 240-430*i)
        noise.inputs['Scale'].default_value = scale
        noise.inputs['Detail'].default_value = 3 if i == 0 else 1.5
        tree.links.new(tex.outputs['Object'], noise.inputs[0])
        if i == 0:
            ramp = tree.nodes.new('ShaderNodeMapRange')
            ramp.location = (-560, 220)
            ramp.inputs['From Min'].default_value = .25
            ramp.inputs['From Max'].default_value = .75
            ramp.inputs['To Min'].default_value = max(.04, m.roughness - .07*patina)
            ramp.inputs['To Max'].default_value = m.roughness + .13*patina
            tree.links.new(noise.outputs['Fac'], ramp.inputs[0])
            tree.links.new(ramp.outputs[0], p.inputs['Roughness'])
        else:
            bump = tree.nodes.new('ShaderNodeBump')
            bump.location = (-540, -200)
            bump.inputs['Distance'].default_value = .0009
            bump.inputs['Strength'].default_value = .21*patina
            tree.links.new(noise.outputs['Fac'], bump.inputs['Height'])
            tree.links.new(bump.outputs[0], p.inputs['Normal'])


def palette():
    for name, color, metal, rough, wear in [
        ('ivory', 'dfd5bb', .32, .255, .65), ('porcelain', 'faf1d8', .12, .19, .35),
        ('gold', 'ffca65', 1, .20, .7), ('brass', 'c3924e', .93, .235, 1),
        ('bronze', '99623e', .89, .29, 1.1), ('copper', 'd57a4a', .95, .225, .85),
        ('dark', '26343b', .8, .275, .9), ('black', '10171d', .5, .21, .8),
        ('steel', '869597', .91, .255, .8), ('silver', 'd5dcd8', .93, .19, .6),
        ('rubber', '11171a', .06, .49, .55), ('teal', '125050', .5, .23, .8),
        ('burgundy', '731f1c', .24, .26, .7), ('wood', '53291c', .02, .38, 1.2),
    ]:
        m = material(name, color, metal, rough)
        _surface(m, wear)
        if name in ('ivory', 'porcelain', 'teal', 'burgundy', 'black', 'wood'):
            m.node_tree.nodes.get('Principled BSDF').inputs['Coat Weight'].default_value = .33
    material('glass', 'd9f9ff', 0, .08, transmission=.97)
    material('lens', '14727c', .42, .10, emission=.18, transmission=.32)
    material('glow', 'ffde9e', 0, .3, emission=7)
    material('amber', 'ff9c37', .28, .16, emission=1.6)


def _mat(m):
    return _palette[m] if isinstance(m, str) else m


def _place(obj, loc, rot):
    obj.location = loc
    if isinstance(rot, Quaternion):
        obj.rotation_mode = 'QUATERNION'
        obj.rotation_quaternion = rot
    elif rot is not None:
        obj.rotation_euler = rot
    return obj


def _bevel(obj, amount):
    if amount:
        mod = obj.modifiers.new("Machined edge", 'BEVEL')
        mod.width = amount
        mod.segments = 3
        mod.harden_normals = True
    return obj


def mesh(name, verts, faces, mat, smooth=False, bevel=0):
    data = bpy.data.meshes.new(name)
    data.from_pydata(verts, [], faces)
    data.materials.append(_mat(mat))
    if smooth:
        data.polygons.foreach_set('use_smooth', [True]*len(faces))
    return _bevel(link(bpy.data.objects.new(name, data)), bevel)


def box(name, loc, size, mat, bevel=0, rot=None):
    x, y, z = (d/2 for d in size)
    vs = [(-x,-y,-z), (x,-y,-z), (x,y,-z), (-x,y,-z),
          (-x,-y,z), (x,-y,z), (x,y,z), (-x,y,z)]
    fs = [(0,3,2,1), (4,5,6,7), (0,1,5,4), (1,2,6,5), (2,3,7,6), (3,0,4,7)]
    return _place(mesh(name, vs, fs, mat, bevel=bevel), loc, rot)


def _copy(name, key):
    return link(bpy.data.objects.new(name, _templates[key]))


def ball(name, loc, radii, mat, rot=None, n=32):
    key = ('ball', n, mat)
    if key not in _templates:
        h = max(n//2, 5)
        vs = [(0,0,-1)]
        for i in range(1,h):
            a = pi*i/h
            vs.extend((sin(a)*cos(t*tau/n), sin(a)*sin(t*tau/n), -cos(a)) for t in range(n))
        vs.append((0,0,1))
        fs = [(0, 1+(i+1)%n, 1+i) for i in range(n)]
        for j in range(h-2):
            k = 1+j*n
            fs.extend((k+i, k+(i+1)%n, k+n+(i+1)%n, k+n+i) for i in range(n))
        k = 1+(h-2)*n
        fs.extend((k+i, k+(i+1)%n, len(vs)-1) for i in range(n))
        obj = mesh(name, vs, fs, mat, smooth=True)
        _templates[key] = obj.data
    else:
        obj = _copy(name, key)
    obj.scale = (radii,)*3 if isinstance(radii, (float,int)) else radii
    return _place(obj, loc, rot)


def cyl(name, a, b, r, mat, bevel=0, n=32, r2=None):
    a, b = Vector(a), Vector(b)
    v = b-a
    h = v.length*.5
    if h == 0:
        raise ValueError(f"Coincident cylinder ends on {name}")
    key = ('cyl', n, round(h,7), r, r2, mat)
    if key not in _templates:
        vs = [(rad*cos(t*tau/n), rad*sin(t*tau/n), z)
              for rad,z in ((r,-h), (r if r2 is None else r2,h)) for t in range(n)]
        fs = [(i,(i+1)%n,n+(i+1)%n,n+i) for i in range(n)]
        if r2 != 0:
            fs.append(tuple(range(n,2*n)))
        fs.append(tuple(reversed(range(n))))
        obj = mesh(name, vs, fs, mat)
        obj.data.polygons.foreach_set('use_smooth',[n>=12]*n+[False]*(len(fs)-n))
        _templates[key] = obj.data
    else:
        obj = _copy(name, key)
    return _bevel(_place(obj,(a+b)/2,_Z.rotation_difference(v.normalized())),bevel)


def ring(name, loc, r, tube, mat, axis=(0,0,1), n=48):
    m = 10 if tube < .025 else 16
    key = ('ring', n, r, tube, mat)
    if key not in _templates:
        vs, fs = [], []
        for i in range(n):
            for j in range(m):
                a, b = tau*i/n, tau*j/m
                d = r + tube*cos(b)
                vs.append((d*cos(a), d*sin(a), tube*sin(b)))
                k, l = i*m, (i+1)%n*m
                fs.append((k+j, l+j, l+(j+1)%m, k+(j+1)%m))
        obj = mesh(name, vs, fs, mat, smooth=True)
        _templates[key] = obj.data
    else:
        obj = _copy(name, key)
    return _place(obj, loc, _Z.rotation_difference(Vector(axis).normalized()))


def pipe(name, points, r, mat, smooth=True, cyclic=False, res=3):
    data = bpy.data.curves.new(name,'CURVE')
    data.dimensions = '3D'
    data.bevel_depth = r
    data.bevel_resolution = res
    data.resolution_u = 10
    data.use_fill_caps = not cyclic
    s = data.splines.new('BEZIER' if smooth else 'POLY')
    if smooth:
        s.bezier_points.add(len(points)-1)
        for p, xyz in zip(s.bezier_points,points):
            p.co = xyz
            p.handle_left_type = p.handle_right_type = 'AUTO'
    else:
        s.points.add(len(points)-1)
        for p, xyz in zip(s.points,points):
            p.co = (*xyz, 1)
    s.use_cyclic_u = cyclic
    data.materials.append(_mat(mat))
    return link(bpy.data.objects.new(name,data))


def light(name, loc, target, power, color, size, kind='AREA'):
    data = bpy.data.lights.new(name, kind)
    data.energy = power
    data.color = _rgb(color)
    if kind == 'AREA':
        data.shape = 'DISK'
        data.size = size
    elif kind in ('POINT', 'SPOT'):
        data.shadow_soft_size = size
    rot = (Vector(target)-Vector(loc)).to_track_quat('-Z', 'Y') if target is not None else None
    return _place(link(bpy.data.objects.new(name, data)),loc,rot)
