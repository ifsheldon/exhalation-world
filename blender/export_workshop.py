"""Make an articulated, Y-up game asset from the active scene in Exhalation.blend.

Run this in a separate Blender background process. Only the GLB is saved.
"""

from collections import defaultdict
from pathlib import Path
import sys

import bpy
import numpy as np
from io_scene_gltf2.io.exp import meshopt

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))
import anatomist_export
import forceps_export
import oculars_export

OUTPUT = HERE.parent / "src" / "games" / "fourth-note" / "workshop.glb"
CLOCK_HANDS = ("HourHand", "MinuteHand", "SecondHand")
METERS = ("Supply", "WestGauge", "EastGauge")


def joint_pivots():
    # Local pivots in the modelling coordinates for the instrument axles.
    pivots = {
        "Workshop": (0, 0, 0), "Memory": (0, 0, 0), "Thought": (0, 0, 0),
        "Pendulum": (.688, 5.175, 1.637), "Valve": (-2.083, -2.224, .52),
        "Supply": (2.27, -2.131, .246), "WestGauge": (-1.376, -1.788, 1.14),
        "EastGauge": (1.376, -1.788, 1.14),
    }
    for hand, y in zip(CLOCK_HANDS, (5.035, 4.995, 4.954)):
        pivots[hand] = (.688, y, 2.144)
    return pivots


def classify(obj, joints):
    if obj.name in joints:
        return joints[obj.name]
    label, _, suffix = obj.name.partition(".")
    collection = obj.users_collection[0].name
    if label.startswith("Leaf array"):
        return "Thought" if collection == "Mind | Cognition engine" else "Memory"
    if label.startswith("Pendulum "):
        return "Pendulum"
    if label in ("Pointer", "Counterweight"):
        return CLOCK_HANDS[int(suffix or "0")]
    if label == "Meter hand":
        return METERS[int(suffix or "0")]
    if label in ("Handwheel", "Spoke"):
        return "Valve"
    return "Workshop"


def hinges(mesh):
    # In mind.py the first two points of each six-vertex foil form its hinge.
    # Blender converts POSITION to Y-up on export but leaves custom vectors as-is.
    points = np.empty(len(mesh.vertices) * 3, dtype=np.float32)
    mesh.vertices.foreach_get("co", points)
    foils = points.reshape(-1, 6, 3)
    pivot = (foils[:, 0] + foils[:, 1]) / 2
    axis = foils[:, 1] - foils[:, 0]
    axis /= np.linalg.norm(axis, axis=1, keepdims=True)
    if not np.isfinite(axis).all():
        raise ValueError(f"Zero-length hinge in {mesh.name}")
    for name, data in (("_PIVOT", pivot), ("_AXIS", axis)):
        y_up = data[:, [0, 2, 1]]
        y_up[:, 2] *= -1
        attr = mesh.attributes.new(name=name, type="FLOAT_VECTOR", domain="POINT")
        attr.data.foreach_set("vector", y_up.repeat(6, axis=0).ravel())


def simplify(obj):
    """Reduce the section counts on fittings, preserving exact animated foil topology."""
    if obj.type == "CURVE":
        obj.data.bevel_resolution = 0 if obj.data.bevel_depth < .012 else 1
        obj.data.resolution_u = min(obj.data.resolution_u, 5)
        for spline in list(obj.data.splines):
            if spline.type != "POLY" or spline.use_cyclic_u or len(spline.points) < 19:
                continue
            # The lattice wires were sampled at twice the resolution of the
            # foil grid. Retain all the original grid intersections.
            points = [p.co.copy() for p in list(spline.points)[::2]]
            if len(spline.points) % 2 == 0:
                points.append(spline.points[-1].co.copy())
            fresh = obj.data.splines.new("POLY")
            fresh.use_smooth = spline.use_smooth
            fresh.points.add(len(points) - 1)
            for point, value in zip(fresh.points, points):
                point.co = value
            obj.data.splines.remove(spline)
        return
    for mod in obj.modifiers:
        if mod.type == "BEVEL":
            mod.segments = 1
            if mod.width < .0032:
                mod.show_viewport = False
    size, count = max(obj.dimensions), len(obj.data.vertices)
    if count >= 100 or (count >= 32 and size < .15):
        dec = obj.modifiers.new("Detail budget", "DECIMATE")
        dec.ratio = .32 if size < .10 else .29 if count >= 1000 else .44


def batch_meshes(scene):
    pivots = joint_pivots()
    joints = {}
    for rig in (anatomist_export, forceps_export, oculars_export):
        parts = rig.register(scene, pivots)
        clashes = joints.keys() & parts.keys()
        if clashes:
            raise ValueError(f"Parts assigned to two joints: {clashes}")
        joints.update(parts)
    buckets = defaultdict(list)
    bpy.ops.object.select_all(action="DESELECT")
    for obj in scene.objects:
        if obj.type not in ("CURVE", "MESH") or obj.users_collection[0].name.startswith("Photography"):
            continue
        key = classify(obj, joints)
        buckets[key].append(obj.name)
        if key in ("Memory", "Thought"):
            hinges(obj.data)
        else:
            simplify(obj)
        obj.select_set(True)
    bpy.context.view_layer.objects.active = bpy.data.objects[buckets["Workshop"][0]]
    bpy.ops.object.convert(target="MESH")
    bpy.ops.object.select_all(action="DESELECT")
    groups = {}
    for label in ("Pointers", "Gauges"):
        groups[label] = bpy.data.objects.new(label, None)
        scene.collection.objects.link(groups[label])
    for key, pivot in pivots.items():
        if not buckets[key]:
            raise ValueError(f"Missing members for joint {key}")
        target = bpy.data.objects.new(key, bpy.data.meshes.new(key))
        groups[key] = target
        scene.collection.objects.link(target)
        target.location = pivot
        if key in CLOCK_HANDS:
            target.parent = groups["Pointers"]
        if key in METERS:
            target.parent = groups["Gauges"]
        target.select_set(True)
        bpy.context.view_layer.objects.active = target
        for name in buckets[key]:
            bpy.data.objects[name].select_set(True)
        bpy.ops.object.join()
        target.select_set(False)
    return groups


def bake_occlusion(scene, obj):
    """Keep local contact shading on the static set while allowing dynamic lighting."""
    scene.render.engine = "CYCLES"
    scene.cycles.device = "CPU"
    scene.cycles.samples = 1
    scene.cycles.use_denoising = False
    layer = obj.data.color_attributes.new(name="Contact", type="FLOAT_COLOR", domain="POINT")
    obj.data.color_attributes.active_color = layer
    matte = bpy.data.materials.new("Bake | ambient")
    matte.use_nodes = True
    tree = matte.node_tree
    ao = tree.nodes.new("ShaderNodeAmbientOcclusion")
    ao.inputs["Distance"].default_value = .18
    ao.samples = 16
    emission = tree.nodes.new("ShaderNodeEmission")
    tree.links.new(ao.outputs["AO"], emission.inputs["Color"])
    tree.links.new(emission.outputs["Emission"], tree.nodes["Material Output"].inputs["Surface"])
    for slot in obj.material_slots:
        slot.link = "OBJECT"
        slot.material = matte
    obj.select_set(True)
    bpy.context.view_layer.objects.active = obj
    result = bpy.ops.object.bake(type="EMIT", target="VERTEX_COLORS")
    if "FINISHED" not in result:
        raise RuntimeError("Baking the static workshop occlusion failed")
    for slot in obj.material_slots:
        slot.link = "DATA"
    colors = np.empty(len(layer.data) * 4, dtype=np.float32)
    layer.data.foreach_get("color", colors)
    colors = colors.reshape(-1, 4)
    if not np.isfinite(colors).all() or np.ptp(colors[:, 0]) < .05:
        raise RuntimeError("No usable occlusion signal found")
    # Quantize the small contrast range for meshopt and retain at least
    # 72% of base reflectance, even under the fittings inside the head.
    colors[:, :3] = (23 + np.rint(9 * np.sqrt(np.clip(colors[:, :3], 0, 1)))) / 32
    colors[:, 3] = 1
    layer.data.foreach_set("color", colors.ravel())


def material_defaults():
    # Drop the Cycles-only grain and use alpha on prism edges and lenses to
    # avoid an additional transmission render pass over the entire workshop.
    for mat in bpy.data.materials:
        tree = mat.node_tree
        if not tree or not (shader := tree.nodes.get("Principled BSDF")):
            continue
        for channel in ("Roughness", "Normal"):
            for link in list(shader.inputs[channel].links):
                tree.links.remove(link)
        shader.inputs["Roughness"].default_value = mat.roughness
        shader.inputs["Transmission Weight"].default_value = 0
        if mat.name in ("glass", "lens"):
            shader.inputs["Alpha"].default_value = .20 if mat.name == "glass" else .85
        mat.use_backface_culling = False


def export():
    if not bpy.app.background:
        raise RuntimeError("Run this export in a separate Blender background process.")
    if not bpy.data.filepath:
        raise RuntimeError("Open the saved Blender project before exporting the workshop.")
    scene = bpy.context.scene
    for other in list(bpy.data.scenes):
        if other != scene:
            bpy.data.scenes.remove(other)
    groups = batch_meshes(scene)
    bake_occlusion(scene, groups["Workshop"])
    for obj in groups.values():
        obj.select_set(True)
    material_defaults()
    # The default 12-bit exponential precision loses thin wires at head height.
    meshopt.EXP_FILTER_BITS = 17
    result = bpy.ops.export_scene.gltf(
        filepath=str(OUTPUT), export_format="GLB", use_selection=True,
        export_yup=True, export_attributes=True, export_animations=False,
        export_vertex_color="ACTIVE", export_texcoords=False, export_cameras=False,
        export_lights=False, export_meshopt_compression_enable=True,
        export_meshopt_extension="EXT_meshopt_compression",
    )
    if "FINISHED" not in result:
        raise RuntimeError("GLB export failed")
    print(f"Wrote {OUTPUT.name} ({OUTPUT.stat().st_size/1e6:.2f} MB)")


if __name__ == "__main__":
    export()
