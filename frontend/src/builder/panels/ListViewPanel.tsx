import { useState } from "react";

import type {
    PageBuilderData,
    Widget,
} from "../types/builder";


interface ListViewPanelProps {
    data: PageBuilderData;
    selectedWidgetId: string | null;
    onSelectWidget: (widgetId: string) => void;
    onClose: () => void;
}

// A short human label for a widget row, e.g. "Heading — Welcome to..."
// so the tree reads like WordPress's List View (block name + excerpt)
// rather than a bare list of ids.
function widgetLabel(widget: Widget): string {

    const typeLabel = widget.type
        .split("-")
        .map((part) => part[0].toUpperCase() + part.slice(1))
        .join(" ");

    const preview = widget.content.text?.trim();

    if (preview) {
        const trimmed = preview.length > 28
            ? preview.slice(0, 28) + "…"
            : preview;

        return `${typeLabel} — ${trimmed}`;
    }

    return typeLabel;
}

// Every widget type that nests further widgets inside it, and where
// to find them — used so "Columns" and "Background + Overlap"
// widgets keep expanding down into their own children, same as
// WordPress's List View drills into a Columns block's inner blocks.
function childWidgetGroups(widget: Widget): { label: string; widgets: Widget[] }[] {

    const groups: { label: string; widgets: Widget[] }[] = [];

    if (widget.type === "columns" && widget.content.columns) {
        widget.content.columns.columns.forEach((col, index) => {
            groups.push({
                label: `Column ${index + 1}`,
                widgets: col.widgets,
            });
        });
    }

    if (widget.type === "overlay-canvas" && widget.content.overlayCanvas) {
        groups.push({
            label: "On background",
            widgets: widget.content.overlayCanvas.widgets,
        });
    }

    return groups;
}

const rowStyle = (depth: number, active: boolean): React.CSSProperties => ({
    display: "flex",
    alignItems: "center",
    gap: 6,
    paddingLeft: 10 + depth * 16,
    paddingRight: 8,
    paddingTop: 6,
    paddingBottom: 6,
    borderRadius: 5,
    cursor: "pointer",
    fontSize: 13,
    color: active ? "#1d4ed8" : "#334155",
    background: active ? "#eff6ff" : "transparent",
    fontWeight: active ? 600 : 400,
});

const toggleStyle: React.CSSProperties = {
    width: 14,
    flex: "none",
    textAlign: "center",
    fontSize: 10,
    color: "#94a3b8",
    userSelect: "none",
};

const groupLabelStyle = (depth: number): React.CSSProperties => ({
    paddingLeft: 10 + depth * 16,
    paddingTop: 4,
    paddingBottom: 2,
    fontSize: 11,
    textTransform: "uppercase",
    letterSpacing: "0.04em",
    color: "#94a3b8",
});

function ListViewPanel({
    data,
    selectedWidgetId,
    onSelectWidget,
    onClose,
}: ListViewPanelProps) {

    // Collapsed node ids — everything is expanded by default so the
    // whole page structure is visible at a glance, same as opening
    // WordPress's List View for the first time on a page.
    const [collapsed, setCollapsed] = useState<Set<string>>(new Set());

    const toggle = (id: string) => {
        setCollapsed((prev) => {
            const next = new Set(prev);
            if (next.has(id)) {
                next.delete(id);
            } else {
                next.add(id);
            }
            return next;
        });
    };

    function renderWidget(widget: Widget, depth: number) {

        const groups = childWidgetGroups(widget);
        const hasChildren = groups.some((group) => group.widgets.length > 0);
        const isCollapsed = collapsed.has(widget.id);
        const isActive = widget.id === selectedWidgetId;

        return (
            <div key={widget.id}>
                <div
                    style={rowStyle(depth, isActive)}
                    onClick={() => onSelectWidget(widget.id)}
                >
                    <span
                        style={toggleStyle}
                        onClick={(event) => {
                            if (!hasChildren) return;
                            event.stopPropagation();
                            toggle(widget.id);
                        }}
                    >
                        {hasChildren ? (isCollapsed ? "▸" : "▾") : "•"}
                    </span>

                    <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                        {widgetLabel(widget)}
                    </span>
                </div>

                {hasChildren && !isCollapsed && groups.map((group, i) => (
                    group.widgets.length > 0 && (
                        <div key={i}>
                            <div style={groupLabelStyle(depth + 1)}>
                                {group.label}
                            </div>
                            {group.widgets.map((child) => renderWidget(child, depth + 2))}
                        </div>
                    )
                ))}
            </div>
        );
    }

    return (
        <div
            style={{
                position: "absolute",
                top: 8,
                left: 8,
                zIndex: 40,
                width: 300,
                maxHeight: "calc(100% - 16px)",
                display: "flex",
                flexDirection: "column",
                background: "#ffffff",
                border: "1px solid #dde1e7",
                borderRadius: 8,
                boxShadow: "0 8px 24px rgba(15, 23, 42, 0.12)",
                overflow: "hidden",
            }}
        >
            <div
                style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    padding: "10px 12px",
                    borderBottom: "1px solid #eef0f3",
                    flex: "none",
                }}
            >
                <strong style={{ fontSize: 13 }}>List View</strong>

                <button
                    type="button"
                    onClick={onClose}
                    title="Close list view"
                    style={{
                        border: "none",
                        background: "none",
                        cursor: "pointer",
                        fontSize: 14,
                        color: "#64748b",
                        lineHeight: 1,
                    }}
                >
                    ✕
                </button>
            </div>

            <div style={{ overflowY: "auto", padding: "6px 4px" }}>
                {data.sections.length === 0 && (
                    <p style={{ fontSize: 13, color: "#94a3b8", padding: "6px 12px" }}>
                        No sections yet.
                    </p>
                )}

                {data.sections.map((section, sectionIndex) => {

                    const sectionCollapsed = collapsed.has(section.id);

                    return (
                        <div key={section.id}>
                            <div
                                style={rowStyle(0, false)}
                                onClick={() => toggle(section.id)}
                            >
                                <span style={toggleStyle}>
                                    {sectionCollapsed ? "▸" : "▾"}
                                </span>
                                <span style={{ fontWeight: 600 }}>
                                    Section {sectionIndex + 1}
                                </span>
                            </div>

                            {!sectionCollapsed && section.rows.map((row, rowIndex) => {

                                const rowCollapsed = collapsed.has(row.id);
                                const showRowLabel = section.rows.length > 1;

                                return (
                                    <div key={row.id}>
                                        {showRowLabel && (
                                            <div
                                                style={rowStyle(1, false)}
                                                onClick={() => toggle(row.id)}
                                            >
                                                <span style={toggleStyle}>
                                                    {rowCollapsed ? "▸" : "▾"}
                                                </span>
                                                <span>Row {rowIndex + 1}</span>
                                            </div>
                                        )}

                                        {!rowCollapsed && row.columns.map((column, columnIndex) => {

                                            const showColumnLabel = row.columns.length > 1;
                                            const depth = showRowLabel ? 2 : 1;

                                            return (
                                                <div key={column.id}>
                                                    {showColumnLabel && (
                                                        <div style={groupLabelStyle(depth)}>
                                                            Column {columnIndex + 1} ({column.width}%)
                                                        </div>
                                                    )}

                                                    {column.widgets.length === 0 ? (
                                                        <div style={{ ...rowStyle(depth + (showColumnLabel ? 1 : 0), false), color: "#cbd5e1", cursor: "default" }}>
                                                            <span style={toggleStyle}> </span>
                                                            <span>Empty</span>
                                                        </div>
                                                    ) : (
                                                        column.widgets.map((widget) =>
                                                            renderWidget(widget, depth + (showColumnLabel ? 1 : 0))
                                                        )
                                                    )}
                                                </div>
                                            );
                                        })}
                                    </div>
                                );
                            })}
                        </div>
                    );
                })}
            </div>
        </div>
    );
}

export default ListViewPanel;
