#include "DriftglassMode.h"
#include "Engine/Canvas.h"
#include "Engine/Engine.h"
#include "Engine/Font.h"
#include "Facet.h"

namespace
{
using namespace Facet;

// Hand-cut 5×7 glyphs for titles and numerals. The slanted scan lines stay
// sharp at any viewport size and need no external font atlas.
const char* Pattern(TCHAR Letter)
{
    switch (Letter)
    {
    case 'A':
        return "EHHVHHH";
    case 'B':
        return "UHHUHHU";
    case 'C':
        return "FGGGGGF";
    case 'D':
        return "UHHHHHU";
    case 'E':
        return "VGGUGGV";
    case 'F':
        return "VGGUGGG";
    case 'G':
        return "FGGNHHF";
    case 'H':
        return "HHHVHHH";
    case 'I':
        return "E44444E";
    case 'J':
        return "71111HE";
    case 'K':
        return "HIKOKIH";
    case 'L':
        return "GGGGGGV";
    case 'M':
        return "HRLLHHH";
    case 'N':
        return "HPPLJJH";
    case 'O':
        return "EHHHHHE";
    case 'P':
        return "UHHUGGG";
    case 'Q':
        return "EHHHLIF";
    case 'R':
        return "UHHUKIH";
    case 'S':
        return "FGGE11U";
    case 'T':
        return "V444444";
    case 'U':
        return "HHHHHHE";
    case 'V':
        return "HHHHHA4";
    case 'W':
        return "HHHLLLA";
    case 'X':
        return "HHA4AHH";
    case 'Y':
        return "HHA4444";
    case 'Z':
        return "V1248GV";
    case '0':
        return "EHJLPHE";
    case '1':
        return "4C4444E";
    case '2':
        return "EH1248V";
    case '3':
        return "U11E11U";
    case '4':
        return "26AIV22";
    case '5':
        return "VGGU11U";
    case '6':
        return "FGGUHHE";
    case '7':
        return "V122488";
    case '8':
        return "EHHEHHE";
    case '9':
        return "EHHF11U";
    default:
        return "0000000";
    }
}
struct Panel
{
    AHUD* HUD;
    float Scale;
    float W;
    float H;
    Ink White = C(0xfff6e8), Midnight = C(0x0b1128), Cyan = C(0x66ffdd), Amber = C(0xffb34e);
    Ink Paper = C(0xc6cce7);
    void Rect(float X, float Y, float Width, float Height, Ink Color, float Alpha = 1.f) const
    {
        Color.A = Alpha;
        HUD->DrawRect(Color, X * Scale, Y * Scale, Width * Scale, Height * Scale);
    }
    void Bar(float X, float Y, float Length, float Height, float T, Ink Tint) const
    {
        Rect(X, Y, Length, Height, Paper, .23f);
        Rect(X, Y, Length * FMath::Clamp(T, 0.f, 1.f), Height, Tint);
    }
    void Print(const FString& Text, float X, float Y, float Size, Ink Color, float Align = 0.f) const
    {
        auto* Font = GEngine->GetLargeFont();
        float Width = 0, Height = 0;
        HUD->GetTextSize(Text, Width, Height, Font, 1.f);
        float Zoom = Size * Scale / FMath::Max(1.f, Height);
        HUD->DrawText(Text, Color, X * Scale - Align * Zoom * Width, Y * Scale, Font, Zoom);
    }
    void Letters(const FString& Text, float X, float Y, float Size, Ink Color, float Align = 0.f) const
    {
        X -= Align * Size * (Text.Len() * 6 - 1);
        for (TCHAR Letter : Text)
        {
            const char* Rows = Pattern(Letter);
            for (int J = 0; J < 7; ++J)
            {
                const int Bits = Rows[J] >= 'A' ? Rows[J] - 'A' + 10 : Rows[J] - '0';
                for (int K = 0; K < 5; ++K)
                    if (Bits & (16 >> K))
                        Rect(X + (K + (6 - J) * .18f) * Size, Y + J * Size, Size * 1.08f, Size * 1.05f, Color);
            }
            X += 6 * Size;
        }
    }
    void Heart(float X, float Y, Ink Color) const
    {
        Rect(X + 2, Y, 5, 3, Color);
        Rect(X + 9, Y, 5, 3, Color);
        Rect(X, Y + 3, 16, 5, Color);
        Rect(X + 2, Y + 8, 12, 3, Color);
        Rect(X + 4, Y + 11, 8, 2, Color);
        Rect(X + 6, Y + 13, 4, 2, Color);
    }
};
}

void ADriftglassHUD::DrawHUD()
{
    Super::DrawHUD();
    if (!Canvas)
        return;
    const auto* M = GetWorld()->GetAuthGameMode<ADriftglassMode>();
    if (!M)
        return;
    const float W = Canvas->SizeX, H = Canvas->SizeY, S = FMath::Min(W / 1280.f, H / 720.f);
    if (S <= 0.f)
        return;
    Panel UI{this, S, W / S, H / S};
    const bool Night = M->Night;
    const auto& Ship = M->Rail;
    const auto& Gun = M->Watch;
    const FLinearColor Accent = Night ? UI.Cyan : UI.Amber;
    const float Mid = UI.W * .5f;
    const int32 Best = Night ? M->TowerBest : M->RailBest;
    const int32 Score = Night ? Gun.score : Ship.score;
    const int32 Health = Night ? Gun.life : Ship.life;
    const FString Name = Night ? TEXT("NIGHTWATCH") : TEXT("SUNRAIL");
    const auto Wht = UI.White, Dark = UI.Midnight, Soft = UI.Paper;
    if (!M->Ready)
    {
        UI.Print(TEXT("Materials missing. Run Tools/materials.py in Unreal Editor."), Mid, UI.H * .5f, 28, Wht,
                 .5f);
        return;
    }
    if (M->Menu)
    {
        const float X = 76, Y = UI.H * .5f - 274;
        for (int I = 0; I < 130; ++I)
        {
            float U = float(I) / 130;
            const float Left = FMath::RoundToFloat(I * 5 * S) / S;
            const float Edge = FMath::RoundToFloat((I + 1) * 5 * S) / S;
            UI.Rect(Left, 0, Edge - Left, UI.H, Dark, FMath::Clamp(1.47f - U * 1.42f, .0f, .96f));
        }
        UI.Letters(TEXT("DRIFTGLASS"), X, Y, 3.8f, Wht);
        UI.Rect(X, Y + 46, 42, 3, Accent);
        UI.Print(TEXT("ARCBOLT     /     FLIGHT & DEFENSE"), X + 58, Y + 37, 20, Soft);
        UI.Rect(X, Y + 111, 44, 29, Accent);
        UI.Letters(Night ? TEXT("02") : TEXT("01"), X + 9, Y + 118, 2, Dark);
        UI.Print(Night ? TEXT("REACTOR DEFENSE    /    4 WAVES") : TEXT("COAST RUN    /    48 GATES"), X + 61,
                 Y + 113, 21, Wht);
        UI.Letters(Name, X, Y + 166, Night ? 7.4f : 10.f, Wht);
        UI.Print(Night ? TEXT("Keep the reactor alive. Clear all four waves.")
                       : TEXT("Catch the halos. Dodge the red gates."),
                 X, Y + 267, 26, Wht);
        UI.Print(Night ? TEXT("Aim with the mouse. Hold left click to shoot.")
                       : TEXT("Switch lanes with A / D or the arrow keys."),
                 X, Y + 303, 23, Soft);
        UI.Print(Night ? TEXT("At 4 charge, press E to repel close targets.")
                       : TEXT("At 3 charge, press Space to break through."),
                 X, Y + 334, 23, Soft);
        UI.Rect(X, Y + 411, 216, 53, Accent);
        UI.Print(TEXT("ENTER     /     PLAY"), X + 108, Y + 424, 25, Dark, .5f);
        UI.Print(TEXT("V   Watch a run"), X + 245, Y + 426, 22, Wht);
        UI.Print(Night ? TEXT("1    Sunrail       /       2    NIGHTWATCH")
                       : TEXT("1    SUNRAIL       /       2    Nightwatch"),
                 X, Y + 504, 23, Wht);
        UI.Print(TEXT("TAB    Switch games       ESC    Quit"), X, Y + 538, 19, Soft);
        return;
    }
    if (M->Impact > 0 && M->State() == 0)
    {
        UI.Rect(0, 0, UI.W, UI.H, C(0xff3448), M->Impact * .006f);
    }
    const float X = 32, Y = 29;
    UI.Rect(X, Y, 278, 80, Dark, .91f);
    UI.Rect(X, Y, 4, 80, Accent);
    UI.Letters(Name, X + 20, Y + 14, 3.2f, Wht);
    for (int I = 0; I < (Night ? 5 : 3); I++)
        UI.Heart(X + 20 + I * 24, Y + 51, I < Health ? C(0xff6373) : C(0x494461));
    UI.Print(FString::Printf(TEXT("%06d"), Score), X + 258, Y + 41, 28, Accent, 1);
    const float MeterX = UI.W - 290;
    UI.Rect(MeterX, Y, 258, 80, Dark, .91f);
    UI.Print(Night ? FString::Printf(TEXT("WAVE    %02d / 04"), Gun.wave)
                   : FString::Printf(TEXT("HALOS    %02d / 48"), Ship.halos),
             MeterX + 18, Y + 13, 25, Wht);
    const FString Count = Night ? FString::Printf(TEXT("%02d    DOWN"), Gun.kills)
                                : FString::Printf(TEXT("%d    KM/H"), FMath::RoundToInt32(Ship.speed * 3.6));
    UI.Print(Count, MeterX + 18, Y + 43, 22, Soft);
    const float Line = Night ? float(Gun.kills + Gun.leaks) / Gun.Count : float(Ship.meters / Ship.Finish);
    UI.Bar(0, 0, UI.W, 5, Line, Accent);
    const float Bottom = UI.H - 89;
    UI.Rect(X, Bottom, 278, 61, Dark, .94f);
    const int32 Charge = Night ? Gun.charge : Ship.charge;
    const int32 Max = Night ? 4 : 3;
    const bool Can = Charge == Max;
    UI.Print(Night ? (Can ? TEXT("E    PULSE READY") : TEXT("PULSE"))
                   : (Can          ? TEXT("SPACE    BOOST READY")
                      : Ship.boost ? TEXT("BOOSTING")
                                   : TEXT("BOOST")),
             X + 18, Bottom + 7, 20, Can ? UI.Cyan : Wht);
    for (int I = 0; I < Max; ++I)
        UI.Rect(X + 18 + I * 244.f / Max, Bottom + 38, 244.f / Max - 4, 10, I < Charge ? Accent : C(0x374467));
    const FString Tips = M->Pilot ? TEXT("AUTOPILOT     /     R   Play from start")
                         : Night  ? TEXT("Aim   Mouse    /    Shoot   LMB    /    Pulse   E")
                                  : TEXT("Steer   A  D    /    Boost   Space");
    UI.Rect(UI.W - 475, Bottom, 443, 61, Dark, .92f);
    UI.Print(Tips, UI.W - 52, Bottom + 6, 20, Wht, 1);
    UI.Print(M->Muted ? TEXT("P   Pause      M   Sound on      Esc   Menu")
                      : TEXT("P   Pause      M   Mute      Esc   Menu"),
             UI.W - 52, Bottom + 32, 18, Soft, 1);
    if (M->Flash > 0 && !M->Held && M->State() == 0)
    {
        const float Row = Night ? UI.H - 71 : 132;
        UI.Rect(Mid - 102, Row, 204, 39, Dark, .89f);
        UI.Print(M->Callout, Mid, Row + 6, 25, M->Impact ? C(0xff725a) : UI.Cyan, .5f);
    }
    if (!M->State() && !M->Held)
        return;
    const float Top = UI.H * .5f - 148;
    const bool Win = M->State() > 0;
    UI.Rect(0, 0, UI.W, UI.H, Dark, .37f);
    UI.Rect(Mid - 308, Top, 616, 296, Dark, .96f);
    UI.Rect(Mid - 308, Top, 616, 4, Accent);
    UI.Letters(M->Held ? TEXT("PAUSED")
               : Win   ? TEXT("CLEAR")
                       : TEXT("LOST"),
               Mid, Top + 39, 9, Win ? UI.Cyan : Wht, .5f);
    UI.Print(FString::Printf(TEXT("SCORE    %06d      /      BEST    %06d"), Score, int32(Best)), Mid, Top + 131,
             28, Wht, .5f);
    UI.Print(Night ? FString::Printf(TEXT("Targets down    %d       Hull hits    %d"), Gun.kills, Gun.leaks)
                   : FString::Printf(TEXT("Halos    %d        Best chain    %d        Broken    %d"), Ship.halos,
                                     Ship.best, Ship.broken),
             Mid, Top + 172, 22, Soft, .5f);
    UI.Print(M->Held ? TEXT("P   Resume       R   Restart       ESC   Menu")
                     : TEXT("ENTER   Play again       ESC   Menu"),
             Mid, Top + 230, 23, Accent, .5f);
}
