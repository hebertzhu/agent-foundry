#pragma once

#include "CoreMinimal.h"
#include "GameFramework/GameModeBase.h"
#include "GameFramework/HUD.h"
#include "Sunrail.h"
#include "Nightwatch.h"
#include "DriftglassMode.generated.h"

class ACameraActor;
class UProceduralMeshComponent;
class UMaterialInterface;

struct FDriftSpark
{
    FVector P;
    FVector Velocity;
    FLinearColor Tint;
    double Life;
};

UCLASS()
class ADriftglassMode final : public AGameModeBase
{
    GENERATED_BODY()

public:
    ADriftglassMode();
    virtual void BeginPlay() override;
    virtual void Tick(float DeltaSeconds) override;

    Driftglass::Sunrail Rail;
    Driftglass::Nightwatch Watch;
    bool Night = false, Menu = true, Held = false, Pilot = false, Ready = false;
    int32 Frame = 0, Flash = 0, Impact = 0, Trail = 0, RailBest = 0, TowerBest = 0;
    int32 State() const { return Night ? Watch.state : Rail.state; }
    double Seconds = 0.0;
    double Aim = 0.0;
    FString Callout;
    bool Muted = false;

private:
    UPROPERTY() TObjectPtr<AActor> Stage;
    UPROPERTY() TObjectPtr<ACameraActor> Camera;
    UPROPERTY() TObjectPtr<UProceduralMeshComponent> Horizon;
    UPROPERTY() TObjectPtr<UProceduralMeshComponent> Terrain;
    UPROPERTY() TObjectPtr<UProceduralMeshComponent> Motion;
    UPROPERTY() TObjectPtr<UMaterialInterface> Pigment;
    UPROPERTY() TObjectPtr<UMaterialInterface> Glow;
    TArray<FDriftSpark> Sparks;
    double Accumulator = 0.0, Bank = 0.0, AimKey = 0.0, PointerX = -1.0, PointerY = -1.0;
    bool Fire = false, Pulse = false, UseMouse = false;
    int32 Steering = 0, BeamLeft = 0;
    double BeamAngle = 0.0, BeamRange = 0.0;
    FString Replay;
    int32 ElapsedFrames = 0, Still = -1, Closing = -1;
    bool Precise = false, Gallery = false;
    int32 ReelFrom = 0, ReelTo = 0;
    void ReplayFrame();

    UProceduralMeshComponent* CanvasLayer(FName Name);
    void BuildWorld();
    void BeginRun(bool Auto);
    void ShowMenu(bool NextNight);
    void ChangeCamera();
    void Controls(APlayerController* PC);
    void Advance();
    void DrawFrame();
    void Debris(FVector Point, FLinearColor Color, int32 Size);
    void Sound(int32 Id);
    void RenderJourney();
    void RenderDefense();
};

UCLASS()
class ADriftglassHUD final : public AHUD
{
    GENERATED_BODY()

public:
    virtual void DrawHUD() override;
};
