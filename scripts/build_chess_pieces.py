import bpy
import math
import os

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
TEX_DIR = os.path.join(ROOT, "assets", "textures")
OUT_DIR = os.path.join(ROOT, "assets", "models")
os.makedirs(OUT_DIR, exist_ok=True)


def clear_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def make_pbr(name, tex_prefix, tint=(1, 1, 1, 1), metallic=0.0, rough_scale=1.0):
    mat = bpy.data.materials.new(name=name)
    mat.use_nodes = True
    nt = mat.node_tree
    nodes, links = nt.nodes, nt.links
    nodes.clear()
    out = nodes.new("ShaderNodeOutputMaterial")
    bsdf = nodes.new("ShaderNodeBsdfPrincipled")
    bsdf.inputs["Metallic"].default_value = metallic
    links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])

    tc = nodes.new("ShaderNodeTexCoord")
    mp = nodes.new("ShaderNodeMapping")
    links.new(tc.outputs["Generated"], mp.inputs["Vector"])

    d_path = os.path.join(TEX_DIR, f"{tex_prefix}_Diffuse.jpg")
    r_path = os.path.join(TEX_DIR, f"{tex_prefix}_Rough.jpg")
    if os.path.exists(d_path):
        td = nodes.new("ShaderNodeTexImage")
        td.image = bpy.data.images.load(d_path, check_existing=True)
        td.projection = 'BOX'
        links.new(mp.outputs["Vector"], td.inputs["Vector"])
        mix = nodes.new("ShaderNodeMix")
        mix.data_type = 'RGBA'
        mix.blend_type = 'MULTIPLY'
        mix.inputs["Factor"].default_value = 1.0
        mix.inputs[7].default_value = tint
        links.new(td.outputs["Color"], mix.inputs[6])
        links.new(mix.outputs[2], bsdf.inputs["Base Color"])
    if os.path.exists(r_path):
        tr = nodes.new("ShaderNodeTexImage")
        tr.image = bpy.data.images.load(r_path, check_existing=True)
        tr.image.colorspace_settings.name = 'Non-Color'
        tr.projection = 'BOX'
        links.new(mp.outputs["Vector"], tr.inputs["Vector"])
        mult = nodes.new("ShaderNodeMath")
        mult.operation = 'MULTIPLY'
        mult.inputs[1].default_value = rough_scale
        mult.use_clamp = True
        links.new(tr.outputs["Color"], mult.inputs[0])
        links.new(mult.outputs["Value"], bsdf.inputs["Roughness"])
    return mat


def assign(obj, mat):
    obj.data.materials.append(mat)


def cyl(name, r, d, loc, mat, seg=28):
    bpy.ops.mesh.primitive_cylinder_add(vertices=seg, radius=r, depth=d, location=loc)
    o = bpy.context.active_object
    o.name = name
    bpy.ops.object.shade_smooth()
    assign(o, mat)
    return o


def torus(name, R, r, loc, mat):
    bpy.ops.mesh.primitive_torus_add(major_radius=R, minor_radius=r, location=loc)
    o = bpy.context.active_object
    o.name = name
    bpy.ops.object.shade_smooth()
    assign(o, mat)
    return o


def export_glb(path):
    bpy.ops.export_scene.gltf(
        filepath=path,
        export_format='GLB',
        export_apply=True,
        export_materials='EXPORT',
        export_image_format='AUTO',
        export_yup=True,
        export_cameras=False,
        export_lights=False,
    )
    print(f"Exported {path} ({os.path.getsize(path)/1024:.1f} KB)")


def build_graha_chess_piece():
    clear_scene()
    mat_gold = make_pbr("MAT-ChessGold", "metal_plate", tint=(1.0, 0.78, 0.30, 1.0), metallic=0.92, rough_scale=0.32)
    mat_marble = make_pbr("MAT-ChessMarble", "marble_01", tint=(0.85, 0.88, 0.96, 1.0), metallic=0.0, rough_scale=0.45)

    cyl("GEO-ChessBase", 0.34, 0.12, (0, 0, 0.06), mat_marble)
    torus("GEO-ChessBaseRim", 0.33, 0.035, (0, 0, 0.12), mat_gold)
    cyl("GEO-ChessStem", 0.15, 0.45, (0, 0, 0.34), mat_marble)
    torus("GEO-ChessCollar", 0.21, 0.03, (0, 0, 0.56), mat_gold)
    cyl("GEO-ChessCrown", 0.24, 0.14, (0, 0, 0.65), mat_gold)
    bpy.ops.mesh.primitive_uv_sphere_add(radius=0.18, location=(0, 0, 0.86))
    orb = bpy.context.active_object
    orb.name = "GEO-ChessOrb"
    bpy.ops.object.shade_smooth()
    assign(orb, mat_gold)

    export_glb(os.path.join(OUT_DIR, "graha_piece.glb"))


def build_rashi_emblem():
    clear_scene()
    mat_stone = make_pbr("MAT-RashiStone", "stone_wall_04", tint=(0.72, 0.70, 0.78, 1.0), metallic=0.0, rough_scale=0.8)
    mat_brass = make_pbr("MAT-RashiBrass", "metal_plate", tint=(0.98, 0.74, 0.28, 1.0), metallic=0.9, rough_scale=0.35)

    cyl("GEO-RashiPad", 0.44, 0.10, (0, 0, 0.05), mat_stone, seg=6)
    torus("GEO-RashiRing", 0.42, 0.03, (0, 0, 0.10), mat_brass)
    export_glb(os.path.join(OUT_DIR, "rashi_emblem.glb"))


if __name__ == "__main__":
    build_graha_chess_piece()
    build_rashi_emblem()
