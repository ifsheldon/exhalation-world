# Building the workshop

[简体中文](README.zh-CN.md) · [Back to the games](../README.md)

![The anatomist looks through brass eyepieces beneath the six suspended memory assemblies](../docs/images/anatomist.jpg)

The Blender project captures one moment in the inspection.
Six memory assemblies hang above the anatomist, leaving the central mechanism exposed.
Seven cameras share the same set of 5,200 objects, from the row of air cylinders to the hinges on the gold leaves.

## Rebuild the scene

Use Blender 5.3.1 with its bundled Python, NumPy and glTF exporter.
Run these commands from the repository root with `blender` on your path.
The web game already includes [workshop.glb](../src/games/fourth-note/workshop.glb).

**Save manual edits separately.**
A full build writes `Exhalation.blend` and overwrites any views selected for rendering.
To try a change without replacing the project, render a small draft first.

```sh
blender -b --factory-startup --python-exit-code 1 -P blender/build.py -- --draft 960 --samples 12 --cpu --render Portrait
```

Open `drafts/Portrait.png` to inspect the result.
To build the editable scene and check the saved cameras, shared objects, output sizes and compositors, run the following commands.

```sh
blender -b --factory-startup --python-exit-code 1 -P blender/build.py
blender -b Exhalation.blend --python-exit-code 1 -P blender/verify.py
```

In Blender, switch views with the scene selector and use **F12** for a Cycles render.
The file opens in solid shading.

## Render the gallery

```sh
blender -b --factory-startup --python-exit-code 1 -P blender/build.py -- --render Portrait Workshop Cognition Hands Inspection Profile Microscope
bun run plates
```

The first command rebuilds the scene and renders 16-bit PNGs to `renders/` with up to 96 samples.
After [installing the web dependencies](../README.md#run-locally), the second command reads all seven PNGs, strips metadata and updates the full-resolution JPEGs and the workshop cover.
The raw renders, drafts and editable Blender file stay local.

| View | Subject | Pixels |
| --- | --- | --- |
| [Portrait](../public/plates/Portrait.jpg) | The face clamp, open head and suspended memory banks | 2700 × 2520 |
| [Workshop](../public/plates/Workshop.jpg) | Twelve air cylinders, the manifold and the clock | 2880 × 2400 |
| [Cognition](../public/plates/Cognition.jpg) | Gold vanes and copper feeds | 2400 × 1600 |
| [Hands](../public/plates/Hands.jpg) | The articulated fingers on the controls | 2160 × 1440 |
| [Inspection](../public/plates/Inspection.jpg) | Eyepieces and the connections to the head | 2880 × 1800 |
| [Profile](../public/plates/Profile.jpg) | The four prisms and the rear microscope | 2160 × 1800 |
| [Microscope](../public/plates/Microscope.jpg) | The wire lattice seen from the left objective | 2160 × 1440 |

## Export the animated model

```sh
blender -b Exhalation.blend --python-exit-code 1 -P blender/export_workshop.py
bun run test
bun run build
```

The exporter uses the active scene and replaces `src/games/fourth-note/workshop.glb`.
It groups the moving parts, assigns joint pivots and stores a hinge axis for each gold leaf.
The Blender source stays unchanged during export.

When changing geometry in [mind.py](mind.py), preserve the six vertices of each foil and the first two vertices that define its hinge.
The runtime [inspection](../src/games/fourth-note/inspection.ts) coordinates the arms, oculars and forceps.
The [rig tests](../src/games/fourth-note/rig.test.ts) load the exported GLB to check the moving parts against one another.
