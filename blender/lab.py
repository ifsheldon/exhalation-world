"""Anatomy laboratory, drawing instruments, and a six-day air supply."""

from kit import *


def _section(name, x, y, lo, hi, r, mat, bevel=.005, r2=None):
    return cyl(name, (x, y, lo), (x, y, hi), r, mat, bevel, n=24, r2=r2)


def _border(name, x, y, z, w, h, cut, gauge, mat):
    path = []
    for i, j in [(1, 1), (-1, 1), (-1, -1), (1, -1)]:
        p = [(x + i * (w / 2 - cut), y + j * h / 2, z),
             (x + i * w / 2, y + j * (h / 2 - cut), z)]
        path.extend(p[::-1] if i == j else p)
    pipe(name, path, gauge, mat, smooth=False, cyclic=True, res=1)


def _banded_post(x, y):
    _section("Fluted leg", x, y, -2.39, .76, .103, 'dark', r2=.137)
    for z, r, h, m in [
        (-2.445, .222, .08, 'bronze'), (-2.365, .187, .21, 'dark'),
        (-2.16, .162, .067, 'brass'), (-2.095, .142, .115, 'bronze'),
        (-1.981, .134, .028, 'brass'), (.275, .162, .027, 'brass'),
        (.302, .171, .13, 'bronze'), (.432, .19, .083, 'brass'),
        (.515, .219, .25, 'dark')
    ]:
        _section("Turned collar", x, y, z, z + h, r, m, .009)
    for n in range(12):
        a = n * tau / 12
        cyl("Leg reed", (x + .105 * cos(a), y + .105 * sin(a), -1.97),
            (x + .131 * cos(a), y + .131 * sin(a), .28), .012, 'bronze', n=8)


def _bench():
    group("Atelier • 01   /   Workbench")
    baize = material("Oilcloth • Prussian green", "#163332", rough=.67)
    box("Walnut top", (0, -1.435, .847), (6, 1.57, .154), 'wood', .038)
    box("Frieze", (0, -1.435, .721), (5.84, 1.455, .114), 'dark', .026)
    box("Gilt edge", (0, -1.435, .789), (5.97, 1.55, .016), 'brass', .006)
    box("Bench apron", (0, -1.435, .93), (5.72, 1.316, .02), baize, .009)
    for w, h, t in [(5.78, 1.38, .007), (5.62, 1.217, .004), (5.59, 1.187, .002)]:
        _border("Inlaid wire", 0, -1.435, .924 if w > 5.7 else .94, w, h, .082, t, 'brass')
    for s in (-1, 1):
        for y in (-1.98, -.89):
            _banded_post(s * 2.724, y)
        for y in (-2.135, -.735):
            _section("Countersunk screw", s * 2.909, y, .916, .926, .032, 'brass', .003)
            box("Slot", (s * 2.909, y, .926), (.044, .005, .002), 'bronze', rot=(0, 0, s * .61))
        box("Stretchers", (s * 2.724, -1.435, -1.954), (.079, 1.1, .097), 'bronze', .018)
        for side in (-1, 1):
            corner = s * 2.932, -1.435 + side * .738, .846
            box("Corner binding", corner, (.148, .105, .146), 'brass', .026)
    for k in range(-50, 51):
        length = .052 if k % 10 == 0 else .031 if k % 5 == 0 else .02
        box("Inlaid scale", (k * .05, -2.159 + length / 2, .924),
            (.005 if k % 10 == 0 else .0026, length, .0016), 'brass')


def _supply():
    group("Atelier • 02   /   Twelve lungs")
    spun = material("Lungs • satin aluminium", "#bac2c5", metal=.88, rough=.31)
    for y in (-2.208, -1.852):
        box("Bracket", (0, y, -.754), (4.195, .047, .101), 'bronze', .016)
        box("Polished lip", (0, y - .017, -.714), (4.2, .027, .014), 'brass', .004)
        for side in (-1, 1):
            box("Bracket", (side * 2.064, y, -.078), (.07, .077, 1.763), 'bronze', .018)
    y = -2.03
    box("Rack", (0, y, -.988), (4.28, .44, .098), 'dark', .024)
    box("Rack bead", (0, y, -.932), (4.23, .429, .023), 'brass', .008)
    cyl("High pressure manifold", (-2.118, y, .52), (2.118, y, .52), .078, 'copper', .01)
    for side in (-1, 1):
        cyl("Cutoff cap", (side * 2.01, y, .52), (side * 2.14, y, .52),
            .099, 'brass', .009, n=8)
        x = side * .32
        cyl("Tee", (x - .098, y, .52), (x + .098, y, .52), .097, 'bronze', .009)
        cyl("Regulated output", (x, y, .52), (x, -.73, .52), .058, 'copper', .004)
        for pos in (y + .09, -.92, -.799):
            cyl("Union", (x, pos, .52), (x, pos + .072, .52), .083, 'brass', .005, n=8)
    for i in range(12):
        x = (i - 5.5) * .327
        for lo, hi, r, mat, b in [
            (-.925, -.846, .155, 'bronze', .009),
            (-.884, .255, .143, spun, .034),
            (.253, .288, .091, 'steel', .005),
            (.287, .345, .074, 'brass', .005),
            (.345, .391, .045, 'steel', .003),
            (.39, .484, .071, 'bronze', .008),
        ]:
            _section("Lung %02d" % (i + 1), x, y, lo, hi, r, mat, b)
        for z, r, t, mat in [
            (-.835, .142, .006, 'steel'), (.188, .141, .007, 'steel'),
            (.209, .141, .004, 'silver'), (.414, .072, .008, 'brass')
        ]:
            ring("Neck seal", (x, y, z), r, t, mat, n=24)
        cyl("Inlet union", (x - .064, y, .52), (x + .064, y, .52),
            .093, 'bronze', .006, n=12)
    _pressure_meter(y)


def _pressure_meter(y):
    x, z = 2.27, .246
    pipe("Pressure tap", [(2.128, y, .52), (x - .031, y, .503),
                           (x, y, .464), (x, y, .375)], .033, 'brass')
    cyl("Meter case", (x, y + .09, z), (x, y - .09, z), .207, 'dark', .014, n=48)
    cyl("Vitreous enamel dial", (x, y - .078, z), (x, y - .094, z),
        .18, 'ivory', .003, n=48)
    ring("Meter rim", (x, y - .094, z), .181, .017, 'brass', (0, 1, 0))

    def at(a, r, offset=.095):
        return (x + r * sin(a), y - offset, z + r * cos(a))

    for i in range(31):
        a = (i - 15) * .152
        major = i % 5 == 0
        box("Meter scale", at(a, .129 if major else .139),
            (.009 if major else .004, .003, .041 if major else .021),
            'burgundy' if i > 24 else 'black', rot=(0, a, 0))
    cyl("Meter hand", at(1.037, -.033, .101), at(1.037, .123, .101),
        .011, 'black', n=8, r2=.001)
    cyl("Pivot", (x, y - .091, z), (x, y - .117, z), .019, 'bronze', .003)
    # Paired isolation wheel at the far end of the manifold.
    cyl("Valve shank", (-2.083, y, .52), (-2.083, y - .226, .52), .043, 'bronze', .003)
    ring("Handwheel", (-2.083, y - .194, .52), .128, .018, 'burgundy', (0, 1, 0))
    for i in range(4):
        a = tau * (i + .5) / 4
        cyl("Spoke", (-2.083, y - .194, .52),
            (-2.083 + .128 * sin(a), y - .194, .52 + .128 * cos(a)), .012, 'bronze', n=12)


def _drawing():
    group("Atelier • 03   /   Anatomy study")
    # Engraved copper pages, akin to the anatomist's written record.
    sheet = material("Sheet • smoked copper", "#a36140", metal=.8, rough=.37)
    mark = material("Intaglio", "#42261d", metal=.48, rough=.55)
    x, y = -2.287, -1.519
    for z, angle in [(.947, -.12), (.958, .04), (.969, 0)]:
        box("Copper folio", (x, y, z), (.803, .9, .01), sheet, .004, rot=(0, 0, angle))
    z = .974
    _border("Ruled edge", x, y, z, .748, .842, .017, .002, mark)
    for u, v, r in [(-.098, .098, .189), (.192, -.04, .117), (-.045, -.244, .077)]:
        for scale in (.22, .79, 1.0):
            ring("Section", (x + u, y + v, z), r * scale, .0017, mark, n=36)
        for j in range(12):
            a = j * tau / 12
            pipe("Capillary", [(x + u + rr * r * cos(a), y + v + rr * r * sin(a), z)
                               for rr in (.32, .73)], .0014, mark, smooth=False, res=0)
    for i in range(8):
        for x1, y1, w in [(.14, .29, .17), (-.309, -.183, .149), (.097, -.19, .193)]:
            width = w - .011 * ((i * 3) % 5)
            box("Inscription", (x + x1 + width / 2, y + y1 - i * .019, z),
                (width, .004, .001), mark)
    # Engraving stylus with a knurled grip.
    def tool(a, b, radius, m, r2=None):
        def p(t):
            return (-1.742 - t * .274, -1.056 - t * .86, 1.011)
        cyl("Burin", p(a), p(b), radius, m, .001, n=16, r2=r2)
    tool(0, .065, .031, 'brass')
    tool(.065, .61, .035, 'dark', .037)
    tool(.59, .77, .033, 'brass')
    tool(.77, .873, .034, 'bronze', .015)
    tool(.87, 1, .016, 'silver', .001)
    for i in range(6):
        tool(.625 + i * .019, .632 + i * .019, .035, 'bronze')
    # The dividers rest on the mat at the hinge and on the copper at one tip.
    for i in (-1, 1):
        p = (-2.785 + .064 * i, -.934, .968)
        q = (-2.639 + .203 * i, -1.52, .958 if i < 0 else .986)
        mid = Vector(p).lerp(Vector(q), .741)
        cyl("Divider shank", p, mid, .018, 'brass', .003)
        cyl("Divider tip", mid, q, .012, 'steel', .001, r2=.001)
        _section("Divider joint", p[0], p[1], .94, .996, .033, 'bronze', .004)
    cyl("Divider hinge", (-2.854, -.934, .968), (-2.716, -.934, .968), .023, 'brass')


def _sash(y, glazing):
    x, base, h, w = -6.37, -.378, 3.15, 1.16

    def arc(radius, dx=.104):
        return [(x + dx, y + radius * cos(t * pi / 40), h + radius * sin(t * pi / 40))
                for t in range(41)]

    outline = [(x, y + w, base)] + arc(w, 0) + [(x, y - w, base)]
    mesh("Opaline glazing", outline, [tuple(range(len(outline)))], glazing)
    for r, thickness, mat in [(w + .092, .125, 'dark'), (w + .016, .026, 'brass'),
                              (w - .107, .025, 'bronze'), (.372, .033, 'bronze')]:
        curve = arc(r)
        if r > 1:
            curve = [(x + .104, y + r, base), *curve, (x + .104, y - r, base)]
        pipe("Concentric archivolt", curve, thickness, mat, smooth=False)
    for i in range(1, 12):
        angle = i * pi / 12
        cyl("Fanlight", (x + .104, y + .37 * cos(angle), h + .37 * sin(angle)),
            (x + .104, y + w * cos(angle), h + w * sin(angle)), .018, 'bronze', n=10)
    for i in (-2, -1, 0, 1, 2):
        _section("Mullion", x + .104, y + .348 * i, base, h,
                 .031 if i % 2 == 0 else .017, 'dark')
    for i in range(5):
        z = base + (h - base) * i / 4
        box("Transom", (x + .104, y, z), (.11, w * 2, .089 if i == 4 else .048), 'dark', .009)
    box("Sill", (x + .107, y, base - .09), (.66, w * 2 + .419, .159), 'bronze', .031)


def _architecture():
    group("Atelier • 04   /   The east gallery")
    wall = material("Anodised wall • verdigris", "#244249", metal=.32, rough=.52)
    stone = material("Basalt", "#142325", metal=.07, rough=.35)
    glazing = material("Argon daylight", "#8fcede", rough=.55, emission=.65)
    box("Floor", (0, -.87, -2.58), (15, 13.5, .26), stone, .006)
    for i in range(-7, 7):
        box("Floor joint", (i, -.87, -2.45), (.017, 13.5, .004), 'black')
        box("Floor joint", (0, i, -2.45), (15, .017, .004), 'black')
    for r, thickness in [(3.76, .012), (3.83, .023), (3.96, .008)]:
        ring("Inset meridian", (0, 0, -2.45), r, thickness, 'bronze', n=144)
    box("West arcade", (0, 5.607, 2.231), (14, .243, 9.36), wall)
    box("East wall", (-6.62, -.7, 2.231), (.403, 12.56, 9.36), wall)
    for y in (-4.44, -1.11, 2.22):
        _sash(y, glazing)
    for y in (-6.059, -2.775, .555, 3.885):
        _section("Spring post", -6.265, y, -2.442, 6.9, .227, 'dark')
        for z in (-2.433, -.552, 3.056, 3.187, 5.127):
            _section("Capital", -6.265, y, z, z + .083, .263, 'bronze')
    for z, depth, thickness, mat in [(-2.354, .28, .186, 'dark'), (-.41, .14, .064, 'bronze'),
                                     (3.976, .111, .027, 'bronze'), (4.21, .332, .22, 'dark'),
                                     (4.4, .243, .103, 'bronze')]:
        box("String course", (0, 5.48 - depth / 2, z), (13.82, depth, thickness), mat, .008)
    for x in (-6.015, -1.201, 2.57, 5.21):
        _section("Arcade pier", x, 5.438, -2.45, 6.9, .224, 'dark')
        for i in range(9):
            a = pi * (i + 1) / 10
            _section("Reed", x + .224 * cos(a), 5.438 - .224 * sin(a),
                     -.364, 3.804, .024, 'bronze')
        for z in (-2.428, -.454, 3.703, 3.97):
            _section("Capital", x, 5.438, z, z + .107, .292, 'bronze')
    for x, width in ((-3.608, 4.276), (.684, 3.18), (3.89, 2.042)):
        for delta, gauge, m in [(.21, .052, 'dark'), (.342, .016, 'bronze')]:
            r = width * .5 - delta
            pts = [(x + r, 5.446, -.31)]
            pts.extend((x + r * cos(t * pi / 48), 5.446, 1.919 + r * sin(t * pi / 48))
                       for t in range(49))
            pts.append((x - r, 5.446, -.31))
            pipe("Arcade trim", pts, gauge, m, smooth=False)


def _clock():
    group("Atelier • 05   /   Chronometer")
    # A long compensated pendulum behind a dark brass face.
    x, y, z = .688, 5.138, 2.144
    dial = material("Chronometer • peacock enamel", "#10252a", metal=.47, rough=.29)
    for dx in (-.12, -.063, 0, .063, .12):
        _section("Pendulum rod", x + dx, y + .037, .186, 1.637, .016, 'brass')
    cyl("Pendulum disk", (x, y + .078, .328), (x, y - .021, .328), .257, 'bronze', .021)
    ball("Pendulum lens", (x, y - .02, .328), (.212, .042, .212), 'brass')
    cyl("Clock casing", (x, y + .36, z), (x, y, z), 1.055, 'dark', .03, n=80)
    cyl("Dial", (x, y, z), (x, y - .06, z), .962, dial, .021, n=80)
    for radius, gauge, m in [(.992, .054, 'bronze'), (.929, .024, 'brass'),
                             (.72, .011, 'brass'), (.693, .004, 'brass'), (.152, .018, 'brass')]:
        ring("Bezel", (x, y - .06, z), radius, gauge, m, (0, 1, 0), n=96)
    for i in range(60):
        primary = i % 5 == 0
        a = i * tau / 60
        r = .809 if primary else .853
        box("Hour" if primary else "Minute", (x + r * sin(a), y - .078, z + r * cos(a)),
            (.042 if primary else .013, .029, .148 if primary else .059),
            'brass' if primary else 'bronze', .005, (0, a, 0))
    for a, length, w, dy in [(-1.21, .542, .053, -.103), (1.047, .806, .032, -.143),
                             (2.406, .866, .007, -.184)]:
        def at(r):
            return (x + r * sin(a), y + dy, z + r * cos(a))
        cyl("Pointer", at(-.135), at(length), w, 'brass', .004, n=8, r2=.006)
        ball("Counterweight", at(-.155), (w * 1.18, .016, w * 1.18), 'bronze', n=14)
    cyl("Clock pivot", (x, y, z), (x, y - .236, z), .062, 'gold', .009)


def _sconce(x, y, z, glow):
    cyl("Sconce arm", (x, 5.416, z + .402), (x, y, z + .402), .043, 'bronze')
    _section("Hook", x, y, z + .17, z + .454, .041, 'brass')
    ball("Milk glass", (x, y, z), (.158, .158, .218), glow, n=24)
    for base, end, r, r2, m in [(.112, .191, .175, .103, 'bronze'),
                                 (.191, .225, .114, .115, 'brass'),
                                 (-.235, -.184, .035, .102, 'bronze')]:
        _section("Lamp hood", x, y, z + base, z + end, r, m, r2=r2)
    for rad, dz in [(.133, -.142), (.166, 0), (.174, .104)]:
        ring("Lamp guard", (x, y, z + dz), rad, .011, 'bronze', n=24)
    for i in range(5):
        a = i * tau / 5
        pipe("Lamp guard", [(x + r * cos(a), y + r * sin(a), z + dz)
                            for r, dz in [(.166, .132), (.174, -.032),
                                          (.122, -.169), (.064, -.209)]], .009, 'bronze', res=1)
    light("Amber reflection", (x, y + .239, z), (x, 5.42, z - .412),
          18, (1, .39, .121), .427)


def _cabinet():
    group("Atelier • 06   /   Instrument cases")
    glow = material("Milk glass • amber", "#ffb664", rough=.29, emission=6)
    for x in (-5.942, -1.212, 2.575):
        _sconce(x, 4.759, 1.677, glow)
    for x in (-3.604, 3.864):
        width = 4.406 if x < 0 else 2.214
        box("Apothecary cabinet", (x, 4.992, -1.353), (width, .946, 2.181), 'wood', .036)
        box("Cabinet top", (x, 4.939, -.232), (width + .087, 1.1, .12), 'dark', .036)
        columns = 6 if x < 0 else 3
        for i in range(columns):
            px = x + (i + .5 - columns / 2) * width / columns
            for j in range(5):
                height = -2.148 + .403 * j
                box("Drawer", (px, 4.473, height), (width / columns - .032, .097, .374), 'dark', .018)
                box("Label holder", (px, 4.415, height + .042), (.223, .041, .096), 'bronze', .009)
                box("Cup handle", (px, 4.367, height - .054), (.232, .107, .05), 'brass', .019)
    for z in (-.038, 1.012, 2.08, 3.148):
        box("Instrument shelf", (3.912, 5.016, z), (2.241, .774, .076), 'bronze', .018)
    rng = random.Random(345)
    for row, z in enumerate((-.171, 0, 1.05, 2.118)):
        for x in ((-5.421, -5.133, -4.752, -4.234, -3.923, -2.421, -2.091, -1.798)
                  if row == 0 else (3.162, 3.494, 3.985, 4.313, 4.651)):
            h = rng.uniform(.27, .76)
            r = rng.uniform(.087, .134)
            y = rng.uniform(4.771, 5.034)
            _section("Sample holder", x, y, z, z + h, r, rng.choice(('dark', 'bronze', 'teal', 'steel')), .016)
            _section("Cap", x, y, z + h, z + h + .062, .82 * r, 'brass', .009)
            _section("Label band", x, y, z + h * .562, z + h * .701, r + .003, 'bronze', .002)


def _ducts():
    group("Atelier • 07   /   Air returns")
    for i, r in enumerate((.123, .067, .097, .064, .16)):
        x = -5.872 + i * .297
        z = 2.521 + i * .288
        pipe("Feed from station", [(x, 4.09, -2.45), (x, 4.09, z - .564),
                                   (x - .058, 4.09, z - .181), (x - .312, 4.09, z),
                                   (-6.412, 4.09, z)], r, 'bronze' if i % 2 else 'copper', res=3)
        for height in (-1.521, .067, 1.482, z - .548):
            _section("Connector", x, 4.09, height, height + .129, r + .026, 'dark', .012)
            _section("Connector lip", x, 4.09, height + .122, height + .148, r + .03, 'brass')
    for i in range(3):
        z = 4.816 + .336 * i
        cyl("Ceiling main", (-6.152, 4.944, z), (6.517, 4.944, z), .137, 'bronze')
        for x in (-5.824, -1.217, 2.571, 5.206):
            cyl("Duct seal", (x, 4.944, z), (x + .117, 4.944, z), .194, 'dark', .016)


def build():
    _bench()
    _supply()
    _drawing()
    _architecture()
    _clock()
    _cabinet()
    _ducts()
