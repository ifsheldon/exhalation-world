"""Group the two pantographs of optics.py, keeping the mechanical pivot origins."""

from mathutils import Vector


def register(scene, pivots):
    collection = next((c for c in scene.collection.children_recursive
                       if c.name == "Optics   /   02   Micromanipulators"), None)
    if collection is None:
        raise ValueError("Missing micromanipulator collection")

    # Each call in optics._manipulator adds its parts contiguously to the
    # collection. Check the start of every component before assigning hardware.
    objects = iter(collection.objects)
    assigned = {}
    for side, arm in ((-1, "WestProbe"), (1, "EastProbe")):
        def group(part, first, count):
            origin = next(objects, None)
            if origin is None or origin.name.partition(".")[0] != first:
                raise ValueError(f"Expected {first} at the start of {arm}{part}")
            assigned[origin.name] = arm + part
            for _ in range(count - 1):
                obj = next(objects, None)
                if obj is None:
                    raise ValueError(f"Incomplete {arm}{part}")
                assigned[obj.name] = arm + part
            return origin

        for part in ("Base", "Elbow", "Wrist"):
            center = group(part, "Ferrule", 9).location.copy()
            if center.x * side <= 0:
                raise ValueError(f"Unexpected side for {arm}{part}")
            pivots[arm + part] = center
        for part in ("Base", "Elbow"):
            group(part, "Pantograph • ram", 18)
        group("Wrist", "Micromanipulator • handle", 3)
        fulcrum = group("Wrist", "Ferrule", 9).location.copy()

        for jaw in ("A", "B"):
            pivots[arm + jaw] = fulcrum
            group(jaw, "Crossed jaw", 1)
            spring = group("Spring" + jaw, "Draw spring", 1)
            # A cylinder's local Z extends from its jaw to the spring seat.
            end = spring.matrix_world @ Vector((0, 0, spring.dimensions.z / 2))
            pivots[arm + "Spring" + jaw] = end
            group(jaw, "Jaw elbow", 3)
        pivots[arm + "Cables"] = pivots[arm + "Base"]
        group("Cables", "Control line", 2)

    if next(objects, None) is not None:
        raise ValueError("Unassigned micromanipulator parts")
    return assigned
