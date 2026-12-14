"""Separate the rigid pieces at the bearings used in body.py."""
from mathutils import Vector

HINGE = {
    "Swivel bearing", "Swivel housing", "Swivel flange", "Swivel piping",
    "Bearing cap", "Hinge pin", "Keeper bolt",
}
DIGIT = {
    "Digital joint", "Knuckle axle", "Knuckle screw", "Phalanx",
    "Phalanx bezel", "Finger pad", "Extension cable",
}
KEY = {"Manipulator rocker", "Key post", "Tactile bezel", "Key inlay"}


def register(scene, pivots):
    names = {}
    pivots["Thorax"] = (0, 0, 2.09)
    for obj in scene.objects:
        if obj.users_collection[0].name == "Anatomist | Thorax and air supply":
            names[obj.name] = "Thorax"

    for side, sign in (("Right", -1), ("Left", 1)):
        pivots[side + "Upper"] = (sign * .975, 0, 2.102)
        pivots[side + "Forearm"] = (sign * 1.234, -.242, 1.058)
        pivots[side + "Palm"] = (sign * 1.053, -1.233, 1.35)
        pivots[side + "Dial"] = (sign * .781, -1.618, 1.16)
        bearings = [side + joint for joint in ("Upper", "Forearm", "Palm")]
        prefix = "Anatomist | " + side
        objects = {k: scene.collection.children[prefix + " " + k].objects
                   for k in ("arm", "hand", "control")}
        for obj in objects["arm"]:
            label = obj.name.partition(".")[0]
            if label in HINGE:
                names[obj.name] = min(bearings, key=lambda k: (obj.location - Vector(pivots[k])).length)
            elif label in ("Shoulder axle", "Shoulder bellows"):
                names[obj.name] = "Thorax"
            elif label.startswith(("Radial", "Vambrace", "Porcelain vambrace", "Wrist", "Carpal")):
                names[obj.name] = side + "Forearm"
            else:
                names[obj.name] = side + "Upper"

        for obj in objects["control"]:
            if obj.name.partition(".")[0] in ("Thumb regulator", "Knurl"):
                names[obj.name] = side + "Dial"

        # Each digit is modelled from the palm out. Match components within
        # each hand by their creation order, independent of the other hand.
        labels = {}
        for obj in objects["hand"]:
            label, _, suffix = obj.name.partition(".")
            labels.setdefault(label, []).append((int(suffix or "0"), obj))
            if label not in DIGIT | KEY | {"Lever recess"}:
                names[obj.name] = side + "Palm"
        for label in sorted(DIGIT | KEY):
            items = sorted(labels[label])
            copies = 1 if label == "Finger pad" else 2 if label == "Extension cable" else 3
            if len(items) != (4 if label in KEY else copies * 5):
                raise ValueError(f"Unexpected count of {label} on {side} hand")
            for i, (_, obj) in enumerate(items):
                if label in KEY:
                    group = f"{side}Key{i}"
                    if label == "Key inlay":
                        pivots[group] = (obj.location.x, -1.421, 1.144)
                else:
                    digit, joint = divmod(i, copies)
                    if label == "Finger pad":
                        joint = 2
                    group = f"{side}Digit{digit}_{joint}"
                    if label == "Digital joint":
                        pivots[group] = tuple(obj.location)
                names[obj.name] = group
    return names
