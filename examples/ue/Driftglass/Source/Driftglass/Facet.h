#pragma once

#include "CoreMinimal.h"
#include "ProceduralMeshComponent.h"

// All art uses metres. Geometry is batched per moving layer, in two passes
// (solid + luminous). No collision shapes or dynamic lights are needed.
namespace Facet
{
using V = FVector;
using Ink = FLinearColor;
inline constexpr double Turn = 6.283185307179586;
inline const V Up(0, 0, 1), East(1, 0, 0), Right(0, 1, 0);

inline Ink C(uint32 Color)
{
    return Ink::FromSRGBColor(FColor(uint8(Color >> 16), uint8(Color >> 8), uint8(Color)));
}
inline Ink Shade(Ink Base, double Amount)
{
    return {Base.R * float(Amount), Base.G * float(Amount), Base.B * float(Amount), 1.0f};
}
inline Ink Blend(Ink A, Ink B, double T)
{
    return FMath::Lerp(A, B, float(FMath::Clamp(T, 0.0, 1.0)));
}
inline V Polar(double Angle, double Radius)
{
    return V(FMath::Cos(Angle) * Radius, FMath::Sin(Angle) * Radius, 0);
}
inline double Noise(int32 Seed)
{
    uint32 X = uint32(Seed) * 747796405u + 2891336453u;
    X = ((X >> ((X >> 28u) + 4u)) ^ X) * 277803737u;
    return double(X ^ (X >> 22u)) / 4294967296.0;
}
inline V Across(V Dir)
{
    return V(-Dir.Y, Dir.X, 0);
}

struct Layer
{
    TArray<V> Points;
    TArray<int32> Indices;
    TArray<FColor> Colors;

    void Reserve(int32 N)
    {
        Points.Reserve(N);
        Indices.Reserve(N * 2);
        Colors.Reserve(N);
    }
    void Vert(V P, Ink Color)
    {
        Points.Add(P * 100.0);
        Colors.Add(Color.ToFColor(false));
    }
    void Tri(V A, V B, V D, Ink Color)
    {
        const int32 I = Points.Num();
        Vert(A, Color);
        Vert(B, Color);
        Vert(D, Color);
        Indices.Add(I);
        Indices.Add(I + 1);
        Indices.Add(I + 2);
    }
    void Grad(V A, V B, V D, V E, Ink Start, Ink End)
    {
        const int32 I = Points.Num();
        Vert(A, Start);
        Vert(B, Start);
        Vert(D, End);
        Vert(E, End);
        Indices.Add(I);
        Indices.Add(I + 1);
        Indices.Add(I + 2);
        Indices.Add(I);
        Indices.Add(I + 2);
        Indices.Add(I + 3);
    }
    void Quad(V A, V B, V D, V E, Ink Color) { Grad(A, B, D, E, Color, Color); }
    void Band(V A, V B, V Side, Ink Color) { Quad(A - Side, A + Side, B + Side, B - Side, Color); }
    void Flat(V P, V X, V Y, Ink Color) { Quad(P - X - Y, P + X - Y, P + X + Y, P - X + Y, Color); }
    void Box(V P, V X, V Y, V Z, Ink Color)
    {
        Flat(P + Z, X, Y, Color);
        Flat(P - Z, X, Y, Shade(Color, .31));
        Flat(P + X, Y, Z, Shade(Color, .88));
        Flat(P - X, Y, Z, Shade(Color, .44));
        Flat(P + Y, X, Z, Shade(Color, .59));
        Flat(P - Y, X, Z, Shade(Color, .73));
    }
    void Block(V P, V HalfSize, Ink Color)
    {
        Box(P, East * HalfSize.X, Right * HalfSize.Y, Up * HalfSize.Z, Color);
    }
    void Beam(V A, V B, double HalfWidth, Ink Color)
    {
        const V Ray = (B - A).GetSafeNormal();
        if (Ray.IsNearlyZero())
            return;
        const V X = (Ray ^ (FMath::Abs(Ray.Z) > .92 ? Right : Up)).GetSafeNormal();
        Box((A + B) * .5, X * HalfWidth, (Ray ^ X) * HalfWidth, (B - A) * .5, Color);
    }
    // A ring in any plane, with optional gaps and a partial angular extent.
    void Ring(V Center, V X, V Y, double Radius, double Width, Ink Color, int32 Segments = 48, double Start = 0,
              double Extent = Turn, double Fill = 1.0)
    {
        for (int32 I = 0; I < Segments; ++I)
        {
            const double T = Start + Extent * I / Segments;
            const double S = T + Extent * Fill / Segments;
            V A = X * FMath::Cos(T) + Y * FMath::Sin(T);
            V B = X * FMath::Cos(S) + Y * FMath::Sin(S);
            Quad(Center + A * Radius, Center + B * Radius, Center + B * (Radius - Width),
                 Center + A * (Radius - Width), Color);
        }
    }
    void Disc(V Center, V X, V Y, double Radius, Ink Color, int32 Segments = 36)
    {
        for (int32 I = 0; I < Segments; ++I)
        {
            const double A = Turn * I / Segments, B = Turn * (I + 1) / Segments;
            Tri(Center, Center + (X * FMath::Cos(A) + Y * FMath::Sin(A)) * Radius,
                Center + (X * FMath::Cos(B) + Y * FMath::Sin(B)) * Radius, Color);
        }
    }
    void Spire(V P, double Base, double Cap, double Height, Ink Color, int32 N = 8, double Rot = 0)
    {
        for (int32 I = 0; I < N; ++I)
        {
            const double A = Rot + I * Turn / N;
            const V X = Polar(A, 1), Y = Polar(A + Turn / N, 1), Q = P + Up * Height;
            const double K = .6 + .27 * FMath::Sin(A + .5);
            Grad(P + X * Base, P + Y * Base, Q + Y * Cap, Q + X * Cap, Shade(Color, K * .55), Shade(Color, K));
            if (Cap > 0)
                Tri(Q, Q + X * Cap, Q + Y * Cap, Color);
        }
    }
    void Upload(UProceduralMeshComponent* Mesh, int32 Slot) const
    {
        if (Points.IsEmpty())
        {
            Mesh->ClearMeshSection(Slot);
            return;
        }
        Mesh->CreateMeshSection(Slot, Points, Indices, TArray<FVector>(), TArray<FVector2D>(), Colors,
                                TArray<FProcMeshTangent>(), false);
    }
};
struct Paint
{
    Layer Hull;
    Layer Light;
    explicit Paint(int32 Vertices = 8192)
    {
        Hull.Reserve(Vertices);
        Light.Reserve(Vertices / 2);
    }
    void Show(UProceduralMeshComponent* Mesh) const
    {
        Hull.Upload(Mesh, 0);
        Light.Upload(Mesh, 1);
    }
};
} // namespace Facet
