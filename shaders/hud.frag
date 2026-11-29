#version 450

layout(location = 0) in vec2 localPx;
layout(location = 1) in vec2 barSizePx;
layout(location = 2) in flat int isPanel;
layout(location = 0) out vec4 outColor;

// Wspolny uklad UBO z 09_shader_base.frag (shapeId ustawiany z Application przez przyciski kontrolera)
layout(binding = 0) uniform UniformBufferObject {
    mat4 view;
    mat4 proj;
    vec2 resolution;
    float time;
    float w_offset;
    float nearPlane;
    float aXY;
    float aXZ;
    float aXW;
    float aYZ;
    float aYW;
    float aZW;
    float shapeId;
    float colorMode;
    float globalScale;
    float settingSelected;
} ubo;

// Nazwy figur (kody ASCII, wiersz na figure, dopelnione spacjami do 14 znakow); kolejnosc jak shapeId
const int NAME_STRIDE = 14;
const int NAME_LENS[7] = int[](3, 6, 7, 11, 9, 5, 14);
const int NAMES[98] = int[](
    66, 79, 88, 32, 32, 32, 32, 32, 32, 32, 32, 32, 32, 32,                // BOX
    83, 80, 72, 69, 82, 69, 32, 32, 32, 32, 32, 32, 32, 32,                // SPHERE
    67, 65, 80, 83, 85, 76, 69, 32, 32, 32, 32, 32, 32, 32,                // CAPSULE
    82, 79, 85, 78, 68, 69, 68, 32, 66, 79, 88, 32, 32, 32,                // ROUNDED BOX
    69, 76, 76, 73, 80, 83, 79, 73, 68, 32, 32, 32, 32, 32,                // ELLIPSOID
    84, 79, 82, 85, 83, 32, 32, 32, 32, 32, 32, 32, 32, 32,                // TORUS
    67, 82, 79, 83, 83, 45, 80, 79, 76, 89, 84, 79, 80, 69                 // CROSS-POLYTOPE
);
// Czcionka 5x7 (tylko litery uzywane w nazwach figur, '-' i spacja); kazdy wiersz to 5 bitow
int glyphRow(int ch, int y) {
    switch (ch) {
    case 65: return int[7](0x0E, 0x11, 0x11, 0x1F, 0x11, 0x11, 0x11)[y]; // A
    case 66: return int[7](0x1E, 0x11, 0x11, 0x1E, 0x11, 0x11, 0x1E)[y]; // B
    case 67: return int[7](0x0E, 0x11, 0x10, 0x10, 0x10, 0x11, 0x0E)[y]; // C
    case 68: return int[7](0x1E, 0x11, 0x11, 0x11, 0x11, 0x11, 0x1E)[y]; // D
    case 69: return int[7](0x1F, 0x10, 0x10, 0x1E, 0x10, 0x10, 0x1F)[y]; // E
    case 72: return int[7](0x11, 0x11, 0x11, 0x1F, 0x11, 0x11, 0x11)[y]; // H
    case 73: return int[7](0x0E, 0x04, 0x04, 0x04, 0x04, 0x04, 0x0E)[y]; // I
    case 76: return int[7](0x10, 0x10, 0x10, 0x10, 0x10, 0x10, 0x1F)[y]; // L
    case 78: return int[7](0x11, 0x19, 0x15, 0x13, 0x11, 0x11, 0x11)[y]; // N
    case 79: return int[7](0x0E, 0x11, 0x11, 0x11, 0x11, 0x11, 0x0E)[y]; // O
    case 80: return int[7](0x1E, 0x11, 0x11, 0x1E, 0x10, 0x10, 0x10)[y]; // P
    case 82: return int[7](0x1E, 0x11, 0x11, 0x1E, 0x14, 0x12, 0x11)[y]; // R
    case 83: return int[7](0x0F, 0x10, 0x10, 0x0E, 0x01, 0x01, 0x1E)[y]; // S
    case 84: return int[7](0x1F, 0x04, 0x04, 0x04, 0x04, 0x04, 0x04)[y]; // T
    case 85: return int[7](0x11, 0x11, 0x11, 0x11, 0x11, 0x11, 0x0E)[y]; // U
    case 88: return int[7](0x11, 0x11, 0x0A, 0x04, 0x0A, 0x11, 0x11)[y]; // X
    case 89: return int[7](0x11, 0x11, 0x0A, 0x04, 0x04, 0x04, 0x04)[y]; // Y
    case 45: return int[7](0x00, 0x00, 0x00, 0x1F, 0x00, 0x00, 0x00)[y]; // -
    case 70: return int[7](0x1F, 0x10, 0x10, 0x1E, 0x10, 0x10, 0x10)[y]; // F
    case 77: return int[7](0x11, 0x1B, 0x15, 0x15, 0x11, 0x11, 0x11)[y]; // M
    case 71: return int[7](0x0E, 0x11, 0x10, 0x17, 0x11, 0x11, 0x0F)[y]; // G
    case 74: return int[7](0x07, 0x02, 0x02, 0x02, 0x02, 0x12, 0x0C)[y]; // J
    case 75: return int[7](0x11, 0x12, 0x14, 0x18, 0x14, 0x12, 0x11)[y]; // K
    case 81: return int[7](0x0E, 0x11, 0x11, 0x11, 0x15, 0x12, 0x0D)[y]; // Q
    case 86: return int[7](0x11, 0x11, 0x11, 0x11, 0x11, 0x0A, 0x04)[y]; // V
    case 87: return int[7](0x11, 0x11, 0x11, 0x15, 0x15, 0x1B, 0x11)[y]; // W
    case 90: return int[7](0x1F, 0x01, 0x02, 0x04, 0x08, 0x10, 0x1F)[y]; // Z
    case 37: return int[7](0x18, 0x19, 0x02, 0x04, 0x08, 0x13, 0x03)[y]; // %
    case 48: return int[7](0x0E, 0x11, 0x13, 0x15, 0x19, 0x11, 0x0E)[y]; // 0
    case 49: return int[7](0x04, 0x0C, 0x04, 0x04, 0x04, 0x04, 0x0E)[y]; // 1
    case 50: return int[7](0x0E, 0x11, 0x01, 0x02, 0x04, 0x08, 0x1F)[y]; // 2
    case 51: return int[7](0x1F, 0x02, 0x04, 0x02, 0x01, 0x11, 0x0E)[y]; // 3
    case 52: return int[7](0x02, 0x06, 0x0A, 0x12, 0x1F, 0x02, 0x02)[y]; // 4
    case 53: return int[7](0x1F, 0x10, 0x1E, 0x01, 0x01, 0x11, 0x0E)[y]; // 5
    case 54: return int[7](0x06, 0x08, 0x10, 0x1E, 0x11, 0x11, 0x0E)[y]; // 6
    case 55: return int[7](0x1F, 0x01, 0x02, 0x04, 0x08, 0x08, 0x08)[y]; // 7
    case 56: return int[7](0x0E, 0x11, 0x11, 0x0E, 0x11, 0x11, 0x0E)[y]; // 8
    case 57: return int[7](0x0E, 0x11, 0x11, 0x0F, 0x01, 0x02, 0x0C)[y]; // 9
    default: return 0;                                                   // spacja
    }
}

// Teksty panelu ustawien (kody ASCII w jednej tablicy; offset/dlugosc podawane osobno)
const int PANEL_STR[47] = int[](
    67, 79, 76, 79, 82, 32, 77, 79, 68, 69,                 // 0  COLOR MODE (10)
    83, 67, 65, 76, 69,                                     // 10 SCALE (5)
    78, 79, 82, 77, 65, 76, 83,                             // 15 NORMALS (7)
    70, 65, 67, 69, 83, 32, 52, 68,                         // 22 FACES 4D (8)
    70, 65, 67, 69, 83, 32, 83, 84, 65, 66, 76, 69,         // 30 FACES STABLE (12)
    83, 79, 76, 73, 68                                      // 42 SOLID (5)
);
const int COLOR_OFFSET[4] = int[](15, 22, 30, 42);
const int COLOR_LEN[4]    = int[](7, 8, 12, 5);

// Czy piksel p (w jednostkach "kropek" od lewego gornego rogu tekstu) nalezy do znaku nr cell
bool charHit(int ch, vec2 p, int cell) {
    if (p.y < 0.0 || p.y >= 7.0) return false;
    float x = p.x - float(cell) * 6.0;
    if (x < 0.0 || x >= 5.0) return false;
    return ((glyphRow(ch, int(p.y)) >> (4 - int(x))) & 1) == 1;
}

// Tekst z PANEL_STR; origin to lewy gorny rog tekstu wyrodkowanego w szerokosci w
bool tableTextHit(vec2 q, float w, float y0, float dotPx, int base, int len) {
    float textW = (float(len) * 6.0 - 1.0) * dotPx;
    vec2 p = (q - vec2((w - textW) * 0.5, y0)) / dotPx;
    if (p.x < 0.0) return false;
    int cell = int(floor(p.x / 6.0));
    if (cell >= len) return false;
    return charHit(PANEL_STR[base + cell], p, cell);
}

// Wartosc skali jako procent, np. "125%"
bool scaleTextHit(vec2 q, float w, float y0, float dotPx) {
    int percent = int(ubo.globalScale * 100.0 + 0.5);
    int digits = percent >= 100 ? 3 : 2;
    int len = digits + 1;
    float textW = (float(len) * 6.0 - 1.0) * dotPx;
    vec2 p = (q - vec2((w - textW) * 0.5, y0)) / dotPx;
    if (p.x < 0.0) return false;
    int cell = int(floor(p.x / 6.0));
    if (cell >= len) return false;
    int ch = 37; // '%'
    if (cell < digits) {
        int place = digits - 1 - cell;
        int div = place == 2 ? 100 : (place == 1 ? 10 : 1);
        ch = 48 + (percent / div) % 10;
    }
    return charHit(ch, p, cell);
}

// Panel ustawien: lista pozycji (nazwa + aktualny tryb); wybrana pozycja jest odwrocona
float settingsPanelColor(vec2 pp, vec2 panelSize) {
    const int ITEM_COUNT = 2;
    float itemH = panelSize.y * 0.26;
    float gap = panelSize.y * 0.04;
    float mX = panelSize.x * 0.05;
    float mY = panelSize.y * 0.05;
    float itemW = panelSize.x - 2.0 * mX;
    float border = max(2.0, itemH * 0.06);

    for (int i = 0; i < ITEM_COUNT; i++) {
        vec2 q = pp - vec2(mX, mY + float(i) * (itemH + gap));
        if (q.x < 0.0 || q.y < 0.0 || q.x >= itemW || q.y >= itemH) continue;

        bool selected = (i == int(ubo.settingSelected + 0.5));
        bool isBorder = q.x < border || q.y < border || q.x >= itemW - border || q.y >= itemH - border;
        if (isBorder) return 0.0;

        float nameDot = itemH * 0.30 / 7.0;
        float valueDot = itemH * 0.22 / 7.0;
        float nameY = itemH * 0.12;
        float valueY = itemH * 0.58;

        bool ink;
        if (i == 0) {
            int mode = clamp(int(ubo.colorMode + 0.5), 0, 3);
            ink = tableTextHit(q, itemW, nameY, nameDot, 0, 10)
               || tableTextHit(q, itemW, valueY, valueDot, COLOR_OFFSET[mode], COLOR_LEN[mode]);
        } else {
            ink = tableTextHit(q, itemW, nameY, nameDot, 10, 5)
               || scaleTextHit(q, itemW, valueY, valueDot);
        }
        // Wybrana pozycja: czarne tlo i biale znaki; pozostale odwrotnie
        return (selected != ink) ? 0.0 : 1.0;
    }
    return 1.0;
}

// ==========================================
// TITLE SCREEN (ten sam styl: bialy panel, czarna ramka, czarny tekst 5x7)
// ==========================================
const int TS_COUNT = 244;
const int TS_TITLE1_OFF = 0;
const int TS_TITLE1_LEN = 9;
const int TS_TITLE2_OFF = 9;
const int TS_TITLE2_LEN = 2;
const int TS_PRESS1_OFF = 11;
const int TS_PRESS1_LEN = 13;
const int TS_PRESS2_OFF = 24;
const int TS_PRESS2_LEN = 8;
const int TS_HEADER_OFF = 32;
const int TS_HEADER_LEN = 8;
// TESSERACT, VR, PRESS TRIGGER, TO START, CONTROLS, a dalej pary (etykieta, akcja) wierszy rozpiski
const int TS[TS_COUNT] = int[](84, 69, 83, 83, 69, 82, 65, 67, 84, 86, 82, 80, 82, 69, 83, 83, 32, 84, 82, 73, 71, 71, 69, 82, 84, 79, 32, 83, 84, 65, 82, 84, 67, 79, 78, 84, 82, 79, 76, 83, 76, 32, 83, 84, 73, 67, 75, 82, 79, 84, 65, 84, 69, 32, 88, 89, 32, 88, 90, 82, 32, 83, 84, 73, 67, 75, 32, 88, 82, 79, 84, 65, 84, 69, 32, 89, 90, 82, 32, 83, 84, 73, 67, 75, 32, 89, 77, 79, 86, 69, 32, 87, 65, 82, 79, 84, 65, 84, 69, 32, 88, 87, 66, 82, 79, 84, 65, 84, 69, 32, 89, 90, 88, 82, 79, 84, 65, 84, 69, 32, 89, 87, 89, 82, 79, 84, 65, 84, 69, 32, 90, 87, 76, 32, 71, 82, 73, 80, 82, 79, 84, 65, 84, 69, 32, 51, 68, 82, 32, 71, 82, 73, 80, 82, 79, 84, 65, 84, 69, 32, 52, 68, 84, 82, 73, 71, 71, 69, 82, 83, 67, 72, 65, 78, 71, 69, 32, 83, 72, 65, 80, 69, 77, 69, 78, 85, 32, 66, 84, 78, 79, 80, 69, 78, 32, 83, 69, 84, 84, 73, 78, 71, 83, 89, 32, 88, 32, 73, 78, 32, 77, 69, 78, 85, 83, 67, 82, 79, 76, 76, 84, 82, 73, 71, 71, 69, 82, 32, 77, 69, 78, 85, 67, 72, 65, 78, 71, 69, 32, 86, 65, 76, 85, 69);
const int ROW_COUNT = 13;
const int ROW_COLS = 26; // 13 znakow etykiety + 13 znakow akcji
const int ROW_LABEL_OFF[ROW_COUNT] = int[](40, 59, 77, 92, 102, 112, 122, 132, 147, 162, 182, 203, 220);
const int ROW_LABEL_LEN[ROW_COUNT] = int[](7, 9, 9, 1, 1, 1, 1, 6, 6, 8, 8, 11, 12);
const int ROW_ACT_OFF[ROW_COUNT] = int[](47, 68, 86, 93, 103, 113, 123, 138, 153, 170, 190, 214, 232);
const int ROW_ACT_LEN[ROW_COUNT] = int[](12, 9, 6, 9, 9, 9, 9, 9, 9, 12, 13, 6, 12);

// Rozmiar "kropki" tak, zeby tekst o len znakach zmiescil sie w boxW pikseli
float dotFit(float boxW, int len) { return boxW / (float(len) * 6.0 - 1.0); }

// Tekst z TS wyrownany do lewej, zaczyna sie w x0 (piksele)
bool tsHit(vec2 q, float x0, float y0, float dotPx, int base, int len) {
    vec2 p = (q - vec2(x0, y0)) / dotPx;
    if (p.x < 0.0) return false;
    int cell = int(floor(p.x / 6.0));
    if (cell >= len) return false;
    return charHit(TS[base + cell], p, cell);
}

bool tsHitCentered(vec2 q, float w, float y0, float dotPx, int base, int len) {
    float textW = (float(len) * 6.0 - 1.0) * dotPx;
    return tsHit(q, (w - textW) * 0.5, y0, dotPx, base, len);
}

bool onBorder(vec2 q, vec2 size, float border) {
    return q.x < border || q.y < border || q.x >= size.x - border || q.y >= size.y - border;
}

// Lewy panel: tytul oraz pole "PRESS TRIGGER TO START" w stylu wybranej pozycji ustawien (odwrocone kolory)
float titlePanelColor(vec2 q, vec2 size) {
    if (onBorder(q, size, max(3.0, size.y * 0.012))) return 0.0;

    float titleDot = dotFit(size.x * 0.86, TS_TITLE1_LEN);
    float titleY = size.y * 0.10;
    if (tsHitCentered(q, size.x, titleY, titleDot, TS_TITLE1_OFF, TS_TITLE1_LEN)) return 0.0;
    if (tsHitCentered(q, size.x, titleY + 10.0 * titleDot, titleDot, TS_TITLE2_OFF, TS_TITLE2_LEN)) return 0.0;

    vec2 boxSize = vec2(size.x * 0.86, size.y * 0.38);
    vec2 b = q - vec2((size.x - boxSize.x) * 0.5, size.y * 0.52);
    if (b.x >= 0.0 && b.y >= 0.0 && b.x < boxSize.x && b.y < boxSize.y) {
        float d = dotFit(boxSize.x * 0.9, TS_PRESS1_LEN);
        float y1 = (boxSize.y - 17.0 * d) * 0.5;
        bool ink = tsHitCentered(b, boxSize.x, y1, d, TS_PRESS1_OFF, TS_PRESS1_LEN)
                || tsHitCentered(b, boxSize.x, y1 + 10.0 * d, d, TS_PRESS2_OFF, TS_PRESS2_LEN);
        return ink ? 1.0 : 0.0;
    }
    return 1.0;
}

// Prawy panel: naglowek i lista "przycisk - akcja"
float controlsPanelColor(vec2 q, vec2 size) {
    if (onBorder(q, size, max(3.0, size.y * 0.012))) return 0.0;

    float headerDot = dotFit(size.x * 0.5, TS_HEADER_LEN);
    float headerY = size.y * 0.04;
    if (tsHitCentered(q, size.x, headerY, headerDot, TS_HEADER_OFF, TS_HEADER_LEN)) return 0.0;

    float rowDot = dotFit(size.x * 0.90, ROW_COLS);
    float marginX = size.x * 0.05;
    float listY = size.y * 0.16;
    float pitch = size.y * 0.80 / float(ROW_COUNT);

    float ly = q.y - listY;
    if (ly < 0.0) {
        // linia pod naglowkiem
        return (q.y > listY - size.y * 0.02 && q.y < listY - size.y * 0.02 + max(2.0, size.y * 0.006)) ? 0.0 : 1.0;
    }
    int row = int(floor(ly / pitch));
    if (row >= ROW_COUNT) return 1.0;

    float inRow = ly - float(row) * pitch;
    if (inRow > pitch - max(1.0, size.y * 0.003)) return 0.0; // separator wierszy

    float textY = (pitch - 7.0 * rowDot) * 0.5;
    float actionX = marginX + 13.0 * 6.0 * rowDot;
    vec2 r = vec2(q.x, inRow);
    if (tsHit(r, marginX, textY, rowDot, ROW_LABEL_OFF[row], ROW_LABEL_LEN[row])) return 0.0;
    if (tsHit(r, actionX, textY, rowDot, ROW_ACT_OFF[row], ROW_ACT_LEN[row])) return 0.0;
    return 1.0;
}

void main() {
    if (isPanel == 2) {
        outColor = vec4(0.0, 0.0, 0.0, 1.0); // tlo ekranu tytulowego
        return;
    }
    if (isPanel == 3) {
        outColor = vec4(vec3(titlePanelColor(localPx, barSizePx)), 1.0);
        return;
    }
    if (isPanel == 4) {
        outColor = vec4(vec3(controlsPanelColor(localPx, barSizePx)), 1.0);
        return;
    }
    if (isPanel == 1) {
        outColor = vec4(vec3(settingsPanelColor(localPx, barSizePx)), 1.0);
        return;
    }
    const float DOT = 0.5 / 7.0; // tekst zajmuje 50% wysokosci paska

    int shape = clamp(int(ubo.shapeId + 0.5), 0, 6);
    int textLen = NAME_LENS[shape];

    float dot_ = barSizePx.y * DOT;
    float textW = (float(textLen) * 6.0 - 1.0) * dot_;
    vec2 p = (localPx - vec2((barSizePx.x - textW) * 0.5, barSizePx.y * 0.25)) / dot_;

    vec3 col = vec3(1.0);
    if (p.x >= 0.0 && p.y >= 0.0 && p.y < 7.0) {
        int cell = int(floor(p.x / 6.0));
        float inCell = p.x - float(cell) * 6.0;
        if (cell < textLen && inCell < 5.0) {
            if (((glyphRow(NAMES[shape * NAME_STRIDE + cell], int(p.y)) >> (4 - int(inCell))) & 1) == 1) {
                col = vec3(0.0);
            }
        }
    }
    outColor = vec4(col, 1.0);
}
