#pragma once
#include <algorithm>
#include <array>
#include <cmath>

namespace Driftglass {
struct Drone {
    bool active = false;
    double bearing = 0.0, radius = 0.0;
    int hp = 0, id = 0;
};

struct Nightwatch {
    static constexpr int Count = 31;
    static constexpr int Slots = 12;

    std::array<Drone, Slots> drones{};
    int spawned = 0, kills = 0, leaks = 0, life = 5, state = 0;
    int charge = 2, pulse = 0, cooldown = 0, score = 0, shots = 0;
    int ticks = 0, nextSpawn = 60, wave = 1;
    double angle = 0.0;

    static double Wrap(double degrees) {
        degrees = std::fmod(degrees, 360.0);
        if (degrees >= 180.0) {
            degrees -= 360.0;
        } else if (degrees < -180.0) {
            degrees += 360.0;
        }
        return degrees == 0.0 ? 0.0 : degrees;
    }

    static Drone Spawn(int id) {
        Drone d;
        d.active = true;
        d.id = id;
        d.radius = 28.0;
        d.bearing = Wrap(id * 137 + (id % 3) * 31);
        d.hp = (id == 30) ? 15 : ((id % 5 == 0) ? 3 : 1);
        return d;
    }

    void Reset() {
        *this = Nightwatch{};
    }

    void Step(double aim, bool fire, bool burst) {
        if (state != 0) {
            return;
        }

        ++ticks;
        angle = Wrap(aim);
        if (pulse > 0) {
            --pulse;
        }
        if (cooldown > 0) {
            --cooldown;
        }

        auto killDrone = [&](Drone& d) {
            d.active = false;
            ++kills;
            charge = std::min(4, charge + 1);
            score += (d.id == 30) ? 1200 : 100;
        };

        if (spawned < Count && ticks >= nextSpawn) {
            for (int i = 0; i < Slots; ++i) {
                if (!drones[i].active) {
                    const int id = spawned;
                    drones[i] = Spawn(id);
                    ++spawned;
                    wave = 1 + id / 8;
                    nextSpawn = ticks + 108 - 12 * wave;
                    break;
                }
            }
        }

        if (burst && charge == 4 && pulse == 0) {
            charge = 0;
            pulse = 45;
            for (int i = 0; i < Slots; ++i) {
                Drone& d = drones[i];
                if (!d.active || d.radius > 16.0) {
                    continue;
                }
                d.hp -= 2;
                d.radius += 4.0;
                if (d.hp <= 0) {
                    killDrone(d);
                }
            }
        }

        if (fire && cooldown == 0) {
            ++shots;
            cooldown = 10;

            int target = -1;
            double bestRadius = 0.0;
            for (int i = 0; i < Slots; ++i) {
                const Drone& d = drones[i];
                if (!d.active) {
                    continue;
                }
                const double diff = Wrap(d.bearing - angle);
                if (std::fabs(diff) > 12.0) {
                    continue;
                }
                if (target == -1 || d.radius < bestRadius) {
                    target = i;
                    bestRadius = d.radius;
                }
            }

            if (target != -1) {
                Drone& d = drones[target];
                --d.hp;
                if (d.hp <= 0) {
                    killDrone(d);
                }
            }
        }

        for (int i = 0; i < Slots; ++i) {
            Drone& d = drones[i];
            if (!d.active) {
                continue;
            }

            const double turn = (d.id % 2 != 0) ? 0.15 : -0.15;
            d.bearing = Wrap(d.bearing + turn);

            const double reduction = (d.id == 30)
                ? (1.65 / 60.0)
                : ((2.6 + 0.24 * (d.id / 8)) / 60.0);
            d.radius -= reduction;

            if (d.radius <= 2.4) {
                d.active = false;
                ++leaks;
                life -= (d.id == 30) ? 5 : 1;
                if (life < 0) {
                    life = 0;
                }
                if (life == 0) {
                    state = -1;
                    return;
                }
            }
        }

        if (kills + leaks == Count && life > 0) {
            state = 1;
            score += 250 * life;
        }
    }
};
}
