#include "DriftglassMode.h"
#include "Facet.h"

namespace
{
using namespace Facet;

// The solar disc is cut into horizontal strips so each edge remains circular.
void Sunset(Paint& Sky)
{
    auto& A = Sky.Hull;
    auto& L = Sky.Light;
    const double Heights[] = {-490, -40, -8, 16, 54, 128, 260, 560};
    const uint32 Colors[] = {0x644767, 0xe57775, 0xffab77, 0xffcc87, 0xff967e, 0xd9799a, 0x735e9a, 0x304479};
    for (int I = 0; I < 7; ++I)
    {
        const double Z = Heights[I], H = Heights[I + 1];
        A.Grad(V(430, -850, Z), V(430, 850, Z), V(430, 850, H), V(430, -850, H), C(Colors[I]), C(Colors[I + 1]));
    }
    const V Sun(378, 58, 40);
    constexpr double Radius = 38;
    for (int I = 0; I < 112; ++I)
    {
        if (I < 45 && I % 8 < 2)
            continue;
        const double U = (double(I) / 56 - 1), W = (double(I + 1) / 56 - 1);
        const V B = Sun + Up * U * Radius, T = Sun + Up * W * Radius;
        const V P = Right * Radius * FMath::Sqrt(FMath::Max(0., 1. - U * U));
        const V Q = Right * Radius * FMath::Sqrt(FMath::Max(0., 1. - W * W));
        L.Quad(B - P, B + P, T + Q, T - Q, Blend(C(0xff8630), C(0xffecc0), .4 + U * .8));
    }
    A.Ring(Sun - East, Right, Up, 45, .17, C(0xffd49a), 128);
    A.Ring(Sun - East, Right, Up, 47, .36, C(0xffdbaf), 64, .52, 2.19, .8);
    // High cirrus streaks, thin navigational traces and migratory birds.
    for (int I = 0; I < 83; ++I)
    {
        V P(322 + I * .022, Noise(450 + I) * 750 - 375, 11 + Noise(66 + I) * 88);
        double W = 4 + Noise(736 + I) * 46, H = .25 + Noise(41 + I) * 2;
        A.Tri(P - Right * W, P + Right * W, P + Up * H, Blend(C(0xffb089), C(0xffdcaa), Noise(67 + I)));
    }
    for (int I = 0; I < 31; ++I)
    {
        const V P(184, -47 + I * 1.43, 19 + Noise(I) * 7 + I * .27);
        const double W = .62 + Noise(7 + I) * 1.25;
        for (int Dir : {-1, 1})
            A.Tri(P, P + Up * .45, P + Right * (W * Dir) + Up * (.12 + Noise(93 + I) * .6), C(0x9a587b));
    }
    for (int I = 0; I < 4; ++I)
    {
        V A0(264, 48. - I * 83., 36. + 5. * I), B0 = A0 + V(0., 48. - I * 5., 18.);
        A.Tri(A0, B0, B0 + Up * .57, C(0xffceab));
        L.Band(B0, B0 + V(0, 2, .71), Up * .22, C(0xffc474));
    }
    // Atmospheric perspective: separate depths, alternating slopes and facets.
    for (int Ridge = 0; Ridge < 3; ++Ridge)
    {
        double Depth = 288. - Ridge * 57.;
        Ink I0 = C(Ridge == 0 ? 0xe3797c : Ridge == 1 ? 0x9e638a : 0x705782);
        for (int I = -38; I <= 38; ++I)
        {
            const int Seed = Ridge * 311 + I;
            const double Y = I * Depth * .049;
            const double Dist = FMath::Min(1., FMath::Abs(Y / Depth - .16) * 3.2);
            const double H =
                (.018 + Dist * (.088 + Noise(Seed) * .12)) * Depth + Noise(567 + Seed) * Depth * .021;
            const V Base(Depth + Noise(76 + Seed) * 5, Y, -24);
            const V P = Base + V(-6, -4, H + 24), T = Base + V(0, 1, H + 22);
            const Ink Shadow = Shade(I0, .76 + .2 * Noise(Seed + 843));
            A.Tri(Base - Right * 24, P, Base, Shadow);
            A.Quad(P, T, Base + Right * 22, Base, I0);
            A.Tri(P, T, P + V(-2, -3, -6), Blend(I0, C(0xffab8c), .37));
        }
    }
    const Ink Sea = C(0x65529b);
    A.Grad(V(-50, -590, -6), V(-50, 590, -6), V(191, 590, -6), V(191, -590, -6), C(0x252e66), C(0xf49388));
    for (int I = 0; I < 2400; ++I)
    {
        const double X = Noise(I) * 165. - 8., Y = (Noise(5000 + I) - .5) * (X + 29) * 2.1;
        const double K = (X + 30.) * .013;
        const V P(X, Y, -5.95 + Noise(8000 + I) * .03);
        const bool Reflect = FMath::Abs(Y - .147 * (X + 11)) < (1.2 + Noise(I + 10) * .1 * (X + 35));
        const Ink Col = Reflect ? C(0xffbc7e) : Blend(Sea, C(0xff9b88), X / 179. + Noise(750 + I) * .36);
        A.Flat(P, East * K * .09, Right * K * (1 + 4 * Noise(I + 1400)), Col);
    }
}

void Outcrop(Paint& J, V P, double Radius, double Height, int Seed, bool Garden)
{
    auto& B = J.Hull;
    const Ink Stone = C(0x504566);
    B.Spire(P, Radius, Radius * .69, Height, Stone, 7, Seed);
    for (int I = 0; I < 9; ++I)
    {
        const V D = Polar(I * Turn / 9 + Seed, Radius * (.48 + .35 * Noise(Seed + I)));
        const double H = Height * (.61 + .42 * Noise(Seed * 13 + I));
        const double R = Radius * (.25 + .18 * Noise(Seed * 9 - I));
        const Ink Col = Blend(C(0x383865), C(0xc56177), .19 + .44 * Noise(Seed * 7 + I));
        B.Spire(P + D, R * 1.5, R, H, Col, 6, Seed + I);
        B.Spire(P + D + Up * H, R * 1.04, R * .93, .43, C(0xe58b77), 6, Seed + I);
    }
    const V Top = P + Up * Height;
    B.Spire(Top, Radius * .71, Radius * .64, .6, C(0xffab7e), 7, Seed);
    if (Garden)
    {
        for (int I = 0; I < 7; ++I)
        {
            const V Trunk = Top + Polar(I * Turn / 7, Radius * .42) + Up * .5;
            const double H = 1.9 + Noise(Seed + I) * 5.;
            B.Spire(Trunk, .13, .09, H * .62, C(0x623a55), 5);
            B.Spire(Trunk + Up * H * .32, H * .21, 0, H, C(I % 2 ? 0x194f68 : 0x286874), 6);
            B.Spire(Trunk + Up * H * .7, H * .15, 0, H * .7, C(0x40867e), 6);
        }
        const V Start = Top - East * Radius * .74;
        B.Grad(Start + Right * 1.07, Start - Right * 1.07, Start + V(-4, -2, -Height), Start + V(-4, 2, -Height),
               C(0x94f3df), C(0x566abe));
        J.Light.Band(Start, Start + V(-4, 0, -Height), Right * .08, C(0x40bdc0));
    }
    else
    {
        B.Spire(Top, 1.2, .54, 7, C(0xfee7ae));
        B.Spire(Top + Up * 7, 1.17, .86, .7, C(0x482e56));
        J.Light.Spire(Top + Up * 7.7, .74, .54, 1.2, C(0xff5726));
        B.Spire(Top + Up * 8.9, 1.15, .1, 1.5, C(0xb95357));
    }
}

void Shore(Paint& J)
{
    auto& A = J.Hull;
    auto& L = J.Light;
    for (int I = -3; I < 17; ++I)
    {
        // Repeat every 192 m. Seed the absolute tile index modulo the loop.
        const int Slot = (I + 16) % 8;
        for (int Dir : {-1, 1})
        {
            const int Seed = Slot * 19 + Dir * 7;
            V P(24 * I + Noise(Seed) * 7, Dir * (28 + Noise(Seed + 34) * 36), -10);
            const double H = 14. + Noise(Seed + 66) * 23.;
            Outcrop(J, P, 6. + Noise(12 + Seed) * 8, H, Seed, Slot % 3 != 1);
            if (Slot % 3 == 0)
                Outcrop(J, V(P.X + 10, Dir * 17., -9.), 4, 9 + Noise(Seed * 2) * 6., Seed * 2, false);
            if (Slot % 3 == 1)
            {
                const V C0(P.X + 6, Dir * 17., 25. + Noise(Seed * 2) * 12.);
                A.Spire(C0 - Up * (C0.Z + 6), 1.05, .36, C0.Z + 6, C(0xffd8ab), 8);
                A.Spire(C0 - Up * 1.9, .54, .54, 1.1, C(0xd45c69), 8);
                for (int Leaf = 0; Leaf < 3; ++Leaf)
                {
                    const double Phi = Leaf * Turn / 3 + Seed * .24;
                    const V D = Right * FMath::Cos(Phi) + Up * FMath::Sin(Phi);
                    const V T = Up * FMath::Cos(Phi) - Right * FMath::Sin(Phi);
                    A.Quad(C0, C0 + D * .6 + T * .6, C0 + D * 10.8 + T * .23, C0 + D * 10, C(0xffead6));
                    A.Band(C0 + D * 9.36 + T * .35, C0 + D * 10.28 + T * .35, T * .2, C(0xef5b5a));
                }
                L.Disc(C0 - East * .08, Right, Up, .72, C(0xffb478), 12);
            }
        }
    }
    // The track is split into 8 m ties, suspended on massive offset ribs.
    for (int I = -5; I < 47; ++I)
    {
        const double X = I * 8.;
        const int Mod = (I + 48) % 12;
        V P(X, 0, 0);
        A.Block(P - Up * .41, V(4, 6.65, .38), C(0x252843));
        for (int Slot = -1; Slot <= 1; ++Slot)
        {
            V Road = P + Right * (Slot * 4.1);
            A.Flat(Road, East * 3.965, Right * 2.026, Slot == 0 ? C(0x404368) : C(0x393e64));
            A.Flat(Road + Up * .016, East * 3.81, Right * 1.82, C(0x34395c));
            if (Mod % 3 == 0)
                for (int Dir : {-1, 1})
                    A.Band(Road + V(1, 0, .025), Road + V(-.12, 1.02 * Dir, .025), East * .2, C(0x606389));
        }
        for (int Dir : {-1, 1})
        {
            const double S = Dir;
            A.Flat(P + V(0, 2.05 * S, .04), East * 3.1, Right * .045, C(0xb18bb1));
            L.Flat(P + V(1., 2.05 * S, .058), East * .8, Right * .033, C(0x5487b0));
            A.Block(P + V(0, 6.37 * S, .08), V(4, .23, .14), C(0x322c53));
            L.Flat(P + V(0, 6.28 * S, .23), East * 3.89, Right * .071, C(0xff5b2e));
            A.Flat(P + V(0, 5.89 * S, .06), East * 3.97, Right * .07, C(0xffaa80));
            for (int K = -2; K <= 2; ++K)
                A.Band(P + V(K * .63 - .38, 6.13 * S, .075), P + V(K * .63, 5.78 * S, .075), East * .09,
                       C(0xff8967));
            if (Mod % 2 == 0)
            {
                A.Block(P + V(0, 6.54 * S, .29), V(.13, .16, .67), C(0x303356));
                L.Block(P + V(0, 6.54 * S, 1.), V(.13, .16, .27), C(0xff8848));
                A.Beam(P + V(0, 6.64 * S, -.16), P + V(0, 3.28 * S, -5), .27, C(0x414071));
            }
            if (Mod == 6)
            {
                A.Beam(P + V(0, 7.1 * S, -6), P + V(0, 10 * S, 14), .59, C(0x242348));
                A.Beam(P + V(0, 10 * S, 14), P + V(0, 5 * S, 16), .57, C(0x6d547d));
                L.Beam(P + V(-.62, 7.93 * S, 1.), P + V(-.62, 9.63 * S, 12), .087, C(0x49d7f6));
                A.Beam(P + V(0, 10 * S, 14), P + V(-8, 7.7 * S, 0), .082, C(0xff9f88));
            }
        }
    }
}

void City(Paint& Sky)
{
    auto& A = Sky.Hull;
    auto& L = Sky.Light;
    A.Flat(V(0, 0, -24), East * 200, Right * 200, C(0x0b1022));
    // Layer a submerged grid and an illuminated city around the playable arena.
    for (int I = -13; I <= 13; ++I)
    {
        A.Flat(V(I * 9, 0, -23.98), East * .04, Right * 145, C(0x2e2853));
        A.Flat(V(0, I * 9, -23.96), East * 145, Right * .04, C(0x2e2853));
    }
    for (int I = -16; I <= 16; ++I)
        for (int J = -18; J <= 18; ++J)
        {
            const int S = 173 * I + J * 31;
            const V P(I * 5.2, J * 5.2, -23.9);
            const double R = P.Size2D();
            if (R < 30 || R > 88 || Noise(S + 85) < .19)
                continue;
            const double W = 1.3 + Noise(S) * 1.15, D = 1.5 + Noise(S + 31);
            const double H = (.25 + Noise(S + 1) * .74) * FMath::Min(27., (R - 23) * .67);
            const V Edge = P + Up * H;
            const Ink Color = Blend(C(0x172343), C(0x49467b), Noise(S + 5) * FMath::Clamp(H / 16., .23, .78));
            A.Block(P + Up * (H / 2), V(W, D, H / 2), Color);
            A.Block(Edge + Up * .18, V(W * .7, D * .7, .18), Shade(Color, .78));
            if (Noise(S + 2) < .38)
            {
                L.Flat(Edge + Up * .05 + Right * D * .88, East * W * .75, Right * .068,
                       C(S % 2 ? 0x2864ad : 0xb11e5c));
                A.Block(Edge + Up * .65, V(.12, .12, .65), C(0x2c2841));
                L.Block(Edge + Up * 1.3, V(.095, .095, .15), C(0xec3550));
            }
            for (int K = 0; K < 5; ++K)
            {
                const V Side = Edge + V(-W - .02, 0., -1. - 1.2 * K);
                if (Noise(S + 14 * K) < .42)
                    continue;
                A.Flat(Side, Right * (D * .6), Up * .13, C(S % 3 ? 0x4d87af : 0xce6084));
            }
        }
    for (int I = 0; I < 16; ++I)
    {
        V U = Polar(I * Turn / 16, 1), R = Across(U);
        A.Box(U * 35 - Up * 13, U * 14, R * .24, Up * 1.1, C(0x454578));
        L.Band(U * 28 - Up * 11.81, U * 46 - Up * 11.81, R * .051, C(0x3486d0));
    }
}
void Platform(Paint& J)
{
    auto& A = J.Hull;
    auto& L = J.Light;
    const V O(0, 0, 0);
    A.Spire(O - Up * 13., 26, 30, 7, C(0x242749), 48);
    A.Spire(O - Up * 6., 29.8, 30.6, 2, C(0x192843), 48);
    A.Spire(O - Up * 3.96, 27, 29.3, 2, C(0x243252), 48);
    A.Spire(O - Up * 1.9, 28.6, 28.4, 1.25, C(0x1b233f), 72);
    A.Ring(O - Up * .61, East, Right, 28.39, 3.6, C(0x242a51), 96);
    for (int I = 0; I < 72; ++I)
    {
        const V U = Polar(I * Turn / 72., 1), T = Across(U);
        const Ink Hue = I % 9 == 0 ? C(0xff7644) : C(0x2778b1);
        A.Band(U * 2.5 - Up * .59, U * 28.5 - Up * .59, T * .029, C(0x3b456c));
        A.Flat(U * 29. - Up * 1.64, U * .47, T * 1.06, C(0x444471));
        L.Flat(U * 29.33 - Up * 1.63, U * .079, T * 1.01, Hue);
        if (I % 3 == 0)
        {
            A.Box(U * 30 - Up * 1.9, U * .72, T * .87, Up * 1.38, C(0x564b75));
            L.Flat(U * 30 - Up * .49, U * .38, T * .54, Hue);
            A.Band(U * 4 - Up * .55, U * 28 - Up * .55, T * .059, C(0x415070));
        }
        for (double R : {4., 8., 12., 16., 20., 24., 28.})
            A.Flat(U * R - Up * .49, U * .21, T * .056, C(0x6a759b));
    }
    for (double R : {4., 8., 12., 16., 20., 24., 28.})
        A.Ring(O - Up * .54, East, Right, R, .055, C(0x4a5982), 120);
    A.Ring(O - Up * .48, East, Right, 16, .11, C(0x4a87a9), 108, 0, Turn, .51);
    L.Ring(O - Up * .5, East, Right, 28.13, .085, C(0x6176dc), 72, 0, Turn, .88);
    L.Ring(O - Up * .46, East, Right, 4, .119, C(0x169cbb), 48, 0, Turn, .75);
    A.Spire(O - Up * .6, 3.5, 3.14, .75, C(0x394466), 16);
    A.Spire(O + Up * .15, 2.94, 2.78, .38, C(0x888eb7), 16);
    A.Spire(O + Up * .53, 2.71, 2.56, .18, C(0x26335a), 24);
    A.Spire(O + Up * .71, 2.18, 1.84, .61, C(0x7a789c), 12);
    L.Ring(O + Up * .74, East, Right, 2.49, .14, C(0x33ffde), 48, 0, Turn, .8);
    L.Ring(O + Up * .16, East, Right, 3.14, .19, C(0x6c79ff), 8, 0, Turn, .71);
}
} // namespace

void ADriftglassMode::BuildWorld()
{
    Facet::Paint Sky(35000), Ground(64000);
    if (Night)
    {
        City(Sky);
        Platform(Ground);
    }
    else
    {
        Sunset(Sky);
        Shore(Ground);
    }
    Sky.Show(Horizon);
    Ground.Show(Terrain);
    Terrain->SetWorldLocation(FVector::ZeroVector);
}
