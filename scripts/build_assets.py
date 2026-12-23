import bpy
import bmesh
import math
import os

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
TEX_DIR = os.path.join(ROOT, "assets", "textures")
OUT_DIR = os.path.join(ROOT, "assets", "models")
os.makedirs(OUT_DIR, exist_ok=True)


def clear_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def make_pbr_material(name, tex_prefix, base_tint=(1.0, 1.0, 1.0, 1.0), metallic=0.0, rough_scale=1.0, uv_scale=(1.0, 1.0)):
    mat = bpy.data.materials.new(name=name)
    mat.use_nodes = True
    nt = mat.node_tree
    nodes = nt.nodes
    links = nt.links
    nodes.clear()

    out = nodes.new("ShaderNodeOutputMaterial")
    out.location = (500, 0)
    bsdf = nodes.new("ShaderNodeBsdfPrincipled")
    bsdf.location = (200, 0)
    bsdf.inputs["Metallic"].default_value = metallic
    links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])

    tex_coord = nodes.new("ShaderNodeTexCoord")
    tex_coord.location = (-600, 0)
    mapping = nodes.new("ShaderNodeMapping")
    mapping.location = (-420, 0)
    mapping.inputs["Scale"].default_value = (uv_scale[0], uv_scale[1], 1.0)
    links.new(tex_coord.outputs["Generated"], mapping.inputs["Vector"])

    diff_path = os.path.join(TEX_DIR, f"{tex_prefix}_Diffuse.jpg")
    rough_path = os.path.join(TEX_DIR, f"{tex_prefix}_Rough.jpg")
    norm_path = os.path.join(TEX_DIR, f"{tex_prefix}_nor_gl.jpg")

    if os.path.exists(diff_path):
        img_d = bpy.data.images.load(diff_path, check_existing=True)
        tex_d = nodes.new("ShaderNodeTexImage")
        tex_d.image = img_d
        tex_d.projection = 'BOX'
        tex_d.projection_blend = 0.25
        tex_d.location = (-180, 220)
        links.new(mapping.outputs["Vector"], tex_d.inputs["Vector"])

        if base_tint != (1.0, 1.0, 1.0, 1.0):
            mix = nodes.new("ShaderNodeMix")
            mix.data_type = 'RGBA'
            mix.blend_type = 'MULTIPLY'
            mix.inputs["Factor"].default_value = 1.0
            mix.inputs[7].default_value = base_tint
            mix.location = (20, 220)
            links.new(tex_d.outputs["Color"], mix.inputs[6])
            links.new(mix.outputs[2], bsdf.inputs["Base Color"])
        else:
            links.new(tex_d.outputs["Color"], bsdf.inputs["Base Color"])

    if os.path.exists(rough_path):
        img_r = bpy.data.images.load(rough_path, check_existing=True)
        img_r.colorspace_settings.name = 'Non-Color'
        tex_r = nodes.new("ShaderNodeTexImage")
        tex_r.image = img_r
        tex_r.projection = 'BOX'
        tex_r.projection_blend = 0.25
        tex_r.location = (-180, -20)
        links.new(mapping.outputs["Vector"], tex_r.inputs["Vector"])

        if rough_scale != 1.0:
            mult = nodes.new("ShaderNodeMath")
            mult.operation = 'MULTIPLY'
            mult.inputs[1].default_value = rough_scale
            mult.use_clamp = True
            mult.location = (20, -20)
            links.new(tex_r.outputs["Color"], mult.inputs[0])
            links.new(mult.outputs["Value"], bsdf.inputs["Roughness"])
        else:
            links.new(tex_r.outputs["Color"], bsdf.inputs["Roughness"])

    if os.path.exists(norm_path):
        img_n = bpy.data.images.load(norm_path, check_existing=True)
        img_n.colorspace_settings.name = 'Non-Color'
        tex_n = nodes.new("ShaderNodeTexImage")
        tex_n.image = img_n
        tex_n.projection = 'BOX'
        tex_n.projection_blend = 0.25
        tex_n.location = (-180, -280)
        links.new(mapping.outputs["Vector"], tex_n.inputs["Vector"])

        nmap = nodes.new("ShaderNodeNormalMap")
        nmap.inputs["Strength"].default_value = 0.7
        nmap.location = (20, -280)
        links.new(tex_n.outputs["Color"], nmap.inputs["Color"])
        links.new(nmap.outputs["Normal"], bsdf.inputs["Normal"])

    return mat


def assign_mat(obj, mat):
    if obj.data.materials:
        obj.data.materials[0] = mat
    else:
        obj.data.materials.append(mat)


def add_cylinder(name, radius, depth, loc, vertices=48, smooth=True, mat=None):
    bpy.ops.mesh.primitive_cylinder_add(vertices=vertices, radius=radius, depth=depth, location=loc)
    obj = bpy.context.active_object
    obj.name = name
    if smooth:
        bpy.ops.object.shade_smooth()
    if mat:
        assign_mat(obj, mat)
    return obj


def add_torus(name, major_r, minor_r, loc, rot=(0, 0, 0), major_seg=64, minor_seg=18, mat=None):
    bpy.ops.mesh.primitive_torus_add(
        major_segments=major_seg,
        minor_segments=minor_seg,
        major_radius=major_r,
        minor_radius=minor_r,
        location=loc,
        rotation=rot,
    )
    obj = bpy.context.active_object
    obj.name = name
    bpy.ops.object.shade_smooth()
    if mat:
        assign_mat(obj, mat)
    return obj


def add_box(name, size, loc, rot=(0, 0, 0), bevel_w=0.02, mat=None):
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=loc, rotation=rot)
    obj = bpy.context.active_object
    obj.name = name
    obj.scale = size
    bpy.ops.object.transform_apply(scale=True)
    if bevel_w > 0:
        bev = obj.modifiers.new("Bevel", type='BEVEL')
        bev.width = bevel_w
        bev.segments = 2
        bpy.ops.object.modifier_apply(modifier=bev.name)
    if mat:
        assign_mat(obj, mat)
    return obj


def export_glb(filepath):
    bpy.ops.export_scene.gltf(
        filepath=filepath,
        export_format='GLB',
        export_apply=True,
        export_materials='EXPORT',
        export_image_format='AUTO',
        export_yup=True,
        export_animations=False,
        export_cameras=False,
        export_lights=False,
        export_normals=True,
        export_tangents=False,
    )
    size_kb = os.path.getsize(filepath) / 1024.0
    print(f"Exported {filepath} ({size_kb:.1f} KB)")


def build_observatory_chamber():
    clear_scene()
    mat_marble = make_pbr_material("MAT-MarbleFloor", "marble_01", base_tint=(0.75, 0.78, 0.88, 1.0), rough_scale=0.65, uv_scale=(4.0, 4.0))
    mat_stone = make_pbr_material("MAT-StonePillar", "stone_wall_04", base_tint=(0.68, 0.65, 0.72, 1.0), rough_scale=0.9, uv_scale=(2.5, 2.5))
    mat_brass = make_pbr_material("MAT-BrassTrim", "metal_plate", base_tint=(0.95, 0.72, 0.28, 1.0), metallic=0.88, rough_scale=0.38, uv_scale=(2.0, 2.0))

    # Main floor & stepped dais (overlapped vertically so no seams)
    add_cylinder("GEO-Floor-Main", 13.5, 0.4, (0, 0, -0.2), vertices=64, smooth=True, mat=mat_marble)
    add_cylinder("GEO-Dais-Outer", 7.2, 0.28, (0, 0, 0.08), vertices=64, smooth=True, mat=mat_stone)
    add_cylinder("GEO-Dais-Inner", 3.6, 0.24, (0, 0, 0.24), vertices=48, smooth=True, mat=mat_marble)
    add_torus("GEO-Dais-BrassRim", 7.22, 0.06, (0, 0, 0.22), mat=mat_brass)
    add_torus("GEO-Inner-BrassRim", 3.62, 0.05, (0, 0, 0.36), mat=mat_brass)

    # 12 Zodiac Marker Plinths around radius 6.2
    for i in range(12):
        angle = (i / 12.0) * math.tau
        px = math.cos(angle) * 6.2
        py = math.sin(angle) * 6.2
        add_box(f"GEO-ZodiacPlinth-{i:02d}", (0.55, 0.55, 0.35), (px, py, 0.30), rot=(0, 0, angle), bevel_w=0.025, mat=mat_stone)
        add_cylinder(f"GEO-ZodiacCap-{i:02d}", 0.22, 0.06, (px, py, 0.48), vertices=24, smooth=True, mat=mat_brass)

    # 6 Tall Observatory Pillars around radius 10.8
    for i in range(6):
        angle = (i / 6.0) * math.tau + math.pi / 6.0
        px = math.cos(angle) * 10.8
        py = math.sin(angle) * 10.8
        add_box(f"GEO-PillarBase-{i}", (1.3, 1.3, 0.5), (px, py, 0.22), rot=(0, 0, angle), bevel_w=0.04, mat=mat_stone)
        add_cylinder(f"GEO-PillarShaft-{i}", 0.44, 5.2, (px, py, 2.9), vertices=24, smooth=True, mat=mat_marble)
        add_torus(f"GEO-PillarRing-{i}", 0.48, 0.06, (px, py, 5.35), mat=mat_brass)
        add_box(f"GEO-PillarCapital-{i}", (1.2, 1.2, 0.42), (px, py, 5.65), rot=(0, 0, angle), bevel_w=0.04, mat=mat_stone)

    # Upper Ring Beam connecting pillars
    add_torus("GEO-UpperRingBeam", 10.8, 0.32, (0, 0, 6.05), major_seg=72, minor_seg=12, mat=mat_stone)
    add_torus("GEO-UpperBrassBand", 10.5, 0.07, (0, 0, 5.95), major_seg=72, minor_seg=12, mat=mat_brass)

    export_glb(os.path.join(OUT_DIR, "observatory_chamber.glb"))


def build_armillary_pedestal():
    clear_scene()
    mat_marble = make_pbr_material("MAT-AltarMarble", "marble_01", base_tint=(0.82, 0.84, 0.92, 1.0), rough_scale=0.5, uv_scale=(2.0, 2.0))
    mat_brass = make_pbr_material("MAT-ArmillaryBrass", "metal_plate", base_tint=(1.0, 0.76, 0.30, 1.0), metallic=0.92, rough_scale=0.30, uv_scale=(2.0, 2.0))
    mat_copper = make_pbr_material("MAT-ArmillaryCopper", "metal_plate", base_tint=(0.88, 0.48, 0.28, 1.0), metallic=0.90, rough_scale=0.35, uv_scale=(2.0, 2.0))

    # Central Pedestal (overlapped)
    add_cylinder("GEO-Pedestal-Base", 1.35, 0.32, (0, 0, 0.16), vertices=32, smooth=True, mat=mat_marble)
    add_cylinder("GEO-Pedestal-Column", 0.72, 1.15, (0, 0, 0.82), vertices=32, smooth=True, mat=mat_marble)
    add_cylinder("GEO-Pedestal-Top", 1.15, 0.24, (0, 0, 1.44), vertices=32, smooth=True, mat=mat_marble)
    add_torus("GEO-Pedestal-Collar", 0.78, 0.06, (0, 0, 1.32), mat=mat_brass)

    # Cradle fork holding the Armillary Sphere (centered at z=2.85)
    add_cylinder("GEO-Cradle-Stem", 0.14, 0.55, (0, 0, 1.72), vertices=20, smooth=True, mat=mat_brass)
    add_torus("GEO-Cradle-Arc", 1.38, 0.055, (0, 0, 2.85), rot=(math.pi / 2, 0, 0), mat=mat_brass)

    # 3 Distinct Armillary Rings (kept as separate named objects for animation in Three.js!)
    add_torus("GEO-Ring-Outer", 1.28, 0.048, (0, 0, 2.85), rot=(math.radians(23.5), 0, 0), mat=mat_brass)
    add_torus("GEO-Ring-Ecliptic", 1.12, 0.045, (0, 0, 2.85), rot=(math.radians(-23.5), math.radians(30), 0), mat=mat_copper)
    add_torus("GEO-Ring-Inner", 0.94, 0.038, (0, 0, 2.85), rot=(math.radians(60), 0, math.radians(45)), mat=mat_brass)

    export_glb(os.path.join(OUT_DIR, "armillary_pedestal.glb"))


def build_astro_telescope():
    clear_scene()
    mat_stone = make_pbr_material("MAT-ScopeStone", "stone_wall_04", base_tint=(0.70, 0.68, 0.75, 1.0), rough_scale=0.85, uv_scale=(1.5, 1.5))
    mat_brass = make_pbr_material("MAT-ScopeBrass", "metal_plate", base_tint=(0.98, 0.74, 0.30, 1.0), metallic=0.92, rough_scale=0.28, uv_scale=(2.0, 2.0))

    add_cylinder("GEO-Scope-Base", 0.55, 0.25, (0, 0, 0.125), vertices=24, smooth=True, mat=mat_stone)
    add_cylinder("GEO-Scope-Post", 0.14, 1.25, (0, 0, 0.80), vertices=20, smooth=True, mat=mat_brass)
    add_torus("GEO-Scope-Joint", 0.18, 0.05, (0, 0, 1.42), rot=(0, math.pi / 2, 0), mat=mat_brass)

    # Angled telescope barrel
    barrel = add_cylinder("GEO-Scope-Barrel", 0.14, 1.75, (0, 0.15, 1.55), vertices=24, smooth=True, mat=mat_brass)
    barrel.rotation_euler = (math.radians(-52), 0, 0)
    lens_rim = add_torus("GEO-Scope-LensRim", 0.16, 0.035, (0, 0.82, 2.08), rot=(math.radians(-52), 0, 0), mat=mat_brass)

    export_glb(os.path.join(OUT_DIR, "astro_telescope.glb"))


if __name__ == "__main__":
    build_observatory_chamber()
    build_armillary_pedestal()
    build_astro_telescope()
    print("ALL BLENDER ASSETS BUILT SUCCESSFULLY!")
