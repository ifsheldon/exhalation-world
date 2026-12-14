# Exhalation

English · [简体中文](README.zh-CN.md) · [Blender workshop](blender/README.md)

For forty years, Mara has finished her song on the stroke of noon.
Today the bell rings a whole line early.
Across town, a scientist sits at a keyboard and finds that only three notes fit where four used to.

**Exhalation** is a pair of bilingual browser games inspired by [Ted Chiang’s short story](https://www.lightspeedmagazine.com/fiction/exhalation/).
You can play either story first.
Both explore the central discovery of the original.

![The two stories under the glass dome of the city](docs/images/home-en.jpg)

## Choose a story

| The Air Post | The Fourth Note |
| --- | --- |
| ![Pip flies past the clock tower to deliver the first letter](docs/images/air-post.jpg) | ![A close view of the moving gold leaves in the workshop](docs/images/fourth-note.jpg) |
| **Start here if you’re new to the city.** Fly as Pip, a mechanical swallow, and carry four letters across the rooftops. Collect memories along the way and choose one for a postcard you can save. | **Step inside the workshop.** Follow seven experiments or explore freely in 3D. Trace the light through the prisms and watch the scientist examine the machinery of a thought. |

## Run locally

Use **Bun** for dependencies and scripts, with **Node.js 22.23.4 or later** available to Astro.
The repository includes the playable model, illustrations, and gallery images.
You only need Blender to change the scene or render new views.

```sh
bun install --frozen-lockfile
bun run dev
```

Open the local URL printed by Astro.
Click a picture, or use the arrow keys and **Enter**.
The workshop requires a browser with WebGL 2 and graphics acceleration.

### Build and play offline

```sh
bun run build
bun run preview
```

- **Web** · Serve `dist/` at the root of a static site. The preview command serves that build locally.
- **Offline** · Open `index.html` in the project root after building. Keep it beside `air-post.html`, `fourth-note.html`, and `gallery.html` for navigation. Each game also opens on its own.

The browser stores each story’s progress separately when local storage is available.
Use the same browser and address to continue playing.
A local file and a hosted page may have separate saves.

## Controls

| Where | Action |
| --- | --- |
| Both games | **L** switches between English and Simplified Chinese. **M** toggles sound. **H** opens help. |
| The Air Post | Hold **Space** to fill Pip’s lung. Steer by tapping, dragging, using the arrow keys or **W A S D**. During flight, **Space** glides to the next target. **B** opens the postbag. |
| The Fourth Note | Drag to orbit, scroll or pinch to zoom, and press **R** to reset the view. In flight, **W A S D** moves and **Q / E** changes height. **J** opens the journal. |
| Gallery | Use **← / →** to change views and open the image for full resolution. |

Both games synthesize music and sound effects in the browser with Web Audio.
The workshop provides visual cues for the musical experiment and a choice of camera transitions.
The Air Post creates your signed postcard locally.

## Working on the project

| Path | Contents |
| --- | --- |
| [src/pages](src/pages) and [src/hall](src/hall) | Astro pages, the animated menu and story selection |
| [src/lib](src/lib) | Page links and shared language preferences |
| [src/games/air-post](src/games/air-post) | Letters, flight, instruments, music and postcard drawing |
| [src/games/fourth-note](src/games/fourth-note) | Three.js workshop, experiments, camera motion, character rig and score |
| [src/gallery](src/gallery) and [public/plates](public/plates) | Bilingual captions and seven full-resolution JPEGs |
| [blender](blender/README.md) | Procedural scene, camera checks, rendering and GLB export |
| [scripts](scripts) | Gallery conversion and standalone HTML packaging |

Run these checks before submitting changes.

```sh
bun run format:check
bun run check
bun run test
bun run build
```

Use `bun run format` to format the web sources.
The tests cover story progression, saved games, language selection, camera controls and the animated rig against the actual GLB.
For visual changes, check both languages and a narrow viewport.

## Credits and licenses

This is an independent project inspired by Ted Chiang’s *Exhalation*.
The [city artwork notes](src/games/air-post/art/README.md) include the image generation prompts.
The workshop geometry and materials are generated in Blender.

- **Code** · [Apache License 2.0](LICENSE), including the Blender scripts.
- **Original creative work and documentation** · [CC BY 4.0](LICENSES/CC-BY-4.0.txt), including artwork, models, music, game text and translations, even when embedded in source files. Credit **Exhalation contributors**, link to the [license](https://creativecommons.org/licenses/by/4.0/) and describe any changes.
- **Third-party works** · The project licenses exclude the original short story and third-party components. See [NOTICE](NOTICE) for details. The build includes dependency notices in `dist/licenses.txt` and in each standalone HTML file.
