import type {
    Widget,
    OverlayTextContent,
    BackgroundSettings,
    BackgroundType,
    GradientDirection,
    TextAlign,
    WidgetAnimation,
} from "../types/builder";

import {
    fieldRow,
    inputStyle,
    selectStyle,
    sectionTitle,
    colorRow,
    alignBar,
    animationSection,
    textEffectsSection,
    particlesSection,
} from "./panelHelpers";

interface OverlayTextPanelProps {
    widget: Widget;
    updateContent: (key: string, value: unknown) => void;
    updateAnimation: (key: string, value: unknown) => void;
    onPreviewAnimation?: () => void;
}

const defaultOverlay: OverlayTextContent = {
    backgroundType: "solid",
    background: { type: "solid", color: "#1e293b" },
    overlayColor: "#000000",
    overlayOpacity: 0.45,
    imageUrl: "",
    imageAlt: "",
    imageWidth: 120,
    title: "Your Title Here",
    paragraph: "",
    textColor: "#ffffff",
    textAlign: "center",
    verticalAlign: "center",
    minHeight: 400,
    padding: 40,
    titleFontSize: 40,
    paragraphFontSize: 18,
};

const gradientDirections: GradientDirection[] = [
    "to right", "to left", "to bottom", "to top",
    "to bottom right", "to bottom left", "135deg", "45deg",
];

export function OverlayTextPanel({
    widget,
    updateContent,
    updateAnimation,
    onPreviewAnimation,
}: OverlayTextPanelProps) {

    const overlay: OverlayTextContent = {
        ...defaultOverlay,
        ...(widget.content.overlayText ?? {}),
    };

    const animation: WidgetAnimation | undefined = widget.styles.animation;

    function update(patch: Partial<OverlayTextContent>) {
        updateContent("overlayText", { ...overlay, ...patch });
    }

    function updateBackground(patch: Partial<BackgroundSettings>) {
        update({ background: { ...overlay.background, ...patch } });
    }

    function updateParticles(key: string, value: unknown) {
        updateBackground({ particles: { ...overlay.background?.particles, [key]: value } });
    }

    function updateTitleOutline(key: string, value: unknown) {
        update({ titleOutline: { ...overlay.titleOutline, [key]: value } });
    }

    function updateTitleShadow(key: string, value: unknown) {
        update({ titleShadow: { ...overlay.titleShadow, [key]: value } });
    }

    function handleBgImageUpload(file: File) {
        const reader = new FileReader();

        reader.onload = () => {
            updateBackground({ imageUrl: String(reader.result) });
        };

        reader.readAsDataURL(file);
    }

    function handleContentImageUpload(file: File) {
        const reader = new FileReader();

        reader.onload = () => {
            update({ imageUrl: String(reader.result) });
        };

        reader.readAsDataURL(file);
    }

    const bgType: BackgroundType = overlay.background?.type ?? "solid";

    return (
        <>
            {sectionTitle("Background")}

            {fieldRow("Background Type",
                <select
                    value={bgType}
                    onChange={(e) => updateBackground({ type: e.target.value as BackgroundType })}
                    style={selectStyle}
                >
                    <option value="solid">Solid Color</option>
                    <option value="gradient">Gradient</option>
                    <option value="image">Image</option>
                </select>
            )}

            {bgType === "solid" &&
                colorRow("Background Color", overlay.background?.color ?? "#1e293b", (v) => updateBackground({ color: v }))
            }

            {bgType === "gradient" && (
                <>
                    {colorRow("Gradient From", overlay.background?.gradientFrom ?? "#6366f1", (v) => updateBackground({ gradientFrom: v }))}
                    {colorRow("Gradient To", overlay.background?.gradientTo ?? "#8b5cf6", (v) => updateBackground({ gradientTo: v }))}

                    {fieldRow("Direction",
                        <select
                            value={overlay.background?.gradientDirection ?? "to right"}
                            onChange={(e) => updateBackground({ gradientDirection: e.target.value as GradientDirection })}
                            style={selectStyle}
                        >
                            {gradientDirections.map((d) => (
                                <option key={d} value={d}>{d}</option>
                            ))}
                        </select>
                    )}
                </>
            )}

            {bgType === "image" && (
                <>
                    {fieldRow("Upload Image",
                        <input
                            type="file"
                            accept="image/*"
                            onChange={(e) => {
                                const file = e.target.files?.[0];
                                if (file) {
                                    handleBgImageUpload(file);
                                }
                            }}
                            style={{ width: "100%", fontSize: 13 }}
                        />
                    )}

                    {fieldRow("Image URL",
                        <input
                            type="text"
                            value={overlay.background?.imageUrl ?? ""}
                            onChange={(e) => updateBackground({ imageUrl: e.target.value })}
                            placeholder="https://example.com/image.jpg"
                            style={inputStyle}
                        />
                    )}

                    {fieldRow("Size",
                        <select
                            value={overlay.background?.backgroundSize ?? "cover"}
                            onChange={(e) => updateBackground({ backgroundSize: e.target.value as BackgroundSettings["backgroundSize"] })}
                            style={selectStyle}
                        >
                            <option value="cover">Cover</option>
                            <option value="contain">Contain</option>
                            <option value="auto">Auto</option>
                            <option value="100% 100%">Stretch</option>
                        </select>
                    )}
                </>
            )}

            {particlesSection(overlay.background?.particles, updateParticles)}

            {sectionTitle("Overlay")}

            {colorRow("Overlay Color", overlay.overlayColor ?? "#000000", (v) => update({ overlayColor: v }))}

            {fieldRow("Overlay Opacity",
                <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.05}
                    value={overlay.overlayOpacity ?? 0.45}
                    onChange={(e) => update({ overlayOpacity: Number(e.target.value) })}
                    style={{ width: "100%" }}
                />
            )}

            {sectionTitle("Content")}

            {fieldRow("Title",
                <input
                    type="text"
                    value={overlay.title ?? ""}
                    onChange={(e) => update({ title: e.target.value })}
                    style={inputStyle}
                />
            )}

            {fieldRow("Title Font Size",
                <input
                    type="number"
                    min={10}
                    value={overlay.titleFontSize ?? 40}
                    onChange={(e) => update({ titleFontSize: Number(e.target.value) })}
                    style={inputStyle}
                />
            )}

            {textEffectsSection(
                overlay.titleOutline,
                overlay.titleShadow,
                updateTitleOutline,
                updateTitleShadow
            )}

            {fieldRow("Paragraph",
                <textarea
                    rows={3}
                    value={overlay.paragraph ?? ""}
                    onChange={(e) => update({ paragraph: e.target.value })}
                    style={{ ...inputStyle, resize: "vertical" }}
                />
            )}

            {fieldRow("Paragraph Font Size",
                <input
                    type="number"
                    min={8}
                    value={overlay.paragraphFontSize ?? 18}
                    onChange={(e) => update({ paragraphFontSize: Number(e.target.value) })}
                    style={inputStyle}
                />
            )}

            {colorRow("Text Color", overlay.textColor ?? "#ffffff", (v) => update({ textColor: v }))}

            {fieldRow("Text Align", alignBar(overlay.textAlign ?? "center", (a: TextAlign) => update({ textAlign: a })))}

            {fieldRow("Vertical Align",
                <select
                    value={overlay.verticalAlign ?? "center"}
                    onChange={(e) => update({ verticalAlign: e.target.value as OverlayTextContent["verticalAlign"] })}
                    style={selectStyle}
                >
                    <option value="top">Top</option>
                    <option value="center">Center</option>
                    <option value="bottom">Bottom</option>
                </select>
            )}

            {sectionTitle("Image")}

            {fieldRow("Upload Image",
                <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) {
                            handleContentImageUpload(file);
                        }
                    }}
                    style={{ width: "100%", fontSize: 13 }}
                />
            )}

            {fieldRow("Image URL",
                <input
                    type="text"
                    value={overlay.imageUrl ?? ""}
                    onChange={(e) => update({ imageUrl: e.target.value })}
                    placeholder="https://example.com/image.jpg"
                    style={inputStyle}
                />
            )}

            {fieldRow("Alt Text",
                <input
                    type="text"
                    value={overlay.imageAlt ?? ""}
                    onChange={(e) => update({ imageAlt: e.target.value })}
                    placeholder="Describe the image"
                    style={inputStyle}
                />
            )}

            {fieldRow("Image Width (px)",
                <input
                    type="number"
                    min={20}
                    value={overlay.imageWidth ?? 120}
                    onChange={(e) => update({ imageWidth: Number(e.target.value) })}
                    style={inputStyle}
                />
            )}

            {sectionTitle("Layout")}

            {fieldRow("Min Height (px)",
                <input
                    type="number"
                    min={100}
                    value={overlay.minHeight ?? 400}
                    onChange={(e) => update({ minHeight: Number(e.target.value) })}
                    style={inputStyle}
                />
            )}

            {fieldRow("Padding (px)",
                <input
                    type="number"
                    min={0}
                    value={overlay.padding ?? 40}
                    onChange={(e) => update({ padding: Number(e.target.value) })}
                    style={inputStyle}
                />
            )}

            {animationSection(animation, updateAnimation, onPreviewAnimation)}

            <p style={{ fontSize: 12, color: "#94a3b8", marginTop: -6 }}>
                This animates the title, paragraph, and button — the
                background image itself stays fixed in place.
            </p>
        </>
    );
}

export default OverlayTextPanel;
