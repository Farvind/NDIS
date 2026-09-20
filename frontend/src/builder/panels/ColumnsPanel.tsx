import type {
    Widget,
    ColumnsSettings,
    NestedColumn,
    WidgetAnimation,
    BackgroundSettings,
    BackgroundType,
    GradientDirection,
} from "../types/builder";

import { createId } from "../utils/createID";

import {
    fieldRow,
    inputStyle,
    selectStyle,
    sectionTitle,
    colorRow,
    animationSection,
} from "./panelHelpers";

const gradientDirections: GradientDirection[] = [
    "to right", "to left", "to bottom", "to top",
    "to bottom right", "to bottom left", "135deg", "45deg",
];

interface ColumnsPanelProps {
    widget: Widget;
    updateContent: (key: string, value: unknown) => void;
    updateAnimation: (key: string, value: unknown) => void;
    onPreviewAnimation?: () => void;
}

function defaultColumns(): ColumnsSettings {
    return {
        columns: [
            { id: createId("column"), width: 50, widgets: [] },
            { id: createId("column"), width: 50, widgets: [] },
        ],
        gap: 16,
        verticalAlign: "stretch",
        stackOnMobile: true,
        direction: "horizontal",
    };
}

function evenlyDistribute(columns: NestedColumn[]): NestedColumn[] {
    const width = Math.floor(100 / columns.length);
    const remainder = 100 - width * columns.length;

    return columns.map((col, i) => ({
        ...col,
        width: i === columns.length - 1 ? width + remainder : width,
    }));
}

export function ColumnsPanel({
    widget,
    updateContent,
    updateAnimation,
    onPreviewAnimation,
}: ColumnsPanelProps) {

    const settings: ColumnsSettings =
        widget.content.columns ?? defaultColumns();

    const animation: WidgetAnimation | undefined = widget.styles.animation;

    function update(patch: Partial<ColumnsSettings>) {
        updateContent("columns", { ...settings, ...patch });
    }

    function updateColumn(columnId: string, patch: Partial<NestedColumn>) {
        update({
            columns: settings.columns.map((c) =>
                c.id === columnId ? { ...c, ...patch } : c
            ),
        });
    }

    function updateColumnBackground(col: NestedColumn, patch: Partial<BackgroundSettings>) {
        const nextBackground: BackgroundSettings = {
            ...col.styles?.background,
            ...patch,
        };

        updateColumn(col.id, {
            styles: { ...col.styles, background: nextBackground },
        });
    }

    function handleColumnBgImageUpload(col: NestedColumn, file: File) {
        const reader = new FileReader();

        reader.onload = () => {
            updateColumnBackground(col, { imageUrl: String(reader.result) });
        };

        reader.readAsDataURL(file);
    }

    function addColumn() {
        const nextColumns = evenlyDistribute([
            ...settings.columns,
            { id: createId("column"), width: 0, widgets: [] },
        ]);
        update({ columns: nextColumns });
    }

    function removeColumn(columnId: string) {
        const remaining = settings.columns.filter((c) => c.id !== columnId);

        if (remaining.length === 0) {
            return;
        }

        update({ columns: evenlyDistribute(remaining) });
    }

    function resetWidths() {
        update({ columns: evenlyDistribute(settings.columns) });
    }

    const widgetCount = (col: NestedColumn) => col.widgets.length;

    return (
        <>
            {sectionTitle("Columns")}

            <p style={{ fontSize: 12, color: "#64748b", marginTop: -8, marginBottom: 16 }}>
                A Columns widget lets you drop any other widget — including
                another Columns widget — into each column, right here in the
                canvas.
            </p>

            {fieldRow("Layout Direction",
                <div style={{ display: "flex", gap: 5 }}>
                    {([
                        { value: "horizontal" as const, icon: "▥", label: "Horizontal" },
                        { value: "vertical" as const, icon: "☰", label: "Vertical" },
                    ]).map(({ value, icon, label }) => {
                        const active = (settings.direction ?? "horizontal") === value;

                        return (
                            <button
                                key={value}
                                type="button"
                                onClick={() => update({ direction: value })}
                                style={{
                                    flex: 1,
                                    padding: "8px 4px",
                                    border: active ? "2px solid #2563eb" : "1px solid #cbd5e1",
                                    backgroundColor: active ? "#eff6ff" : "#fff",
                                    borderRadius: 5,
                                    cursor: "pointer",
                                    fontSize: 12,
                                    fontFamily: "inherit",
                                    color: active ? "#1d4ed8" : "#475569",
                                }}
                            >
                                {icon} {label}
                            </button>
                        );
                    })}
                </div>
            )}

            {fieldRow("Gap between columns (px)",
                <input
                    type="number"
                    min={0}
                    value={settings.gap ?? 16}
                    onChange={(e) => update({ gap: Number(e.target.value) })}
                    style={inputStyle}
                />
            )}

            {fieldRow("Vertical Align",
                <select
                    value={settings.verticalAlign ?? "stretch"}
                    onChange={(e) => update({ verticalAlign: e.target.value as ColumnsSettings["verticalAlign"] })}
                    style={selectStyle}
                >
                    <option value="stretch">Stretch</option>
                    <option value="top">Top</option>
                    <option value="center">Center</option>
                    <option value="bottom">Bottom</option>
                </select>
            )}

            {(settings.direction ?? "horizontal") === "horizontal" ? (
                <label style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 13, color: "#475569", cursor: "pointer", marginBottom: 16 }}>
                    <input
                        type="checkbox"
                        checked={settings.stackOnMobile ?? true}
                        onChange={(e) => update({ stackOnMobile: e.target.checked })}
                    />
                    Stack columns on mobile
                </label>
            ) : (
                <p style={{ fontSize: 12, color: "#94a3b8", marginTop: -8, marginBottom: 16 }}>
                    Vertical layout already stacks columns on every device, so there's no separate mobile setting.
                </p>
            )}

            {sectionTitle(`Layout (${settings.columns.length} column${settings.columns.length === 1 ? "" : "s"})`)}

            {settings.columns.map((col, index) => (
                <div
                    key={col.id}
                    style={{
                        border: "1px solid #e2e8f0",
                        borderRadius: 8,
                        padding: 12,
                        marginBottom: 10,
                    }}
                >
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
                        <strong style={{ fontSize: 13, color: "#0f172a" }}>
                            Column {index + 1}
                            <span style={{ fontWeight: 400, color: "#94a3b8", marginLeft: 6 }}>
                                ({widgetCount(col)} widget{widgetCount(col) === 1 ? "" : "s"})
                            </span>
                        </strong>

                        <button
                            type="button"
                            onClick={() => removeColumn(col.id)}
                            disabled={settings.columns.length <= 1}
                            style={{
                                padding: "4px 9px",
                                fontSize: 12,
                                border: "1px solid #dc2626",
                                color: "#dc2626",
                                borderRadius: 4,
                                backgroundColor: "#ffffff",
                                cursor: settings.columns.length <= 1 ? "not-allowed" : "pointer",
                                opacity: settings.columns.length <= 1 ? 0.5 : 1,
                            }}
                        >
                            Remove
                        </button>
                    </div>

                    {(settings.direction ?? "horizontal") === "horizontal" ? (
                        fieldRow("Width (%)",
                            <input
                                type="number"
                                min={1}
                                max={100}
                                value={col.width}
                                onChange={(e) => updateColumn(col.id, { width: Number(e.target.value) })}
                                style={inputStyle}
                            />
                        )
                    ) : (
                        <p style={{ fontSize: 12, color: "#94a3b8", marginTop: 0, marginBottom: 12 }}>
                            Width doesn't apply in vertical layout — each column takes the full width.
                        </p>
                    )}

                    {(() => {
                        const bg: BackgroundSettings = col.styles?.background ?? { type: "solid" };
                        const bgType: BackgroundType = bg.type ?? "solid";

                        return (
                            <>
                                {fieldRow("Column Background",
                                    <select
                                        value={bgType}
                                        onChange={(e) => updateColumnBackground(col, { type: e.target.value as BackgroundType })}
                                        style={selectStyle}
                                    >
                                        <option value="solid">Solid Color</option>
                                        <option value="gradient">Gradient</option>
                                        <option value="image">Image</option>
                                    </select>
                                )}

                                {bgType === "solid" &&
                                    colorRow("Background Color", bg.color ?? "#ffffff", (v) => updateColumnBackground(col, { color: v }))
                                }

                                {bgType === "gradient" && (
                                    <>
                                        {colorRow("Gradient From", bg.gradientFrom ?? "#6366f1", (v) => updateColumnBackground(col, { gradientFrom: v }))}
                                        {colorRow("Gradient To", bg.gradientTo ?? "#8b5cf6", (v) => updateColumnBackground(col, { gradientTo: v }))}

                                        {fieldRow("Direction",
                                            <select
                                                value={bg.gradientDirection ?? "to right"}
                                                onChange={(e) => updateColumnBackground(col, { gradientDirection: e.target.value as GradientDirection })}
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
                                                        handleColumnBgImageUpload(col, file);
                                                    }
                                                }}
                                                style={{ width: "100%", fontSize: 13 }}
                                            />
                                        )}

                                        {fieldRow("Image URL",
                                            <input
                                                type="text"
                                                value={bg.imageUrl ?? ""}
                                                onChange={(e) => updateColumnBackground(col, { imageUrl: e.target.value })}
                                                placeholder="https://example.com/image.jpg"
                                                style={inputStyle}
                                            />
                                        )}

                                        {fieldRow("Size",
                                            <select
                                                value={bg.backgroundSize ?? "cover"}
                                                onChange={(e) => updateColumnBackground(col, { backgroundSize: e.target.value as BackgroundSettings["backgroundSize"] })}
                                                style={selectStyle}
                                            >
                                                <option value="cover">Cover</option>
                                                <option value="contain">Contain</option>
                                                <option value="auto">Auto</option>
                                                <option value="100% 100%">Stretch</option>
                                            </select>
                                        )}

                                        {colorRow("Overlay Color", bg.overlayColor ?? "#000000", (v) => updateColumnBackground(col, { overlayColor: v }))}

                                        {fieldRow("Overlay Opacity",
                                            <input
                                                type="range"
                                                min={0}
                                                max={1}
                                                step={0.05}
                                                value={bg.overlayOpacity ?? 0.4}
                                                onChange={(e) => updateColumnBackground(col, { overlayOpacity: Number(e.target.value) })}
                                                style={{ width: "100%" }}
                                            />,
                                            0
                                        )}
                                    </>
                                )}
                            </>
                        );
                    })()}
                </div>
            ))}

            <div style={{ display: "flex", gap: 8, marginBottom: 14 }}>
                <button
                    type="button"
                    onClick={addColumn}
                    style={{
                        flex: 1,
                        padding: "10px 12px",
                        border: "1px dashed #2563eb",
                        borderRadius: 6,
                        backgroundColor: "#eff6ff",
                        color: "#2563eb",
                        cursor: "pointer",
                        fontSize: 13,
                        fontWeight: 600,
                    }}
                >
                    + Add Column
                </button>

                <button
                    type="button"
                    onClick={resetWidths}
                    style={{
                        padding: "10px 12px",
                        border: "1px solid #cbd5e1",
                        borderRadius: 6,
                        backgroundColor: "#ffffff",
                        color: "#475569",
                        cursor: "pointer",
                        fontSize: 13,
                    }}
                >
                    Even out widths
                </button>
            </div>

            <p style={{ fontSize: 12, color: "#94a3b8", marginTop: -4, marginBottom: 0 }}>
                To fill a column, drag any element from the left sidebar and
                drop it directly onto that column in the canvas.
            </p>

            {animationSection(animation, updateAnimation, onPreviewAnimation)}
        </>
    );
}

export default ColumnsPanel;
