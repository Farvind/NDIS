import { useEffect, useState } from "react";
import type { CSSProperties, ReactNode } from "react";

// =====================================================
// COMMON STYLES
// =====================================================

export const labelStyle: CSSProperties = {
    display: "block",
    marginBottom: 6,
    fontSize: 13,
    fontWeight: 600,
    color: "#475569",
};

export const inputStyle: CSSProperties = {
    width: "100%",
    padding: "9px 11px",
    boxSizing: "border-box",
    border: "1px solid #cbd5e1",
    borderRadius: 6,
    fontSize: 13,
    outline: "none",
    fontFamily: "inherit",
};

export const selectStyle: CSSProperties = {
    width: "100%",
    padding: "9px 11px",
    boxSizing: "border-box",
    border: "1px solid #cbd5e1",
    borderRadius: 6,
    fontSize: 13,
    backgroundColor: "#fff",
    fontFamily: "inherit",
};

export const dividerStyle: CSSProperties = {
    borderTop: "1px solid #e2e8f0",
    marginTop: 20,
    marginBottom: 20,
};


// =====================================================
// PROPERTY SECTION (collapsible / dropdown group)
//
// Wraps a group of related fields (e.g. "Content",
// "Typography", "Spacing") behind a clickable header
// that expands/collapses. Used across the Properties
// panel so each widget's settings are organized into
// dropdown sections instead of one long flat list.
// =====================================================

export function PropertySection({
    title,
    icon,
    defaultOpen = false,
    children,
}: {
    title: string;
    icon?: string;
    defaultOpen?: boolean;
    children: ReactNode;
}): ReactNode {

    const [open, setOpen] = useState(defaultOpen);

    return (
        <div
            style={{
                marginBottom: 10,
                border: "1px solid #e2e8f0",
                borderRadius: 8,
            }}
        >
            <button
                type="button"
                onClick={() => setOpen((o) => !o)}
                aria-expanded={open}
                style={{
                    width: "100%",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    gap: 8,
                    padding: "12px 14px",
                    border: "none",
                    borderRadius: open ? "7px 7px 0 0" : 7,
                    backgroundColor: open ? "#eff6ff" : "#f8fafc",
                    cursor: "pointer",
                    fontSize: 14,
                    fontWeight: 600,
                    color: "#0f172a",
                    fontFamily: "inherit",
                    textAlign: "left",
                }}
            >
                <span>
                    {icon ? `${icon}  ` : ""}
                    {title}
                </span>

                <span
                    style={{
                        fontSize: 11,
                        color: "#64748b",
                        transform: open ? "rotate(180deg)" : "rotate(0deg)",
                        transition: "transform 0.15s ease",
                        flexShrink: 0,
                    }}
                >
                    ▼
                </span>
            </button>

            {open && (
                <div style={{ padding: "16px 14px", backgroundColor: "#ffffff", borderRadius: "0 0 7px 7px" }}>
                    {children}
                </div>
            )}
        </div>
    );
}


// =====================================================
// FIELD ROW
// =====================================================

export function fieldRow(
    label: string,
    control: ReactNode,
    bottomMargin = 16
): ReactNode {
    return (
        <div style={{ marginBottom: bottomMargin }}>
            <label style={labelStyle}>{label}</label>
            {control}
        </div>
    );
}


// =====================================================
// SECTION TITLE
// =====================================================

export function sectionTitle(title: string): ReactNode {
    return (
        <div style={{ ...dividerStyle, paddingTop: 4 }}>
            <h3 style={{ margin: "0 0 14px 0", fontSize: 15, color: "#0f172a" }}>
                {title}
            </h3>
        </div>
    );
}


// =====================================================
// DEVICE BAR
// =====================================================

export function deviceBar(
    device: "desktop" | "tablet" | "mobile",
    setDevice: (d: "desktop" | "tablet" | "mobile") => void
): ReactNode {

    const devices = ["desktop", "tablet", "mobile"] as const;

    return (
        <div style={{ marginBottom: 16 }}>
            <label style={labelStyle}>Responsive Device</label>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 5 }}>
                {devices.map((d) => (
                    <button
                        key={d}
                        type="button"
                        onClick={() => setDevice(d)}
                        style={{
                            padding: "8px 4px",
                            border: device === d ? "2px solid #2563eb" : "1px solid #cbd5e1",
                            backgroundColor: device === d ? "#eff6ff" : "#fff",
                            borderRadius: 5,
                            cursor: "pointer",
                            fontSize: 12,
                            textTransform: "capitalize",
                            fontFamily: "inherit",
                        }}
                    >
                        {d}
                    </button>
                ))}
            </div>
        </div>
    );
}


// =====================================================
// ALIGNMENT BAR
// =====================================================

export function alignBar(
    current: string,
    onChange: (align: "left" | "center" | "right") => void
): ReactNode {

    const aligns = ["left", "center", "right"] as const;

    const icons: Record<string, string> = {
        left: "⬅",
        center: "↔",
        right: "➡",
    };

    return (
        <div style={{ display: "flex", gap: 5 }}>
            {aligns.map((a) => (
                <button
                    key={a}
                    type="button"
                    onClick={() => onChange(a)}
                    style={{
                        flex: 1,
                        padding: "8px 4px",
                        border: current === a ? "2px solid #2563eb" : "1px solid #cbd5e1",
                        backgroundColor: current === a ? "#eff6ff" : "#fff",
                        borderRadius: 5,
                        cursor: "pointer",
                        fontSize: 12,
                        textTransform: "capitalize",
                        fontFamily: "inherit",
                    }}
                >
                    {icons[a]} {a}
                </button>
            ))}
        </div>
    );
}


// =====================================================
// ANIMATION SECTION
// =====================================================

interface AnimationValues {
    type?: string;
    duration?: number;
    delay?: number;
    infinite?: boolean;
}

export function animationSection(
    anim: AnimationValues | undefined,
    updateAnimation: (key: string, value: unknown) => void,
    onPreview?: () => void
): ReactNode {

    const animTypes = [
        "none","fadeIn","fadeInUp","fadeInDown",
        "fadeInLeft","fadeInRight","zoomIn","slideInUp",
    ];

    return (
        <>
            {sectionTitle("Animation")}

            {fieldRow("Type",
                <select
                    value={anim?.type ?? "none"}
                    onChange={(e) => updateAnimation("type", e.target.value)}
                    style={selectStyle}
                >
                    {animTypes.map((t) => (
                        <option key={t} value={t}>{t}</option>
                    ))}
                </select>
            )}

            {fieldRow("Duration (ms)",
                <input
                    type="number" min={0}
                    value={anim?.duration ?? 600}
                    onChange={(e) => updateAnimation("duration", Number(e.target.value))}
                    style={inputStyle}
                />
            )}

            {fieldRow("Delay (ms)",
                <input
                    type="number" min={0}
                    value={anim?.delay ?? 0}
                    onChange={(e) => updateAnimation("delay", Number(e.target.value))}
                    style={inputStyle}
                />
            )}

            <label style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 13, color: "#475569", cursor: "pointer", marginBottom: 12 }}>
                <input
                    type="checkbox"
                    checked={anim?.infinite ?? false}
                    onChange={(e) => updateAnimation("infinite", e.target.checked)}
                />
                Repeat animation
            </label>

            {onPreview && (
                <button
                    type="button"
                    onClick={onPreview}
                    disabled={!anim?.type || anim.type === "none"}
                    style={{
                        width: "100%", padding: "10px 12px",
                        border: "1px solid #2563eb", borderRadius: 6,
                        backgroundColor: "#2563eb", color: "#fff",
                        cursor: "pointer", fontSize: 13, fontWeight: 600,
                        fontFamily: "inherit",
                        opacity: (!anim?.type || anim.type === "none") ? 0.5 : 1,
                    }}
                >
                    Preview animation
                </button>
            )}
        </>
    );
}


// =====================================================
// TEXT EFFECTS SECTION (outline + shadow, each either a
// flat color or a gradient). Shared by any panel that
// exposes typography styling on widget.styles directly
// (Heading/Text/Button, via PropertiesPanel).
// =====================================================

interface TextOutlineValues {
    enabled?: boolean;
    width?: number;
    fillType?: "color" | "gradient";
    color?: string;
    gradientFrom?: string;
    gradientTo?: string;
    gradientDirection?: string;
}

interface TextShadowValues {
    enabled?: boolean;
    offsetX?: number;
    offsetY?: number;
    blur?: number;
    fillType?: "color" | "gradient";
    color?: string;
    gradientFrom?: string;
    gradientTo?: string;
    gradientDirection?: string;
}

const textEffectGradientDirections = [
    "to right", "to left", "to bottom", "to top",
    "to bottom right", "to bottom left", "135deg", "45deg",
];

function fillTypeToggle(
    value: "color" | "gradient",
    onChange: (v: "color" | "gradient") => void
): ReactNode {
    return (
        <div style={{ display: "flex", gap: 5, marginBottom: 12 }}>
            {(["color", "gradient"] as const).map((option) => (
                <button
                    key={option}
                    type="button"
                    onClick={() => onChange(option)}
                    style={{
                        flex: 1,
                        padding: "8px 4px",
                        border: value === option ? "2px solid #2563eb" : "1px solid #cbd5e1",
                        backgroundColor: value === option ? "#eff6ff" : "#fff",
                        borderRadius: 5,
                        cursor: "pointer",
                        fontSize: 12,
                        fontFamily: "inherit",
                        textTransform: "capitalize",
                    }}
                >
                    {option}
                </button>
            ))}
        </div>
    );
}

function gradientFields(
    from: string,
    to: string,
    direction: string,
    onFrom: (v: string) => void,
    onTo: (v: string) => void,
    onDirection: (v: string) => void
): ReactNode {
    return (
        <>
            {colorRow("Gradient From", from, onFrom)}
            {colorRow("Gradient To", to, onTo)}
            {fieldRow("Direction",
                <select
                    value={direction}
                    onChange={(e) => onDirection(e.target.value)}
                    style={selectStyle}
                >
                    {textEffectGradientDirections.map((d) => (
                        <option key={d} value={d}>{d}</option>
                    ))}
                </select>
            )}
        </>
    );
}

export function textEffectsSection(
    outline: TextOutlineValues | undefined,
    shadow: TextShadowValues | undefined,
    updateOutline: (key: string, value: unknown) => void,
    updateShadow: (key: string, value: unknown) => void
): ReactNode {

    const outlineFill = outline?.fillType ?? "color";
    const shadowFill = shadow?.fillType ?? "color";

    return (
        <>
            {sectionTitle("Outline")}

            <label style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 13, color: "#475569", cursor: "pointer", marginBottom: 14 }}>
                <input
                    type="checkbox"
                    checked={outline?.enabled ?? false}
                    onChange={(e) => updateOutline("enabled", e.target.checked)}
                />
                Enable text outline
            </label>

            {outline?.enabled && (
                <>
                    {fieldRow("Outline Width (px)",
                        <input
                            type="number" min={1} max={20}
                            value={outline.width ?? 2}
                            onChange={(e) => updateOutline("width", Number(e.target.value))}
                            style={inputStyle}
                        />
                    )}

                    {fillTypeToggle(outlineFill, (v) => updateOutline("fillType", v))}

                    {outlineFill === "color"
                        ? colorRow("Outline Color", outline.color ?? "#000000", (v) => updateOutline("color", v))
                        : gradientFields(
                            outline.gradientFrom ?? "#6366f1",
                            outline.gradientTo ?? "#8b5cf6",
                            outline.gradientDirection ?? "to right",
                            (v) => updateOutline("gradientFrom", v),
                            (v) => updateOutline("gradientTo", v),
                            (v) => updateOutline("gradientDirection", v)
                        )
                    }
                </>
            )}

            {sectionTitle("Shadow")}

            <label style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 13, color: "#475569", cursor: "pointer", marginBottom: 14 }}>
                <input
                    type="checkbox"
                    checked={shadow?.enabled ?? false}
                    onChange={(e) => updateShadow("enabled", e.target.checked)}
                />
                Enable text shadow
            </label>

            {shadow?.enabled && (
                <>
                    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 6, marginBottom: 16 }}>
                        <label style={{ display: "flex", flexDirection: "column", gap: 2, fontSize: 11, color: "#64748b" }}>
                            Offset X
                            <input
                                type="number"
                                value={shadow.offsetX ?? 2}
                                onChange={(e) => updateShadow("offsetX", Number(e.target.value))}
                                style={inputStyle}
                            />
                        </label>
                        <label style={{ display: "flex", flexDirection: "column", gap: 2, fontSize: 11, color: "#64748b" }}>
                            Offset Y
                            <input
                                type="number"
                                value={shadow.offsetY ?? 2}
                                onChange={(e) => updateShadow("offsetY", Number(e.target.value))}
                                style={inputStyle}
                            />
                        </label>
                    </div>

                    {fieldRow("Blur (px)",
                        <input
                            type="number" min={0} max={60}
                            value={shadow.blur ?? 4}
                            onChange={(e) => updateShadow("blur", Number(e.target.value))}
                            style={inputStyle}
                        />
                    )}

                    {fillTypeToggle(shadowFill, (v) => updateShadow("fillType", v))}

                    {shadowFill === "color"
                        ? colorRow("Shadow Color", shadow.color ?? "#000000", (v) => updateShadow("color", v))
                        : gradientFields(
                            shadow.gradientFrom ?? "#000000",
                            shadow.gradientTo ?? "#6366f1",
                            shadow.gradientDirection ?? "to right",
                            (v) => updateShadow("gradientFrom", v),
                            (v) => updateShadow("gradientTo", v),
                            (v) => updateShadow("gradientDirection", v)
                        )
                    }

                    <p style={{ fontSize: 12, color: "#94a3b8", marginTop: -6 }}>
                        A gradient shadow renders as a soft, blurred, gradient-colored
                        copy of the text behind it — a close approximation, since CSS
                        doesn't support true gradient shadows natively.
                    </p>
                </>
            )}
        </>
    );
}


// =====================================================
// SPACING GRID (padding / margin)
// =====================================================

export function spacingGrid(
    label: string,
    prefix: "padding" | "margin",
    values: Record<string, number | undefined>,
    onChange: (key: string, value: number) => void
): ReactNode {

    const sides = ["Top", "Bottom", "Left", "Right"];

    return fieldRow(
        label,
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 6 }}>
            {sides.map((side) => {
                const key = `${prefix}${side}`;
                return (
                    <div key={key} style={{ display: "flex", flexDirection: "column", gap: 2 }}>
                        <label style={{ ...labelStyle, fontSize: 11, marginBottom: 2 }}>
                            {side}
                        </label>
                        <input
                            type="number"
                            // Padding shouldn't go negative (it'd collapse
                            // into the element's own content), but margin
                            // is commonly negative on purpose — e.g. to
                            // pull a widget up/left to overlap a neighbor.
                            min={prefix === "padding" ? 0 : undefined}
                            value={(values[key] as number | undefined) ?? 0}
                            onChange={(e) => onChange(key, Number(e.target.value))}
                            style={inputStyle}
                        />
                    </div>
                );
            })}
        </div>
    );
}


// =====================================================
// COLOR PICKER ROW
// =====================================================

export function colorRow(
    label: string,
    value: string,
    onChange: (v: string) => void
): ReactNode {
    return fieldRow(
        label,
        <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
            <input
                type="color"
                value={value}
                onChange={(e) => onChange(e.target.value)}
                style={{
                    width: 48, height: 38, padding: 2,
                    border: "1px solid #cbd5e1", borderRadius: 6, cursor: "pointer",
                }}
            />
            <span style={{ fontSize: 13, color: "#64748b" }}>{value}</span>
        </div>
    );
}


// =====================================================
// PARTICLE LAYER SECTION
//
// Shared by any panel with a BackgroundSettings — the
// particle layer rides on top of whatever background
// type (solid/gradient/image) is already chosen, and
// shows through behind that widget's own content.
// =====================================================

interface ParticleValues {
    enabled?: boolean;
    type?: "snow" | "stars" | "bubbles" | "dots" | "confetti" | "sparkles";
    count?: number;
    color?: string;
    secondaryColor?: string;
    minSize?: number;
    maxSize?: number;
    speed?: number;
    minOpacity?: number;
    maxOpacity?: number;
    direction?: "down" | "up" | "random";
}

const particleTypeOptions: Array<{ value: NonNullable<ParticleValues["type"]>; label: string }> = [
    { value: "snow", label: "Snow" },
    { value: "stars", label: "Stars (twinkle)" },
    { value: "bubbles", label: "Bubbles" },
    { value: "dots", label: "Floating dots" },
    { value: "sparkles", label: "Sparkles" },
    { value: "confetti", label: "Confetti" },
];

// Types where "direction" doesn't apply — confetti always falls
// with a tumble, stars/sparkles always drift in place.
const directionlessTypes = new Set<ParticleValues["type"]>(["confetti", "stars", "sparkles"]);

export function particlesSection(
    particles: ParticleValues | undefined,
    updateParticles: (key: string, value: unknown) => void
): ReactNode {

    const enabled = particles?.enabled ?? false;
    const type = particles?.type ?? "snow";

    return (
        <>
            {sectionTitle("Particle Effect")}

            <label style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 13, color: "#475569", cursor: "pointer", marginBottom: 16 }}>
                <input
                    type="checkbox"
                    checked={enabled}
                    onChange={(e) => updateParticles("enabled", e.target.checked)}
                />
                Show floating particles over this background
            </label>

            {enabled && (
                <>
                    {fieldRow("Style",
                        <select
                            value={type}
                            onChange={(e) => updateParticles("type", e.target.value)}
                            style={selectStyle}
                        >
                            {particleTypeOptions.map((opt) => (
                                <option key={opt.value} value={opt.value}>{opt.label}</option>
                            ))}
                        </select>
                    )}

                    {fieldRow("Amount",
                        <input
                            type="range" min={5} max={200} step={5}
                            value={particles?.count ?? 60}
                            onChange={(e) => updateParticles("count", Number(e.target.value))}
                            style={{ width: "100%" }}
                        />
                    )}

                    {colorRow("Color", particles?.color ?? "#ffffff", (v) => updateParticles("color", v))}
                    {colorRow("Second color (mixed in randomly)", particles?.secondaryColor ?? particles?.color ?? "#ffffff", (v) => updateParticles("secondaryColor", v))}

                    {fieldRow("Min Size (px)",
                        <input
                            type="number" min={1}
                            value={particles?.minSize ?? 2}
                            onChange={(e) => updateParticles("minSize", Number(e.target.value))}
                            style={inputStyle}
                        />,
                        10
                    )}

                    {fieldRow("Max Size (px)",
                        <input
                            type="number" min={1}
                            value={particles?.maxSize ?? 6}
                            onChange={(e) => updateParticles("maxSize", Number(e.target.value))}
                            style={inputStyle}
                        />
                    )}

                    {fieldRow("Speed",
                        <input
                            type="range" min={0.1} max={3} step={0.1}
                            value={particles?.speed ?? 1}
                            onChange={(e) => updateParticles("speed", Number(e.target.value))}
                            style={{ width: "100%" }}
                        />
                    )}

                    {fieldRow("Min Opacity",
                        <input
                            type="range" min={0} max={1} step={0.05}
                            value={particles?.minOpacity ?? 0.3}
                            onChange={(e) => updateParticles("minOpacity", Number(e.target.value))}
                            style={{ width: "100%" }}
                        />,
                        10
                    )}

                    {fieldRow("Max Opacity",
                        <input
                            type="range" min={0} max={1} step={0.05}
                            value={particles?.maxOpacity ?? 0.9}
                            onChange={(e) => updateParticles("maxOpacity", Number(e.target.value))}
                            style={{ width: "100%" }}
                        />
                    )}

                    {!directionlessTypes.has(type) && fieldRow("Direction",
                        <select
                            value={particles?.direction ?? "down"}
                            onChange={(e) => updateParticles("direction", e.target.value)}
                            style={selectStyle}
                        >
                            <option value="down">Falling down</option>
                            <option value="up">Rising up</option>
                            <option value="random">Drifting randomly</option>
                        </select>
                    )}

                    <p style={{ fontSize: 12, color: "#94a3b8", marginTop: -6 }}>
                        Particles animate continuously and sit above this
                        background but behind any image, text, or other
                        content placed on top of it.
                    </p>
                </>
            )}
        </>
    );
}


// =====================================================
// GOOGLE FONTS
//
// A curated list of popular Google Fonts (kept as plain
// family names — no quoting/fallback baked in here, that's
// added when the value is actually applied as CSS) plus the
// handful of web-safe system fonts the picker used to be
// limited to. `loadGoogleFont` injects the font's stylesheet
// into <head> the first time it's selected so both the
// picker preview and the live canvas/site can render it —
// safe to call repeatedly, it dedupes by family name.
// =====================================================

export const WEB_SAFE_FONTS: string[] = [
    "Arial",
    "Georgia",
    '"Times New Roman", Times, serif',
    "Verdana, Geneva, sans-serif",
    '"Courier New", Courier, monospace',
    "Tahoma, Geneva, sans-serif",
];

export const GOOGLE_FONTS: string[] = [
    "Roboto", "Open Sans", "Lato", "Montserrat", "Poppins",
    "Inter", "Nunito", "Nunito Sans", "Raleway", "Rubik",
    "Work Sans", "Source Sans 3", "Mulish", "Karla", "Manrope",
    "Playfair Display", "Merriweather", "Lora", "PT Serif", "Bitter",
    "Cormorant Garamond", "Libre Baskerville", "DM Serif Display",
    "Oswald", "Bebas Neue", "Anton", "Archivo Black",
    "Dancing Script", "Pacifico", "Caveat", "Great Vibes", "Sacramento",
    "Space Grotesk", "Space Mono", "JetBrains Mono", "Fira Code", "Roboto Mono",
    "Quicksand", "Comfortaa", "Josefin Sans", "Barlow", "Outfit",
];

const loadedGoogleFonts = new Set<string>();

export function loadGoogleFont(family: string): void {

    const trimmed = family.trim();

    if (!trimmed || loadedGoogleFonts.has(trimmed)) {
        return;
    }

    // Only Google Fonts need a stylesheet fetched — web-safe fonts
    // (which include quotes/fallback lists like `"Times New Roman",
    // Times, serif`) are already available and shouldn't be requested.
    if (!GOOGLE_FONTS.includes(trimmed)) {
        return;
    }

    loadedGoogleFonts.add(trimmed);

    const href =
        `https://fonts.googleapis.com/css2?family=${encodeURIComponent(trimmed)}:wght@300;400;500;600;700;800&display=swap`;

    const link = document.createElement("link");
    link.rel = "stylesheet";
    link.href = href;
    link.setAttribute("data-google-font", trimmed);

    document.head.appendChild(link);
}


// =====================================================
// FONT FAMILY FIELD
//
// Searchable picker covering both the web-safe fonts and
// the full Google Fonts list above. Typing filters the list;
// picking an option loads the font (if it's a Google Font)
// and calls onChange with the family name, same shape as
// before (a CSS font-family value stored on widget.styles.
// fontFamily / columnStyles / etc.)
// =====================================================

export function FontFamilyField({
    value,
    onChange,
}: {
    value: string;
    onChange: (family: string) => void;
}): ReactNode {

    const [query, setQuery] = useState("");
    const [open, setOpen] = useState(false);

    // Make sure a font already saved on the widget (e.g. loaded from
    // a previously-saved page) actually renders once this field mounts.
    useEffect(() => {
        loadGoogleFont(value);
    }, [value]);

    const allFonts = [...WEB_SAFE_FONTS, ...GOOGLE_FONTS];

    const filtered = query.trim()
        ? allFonts.filter((f) =>
            f.toLowerCase().includes(query.trim().toLowerCase())
          )
        : allFonts;

    const select = (family: string) => {
        loadGoogleFont(family);
        onChange(family);
        setQuery("");
        setOpen(false);
    };

    // Friendly display name (strip the fallback stack off web-safe
    // values like `"Times New Roman", Times, serif`).
    const displayName = value.split(",")[0].replace(/"/g, "");

    return (
        <div style={{ position: "relative" }}>

            <input
                type="text"
                value={open ? query : displayName}
                placeholder="Search fonts…"
                onFocus={() => { setOpen(true); setQuery(""); }}
                onChange={(e) => setQuery(e.target.value)}
                onBlur={() => {
                    // Let a click on an option register before closing.
                    setTimeout(() => setOpen(false), 150);
                }}
                style={{
                    ...inputStyle,
                    fontFamily: value,
                }}
            />

            {open && (
                <div
                    style={{
                        position: "absolute",
                        top: "calc(100% + 4px)",
                        left: 0,
                        right: 0,
                        maxHeight: 240,
                        overflowY: "auto",
                        backgroundColor: "#fff",
                        border: "1px solid #cbd5e1",
                        borderRadius: 6,
                        boxShadow: "0 8px 20px rgba(15, 23, 42, 0.12)",
                        zIndex: 50,
                    }}
                >
                    {filtered.length === 0 && (
                        <div style={{ padding: "10px 12px", fontSize: 13, color: "#94a3b8" }}>
                            No fonts match "{query}"
                        </div>
                    )}

                    {filtered.map((family) => (
                        <div
                            key={family}
                            onMouseDown={(e) => e.preventDefault()}
                            onClick={() => select(family)}
                            style={{
                                padding: "9px 12px",
                                fontSize: 14,
                                fontFamily: family,
                                cursor: "pointer",
                                backgroundColor: family === value ? "#eff6ff" : "#fff",
                                color: "#1e293b",
                            }}
                        >
                            {family.split(",")[0].replace(/"/g, "")}
                        </div>
                    ))}
                </div>
            )}

        </div>
    );
}
