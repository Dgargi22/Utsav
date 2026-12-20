"""
Re-export the existing UTSAV Blender objects as Unity-compatible FBX files.

Run:
  blender --background blender/utsav_assets.blend --python blender/export_unity_assets.py -- --out blender
"""
import bpy
import os
import sys

OUTPUT_DIR = os.environ.get("UTSAV_OUTPUT_DIR", os.path.dirname(os.path.abspath(__file__)))

if "--" in sys.argv:
    extra = sys.argv[sys.argv.index("--") + 1:]
    if "--out" in extra and extra.index("--out") + 1 < len(extra):
        OUTPUT_DIR = extra[extra.index("--out") + 1]


def export_object(obj, output_path):
    for other in bpy.context.view_layer.objects:
        other.select_set(False)
    obj.select_set(True)
    bpy.context.view_layer.objects.active = obj
    result = bpy.ops.export_scene.fbx(
        filepath=output_path,
        use_selection=True,
        object_types={"MESH"},
        global_scale=1.0,
        apply_unit_scale=True,
        apply_scale_options="FBX_SCALE_ALL",
        axis_forward="-Z",
        axis_up="Y",
        bake_space_transform=True,
        use_mesh_modifiers=True,
        mesh_smooth_type="FACE",
        path_mode="AUTO",
    )
    obj.select_set(False)
    if "FINISHED" not in result:
        raise RuntimeError(f"FBX export failed: {output_path}")


def main():
    exported = []
    for obj in bpy.context.scene.objects:
        if obj.type != "MESH" or not obj.name.startswith("UTSAV_"):
            continue
        parts = obj.name.split("_", 2)
        if len(parts) != 3:
            continue
        category, asset_name = parts[1], parts[2]
        folder = os.path.join(os.path.abspath(OUTPUT_DIR), "fbx", category)
        os.makedirs(folder, exist_ok=True)
        output_path = os.path.join(folder, f"{asset_name}.fbx")
        export_object(obj, output_path)
        exported.append(output_path)
    print(f"UTSAV Unity exports: {len(exported)}")
    for path in exported:
        print(path)


main()
