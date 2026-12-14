# City paintings for The Air Post

The five original panoramas were generated with OpenAI image generation.
The dawn painting served as the visual reference for the other four, and the game embeds JPEG copies of all five.
The code in [sky.ts](../sky.ts) draws the flight paths and particles and renders the articulated courier from [swift.ts](../swift.ts) over these paintings.
The game does not contact an image service.

## Shared prompt

Each prompt was the following paragraph followed by the scene paragraph below.

```text
Use case: illustration-story. Asset type: original game environmental matte painting. High-resolution extra-wide 2:1 panoramic landscape, edge to edge. An exceptionally beautiful hand-painted animated feature background with luminous atmosphere, lyrical European retrofuturist city architecture, delicate architectural ink linework, dry gouache, nuanced painted light and textured gradients. Richly composed illustration for adults, believable otherworldly industrial era. The warm pale stone buildings have unusual verdigris cupolas, vents and fine curling brass pipework instead of chimneys. The whole world is under a truly gigantic barely perceptible glass dome, with a few very delicate elegant curved support ribs arcing across the vast open sky far above, fading into luminous haze. No text or typography at all, no borders, no UI, no people, no birds, no flying objects, no vehicles, no foreground framing overlay, no heavy vignette. A backdrop for a flying game, leave the upper half and centre relatively open and airy with low contrast, plenty of room for movement.
```

## [dawn.jpg](dawn.jpg)

```text
A breathtaking peach-and-apricot sunrise above an impossibly lovely city of air. We soar high, up above roof level. Layer upon layer of fantastical Central European rooftops, ivory plaster and dark petrol-blue roofs and sea-green domes tumble away in the warm mist. Industrial copper pipes bridge across the lower city like arteries. Composition is very asymmetrical: on the RIGHT EDGE an exquisite tall pneumatic post office of ivory and copper with an oxidized turquoise steeply domed attached tower, small red windsock, visible round brass pneumatic tubes, warmly lit by the sunrise, silhouette up to 20% from the top, a landmark. At lower left layers of dark blue shadowed rooftops. The upper left two thirds are soft, light and luminous airy sky with wispy peach clouds edged in cream, a beautiful pool of pale golden light in the middle above the skyline. One or two trails of white steam. Warm gold rims opposing teal-blue shadows, a few vermilion accents. Wonderful sense of depth and gentle morning, elegant restraint.
```

## [clock.jpg](clock.jpg)

```text
The clock district at high noon. Brilliant clear turquoise blue sky with majestic banks of warm white sunlit cumulus clouds, light pouring from upper left. We soar among the upper spires of a city mechanical orchestra. At 82% from left a truly magnificent monumental golden clock face with filigree brass hands in an ornate soaring blue and copper belfry. Its dial is visible at 41% of image height. No lettering or numbers, only brass ticks. At the very left edge, part of another clock tower framing the shot. A few smaller sibling towers punctuate a lyrical deep perspective across a vast city square of domes far below. An overhead conductor's wire stretched across the lower-edge rooftops with vibrant coral pennants. An uplifting Mediterranean day, warm gold rims against bright cobalt-blue shadows. Keep the sky wide and open for the courier flight. In the style of the reference but in a different district. Do not repeat the same layout of buildings.
```

## [mind.jpg](mind.jpg)

```text
At the late-afternoon workshop district. A small mechanical bird's-eye view. We're flying through a vast sun-drenched open-sided glasshouse observatory, high up on a hill OVERLOOKING the city. Golden hour, low sunlight streaming through curving ornate arched windows, glimmering dust in the amber light, distant glowing domed city visible through glass. Splendid art nouveau dark teal wrought iron framing only at extreme outer edges. Foreground along the bottom edge a workbench covered in glass flasks, paper sketches, unfurled brass wire coils, scattered gold leaves, no text. At x 83% on the right, an enormous beautiful intricate Victorian brass binocular microscope leans over an array of fine gold foil leaves, complex gleaming coils and lenses, against the glass. The centre vista is open light and spacious. Sense of quiet discovery, warm amber-citron hues against deep green shadows. Same illustration style and fictional world as reference but a very different location and camera.
```

## [reservoir.jpg](reservoir.jpg)

```text
The great reservoir at twilight in the same world, completely new view. Panoramic wide-angle bird's eye view of a stunning deep blue industrial gorge in the city, descending in huge successive concentric terraces, disappearing into luminous blue mists. Large elegant gilded brass air storage tanks and many massive polished copper pipes go downwards through the terraces. At 82% on the right a splendid gigantic art nouveau pump house with a single giant softly illuminated golden analog pressure gauge, tanks and pipes. On the left a wrought iron viaduct and great coils of shining copper pipes. In the middle far distance a skyline with thousands of tiny orange lights against a rose-red sunset horizon and indigo sky under the glass dome. A deep, vertiginous view with shafts of soft diffused light and steam, strong sense of awe. Cool blue and violet shadows contrasting with tiny warm orange lights. Same illustration style as reference but different altitude, buildings and composition.
```

## [night.jpg](night.jpg)

```text
A magical night flight far above the same glorious domed city as reference. We see an absolutely vast panoramic sea of twinkling amber street lamps and illuminated windows below, like a map dotted with gold, all the way to the horizon. A beautiful dark blue sky through the immense glass dome, reflected pinprick lights in arcs tracing the glass, the faint curved ribs of the dome meet overhead, no moon. At x 82%, an elegant ivory and verdigris spire topped by a radiant circular glass beacon like a lighthouse in the night, with an open balcony and a few small red pennants below. Spectacular clouds of mist, blue moonlight, the warm lights of the city reflected in the gleaming copper pipes below. Dreamy sense of wonder, depth, deep sapphire and night blue, indigo shadows and radiantly warm pools of light. The final image of a beloved city that could almost be a constellation. Same illustration style as reference but a very high panoramic aerial view and different buildings.
```
