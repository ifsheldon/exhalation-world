"""Four-prism binocular relay and two mechanical micromanipulators."""
from kit import *
from mind import CORE

X, Y, Z = Vector((1, 0, 0)), Vector((0, 1, 0)), Vector((0, 0, 1))
FRONT, BACK, EYE, CROWN = -1.48, 1.5, 3.165, 5.55
PUPIL = .205
HINGE = Vector((0, BACK - .21, EYE))
SIGHT = (CORE - HINGE).normalized()


def objective(side):
    return CORE - SIGHT * .518 + X * side * .059


def _turned(name, origin, axis, profile, mat, sides=48, flute=0):
    """Turn a moulded section on an arbitrary axis. The profile is axial distance and radius."""
    axis = axis.normalized()
    u = axis.orthogonal().normalized()
    v = axis.cross(u)
    radial = [
        (u * cos(tau * j / sides) + v * sin(tau * j / sides)) * (1 - (j % 2) * flute)
        for j in range(sides)
    ]
    verts = [origin + axis * d + r * vec for d, r in profile for vec in radial]
    faces = []
    for row in range(len(profile) - 1):
        for j in range(sides):
            a, b = row * sides + j, row * sides + (j + 1) % sides
            faces.append((a, b, b + sides, a + sides))
    faces += [tuple(reversed(range(sides))), tuple(range(len(verts) - sides, len(verts)))]
    ob = mesh(name, verts, faces, mat, smooth=not flute)
    for face in ob.data.polygons[-2:]:
        face.use_smooth = False
    return ob


def _band(origin, axis, d, r, length, mat="brass", fluted=False):
    a, b = origin + axis * (d - length / 2), origin + axis * (d + length / 2)
    if fluted:
        _turned("Knurled focus ring", a, axis, [(0, r * .95), (.003, r),
                (length - .003, r), (length, r * .95)], mat, 128, .045)
    else:
        cyl("Ferrule", a, b, r, mat, min(.003, length * .22), 40)


def _prism(c, sy, sz):
    """One glass block spans both parallel optical paths. The inclined face is silvered."""
    v, w = Y * sy, Z * sz
    h, span = .106, .285
    profile = [c + h * (v + w), c + h * (w - v), c + h * (v - w)]
    if sy != sz:
        profile.reverse()
    verts = [p + X * x for x in (-span, span) for p in profile]
    faces = [(0, 2, 1), (3, 4, 5), (0, 1, 4, 3), (1, 2, 5, 4), (2, 0, 3, 5)]
    mesh("Binocular right-angle crown glass", verts, faces, "glass", bevel=.005)
    n = -(v + w).normalized()
    rot = Z.rotation_difference(n)
    box("Silvered hypotenuse", c + n * .007, (.568, .289, .007), "silver", .002, rot)
    box("Enamel prism back", c + n * .014, (.576, .298, .012), "teal", .004, rot)
    for x in (-.088, 0, .088):
        box("Gilt ribs", c + n * .021 + X * x, (.009, .294, .005), "brass", .002, rot)
    for side in (-1, 1):
        shift = X * side
        edge = [p + shift * .286 for p in profile]
        pipe("Prism cage", edge, .011, "brass", False, True)
        verts = [p + shift * x for x in (.287, .306) for p in profile]
        mesh("Prism end cap", verts, faces if side > 0 else [f[::-1] for f in faces],
             "bronze", bevel=.005)
        hub = c + .308 * shift + .047 * (v + w)
        _band(hub, shift, 0, .052, .012)
        _band(hub, shift, .009, .040, .012, "dark")
        ring("Pivot trim", hub + .016 * shift, .032, .003, "gold", shift, 32)
        _band(hub, shift, .019, .017, .012, "gold")
        for point in edge:
            screw = point.lerp(hub, .25)
            _band(screw, shift, .019, .009, .008, "silver")
    for vec in (v + w, v - w, w - v):
        point = c + vec * h
        cyl("Beaded prism bezel", point - .297 * X, point + .297 * X, .008, "gold", n=16)
    for axis in (v, w):
        for s in (-1, 1):
            p = c + s * X * PUPIL
            _band(p, axis, .116, .081, .019, "brass")
            _band(p, axis, .140, .073, .033, "dark")
            ring("Optical field stop", p + .157 * axis, .063, .005, "gold", axis)
            _band(p, axis, .155, .059, .004, "lens")


def _eyepiece(s):
    base = Vector((s * PUPIL, FRONT, EYE))
    _turned("Ocular • draw tube", base, Y, [
        (.15, .061), (.185, .061), (.198, .057), (.206, .05),
        (.389, .05), (.397, .053), (.413, .060), (.48, .06), (.486, .056),
        (.501, .055), (.508, .049), (.645, .049), (.65, .056), (.678, .061)
    ], "brass")
    _band(base, Y, .310, .052, .101, "dark")
    _band(base, Y, .448, .062, .071, "bronze", True)
    _band(base, Y, .575, .051, .115, "steel")
    for d, r in [(.201, .055), (.257, .053), (.364, .053), (.401, .059),
                 (.492, .057), (.636, .053), (.656, .062)]:
        ring("Gilt thread", base + Y * d, r, .003, "gold", Y)
    _turned("Ocular • soft eye hood", base, Y, [
        (.66, .048), (.665, .066), (.677, .068), (.699, .065), (.754, .074),
        (.810, .089), (.821, .090), (.832, .086), (.836, .077), (.836, .061),
        (.820, .052), (.813, .05)
    ], "black")
    ring("Ocular • sprung rim", base + .816 * Y, .085, .006, "burgundy", Y)
    _band(base, Y, .816, .052, .007, "lens")
    for i in range(15):
        t = i * pi / 14
        p = base + .051 * (Z * sin(t) + X * cos(t)) + .614 * Y
        cyl("Vernier circle", p, p - Y * (.025 if i % 5 == 0 else .012),
            .0015, "dark", n=6)


def _pedestal():
    foot = Vector((0, FRONT, .94))
    _turned("Optical stand • cast foot", foot, Z, [
        (0, .239), (.012, .252), (.042, .252), (.052, .237), (.055, .215),
        (.062, .211), (.084, .203), (.094, .186), (.100, .144), (.116, .124),
        (.149, .103), (.196, .086), (.20, .082)
    ], "dark")
    for d, r in [(.012, .245), (.05, .239), (.092, .181), (.167, .094)]:
        ring("Stand • turned gold bead", foot + d * Z, r, .007, "brass")
    for j in range(6):
        vec = X * cos(j * pi / 3) + Y * sin(j * pi / 3)
        _band(foot + vec * .165, Z, .102, .017, .017, "gold")
    _turned("Stand • adjustable sleeve", foot, Z, [
        (.178, .081), (.186, .089), (.219, .089), (.224, .075), (.244, .063),
        (.256, .060), (.89, .060), (.91, .066), (.923, .074), (.974, .074),
        (.99, .065), (.998, .06)
    ], "brass")
    _turned("Stand • fluted shaft", foot, Z, [(.263, .063), (.88, .063)], "bronze", 64, .08)
    _band(foot, Z, .950, .081, .053, "dark", True)
    _band(foot, Z, 1.446, .042, .91, "steel")
    _band(foot, Z, 1.625, .048, .55, "dark")
    for d in (1.015, 1.347, 1.375, 1.845, 1.893):
        _band(foot, Z, d, .052, .014)
    p = foot + Z * .948
    _band(p, X, .098, .018, .088)
    _band(p, X, .142, .061, .041, "gold", True)
    _band(p, X, .165, .04, .010, "dark")
    q = Vector((0, FRONT + .047, EYE + .047))
    ball("Crutch mount", foot + Z * 1.91, (.079, .065, .059), "brass")
    for side in (-1, 1):
        pivot = q + side * .320 * X
        pipe("Stand • cantilever fork", [
            foot + Z * 1.91,
            Vector((side * .167, FRONT, EYE - .26)),
            Vector((side * .285, FRONT + .025, EYE - .18)),
            Vector((side * .320, FRONT + .047, EYE - .063)),
            pivot
        ], .021, "brass")
        _band(pivot, side * X, .005, .042, .024, "dark")
        _band(pivot, side * X, .022, .035, .015, "gold", True)
    # Calibrated quadrant on the outboard face, readable from the operator's left.
    hub = q + .327 * X
    def radial(t):
        return Y * sin(t) - Z * cos(t)
    for radius, thickness, mat in [(.191, .009, "brass"), (.241, .009, "brass")]:
        pipe("Elevation quadrant", [hub + radial(-1.22 + i * .122) * radius
             for i in range(21)], thickness, mat, False)
    for i in range(41):
        d = radial(-1.22 + i * .061)
        start = .026 if i in (0, 40) else (.192 if i % 5 == 0 else .218)
        cyl("Arc minute", hub + d * start, hub + d * .245,
            .008 if i in (0, 40) else .0025, "brass", n=8)
    pointer = hub + X * .013
    cyl("Elevation index", pointer, pointer + radial(-.345) * .258,
        .010, "burgundy", .001, r2=.003)


def _relay():
    for y, sy in ((FRONT, 1), (BACK, -1)):
        p = Vector((0, y, CROWN))
        low = EYE
        _prism(p, sy, -1)
        _prism(Vector((0, y, low)), sy, 1)
        for side in (-1, 1):
            # The two beams pass in air between the four prism corners.
            a = Vector((side * .289, y + sy * .045, low + .065))
            b = Vector((a.x, a.y, CROWN - .047))
            cyl("Periscope • guide rail", a, b, .013, "bronze", n=16)
            for d in (.06, (b.z - a.z) - .07):
                _band(a, Z, d, .022, .091, "brass")
            if sy > 0:
                _eyepiece(side)
                start = b + Y * .035
                cyl("Periscope • top rail", start, start + Y * (BACK - FRONT - .158),
                    .016, "brass", n=16)
                for y0 in (-1.27, -.32, .32, 1.29):
                    _band(Vector((b.x, y0, b.z)), Y, 0, .024, .094, "dark")
    for y, z in [(FRONT, 4.74), (BACK, 4.85)]:
        c = Vector((0, y, z))
        for side in (-1, 1):
            p = c + X * (side * PUPIL)
            ring("Relay lens cell", p, .086, .009, "brass")
            ball("Relay condenser", p, (.082, .082, .014), "glass")
            _band(p + X * (side * .084) + Y * (.045 if y < 0 else -.045),
                  Z, 0, .021, .052)
        cyl("Condenser bridge", c - X * .122, c + X * .122, .009, "gold", n=16)
    hinge = HINGE
    axis = SIGHT
    _band(hinge, X, 0, .019, .501, "silver")
    for side in (-1, 1):
        p = hinge + .205 * side * X
        ball("Objective • gimbal", p, .086, "dark")
        _band(p, X * side, .087, .061, .032, "gold", True)
        _band(p, X * side, .104, .038, .011, "black")
        _band(p, X * side, .11, .015, .011)
        q = objective(side)
        v = (q - p).normalized()
        length = (q - p).length
        _turned("Microscope • binocular body", p, v, [
            (.044, .063), (.076, .070), (.162, .070), (.176, .064),
            (.192, .060), (.485, .060), (.491, .065), (.568, .065),
            (.582, .055), (.612, .048), (length - .143, .048),
            (length - .085, .039), (length - .04, .039),
            (length - .02, .03), (length, .027)
        ], "brass")
        _band(p, v, .331, .061, .243, "dark")
        _band(p, v, .511, .070, .064, "bronze", True)
        _band(p, v, length - .12, .051, .048, "dark")
        _band(q, v, .001, .025, .006, "lens")
        for d, r in ((.084, .071), (.197, .061), (.460, .061), (.56, .064),
                     (length - .056, .04)):
            ring("Objective • retaining wire", p + v * d, r, .004, "gold", v)
    cyl("Optical barrel bridge", hinge + axis * .341 - .153 * X,
        hinge + axis * .341 + .153 * X, .016, "brass")


def _journal(p, axis, r):
    _band(p, axis, 0, r, r * 1.43, "dark")
    for s in (-1, 1):
        outward = axis * s
        _band(p, outward, r * .73, r * .89, r * .19)
        _band(p, outward, r * .87, r * .66, r * .15, "bronze")
        ring("Bearing seal", p + outward * r * .948, r * .544, r * .044, "gold", axis, 24)
        _band(p, outward, r, r * .32, r * .21, "steel")


def _linkage(a, b, normal, r):
    v = (b - a).normalized()
    d = (b - a).length
    offset = v.cross(normal).normalized() * 1.54 * r
    # Matched pushrods keep the jaws parallel through the lever's travel.
    cyl("Pantograph • ram", a, b, r * .7, "silver", .002)
    cyl("Pantograph • cylinder", a + v * d * .12, a + v * d * .66,
        r, "dark", .005)
    for f in (.145, .216, .599, .648):
        _band(a, v, d * f, r * 1.04, r * .39)
    for s in (-1, 1):
        origin = a + s * offset
        cyl("Pantograph • connecting rod", origin, b + s * offset, r * .25, "brass", n=16)
        for p in (origin, b + s * offset):
            _band(p, normal, 0, r * .47, r * 1.52, "bronze")
            _band(p, normal, 0, r * .24, r * 1.66, "silver")
    for f in (.19, .613):
        midpoint = a.lerp(b, f)
        cyl("Pantograph • yoke", midpoint - offset, midpoint + offset, r * .28, "gold", n=16)


def _forceps(p, tip, side):
    v = (tip - p).normalized()
    d = (tip - p).length
    outward = v.cross(Z).normalized()
    sep = outward.cross(v)
    if side < 0:
        sep = Quaternion(v, pi / 3) @ sep
    pivot = sep.cross(v)
    fulcrum = p + v * d * .686
    _turned("Micromanipulator • handle", p, v, [
        (0, .032), (.061, .046), (.11, .046), (.131, .040), (.146, .039),
        (d * .47, .039), (d * .56, .024), (d * .61, .022), (d * .699, .018)
    ], "brass", 32)
    _band(p, v, d * .36, .040, d * .17, "dark", True)
    _band(p, v, d * .545, .031, .013, "silver")
    _journal(fulcrum, pivot, .023)
    for s in (-1, 1):
        spread = sep * s
        elbow = fulcrum.lerp(tip, .505) + spread * .039
        end = tip + spread * (.009 if side < 0 else .017)
        lift = p.lerp(fulcrum, .84) - spread * .027
        cyl("Crossed jaw", lift, elbow, .013, "silver", .002, n=16, r2=.009)
        cyl("Draw spring", lift, p + v * .135 - spread * .041, .005, "copper", n=12)
        ball("Jaw elbow", elbow, .009, "silver", n=16)
        cyl("Forceps • polished beak", elbow, end, .0086, "silver", n=16, r2=.0022)
        ball("Forceps • ruby tip", end, .0038, "burgundy", n=12)


def _manipulator(side):
    root = Vector((side * 1.10, 1.85, 3.46))
    elbow = Vector((side * .82, 1.35, 3.70))
    wrist = Vector((side * .66, .50, 4.24))
    tip = Vector((side * .325, .12, 3.967))
    # The joints lie normal to the bending planes of the linkage and the wrist.
    axis = (elbow - root).cross(wrist - elbow).normalized()
    wrist_axis = (wrist - elbow).cross(tip - wrist).normalized()
    _journal(root, axis, .121)
    _journal(elbow, axis, .095)
    _journal(wrist, wrist_axis, .074)
    _linkage(root, elbow, axis, .055)
    _linkage(elbow, wrist, axis, .041)
    _forceps(wrist, tip, side)
    for k in (-1, 1):
        points = [
            root + Z * .023 + X * side * (.035 + k * .031),
            elbow + X * side * (.125 + k * .030) - Z * .156,
            elbow.lerp(wrist, .515) + X * side * (.126 + k * .035),
            wrist + Z * .071 + X * side * (.069 + k * .026),
            wrist.lerp(tip, .177) + Z * .036 + X * side * k * .021,
        ]
        pipe("Control line", points, .011, "burgundy" if k > 0 else "black")


def _transmission(side):
    # The input shaft drops through the tabletop, ahead of the lung rack.
    post = Vector((side * 1.1, 1.85, 0))
    top = post + Z * 4.23
    _turned("Rear bench • iron standard", post, Z, [
        (-2.45, .226), (-2.37, .226), (-2.33, .184), (-2.321, .153), (-2.205, .121),
        (-2.08, .079), (3.259, .079), (3.296, .102), (3.375, .102),
        (3.409, .074), (4.191, .074), (4.254, .089), (4.3, .089), (4.324, .067)
    ], "dark")
    for height in (-2.33, -2.15, -.12, .125, 1.176, 2.112, 3.29, 3.375, 4.22, 4.305):
        _band(post, Z, height, .098 if height > -2 else .165, .035)
    _band(top, Z, .106, .07, .042, "bronze")
    ball("Finial", top + Z * .162, .045, "brass")
    c = Vector((0, BACK, EYE))
    o = c + X * side * .297 - .045 * Y + .045 * Z
    crossbar = Vector((post.x, post.y, EYE))
    cyl("Prism truss", crossbar, o, .032, "bronze", .002)
    cyl("Prism truss", top, o.lerp(crossbar, .273), .017, "brass")
    _band(o, side * X, .037, .041, .036, "gold", True)
    # Four channels per hand feed a bank of bell cranks and two parallel rods.
    for i in range(4):
        x = side * (1.024 + .045 * i)
        y = 1.686
        a = Vector((x, -1.204, .364))
        b = Vector((x, y, .364))
        end = Vector((x, y, 3.292))
        for p, q in [(a + Z * .602, a), (a, b), (b, end)]:
            cyl("Actuating rod", p, q, .011, "steel", n=16)
        for p in (a, b, end):
            _band(p, X, 0, .058, .033, "brass" if i % 2 == 0 else "bronze")
        cyl("Transfer arm", end, post + Z * 3.457 + X * (x - post.x), .014, "copper", n=12)
    for y, z in [(-1.204, .364), (1.686, .364), (1.686, 3.292)]:
        _band(Vector((post.x, y, z)), X, 0, .021, .283, "dark")
    for d in (.364, 1.126, 2.287, 3.21):
        box("Guide block", post - Y * .157 + Z * d, (.242, .077, .053),
            "dark", .01)
        _band(post + Z * d, Y, -.095, .029, .102)


def build():
    group("Optics   /   01   Four-prism relay")
    _pedestal()
    _relay()
    group("Optics   /   02   Micromanipulators")
    for s in (-1, 1):
        _manipulator(s)
    group("Optics   /   03   Mechanical transmission")
    for s in (-1, 1):
        _transmission(s)
