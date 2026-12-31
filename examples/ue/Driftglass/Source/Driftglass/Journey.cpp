#include "DriftglassMode.h"
#include "Facet.h"

namespace
{
using namespace Facet;

void RacingShell(Paint& J, V Origin, double Lean, double Time, bool Fast)
{
    auto& A = J.Hull;
    auto& L = J.Light;
    const double Bank = -Lean * .36 + FMath::Sin(Time * 2.2) * .022;
    const V X = V(FMath::Cos(Lean * .09), FMath::Sin(Lean * .09), .008).GetSafeNormal();
    const V Y = Across(X) * FMath::Cos(Bank) + Up * FMath::Sin(Bank);
    const V Z = (X ^ Y).GetSafeNormal();
    auto P = [&](double F, double S, double U) { return Origin + X * F + Y * S + Z * U; };
    const Ink Ceramic = C(0xffefdf), Gold = C(0xff713e), Orange = C(0xff411c), Coal = C(0x1c2240),
              Glass = C(0x244365);
    const Ink Jet = Fast ? C(0xff8733) : C(0x20e6ff);
    // Tapered skiff, split wings, canopy and two independently illuminated ducts.
    for (int I : {-1, 1})
    {
        double D = I;
        A.Quad(P(2.34, 0, .0), P(.14, .49 * D, -.03), P(-1.42, .58 * D, -.17), P(-1.61, 0, -.12), Coal);
        A.Quad(P(2.34, 0, .0), P(.12, .51 * D, 0), P(0, .3 * D, .32), P(1., 0, .36), Ceramic);
        A.Quad(P(-1.62, 0, .16), P(-1.21, .59 * D, .14), P(-.09, .43 * D, .31), P(.24, 0, .51), Ceramic);
        A.Quad(P(1.1, 0, .37), P(.29, .34 * D, .34), P(-.71, .31 * D, .39), P(-.57, 0, .63), Glass);
        A.Tri(P(-.57, 0, .63), P(-.71, .31 * D, .39), P(-1.08, 0, .25), C(0x151e3c));
        A.Beam(P(-.57, 0, .63), P(.79, 0, .454), .021, C(0x79d9e7));
        A.Quad(P(.89, .22 * D, .07), P(-.39, 1.54 * D, -.02), P(-1.76, 1.91 * D, .19), P(-1.36, .24 * D, .04),
               Ceramic);
        A.Quad(P(-.71, .9 * D, .09), P(-1.44, 1.14 * D, .15), P(-1.74, 1.92 * D, .205), P(-1.14, 1.72 * D, .111),
               Gold);
        A.Tri(P(-.34, 1.48 * D, .0), P(-1.92, 1.98 * D, .28), P(-1.7, 1.48 * D, .17), Orange);
        A.Quad(P(-.47, 1.43 * D, 0), P(-1.72, 1.74 * D, .19), P(-1.86, 1.88 * D, .66), P(-1.51, 1.73 * D, .58),
               Ceramic);
        A.Tri(P(-1.84, 1.89 * D, .66), P(-1.51, 1.74 * D, .59), P(-1.84, 1.85 * D, .48), Orange);
        A.Box(P(-.4, .66 * D, .17), X * 1.09, Y * .232, Z * .235, Coal);
        A.Box(P(-.63, .66 * D, .405), X * .96, Y * .205, Z * .076, Ceramic);
        A.Box(P(-1.19, .66 * D, .494), X * .13, Y * .205, Z * .024, Orange);
        A.Box(P(-1.47, .66 * D, .19), X * .21, Y * .279, Z * .257, C(0x455073));
        L.Ring(P(-1.69, .66 * D, .19), Y, Z, .207, .06, Jet, 14);
        L.Disc(P(-1.7, .66 * D, .19), Y, Z, .099, C(0xffe7bd), 14);
        const V Plume = P(-1.715, .66 * D, .18);
        const double Length = (Fast ? 3.92 : 1.37) * (.9 + .1 * FMath::Sin(Time * 45 + D));
        for (int K = 0; K < 5; ++K)
        {
            const double R = K * Turn / 5, Q = R + Turn / 5;
            L.Tri(Plume + (Y * FMath::Cos(R) + Z * FMath::Sin(R)) * .137,
                  Plume + (Y * FMath::Cos(Q) + Z * FMath::Sin(Q)) * .137, Plume - X * Length, Shade(Jet, .7));
        }
        L.Beam(P(-1.32, 1.73 * D, .225), P(-1.92, 1.95 * D, .32), .036, Jet);
        A.Box(P(-.82, .37 * D, .41), X * .55, Y * .045, Z * .027, Orange);
        A.Tri(P(-1.62, 0, -.18), P(-1.34, .46 * D, -.17), P(-1.54, 0, -.55), C(0x42517a));
    }
    A.Box(P(-1.35, 0, .05), X * .29, Y * .46, Z * .21, Coal);
    L.Box(P(-1.65, 0, .052), X * .025, Y * .28, Z * .048, C(0xff3a1a));
    A.Box(P(-1.34, 0, .266), X * .29, Y * .26, Z * .061, Gold);
    L.Ring(P(-.05, 0, .69), X, Y, Fast ? .26 : .105, .029, Jet, 14);
}

void Barrier(Paint& J, double D, double Y, double Time)
{
    const V P(D, Y, 0.);
    const Ink Coal = C(0x342942), Apricot = C(0xff9053), Red = C(0xff352c);
    J.Hull.Block(P + Up * .28, V(.54, 1.78, .28), C(0x241c3a));
    J.Hull.Block(P + Up * 1.65, V(.29, 1.66, 1.17), Coal);
    for (int I : {-1, 1})
    {
        const V Bar = P + Right * I * 1.57;
        J.Hull.Block(Bar + Up * 1.64, V(.49, .164, 1.34), Apricot);
        J.Light.Block(Bar + Up * 2.91, V(.49, .164, .11), Red);
        J.Light.Beam(P + V(-.42, I * .85, 2.31), P + V(-.42, -I * .85, .79), .079, Red);
    }
    J.Light.Band(P + V(-.31, -1.46, 2.71), P + V(-.31, 1.46, 2.71), Up * .052, Red);
    J.Hull.Flat(P + V(-1.71, 0, .083), East * 1.27, Right * 1.61, C(0x742d53));
    for (int I = -3; I < 4; ++I)
        J.Hull.Band(P + V(-2.95, I * .41, .095), P + V(-1.24, I * .41 + .22, .095), Right * .082, C(0xde584f));
    for (int I = 0; I < 4; ++I)
        J.Light.Flat(P + V(-.35, -1.0 + I * .67, .56), Right * .17, Up * .038,
                     Shade(Red, .6 + .28 * FMath::Cos(Time * 9 + I)));
}

void Halo(Paint& J, double D, double Y, double Time)
{
    const V P(D, Y, 1.84);
    const Ink Ice = C(0x43ffe7);
    J.Hull.Ring(P, Right, Up, 1.83, .19, C(0x235e7c), 40);
    J.Light.Ring(P - East * .088, Right, Up, 1.778, .093, Ice, 40);
    J.Light.Ring(P - East * .1, Right, Up, 1.98, .09, C(0x47bdf3), 9, Time, Turn, .6);
    J.Light.Ring(P - East * .18, Right, Up, .424, .094, C(0xffc15b), 4, Time * 2.);
    J.Hull.Flat(V(D - 1.1, Y, .089), East * 1.48, Right * 1.58, C(0x256481));
    for (double Offset : {-.66, -1.78})
        for (int I : {-1, 1})
            J.Light.Band(V(D + Offset, Y, .12), V(D + Offset - .55, Y + .85 * I, .12), East * .116, Ice);
}
} // namespace

void ADriftglassMode::RenderJourney()
{
    using namespace Facet;
    Paint Draw(13600);
    const double Distance = Menu ? Seconds * 8. : Rail.meters;
    Terrain->SetWorldLocation(V(-FMath::Fmod(Distance, 192.) * 100, 0, 0));
    const double Center = Menu ? FMath::Sin(Seconds) * .37 : Rail.x * 4.1;
    const V Ship(0, Center, 1.18 + FMath::Sin(Seconds * 4.7) * .068);
    const bool Fast = Rail.boost > 0;
    Draw.Hull.Disc(V(-.77, Center, .143), East * 1.68, Right, 1.24, C(0x191d3d), 16);
    if (!Rail.mercy || Rail.mercy % 8 < 6)
        RacingShell(Draw, Ship, Menu ? -.38 : Bank, Seconds, Fast);
    if (Fast || Rail.mercy)
    {
        const Ink Rim = Fast ? C(0xff9a45) : C(0xff4574);
        Draw.Light.Ring(Ship - Up * .28, East, Right, 2.28, .056, Rim, 12, -Seconds * 3.4, Turn, .68);
        for (int I = 0; I < 20; ++I)
        {
            V P(24. - FMath::Fmod(27 * Noise(I) + Seconds * 48., 30.),
                (I % 2 ? 1 : -1) * (5 + Noise(I + 99) * 9.), Noise(I + 340) * 6.);
            Draw.Light.Band(P, P + East * 2.1, Up * .016, Rim);
        }
    }
    const int Start = Menu ? 0 : Rail.next;
    for (int I = Start; I < FMath::Min(Driftglass::Sunrail::Count, Start + 6); ++I)
    {
        auto Gate = Rail.At(I);
        double Ahead = Menu ? 29. - FMath::Fmod(Distance, 18.) + I * 32. : Gate.distance - Distance;
        Halo(Draw, Ahead, Gate.lane * 4.1, Seconds + I * .15);
        for (int Lane = -1; Lane <= 1; ++Lane)
            if (Gate.lane != Lane && Gate.open != Lane)
                Barrier(Draw, Ahead, Lane * 4.1, Seconds);
    }
    if (!Menu && Rail.meters > Rail.Finish - 151.)
    {
        const double X = Rail.Finish - Rail.meters;
        for (int Dir : {-1, 1})
            Draw.Light.Beam(V(X, Dir * 7, .21), V(X, Dir * 7, 8.), .18, C(0x22ffd3));
        for (int I = -10; I < 10; ++I)
            for (int K = 0; K <= 2; ++K)
                Draw.Hull.Flat(V(X, I * .7 + .35, 7.42 + K * .7), Right * .35, Up * .35,
                               C((K + I) % 2 ? 0xfff1d3 : 0x10122c));
    }
    for (const auto& S : Sparks)
    {
        Draw.Light.Beam(S.P, S.P - S.Velocity * .032, .051 * S.Life, S.Tint);
    }
    Draw.Show(Motion);
}
