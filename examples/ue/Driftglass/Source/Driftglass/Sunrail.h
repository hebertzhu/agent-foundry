#pragma once
#include <algorithm>
#include <cmath>

namespace Driftglass {
struct Gate {
    int lane;       // -1, 0 or 1: the clear lane with the energy halo
    int open;       // second safe lane, or same as lane
    double distance;
};

struct Sunrail {
    static constexpr int Count = 48;
    static constexpr double Finish = 50.0 + 32.0 * (Count - 1) + 42.0;

    int lane = 0, next = 0, life = 3, charge = 0;
    int streak = 0, best = 0, score = 0, halos = 0, broken = 0;
    int boost = 0, mercy = 0, state = 0;
    double x = 0.0, meters = 0.0, speed = 24.0;

    static Gate At(int i) {
        // Halo pattern repeats each octave and flips on odd octaves.
        static constexpr int pattern[8] = {0, -1, 0, 1, 0, -1, 0, 1};
        int halo = pattern[i % 8];
        if ((i / 8) % 2 != 0) halo = -halo;
        const int open = (i % 4 == 1) ? 0 : halo;
        return {halo, open, 50.0 + 32.0 * static_cast<double>(i)};
    }

    void Reset() {
        lane = 0;
        next = 0;
        life = 3;
        charge = 0;
        streak = 0;
        best = 0;
        score = 0;
        halos = 0;
        broken = 0;
        boost = 0;
        mercy = 0;
        state = 0;
        x = 0.0;
        meters = 0.0;
        speed = 24.0;
    }

    void Step(int turn, bool activate) {
        if (state != 0) return;

        // 1. Steer, advance positional timers, and maybe start a boost.
        if (turn != 0) lane += (turn > 0) ? 1 : -1;
        lane = std::clamp(lane, -1, 1);
        const double target = static_cast<double>(lane);
        if (x < target) x = std::min(x + 0.10, target);
        else if (x > target) x = std::max(x - 0.10, target);

        if (boost > 0) --boost;
        if (mercy > 0) --mercy;
        // charge is a meter: a full meter (3) is consumed entirely to fire.
        if (activate && charge == 3 && boost == 0) {
            boost = 100;
            charge = 0;
        }

        // 2. Speed uses the pre-advance meters; then consume crossed gates.
        speed = 24.0 + std::min(12.0, meters / 110.0) + (boost > 0 ? 11.0 : 0.0);
        meters += speed / 60.0;

        while (state == 0 && next < Count && At(next).distance <= meters) {
            const Gate g = At(next);
            ++next;

            // Nearest integer lane, with ties rounded away from zero.
            const int ship = (x >= 0.0)
                ? static_cast<int>(x + 0.5)
                : static_cast<int>(x - 0.5);

            if (ship == g.lane) {
                ++halos;
                ++streak;
                if (streak > best) best = streak;
                score += 100 + 10 * std::min(10, streak);
                if (charge < 3) ++charge;
            } else if (ship == g.open) {
                streak = 0;
            } else if (boost > 0) {
                ++broken;
                score += 60;
            } else {
                streak = 0;
                if (mercy == 0) {
                    --life;
                    mercy = 45;
                    if (life <= 0) {
                        state = -1;
                        break;
                    }
                }
            }
        }

        // 4. Finish bonus applies once, only if still alive.
        if (state == 0 && meters >= Finish) {
            meters = Finish;
            score += 250 * life;
            state = 1;
        }
    }
};
}
