#include "DriftglassMode.h"
#include "Facet.h"

namespace
{
using namespace Facet;
void Hunter(Paint& J, const Driftglass::Drone& Fly, double Time, bool Locked)
{
    const bool King = Fly.id == 30;
    const bool Heavy = Fly.id % 5 == 0;
    const double S = King ? 2.03 : Heavy ? 1.31 : 1.05;
    const V D = Polar(Fly.bearing * Turn / 360., 1.), T = Across(D);
    const V P = D * Fly.radius + Up * (1.53 + FMath::Sin(Time * 5.7 + Fly.id) * .29);
    const Ink Body = C(King ? 0xea3b86 : Heavy ? 0xfc7039 : 0xf34058);
    const Ink Trim = C(King ? 0xff5afd : Heavy ? 0xffac39 : 0xff223c);
    const Ink White = C(0xffffcc);
    J.Hull.Disc(D * Fly.radius - Up * .38, D, T, 1.22 * S, C(0x10182d), 13);
    auto Q = [&](double X, double Y, double Z) { return P + (D * X + T * Y + Up * Z) * S; };
    for (int I : {-1, 1})
    {
        double A = I;
        J.Hull.Tri(Q(-1.09, .0, .0), Q(.35, .85 * A, .03), Q(.67, .0, .41), Body);
        J.Hull.Tri(Q(-1.09, .0, .0), Q(.35, .85 * A, .03), Q(.67, .0, -.41), Shade(Body, .52));
        J.Hull.Tri(Q(-.65, .42 * A, 0), Q(.76, 1.24 * A, .11), Q(.32, .47 * A, .34), C(0xffad82));
        J.Light.Beam(Q(-.14, .21 * A, .26), Q(.27, .47 * A, .35), .06 * S, White);
        J.Light.Beam(Q(.55, .62 * A, .11), Q(1.11 + .25 * FMath::Cos(16 * Time), .62 * A, .11), .092 * S, Trim);
        if (Heavy)
            J.Hull.Box(Q(.36, 1. * A, .05), D * .46 * S, T * .18 * S, Up * .19 * S, C(0xa65583));
    }
    J.Light.Disc(Q(.21, 0, .444), D, T, .235 * S, Trim, 8);
    if (King || Locked || Fly.radius < 7.)
    {
        const Ink Color = Locked ? C(0x78ffda) : Trim;
        J.Light.Ring(P + Up * .44, D, T, S * 1.72, .081, Color, 4, -Time * 2., Turn, .57);
        J.Hull.Ring(P - Up * .39, D, T, S * 1.89, .12, Color, 24, Time, Turn, .83);
    }
    if (Heavy)
    {
        const int MaxHp = King ? 15 : 3;
        const V H = P + East * S * 1.73 + Up * .73;
        J.Hull.Flat(H, East * .16, Right * (S + .1), C(0x121932));
        for (int I = 0; I < Fly.hp; ++I)
            J.Light.Flat(H + Right * (S * ((I + .5) * 2 / MaxHp - 1.)) + Up * .05, Right * (.82 * S / MaxHp),
                         East * .109, Trim);
    }
}

void Bastion(Paint& J, double Angle, double Time, int Cooldown, int Charge)
{
    const V U = Polar(Angle, 1), R = Across(U), P = Up * 1.34;
    const Ink Green = C(0x42fdc9);
    J.Hull.Spire(P, 1.73, 1.41, .68, C(0xc8dbec), 12, Angle);
    J.Hull.Spire(P + Up * .71, 1.22, 1.02, .26, C(0x1b3f67), 10, Angle);
    J.Light.Ring(P + Up * 1.03, U, R, .85, .096, Green, 18, Time, Turn, .72);
    J.Light.Disc(P + Up * 1.085, U, R, .43, Green, 8);
    for (int Side : {-1, 1})
    {
        const V E = R * Side * .67 + P + Up * .38;
        const double Kick = FMath::Max(0, Cooldown - 6) * .15;
        J.Hull.Box(E + U * (1.96 - Kick), U * 1.21, R * .26, Up * .22, C(0xf4f6ef));
        J.Hull.Box(E + U * (2.94 - Kick), U * .32, R * .226, Up * .238, C(0x515982));
        J.Light.Box(E + U * (3.26 - Kick), U * .095, R * .202, Up * .202, Green);
        J.Light.Band(E + U * (1.18 - Kick) + Up * .255, E + U * (2.51 - Kick) + Up * .255, R * .057, Green);
        J.Hull.Box(P + R * Side * 1.44 - U * .43 + Up * .42, U * .86, R * .27, Up * .35, C(0xeab15f));
    }
    for (int I = 0; I < Charge; ++I)
        J.Light.Ring(P - Up * .51, East, Right, 2.23, .24, C(0xffbd4a), 12, I * Turn / 4. + .04, Turn / 4. - .08);
}
} // namespace

void ADriftglassMode::RenderDefense()
{
    using namespace Facet;
    Paint J(14600);
    const double Angle = Menu ? Seconds * .44 : Watch.angle * Turn / 360.;
    const V U = Polar(Angle, 1), R = Across(U);
    const Ink Mint = C(0x22fdcf);
    const V Axis(0, 0, -.31);
    J.Hull.Ring(Axis, East, Right, 27.77, .1, C(0x45a3c7), 30, Seconds * .29, Turn * .306);
    for (int I = 0; I < 16; ++I)
    {
        const V Ray = Polar(Seconds * .29 - .036 * I, 1);
        J.Hull.Band(Axis + Ray * 4.25, Axis + Ray * 27.73, Across(Ray) * .055,
                    Blend(C(0x36a1c8), C(0x213155), I / 16.));
    }
    for (int Side : {-1, 1})
    {
        V Ray = Polar(Angle + Side * Turn / 30., 1);
        J.Hull.Band(Up * 1.14 + Ray * 3.31, Up * 1.14 + Ray * 28., Across(Ray) * .064, C(0x5ca9bb));
        J.Light.Band(Up * 1.17 + Ray * 26.8, Up * 1.17 + Ray * 28., Across(Ray) * .099, Mint);
    }
    for (int I = 0; I < 14; ++I)
        J.Light.Band(U * (4.2 + I * 1.71) + Up * 1.27, U * (4.82 + I * 1.71) + Up * 1.27, R * .036, C(0x268a9c));
    J.Light.Ring(Up * 1.32, East, Right, 28, .16, Mint, 14, Angle - Turn / 30., Turn / 15.);
    if (BeamLeft > 0)
    {
        V Line = Polar(BeamAngle, 1);
        J.Light.Beam(Line * 2.83 + Up * 1.79, Line * BeamRange + Up * 1.56, .031 * BeamLeft, C(0xf5f3cb));
    }
    if (Watch.pulse > 0)
    {
        const double Phase = 1. - Watch.pulse / 45.;
        const double Radius = 3.6 + 16. * FMath::Sqrt(Phase);
        J.Light.Ring(Up * .56, East, Right, Radius, .39 - .31 * Phase, C(0xff9744), 100);
        J.Light.Ring(Up * .51, East, Right, Radius * .92, .14, Shade(Mint, 1. - Phase * .86), 64, Seconds, Turn,
                     .65);
    }
    if (Menu)
    {
        for (int I = 0; I < 8; ++I)
        {
            auto D = Driftglass::Nightwatch::Spawn(I);
            D.bearing = 23. + 45. * I + Seconds * 6.;
            D.radius = 16. + 7. * FMath::Sin(I * 5. + Seconds * .73);
            Hunter(J, D, Seconds, false);
        }
    }
    else
    {
        for (const auto& D : Watch.drones)
            if (D.active)
                Hunter(J, D, Seconds, FMath::Abs(Watch.Wrap(D.bearing - Watch.angle)) <= 12.);
        if (Watch.nextSpawn - Watch.ticks < 45 && Watch.spawned < Watch.Count)
        {
            const auto D = Watch.Spawn(Watch.spawned);
            const V At = Polar(D.bearing * Turn / 360., 28.);
            J.Light.Ring(At + Up * .37, U, R, 1.6 + FMath::Sin(Seconds * 20.) * .24, .13, C(0xff5e34), 4,
                         Seconds * 3.);
        }
    }
    Bastion(J, Angle, Seconds, Watch.cooldown, Watch.charge);
    for (const auto& S : Sparks)
        J.Light.Beam(S.P, S.P - S.Velocity * .043, .097 * S.Life, S.Tint);
    J.Show(Motion);
}
