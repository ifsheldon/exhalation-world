"""Porcelain pressure suit, chair, and paired mechanical input consoles."""

from math import cos, pi, sin, sqrt, tau

from mathutils import Vector

from kit import ball, box, cyl, group, mesh, pipe, ring


def _basis(a, b, across=(1, 0, 0)):
    axis = (Vector(b) - Vector(a)).normalized()
    depth = axis.cross(Vector(across)).normalized()
    return depth.cross(axis), depth


def _loft(name, a, b, sections, material, *, across=(1, 0, 0), sides=40):
    """Sections are axial fraction, half width, half depth and optional offset."""
    u, v = _basis(a, b, across)
    vertices = []
    faces = []
    for i, (t, w, d, *offset) in enumerate(sections):
        center = Vector(a).lerp(Vector(b), t)
        if offset:
            center += v * offset[0]
        for j in range(sides):
            angle = tau * j / sides
            vertices.append(center + w * cos(angle) * u + d * sin(angle) * v)
            if i:
                j0 = (i - 1) * sides + j
                j1 = (i - 1) * sides + (j + 1) % sides
                faces.append((j0, j1, j1 + sides, j0 + sides))
    faces.append(tuple(reversed(range(sides))))
    faces.append(tuple(range(len(vertices) - sides, len(vertices))))
    shell = mesh(name, vertices, faces, material, smooth=True)
    for cap in shell.data.polygons[-2:]:
        cap.use_smooth = False
    return shell


def _armour(name, a, b, upper, lower, material, aspect=1.0, across=(1, 0, 0)):
    sections = []
    for fraction, factor in (
        (0, .8), (.025, .94), (.06, 1), (.18, 1.04), (.34, 1.05),
        (.62, 1), (.88, .98), (.96, .94), (1, .84),
    ):
        r = factor * ((1 - fraction) * upper + fraction * lower)
        sections.append((fraction, r, r * aspect))
    return _loft(name, a, b, sections, material, across=across, sides=28)


def _hinge(center, direction, radius, *, large=False):
    c = Vector(center)
    axis = Vector(direction).normalized()

    def point(distance):
        return c + axis * (distance * radius)

    cyl('Swivel bearing', point(-.77), point(.85), radius, 'dark', .07 * radius)
    cyl('Swivel housing', point(.7), point(.9), .94 * radius, 'brass', .06 * radius)
    cyl('Swivel flange', point(.88), point(.98), .78 * radius, 'bronze', .035 * radius)
    ring('Swivel piping', point(.98), .63 * radius, .039 * radius, 'gold', axis, n=32)
    cyl('Bearing cap', point(.974), point(1.03), .53 * radius, 'teal', .026 * radius)
    cyl('Hinge pin', point(1.01), point(1.09), .22 * radius, 'gold', .03 * radius, n=12)
    if large:
        u, v = _basis(c, c + axis, (0, 1, 0))
        for i in range(8):
            t = tau * i / 8
            rib = radius * .715 * (u * cos(t) + v * sin(t))
            cyl('Keeper bolt', point(.975) + rib, point(1.018) + rib,
                radius * .045, 'silver', n=8)


def _column():
    group('Anatomist | Vertebrae and trachea')
    cyl('Column', (0, 0, -.27), (0, 0, 2.86), .222, 'dark')
    for i in range(8):
        z = .05 + i * .094
        r = .325 - .05 * sin(i * pi / 8)
        cyl('Lumbar damper', (0, 0, z), (0, 0, z + .063), r,
            'bronze' if i % 2 else 'steel', .016)
    for i in range(14):
        t = tau * i / 14
        x, y = .338 * cos(t), .328 * sin(t)
        pipe('Lumbar flexor', [(1.2*x, y, .01), (x, y, .37), (1.18*x, y, .85)],
             .025, 'brass' if i % 2 else 'copper')
    for z, r in ((2.36, .41), (2.415, .37), (2.464, .301), (2.805, .244)):
        cyl('Neck seal', (0, 0, z), (0, 0, z + .05), r, 'dark', .012)
        ring('Neck gasket', (0, 0, z + .045), r - .01, .014, 'brass')
    for i in range(22):
        t = tau * i / 22
        x, y = .236 * cos(t), .236 * sin(t)
        cyl('Neck piston', (x, y, 2.47), (.96*x, .96*y, 2.827),
            .017 if i % 2 else .022, 'silver' if i % 2 else 'gold', n=14)
    ring('Neck ferrule', (0, 0, 2.598), .247, .014, 'bronze')


def _chest():
    group('Anatomist | Thorax and air supply')
    contour = [
        (.525, .39, .32), (.565, .47, .35), (.72, .495, .371),
        (1.03, .535, .378), (1.32, .625, .429), (1.55, .705, .474),
        (1.86, .789, .49), (2.03, .807, .468), (2.13, .789, .435),
        (2.204, .727, .407), (2.274, .623, .385), (2.37, .394, .325),
        (2.385, .346, .308),
    ]
    _loft('Thoracic bell', (0, 0, 0), (0, 0, 1), contour, 'ivory', sides=64)

    def section(z):
        for (a, w0, d0), (b, w1, d1) in zip(contour, contour[1:]):
            if a <= z <= b:
                t = (z-a)/(b-a)
                return w0 + (w1-w0)*t, d0 + (d1-d0)*t
        raise ValueError(f'No thoracic cross section at {z}')

    def on_breastplate(x, z):
        w, d = section(z)
        return x, -d*sqrt(1-(x/w)**2), z

    for z in (.605, .69, .764):
        w, d = section(z)
        pipe('Rolled abdominal seam', [
            (w*cos(tau*i/24), d*sin(tau*i/24), z) for i in range(24)
        ], .014, 'brass', cyclic=True)

    for s in (-1, 1):
        def side(points):
            return [(x*s, y, z) for x, y, z in points]

        for path, r, finish in [
            ([(0, 2.022), (.157, 1.983), (.285, 1.98), (.41, 2.008),
              (.532, 2.065), (.605, 2.115), (.66, 2.172), (.685, 2.205)], .018, 'bronze'),
            ([(0, 1.966), (.185, 1.934), (.298, 1.934), (.413, 1.968),
              (.57, 2.032)], .008, 'gold'),
            ([(.157, 1.59), (.091, 1.477), (.102, 1.292), (.19, 1.115), (.325, 1.052),
              (.435, 1.083), (.523, 1.17), (.602, 1.318), (.655, 1.447)], .014, 'brass'),
            ([(0, .977), (.218, 1.027), (.393, 1.038), (.471, 1.059),
              (.51, 1.09)], .009, 'bronze'),
        ]:
            inlay = [on_breastplate(s*x, z) for x, z in path]
            pipe('Chased breastplate inlay', inlay, r, finish)
            ball('Gilt terminal', inlay[-1], .019, 'gold', n=16)
        for i in range(4):
            z = 1.48 + i * .11
            arc = []
            for t in (-.76, -.56, -.28, 0, .28, .55):
                height = z + .055*sin(2*t)
                w, d = section(height)
                arc.append((w*cos(t), d*sin(t), height))
            pipe('Side vent', side(arc), .027, 'dark')
            pipe('Vent rim', side([(x, y, height + .02) for x, y, height in arc]),
                 .011, 'brass')
        for dx in (.0, .065):
            pipe('Elevator tendon', side([
                (.171 + dx, -.095, 2.72), (.26 + dx, -.12, 2.51),
                (.486 + dx, -.138, 2.35), (.693 + dx, -.1, 2.218),
            ]), .036 if dx else .047, 'bronze' if dx else 'steel')

        socket = Vector((s*.283, -.405, 1.625))
        normal = Vector((s*.18, -.94, -.31)).normalized()
        for start, stop, radius, finish in (
            (-.124, .036, .195, 'dark'), (.013, .07, .18, 'brass'),
            (.061, .084, .155, 'teal'), (.076, .12, .127, 'bronze'),
            (.115, .165, .107, 'silver'), (.16, .197, .115, 'gold'),
        ):
            cyl('Bronchial inlet', socket + normal*start, socket + normal*stop,
                radius, finish, .009)
        route = [socket + normal*.18, socket + normal*.231, *side([
            (.346, -.703, 1.351), (.355, -.578, 1.056), (.341, -.547, .721),
            (.32, -.73, .52),
        ])]
        pipe('Bronchial hose', route, .078, 'rubber')
        for j, anchor in enumerate((1, 2, 3, 4)):
            axis = Vector(route[anchor + 1]) - Vector(route[anchor - 1])
            ring('Hose keeper', route[anchor], .078, .009,
                 'brass' if j in (0, 3) else 'steel', axis, n=24)
        cyl('Manifold connector', (s*.32, -.69, .52), (s*.32, -.805, .52),
            .095, 'brass', .01, n=16)

    for r, depth, finish in ((.13, -.49, 'bronze'), (.106, -.51, 'gold'),
                              (.077, -.522, 'teal'), (.029, -.536, 'silver')):
        cyl('Gorget clasp', (0, depth+.058, 1.988), (0, depth, 1.988), r, finish, .009)


def _arm(s):
    group('Anatomist | ' + ('Left' if s == 1 else 'Right') + ' arm')
    shoulder = Vector((s*.975, .0, 2.102))
    elbow = Vector((s*1.234, -.242, 1.058))
    wrist = Vector((s*1.053, -1.233, 1.35))

    cyl('Shoulder axle', (s*.623, 0, 2.085), shoulder, .191, 'steel', .021)
    for i in range(3):
        ring('Shoulder bellows', (s*(.758 + i*.057), 0, 2.085),
             .214, .026, 'bronze', (1, 0, 0))
    ball('Shoulder socket', shoulder, (.285, .317, .318), 'ivory')
    _hinge(shoulder, (s, -.16, .026), .294, large=True)
    for offset in (-.095, -.058):
        # Gilt piping follows the porcelain sphere on its medial side.
        radius = .319 * (1 - (offset/.285)**2)**.5
        ring('Pauldron binding', shoulder + Vector((s*offset, 0, 0)),
             radius, .009, 'brass', (1, 0, 0))

    cyl('Humeral piston', shoulder, elbow, .144, 'steel')
    upper_axis = elbow - shoulder
    _armour('Humeral mantle', shoulder.lerp(elbow, .214), shoulder.lerp(elbow, .764),
            .218, .172, 'ivory', 1.06)
    for t, r, thickness, finish in ((.253,.222,.022,'brass'), (.293,.222,.009,'bronze'),
                                    (.704,.178,.012,'gold'), (.773,.165,.028,'bronze')):
        ring('Upper arm seam', shoulder.lerp(elbow, t), r, thickness, finish, upper_axis)
    u, v = _basis(shoulder, elbow)
    for angle in (-.8, .37, .73):
        offset = s*u*cos(angle) + v*sin(angle)
        a = shoulder.lerp(elbow, .252) + .216*offset
        b = shoulder.lerp(elbow, .818) + .158*offset
        cyl('Triceps strut', a, b, .022, 'silver', n=16)
        cyl('Triceps ferrule', a, a.lerp(b, .55), .034, 'brass', .008, n=16)

    _hinge(elbow, (s, -.16, -.042), .201, large=True)
    axis = wrist - elbow
    u, v = _basis(elbow, wrist)
    cyl('Radial piston', elbow, wrist, .105, 'dark')
    for i in range(10):
        angle = tau*i/10
        offset = u*cos(angle) + v*sin(angle)
        a = elbow.lerp(wrist, .115) + .121*offset
        b = elbow.lerp(wrist, .932) + .095*offset
        cyl('Radial flexor', a, b, .015, 'gold' if i % 2 else 'silver', n=14)
    _armour('Porcelain vambrace', elbow.lerp(wrist, .177), elbow.lerp(wrist, .777),
            .194, .131, 'ivory', .96)
    for t, r, gauge, finish in (
        (.192, .174, .023, 'bronze'), (.236, .193, .012, 'brass'),
        (.268, .193, .005, 'gold'), (.694, .138, .007, 'brass'),
        (.738, .133, .011, 'gold'), (.776, .127, .012, 'bronze'),
    ):
        ring('Vambrace seam', elbow.lerp(wrist, t), r, gauge, finish, axis, n=36)

    for angle in (.56, 1.56, 2.56):
        offset = s*u*cos(angle) + v*sin(angle)
        guide = [elbow.lerp(wrist, t) + r*offset for t, r in
                 ((.23, .189), (.33, .181), (.452, .165), (.657, .136), (.756, .118))]
        pipe('Vambrace flute', guide, .017, 'bronze')
        for index in (1, 3):
            ball('Vambrace rivet', guide[index] + .014*offset, .014, 'gold', n=12)
    for t, span, radius, finish in ((.826, .092, .13, 'bronze'), (.837, .057, .135, 'teal'),
                                    (.893, .022, .132, 'gold'), (.936, .028, .113, 'silver')):
        cyl('Wrist cuff', elbow.lerp(wrist, t), elbow.lerp(wrist, t+span),
            radius, finish, .006)
    ball('Carpal joint', wrist, .112, 'dark')
    _hinge(wrist, (s, 0, 0), .108)


def _digit(points, radius, s, thumb=False):
    """Three phalanges with alternating porcelain shells and exposed journal pins."""
    points = [Vector(p) for p in points]
    hinge_axis = Vector((s, 0, 0)) if not thumb else Vector((s*.26, -.2, .944)).normalized()
    for j, (a, b) in enumerate(zip(points, points[1:])):
        r = radius * (1 - .096*j)
        ball('Digital joint', a, r*1.04, 'dark', n=16)
        cyl('Knuckle axle', a - hinge_axis*r, a + hinge_axis*r, r*.684,
            'brass', r*.077, n=16)
        cyl('Knuckle screw', a + hinge_axis*r*.94, a + hinge_axis*r*1.12,
            r*.374, 'silver', n=10)
        distal = j == len(points) - 2
        _armour('Phalanx', a.lerp(b, .16), a.lerp(b, .955 if distal else .85),
                r*.94, r*.83, 'porcelain', .965, hinge_axis)
        ring('Phalanx bezel', a.lerp(b, .27), r*.93, r*.093, 'gold', b-a, n=18)
        if distal:
            ball('Finger pad', b, r*.72, 'rubber', n=16)
        else:
            cyl('Extension cable', a, b, r*.42, 'silver', n=12)


def _hand(s):
    group('Anatomist | ' + ('Left' if s == 1 else 'Right') + ' hand')
    wrist = Vector((s*1.053, -1.233, 1.35))
    knuckles = Vector((s*1.058, -1.565, 1.418))
    _loft('Metacarpal bed', wrist, knuckles, [
        (.04, .098, .074), (.23, .143, .086), (.56, .178, .09),
        (.8, .19, .075), (.948, .172, .051),
    ], 'dark', sides=28)
    dorsal = [
        (.096, .101, .044, .058), (.16, .127, .052, .058),
        (.42, .165, .055, .058), (.67, .185, .051, .052),
        (.824, .184, .045, .042), (.902, .158, .024, .037),
    ]
    _loft('Dorsal carapace', wrist, knuckles, dorsal, 'ivory')
    u, v = _basis(wrist, knuckles)

    def tendon(x_fraction):
        y_fraction = sqrt(1-x_fraction*x_fraction)
        return [
            wrist.lerp(knuckles, t) + u*(w*x_fraction) + v*(offset+d*y_fraction)
            for t, w, d, offset in dorsal
        ]

    for j in (-1, 1):
        pipe('Hand piping', tendon(j), .009, 'brass')
    for i in range(4):
        dx = (i-1.5)*.1
        x = s*(1.062 + dx)
        y = (-1.542, -1.57, -1.548, -1.505)[i]
        z = (1.427, 1.438, 1.423, 1.399)[i]
        reach = (.283, .293, .275, .242)[i]
        pressure = ((.02, 0, .03, .044) if s > 0 else (0, .035, .014, .028))[i]
        height = 1.208 + pressure
        root = (x, y, z)
        guide = tendon(s*dx/.19)
        pipe('Finger extensor', guide + [(x, y, z+.03)], .007, 'brass')
        ball('Tendon anchor', guide[1], .012, 'gold', n=12)
        points = [
            root, (x + dx*s*.062, y-reach*.554, z+.012+pressure*.54),
            (x + dx*s*.117, y-reach*.91, height+.131),
            (x + dx*s*.136, y-reach, height+.024),
        ]
        _digit(points, (.046, .047, .044, .04)[i], s)
        _key((points[-1][0], y-reach, height), i)
    thumb = [(s*.931, -1.312, 1.351), (s*.829, -1.398, 1.308),
             (s*.778, -1.516, 1.288), (s*.788, -1.608, 1.227)]
    _digit(thumb, .063, s, thumb=True)


def _key(contact, index):
    x, y, z = contact
    pivot = (x, -1.421, 1.144)
    lever = (x, y, z-.051)
    cyl('Manipulator rocker', pivot, lever, .021, 'brass', .003, n=16)
    cyl('Key post', lever, (x, y, z-.012), .026, 'steel', .003, n=16)
    cyl('Tactile bezel', (x, y, z-.022), contact, .048, 'gold', .005, n=24)
    cyl('Key inlay', (x, y, z-.01), (x, y, z+.004), .039,
        'teal' if index < 3 else 'burgundy', .003, n=24)
    box('Lever recess', (x, -1.703, 1.097), (.052, .388, .008), 'black', .004)


def _dial(x, y, phase):
    for height, radius, finish in ((1.116, .123, 'brass'), (1.128, .115, 'dark'),
                                   (1.136, .106, 'ivory')):
        cyl('Travel meter', (x, y, 1.085), (x, y, height), radius, finish, .006, n=48)
    for j in range(25):
        angle = 1.5*pi*(j/24 - .5)
        major = j % 4 == 0
        radius = .082 if major else .089
        box('Travel graduation', (x-radius*sin(angle), y+radius*cos(angle), 1.137),
            (.006 if major else .003, .029 if major else .015, .002),
            'bronze' if major else 'dark', rot=(0, 0, angle))
    cyl('Meter hand', (x, y, 1.14), (x+.077*cos(phase), y+.077*sin(phase), 1.14),
        .004, 'burgundy', n=10)
    cyl('Meter jewel', (x, y, 1.135), (x, y, 1.147), .014, 'brass', .004)
    ring('Meter rim', (x, y, 1.136), .108, .008, 'gold')


def _station(s):
    group('Anatomist | ' + ('Left' if s == 1 else 'Right') + ' control')
    x, y = s*1.09, -1.555
    for width, depth, z, height, finish, radius in (
        (.895, .898, .963, .046, 'bronze', .018),
        (.881, .876, .988, .027, 'gold', .009),
        (.863, .857, 1.038, .107, 'teal', .035),
        (.829, .822, 1.083, .028, 'brass', .012),
        (.796, .786, 1.092, .012, 'dark', .005),
    ):
        box('Control plinth', (x, y, z), (width, depth, height), finish, radius)
    for i in (-1, 1):
        for j in (-1, 1):
            u, v = x+i*.367, y+j*.361
            cyl('Plinth screw', (u, v, 1.094), (u, v, 1.104), .016, 'gold', .002)
            box('Drive slot', (u, v, 1.104), (.023, .003, .003), 'bronze', rot=(0, 0, i*j))
    cyl('Rocker axle', (s*.824, -1.421, 1.144), (s*1.288, -1.421, 1.144),
        .023, 'silver', .004)
    for end in (.848, 1.274):
        box('Pivot block', (s*end, -1.421, 1.125), (.047, .093, .085), 'bronze', .019)
    for radius, z, h, finish in ((.095, 1.09, .047, 'bronze'),
                                  (.068, 1.12, .052, 'silver'),
                                  (.082, 1.153, .039, 'brass'),
                                  (.061, 1.182, .011, 'teal')):
        cyl('Thumb regulator', (s*.781, -1.618, z), (s*.781, -1.618, z+h),
            radius, finish, .005, n=40)
    for j in range(20):
        a = tau*j/20
        x0, y0 = s*.781 + .081*cos(a), -1.618 + .081*sin(a)
        cyl('Knurl', (x0, y0, 1.16), (x0, y0, 1.186), .004, 'gold', n=8)
    _dial(s*1.376, -1.788, 1.42 + s*.67)
    for j in range(3):
        x0, y0 = s*(.737+.053*j), -1.846
        cyl('Pilot bezel', (x0, y0, 1.091), (x0, y0, 1.103), .021, 'brass', n=18)
        ball('Pilot jewel', (x0, y0, 1.103), (.016, .016, .011),
             'amber' if j < 2 else 'burgundy', n=16)
    for j in range(4):
        x0, y0 = s*1.39, -1.273 - .082*j
        cyl('Micrometer collet', (x0, y0, 1.094), (x0, y0, 1.12), .037, 'brass', .004)
        a = (x0 + s*(.03 if j < 2 else -.02), y0, 1.226)
        cyl('Trim lever', (x0, y0, 1.112), a, .012, 'silver')
        ball('Trim lever tip', a, .026, 'burgundy', n=16)


def _legs():
    group('Anatomist | Pelvis and lower assembly')
    ball('Pelvic bearing', (0, .016, -.094), (.56, .368, .28), 'dark')
    _loft('Hip shroud', (0, 0, 0), (0, 0, 1), [
        (-.222, .517, .307), (-.143, .612, .375), (-.026, .621, .399),
        (.074, .533, .368), (.135, .405, .315),
    ], 'ivory')
    for s in (-1, 1):
        hip = Vector((s*.386, .037, -.111))
        knee = Vector((s*.531, -1.593, -.176))
        ankle = Vector((s*.567, -1.324, -2.122))
        _hinge(hip, (s, 0, 0), .278)
        cyl('Femoral piston', hip, knee, .148, 'steel')
        _armour('Thigh casing', hip.lerp(knee, .104), hip.lerp(knee, .871),
                .269, .195, 'ivory', .901)
        u, v = _basis(hip, knee)
        for t, r in ((.194, .265), (.223, .265), (.747, .208), (.79, .196)):
            center = hip.lerp(knee, t)
            pipe('Thigh damper', [
                center + u*r*cos(tau*j/20) + v*.901*r*sin(tau*j/20) for j in range(20)
            ], .012, 'brass', cyclic=True)
        _hinge(knee, (s, 0, 0), .228)
        cyl('Shin actuator', knee, ankle, .113, 'bronze')
        _armour('Shin casing', knee.lerp(ankle, .149), knee.lerp(ankle, .841),
                .177, .119, 'ivory', 1.1)
        for dx in (-.13, .13):
            a = knee.lerp(ankle, .183) + Vector((dx, .133, 0))
            b = ankle + Vector((dx*.66, .073, 0))
            cyl('Calf strut', a, b, .021, 'silver')
            cyl('Calf sleeve', a, a.lerp(b, .615), .037, 'brass', .007)
        _hinge(ankle, (s, 0, 0), .15)
        _loft('Sabaton', (s*.567, -1.17, -2.286), (s*.624, -1.989, -2.286), [
            (0, .105, .085), (.061, .132, .133), (.146, .158, .164, .02),
            (.241, .165, .176, .036), (.401, .158, .134), (.651, .162, .098, -.036),
            (.871, .174, .086, -.045), (.972, .141, .066, -.055), (1, .071, .045, -.061),
        ], 'ivory')
        box('Sole', (s*.594, -1.57, -2.415), (.354, .861, .07),
            'rubber', .032, rot=(0, 0, s*.07))


def _seat():
    group('Anatomist | Chair')
    for z0, z1, r, finish in [
        (-2.45, -2.362, .948, 'dark'), (-2.383, -2.332, .89, 'brass'),
        (-2.34, -2.273, .804, 'teal'), (-2.285, -2.19, .53, 'bronze'),
        (-2.227, -1.91, .326, 'teal'), (-1.98, -.626, .213, 'steel'),
        (-1.93, -1.168, .262, 'dark'), (-1.203, -1.121, .291, 'brass'),
        (-.894, -.75, .299, 'bronze'), (-.802, -.674, .537, 'dark'),
    ]:
        cyl('Chair pedestal', (0, .012, z0), (0, .012, z1), r, finish, .021, n=64)
    for z in (-1.935, -1.835, -1.792, -1.39, -.976):
        ring('Chair ferrule', (0, .012, z), .27 if z < -1.1 else .215, .012, 'gold')
    box('Seat frame', (0, -.066, -.675), (1.676, 1.42, .159), 'teal', .075)
    box('Seat trim', (0, -.066, -.596), (1.641, 1.4, .042), 'brass', .02)
    box('Seat cushion', (0, -.066, -.47), (1.565, 1.36, .207), 'burgundy', .099)
    for s in (-1, 1):
        pipe('Chair upright', [
            (s*.619, .14, -.677), (s*.611, .657, -.58),
            (s*.517, .721, -.331), (s*.397, .66, .592),
            (s*.346, .628, 1.876),
        ], .071, 'bronze')
        _hinge((s*.524, .721, -.344), (s, 0, 0), .125)
    box('Backplate', (0, .683, 1.036), (.882, .138, 1.787), 'teal', .066)
    box('Backplate piping', (0, .595, 1.036), (.873, .055, 1.758), 'brass', .026)
    box('Back cushion', (0, .522, 1.036), (.831, .155, 1.706), 'burgundy', .076)


def build():
    _seat()
    _legs()
    _column()
    _chest()
    for s in (-1, 1):
        _arm(s)
        _station(s)
        _hand(s)
