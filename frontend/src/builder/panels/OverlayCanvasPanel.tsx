import { useRef, useState } from "react";

import type { Widget, BackgroundSettings, GradientDirection } from "../types/builder";

import {
    labelStyle,
    inputStyle,
    selectStyle,
    fieldRow,
    sectionTitle,
    animationSection,
    colorRow,
    particlesSection,
} from "./panelHelpers";


interface OverlayCanvasPanelProps {
    widget: Widget;
    updateContent: (key: string, value: unknown) => void;
    updateAnimation: (key: string, value: unknown) => void;
    onPreviewAnimation?: () => void;
}


// =================================================
// IMAGE POSITION PICKER
//
// A small drag-to-reposition preview so the user can
// pick the focal point of the background image (what
// stays visible/centered when it's cropped by "cover").
// Writes straight into background.backgroundPosition
// as a "x% y%" string, which BuilderCanvas/WidgetRenderer
// already read when painting the image background.
// =================================================

function ImagePositionPicker({
    imageUrl,
    position,
    onChange,
}: {
    imageUrl: string;
    position: string;
    onChange: (value: string) => void;
}) {

    const containerRef = useRef<HTMLDivElement | null>(null);
    const [dragging, setDragging] = useState(false);

    const parsePosition = (value: string): { x: number; y: number } => {
        const parts = value.trim().split(/\s+/);

        const parseComponent = (part: string | undefined, fallback: number) => {
            if (!part) return fallback;
            if (part.endsWith("%")) return Math.min(100, Math.max(0, parseFloat(part)));
            if (part === "left" || part === "top") return 0;
            if (part === "right" || part === "bottom") return 100;
            if (part === "center") return 50;
            const n = parseFloat(part);
            return Number.isNaN(n) ? fallback : n;
        };

        return {
            x: parseComponent(parts[0], 50),
            y: parseComponent(parts[1], 50),
        };
    };

    const { x, y } = parsePosition(position || "50% 50%");

    const updateFromPoint = (clientX: number, clientY: number) => {
        const el = containerRef.current;
        if (!el) return;

        const rect = el.getBoundingClientRect();
        const relX = ((clientX - rect.left) / rect.width) * 100;
        const relY = ((clientY - rect.top) / rect.height) * 100;

        const clamp = (n: number) => Math.min(100, Math.max(0, Math.round(n)));

        onChange(`${clamp(relX)}% ${clamp(relY)}%`);
    };

    return (
        <div style={{ marginBottom: 16 }}>
            <label style={labelStyle}>Reposition Image</label>

            <div
                ref={containerRef}
                onMouseDown={(e) => {
                    setDragging(true);
                    updateFromPoint(e.clientX, e.clientY);
                }}
                onMouseMove={(e) => {
                    if (dragging) updateFromPoint(e.clientX, e.clientY);
                }}
                onMouseUp={() => setDragging(false)}
                onMouseLeave={() => setDragging(false)}
                onTouchStart={(e) => {
                    setDragging(true);
                    const touch = e.touches[0];
                    updateFromPoint(touch.clientX, touch.clientY);
                }}
                onTouchMove={(e) => {
                    if (!dragging) return;
                    const touch = e.touches[0];
                    updateFromPoint(touch.clientX, touch.clientY);
                }}
                onTouchEnd={() => setDragging(false)}
                style={{
                    position: "relative",
                    width: "100%",
                    height: 160,
                    borderRadius: 6,
                    border: "1px solid #cbd5e1",
                    backgroundImage: `url(${imageUrl})`,
                    backgroundSize: "cover",
                    backgroundPosition: `${x}% ${y}%`,
                    cursor: dragging ? "grabbing" : "grab",
                    userSelect: "none",
                    touchAction: "none",
                    overflow: "hidden",
                }}
            >
                <div
                    style={{
                        position: "absolute",
                        left: `${x}%`,
                        top: `${y}%`,
                        width: 16,
                        height: 16,
                        marginLeft: -8,
                        marginTop: -8,
                        borderRadius: "50%",
                        border: "2px solid #ffffff",
                        boxShadow: "0 0 0 1px rgba(0,0,0,0.4), 0 2px 4px rgba(0,0,0,0.35)",
                        backgroundColor: "rgba(37,99,235,0.85)",
                        pointerEvents: "none",
                    }}
                />
            </div>

            <div
                style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    marginTop: 6,
                }}
            >
                <span style={{ fontSize: 11, color: "#94a3b8" }}>
                    Click or drag to move the focal point.
                </span>

                <button
                    type="button"
                    onClick={() => onChange("50% 50%")}
                    style={{
                        border: "none",
                        background: "none",
                        color: "#2563eb",
                        cursor: "pointer",
                        fontSize: 12,
                        fontWeight: 600,
                    }}
                >
                    Reset
                </button>
            </div>
        </div>
    );
}


function OverlayCanvasPanel({
    widget,
    updateContent,
    updateAnimation,
    onPreviewAnimation,
}: OverlayCanvasPanelProps) {

    const settings = widget.content.overlayCanvas ?? { widgets: [] };
    const background: BackgroundSettings = settings.background ?? { type: "solid", color: "#1e293b" };

    const updateSettings = (patch: Partial<typeof settings>) => {
        updateContent("overlayCanvas", { ...settings, ...patch });
    };

    const updateBackground = (patch: Partial<BackgroundSettings>) => {
        updateSettings({ background: { ...background, ...patch } });
    };

    const updateParticles = (key: string, value: unknown) => {
        updateBackground({ particles: { ...background.particles, [key]: value } });
    };

    const removeChild = (childId: string) => {
        updateSettings({
            widgets: settings.widgets.filter((child) => child.id !== childId),
        });
    };

    const gradientDirections: GradientDirection[] = [
        "to right", "to left", "to bottom", "to top",
        "to bottom right", "to bottom left", "135deg", "45deg",
    ];

    return (
        <>

            {sectionTitle("Background")}

            {fieldRow("Background Type",
                <select
                    value={background.type ?? "image"}
                    onChange={(e) => updateBackground({ type: e.target.value as BackgroundSettings["type"] })}
                    style={selectStyle}
                >
                    <option value="solid">Solid Color</option>
                    <option value="gradient">Gradient</option>
                    <option value="image">Image</option>
                </select>
            )}

            {background.type === "solid" && (
                colorRow("Background Color", background.color ?? "#1e293b", (v) => updateBackground({ color: v }))
            )}

            {background.type === "gradient" && (
                <>
                    {colorRow("From", background.gradientFrom ?? "#6366f1", (v) => updateBackground({ gradientFrom: v }))}
                    {colorRow("To", background.gradientTo ?? "#8b5cf6", (v) => updateBackground({ gradientTo: v }))}

                    {fieldRow("Direction",
                        <select
                            value={background.gradientDirection ?? "to right"}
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

            {background.type === "image" && (
                <>
                    {fieldRow("Image URL",
                        <input
                            type="text"
                            value={background.imageUrl ?? ""}
                            onChange={(e) => updateBackground({ imageUrl: e.target.value })}
                            placeholder="https://example.com/photo.jpg"
                            style={inputStyle}
                        />
                    )}

                    <div style={{ marginBottom: 16 }}>
                        <label style={labelStyle}>Upload Image</label>
                        <input
                            type="file"
                            accept="image/*"
                            onChange={(event) => {
                                const file = event.target.files?.[0];
                                if (!file) return;

                                const reader = new FileReader();
                                reader.onload = () => updateBackground({ imageUrl: String(reader.result) });
                                reader.readAsDataURL(file);
                            }}
                            style={{ width: "100%", fontSize: 13 }}
                        />
                    </div>

                    {background.imageUrl && (
                        <ImagePositionPicker
                            imageUrl={background.imageUrl}
                            position={background.backgroundPosition ?? "50% 50%"}
                            onChange={(value) => updateBackground({ backgroundPosition: value })}
                        />
                    )}

                    {fieldRow("Fit",
                        <select
                            value={background.backgroundSize ?? "cover"}
                            onChange={(e) => updateBackground({ backgroundSize: e.target.value as BackgroundSettings["backgroundSize"] })}
                            style={selectStyle}
                        >
                            <option value="cover">Fill (cover)</option>
                            <option value="contain">Fit inside (contain)</option>
                            <option value="auto">Original size (auto)</option>
                            <option value="100% 100%">Stretch</option>
                        </select>
                    )}

                    {colorRow("Overlay Color", background.overlayColor ?? "#000000", (v) => updateBackground({ overlayColor: v }))}

                    {fieldRow("Overlay Opacity",
                        <input
                            type="range" min={0} max={1} step={0.05}
                            value={background.overlayOpacity ?? 0.35}
                            onChange={(e) => updateBackground({ overlayOpacity: Number(e.target.value) })}
                            style={{ width: "100%" }}
                        />
                    )}
                </>
            )}

            {fieldRow("Min Height (px)",
                <input
                    type="number" min={100}
                    value={settings.minHeight ?? 400}
                    onChange={(e) => updateSettings({ minHeight: Number(e.target.value) })}
                    style={inputStyle}
                />
            )}

            {particlesSection(background.particles, updateParticles)}

            {sectionTitle("Widgets on this background")}

            {settings.widgets.length === 0 ? (
                <p style={{ fontSize: 13, color: "#94a3b8", marginTop: 0 }}>
                    Drag any widget from the Elements panel onto the background in the canvas to place it here.
                </p>
            ) : (
                <div style={{ marginBottom: 16 }}>
                    {settings.widgets.map((child) => (
                        <div
                            key={child.id}
                            style={{
                                display: "flex",
                                alignItems: "center",
                                justifyContent: "space-between",
                                padding: "8px 10px",
                                marginBottom: 6,
                                border: "1px solid #e2e8f0",
                                borderRadius: 6,
                                fontSize: 13,
                            }}
                        >
                            <span style={{ textTransform: "capitalize", color: "#334155" }}>
                                {child.type.replace("-", " ")}
                            </span>

                            <button
                                type="button"
                                onClick={() => removeChild(child.id)}
                                style={{
                                    border: "none",
                                    background: "none",
                                    color: "#dc2626",
                                    cursor: "pointer",
                                    fontSize: 12,
                                    fontWeight: 600,
                                }}
                            >
                                Remove
                            </button>
                        </div>
                    ))}

                    <p style={{ fontSize: 12, color: "#94a3b8" }}>
                        Select a widget directly on the canvas to adjust its X / Y / width / layer position.
                    </p>
                </div>
            )}

            {animationSection(widget.styles.animation, updateAnimation, onPreviewAnimation)}

        </>
    );
}

export default OverlayCanvasPanel;
