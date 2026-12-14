"""Rebuild the self-contained Blender scene and optionally render selected plates."""
import argparse
from pathlib import Path
import sys

import bpy

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent
sys.path.insert(0, str(HERE))
import body
import face
import kit
import lab
import mind
import optics
import studio


# Width and height in pixels. Keep the entire optical path in the first two plates.
SIZES = {
    "Portrait": (2700, 2520),
    "Workshop": (2880, 2400),
    "Cognition": (2400, 1600),
    "Hands": (2160, 1440),
    "Inspection": (2880, 1800),
    "Profile": (2160, 1800),
    "Microscope": (2160, 1440),
}


def frame(scene, cameras, name, width):
    w, h = SIZES[name]
    scene.camera = cameras[name]
    scene.render.resolution_x = width or w
    scene.render.resolution_y = round(width*h/w) if width else h
    scene.render.filepath = f'//renders/{name}.png'


def arrange_workspace():
    colors = {'Atelier':'COLOR_05', 'Anatomist':'COLOR_04', 'Mind':'COLOR_03',
              'Optics':'COLOR_02', 'Photography':'COLOR_06', 'Rig':'COLOR_08'}
    for collection in bpy.data.collections:
        collection.color_tag = colors.get(collection.name.split()[0], 'NONE')
    for screen in bpy.data.screens:
        for area in screen.areas:
            if area.type != 'VIEW_3D':
                continue
            view = area.spaces.active
            view.overlay.show_overlays = False
            view.region_3d.view_perspective = 'CAMERA'
            view.region_3d.view_camera_zoom = 5
            view.region_3d.view_location = (0, 0, 2.94)
            view.region_3d.view_distance = 9
            view.shading.type = 'SOLID'
            view.shading.light = 'STUDIO'
            view.shading.color_type = 'MATERIAL'
            view.shading.show_cavity = True
            view.shading.cavity_type = 'WORLD'
            view.shading.show_specular_highlight = True


def build(args):
    if not bpy.app.background:
        raise RuntimeError("Run the scene builder in a separate Blender background process.")
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    scene.name = 'Exhalation'
    kit.palette()
    studio.prepare(args.samples, cpu=args.cpu)
    for part in [lab, body, face, optics, mind]:
        part.build()
    studio.atmosphere()
    cameras = studio.cameras()
    bpy.context.view_layer.update()
    print(f'Modelled {len(scene.objects)} objects. Rendering on {scene.cycles.device}.', flush=True)
    frame(scene, cameras, 'Portrait', None)
    if not args.draft:
        # Each view keeps its aspect ratio, but the sets and the models stay linked.
        for name, camera in cameras.items():
            plate = scene if name == 'Portrait' else scene.copy()
            plate.name = camera.name
            plate.use_fake_user = True
            frame(plate, cameras, name, None)
            if plate != scene:
                # The Render Layers node stores a specific scene, even on a linked copy.
                studio.composition(plate)
        arrange_workspace()
        bpy.ops.wm.save_as_mainfile(filepath=str(ROOT / 'Exhalation.blend'), compress=True)
    scene.render.use_persistent_data = True
    output = ROOT / ('drafts' if args.draft else 'renders')
    for name in args.render:
        frame(scene, cameras, name, args.draft)
        scene.render.filepath = str(output / f'{name}.png')
        print(f"Rendering {name}", flush=True)
        bpy.ops.render.render(write_still=True)


def positive_int(value):
    number = int(value)
    if number <= 0:
        raise argparse.ArgumentTypeError("Expected a positive integer.")
    return number


if __name__ == '__main__':
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument('--draft', type=positive_int, metavar='WIDTH', help='Render tests in drafts/ and skip saving the project.')
    cli.add_argument('--cpu', action='store_true', help='Use the CPU for rendering.')
    cli.add_argument('--samples', type=positive_int, default=96)
    cli.add_argument('--render', nargs='+', default=[], choices=tuple(SIZES))
    build(cli.parse_args(sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else []))
