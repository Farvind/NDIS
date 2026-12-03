// =====================================================
// VISITOR PREFERENCES
//
// What each visitor has switched on in the accessibility panel.
// Remembered per browser in localStorage so the font/spacing they
// picked follows them from page to page and across visits. Every
// read/write is wrapped in try/catch: private windows and blocked
// storage simply fall back to defaults instead of crashing the page.
// =====================================================

export type ReadingFont = "default" | "opendyslexic" | "lexend" | "verdana";
export type ReadingTint = "none" | "cream" | "blue" | "green" | "peach";

export interface VisitorPrefs {
    minimised: boolean;

    // Read aloud
    rate: number;
    voiceURI: string | null;
    highlightColor: string;
    clickToRead: boolean;

    // Reading / dyslexia tools
    font: ReadingFont;
    textScale: number;      // 1 = 100%
    letterSpacing: number;  // em
    wordSpacing: number;    // em
    lineHeight: number;     // 0 = leave the page's own line height
    tint: ReadingTint;
}

const STORAGE_KEY = "site-a11y-prefs-v1";

export function defaultPrefs(rate = 1, highlightColor = "#fde047"): VisitorPrefs {
    return {
        minimised: false,
        rate,
        voiceURI: null,
        highlightColor,
        clickToRead: false,
        font: "default",
        textScale: 1,
        letterSpacing: 0,
        wordSpacing: 0,
        lineHeight: 0,
        tint: "none",
    };
}

// One-click "Dyslexia friendly" preset, based on common guidance
// (British Dyslexia Association style guide): a clear, heavier-
// bottomed font, extra letter/word spacing, roomier lines and a
// soft off-white background to cut glare.
export const DYSLEXIA_PRESET: Pick<
    VisitorPrefs,
    "font" | "letterSpacing" | "wordSpacing" | "lineHeight" | "tint"
> = {
    font: "opendyslexic",
    letterSpacing: 0.05,
    wordSpacing: 0.16,
    lineHeight: 1.8,
    tint: "cream",
};

export function isDyslexiaModeOn(prefs: VisitorPrefs): boolean {
    return prefs.font !== "default" || prefs.letterSpacing > 0 ||
        prefs.wordSpacing > 0 || prefs.lineHeight > 0 || prefs.tint !== "none";
}

export function loadPrefs(fallback: VisitorPrefs): VisitorPrefs {
    try {
        const raw = window.localStorage.getItem(STORAGE_KEY);

        if (!raw) {
            return fallback;
        }

        return { ...fallback, ...(JSON.parse(raw) as Partial<VisitorPrefs>) };
    } catch {
        return fallback;
    }
}

export function savePrefs(prefs: VisitorPrefs) {
    try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(prefs));
    } catch {
        // Storage unavailable — prefs just won't persist.
    }
}

export const TINT_COLORS: Record<Exclude<ReadingTint, "none">, string> = {
    cream: "#fbf3dc",
    blue: "#dbeafe",
    green: "#dcfce7",
    peach: "#ffe4d6",
};

const FONT_STACKS: Record<Exclude<ReadingFont, "default">, string> = {
    opendyslexic: "\"OpenDyslexic\", \"Comic Sans MS\", sans-serif",
    lexend: "\"Lexend\", Verdana, sans-serif",
    verdana: "Verdana, Tahoma, \"Segoe UI\", sans-serif",
};

const ROOT_CLASSES = ["a11y-font", "a11y-scale", "a11y-spacing", "a11y-lh", "a11y-click-read"];
const ROOT_VARS = ["--a11y-font", "--a11y-scale", "--a11y-letter", "--a11y-word", "--a11y-lh", "--a11y-hl", "--a11y-hl-soft", "--a11y-accent"];

function hexToRgba(hex: string, alpha: number): string {
    const clean = hex.replace("#", "");
    const full = clean.length === 3 ? clean.split("").map((c) => c + c).join("") : clean;
    const num = Number.parseInt(full, 16);

    if (Number.isNaN(num) || full.length !== 6) {
        return `rgba(253, 224, 71, ${alpha})`;
    }

    return `rgba(${(num >> 16) & 255}, ${(num >> 8) & 255}, ${num & 255}, ${alpha})`;
}

// Pushes the visitor's choices onto <html> as classes + CSS variables.
// accessibility.css turns those into !important overrides scoped to
// the public site (.site), which is what lets them beat the inline
// styles every builder widget renders with — and why it works the
// same on pages built in the editor and pages created via the API.
export function applyPrefsToDocument(
    prefs: VisitorPrefs,
    options: { dyslexiaTools: boolean; clickToRead: boolean; accentColor: string }
) {
    const html = document.documentElement;
    const tools = options.dyslexiaTools;

    html.classList.toggle("a11y-font", tools && prefs.font !== "default");
    html.classList.toggle("a11y-scale", tools && prefs.textScale !== 1);
    html.classList.toggle("a11y-spacing", tools && (prefs.letterSpacing > 0 || prefs.wordSpacing > 0));
    html.classList.toggle("a11y-lh", tools && prefs.lineHeight > 0);
    html.classList.toggle("a11y-click-read", options.clickToRead);

    if (prefs.font !== "default") {
        html.style.setProperty("--a11y-font", FONT_STACKS[prefs.font]);
    }

    html.style.setProperty("--a11y-scale", String(prefs.textScale));
    html.style.setProperty("--a11y-letter", `${prefs.letterSpacing}em`);
    html.style.setProperty("--a11y-word", `${prefs.wordSpacing}em`);
    html.style.setProperty("--a11y-lh", String(prefs.lineHeight || 1.5));
    html.style.setProperty("--a11y-hl", prefs.highlightColor);
    html.style.setProperty("--a11y-hl-soft", hexToRgba(prefs.highlightColor, 0.28));
    html.style.setProperty("--a11y-accent", options.accentColor);
}

// Called when leaving the public site (e.g. into /admin), so none of
// the visitor's reading overrides leak into the CMS itself.
export function clearPrefsFromDocument() {
    const html = document.documentElement;

    ROOT_CLASSES.forEach((cls) => html.classList.remove(cls));
    ROOT_VARS.forEach((v) => html.style.removeProperty(v));
}
