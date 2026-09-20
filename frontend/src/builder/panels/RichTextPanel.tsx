import { useEffect, useRef } from "react";
import type { CSSProperties, MouseEvent } from "react";

import type {
    Widget,
    RichTextContent,
    WidgetAnimation,
} from "../types/builder";

import {
    fieldRow,
    inputStyle,
    sectionTitle,
    animationSection,
    colorRow,
    textEffectsSection,
    FontFamilyField,
} from "./panelHelpers";

interface RichTextPanelProps {
    widget: Widget;
    updateContent: (key: string, value: unknown) => void;
    updateStyle: (key: string, value: unknown) => void;
    updateAnimation: (key: string, value: unknown) => void;
    onPreviewAnimation?: () => void;
}

const toolbarBtnStyle: CSSProperties = {
    minWidth: 34,
    height: 34,
    padding: "0 10px",
    fontSize: 13,
    fontWeight: 600,
    border: "1px solid #cbd5e1",
    borderRadius: 6,
    backgroundColor: "#ffffff",
    color: "#334155",
    cursor: "pointer",
};

export function RichTextPanel({
    widget,
    updateContent,
    updateStyle,
    updateAnimation,
    onPreviewAnimation,
}: RichTextPanelProps) {

    const editorRef = useRef<HTMLDivElement>(null);
    const savedRangeRef = useRef<Range | null>(null);

    const richText: RichTextContent =
        widget.content.richText ?? { html: "" };

    const animation: WidgetAnimation | undefined = widget.styles.animation;

    // Load the widget's saved HTML into the editable area
    // only when switching to a *different* widget — never
    // on every keystroke, or the cursor would jump to the
    // start on every character typed.
    useEffect(() => {
        if (editorRef.current) {
            editorRef.current.innerHTML = richText.html ?? "";
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [widget.id]);

    function updateTextOutline(key: string, value: unknown) {
        updateStyle("textOutline", { ...widget.styles.textOutline, [key]: value });
    }

    function updateTextShadowStyle(key: string, value: unknown) {
        updateStyle("textShadow", { ...widget.styles.textShadow, [key]: value });
    }

    function syncFromEditor() {
        if (editorRef.current) {
            updateContent("richText", { html: editorRef.current.innerHTML });
        }
    }

    function runCommand(command: string, value?: string) {
        editorRef.current?.focus();
        document.execCommand(command, false, value);
        syncFromEditor();
    }

    // Mousedown (not click) with preventDefault keeps the
    // text selection/focus inside the editor when a toolbar
    // button is pressed — otherwise the browser would move
    // focus to the button first and the command would have
    // nothing to apply to.
    // The native <input type="color"> steals focus the moment it's
    // opened, which collapses whatever text was selected in the
    // editor. Saving the Range on every selection change and
    // restoring it right before applying the color keeps "select
    // some words, then pick a color" working like the other
    // formatting buttons.
    function saveSelection() {
        const selection = window.getSelection();

        if (
            selection &&
            selection.rangeCount > 0 &&
            editorRef.current?.contains(selection.anchorNode)
        ) {
            savedRangeRef.current = selection.getRangeAt(0).cloneRange();
        }
    }

    function restoreSelection() {
        const range = savedRangeRef.current;

        if (range && editorRef.current) {
            editorRef.current.focus();

            const selection = window.getSelection();
            selection?.removeAllRanges();
            selection?.addRange(range);
        }
    }

    function applyTextColor(color: string) {
        restoreSelection();
        document.execCommand("foreColor", false, color);
        syncFromEditor();
    }

    function toolbarMouseDown(event: MouseEvent) {
        event.preventDefault();
    }

    return (
        <>
            {sectionTitle("Text Editor")}

            <div
                style={{
                    display: "flex",
                    flexWrap: "wrap",
                    gap: 6,
                    marginBottom: 10,
                }}
            >
                <button
                    type="button"
                    title="Heading"
                    onMouseDown={toolbarMouseDown}
                    onClick={() => runCommand("formatBlock", "<h2>")}
                    style={toolbarBtnStyle}
                >
                    Heading
                </button>

                <button
                    type="button"
                    title="Paragraph"
                    onMouseDown={toolbarMouseDown}
                    onClick={() => runCommand("formatBlock", "<p>")}
                    style={toolbarBtnStyle}
                >
                    Paragraph
                </button>

                <button
                    type="button"
                    title="Bold"
                    onMouseDown={toolbarMouseDown}
                    onClick={() => runCommand("bold")}
                    style={{ ...toolbarBtnStyle, fontWeight: 800 }}
                >
                    B
                </button>

                <button
                    type="button"
                    title="Italic"
                    onMouseDown={toolbarMouseDown}
                    onClick={() => runCommand("italic")}
                    style={{ ...toolbarBtnStyle, fontStyle: "italic" }}
                >
                    I
                </button>

                <button
                    type="button"
                    title="Underline"
                    onMouseDown={toolbarMouseDown}
                    onClick={() => runCommand("underline")}
                    style={{ ...toolbarBtnStyle, textDecoration: "underline" }}
                >
                    U
                </button>

                <button
                    type="button"
                    title="Strikethrough"
                    onMouseDown={toolbarMouseDown}
                    onClick={() => runCommand("strikeThrough")}
                    style={{ ...toolbarBtnStyle, textDecoration: "line-through" }}
                >
                    S
                </button>

                <button
                    type="button"
                    title="Align Left"
                    onMouseDown={toolbarMouseDown}
                    onClick={() => runCommand("justifyLeft")}
                    style={toolbarBtnStyle}
                >
                    ⬅
                </button>

                <button
                    type="button"
                    title="Align Center"
                    onMouseDown={toolbarMouseDown}
                    onClick={() => runCommand("justifyCenter")}
                    style={toolbarBtnStyle}
                >
                    ↔
                </button>

                <button
                    type="button"
                    title="Align Right"
                    onMouseDown={toolbarMouseDown}
                    onClick={() => runCommand("justifyRight")}
                    style={toolbarBtnStyle}
                >
                    ➡
                </button>

                <button
                    type="button"
                    title="Justify"
                    onMouseDown={toolbarMouseDown}
                    onClick={() => runCommand("justifyFull")}
                    style={toolbarBtnStyle}
                >
                    ☰
                </button>

                <label
                    title="Text Color (applies to selected text)"
                    style={{
                        ...toolbarBtnStyle,
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        gap: 6,
                        padding: "0 8px",
                    }}
                >
                    A
                    <input
                        type="color"
                        defaultValue={widget.styles.color ?? "#1e293b"}
                        onMouseDown={saveSelection}
                        onChange={(e) => applyTextColor(e.target.value)}
                        style={{
                            width: 20,
                            height: 20,
                            padding: 0,
                            border: "none",
                            cursor: "pointer",
                        }}
                    />
                </label>

                <button
                    type="button"
                    title="Bullet List"
                    onMouseDown={toolbarMouseDown}
                    onClick={() => runCommand("insertUnorderedList")}
                    style={toolbarBtnStyle}
                >
                    • List
                </button>

                <button
                    type="button"
                    title="Numbered List"
                    onMouseDown={toolbarMouseDown}
                    onClick={() => runCommand("insertOrderedList")}
                    style={toolbarBtnStyle}
                >
                    1. List
                </button>
            </div>

            <div
                ref={editorRef}
                contentEditable
                suppressContentEditableWarning
                onInput={syncFromEditor}
                onBlur={syncFromEditor}
                onMouseUp={saveSelection}
                onKeyUp={saveSelection}
                style={{
                    minHeight: 160,
                    padding: "12px 14px",
                    border: "1px solid #cbd5e1",
                    borderRadius: 6,
                    fontSize: 14,
                    lineHeight: 1.6,
                    fontFamily: widget.styles.fontFamily ?? "Arial",
                    color: widget.styles.color ?? "#1e293b",
                    backgroundColor: "#ffffff",
                    outline: "none",
                }}
            />

            <p style={{ fontSize: 12, color: "#94a3b8", marginTop: 10, marginBottom: 0 }}>
                Select text and use the buttons above to format it. Headings
                and paragraphs can be mixed freely in the same block.
            </p>

            {sectionTitle("Typography")}

            {fieldRow("Font Family",
                <FontFamilyField
                    value={widget.styles.fontFamily ?? "Arial"}
                    onChange={(family) => updateStyle("fontFamily", family)}
                />
            )}

            {fieldRow("Font Size (px)",
                <input
                    type="number"
                    min={8}
                    value={widget.styles.fontSize ?? 16}
                    onChange={(e) => updateStyle("fontSize", Number(e.target.value))}
                    style={inputStyle}
                />
            )}

            {colorRow("Font Color", widget.styles.color ?? "#1e293b", (v) => updateStyle("color", v))}

            <p style={{ fontSize: 12, color: "#94a3b8", marginTop: -6 }}>
                Font family, size, and color set the default for the whole
                block. Use the toolbar's "A" color swatch to color just a
                selected word or line instead.
            </p>

            {textEffectsSection(
                widget.styles.textOutline,
                widget.styles.textShadow,
                updateTextOutline,
                updateTextShadowStyle
            )}

            <p style={{ fontSize: 12, color: "#94a3b8", marginTop: -6 }}>
                Outline and shadow apply to the whole block — they don't
                follow per-word color changes made with the toolbar's "A"
                swatch.
            </p>

            {animationSection(animation, updateAnimation, onPreviewAnimation)}
        </>
    );
}

export default RichTextPanel;
