import { useState } from "react";

import type {
    DeviceType,
    Widget,
} from "../types/builder";

import {
    PropertySection,
    spacingGrid,
    deviceBar,
    FontFamilyField,
    fieldRow,
    selectStyle,
    inputStyle,
    colorRow,
    textEffectsSection,
    particlesSection,
} from "./panelHelpers";

import CarouselPanel from "./CarouselPanel";
import OverlayTextPanel from "./OverlayTextPanel";
import ColumnsPanel from "./ColumnsPanel";
import HoverCardPanel from "./HoverCardPanel";
import RichTextPanel from "./RichTextPanel";
import OverlayCanvasPanel from "./OverlayCanvasPanel";
import AccordionPanel from "./AccordionPanel";
import ContactFormPanel from "./ContactFormPanel";


const widgetTypeLabels: Record<string, string> = {
    "overlay-text": "Overlay Text/Image",
    "hover-card": "Hover Reveal Card",
    "rich-text": "Text Editor",
    "overlay-canvas": "Background + Overlap",
    "accordion": "Accordion / FAQ",
    "contact-form": "Contact Form",
};

function getWidgetTypeLabel(type: string): string {
    return widgetTypeLabels[type] ?? type;
}


interface PropertiesPanelProps {
    widget?: Widget | null;

    onUpdateWidget?: (
        widgetId: string,
        updates: Partial<Widget>
    ) => void;

    onPreviewAnimation?: () => void;
}


function PropertiesPanel({
    widget,
    onUpdateWidget,
    onPreviewAnimation,
}: PropertiesPanelProps) {

    const [device, setDevice] =
        useState<DeviceType>("desktop");


    // =================================================
    // SAFETY CHECK
    // =================================================

    if (!widget) {
        return (
            <div
                style={{
                    height: "100%",
                    padding: "20px",
                    boxSizing: "border-box",
                    fontFamily: "Arial, sans-serif",
                }}
            >
                <h2
                    style={{
                        marginTop: 0,
                    }}
                >
                    Properties
                </h2>

                <p
                    style={{
                        color: "#64748b",
                        fontSize: "14px",
                    }}
                >
                    Select a widget from the canvas
                    to edit its properties.
                </p>
            </div>
        );
    }


    if (!onUpdateWidget) {
        return (
            <div
                style={{
                    padding: "20px",
                }}
            >
                <h2>
                    Properties
                </h2>

                <p
                    style={{
                        color: "#dc2626",
                    }}
                >
                    Properties panel update handler
                    is missing.
                </p>
            </div>
        );
    }


    // =================================================
    // BASIC UPDATE
    // =================================================

    const updateWidget = (
        updates: Partial<Widget>
    ) => {
        onUpdateWidget(
            widget.id,
            updates
        );
    };


    // =================================================
    // UPDATE CONTENT (generic — used by carousel /
    // overlay-text panels which own nested objects)
    // =================================================

    const updateContent = (
        key: string,
        value: unknown
    ) => {

        updateWidget({
            content: {
                ...widget.content,
                [key]: value,
            },
        });
    };


    // =================================================
    // UPDATE ANIMATION (early copy — carousel /
    // overlay-text branch below returns before the
    // later definition of this function is reached)
    // =================================================

    const updateAnimationEarly = (
        key: string,
        value: unknown
    ) => {

        updateWidget({
            styles: {
                ...widget.styles,
                animation: {
                    ...widget.styles.animation,
                    [key]: value,
                },
            },
        });
    };


    // =================================================
    // UPDATE STYLE (early copy — same reasoning as
    // updateAnimationEarly above: the carousel/overlay-text/
    // rich-text/etc. branch returns before the later
    // `updateStyle` definition is reached, but RichTextPanel
    // needs to write widget.styles.fontFamily / fontSize
    // directly, not through updateContent.)
    // =================================================

    const updateStyleEarly = (
        key: string,
        value: unknown
    ) => {

        updateWidget({
            styles: {
                ...widget.styles,
                [key]: value,
            },
        });
    };


    // =================================================
    // UPDATE RESPONSIVE STYLE / GET RESPONSIVE STYLE
    // (early copies — moved above the carousel/overlay-text/
    // etc. branch so the shared Spacing + Font Family
    // sections below, which render inside THAT branch too,
    // can read/write per-device values just like the generic
    // branch further down does.)
    // =================================================

    const updateResponsiveStyle = (
        key: string,
        value: unknown
    ) => {

        const currentResponsive =
            widget.styles.responsive ?? {};


        const currentDeviceValues =
            currentResponsive[
                key as keyof typeof currentResponsive
            ] ?? {};


        updateWidget({

            styles: {

                ...widget.styles,

                responsive: {

                    ...currentResponsive,

                    [key]: {

                        ...currentDeviceValues,

                        [device]: value,
                    },
                },
            },
        });
    };

    const getResponsiveValue = (
        key: string,
        fallback: unknown
    ): unknown => {

        const responsive =
            widget.styles.responsive;


        if (!responsive) {
            return fallback;
        }


        const property =
            responsive[
                key as keyof typeof responsive
            ];


        if (!property) {
            return fallback;
        }


        const deviceValue =
            (property as Record<string, unknown>)[device];


        if (
            deviceValue !== undefined
        ) {
            return deviceValue;
        }


        // Same cascade WidgetRenderer uses when actually rendering:
        // a tablet-only override still shows (and applies) on mobile
        // if no mobile-specific value was set, instead of silently
        // jumping straight to desktop.
        if (
            device === "mobile" &&
            (property as Record<string, unknown>).tablet !== undefined
        ) {
            return (property as Record<string, unknown>).tablet;
        }


        if (
            (property as Record<string, unknown>).desktop !== undefined
        ) {
            return (property as Record<string, unknown>).desktop;
        }


        return fallback;
    };


    // =================================================
    // SPACING (padding / margin, per side, per device)
    // Shared by both the generic branch and the carousel/
    // overlay-text/etc. branch below, so every widget type
    // — including ones nested inside an Overlay Canvas or a
    // Columns widget — gets the same four-side, per-device
    // padding and margin controls instead of a single
    // all-sides number.
    // =================================================

    const getSpacingSideValue = (
        prefix: "padding" | "margin",
        side: "Top" | "Bottom" | "Left" | "Right"
    ): number => {

        const sideKey = `${prefix}${side}`;

        const sideResponsiveValue =
            getResponsiveValue(sideKey, undefined);

        if (sideResponsiveValue !== undefined) {
            return Number(sideResponsiveValue);
        }

        const sideBaseValue =
            (widget.styles as Record<string, unknown>)[sideKey];

        if (sideBaseValue !== undefined) {
            return Number(sideBaseValue);
        }

        // Fall back to the uniform (all-sides) value, which itself
        // cascades responsive -> base, same as the padding/margin
        // shorthand fields already did before per-side support.
        return Number(
            getResponsiveValue(
                prefix,
                (widget.styles as Record<string, unknown>)[prefix] ?? 0
            )
        );
    };

    const spacingSection = (
        <>
            {spacingGrid(
                `Padding (${device})`,
                "padding",
                {
                    paddingTop: getSpacingSideValue("padding", "Top"),
                    paddingBottom: getSpacingSideValue("padding", "Bottom"),
                    paddingLeft: getSpacingSideValue("padding", "Left"),
                    paddingRight: getSpacingSideValue("padding", "Right"),
                },
                (key, value) => updateResponsiveStyle(key, value)
            )}

            {spacingGrid(
                `Margin (${device})`,
                "margin",
                {
                    marginTop: getSpacingSideValue("margin", "Top"),
                    marginBottom: getSpacingSideValue("margin", "Bottom"),
                    marginLeft: getSpacingSideValue("margin", "Left"),
                    marginRight: getSpacingSideValue("margin", "Right"),
                },
                (key, value) => updateResponsiveStyle(key, value)
            )}
        </>
    );


    // =================================================
    // FONT FAMILY (Google Fonts + web-safe)
    // Shared the same way spacingSection is — available to
    // every widget type, not just heading/text/button.
    // =================================================

    const fontFamilySection = (
        <PropertySection title="Font Family" icon="🔤">
            <FontFamilyField
                value={widget.styles.fontFamily ?? "Arial"}
                onChange={(family) => updateStyleEarly("fontFamily", family)}
            />
        </PropertySection>
    );


    // =================================================
    // POSITION ON BACKGROUND
    // Only present when this widget is itself a child
    // living inside an overlay-canvas's freeform area —
    // any widget type can end up there, so this section
    // is shared by both branches below rather than tied
    // to one widget type.
    // =================================================

    const overlayPosition = widget.styles.overlayPosition;

    // Desktop/base values, with the same defaults the fields have
    // always used. height is deliberately NOT defaulted to a number
    // here — unlike x/y/width, "unset" has a real meaning for height
    // (the widget keeps its natural content height), so it stays
    // undefined until the person explicitly sets one. It still has to
    // be carried in this object though: updateOverlayPosition below
    // rebuilds the whole overlayPosition from overlayBase on every
    // edit, so leaving height out here would silently erase it the
    // next time X/Y/Width/zIndex gets changed.
    const overlayBase = {
        x: overlayPosition?.x ?? 10,
        y: overlayPosition?.y ?? 10,
        width: overlayPosition?.width ?? 40,
        height: overlayPosition?.height,
        zIndex: overlayPosition?.zIndex ?? 1,
    };

    // The value shown/edited for the CURRENTLY SELECTED device.
    // Desktop edits overlayBase directly. Tablet/mobile edit (and
    // read from) their own override bucket, cascading mobile ->
    // tablet -> desktop when a bucket has no override yet — the
    // same fallback used for column widths elsewhere in the
    // builder — so a widget positioned once on desktop still shows
    // sensibly on tablet/mobile until it's explicitly repositioned.
    const getOverlayFieldValue = (
        key: "x" | "y" | "width"
    ): number => {

        if (device === "desktop") {
            return overlayBase[key];
        }

        const tabletOverride = overlayPosition?.responsive?.tablet?.[key];
        const mobileOverride = overlayPosition?.responsive?.mobile?.[key];

        if (device === "tablet") {
            return tabletOverride ?? overlayBase[key];
        }

        return mobileOverride ?? tabletOverride ?? overlayBase[key];
    };

    const isOverlayFieldOverridden = (
        key: "x" | "y" | "width"
    ): boolean => {

        if (device === "desktop") {
            return false;
        }

        return overlayPosition?.responsive?.[device]?.[key] !== undefined;
    };

    const updateOverlayPosition = (
        key: "x" | "y" | "width" | "zIndex",
        value: number
    ) => {

        // z-index isn't a per-device concept — a widget's stacking
        // order among its siblings doesn't change with screen size —
        // so it always writes to the base value regardless of the
        // device tab currently selected.
        if (device === "desktop" || key === "zIndex") {
            updateWidget({
                styles: {
                    ...widget.styles,
                    overlayPosition: {
                        ...overlayBase,
                        responsive: overlayPosition?.responsive,
                        [key]: value,
                    },
                },
            });
            return;
        }

        const currentResponsive = overlayPosition?.responsive ?? {};
        const currentBucket = currentResponsive[device] ?? {};

        updateWidget({
            styles: {
                ...widget.styles,
                overlayPosition: {
                    ...overlayBase,
                    responsive: {
                        ...currentResponsive,
                        [device]: {
                            ...currentBucket,
                            [key]: value,
                        },
                    },
                },
            },
        });
    };

    const clearOverlayFieldOverride = (
        key: "x" | "y" | "width"
    ) => {

        if (device === "desktop") {
            return;
        }

        const currentResponsive = overlayPosition?.responsive ?? {};
        const currentBucket = { ...(currentResponsive[device] ?? {}) };
        delete currentBucket[key];

        updateWidget({
            styles: {
                ...widget.styles,
                overlayPosition: {
                    ...overlayBase,
                    responsive: {
                        ...currentResponsive,
                        [device]: currentBucket,
                    },
                },
            },
        });
    };

    // Height gets its own small set of helpers rather than joining the
    // x/y/width loop above: "" (empty/unset) is a real, meaningful
    // state here — auto/content-sized — not just a display fallback,
    // so it needs its own "clear to auto" action distinct from
    // "reset this device back to the desktop value".
    const getOverlayHeightValue = (): number | "" => {

        if (device === "desktop") {
            return overlayBase.height ?? "";
        }

        const tabletOverride = overlayPosition?.responsive?.tablet?.height;
        const mobileOverride = overlayPosition?.responsive?.mobile?.height;

        if (device === "tablet") {
            return tabletOverride ?? overlayBase.height ?? "";
        }

        return mobileOverride ?? tabletOverride ?? overlayBase.height ?? "";
    };

    const isOverlayHeightOverridden = (): boolean => {

        if (device === "desktop") {
            return false;
        }

        return overlayPosition?.responsive?.[device]?.height !== undefined;
    };

    // value === null clears it back to auto (at the current device
    // level); a number sets a fixed height (% of the canvas).
    const updateOverlayHeight = (value: number | null) => {

        if (device === "desktop") {
            updateWidget({
                styles: {
                    ...widget.styles,
                    overlayPosition: {
                        ...overlayBase,
                        responsive: overlayPosition?.responsive,
                        height: value ?? undefined,
                    },
                },
            });
            return;
        }

        const currentResponsive = overlayPosition?.responsive ?? {};
        const currentBucket = { ...(currentResponsive[device] ?? {}) };

        if (value === null) {
            delete currentBucket.height;
        } else {
            currentBucket.height = value;
        }

        updateWidget({
            styles: {
                ...widget.styles,
                overlayPosition: {
                    ...overlayBase,
                    responsive: {
                        ...currentResponsive,
                        [device]: currentBucket,
                    },
                },
            },
        });
    };

    const overlayPositionSection = overlayPosition && (
        <PropertySection title="Position on background" icon="📍" defaultOpen>

            {device !== "desktop" && (
                <p style={{ margin: "0 0 10px 0", fontSize: 12, color: "#64748b" }}>
                    Editing the {device} position — falls back to the desktop
                    position for any field left untouched.
                </p>
            )}

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px" }}>

                {([
                    ["X (%)", "x"],
                    ["Y (%)", "y"],
                    ["Width (%)", "width"],
                ] as const).map(([label, key]) => (
                    <div key={key}>
                        <label
                            style={{
                                display: "flex",
                                alignItems: "center",
                                justifyContent: "space-between",
                                gap: "6px",
                                marginBottom: "5px",
                                fontSize: "12px",
                                fontWeight: 600,
                                color: "#475569",
                            }}
                        >
                            <span>{label}{device !== "desktop" ? ` (${device})` : ""}</span>

                            {isOverlayFieldOverridden(key) && (
                                <button
                                    type="button"
                                    onClick={() => clearOverlayFieldOverride(key)}
                                    title={`Reset to desktop ${label}`}
                                    style={{
                                        border: "none",
                                        background: "none",
                                        color: "#2563eb",
                                        fontSize: "11px",
                                        cursor: "pointer",
                                        padding: 0,
                                    }}
                                >
                                    Reset
                                </button>
                            )}
                        </label>

                        <input
                            type="number"
                            min={key === "width" ? 5 : 0}
                            max={100}
                            value={getOverlayFieldValue(key)}
                            onChange={(event) =>
                                updateOverlayPosition(key, Number(event.target.value))
                            }
                            style={{
                                width: "100%",
                                padding: "8px 10px",
                                boxSizing: "border-box",
                                border: "1px solid #cbd5e1",
                                borderRadius: "6px",
                                fontSize: "13px",
                            }}
                        />
                    </div>
                ))}

                <div>
                    <label
                        style={{
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "space-between",
                            gap: "6px",
                            marginBottom: "5px",
                            fontSize: "12px",
                            fontWeight: 600,
                            color: "#475569",
                        }}
                    >
                        <span>Height (%){device !== "desktop" ? ` (${device})` : ""}</span>

                        {isOverlayHeightOverridden() && (
                            <button
                                type="button"
                                onClick={() => updateOverlayHeight(null)}
                                title="Reset to desktop height"
                                style={{
                                    border: "none",
                                    background: "none",
                                    color: "#2563eb",
                                    fontSize: "11px",
                                    cursor: "pointer",
                                    padding: 0,
                                }}
                            >
                                Reset
                            </button>
                        )}
                    </label>

                    <input
                        type="number"
                        min={5}
                        max={100}
                        placeholder="Auto"
                        value={getOverlayHeightValue()}
                        onChange={(event) =>
                            updateOverlayHeight(
                                event.target.value === "" ? null : Number(event.target.value)
                            )
                        }
                        style={{
                            width: "100%",
                            padding: "8px 10px",
                            boxSizing: "border-box",
                            border: "1px solid #cbd5e1",
                            borderRadius: "6px",
                            fontSize: "13px",
                        }}
                    />

                    {device === "desktop" && getOverlayHeightValue() !== "" && (
                        <button
                            type="button"
                            onClick={() => updateOverlayHeight(null)}
                            style={{
                                border: "none",
                                background: "none",
                                color: "#64748b",
                                fontSize: "11px",
                                cursor: "pointer",
                                padding: "4px 0 0",
                                textDecoration: "underline",
                            }}
                        >
                            Clear (use auto height)
                        </button>
                    )}
                </div>

                <div>
                    <label
                        style={{
                            display: "block",
                            marginBottom: "5px",
                            fontSize: "12px",
                            fontWeight: 600,
                            color: "#475569",
                        }}
                    >
                        Layer (z-index)
                    </label>

                    <input
                        type="number"
                        min={0}
                        value={overlayBase.zIndex}
                        onChange={(event) =>
                            updateOverlayPosition("zIndex", Number(event.target.value))
                        }
                        style={{
                            width: "100%",
                            padding: "8px 10px",
                            boxSizing: "border-box",
                            border: "1px solid #cbd5e1",
                            borderRadius: "6px",
                            fontSize: "13px",
                        }}
                    />
                </div>

            </div>

            <p style={{ margin: "10px 0 0", fontSize: 11, color: "#94a3b8" }}>
                Leave Height blank for it to size itself to its content —
                set a number to force a fixed height instead.
            </p>
        </PropertySection>
    );


    // =================================================
    // CAROUSEL / OVERLAY-TEXT: dedicated panels
    // These widget types don't use the generic
    // text/font/padding fields below, so they get
    // their own self-contained properties UI.
    // =================================================

    if (widget.type === "carousel" || widget.type === "overlay-text" || widget.type === "columns" || widget.type === "hover-card" || widget.type === "rich-text" || widget.type === "overlay-canvas" || widget.type === "accordion" || widget.type === "contact-form") {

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
                        marginBottom: "20px",
                        fontSize: "20px",
                        color: "#0f172a",
                    }}
                >
                    Properties
                </h2>

                <div
                    style={{
                        marginBottom: "20px",
                        padding: "10px 12px",
                        borderRadius: "6px",
                        backgroundColor: "#f1f5f9",
                        border: "1px solid #e2e8f0",
                        fontSize: "14px",
                        color: "#334155",
                        textTransform: "capitalize",
                    }}
                >
                    {getWidgetTypeLabel(widget.type)}
                </div>

                {deviceBar(device, setDevice)}

                {overlayPositionSection}

                <PropertySection title="Spacing" icon="↕">
                    {spacingSection}
                </PropertySection>

                {fontFamilySection}

                {widget.type === "carousel" && (
                    <PropertySection title="Carousel" icon="🎠" defaultOpen>
                        <CarouselPanel
                            widget={widget}
                            updateContent={updateContent}
                            updateAnimation={updateAnimationEarly}
                            onPreviewAnimation={onPreviewAnimation}
                        />
                    </PropertySection>
                )}

                {widget.type === "overlay-text" && (
                    <PropertySection title="Overlay Text/Image" icon="🖼" defaultOpen>
                        <OverlayTextPanel
                            widget={widget}
                            updateContent={updateContent}
                            updateAnimation={updateAnimationEarly}
                            onPreviewAnimation={onPreviewAnimation}
                        />
                    </PropertySection>
                )}

                {widget.type === "columns" && (
                    <PropertySection title="Columns" icon="▥" defaultOpen>
                        <ColumnsPanel
                            widget={widget}
                            updateContent={updateContent}
                            updateAnimation={updateAnimationEarly}
                            onPreviewAnimation={onPreviewAnimation}
                        />
                    </PropertySection>
                )}

                {widget.type === "hover-card" && (
                    <PropertySection title="Hover Reveal Card" icon="🎴" defaultOpen>
                        <HoverCardPanel
                            widget={widget}
                            updateContent={updateContent}
                            updateAnimation={updateAnimationEarly}
                            onPreviewAnimation={onPreviewAnimation}
                        />
                    </PropertySection>
                )}

                {widget.type === "rich-text" && (
                    <PropertySection title="Text Editor" icon="📝" defaultOpen>
                        <RichTextPanel
                            widget={widget}
                            updateContent={updateContent}
                            updateStyle={updateStyleEarly}
                            updateAnimation={updateAnimationEarly}
                            onPreviewAnimation={onPreviewAnimation}
                        />
                    </PropertySection>
                )}

                {widget.type === "overlay-canvas" && (
                    <PropertySection title="Background + Overlap" icon="🌆" defaultOpen>
                        <OverlayCanvasPanel
                            widget={widget}
                            updateContent={updateContent}
                            updateAnimation={updateAnimationEarly}
                            onPreviewAnimation={onPreviewAnimation}
                        />
                    </PropertySection>
                )}

                {widget.type === "accordion" && (
                    <PropertySection title="Accordion / FAQ" icon="❓" defaultOpen>
                        <AccordionPanel
                            widget={widget}
                            updateContent={updateContent}
                            updateAnimation={updateAnimationEarly}
                            onPreviewAnimation={onPreviewAnimation}
                        />
                    </PropertySection>
                )}

                {widget.type === "contact-form" && (
                    <PropertySection title="Contact Form" icon="✉" defaultOpen>
                        <ContactFormPanel
                            widget={widget}
                            updateContent={updateContent}
                            updateAnimation={updateAnimationEarly}
                            onPreviewAnimation={onPreviewAnimation}
                        />
                    </PropertySection>
                )}

                <div
                    style={{
                        marginTop: "30px",
                        paddingTop: "15px",
                        borderTop: "1px solid #e2e8f0",
                    }}
                >
                    <div
                        style={{
                            marginBottom: "5px",
                            fontSize: "12px",
                            fontWeight: 600,
                            color: "#94a3b8",
                        }}
                    >
                        Widget ID
                    </div>

                    <div
                        style={{
                            fontSize: "11px",
                            color: "#94a3b8",
                            wordBreak: "break-all",
                        }}
                    >
                        {widget.id}
                    </div>
                </div>

            </div>
        );
    }


    // =================================================
    // UPDATE TEXT
    // =================================================

    const updateText = (
        text: string
    ) => {

        updateWidget({
            content: {
                ...widget.content,
                text,
            },
        });
    };


    // =================================================
    // UPDATE BASIC STYLE
    // =================================================

    const updateStyle = (
        key: string,
        value: unknown
    ) => {

        updateWidget({
            styles: {
                ...widget.styles,
                [key]: value,
            },
        });
    };



    // =================================================
    // UPDATE ANIMATION
    // =================================================

    const updateAnimation = (
        key: string,
        value: unknown
    ) => {

        updateWidget({

            styles: {

                ...widget.styles,

                animation: {

                    ...widget.styles.animation,

                    [key]: value,
                },
            },
        });
    };


    // =================================================
    // UPDATE PARTICLES (floating particle layer directly
    // on a widget, e.g. the Image widget — separate from
    // the BackgroundSettings.particles used by widgets
    // that have their own background, like Overlay Canvas)
    // =================================================

    const updateParticles = (
        key: string,
        value: unknown
    ) => {

        updateWidget({
            styles: {
                ...widget.styles,
                particles: {
                    ...widget.styles.particles,
                    [key]: value,
                },
            },
        });
    };


    // =================================================
    // UPDATE BUTTON EFFECT (shape / hover / click)
    // =================================================

    const updateButtonEffect = (
        key: string,
        value: unknown
    ) => {

        updateWidget({

            styles: {

                ...widget.styles,

                buttonEffects: {

                    ...widget.styles.buttonEffects,

                    [key]: value,
                },
            },
        });
    };


    // =================================================
    // UPDATE TEXT OUTLINE / TEXT SHADOW
    // =================================================

    const updateTextOutline = (
        key: string,
        value: unknown
    ) => {

        updateWidget({
            styles: {
                ...widget.styles,
                textOutline: {
                    ...widget.styles.textOutline,
                    [key]: value,
                },
            },
        });
    };

    const updateTextShadowStyle = (
        key: string,
        value: unknown
    ) => {

        updateWidget({
            styles: {
                ...widget.styles,
                textShadow: {
                    ...widget.styles.textShadow,
                    [key]: value,
                },
            },
        });
    };


    // =================================================
    // IMAGE URL
    // =================================================

    const updateImageSource = (
        src: string
    ) => {

        updateWidget({

            content: {

                ...widget.content,

                src,
            },
        });
    };


    // =================================================
    // IMAGE ALT
    // =================================================

    const updateImageAlt = (
        alt: string
    ) => {

        updateWidget({

            content: {

                ...widget.content,

                alt,
            },
        });
    };


    // =================================================
    // CURRENT FONT SIZE
    // =================================================

    const currentFontSize =
        Number(
            getResponsiveValue(
                "fontSize",
                widget.styles.fontSize ?? 16
            )
        );


    // =================================================
    // CURRENT ALIGNMENT
    // =================================================

    const currentAlignment =
        String(
            getResponsiveValue(
                "textAlign",
                widget.styles.textAlign ?? "left"
            )
        );


    // =================================================
    // RENDER
    // =================================================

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

            {/* =========================================
                HEADER
            ========================================= */}

            <h2
                style={{
                    marginTop: 0,
                    marginBottom: "20px",
                    fontSize: "20px",
                    color: "#0f172a",
                }}
            >
                Properties
            </h2>


            {/* =========================================
                WIDGET TYPE
            ========================================= */}

            <div
                style={{
                    marginBottom: "20px",
                }}
            >

                <label
                    style={{
                        display: "block",
                        marginBottom: "7px",
                        fontSize: "13px",
                        fontWeight: 600,
                        color: "#475569",
                    }}
                >
                    Widget Type
                </label>


                <div
                    style={{
                        padding: "10px 12px",
                        borderRadius: "6px",
                        backgroundColor: "#f1f5f9",
                        border: "1px solid #e2e8f0",
                        fontSize: "14px",
                        color: "#334155",
                        textTransform: "capitalize",
                    }}
                >
                    {getWidgetTypeLabel(widget.type)}
                </div>

            </div>

            {overlayPositionSection}


            {/* =========================================
                RESPONSIVE CONTROLS
            ========================================= */}

            <div
                style={{
                    marginBottom: "25px",
                }}
            >

                <label
                    style={{
                        display: "block",
                        marginBottom: "8px",
                        fontSize: "13px",
                        fontWeight: 600,
                        color: "#475569",
                    }}
                >
                    Responsive Device
                </label>


                <div
                    style={{
                        display: "grid",
                        gridTemplateColumns:
                            "repeat(3, 1fr)",
                        gap: "5px",
                    }}
                >

                    {(
                        [
                            "desktop",
                            "tablet",
                            "mobile",
                        ] as DeviceType[]
                    ).map((item) => (

                        <button
                            key={item}
                            type="button"

                            onClick={() =>
                                setDevice(item)
                            }

                            style={{
                                padding: "9px 5px",

                                border:
                                    device === item
                                        ? "2px solid #2563eb"
                                        : "1px solid #cbd5e1",

                                backgroundColor:
                                    device === item
                                        ? "#eff6ff"
                                        : "#ffffff",

                                borderRadius: "5px",

                                cursor: "pointer",

                                fontSize: "12px",

                                textTransform:
                                    "capitalize",
                            }}
                        >
                            {item}
                        </button>

                    ))}

                </div>

            </div>


            {/* =========================================
                CONTENT (dropdown section)
            ========================================= */}

            {(
                widget.type === "heading" ||
                widget.type === "text" ||
                widget.type === "button"
            ) && (

            <PropertySection title="Content" icon="✏" defaultOpen>

                <div>

                    <label
                        style={{
                            display: "block",
                            marginBottom: "7px",
                            fontSize: "13px",
                            fontWeight: 600,
                            color: "#475569",
                        }}
                    >
                        {widget.type === "heading"
                            ? "Heading Text"
                            : widget.type === "button"
                            ? "Button Text"
                            : "Text"}
                    </label>


                    <input
                        type="text"

                        value={
                            widget.content.text ?? ""
                        }

                        onChange={(event) =>
                            updateText(
                                event.target.value
                            )
                        }

                        style={{
                            width: "100%",
                            padding: "10px 12px",
                            boxSizing:
                                "border-box",
                            border:
                                "1px solid #cbd5e1",
                            borderRadius: "6px",
                            fontSize: "14px",
                        }}
                    />

                </div>
            </PropertySection>
            )}


            {/* =========================================
                TYPOGRAPHY (dropdown section)
            ========================================= */}

            <PropertySection title="Typography" icon="🔤" defaultOpen>

            <div
                style={{
                    marginBottom: "20px",
                }}
            >

                <label
                    style={{
                        display: "block",
                        marginBottom: "7px",
                        fontSize: "13px",
                        fontWeight: 600,
                        color: "#475569",
                    }}
                >
                    Font Size ({device})
                </label>


                <div
                    style={{
                        display: "flex",
                        alignItems: "center",
                        gap: "8px",
                    }}
                >

                    <input
                        type="number"

                        min="1"

                        value={
                            currentFontSize
                        }

                        onChange={(event) =>
                            updateResponsiveStyle(
                                "fontSize",
                                Number(
                                    event.target.value
                                )
                            )
                        }

                        style={{
                            flex: 1,
                            padding: "10px 12px",
                            boxSizing:
                                "border-box",
                            border:
                                "1px solid #cbd5e1",
                            borderRadius: "6px",
                        }}
                    />

                    <span
                        style={{
                            color: "#64748b",
                            fontSize: "13px",
                        }}
                    >
                        px
                    </span>

                </div>

            </div>


            {/* =========================================
                FONT FAMILY
            ========================================= */}

            {(
                widget.type === "heading" ||
                widget.type === "text" ||
                widget.type === "button"
            ) && fontFamilySection}


            {/* =========================================
                TEXT COLOR
            ========================================= */}

            <div
                style={{
                    marginBottom: "20px",
                }}
            >

                <label
                    style={{
                        display: "block",
                        marginBottom: "7px",
                        fontSize: "13px",
                        fontWeight: 600,
                        color: "#475569",
                    }}
                >
                    Text Color
                </label>


                <div
                    style={{
                        display: "flex",
                        alignItems: "center",
                        gap: "10px",
                    }}
                >

                    <input
                        type="color"

                        value={
                            widget.styles.color
                            ?? "#222222"
                        }

                        onChange={(event) =>
                            updateStyle(
                                "color",
                                event.target.value
                            )
                        }

                        style={{
                            width: "50px",
                            height: "40px",
                            padding: "2px",
                            border:
                                "1px solid #cbd5e1",
                            borderRadius: "6px",
                            cursor: "pointer",
                        }}
                    />


                    <span
                        style={{
                            fontSize: "13px",
                            color: "#64748b",
                        }}
                    >
                        {
                            widget.styles.color
                            ?? "#222222"
                        }
                    </span>

                </div>

            </div>

            </PropertySection>


            {/* =========================================
                TEXT EFFECTS (outline + shadow, color or
                gradient) — only meaningful for widgets that
                render user-authored text.
            ========================================= */}

            {(
                widget.type === "heading" ||
                widget.type === "text" ||
                widget.type === "button"
            ) && (
                <PropertySection title="Text Effects" icon="🎨">
                    {textEffectsSection(
                        widget.styles.textOutline,
                        widget.styles.textShadow,
                        updateTextOutline,
                        updateTextShadowStyle
                    )}
                </PropertySection>
            )}


            {/* =========================================
                ALIGNMENT (dropdown section)
            ========================================= */}

            <PropertySection title="Alignment" icon="↔">

            <div
                style={{
                    marginBottom: "20px",
                }}
            >

                <label
                    style={{
                        display: "block",
                        marginBottom: "7px",
                        fontSize: "13px",
                        fontWeight: 600,
                        color: "#475569",
                    }}
                >
                    Alignment ({device})
                </label>


                <div
                    style={{
                        display: "flex",
                        gap: "5px",
                    }}
                >

                    {(
                        [
                            "left",
                            "center",
                            "right",
                        ] as const
                    ).map((align) => (

                        <button
                            key={align}
                            type="button"

                            onClick={() =>
                                updateResponsiveStyle(
                                    "textAlign",
                                    align
                                )
                            }

                            style={{
                                flex: 1,
                                padding: "9px 5px",
                                border:
                                    currentAlignment === align
                                        ? "2px solid #2563eb"
                                        : "1px solid #cbd5e1",
                                backgroundColor:
                                    currentAlignment === align
                                        ? "#eff6ff"
                                        : "#ffffff",
                                borderRadius: "5px",
                                cursor: "pointer",
                                fontSize: "12px",
                                textTransform:
                                    "capitalize",
                            }}
                        >
                            {align}
                        </button>

                    ))}

                </div>

            </div>

            </PropertySection>


            {/* =========================================
                BUTTON STYLE (dropdown section) — shape
                preset plus hover/click interaction, only
                relevant to the "button" widget.
            ========================================= */}

            {widget.type === "button" && (

            <PropertySection title="Button Style" icon="🔘">

                {fieldRow(
                    "Shape",
                    <div
                        style={{
                            display: "grid",
                            gridTemplateColumns: "repeat(4, 1fr)",
                            gap: 5,
                        }}
                    >
                        {(
                            [
                                { id: "rounded", label: "Rounded" },
                                { id: "pill", label: "Pill" },
                                { id: "square", label: "Square" },
                                { id: "circle", label: "Circle" },
                            ] as const
                        ).map((option) => {

                            const currentShape =
                                widget.styles.buttonEffects?.shape
                                ?? "rounded";

                            const active =
                                currentShape === option.id;

                            return (
                                <button
                                    key={option.id}
                                    type="button"
                                    onClick={() =>
                                        updateButtonEffect(
                                            "shape",
                                            option.id
                                        )
                                    }
                                    style={{
                                        padding: "8px 2px",
                                        border: active
                                            ? "2px solid #2563eb"
                                            : "1px solid #cbd5e1",
                                        backgroundColor: active
                                            ? "#eff6ff"
                                            : "#ffffff",
                                        borderRadius: 5,
                                        cursor: "pointer",
                                        fontSize: 11,
                                        fontFamily: "inherit",
                                    }}
                                >
                                    {option.label}
                                </button>
                            );
                        })}
                    </div>
                )}

                {(widget.styles.buttonEffects?.shape ?? "rounded") === "rounded" && (
                    fieldRow(
                        "Corner Radius (px)",
                        <input
                            type="number"
                            min={0}
                            value={widget.styles.borderRadius ?? 6}
                            onChange={(event) =>
                                updateStyle(
                                    "borderRadius",
                                    Number(event.target.value)
                                )
                            }
                            style={inputStyle}
                        />
                    )
                )}

                {widget.styles.buttonEffects?.shape === "circle" && (
                    fieldRow(
                        "Circle Size (px)",
                        <input
                            type="number"
                            min={20}
                            value={widget.styles.buttonEffects?.circleSize ?? 56}
                            onChange={(event) =>
                                updateButtonEffect(
                                    "circleSize",
                                    Number(event.target.value)
                                )
                            }
                            style={inputStyle}
                        />
                    )
                )}

                {fieldRow(
                    "Hover Animation",
                    <select
                        value={widget.styles.buttonEffects?.hoverEffect ?? "none"}
                        onChange={(event) =>
                            updateButtonEffect(
                                "hoverEffect",
                                event.target.value
                            )
                        }
                        style={selectStyle}
                    >
                        <option value="none">None</option>
                        <option value="lift">Lift</option>
                        <option value="scale">Scale Up</option>
                        <option value="darken">Darken</option>
                        <option value="lighten">Lighten</option>
                        <option value="shadow">Shadow Grow</option>
                        <option value="glow">Glow</option>
                    </select>
                )}

                {colorRow(
                    "Hover Background",
                    widget.styles.buttonEffects?.hoverColor
                        ?? widget.styles.backgroundColor
                        ?? "#222222",
                    (value) =>
                        updateButtonEffect("hoverColor", value)
                )}

                {colorRow(
                    "Hover Text Color",
                    widget.styles.buttonEffects?.hoverTextColor
                        ?? widget.styles.color
                        ?? "#ffffff",
                    (value) =>
                        updateButtonEffect("hoverTextColor", value)
                )}

                {fieldRow(
                    "Click Animation",
                    <select
                        value={widget.styles.buttonEffects?.clickEffect ?? "none"}
                        onChange={(event) =>
                            updateButtonEffect(
                                "clickEffect",
                                event.target.value
                            )
                        }
                        style={selectStyle}
                    >
                        <option value="none">None</option>
                        <option value="shrink">Shrink</option>
                        <option value="press">Press Down</option>
                        <option value="ripple">Ripple</option>
                    </select>
                )}

                {fieldRow(
                    "Transition Speed (ms)",
                    <input
                        type="number"
                        min={0}
                        step={50}
                        value={widget.styles.buttonEffects?.transitionDuration ?? 200}
                        onChange={(event) =>
                            updateButtonEffect(
                                "transitionDuration",
                                Number(event.target.value)
                            )
                        }
                        style={inputStyle}
                    />,
                    0
                )}

            </PropertySection>
            )}


            {/* =========================================
                SPACING (dropdown section)
            ========================================= */}

            <PropertySection title="Spacing" icon="↕">
                {spacingSection}
            </PropertySection>


            {/* =========================================
                ANIMATION (dropdown section)
            ========================================= */}

            <PropertySection title="Animation" icon="🎬">

            <div>


                {/* Animation */}

                <div
                    style={{
                        marginBottom: "15px",
                    }}
                >

                    <label
                        style={{
                            display: "block",
                            marginBottom: "7px",
                            fontSize: "13px",
                            fontWeight: 600,
                            color: "#475569",
                        }}
                    >
                        Animation Type
                    </label>


                    <select

                        value={
                            widget.styles
                                .animation?.type
                            ?? "none"
                        }

                        onChange={(event) =>
                            updateAnimation(
                                "type",
                                event.target.value
                            )
                        }

                        style={{
                            width: "100%",
                            padding: "10px 12px",
                            boxSizing:
                                "border-box",
                            border:
                                "1px solid #cbd5e1",
                            borderRadius: "6px",
                            backgroundColor:
                                "#ffffff",
                        }}
                    >

                        <option value="none">
                            None
                        </option>

                        <option value="fadeIn">
                            Fade In
                        </option>

                        <option value="fadeInUp">
                            Fade In Up
                        </option>

                        <option value="fadeInDown">
                            Fade In Down
                        </option>

                        <option value="fadeInLeft">
                            Fade In Left
                        </option>

                        <option value="fadeInRight">
                            Fade In Right
                        </option>

                        <option value="zoomIn">
                            Zoom In
                        </option>

                        <option value="slideInUp">
                            Slide In Up
                        </option>

                    </select>

                </div>


                {/* Duration */}

                <div
                    style={{
                        marginBottom: "15px",
                    }}
                >

                    <label
                        style={{
                            display: "block",
                            marginBottom: "7px",
                            fontSize: "13px",
                            fontWeight: 600,
                            color: "#475569",
                        }}
                    >
                        Duration (ms)
                    </label>


                    <input
                        type="number"

                        min="0"

                        value={
                            widget.styles
                                .animation?.duration
                            ?? 600
                        }

                        onChange={(event) =>
                            updateAnimation(
                                "duration",
                                Number(
                                    event.target.value
                                )
                            )
                        }

                        style={{
                            width: "100%",
                            padding: "10px 12px",
                            boxSizing:
                                "border-box",
                            border:
                                "1px solid #cbd5e1",
                            borderRadius: "6px",
                        }}
                    />

                </div>


                {/* Delay */}

                <div
                    style={{
                        marginBottom: "15px",
                    }}
                >

                    <label
                        style={{
                            display: "block",
                            marginBottom: "7px",
                            fontSize: "13px",
                            fontWeight: 600,
                            color: "#475569",
                        }}
                    >
                        Delay (ms)
                    </label>


                    <input
                        type="number"

                        min="0"

                        value={
                            widget.styles
                                .animation?.delay
                            ?? 0
                        }

                        onChange={(event) =>
                            updateAnimation(
                                "delay",
                                Number(
                                    event.target.value
                                )
                            )
                        }

                        style={{
                            width: "100%",
                            padding: "10px 12px",
                            boxSizing:
                                "border-box",
                            border:
                                "1px solid #cbd5e1",
                            borderRadius: "6px",
                        }}
                    />

                </div>


                {/* Infinite */}

                <label
                    style={{
                        display: "flex",
                        alignItems: "center",
                        gap: "8px",
                        fontSize: "13px",
                        color: "#475569",
                        cursor: "pointer",
                    }}
                >

                    <input
                        type="checkbox"

                        checked={
                            widget.styles
                                .animation?.infinite
                            ?? false
                        }

                        onChange={(event) =>
                            updateAnimation(
                                "infinite",
                                event.target.checked
                            )
                        }
                    />

                    Repeat animation

                </label>


                <button
                    type="button"

                    onClick={onPreviewAnimation}

                    disabled={
                        !widget.styles.animation?.type ||
                        widget.styles.animation.type === "none"
                    }

                    style={{
                        width: "100%",
                        marginTop: "16px",
                        padding: "10px 12px",
                        border:
                            "1px solid #2563eb",
                        borderRadius: "6px",
                        backgroundColor:
                            "#2563eb",
                        color: "#ffffff",
                        cursor: "pointer",
                        fontSize: "13px",
                        fontWeight: 600,
                        opacity:
                            !widget.styles.animation?.type ||
                            widget.styles.animation.type === "none"
                                ? 0.5
                                : 1,
                    }}
                >
                    Preview animation
                </button>

            </div>

            </PropertySection>


            {/* =========================================
                IMAGE (dropdown section)
            ========================================= */}

            {widget.type === "image" && (

            <PropertySection title="Image" icon="🖼" defaultOpen>

                <div>


                    {/* Image Upload */}

                    <div
                        style={{
                            marginBottom: "15px",
                        }}
                    >

                        <label
                            style={{
                                display: "block",
                                marginBottom: "7px",
                                fontSize: "13px",
                                fontWeight: 600,
                                color: "#475569",
                            }}
                        >
                            Upload Image
                        </label>


                        <input
                            type="file"
                            accept="image/*"

                            onChange={(event) => {

                                const file =
                                    event.target.files?.[0];

                                if (!file) {
                                    return;
                                }

                                const reader =
                                    new FileReader();

                                reader.onload = () => {
                                    updateImageSource(
                                        String(reader.result)
                                    );
                                };

                                reader.readAsDataURL(file);
                            }}

                            style={{
                                width: "100%",
                                fontSize: "13px",
                            }}
                        />

                    </div>


                    {/* Image URL */}

                    <div
                        style={{
                            marginBottom: "15px",
                        }}
                    >

                        <label
                            style={{
                                display: "block",
                                marginBottom: "7px",
                                fontSize: "13px",
                                fontWeight: 600,
                                color: "#475569",
                            }}
                        >
                            Image URL
                        </label>


                        <input
                            type="text"

                            value={
                                widget.content.src
                                ?? ""
                            }

                            onChange={(event) =>
                                updateImageSource(
                                    event.target.value
                                )
                            }

                            placeholder="https://example.com/image.jpg"

                            style={{
                                width: "100%",
                                padding: "10px 12px",
                                boxSizing:
                                    "border-box",
                                border:
                                    "1px solid #cbd5e1",
                                borderRadius: "6px",
                                fontSize: "13px",
                            }}
                        />

                    </div>


                    {/* Alt Text */}

                    <div>

                        <label
                            style={{
                                display: "block",
                                marginBottom: "7px",
                                fontSize: "13px",
                                fontWeight: 600,
                                color: "#475569",
                            }}
                        >
                            Alt Text
                        </label>


                        <input
                            type="text"

                            value={
                                widget.content.alt
                                ?? ""
                            }

                            onChange={(event) =>
                                updateImageAlt(
                                    event.target.value
                                )
                            }

                            placeholder="Describe the image"

                            style={{
                                width: "100%",
                                padding: "10px 12px",
                                boxSizing:
                                    "border-box",
                                border:
                                    "1px solid #cbd5e1",
                                borderRadius: "6px",
                                fontSize: "13px",
                            }}
                        />

                    </div>

                </div>

            </PropertySection>
            )}


            {widget.type === "image" && (

            <PropertySection title="Particle Effect" icon="✨">
                {particlesSection(widget.styles.particles, updateParticles)}
            </PropertySection>
            )}


            {/* =========================================
                WIDGET ID
            ========================================= */}

            <div
                style={{
                    marginTop: "30px",
                    paddingTop: "15px",
                    borderTop:
                        "1px solid #e2e8f0",
                }}
            >

                <div
                    style={{
                        marginBottom: "5px",
                        fontSize: "12px",
                        fontWeight: 600,
                        color: "#94a3b8",
                    }}
                >
                    Widget ID
                </div>


                <div
                    style={{
                        fontSize: "11px",
                        color: "#94a3b8",
                        wordBreak:
                            "break-all",
                    }}
                >
                    {widget.id}
                </div>

            </div>

        </div>
    );
}


export default PropertiesPanel;

