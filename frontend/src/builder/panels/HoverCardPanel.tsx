import type {
    Widget,
    HoverCardContent,
    TextAlign,
    WidgetAnimation,
    HoverAnimationType,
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
} from "./panelHelpers";

interface HoverCardPanelProps {
    widget: Widget;
    updateContent: (key: string, value: unknown) => void;
    updateAnimation: (key: string, value: unknown) => void;
    onPreviewAnimation?: () => void;
}

const defaultCard: HoverCardContent = {
    imageUrl: "",
    title: "Card Title",
    paragraph: "",
    overlayColor: "#000000",
    overlayOpacity: 0.4,
    hoverOverlayOpacity: 0.75,
    textColor: "#ffffff",
    textAlign: "left",
    titleFontSize: 22,
    paragraphFontSize: 14,
    minHeight: 320,
    padding: 24,
    hoverAnimation: "slideUp",
};

const hoverAnimationOptions: Array<{ value: HoverAnimationType; label: string }> = [
    { value: "slideUp", label: "Slide Up" },
    { value: "slideDown", label: "Slide Down" },
    { value: "slideLeft", label: "Slide In From Right" },
    { value: "slideRight", label: "Slide In From Left" },
    { value: "fade", label: "Fade" },
    { value: "zoomIn", label: "Zoom In" },
];

export function HoverCardPanel({
    widget,
    updateContent,
    updateAnimation,
    onPreviewAnimation,
}: HoverCardPanelProps) {

    const card: HoverCardContent = {
        ...defaultCard,
        ...(widget.content.hoverCard ?? {}),
    };

    const animation: WidgetAnimation | undefined = widget.styles.animation;

    function update(patch: Partial<HoverCardContent>) {
        updateContent("hoverCard", { ...card, ...patch });
    }

    function updateTitleOutline(key: string, value: unknown) {
        updateContent("hoverCard", {
            ...card,
            titleOutline: { ...card.titleOutline, [key]: value },
        });
    }

    function updateTitleShadow(key: string, value: unknown) {
        updateContent("hoverCard", {
            ...card,
            titleShadow: { ...card.titleShadow, [key]: value },
        });
    }

    function handleImageUpload(file: File) {
        const reader = new FileReader();

        reader.onload = () => {
            update({ imageUrl: String(reader.result) });
        };

        reader.readAsDataURL(file);
    }

    return (
        <>
            {sectionTitle("Image")}

            {fieldRow("Upload Image",
                <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) {
                            handleImageUpload(file);
                        }
                    }}
                    style={{ width: "100%", fontSize: 13 }}
                />
            )}

            {fieldRow("Image URL",
                <input
                    type="text"
                    value={card.imageUrl ?? ""}
                    onChange={(e) => update({ imageUrl: e.target.value })}
                    placeholder="https://example.com/image.jpg"
                    style={inputStyle}
                />
            )}

            {sectionTitle("Overlay")}

            <p style={{ fontSize: 12, color: "#64748b", marginTop: -8, marginBottom: 16 }}>
                The card shows the title over a dimmed image. Hovering
                darkens the overlay further and reveals the paragraph
                underneath the title.
            </p>

            {colorRow("Overlay Color", card.overlayColor ?? "#000000", (v) => update({ overlayColor: v }))}

            {fieldRow("Resting Opacity",
                <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.05}
                    value={card.overlayOpacity ?? 0.4}
                    onChange={(e) => update({ overlayOpacity: Number(e.target.value) })}
                    style={{ width: "100%" }}
                />
            )}

            {fieldRow("Hover Opacity",
                <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.05}
                    value={card.hoverOverlayOpacity ?? 0.75}
                    onChange={(e) => update({ hoverOverlayOpacity: Number(e.target.value) })}
                    style={{ width: "100%" }}
                />
            )}

            {fieldRow("Hover Animation",
                <select
                    value={card.hoverAnimation ?? "slideUp"}
                    onChange={(e) => update({ hoverAnimation: e.target.value as HoverAnimationType })}
                    style={selectStyle}
                >
                    {hoverAnimationOptions.map((opt) => (
                        <option key={opt.value} value={opt.value}>{opt.label}</option>
                    ))}
                </select>
            )}

            <p style={{ fontSize: 12, color: "#94a3b8", marginTop: -10, marginBottom: 16 }}>
                Controls how the paragraph enters when someone hovers the card.
            </p>

            {sectionTitle("Content")}

            {fieldRow("Title",
                <input
                    type="text"
                    value={card.title ?? ""}
                    onChange={(e) => update({ title: e.target.value })}
                    style={inputStyle}
                />
            )}

            {fieldRow("Title Font Size",
                <input
                    type="number"
                    min={10}
                    value={card.titleFontSize ?? 22}
                    onChange={(e) => update({ titleFontSize: Number(e.target.value) })}
                    style={inputStyle}
                />
            )}

            {textEffectsSection(
                card.titleOutline,
                card.titleShadow,
                updateTitleOutline,
                updateTitleShadow
            )}

            {fieldRow("Paragraph (shown on hover)",
                <textarea
                    rows={3}
                    value={card.paragraph ?? ""}
                    onChange={(e) => update({ paragraph: e.target.value })}
                    style={{ ...inputStyle, resize: "vertical" }}
                />
            )}

            {fieldRow("Paragraph Font Size",
                <input
                    type="number"
                    min={8}
                    value={card.paragraphFontSize ?? 14}
                    onChange={(e) => update({ paragraphFontSize: Number(e.target.value) })}
                    style={inputStyle}
                />
            )}

            {colorRow("Text Color", card.textColor ?? "#ffffff", (v) => update({ textColor: v }))}

            {fieldRow("Text Align", alignBar(card.textAlign ?? "left", (a: TextAlign) => update({ textAlign: a })))}

            {sectionTitle("Layout")}

            {fieldRow("Min Height (px)",
                <input
                    type="number"
                    min={100}
                    value={card.minHeight ?? 320}
                    onChange={(e) => update({ minHeight: Number(e.target.value) })}
                    style={inputStyle}
                />
            )}

            {fieldRow("Padding (px)",
                <input
                    type="number"
                    min={0}
                    value={card.padding ?? 24}
                    onChange={(e) => update({ padding: Number(e.target.value) })}
                    style={inputStyle}
                />
            )}

            {animationSection(animation, updateAnimation, onPreviewAnimation)}

            <p style={{ fontSize: 12, color: "#94a3b8", marginTop: -6 }}>
                This animation plays once when the card enters the page —
                separate from the hover reveal, which always works.
            </p>
        </>
    );
}

export default HoverCardPanel;
