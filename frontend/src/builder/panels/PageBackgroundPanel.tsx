import type { ReactNode } from "react";

import type {
    BackgroundSettings,
    BackgroundType,
    GradientType,
    GradientDirection,
} from "../types/builder";

import {
    PropertySection,
    fieldRow,
    colorRow,
    labelStyle,
    inputStyle,
    selectStyle,
    particlesSection,
} from "./panelHelpers";


interface PageBackgroundPanelProps {
    background?: BackgroundSettings;
    onUpdate: (updates: Partial<BackgroundSettings>) => void;
}


const BACKGROUND_TYPES: { value: BackgroundType; label: string }[] = [
    { value: "solid", label: "Solid" },
    { value: "gradient", label: "Gradient" },
    { value: "image", label: "Image" },
];

const GRADIENT_DIRECTIONS: GradientDirection[] = [
    "to right",
    "to left",
    "to bottom",
    "to top",
    "to bottom right",
    "to bottom left",
    "135deg",
    "45deg",
];


function PageBackgroundPanel({
    background,
    onUpdate,
}: PageBackgroundPanelProps): ReactNode {

    const type: BackgroundType = background?.type ?? "solid";

    const updateParticles = (key: string, value: unknown) => {
        onUpdate({ particles: { ...background?.particles, [key]: value } });
    };


    return (
        <div
            style={{
                height: "100%",
                padding: "20px",
                boxSizing: "border-box",
                overflowY: "auto",
                fontFamily: "Arial, sans-serif",
                backgroundColor: "#ffffff",
            }}
        >

            <h2
                style={{
                    marginTop: 0,
                    marginBottom: 20,
                    fontSize: 20,
                    color: "#0f172a",
                }}
            >
                Page Background
            </h2>


            {/* =========================================
                TYPE SELECTOR
            ========================================= */}

            <PropertySection title="Background Type" icon="🎨" defaultOpen>

                <div style={{ display: "flex", gap: 6 }}>
                    {BACKGROUND_TYPES.map((bt) => (
                        <button
                            key={bt.value}
                            type="button"
                            onClick={() => onUpdate({ type: bt.value })}
                            style={{
                                flex: 1,
                                padding: "8px 4px",
                                border:
                                    type === bt.value
                                        ? "2px solid #2563eb"
                                        : "1px solid #cbd5e1",
                                backgroundColor:
                                    type === bt.value ? "#eff6ff" : "#fff",
                                borderRadius: 5,
                                cursor: "pointer",
                                fontSize: 12,
                                fontWeight: 600,
                                fontFamily: "inherit",
                            }}
                        >
                            {bt.label}
                        </button>
                    ))}
                </div>

            </PropertySection>


            {/* =========================================
                SOLID
            ========================================= */}

            {type === "solid" && (
                <PropertySection title="Solid Color" icon="🖌" defaultOpen>
                    {colorRow(
                        "Background Color",
                        background?.color ?? "#ffffff",
                        (color) => onUpdate({ color })
                    )}
                </PropertySection>
            )}


            {/* =========================================
                GRADIENT
            ========================================= */}

            {type === "gradient" && (
                <PropertySection title="Gradient" icon="🌈" defaultOpen>

                    {fieldRow(
                        "Gradient Type",
                        <select
                            value={background?.gradientType ?? "linear"}
                            onChange={(event) =>
                                onUpdate({
                                    gradientType: event.target.value as GradientType,
                                })
                            }
                            style={selectStyle}
                        >
                            <option value="linear">Linear</option>
                            <option value="radial">Radial</option>
                        </select>
                    )}

                    {colorRow(
                        "From",
                        background?.gradientFrom ?? "#6366f1",
                        (color) => onUpdate({ gradientFrom: color })
                    )}

                    {colorRow(
                        "To",
                        background?.gradientTo ?? "#8b5cf6",
                        (color) => onUpdate({ gradientTo: color })
                    )}

                    {(background?.gradientType ?? "linear") === "linear" &&
                        fieldRow(
                            "Direction",
                            <select
                                value={background?.gradientDirection ?? "to right"}
                                onChange={(event) =>
                                    onUpdate({
                                        gradientDirection:
                                            event.target.value as GradientDirection,
                                    })
                                }
                                style={selectStyle}
                            >
                                {GRADIENT_DIRECTIONS.map((direction) => (
                                    <option key={direction} value={direction}>
                                        {direction}
                                    </option>
                                ))}
                            </select>
                        )}

                </PropertySection>
            )}


            {/* =========================================
                IMAGE
            ========================================= */}

            {type === "image" && (
                <PropertySection title="Image" icon="🖼" defaultOpen>

                    <div style={{ marginBottom: 15 }}>
                        <label style={labelStyle}>Upload Image</label>

                        <input
                            type="file"
                            accept="image/*"
                            onChange={(event) => {
                                const file = event.target.files?.[0];

                                if (!file) {
                                    return;
                                }

                                const reader = new FileReader();

                                reader.onload = () => {
                                    onUpdate({ imageUrl: String(reader.result) });
                                };

                                reader.readAsDataURL(file);
                            }}
                            style={{ width: "100%", fontSize: 13 }}
                        />
                    </div>

                    {fieldRow(
                        "Image URL",
                        <input
                            type="text"
                            value={background?.imageUrl ?? ""}
                            onChange={(event) =>
                                onUpdate({ imageUrl: event.target.value })
                            }
                            placeholder="https://example.com/image.jpg"
                            style={inputStyle}
                        />
                    )}

                    {fieldRow(
                        "Background Size",
                        <select
                            value={background?.backgroundSize ?? "cover"}
                            onChange={(event) =>
                                onUpdate({
                                    backgroundSize: event.target
                                        .value as BackgroundSettings["backgroundSize"],
                                })
                            }
                            style={selectStyle}
                        >
                            <option value="cover">Cover</option>
                            <option value="contain">Contain</option>
                            <option value="auto">Auto</option>
                            <option value="100% 100%">Stretch (100% 100%)</option>
                        </select>
                    )}

                    {fieldRow(
                        "Background Position",
                        <input
                            type="text"
                            value={background?.backgroundPosition ?? "center"}
                            onChange={(event) =>
                                onUpdate({ backgroundPosition: event.target.value })
                            }
                            placeholder="center"
                            style={inputStyle}
                        />
                    )}

                    {fieldRow(
                        "Repeat",
                        <select
                            value={background?.backgroundRepeat ?? "no-repeat"}
                            onChange={(event) =>
                                onUpdate({
                                    backgroundRepeat: event.target
                                        .value as BackgroundSettings["backgroundRepeat"],
                                })
                            }
                            style={selectStyle}
                        >
                            <option value="no-repeat">No repeat</option>
                            <option value="repeat">Repeat</option>
                            <option value="repeat-x">Repeat X</option>
                            <option value="repeat-y">Repeat Y</option>
                        </select>
                    )}

                    {colorRow(
                        "Overlay Color",
                        background?.overlayColor ?? "#000000",
                        (color) => onUpdate({ overlayColor: color })
                    )}

                    {fieldRow(
                        "Overlay Opacity",
                        <input
                            type="range"
                            min={0}
                            max={1}
                            step={0.05}
                            value={background?.overlayOpacity ?? 0.4}
                            onChange={(event) =>
                                onUpdate({ overlayOpacity: Number(event.target.value) })
                            }
                            style={{ width: "100%" }}
                        />
                    )}

                </PropertySection>
            )}


            {/* =========================================
                PARTICLES
            ========================================= */}

            <PropertySection title="Particle Effect" icon="✨">
                {particlesSection(background?.particles, updateParticles)}
            </PropertySection>

        </div>
    );
}

export default PageBackgroundPanel;
