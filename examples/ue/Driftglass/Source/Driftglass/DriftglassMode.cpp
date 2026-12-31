#include "DriftglassMode.h"
#include "Facet.h"
#include "Camera/CameraActor.h"
#include "Camera/CameraComponent.h"
#include "Components/AudioComponent.h"
#include "Engine/World.h"
#include "GameFramework/PlayerController.h"
#include "Kismet/GameplayStatics.h"
#include "Materials/MaterialInterface.h"
#include "Misc/CommandLine.h"
#include "Misc/Parse.h"
#include "Sound/SoundWaveProcedural.h"
#include "UnrealClient.h"

using namespace Facet;

ADriftglassMode::ADriftglassMode()
{
    PrimaryActorTick.bCanEverTick = true;
    PrimaryActorTick.bStartWithTickEnabled = true;
    PrimaryActorTick.TickGroup = TG_PostUpdateWork;
    DefaultPawnClass = nullptr;
    HUDClass = ADriftglassHUD::StaticClass();
}

UProceduralMeshComponent* ADriftglassMode::CanvasLayer(FName Name)
{
    auto* Mesh = NewObject<UProceduralMeshComponent>(Stage, Name);
    Mesh->SetupAttachment(Stage->GetRootComponent());
    Mesh->SetCollisionEnabled(ECollisionEnabled::NoCollision);
    Mesh->SetCanEverAffectNavigation(false);
    Mesh->SetCastShadow(false);
    Mesh->SetMaterial(0, Pigment);
    Mesh->SetMaterial(1, Glow);
    Mesh->RegisterComponent();
    return Mesh;
}

void ADriftglassMode::BeginPlay()
{
    Super::BeginPlay();
    Pigment = LoadObject<UMaterialInterface>(nullptr, TEXT("/Game/Driftglass/M_Tint.M_Tint"));
    Glow = LoadObject<UMaterialInterface>(nullptr, TEXT("/Game/Driftglass/M_Flare.M_Flare"));
    if (!Pigment || !Glow)
    {
        UE_LOG(LogTemp, Error, TEXT("Driftglass material missing. Run Tools/materials.py in Unreal Editor."));
        return;
    }
    Stage = GetWorld()->SpawnActor<AActor>();
    auto* Root = NewObject<USceneComponent>(Stage, TEXT("Driftglass"));
    Stage->SetRootComponent(Root);
    Root->RegisterComponent();
    Horizon = CanvasLayer(TEXT("Scenery"));
    Terrain = CanvasLayer(TEXT("Course"));
    Motion = CanvasLayer(TEXT("Actors"));
    Camera = GetWorld()->SpawnActor<ACameraActor>();
    UCameraComponent* Lens = Camera->GetCameraComponent();
    Lens->SetConstraintAspectRatio(false);
    Lens->bOverrideAspectRatioAxisConstraint = true;
    Lens->SetAspectRatioAxisConstraint(AspectRatio_MaintainXFOV);
    auto& Post = Lens->PostProcessSettings;
    Post.bOverride_AutoExposureMethod = true;
    Post.AutoExposureMethod = AEM_Manual;
    Post.bOverride_AutoExposureBias = true;
    Post.AutoExposureBias = 0.f;
    Post.bOverride_AutoExposureApplyPhysicalCameraExposure = true;
    Post.AutoExposureApplyPhysicalCameraExposure = false;
    Post.bOverride_BloomIntensity = true;
    Post.BloomIntensity = .56f;
    Post.bOverride_BloomThreshold = true;
    Post.BloomThreshold = 1.06f;
    Post.bOverride_VignetteIntensity = true;
    Post.VignetteIntensity = .24f;
    Muted = FParse::Param(FCommandLine::Get(), TEXT("NoSound"));
    FParse::Value(FCommandLine::Get(), TEXT("DriftDemo="), Replay);
    FParse::Value(FCommandLine::Get(), TEXT("DriftStill="), Still);
    Precise = FParse::Param(FCommandLine::Get(), TEXT("DriftFixed"));
    Gallery = Replay == TEXT("Tour");
    if (Precise && !Replay.IsEmpty())
    {
        FParse::Value(FCommandLine::Get(), TEXT("DriftFrom="), ReelFrom);
        FParse::Value(FCommandLine::Get(), TEXT("DriftTo="), ReelTo);
        ReelTo = FMath::Clamp(ReelTo, 0, ReelFrom + 1200);
    }
    Ready = true;
    ShowMenu(Replay.Contains(TEXT("Watch")));
    if (!Gallery && !Replay.IsEmpty() && !Replay.EndsWith(TEXT("Menu")))
        BeginRun(!Replay.EndsWith(TEXT("Idle")));
    ChangeCamera();
    DrawFrame();
    UE_LOG(LogTemp, Display, TEXT("DRIFTGLASS_READY layers=3 materials=2 fixed=%d"), Precise);
}

void ADriftglassMode::ShowMenu(bool NextNight)
{
    Night = NextNight;
    BeginRun(false);
    Menu = true;
    BuildWorld();
}
void ADriftglassMode::BeginRun(bool Auto)
{
    Rail.Reset();
    Watch.Reset();
    Pilot = Auto;
    Menu = false;
    Held = false;
    UseMouse = false;
    Pulse = false;
    Fire = false;
    Frame = 0;
    Steering = 0;
    Flash = 0;
    Impact = 0;
    BeamLeft = 0;
    Trail = 0;
    Aim = 0.;
    AimKey = 0.;
    Bank = 0.;
    Seconds = 0.;
    Accumulator = 0.;
    PointerX = PointerY = -1.;
    Sparks.Reset();
    Callout.Reset();
}

void ADriftglassMode::ChangeCamera()
{
    auto* PC = GetWorld()->GetFirstPlayerController();
    if (!PC)
        return;
    if (PC->PlayerInput && PC->GetViewTarget() != Camera)
    {
        PC->bAutoManageActiveCameraTarget = false;
        PC->SetViewTarget(Camera);
        FInputModeGameAndUI Mode;
        Mode.SetLockMouseToViewportBehavior(EMouseLockMode::DoNotLock);
        Mode.SetHideCursorDuringCapture(false);
        PC->SetInputMode(Mode);
    }
    PC->bShowMouseCursor = Menu || (!Pilot && (Night || State() != 0 || Held));
    int32 W = 0, H = 0;
    PC->GetViewportSize(W, H);
    const double Aspect = H > 0 ? double(W) / H : 16. / 9.;
    const double Hit = FMath::Min(1., Impact / 18.);
    const double NoiseX = FMath::Sin(Frame * 2.31) * Hit;
    const double NoiseY = FMath::Cos(Frame * 2.07) * Hit;
    double Tan = 0.;
    FVector Eye;
    FRotator Facing;
    if (Night)
    {
        const double Back = Menu ? 29. : 23.;
        Eye = V(-Back + .19 * NoiseX, .2 * NoiseY, Menu ? 48. : 73.);
        const V Target(Menu ? 0. : -1.9, Menu ? -12. : 0., 0.);
        Facing = (Target - Eye).Rotation();
        Tan = (Menu ? .487 : .464) * FMath::Max(1.45, Aspect);
    }
    else
    {
        const double Move = Rail.x * 4.1;
        const double Kick = FMath::Clamp(Rail.boost / 12., 0., 1.);
        Eye = Menu ? V(-9.34, -1.0, 3.97) : V(-10.2 - Kick * .46, Move * .62 + .12 * NoiseX, 5.36 + .16 * NoiseY);
        Facing = Menu ? FRotator(-6.35, -9.6, 0.) : FRotator(-10.7 + .34 * NoiseX, 0., Bank * 1.9);
        Tan = FMath::Max(.82, .473 * Aspect) + Kick * .115;
    }
    Camera->GetCameraComponent()->SetFieldOfView(float(FMath::Atan(Tan) * 360. / (Turn * .5)));
    Camera->SetActorLocationAndRotation(Eye * 100., Facing);
}

void ADriftglassMode::Controls(APlayerController* PC)
{
    auto Press = [PC](FKey Key) { return PC->WasInputKeyJustPressed(Key); };
    auto Down = [PC](FKey Key) { return PC->IsInputKeyDown(Key); };
    const bool Left = Press(EKeys::A) || Press(EKeys::Left) || Press(EKeys::Gamepad_DPad_Left);
    const bool RightKey = Press(EKeys::D) || Press(EKeys::Right) || Press(EKeys::Gamepad_DPad_Right);
    const bool Start = Press(EKeys::Enter) || Press(EKeys::SpaceBar) || Press(EKeys::Gamepad_FaceButton_Bottom);
    if (Press(EKeys::M))
        Muted = !Muted;
    if (Press(EKeys::BackSpace) || Press(EKeys::Escape) || Press(EKeys::Gamepad_FaceButton_Right))
    {
        if (Menu)
            FPlatformMisc::RequestExit(false);
        else
            ShowMenu(Night);
        return;
    }
    if (Menu)
    {
        if (Press(EKeys::One))
            ShowMenu(false);
        else if (Press(EKeys::Two))
            ShowMenu(true);
        else if (Left || RightKey || Press(EKeys::Tab))
            ShowMenu(!Night);
        double MouseX = 0, MouseY = 0;
        int32 W = 0, H = 0;
        PC->GetViewportSize(W, H);
        const double Scale = FMath::Min(W / 1280., H / 720.);
        const bool Click = Press(EKeys::LeftMouseButton) && PC->GetMousePosition(MouseX, MouseY) && Scale > 0;
        const double RelX = MouseX / FMath::Max(.1, Scale) - 76.;
        const double RelY = (MouseY - H * .5) / FMath::Max(.1, Scale) + 274.;
        if (Click && RelX >= 0 && RelX <= 405 && RelY > 493 && RelY < 539)
            ShowMenu(RelX >= 169);
        const bool PlayClick = Click && RelX >= 0 && RelX <= 415 && RelY >= 399 && RelY <= 478;
        if (Start || Press(EKeys::V) || PlayClick)
        {
            BeginRun(Press(EKeys::V) || (PlayClick && RelX > 230));
            Sound(0);
        }
        return;
    }
    if (Press(EKeys::R) || (State() && (Start || Press(EKeys::LeftMouseButton))))
    {
        BeginRun(false);
        return;
    }
    if (State())
        return;
    if (Press(EKeys::P) || Press(EKeys::Gamepad_Special_Right))
        Held = !Held;
    if (Held || Pilot)
        return;
    if (!Night)
    {
        if (Left)
            Steering = -1;
        if (RightKey)
            Steering = 1;
        if (Press(EKeys::SpaceBar) || Press(EKeys::LeftShift) || Press(EKeys::Gamepad_FaceButton_Bottom))
            Pulse = true;
        return;
    }
    double MouseX = 0., MouseY = 0.;
    if (PC->GetMousePosition(MouseX, MouseY))
    {
        if (PointerX >= 0. && (FMath::Abs(MouseX - PointerX) + FMath::Abs(MouseY - PointerY) > .1))
            UseMouse = true;
        PointerX = MouseX;
        PointerY = MouseY;
    }
    AimKey = double(Down(EKeys::D) || Down(EKeys::Right)) - double(Down(EKeys::A) || Down(EKeys::Left));
    if (AimKey != 0.)
        UseMouse = false;
    else if (Down(EKeys::LeftMouseButton))
        UseMouse = true;
    if (UseMouse)
    {
        V P, D;
        if (PC->DeprojectMousePositionToWorld(P, D) && D.Z < -.04)
        {
            const V AimPoint = P + D * ((155. - P.Z) / D.Z);
            if (AimPoint.Size2D() > 40.)
                Aim = FMath::Atan2(AimPoint.Y, AimPoint.X) * 360. / Turn;
        }
    }
    const double StickX = PC->GetInputAnalogKeyState(EKeys::Gamepad_LeftX);
    const double StickY = PC->GetInputAnalogKeyState(EKeys::Gamepad_LeftY);
    if (StickX * StickX + StickY * StickY > .11)
    {
        Aim = FMath::Atan2(StickX, StickY) * 360. / Turn;
        UseMouse = false;
    }
    Fire = Down(EKeys::LeftMouseButton) || Down(EKeys::SpaceBar) || Down(EKeys::Gamepad_RightTrigger);
    if (Press(EKeys::RightMouseButton) || Press(EKeys::LeftShift) || Press(EKeys::E) ||
        Press(EKeys::Gamepad_FaceButton_Bottom))
        Pulse = true;
}

// Short, non-musical one-shots synthesized in memory. Fade out even on platforms
// that keep procedural emitters alive after the source stops delivering samples.
void ADriftglassMode::Sound(int32 Id)
{
    if (Muted || !GetWorld()->AllowAudioPlayback())
        return;
    constexpr int32 Hz = 24000;
    const double Life = Id == 1 ? .13 : Id == 2 ? .079 : Id == 3 ? .32 : .45;
    const int32 Samples = int32(Hz * Life);
    TArray<int16> PCM;
    PCM.Reserve(Samples);
    double Low = 0., Phase = 0.;
    for (int32 I = 0; I < Samples; ++I)
    {
        const double U = double(I) / Samples;
        const double Hiss = Noise(I + Frame * 131) * 2. - 1.;
        Low += .16 * (Hiss - Low);
        const double Freq = Id == 1   ? 640. + 560. * U
                            : Id == 2 ? 910. - 802. * U
                            : Id == 3 ? 190. - 158. * U
                                      : 85. + 486. * U;
        Phase += Turn * Freq / Hz;
        const double Wave = FMath::Sin(Phase);
        const double Sample = Id == 3   ? Low + .26 * Wave
                              : Id == 2 ? .31 * Wave + .25 * Hiss
                              : Id == 1 ? .44 * Wave
                                        : .64 * Low + .26 * Wave;
        const double Env = FMath::Min(U * 65., 1.) * (1. - U) * (1. - U);
        PCM.Add(int16(Env * 18500. * Sample));
    }
    auto* Wave = NewObject<USoundWaveProcedural>(this);
    Wave->SetSampleRate(Hz);
    Wave->NumChannels = 1;
    Wave->Duration = float(Life);
    Wave->QueueAudio(reinterpret_cast<const uint8*>(PCM.GetData()), Samples * int32(sizeof(int16)));
    if (auto* Emitter = UGameplayStatics::SpawnSound2D(this, Wave, .59f))
        Emitter->FadeOut(float(Life), 0.f);
}

void ADriftglassMode::Debris(FVector Point, FLinearColor Color, int32 Size)
{
    for (int32 I = 0; I < Size; ++I)
    {
        int32 Seed = I + Frame * 13;
        V Dir = Polar(Noise(Seed) * Turn, 3. + Noise(Seed + 67) * 10.);
        Dir.Z = 1.7 + Noise(Seed + 18) * 7.;
        Sparks.Add({Point, Dir, Color, .64 + .36 * Noise(Seed + 99)});
    }
}

void ADriftglassMode::Advance()
{
    Seconds += 1. / 60.;
    if (Menu)
        return;
    ++Frame;
    if (Impact > 0)
        --Impact;
    if (Flash > 0)
        --Flash;
    if (Trail > 0)
        --Trail;
    if (BeamLeft > 0)
        --BeamLeft;
    for (int I = Sparks.Num() - 1; I >= 0; --I)
    {
        auto& S = Sparks[I];
        S.Life -= .034;
        if (S.Life <= 0.)
        {
            Sparks.RemoveAtSwap(I);
            continue;
        }
        S.P += S.Velocity / 60.;
        S.Velocity.Z -= .62;
        if (!Night)
            S.P.X -= Rail.speed * .011;
    }
    if (!Night)
    {
        const auto Prev = Rail;
        if (Pilot)
        {
            if (Rail.next < Rail.Count)
            {
                const auto Next = Rail.At(Rail.next);
                if (Next.distance - Rail.meters < 22.)
                    Steering = Next.lane - Rail.lane;
                if (Rail.charge == 3 && Rail.boost == 0 && Rail.next % 5 == 3)
                    Pulse = true;
            }
        }
        Rail.Step(Steering, Pulse);
        const double Accel = (Rail.x - Prev.x) * 10.;
        Bank = FMath::Lerp(Bank, Accel, .23);
        if (Rail.boost > Prev.boost)
        {
            Trail = 35;
            Sound(0);
        }
        if (Rail.halos != Prev.halos || Rail.broken != Prev.broken)
        {
            Flash = 30;
            Callout = Rail.halos != Prev.halos ? FString::Printf(TEXT("HALO   +%d"), Rail.score - Prev.score)
                                               : TEXT("BREACH   +60");
            Debris(V(.8, Rail.x * 4.1, 1.27), C(0x42fcdc), 24);
            Sound(1);
        }
        else if (Rail.life < Prev.life)
        {
            Callout = TEXT("HULL HIT");
            Impact = 23;
            Flash = 37;
            Debris(V(-.5, Rail.x * 4.1, 1.5), C(0xff5027), 52);
            Sound(3);
        }
        RailBest = FMath::Max(RailBest, Rail.score);
    }
    else
    {
        const auto Prev = Watch;
        if (Pilot)
        {
            Fire = false;
            double Best = 100.;
            for (const auto& D : Watch.drones)
                if (D.active && D.radius < Best)
                {
                    Best = D.radius;
                    Aim = D.bearing;
                    Fire = Watch.ticks > 355;
                }
            if (Watch.charge == 4 && Best < 16. && Watch.pulse == 0)
                Pulse = true;
            if (Best > 99.)
                Aim = Watch.angle + .89;
        }
        Aim = Watch.Wrap(Aim + AimKey * 3.9);
        Watch.Step(Aim, Fire, Pulse);
        if (Watch.pulse > Prev.pulse)
            Sound(0);
        if (Watch.shots > Prev.shots)
        {
            BeamLeft = 4;
            BeamRange = 28.;
            BeamAngle = Watch.angle * Turn / 360.;
            Sound(2);
        }
        for (int I = 0; I < Watch.Slots; ++I)
        {
            const auto& Old = Prev.drones[I];
            const auto& D = Watch.drones[I];
            if (!Old.active)
                continue;
            V At = Polar(Old.bearing * Turn / 360., Old.radius) + Up * 1.6;
            if (!D.active)
                Debris(At, C(0xff8b39), Old.id == 30 ? 65 : 20);
            else if (D.hp < Old.hp)
                Debris(At, C(0xffe065), 7);
            if (BeamLeft == 4 && D.hp < Old.hp && FMath::Abs(Watch.Wrap(Old.bearing - Aim)) < 12.01)
            {
                BeamAngle = Old.bearing * Turn / 360.;
                BeamRange = Old.radius;
            }
        }
        if (Watch.kills > Prev.kills)
        {
            Flash = 26;
            Callout = TEXT("INTERCEPT");
            Sound(1);
        }
        if (Watch.life < Prev.life)
        {
            Impact = 23;
            Flash = 39;
            Callout = TEXT("REACTOR HIT");
            Debris(Up * 1.46, C(0xff4931), 45);
            Sound(3);
        }
        TowerBest = FMath::Max(TowerBest, Watch.score);
    }
    Steering = 0;
    Pulse = false;
    if (State() != 0)
    {
        UE_LOG(LogTemp, Display,
               TEXT("DRIFTGLASS_RESULT mode=%s state=%d frames=%d score=%d lives=%d collected=%d"),
               Night ? TEXT("Nightwatch") : TEXT("Sunrail"), State(), Frame, Night ? Watch.score : Rail.score,
               Night ? Watch.life : Rail.life, Night ? Watch.kills : Rail.halos);
    }
}

void ADriftglassMode::DrawFrame()
{
    if (Night)
        RenderDefense();
    else
        RenderJourney();
}

// Deterministic director mode. It only provides controls through Step, so the
// same hazards, shot cooldown and collision rules apply in live play and film.
void ADriftglassMode::ReplayFrame()
{
    if (Replay.IsEmpty())
        return;
    if (Gallery)
    {
        if (Menu && Frame == 0 && Seconds > 2.)
        {
            BeginRun(false);
            UE_LOG(LogTemp, Display, TEXT("DRIFTGLASS_TOUR live reset"));
        }
        if (!Menu && State() != 0)
        {
            if (Closing < 0)
                Closing = 64;
            if (--Closing == 0)
            {
                Closing = -1;
                if (State() < 0)
                {
                    BeginRun(true);
                    UE_LOG(LogTemp, Display, TEXT("DRIFTGLASS_TOUR retry mode=%d score=%d lives=%d frame=%d"),
                           Night, Night ? Watch.score : Rail.score, Night ? Watch.life : Rail.life, Frame);
                }
                else if (!Night)
                    ShowMenu(true);
                else
                {
                    UE_LOG(LogTemp, Display, TEXT("DRIFTGLASS_TOUR complete"));
                    FPlatformMisc::RequestExit(false);
                }
            }
        }
    }
    if (ReelFrom > 0 && ReelTo >= ReelFrom && ElapsedFrames >= ReelFrom)
    {
        const int32 Index = ElapsedFrames - ReelFrom;
        if (ElapsedFrames <= ReelTo && Index % 2 == 0)
            FScreenshotRequest::RequestScreenshot(FString::Printf(TEXT("Reel-%s-%06d.png"),
                                                                  Night ? TEXT("Nightwatch") : TEXT("Sunrail"),
                                                                  ElapsedFrames),
                                                  true, false);
        if (ElapsedFrames > ReelTo + 5)
            FPlatformMisc::RequestExit(false);
    }
    if (Still > 0 && ElapsedFrames == Still)
    {
        FScreenshotRequest::RequestScreenshot(FString::Printf(TEXT("Drift-%s-%06d.png"),
                                                              Night ? TEXT("Nightwatch") : TEXT("Sunrail"),
                                                              ElapsedFrames),
                                              true, false);
        if (!Gallery)
            Closing = 12;
    }
    if (!Gallery)
    {
        if (Closing < 0 && State() && Still < 0)
            Closing = 90;
        if (Closing > 0 && --Closing == 0)
            FPlatformMisc::RequestExit(false);
    }
    if (ElapsedFrames > 17000)
        FPlatformMisc::RequestExit(false);
}

void ADriftglassMode::Tick(float DeltaSeconds)
{
    Super::Tick(DeltaSeconds);
    if (!Ready)
        return;
    ++ElapsedFrames;
    auto* PC = GetWorld()->GetFirstPlayerController();
    if (PC && Replay.IsEmpty())
        Controls(PC);
    if (!Held && State() == 0)
    {
        Accumulator += Precise ? 1. / 60. : FMath::Min(double(DeltaSeconds), .1);
        bool Changed = false;
        while (Accumulator >= 1. / 60. && State() == 0)
        {
            Advance();
            Accumulator -= 1. / 60.;
            Changed = true;
        }
        if (Changed)
            DrawFrame();
    }
    ChangeCamera();
    ReplayFrame();
}
