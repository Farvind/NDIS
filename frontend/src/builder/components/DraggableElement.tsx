import { useDraggable } from "@dnd-kit/core";

import type { WidgetType } from "../types/builder";

interface DraggableElementProps {
    type: WidgetType;
    label: string;
    // Optional: lets this element act as a plain button too. When
    // provided, clicking (without dragging) adds the widget straight
    // away instead of requiring a drag onto the canvas. The parent
    // DndContext is configured with a small activation distance so a
    // real click never gets mistaken for a zero-pixel drag.
    onClick?: () => void;
}

function DraggableElement({
    type,
    label,
    onClick,
}: DraggableElementProps) {

    const {
        attributes,
        listeners,
        setNodeRef,
        transform,
    } = useDraggable({
        id: `element-${type}`,
        data: {
            type,
        },
    });

    const style = transform
        ? {
            transform:
                `translate3d(${transform.x}px, ${transform.y}px, 0)`,
        }
        : undefined;

    return (
        <div
            ref={setNodeRef}
            style={{ ...style, cursor: onClick ? "pointer" : undefined }}
            {...listeners}
            {...attributes}
            className="builder-element"
            role={onClick ? "button" : undefined}
            tabIndex={onClick ? 0 : undefined}
            title={onClick ? `Click to add ${label}, or drag onto the canvas` : undefined}
            onClick={onClick}
            onKeyDown={(event) => {
                // Keep dnd-kit's own keyboard-drag handling (e.g. Space
                // to pick up) working, and additionally treat Enter as
                // "click to add" for keyboard users.
                listeners?.onKeyDown?.(event);

                if (onClick && event.key === "Enter") {
                    event.preventDefault();
                    onClick();
                }
            }}
        >
            {label}
        </div>
    );
}

export default DraggableElement;