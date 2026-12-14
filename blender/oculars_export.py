"""Collect the moving lenses, aperture discs and elevation linkage from optics.py."""

from collections import Counter

from mathutils import Vector


def register(scene, pivots):
    # The rear binoculars share a single gimbal. Their bridge turns with them.
    joints = {
        "Binoculars": (0, 1.29, 3.165),
        "ElevationIndex": (.34, -1.433, 3.212),
    }
    expected = {"Binoculars": 21, "ElevationIndex": 1}
    for s, side in ((-1, "West"), (1, "East")):
        joints[side + "Iris"] = (s * .205, -.480, 3.165)
        joints[side + "Pupil"] = (s * .205, -.480, 3.165)
        joints[side + "Ocular"] = (s * .205, -1.48, 3.165)
        expected.update({side + "Iris": 37, side + "Pupil": 1, side + "Ocular": 29})

    names = {}
    for obj in scene.objects:
        collection = obj.users_collection[0].name
        label = obj.name.partition(".")[0]
        if collection == "Anatomist | Visage":
            if label in ("Iris ray", "Iris • limbus", "Pupil"):
                side = "West" if obj.location.x < 0 else "East"
                names[obj.name] = side + ("Pupil" if label == "Pupil" else "Iris")
        elif collection == "Optics   /   01   Four-prism relay":
            if label == "Elevation index":
                names[obj.name] = "ElevationIndex"
            elif label in ("Microscope • binocular body", "Objective • retaining wire",
                           "Optical barrel bridge"):
                names[obj.name] = "Binoculars"
            elif label in ("Ocular • draw tube", "Ocular • sprung rim", "Ocular • soft eye hood",
                           "Vernier circle", "Gilt thread", "Knurled focus ring", "Ferrule"):
                # The lathed pieces have world-space vertices and zero origins.
                # Select by geometric centre and exclude the pedestal and prism ferrules.
                centre = obj.matrix_world @ ((Vector(obj.bound_box[0]) + Vector(obj.bound_box[6])) * .5)
                x, y, z = centre
                if .36 < y < 1.24 and 3.17 < z < 3.6:
                    names[obj.name] = "Binoculars"
                elif -1.30 < y < -.60 and .12 < abs(x) < .29 and abs(z - 3.165) < .07:
                    names[obj.name] = ("West" if x < 0 else "East") + "Ocular"
    count = Counter(names.values())
    if count != expected:
        raise ValueError(f"Incomplete optical mechanism: found {count}, expected {expected}")
    pivots.update(joints)
    return names
