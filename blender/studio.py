"""Light the instrument and photograph it from a set of fixed viewpoints."""

from kit import *
from mind import CORE
from optics import SIGHT, objective


def atmosphere():
    group("Photography | Light")
    scene = bpy.context.scene
    scene.world = bpy.data.worlds.new("Workshop • ambient")
    scene.world.use_nodes = True
    bg = scene.world.node_tree.nodes['Background']
    bg.inputs['Color'].default_value = (.21,.295,.385,1)
    bg.inputs['Strength'].default_value = .115
    # Keep highlights legible in the many different alloys using long reflections.
    def soft(name, loc, target, energy, tint, width, height):
        src = light(name,loc,target,energy,tint,width)
        src.data.shape = 'RECTANGLE'
        src.data.size_y = height
        return src
    soft("Atrium • cool arch",(-4.8,-.25,4.4),(0,0,3),453,(.42,.78,1),2.4,4.6)
    soft("Desk • silk",(1.85,-4.05,4.45),(0,-.24,2.9),121,(1,.76,.51),2.1,3.2)
    soft("Gold • strip",(1.2,2.52,5.77),(0,.1,3.7),390,(1,.59,.26),2.8,.68)
    soft("Gallery • rim",(4.1,1.65,3.55),(.4,0,2.9),255,(.33,.74,1),.84,3.5)
    soft("Lungs • bounce",(-2.6,-4.1,.65),(0,-1.5,-.2),85,(.9,.66,.43),1.68,.56)
    soft("Arcade • skylight",(-2,3.32,6),(-3.25,5.5,2),145,(.35,.62,.79),3.9,.7)
    light("Argon • reflected light",(.26,-.56,4.18),(0,0,3.74),8,(1,.7,.32),.5)
    # A narrow slice of light reaches the lenses through the tall gallery windows.
    ray = light("Raking light",(-5.44,-2.49,5.94), (0,-.16,3.06), 1400,
                (.72,.84,1),.2,'SPOT')
    ray.data.spot_size = .38
    ray.data.spot_blend = .75
    group('Photography | Air')
    haze = bpy.data.materials.new("Haze")
    haze.use_nodes = True
    tree = haze.node_tree
    tree.nodes.remove(tree.nodes.get("Principled BSDF"))
    vol = tree.nodes.new("ShaderNodeVolumeScatter")
    vol.inputs["Color"].default_value = (.48,.73,.85,1)
    vol.inputs["Density"].default_value = .008
    vol.inputs["Anisotropy"].default_value = .33
    tree.links.new(vol.outputs[0],tree.nodes.get('Material Output').inputs['Volume'])
    enclosure = box("Workshop atmosphere",(0,.95,2.15),(12.6,9.8,9.06),haze)
    enclosure.display_type = 'WIRE'
    enclosure.hide_select = True
    rng = random.Random(176)
    glint = material("Dust | glints", "#ffda94", .6, .34, emission=.74)
    for i in range(320):
        loc = (rng.uniform(-3.4,2.2),rng.uniform(-1.6,3.1),rng.uniform(1.18,5.85))
        ball("Mote", loc, rng.uniform(.001,.005), glint if i%3 else 'brass', n=8)


def optics(name, loc, subject, width, fstop, focus=None):
    data = bpy.data.cameras.new(name)
    camera = link(bpy.data.objects.new(name, data))
    camera.location = loc
    delta = Vector(subject)-Vector(loc)
    camera.rotation_euler = delta.to_track_quat('-Z','Y').to_euler()
    data.sensor_width = 36
    data.lens = 36 * delta.length / width
    data.dof.use_dof = True
    data.dof.focus_distance = delta.normalized().dot(Vector(focus or subject)-Vector(loc))
    data.dof.aperture_fstop = fstop
    data.dof.aperture_blades = 9
    data.passepartout_alpha = 1
    data.display_size = .3
    return camera


def cameras():
    group("Photography | Plates")
    eye = objective(-1) + .008*SIGHT
    focus = eye + .128*(CORE-eye).normalized()
    microscopic = optics("07   /   Through the microscope",eye,focus,.166,12)
    microscopic.data.clip_start = .001
    microscopic.data.display_size = .018
    return {
        "Portrait": optics("01   /   The anatomist", (6.39,-8.75,5.25), (0,-.06,2.905), 6.9, .58, (0,-.12,3.40)),
        "Workshop": optics("02   /   Six days of air", (7.23,-13.6,4.74), (0,0,1.35), 12.66, 1.12),
        "Cognition": optics("03   /   The cognition engine", (2.21,-2.56,5.48), (0,0,3.60), 1.82, 1.68, (.11,-.18,3.77)),
        "Hands": optics("04   /   Remote hands", (2.34,-3.94,2.8), (.86,-1.44,1.23), 2.34, 1.7),
        "Inspection": optics("05   /   The inspection", (6.92,-5.68,4.6), (0,-.04,3.39), 4.59, .54, (0,-.14,3.5)),
        "Profile": optics("06   /   Optical path", (10.67,-3.98,3.94), (0,-.01,3.05), 7.61, .93),
        "Microscope": microscopic,
    }


def composition(scene):
    comp = bpy.data.node_groups.new("Halation • lens diffusion", "CompositorNodeTree")
    # A linked scene copy already has an effect, initially using the original tree.
    effects = scene.compositor_effects
    effect = effects.active or effects.new("Scene Effect")
    effect.node_group = comp
    comp.interface.new_socket(name='Image',in_out='OUTPUT',socket_type='NodeSocketColor')
    nodes = comp.nodes
    src = nodes.new('CompositorNodeRLayers')
    src.scene = scene
    src.location = (-480,0)
    fog = nodes.new('CompositorNodeGlare')
    fog.location = (-190,0)
    fog.inputs['Type'].default_value = 'Fog Glow'
    fog.inputs['Threshold'].default_value = 1.9
    fog.inputs['Strength'].default_value = .21
    fog.inputs['Size'].default_value = .47
    out = nodes.new('NodeGroupOutput')
    out.location = (100,0)
    comp.links.new(src.outputs['Image'], fog.inputs['Image'])
    comp.links.new(fog.outputs['Image'], out.inputs['Image'])


def compute_device():
    prefs = bpy.context.preferences.addons['cycles'].preferences
    for api in ('METAL','OPTIX','HIP','ONEAPI','CUDA'):
        try:
            prefs.compute_device_type = api
        except TypeError:
            continue
        devices = prefs.get_devices_for_type(api)
        if any(d.type==api for d in devices):
            for device in devices:
                device.use = device.type==api
            return 'GPU'
    return 'CPU'


def prepare(samples, *, cpu):
    s = bpy.context.scene
    s.render.engine = 'CYCLES'
    s.cycles.device = 'CPU' if cpu else compute_device()
    s.cycles.samples = samples
    s.cycles.use_denoising = True
    s.cycles.max_bounces = 7
    s.cycles.diffuse_bounces = 2
    s.cycles.glossy_bounces = 4
    s.cycles.transmission_bounces = 6
    s.cycles.sample_clamp_indirect = 4
    s.cycles.adaptive_threshold = .015
    s.cycles.blur_glossy = .45
    s.cycles.preview_samples = 24
    s.view_settings.view_transform = 'AgX'
    s.view_settings.look = 'AgX - Medium High Contrast'
    s.view_settings.exposure = -.51
    s.render.image_settings.file_format = 'PNG'
    s.render.image_settings.color_mode = 'RGB'
    s.render.image_settings.color_depth = '16'
    # Blender writes metadata into PNG files even when no overlay is visible.
    s.render.use_stamp_filename = False
    s.render.use_stamp_hostname = False
    s.render.use_stamp_date = False
    s.render.use_stamp_render_time = False
    s.render.resolution_percentage = 100
    s.render.film_transparent = False
    s.unit_settings.system = 'METRIC'
    s.unit_settings.scale_length = .25
    composition(s)
