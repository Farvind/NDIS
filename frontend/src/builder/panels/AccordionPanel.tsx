import type { Widget, AccordionSettings, AccordionItem } from "../types/builder";

import {
    fieldRow,
    sectionTitle,
    inputStyle,
    selectStyle,
    colorRow,
    dividerStyle,
    textEffectsSection,
} from "./panelHelpers";

import { createId } from "../utils/createID";


interface AccordionPanelProps {
    widget: Widget;
    updateContent: (key: string, value: unknown) => void;
    updateAnimation: (key: string, value: unknown) => void;
    onPreviewAnimation?: () => void;
}

function AccordionPanel({
    widget,
    updateContent,
}: AccordionPanelProps) {

    const settings: AccordionSettings = widget.content.accordion ?? { items: [] };

    const updateSettings = (updates: Partial<AccordionSettings>) => {
        updateContent("accordion", { ...settings, ...updates });
    };

    const updateTitleOutline = (key: string, value: unknown) => {
        updateSettings({ titleOutline: { ...settings.titleOutline, [key]: value } });
    };

    const updateTitleShadow = (key: string, value: unknown) => {
        updateSettings({ titleShadow: { ...settings.titleShadow, [key]: value } });
    };

    const updateItem = (id: string, updates: Partial<AccordionItem>) => {
        updateSettings({
            items: settings.items.map((item) =>
                item.id === id ? { ...item, ...updates } : item
            ),
        });
    };

    const addItem = () => {
        const newItem: AccordionItem = {
            id: createId("item"),
            title: "New question?",
            content: "Answer goes here.",
        };
        updateSettings({ items: [...settings.items, newItem] });
    };

    const removeItem = (id: string) => {
        updateSettings({ items: settings.items.filter((item) => item.id !== id) });
    };

    const moveItem = (index: number, direction: -1 | 1) => {
        const target = index + direction;
        if (target < 0 || target >= settings.items.length) return;

        const items = [...settings.items];
        [items[index], items[target]] = [items[target], items[index]];
        updateSettings({ items });
    };

    return (
        <>

            {sectionTitle("Questions")}

            {settings.items.map((item, index) => (
                <div
                    key={item.id}
                    style={{
                        border: "1px solid #e2e8f0",
                        borderRadius: 8,
                        padding: 12,
                        marginBottom: 12,
                    }}
                >

                    {fieldRow(
                        "Title",
                        <input
                            type="text"
                            value={item.title}
                            onChange={(e) => updateItem(item.id, { title: e.target.value })}
                            style={inputStyle}
                        />,
                        10
                    )}

                    {fieldRow(
                        "Answer",
                        <textarea
                            value={item.content}
                            onChange={(e) => updateItem(item.id, { content: e.target.value })}
                            rows={3}
                            style={{ ...inputStyle, resize: "vertical", fontFamily: "inherit" }}
                        />,
                        10
                    )}

                    <label style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 13, color: "#475569", cursor: "pointer", marginBottom: 10 }}>
                        <input
                            type="checkbox"
                            checked={item.defaultOpen ?? false}
                            onChange={(e) => updateItem(item.id, { defaultOpen: e.target.checked })}
                        />
                        Open by default
                    </label>

                    <div style={{ display: "flex", gap: 6 }}>
                        <button
                            type="button"
                            onClick={() => moveItem(index, -1)}
                            disabled={index === 0}
                            style={smallBtnStyle}
                        >
                            ↑ Move up
                        </button>
                        <button
                            type="button"
                            onClick={() => moveItem(index, 1)}
                            disabled={index === settings.items.length - 1}
                            style={smallBtnStyle}
                        >
                            ↓ Move down
                        </button>
                        <button
                            type="button"
                            onClick={() => removeItem(item.id)}
                            style={{ ...smallBtnStyle, borderColor: "#fca5a5", color: "#dc2626" }}
                        >
                            Remove
                        </button>
                    </div>

                </div>
            ))}

            <button
                type="button"
                onClick={addItem}
                style={{
                    width: "100%",
                    padding: "10px 12px",
                    border: "1px dashed #94a3b8",
                    borderRadius: 6,
                    backgroundColor: "#f8fafc",
                    cursor: "pointer",
                    fontSize: 13,
                    fontWeight: 600,
                    color: "#334155",
                    fontFamily: "inherit",
                    marginBottom: 4,
                }}
            >
                + Add question
            </button>

            <div style={dividerStyle} />

            {sectionTitle("Behaviour")}

            <label style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 13, color: "#475569", cursor: "pointer", marginBottom: 16 }}>
                <input
                    type="checkbox"
                    checked={settings.allowMultipleOpen ?? false}
                    onChange={(e) => updateSettings({ allowMultipleOpen: e.target.checked })}
                />
                Allow multiple items open at once
            </label>

            {fieldRow(
                "Icon style",
                <select
                    value={settings.iconStyle ?? "plusMinus"}
                    onChange={(e) => updateSettings({ iconStyle: e.target.value as AccordionSettings["iconStyle"] })}
                    style={selectStyle}
                >
                    <option value="plusMinus">+ / −</option>
                    <option value="chevron">︿ / ﹀</option>
                    <option value="arrow">↑ / ↓</option>
                </select>
            )}

            {sectionTitle("Appearance")}

            {colorRow("Title color", settings.titleColor ?? "#0f172a", (v) => updateSettings({ titleColor: v }))}
            {colorRow("Answer text color", settings.contentColor ?? "#64748b", (v) => updateSettings({ contentColor: v }))}
            {colorRow("Item background", settings.backgroundColor ?? "#ffffff", (v) => updateSettings({ backgroundColor: v }))}
            {colorRow("Open item background", settings.activeBackgroundColor ?? "#ffffff", (v) => updateSettings({ activeBackgroundColor: v }))}
            {colorRow("Icon background", settings.iconColor ?? "#0f172a", (v) => updateSettings({ iconColor: v }))}
            {colorRow("Icon symbol color", settings.iconTextColor ?? "#ffffff", (v) => updateSettings({ iconTextColor: v }))}

            {fieldRow(
                "Title font size (px)",
                <input
                    type="number" min={10}
                    value={settings.titleFontSize ?? 16}
                    onChange={(e) => updateSettings({ titleFontSize: Number(e.target.value) })}
                    style={inputStyle}
                />
            )}

            {textEffectsSection(
                settings.titleOutline,
                settings.titleShadow,
                updateTitleOutline,
                updateTitleShadow
            )}

            {fieldRow(
                "Answer font size (px)",
                <input
                    type="number" min={10}
                    value={settings.contentFontSize ?? 14}
                    onChange={(e) => updateSettings({ contentFontSize: Number(e.target.value) })}
                    style={inputStyle}
                />
            )}

            {fieldRow(
                "Row padding (px)",
                <input
                    type="number" min={0}
                    value={settings.padding ?? 20}
                    onChange={(e) => updateSettings({ padding: Number(e.target.value) })}
                    style={inputStyle}
                />
            )}

            {fieldRow(
                "Gap between items (px)",
                <input
                    type="number" min={0}
                    value={settings.itemSpacing ?? 14}
                    onChange={(e) => updateSettings({ itemSpacing: Number(e.target.value) })}
                    style={inputStyle}
                />
            )}

            {fieldRow(
                "Corner radius (px)",
                <input
                    type="number" min={0}
                    value={settings.borderRadius ?? 10}
                    onChange={(e) => updateSettings({ borderRadius: Number(e.target.value) })}
                    style={inputStyle}
                />
            )}

        </>
    );
}

const smallBtnStyle = {
    flex: 1,
    padding: "6px 8px",
    border: "1px solid #cbd5e1",
    borderRadius: 5,
    backgroundColor: "#fff",
    cursor: "pointer",
    fontSize: 11,
    fontFamily: "inherit",
} as const;

export default AccordionPanel;
