import type { Widget } from "../../types/builder";
import {
    fieldRow,
    labelStyle,
    inputStyle,
    selectStyle,
    sectionTitle,
    deviceBar,
    alignBar,
} from "../panelHelpers";

interface HeadingPanelProps {
    widget: Widget;
    device: "desktop" | "tablet" | "mobile";
    setDevice: (d: "desktop" | "tablet" | "mobile") => void;
    updateContent: (key: string, value: unknown) => void;
    updateStyle: (key: string, value: unknown) => void;
    updateResponsive: (key: string, value: unknown) => void;
    getResponsive: (key: string, fallback: unknown) => unknown;
    updateAnimation: (key: string, value: unknown) => void;
    onPreviewAnimation?: () => void;
}

export function HeadingPanel({
    widget,
    device,
    setDevice,
    updateContent,
    updateStyle,
    updateResponsive,
    getResponsive,
    updateAnimation,
    onPreviewAnimation,
}: HeadingPanelProps) {

    const currentFontSize = Number(getResponsive("fontSize", widget.styles.fontSize ?? 36));
    const currentAlign = String(getResponsive("textAlign", widget.styles.textAlign ?? "left"));

    return (
        <>
            {sectionTitle("Heading")}

            {deviceBar(device, setDevice)}

            {fieldRow("Heading Text",
                <textarea
                    value={widget.content.text ?? ""}
                    onChange={(e) => updateContent("text", e.target.value)}
                    rows={2}
                    style={{ ...inputStyle, resize: "vertical" }}
                />
            )}

            {fieldRow(`Font Size (${device})`,
                <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                    <input
                        type="number"
                        min={8}
                        value={currentFontSize}
                        onChange={(e) => updateResponsive("fontSize", Number(e.target.value))}
                        style={{ ...inputStyle, flex: 1 }}
                    />
                    <span style={{ color: "#64748b", fontSize: 13 }}>px</span>
                </div>
            )}

            {fieldRow("Font Weight",
                <select
                    value={widget.styles.fontWeight ?? 700}
                    onChange={(e) => updateStyle("fontWeight", Number(e.target.value))}
                    style={selectStyle}
                >
                    <option value={300}>Light (300)</option>
                    <option value={400}>Regular (400)</option>
                    <option value={600}>Semi-Bold (600)</option>
                    <option value={700}>Bold (700)</option>
                    <option value={800}>Extra Bold (800)</option>
                    <option value={900}>Black (900)</option>
                </select>
            )}

            {fieldRow("Font Family",
                <select
                    value={widget.styles.fontFamily ?? "Arial"}
                    onChange={(e) => updateStyle("fontFamily", e.target.value)}
                    style={{ ...selectStyle, fontFamily: widget.styles.fontFamily }}
                >
                    <option value="Arial">Arial</option>
                    <option value="Georgia">Georgia</option>
                    <option value='"Times New Roman", Times, serif'>Times New Roman</option>
                    <option value="Verdana, Geneva, sans-serif">Verdana</option>
                    <option value='"Courier New", Courier, monospace'>Courier New</option>
                    <option value="Tahoma, Geneva, sans-serif">Tahoma</option>
                    <option value='"Trebuchet MS", sans-serif'>Trebuchet MS</option>
                    <option value='"Palatino Linotype", Palatino, serif'>Palatino</option>
                </select>
            )}

            {fieldRow("Text Color",
                <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
                    <input
                        type="color"
                        value={widget.styles.color ?? "#222222"}
                        onChange={(e) => updateStyle("color", e.target.value)}
                        style={{ width: 48, height: 38, padding: 2, border: "1px solid #cbd5e1", borderRadius: 6, cursor: "pointer" }}
                    />
                    <span style={{ fontSize: 13, color: "#64748b" }}>{widget.styles.color ?? "#222222"}</span>
                </div>
            )}

            {fieldRow(`Alignment (${device})`, alignBar(currentAlign, (a) => updateResponsive("textAlign", a)))}

            {fieldRow("Padding (px)",
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 6 }}>
                    {(["paddingTop","paddingBottom","paddingLeft","paddingRight"] as const).map((k) => (
                        <div key={k} style={{ display: "flex", flexDirection: "column", gap: 2 }}>
                            <label style={{ ...labelStyle, fontSize: 11 }}>{k.replace("padding","")}</label>
                            <input
                                type="number"
                                min={0}
                                value={(widget.styles[k] as number | undefined) ?? 0}
                                onChange={(e) => updateStyle(k, Number(e.target.value))}
                                style={inputStyle}
                            />
                        </div>
                    ))}
                </div>
            )}

            {fieldRow("Margin (px)",
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 6 }}>
                    {(["marginTop","marginBottom","marginLeft","marginRight"] as const).map((k) => (
                        <div key={k} style={{ display: "flex", flexDirection: "column", gap: 2 }}>
                            <label style={{ ...labelStyle, fontSize: 11 }}>{k.replace("margin","")}</label>
                            <input
                                type="number"
                                min={0}
                                value={(widget.styles[k] as number | undefined) ?? 0}
                                onChange={(e) => updateStyle(k, Number(e.target.value))}
                                style={inputStyle}
                            />
                        </div>
                    ))}
                </div>
            )}

            {/* ANIMATION */}
            {sectionTitle("Animation")}

            {fieldRow("Type",
                <select
                    value={widget.styles.animation?.type ?? "none"}
                    onChange={(e) => updateAnimation("type", e.target.value)}
                    style={selectStyle}
                >
                    {["none","fadeIn","fadeInUp","fadeInDown","fadeInLeft","fadeInRight","zoomIn","slideInUp"].map((t) => (
                        <option key={t} value={t}>{t}</option>
                    ))}
                </select>
            )}

            {fieldRow("Duration (ms)",
                <input
                    type="number" min={0}
                    value={widget.styles.animation?.duration ?? 600}
                    onChange={(e) => updateAnimation("duration", Number(e.target.value))}
                    style={inputStyle}
                />
            )}

            {fieldRow("Delay (ms)",
                <input
                    type="number" min={0}
                    value={widget.styles.animation?.delay ?? 0}
                    onChange={(e) => updateAnimation("delay", Number(e.target.value))}
                    style={inputStyle}
                />
            )}

            <label style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 13, color: "#475569", cursor: "pointer", marginBottom: 12 }}>
                <input
                    type="checkbox"
                    checked={widget.styles.animation?.infinite ?? false}
                    onChange={(e) => updateAnimation("infinite", e.target.checked)}
                />
                Repeat animation
            </label>

            <button
                type="button"
                onClick={onPreviewAnimation}
                disabled={!widget.styles.animation?.type || widget.styles.animation.type === "none"}
                style={{
                    width: "100%", padding: "10px 12px", border: "1px solid #2563eb",
                    borderRadius: 6, backgroundColor: "#2563eb", color: "#fff",
                    cursor: "pointer", fontSize: 13, fontWeight: 600,
                    opacity: (!widget.styles.animation?.type || widget.styles.animation.type === "none") ? 0.5 : 1,
                }}
            >
                Preview animation
            </button>
        </>
    );
}
