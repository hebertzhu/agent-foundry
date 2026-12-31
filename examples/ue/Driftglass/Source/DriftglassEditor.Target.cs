using UnrealBuildTool;

public class DriftglassEditorTarget : TargetRules
{
    public DriftglassEditorTarget(TargetInfo target) : base(target)
    {
        Type = TargetType.Editor;
        DefaultBuildSettings = BuildSettingsVersion.V8;
        IncludeOrderVersion = EngineIncludeOrderVersion.Unreal5_9;
        ExtraModuleNames.Add("Driftglass");
    }
}
