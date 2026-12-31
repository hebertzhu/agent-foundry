"""Create project-owned materials for Driftglass. Run from Unreal Editor Python."""
import unreal as ue

root = "/Game/Driftglass/"
editor = ue.get_editor_subsystem(ue.EditorAssetSubsystem)
tools = ue.AssetToolsHelpers.get_asset_tools()
mat = ue.MaterialEditingLibrary


def make(name, scale):
    path = root + name
    if editor.does_asset_exist(path):
        return editor.load_asset(path)
    material = tools.create_asset(name, root.rstrip("/"), ue.Material, ue.MaterialFactoryNew())
    if not material:
        raise RuntimeError("Material not created: " + name)
    material.set_editor_property("shading_model", ue.MaterialShadingModel.MSM_UNLIT)
    material.set_editor_property("two_sided", True)
    color = mat.create_material_expression(material, ue.MaterialExpressionVertexColor, -410, 50)
    gain = mat.create_material_expression(material, ue.MaterialExpressionMultiply, -145, 50)
    gain.set_editor_property("const_b", float(scale))
    if not mat.connect_material_expressions(color, "", gain, "A"):
        raise RuntimeError("No vertex colors: " + name)
    if not mat.connect_material_property(gain, "", ue.MaterialProperty.MP_EMISSIVE_COLOR):
        raise RuntimeError("No emissive output: " + name)
    mat.recompile_material(material)
    if not editor.save_loaded_asset(material):
        raise RuntimeError("Material not saved: " + name)
    return material


for key, factor in (("M_Tint", 1.0), ("M_Flare", 5.25)):
    asset = make(key, factor)
    assert asset and asset.get_path_name() == root + key + "." + key
    assert asset.get_editor_property("two_sided")
    assert asset.get_editor_property("shading_model") == ue.MaterialShadingModel.MSM_UNLIT
    ue.log("DRIFTGLASS_MATERIAL " + asset.get_path_name())
ue.log("DRIFTGLASS_MATERIALS_OK")
