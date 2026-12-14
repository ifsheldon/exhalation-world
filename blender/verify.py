"""Check linked views after reopening the saved file with Blender in background mode."""
from pathlib import Path
import sys

import bpy

sys.path.insert(0, str(Path(__file__).resolve().parent))
from build import SIZES


def check_file():
    if not bpy.data.filepath:
        raise RuntimeError("Open the saved Blender project before running this check.")
    scenes = list(bpy.data.scenes)
    if len(scenes) != len(SIZES):
        raise RuntimeError(f"Expected {len(SIZES)} saved views, found {len(scenes)}.")
    shared = set(bpy.context.scene.objects)
    for scene in scenes:
        if scene.camera is None or scene.camera.name not in scene.objects:
            raise RuntimeError(f"{scene.name} has no linked camera.")
        if set(scene.objects) != shared:
            raise RuntimeError(f"{scene.name} no longer shares the original set.")
        # A copied compositor can silently render the first scene with the wrong camera.
        effect = scene.compositor_effects.active
        tree = effect.node_group if effect and effect.enable_for_render else None
        inputs = [node.scene for node in tree.nodes if node.type == 'R_LAYERS'] if tree else []
        if inputs != [scene]:
            raise RuntimeError(f"{scene.name} needs its own Render Layers source.")
    sizes = {Path(s.render.filepath).stem: (s.render.resolution_x, s.render.resolution_y) for s in scenes}
    if sizes != SIZES or len({s.camera for s in scenes}) != len(scenes):
        raise RuntimeError("Each saved view must have a distinct camera and the matching output format.")
    print(f"Verified {len(scenes)} cameras, their compositors, and {len(shared)} shared objects.")


if __name__ == '__main__':
    check_file()
