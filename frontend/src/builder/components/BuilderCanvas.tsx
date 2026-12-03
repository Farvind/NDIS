import { useState } from "react";
import type { CSSProperties, ReactNode } from "react";
import { useDroppable } from "@dnd-kit/core";

import type {
    PageBuilderData,
    BackgroundSettings,
    DeviceType,
    SectionStyles,
} from "../types/builder";

import { getColumnWidth, isColumnHidden } from "../utils/responsive";

import WidgetRenderer from "../widgets/WidgetRenderer";
import ParticleLayer from "../panels/ParticleLayer";

// Shared solid/gradient/image → CSSProperties conversion, used for both
// a column's own background and (now) the whole page's background, so
// the two stay visually consistent and any improvement to one applies
// to both.
function getBackgroundStyle(background?: BackgroundSettings): CSSProperties {

    const style: CSSProperties = {};

    if (background?.type === "gradient") {

        const direction = background.gradientDirection ?? "to right";

        const stops = [
            background.gradientFrom ?? "#6366f1",
            ...(background.gradientMid ? [background.gradientMid] : []),
            background.gradientTo ?? "#8b5cf6",
        ].join(", ");

        style.backgroundImage =
            background.gradientType === "radial"
                ? `radial-gradient(circle, ${stops})`
                : `linear-gradient(${direction}, ${stops})`;

    } else if (background?.type === "image" && background.imageUrl) {

        style.backgroundImage = `url(${background.imageUrl})`;
        style.backgroundSize = background.backgroundSize ?? "cover";
        style.backgroundPosition = background.backgroundPosition ?? "center";
        style.backgroundRepeat = background.backgroundRepeat ?? "no-repeat";

    } else if (background?.type === "solid" && background.color) {

        style.backgroundColor = background.color;
    }

    return style;
}

function hasImageBackground(background?: BackgroundSettings): boolean {
    return background?.type === "image" && Boolean(background.imageUrl);
}

interface BuilderCanvasProps {
    data: PageBuilderData;
    selectedWidgetId:
        string | null;

    onSelectWidget:
        (id: string) => void;

    previewWidgetId?:
        string | null;

    previewTick?: number;

    // Which device's responsive overrides to preview in the canvas.
    // Defaults to "desktop" so existing behavior is unchanged unless
    // the editor explicitly switches the preview device.
    device?: DeviceType;

    onDeleteSection:
        (sectionId: string) => void;

    onDuplicateSection:
        (sectionId: string) => void;

    onMoveSection:
        (sectionId: string, direction: -1 | 1) => void;

    onUpdateSectionStyles:
        (sectionId: string, updates: Partial<SectionStyles>) => void;
}

function sectionToolbarBtnStyle(disabled: boolean) {
    return {
        padding: "6px 10px",
        fontSize: 12,
        border: "1px solid #cbd5e1",
        borderRadius: 4,
        backgroundColor: "#ffffff",
        color: disabled ? "#cbd5e1" : "#475569",
        cursor: disabled ? "not-allowed" : "pointer",
    } as const;
}

// =====================================================
// SECTION BACKGROUND EDITOR (styles shared by its fields)
// =====================================================

function bgTabStyle(active: boolean) {
    return {
        flex: 1,
        padding: "7px 4px",
        fontSize: 12,
        border: active ? "2px solid #2563eb" : "1px solid #cbd5e1",
        borderRadius: 4,
        backgroundColor: active ? "#eff6ff" : "#ffffff",
        color: "#334155",
        cursor: "pointer",
    } as const;
}

const bgFieldLabelStyle: CSSProperties = {
    display: "block",
    marginBottom: 5,
    fontSize: 12,
    fontWeight: 600,
    color: "#475569",
};

const bgTextInputStyle: CSSProperties = {
    width: "100%",
    padding: "7px 9px",
    boxSizing: "border-box",
    border: "1px solid #cbd5e1",
    borderRadius: 4,
    fontSize: 12,
};

const bgSelectStyle: CSSProperties = {
    ...bgTextInputStyle,
    backgroundColor: "#ffffff",
};

interface DroppableColumnProps {
    columnId: string;
    background?: BackgroundSettings;
    children: ReactNode;
}

function DroppableColumn({
    columnId,
    background,
    children,
}: DroppableColumnProps) {

    const {
        setNodeRef,
        isOver,
    } = useDroppable({
        id: columnId,
    });

    // Same solid/gradient/image treatment as the Overlay Text
    // widget and the nested Columns widget, so a top-level
    // column can also act as a background-image container.
    const backgroundStyle = getBackgroundStyle(background);

    const hasImage = hasImageBackground(background);

    return (
        <div
            ref={setNodeRef}
            style={{
                width: "100%",
                minHeight: 180,

                padding: "20px",

                boxSizing: "border-box",

                overflow: "hidden",

                border: isOver
                    ? "2px solid #2563eb"
                    : "2px dashed #cbd5e1",

                backgroundColor: isOver
                    ? "#eff6ff"
                    : backgroundStyle.backgroundColor
                    ? undefined
                    : "#ffffff",

                transition:
                    "all 0.15s ease",

                position: "relative",

                ...backgroundStyle,
            }}
        >

            {hasImage && (
                <div
                    style={{
                        position: "absolute",
                        inset: 0,
                        backgroundColor: background?.overlayColor ?? "#000000",
                        opacity: background?.overlayOpacity ?? 0.4,
                        pointerEvents: "none",
                    }}
                />
            )}

            <div style={{ position: "relative", zIndex: 1 }}>
                {children}
            </div>

        </div>
    );
}


// =====================================================
// SECTION BACKGROUND EDITOR
//
// Inline expandable panel (toggled from the section
// toolbar) for setting a section's background to a solid
// color, a two/three-stop gradient, or an image — same
// BackgroundSettings shape already used by Overlay Text,
// Columns, and the page background, so nothing new needed
// on the data model or the render side beyond wiring
// section.styles.background into getBackgroundStyle().
// =====================================================

const GRADIENT_DIRECTIONS: { value: string; label: string }[] = [
    { value: "to right", label: "Left → Right" },
    { value: "to left", label: "Right → Left" },
    { value: "to bottom", label: "Top → Bottom" },
    { value: "to top", label: "Bottom → Top" },
    { value: "to bottom right", label: "Diagonal ↘" },
    { value: "to bottom left", label: "Diagonal ↙" },
];

interface SectionBackgroundEditorProps {
    background?: BackgroundSettings;
    onChange: (updates: Partial<BackgroundSettings>) => void;
}

function SectionBackgroundEditor({
    background,
    onChange,
}: SectionBackgroundEditorProps) {

    const type = background?.type ?? "solid";

    return (
        <div
            style={{
                marginBottom: 16,
                padding: "14px 16px",
                border: "1px solid #e2e8f0",
                borderRadius: 6,
                backgroundColor: "#f8fafc",
            }}
        >

            <label style={{ ...bgFieldLabelStyle, marginBottom: 8 }}>
                Background Type
            </label>

            <div style={{ display: "flex", gap: 6, marginBottom: 14 }}>
                <button
                    type="button"
                    onClick={() => onChange({ type: "solid" })}
                    style={bgTabStyle(type === "solid")}
                >
                    Color
                </button>

                <button
                    type="button"
                    onClick={() => onChange({ type: "gradient" })}
                    style={bgTabStyle(type === "gradient")}
                >
                    Gradient
                </button>

                <button
                    type="button"
                    onClick={() => onChange({ type: "image" })}
                    style={bgTabStyle(type === "image")}
                >
                    Image
                </button>
            </div>


            {/* ============================= SOLID ============================= */}

            {type === "solid" && (
                <div>
                    <label style={bgFieldLabelStyle}>Color</label>
                    <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                        <input
                            type="color"
                            value={background?.color ?? "#ffffff"}
                            onChange={(event) => onChange({ color: event.target.value })}
                            style={{
                                width: 44,
                                height: 34,
                                padding: 2,
                                border: "1px solid #cbd5e1",
                                borderRadius: 4,
                                cursor: "pointer",
                            }}
                        />
                        <span style={{ fontSize: 12, color: "#64748b" }}>
                            {background?.color ?? "#ffffff"}
                        </span>
                    </div>
                </div>
            )}


            {/* ============================ GRADIENT ============================ */}

            {type === "gradient" && (
                <div>

                    <div style={{ marginBottom: 10 }}>
                        <label style={bgFieldLabelStyle}>Gradient Type</label>
                        <div style={{ display: "flex", gap: 6 }}>
                            <button
                                type="button"
                                onClick={() => onChange({ gradientType: "linear" })}
                                style={bgTabStyle((background?.gradientType ?? "linear") === "linear")}
                            >
                                Linear
                            </button>
                            <button
                                type="button"
                                onClick={() => onChange({ gradientType: "radial" })}
                                style={bgTabStyle(background?.gradientType === "radial")}
                            >
                                Radial
                            </button>
                        </div>
                    </div>

                    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, marginBottom: 10 }}>
                        <div>
                            <label style={bgFieldLabelStyle}>From</label>
                            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                                <input
                                    type="color"
                                    value={background?.gradientFrom ?? "#6366f1"}
                                    onChange={(event) => onChange({ gradientFrom: event.target.value })}
                                    style={{ width: 40, height: 32, padding: 2, border: "1px solid #cbd5e1", borderRadius: 4, cursor: "pointer" }}
                                />
                            </div>
                        </div>

                        <div>
                            <label style={bgFieldLabelStyle}>To</label>
                            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                                <input
                                    type="color"
                                    value={background?.gradientTo ?? "#8b5cf6"}
                                    onChange={(event) => onChange({ gradientTo: event.target.value })}
                                    style={{ width: 40, height: 32, padding: 2, border: "1px solid #cbd5e1", borderRadius: 4, cursor: "pointer" }}
                                />
                            </div>
                        </div>
                    </div>

                    <div style={{ marginBottom: 10 }}>
                        <label style={bgFieldLabelStyle}>
                            Middle Color (optional)
                        </label>
                        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                            <input
                                type="color"
                                value={background?.gradientMid ?? "#ffffff"}
                                onChange={(event) => onChange({ gradientMid: event.target.value })}
                                style={{ width: 40, height: 32, padding: 2, border: "1px solid #cbd5e1", borderRadius: 4, cursor: "pointer" }}
                            />
                            {background?.gradientMid && (
                                <button
                                    type="button"
                                    onClick={() => onChange({ gradientMid: undefined })}
                                    style={{ fontSize: 11, color: "#64748b", background: "none", border: "none", cursor: "pointer", textDecoration: "underline" }}
                                >
                                    Remove
                                </button>
                            )}
                        </div>
                    </div>

                    {(background?.gradientType ?? "linear") === "linear" && (
                        <div>
                            <label style={bgFieldLabelStyle}>Direction</label>
                            <select
                                value={background?.gradientDirection ?? "to right"}
                                onChange={(event) =>
                                    onChange({ gradientDirection: event.target.value as BackgroundSettings["gradientDirection"] })
                                }
                                style={bgSelectStyle}
                            >
                                {GRADIENT_DIRECTIONS.map((dir) => (
                                    <option key={dir.value} value={dir.value}>
                                        {dir.label}
                                    </option>
                                ))}
                            </select>
                        </div>
                    )}

                </div>
            )}


            {/* ============================= IMAGE ============================= */}

            {type === "image" && (
                <div>

                    <div style={{ marginBottom: 10 }}>
                        <label style={bgFieldLabelStyle}>Upload Image</label>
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
                                    onChange({ imageUrl: String(reader.result) });
                                };
                                reader.readAsDataURL(file);
                            }}
                            style={{ width: "100%", fontSize: 12 }}
                        />
                    </div>

                    <div style={{ marginBottom: 10 }}>
                        <label style={bgFieldLabelStyle}>Image URL</label>
                        <input
                            type="text"
                            value={background?.imageUrl ?? ""}
                            onChange={(event) => onChange({ imageUrl: event.target.value })}
                            placeholder="https://example.com/image.jpg"
                            style={bgTextInputStyle}
                        />
                    </div>

                    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, marginBottom: 10 }}>
                        <div>
                            <label style={bgFieldLabelStyle}>Size</label>
                            <select
                                value={background?.backgroundSize ?? "cover"}
                                onChange={(event) =>
                                    onChange({ backgroundSize: event.target.value as BackgroundSettings["backgroundSize"] })
                                }
                                style={bgSelectStyle}
                            >
                                <option value="cover">Cover</option>
                                <option value="contain">Contain</option>
                                <option value="auto">Auto</option>
                                <option value="100% 100%">Stretch</option>
                            </select>
                        </div>

                        <div>
                            <label style={bgFieldLabelStyle}>Repeat</label>
                            <select
                                value={background?.backgroundRepeat ?? "no-repeat"}
                                onChange={(event) =>
                                    onChange({ backgroundRepeat: event.target.value as BackgroundSettings["backgroundRepeat"] })
                                }
                                style={bgSelectStyle}
                            >
                                <option value="no-repeat">No Repeat</option>
                                <option value="repeat">Repeat</option>
                                <option value="repeat-x">Repeat X</option>
                                <option value="repeat-y">Repeat Y</option>
                            </select>
                        </div>
                    </div>

                    <div style={{ marginBottom: 10 }}>
                        <label style={bgFieldLabelStyle}>Position</label>
                        <input
                            type="text"
                            value={background?.backgroundPosition ?? "center"}
                            onChange={(event) => onChange({ backgroundPosition: event.target.value })}
                            placeholder="center"
                            style={bgTextInputStyle}
                        />
                    </div>

                    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
                        <div>
                            <label style={bgFieldLabelStyle}>Overlay Tint</label>
                            <input
                                type="color"
                                value={background?.overlayColor ?? "#000000"}
                                onChange={(event) => onChange({ overlayColor: event.target.value })}
                                style={{ width: 44, height: 34, padding: 2, border: "1px solid #cbd5e1", borderRadius: 4, cursor: "pointer" }}
                            />
                        </div>

                        <div>
                            <label style={bgFieldLabelStyle}>
                                Tint Opacity ({Math.round((background?.overlayOpacity ?? 0.4) * 100)}%)
                            </label>
                            <input
                                type="range"
                                min={0}
                                max={1}
                                step={0.05}
                                value={background?.overlayOpacity ?? 0.4}
                                onChange={(event) => onChange({ overlayOpacity: Number(event.target.value) })}
                                style={{ width: "100%" }}
                            />
                        </div>
                    </div>

                </div>
            )}

        </div>
    );
}

function BuilderCanvas({
    data, selectedWidgetId,
    onSelectWidget,
    previewWidgetId = null,
    previewTick = 0,
    onDeleteSection,
    onDuplicateSection,
    onMoveSection,
    onUpdateSectionStyles,
    device = "desktop",
}: BuilderCanvasProps) {

    const pageBackground = data.pageSettings?.background;
    const pageBackgroundStyle = getBackgroundStyle(pageBackground);
    const pageHasImage = hasImageBackground(pageBackground);

    // Tracks which section (if any) has its background editor
    // panel expanded — only one open at a time, mirroring the
    // simple toggle pattern used elsewhere in the builder.
    const [openBackgroundSectionId, setOpenBackgroundSectionId] =
        useState<string | null>(null);

    return (
        <div
            style={{
                width: "100%",
                minHeight: "100%",
                padding: "30px",
                boxSizing: "border-box",
                backgroundColor: pageBackgroundStyle.backgroundColor ?? "#f1f5f9",
                position: "relative",
                ...pageBackgroundStyle,
            }}
        >

            {pageHasImage && (
                <div
                    style={{
                        position: "absolute",
                        inset: 0,
                        backgroundColor: pageBackground?.overlayColor ?? "#000000",
                        opacity: pageBackground?.overlayOpacity ?? 0.4,
                        pointerEvents: "none",
                    }}
                />
            )}

            <ParticleLayer settings={pageBackground?.particles} />

            <div style={{ position: "relative", zIndex: 1 }}>

            {data.sections.length === 0 && (

                <div
                    style={{
                        padding: "80px 20px",
                        textAlign: "center",
                        color: "#64748b",
                    }}
                >
                    <h3>
                        No sections yet
                    </h3>

                    <p>
                        Click "+ Section" to create
                        your first section.
                    </p>
                </div>

            )}

            {data.sections.map((section, sectionIndex) => {

                const sectionBackgroundStyle =
                    getBackgroundStyle(section.styles.background);

                const sectionHasImage =
                    hasImageBackground(section.styles.background);

                return (

                <div
                    key={section.id}
                    style={{
                        backgroundColor:
                            sectionBackgroundStyle.backgroundColor
                            ?? section.styles.backgroundColor
                            ?? "#ffffff",

                        paddingTop:
                            section.styles.paddingTop
                            ?? 60,

                        paddingBottom:
                            section.styles.paddingBottom
                            ?? 60,

                        paddingLeft:
                            section.styles.paddingLeft
                            ?? 30,

                        paddingRight:
                            section.styles.paddingRight
                            ?? 30,

                        marginTop:
                            section.styles.marginTop
                            ?? 0,

                        marginBottom:
                            section.styles.marginBottom
                            ?? 20,

                        boxSizing: "border-box",

                        width: "100%",

                        position: "relative",

                        ...sectionBackgroundStyle,
                    }}
                >

                    {sectionHasImage && (
                        <div
                            style={{
                                position: "absolute",
                                inset: 0,
                                backgroundColor: section.styles.background?.overlayColor ?? "#000000",
                                opacity: section.styles.background?.overlayOpacity ?? 0.4,
                                pointerEvents: "none",
                            }}
                        />
                    )}

                    <div style={{ position: "relative", zIndex: 1 }}>

                    <div
                        style={{
                            display: "flex",
                            flexWrap: "wrap",
                            justifyContent: "space-between",
                            alignItems: "center",
                            gap: 8,
                            marginBottom: 16,
                        }}
                    >
                        <div
                            style={{
                                display: "flex",
                                flexWrap: "wrap",
                                alignItems: "center",
                                gap: 12,
                            }}
                        >
                            <label
                                style={{
                                    display: "flex",
                                    alignItems: "center",
                                    gap: 6,
                                    fontSize: 12,
                                    color: "#475569",
                                }}
                            >
                                Margin top
                                <input
                                    type="number"
                                    value={section.styles.marginTop ?? 0}
                                    onChange={(event) =>
                                        onUpdateSectionStyles(section.id, {
                                            marginTop: Number(event.target.value),
                                        })
                                    }
                                    style={{
                                        width: 64,
                                        padding: "5px 7px",
                                        fontSize: 12,
                                        border: "1px solid #cbd5e1",
                                        borderRadius: 4,
                                        boxSizing: "border-box",
                                    }}
                                />
                            </label>

                            <label
                                style={{
                                    display: "flex",
                                    alignItems: "center",
                                    gap: 6,
                                    fontSize: 12,
                                    color: "#475569",
                                }}
                            >
                                Margin bottom
                                <input
                                    type="number"
                                    value={section.styles.marginBottom ?? 20}
                                    onChange={(event) =>
                                        onUpdateSectionStyles(section.id, {
                                            marginBottom: Number(event.target.value),
                                        })
                                    }
                                    style={{
                                        width: 64,
                                        padding: "5px 7px",
                                        fontSize: 12,
                                        border: "1px solid #cbd5e1",
                                        borderRadius: 4,
                                        boxSizing: "border-box",
                                    }}
                                />
                            </label>
                        </div>

                        <div
                            style={{
                                display: "flex",
                                flexWrap: "wrap",
                                justifyContent: "flex-end",
                                gap: 8,
                            }}
                        >
                        <button
                            type="button"
                            onClick={() =>
                                setOpenBackgroundSectionId((current) =>
                                    current === section.id ? null : section.id
                                )
                            }
                            style={{
                                ...sectionToolbarBtnStyle(false),
                                border: openBackgroundSectionId === section.id
                                    ? "1px solid #2563eb"
                                    : "1px solid #cbd5e1",
                                color: openBackgroundSectionId === section.id
                                    ? "#2563eb"
                                    : "#475569",
                            }}
                            title="Section background"
                        >
                            🎨 Background
                        </button>

                        <button
                            type="button"
                            onClick={() => onMoveSection(section.id, -1)}
                            disabled={sectionIndex === 0}
                            style={sectionToolbarBtnStyle(sectionIndex === 0)}
                            title="Move section up"
                        >
                            ↑ Move up
                        </button>

                        <button
                            type="button"
                            onClick={() => onMoveSection(section.id, 1)}
                            disabled={sectionIndex === data.sections.length - 1}
                            style={sectionToolbarBtnStyle(sectionIndex === data.sections.length - 1)}
                            title="Move section down"
                        >
                            ↓ Move down
                        </button>

                        <button
                            type="button"
                            onClick={() => onDuplicateSection(section.id)}
                            style={sectionToolbarBtnStyle(false)}
                            title="Duplicate this section (copy + paste in one click)"
                        >
                            ⧉ Duplicate
                        </button>

                        <button
                            type="button"
                            onClick={() => {
                                if (window.confirm("Delete this section? This cannot be undone.")) {
                                    onDeleteSection(section.id);
                                }
                            }}
                            style={{
                                padding: "6px 10px",
                                fontSize: 12,
                                border: "1px solid #dc2626",
                                borderRadius: 4,
                                backgroundColor: "#ffffff",
                                color: "#dc2626",
                                cursor: "pointer",
                            }}
                            title="Delete section"
                        >
                            🗑 Delete section
                        </button>
                        </div>
                    </div>

                    {openBackgroundSectionId === section.id && (
                        <SectionBackgroundEditor
                            background={section.styles.background}
                            onChange={(updates) =>
                                onUpdateSectionStyles(section.id, {
                                    background: {
                                        ...section.styles.background,
                                        ...updates,
                                    },
                                })
                            }
                        />
                    )}

                    {section.rows.map((row) => (

                        <div
                            key={row.id}
                            style={{
                                display: "flex",
                                flexWrap: "wrap",

                                gap:
                                    row.styles?.columnGap
                                    ?? 16,

                                marginBottom: 16,
                            }}
                        >

                            {row.columns.map(
                                (column) => {

                                    if (isColumnHidden(column, device)) {
                                        return null;
                                    }

                                    const effectiveWidth = getColumnWidth(column, device);

                                    return (

                                    <div
                                        key={column.id}
                                        style={{
                                            flex:
                                                `0 0 ${effectiveWidth}%`,

                                            maxWidth:
                                                `${effectiveWidth}%`,

                                            boxSizing:
                                                "border-box",
                                        }}
                                    >

                                        <DroppableColumn
                                            columnId={column.id}
                                            background={column.styles?.background}
                                        >

                                            {column.widgets.length === 0 ? (

                                                <div
                                                    style={{
                                                        minHeight: 140,

                                                        display: "flex",

                                                        alignItems:
                                                            "center",

                                                        justifyContent:
                                                            "center",

                                                        color:
                                                            "#94a3b8",

                                                        pointerEvents:
                                                            "none",
                                                    }}
                                                >
                                                    Drop widget here
                                                </div>

                                            ) : (

                                                column.widgets.map(
                                                    (widget) => (

                                                        <WidgetRenderer
                                                            key={widget.id}
                                                            widget={widget}
                                                            selected={
                                                                selectedWidgetId === widget.id
                                                            }
                                                            previewAnimation={
                                                                previewWidgetId === widget.id
                                                            }
                                                            previewTick={
                                                                previewTick
                                                            }
                                                            onSelect={() =>
                                                                onSelectWidget(widget.id)
                                                            }
                                                            selectedWidgetId={
                                                                selectedWidgetId
                                                            }
                                                            previewWidgetId={
                                                                previewWidgetId
                                                            }
                                                            onSelectWidget={
                                                                onSelectWidget
                                                            }
                                                            device={
                                                                device
                                                            }
                                                            isEditing
                                                        />

                                                    )
                                                )

                                            )}

                                        </DroppableColumn>

                                    </div>

                                    );
                                }
                            )}

                        </div>

                    ))}

                    </div>

                </div>

                );
            })}

            </div>

        </div>
    );
}

export default BuilderCanvas;

