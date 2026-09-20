import DraggableElement from "../components/DraggableElement";

import type { WidgetType } from "../types/builder";

// All draggable/clickable element types shown in the panel. Kept as
// one list so drag and click-to-add always offer exactly the same
// set of elements — add a new widget type here once and it shows up
// both ways automatically.
const ELEMENT_TYPES: { type: WidgetType; label: string }[] = [
    { type: "heading", label: "Heading" },
    { type: "text", label: "Text" },
    { type: "image", label: "Image" },
    { type: "button", label: "Button" },
    { type: "carousel", label: "Carousel" },
    { type: "overlay-text", label: "Overlay Text/Image" },
    { type: "columns", label: "Columns" },
    { type: "hover-card", label: "Hover Reveal Card" },
    { type: "rich-text", label: "Text Editor" },
    { type: "overlay-canvas", label: "Background + Overlap" },
    { type: "accordion", label: "Accordion / FAQ" },
    { type: "contact-form", label: "Contact Form" },
];

interface ElementsPanelProps {
    onAddSection: () => void;
    onEditHeader: () => void;
    // Same idea as onEditHeader — opens the footer's settings
    // (Facebook button, copyright text, colors) in the properties
    // column instead of a widget's properties.
    onEditFooter: () => void;
    // Click-to-add: drops the widget in a sensible spot (see
    // Builder.tsx's addWidgetAtEnd) without needing to drag it.
    // Every element below stays draggable at the same time — this
    // is purely an additional way to trigger the same insert.
    onAddWidget: (type: WidgetType) => void;
}

function ElementsPanel({
    onAddSection,
    onEditHeader,
    onEditFooter,
    onAddWidget,
}: ElementsPanelProps) {

    return (
        <div>

            <h2>Elements</h2>

            <button onClick={onAddSection}>
                + Section
            </button>

            <button onClick={onEditHeader} style={{ marginLeft: 8 }}>
                ⚙ Site Header
            </button>

            <button onClick={onEditFooter} style={{ marginLeft: 8 }}>
                ⚙ Site Footer
            </button>

            <hr />

            <p style={{ fontSize: 11, color: "#94a3b8", margin: "0 0 8px" }}>
                Click to add, or drag onto the canvas
            </p>

            {ELEMENT_TYPES.map(({ type, label }) => (
                <DraggableElement
                    key={type}
                    type={type}
                    label={label}
                    onClick={() => onAddWidget(type)}
                />
            ))}

        </div>
    );
}

export default ElementsPanel;