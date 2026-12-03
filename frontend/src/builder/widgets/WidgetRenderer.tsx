import {
    useEffect,
    useRef,
    useState,
} from "react";

import type {
    CSSProperties,
    MouseEvent,
    FormEvent,
    ReactNode,
} from "react";

import { useDroppable } from "@dnd-kit/core";

import api from "../../services/api";

import type {
    Widget,
    DeviceType,
    NestedColumn,
    BackgroundSettings,
    TextOutlineSettings,
    TextShadowSettings,
} from "../types/builder";

import ParticleLayer from "../panels/ParticleLayer";


// =================================================
// TEXT OUTLINE / SHADOW RENDERING
//
// Solid outline/shadow map straight onto -webkit-text-stroke
// and text-shadow. A gradient fill has no native CSS
// equivalent for either, so it's approximated by stacking
// duplicate copies of the same text, each with a gradient
// background clipped to the text shape (background-clip:
// text) — offset in a ring around the real text for the
// outline, and offset + blurred once behind it for the
// shadow. margin/padding/animation are pulled onto the
// wrapper so the stacked copies line up exactly with the
// visible text underneath them.
// =================================================

function splitBoxStyle(style: CSSProperties): {
    wrapper: CSSProperties;
    inner: CSSProperties;
} {

    const {
        margin, marginTop, marginBottom, marginLeft, marginRight,
        padding, paddingTop, paddingBottom, paddingLeft, paddingRight,
        display,
        animationName, animationDuration, animationDelay,
        animationIterationCount, animationFillMode, animationTimingFunction,
        ...inner
    } = style as Record<string, unknown>;

    return {
        wrapper: {
            margin, marginTop, marginBottom, marginLeft, marginRight,
            padding, paddingTop, paddingBottom, paddingLeft, paddingRight,
            display,
            animationName, animationDuration, animationDelay,
            animationIterationCount, animationFillMode, animationTimingFunction,
            position: "relative",
            boxSizing: "border-box",
        } as CSSProperties,
        inner: { ...inner, margin: 0, padding: 0 } as CSSProperties,
    };
}

function textEffectGradientImage(
    from: string,
    to: string,
    direction?: string
): string {
    return `linear-gradient(${direction ?? "to right"}, ${from}, ${to})`;
}

function renderStyledText(
    Tag: "h2" | "p" | "span",
    text: ReactNode,
    style: CSSProperties,
    outline: TextOutlineSettings | undefined,
    shadow: TextShadowSettings | undefined,
    wrapperTag: "div" | "span" = "div"
): ReactNode {

    const hasGradientOutline =
        Boolean(outline?.enabled) && outline?.fillType === "gradient";

    const hasGradientShadow =
        Boolean(shadow?.enabled) && shadow?.fillType === "gradient";

    // Simple path — no gradient layers needed, both effects (if any)
    // can be expressed as plain CSS on the text element itself.
    if (!hasGradientOutline && !hasGradientShadow) {

        const simpleStyle: CSSProperties = {
            ...style,

            ...(outline?.enabled ? {
                WebkitTextStroke:
                    `${outline.width ?? 2}px ${outline.color ?? "#000000"}`,
                paintOrder: "stroke fill",
            } : {}),

            ...(shadow?.enabled ? {
                textShadow:
                    `${shadow.offsetX ?? 2}px ${shadow.offsetY ?? 2}px `
                    + `${shadow.blur ?? 4}px ${shadow.color ?? "rgba(0,0,0,0.45)"}`,
            } : {}),
        };

        return <Tag style={simpleStyle}>{text}</Tag>;
    }

    const { wrapper, inner } = splitBoxStyle(style);

    const layers: ReactNode[] = [];

    if (hasGradientShadow && shadow) {
        layers.push(
            <Tag
                key="text-effect-shadow"
                aria-hidden="true"
                style={{
                    ...inner,
                    position: "absolute",
                    inset: 0,
                    color: "transparent",
                    backgroundImage: textEffectGradientImage(
                        shadow.gradientFrom ?? "#000000",
                        shadow.gradientTo ?? "#666666",
                        shadow.gradientDirection
                    ),
                    WebkitBackgroundClip: "text",
                    backgroundClip: "text",
                    transform:
                        `translate(${shadow.offsetX ?? 3}px, ${shadow.offsetY ?? 3}px)`,
                    filter: `blur(${shadow.blur ?? 4}px)`,
                    pointerEvents: "none",
                }}
            >
                {text}
            </Tag>
        );
    }

    if (hasGradientOutline && outline) {

        const w = outline.width ?? 2;

        const ring: [number, number][] = [
            [w, 0], [-w, 0], [0, w], [0, -w],
            [w, w], [w, -w], [-w, w], [-w, -w],
        ];

        ring.forEach(([dx, dy], i) => {
            layers.push(
                <Tag
                    key={`text-effect-outline-${i}`}
                    aria-hidden="true"
                    style={{
                        ...inner,
                        position: "absolute",
                        inset: 0,
                        color: "transparent",
                        backgroundImage: textEffectGradientImage(
                            outline.gradientFrom ?? "#6366f1",
                            outline.gradientTo ?? "#8b5cf6",
                            outline.gradientDirection
                        ),
                        WebkitBackgroundClip: "text",
                        backgroundClip: "text",
                        transform: `translate(${dx}px, ${dy}px)`,
                        pointerEvents: "none",
                    }}
                >
                    {text}
                </Tag>
            );
        });
    }

    const mainStyle: CSSProperties = {
        ...inner,
        position: "relative",

        ...(outline?.enabled && outline.fillType !== "gradient" ? {
            WebkitTextStroke:
                `${outline.width ?? 2}px ${outline.color ?? "#000000"}`,
            paintOrder: "stroke fill",
        } : {}),

        ...(shadow?.enabled && shadow.fillType !== "gradient" ? {
            textShadow:
                `${shadow.offsetX ?? 2}px ${shadow.offsetY ?? 2}px `
                + `${shadow.blur ?? 4}px ${shadow.color ?? "rgba(0,0,0,0.45)"}`,
        } : {}),
    };

    const Wrapper = wrapperTag;

    return (
        <Wrapper style={wrapper}>
            {layers}
            <Tag style={mainStyle}>{text}</Tag>
        </Wrapper>
    );
}

// Same idea as renderStyledText above, but for a block of raw HTML
// (rich-text's editor output) instead of a single ReactNode of text.
// Each layered copy re-renders the same HTML via dangerouslySetInnerHTML
// — background-clip: text still clips to the glyph shapes of nested
// elements, so headings/bold/lists inside the block outline and
// shadow correctly, not just plain paragraphs.
function renderStyledHtml(
    html: string,
    style: CSSProperties,
    outline: TextOutlineSettings | undefined,
    shadow: TextShadowSettings | undefined
): ReactNode {

    const hasGradientOutline =
        Boolean(outline?.enabled) && outline?.fillType === "gradient";

    const hasGradientShadow =
        Boolean(shadow?.enabled) && shadow?.fillType === "gradient";

    if (!hasGradientOutline && !hasGradientShadow) {

        const simpleStyle: CSSProperties = {
            ...style,

            ...(outline?.enabled ? {
                WebkitTextStroke:
                    `${outline.width ?? 2}px ${outline.color ?? "#000000"}`,
                paintOrder: "stroke fill",
            } : {}),

            ...(shadow?.enabled ? {
                textShadow:
                    `${shadow.offsetX ?? 2}px ${shadow.offsetY ?? 2}px `
                    + `${shadow.blur ?? 4}px ${shadow.color ?? "rgba(0,0,0,0.45)"}`,
            } : {}),
        };

        return <div style={simpleStyle} dangerouslySetInnerHTML={{ __html: html }} />;
    }

    const { wrapper, inner } = splitBoxStyle(style);

    const layers: ReactNode[] = [];

    if (hasGradientShadow && shadow) {
        layers.push(
            <div
                key="text-effect-shadow"
                aria-hidden="true"
                style={{
                    ...inner,
                    position: "absolute",
                    inset: 0,
                    color: "transparent",
                    backgroundImage: textEffectGradientImage(
                        shadow.gradientFrom ?? "#000000",
                        shadow.gradientTo ?? "#666666",
                        shadow.gradientDirection
                    ),
                    WebkitBackgroundClip: "text",
                    backgroundClip: "text",
                    transform:
                        `translate(${shadow.offsetX ?? 3}px, ${shadow.offsetY ?? 3}px)`,
                    filter: `blur(${shadow.blur ?? 4}px)`,
                    pointerEvents: "none",
                }}
                dangerouslySetInnerHTML={{ __html: html }}
            />
        );
    }

    if (hasGradientOutline && outline) {

        const w = outline.width ?? 2;

        const ring: [number, number][] = [
            [w, 0], [-w, 0], [0, w], [0, -w],
            [w, w], [w, -w], [-w, w], [-w, -w],
        ];

        ring.forEach(([dx, dy], i) => {
            layers.push(
                <div
                    key={`text-effect-outline-${i}`}
                    aria-hidden="true"
                    style={{
                        ...inner,
                        position: "absolute",
                        inset: 0,
                        color: "transparent",
                        backgroundImage: textEffectGradientImage(
                            outline.gradientFrom ?? "#6366f1",
                            outline.gradientTo ?? "#8b5cf6",
                            outline.gradientDirection
                        ),
                        WebkitBackgroundClip: "text",
                        backgroundClip: "text",
                        transform: `translate(${dx}px, ${dy}px)`,
                        pointerEvents: "none",
                    }}
                    dangerouslySetInnerHTML={{ __html: html }}
                />
            );
        });
    }

    const mainStyle: CSSProperties = {
        ...inner,
        position: "relative",

        ...(outline?.enabled && outline.fillType !== "gradient" ? {
            WebkitTextStroke:
                `${outline.width ?? 2}px ${outline.color ?? "#000000"}`,
            paintOrder: "stroke fill",
        } : {}),

        ...(shadow?.enabled && shadow.fillType !== "gradient" ? {
            textShadow:
                `${shadow.offsetX ?? 2}px ${shadow.offsetY ?? 2}px `
                + `${shadow.blur ?? 4}px ${shadow.color ?? "rgba(0,0,0,0.45)"}`,
        } : {}),
    };

    return (
        <div style={wrapper}>
            {layers}
            <div style={mainStyle} dangerouslySetInnerHTML={{ __html: html }} />
        </div>
    );
}


interface WidgetRendererProps {

    widget: Widget;

    selected: boolean;

    onSelect: () => void;

    device?: DeviceType;

    previewAnimation?: boolean;

    previewTick?: number;

    // Only needed for widgets that can contain other widgets
    // ("columns" and "overlay-canvas"), so nested children can be
    // rendered/selected/animated the same way top-level ones are.
    selectedWidgetId?: string | null;

    onSelectWidget?: (id: string) => void;

    previewWidgetId?: string | null;

    // True only inside the Builder canvas. Drop-zone chrome (the
    // dashed border, the drag-over highlight, "Drop widgets here"
    // placeholders) is editing-only UI — without this flag those
    // never turned off on the public/preview page, so a published
    // Overlay Canvas or Columns widget always showed a dashed
    // border around its background image. Defaults to false so
    // every existing public render stays chrome-free.
    isEditing?: boolean;
}


// =================================================
// NESTED DROPPABLE COLUMN (used inside the Columns
// widget — mirrors BuilderCanvas's top-level column
// drop zone so widgets can be dragged into it)
// =================================================

function NestedDroppableColumn({
    columnId,
    minHeight,
    background,
    isEditing = false,
    children,
}: {
    columnId: string;
    minHeight: number;
    background?: BackgroundSettings;
    isEditing?: boolean;
    children: ReactNode;
}) {

    const { setNodeRef, isOver } = useDroppable({ id: columnId });

    // Build the same solid/gradient/image background treatment
    // used by the Overlay Text widget, so a column can act as
    // a background-image container for any widgets dropped in.
    const backgroundStyle: CSSProperties = {};

    if (background?.type === "gradient") {

        const direction = background.gradientDirection ?? "to right";

        backgroundStyle.backgroundImage =
            `linear-gradient(${direction}, ${background.gradientFrom ?? "#6366f1"}, ${background.gradientTo ?? "#8b5cf6"})`;

    } else if (background?.type === "image" && background.imageUrl) {

        backgroundStyle.backgroundImage = `url(${background.imageUrl})`;
        backgroundStyle.backgroundSize = background.backgroundSize ?? "cover";
        backgroundStyle.backgroundPosition = background.backgroundPosition ?? "center";
        backgroundStyle.backgroundRepeat = background.backgroundRepeat ?? "no-repeat";

    } else if (background?.type === "solid" && background.color) {

        backgroundStyle.backgroundColor = background.color;
    }

    const hasImageBackground = background?.type === "image" && Boolean(background.imageUrl);

    // Drop-zone chrome (dashed border, drag-over highlight) only
    // makes sense while editing in the Builder — on the public
    // page it just looks like a broken border around the image.
    const dropZoneBorder = isEditing
        ? isOver ? "2px solid #2563eb" : "2px dashed #cbd5e1"
        : "none";

    return (
        <div
            ref={setNodeRef}
            style={{
                position: "relative",
                width: "100%",
                minHeight,
                boxSizing: "border-box",
                overflow: "hidden",
                border: dropZoneBorder,
                backgroundColor: isEditing && isOver
                    ? "#eff6ff"
                    : backgroundStyle.backgroundColor
                    ? undefined
                    : isEditing
                    ? "#ffffff"
                    : undefined,
                borderRadius: 4,
                transition: "all 0.15s ease",
                ...backgroundStyle,
            }}
        >

            {hasImageBackground && (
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

            <div style={{ position: "relative", zIndex: 1, padding: 10 }}>
                {children}
            </div>

        </div>
    );
}


// =================================================
// OVERLAY CANVAS DROPPABLE (used by the "overlay-canvas"
// widget — a single freeform drop zone, unlike Columns
// which has one droppable per column. Any widget dropped
// here overlaps the background instead of stacking in flow.)
// =================================================

function OverlayCanvasDroppable({
    canvasId,
    minHeight,
    background,
    isEditing = false,
    children,
}: {
    canvasId: string;
    minHeight: number;
    background?: BackgroundSettings;
    isEditing?: boolean;
    children: ReactNode;
}) {

    const { setNodeRef, isOver } = useDroppable({ id: canvasId });

    // Same solid/gradient/image treatment used by NestedDroppableColumn
    // and the Overlay Text widget, so backgrounds behave consistently
    // everywhere they can be set.
    const backgroundStyle: CSSProperties = {};

    if (background?.type === "gradient") {

        const direction = background.gradientDirection ?? "to right";

        backgroundStyle.backgroundImage =
            `linear-gradient(${direction}, ${background.gradientFrom ?? "#6366f1"}, ${background.gradientTo ?? "#8b5cf6"})`;

    } else if (background?.type === "image" && background.imageUrl) {

        backgroundStyle.backgroundImage = `url(${background.imageUrl})`;
        backgroundStyle.backgroundSize = background.backgroundSize ?? "cover";
        backgroundStyle.backgroundPosition = background.backgroundPosition ?? "center";
        backgroundStyle.backgroundRepeat = background.backgroundRepeat ?? "no-repeat";

    } else if (background?.type === "solid" && background.color) {

        backgroundStyle.backgroundColor = background.color;
    }

    const hasImageBackground = background?.type === "image" && Boolean(background.imageUrl);

    // Same reasoning as NestedDroppableColumn: this dashed border
    // is a Builder-only drop-zone affordance. It was rendering
    // unconditionally before, so a published page always showed a
    // dashed grey border sitting on top of the background image.
    const dropZoneBorder = isEditing
        ? isOver ? "2px solid #2563eb" : "2px dashed #cbd5e1"
        : "none";

    return (
        <div
            ref={setNodeRef}
            style={{
                position: "relative",
                width: "100%",
                // Was "minHeight" — but every child here is absolutely
                // positioned, so nothing in normal flow could ever
                // make this box taller anyway. A percentage-based
                // height set on one of those children (see "Height"
                // in the Properties panel) only resolves correctly
                // against a containing block with a *definite* height,
                // which "minHeight" alone doesn't establish per the
                // CSS spec. Using "height" here is a no-op for the
                // existing fixed-size behavior and makes per-child
                // percentage heights actually work.
                height: minHeight,
                boxSizing: "border-box",
                // Every child here is absolutely positioned (that's
                // how overlap works), so nothing in normal flow gives
                // this box a height beyond the fixed value above. On
                // narrow/short viewports a repositioned or wrapped
                // child can end up taller than that; "auto" lets it
                // scroll into view instead of being silently clipped.
                overflow: "auto",
                border: dropZoneBorder,
                borderRadius: 4,
                transition: "all 0.15s ease",
                ...backgroundStyle,
            }}
        >

            {hasImageBackground && (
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

            <ParticleLayer settings={background?.particles} />

            {children}

        </div>
    );
}


// =================================================
// CAROUSEL WIDGET (separate component: needs its
// own hooks for the active slide + autoplay timer)
// =================================================

const arrowBtnStyle: CSSProperties = {
    position: "absolute",
    top: "50%",
    transform: "translateY(-50%)",
    width: 34,
    height: 34,
    borderRadius: "50%",
    border: "none",
    backgroundColor: "rgba(0,0,0,0.4)",
    color: "#ffffff",
    fontSize: 18,
    lineHeight: "34px",
    textAlign: "center",
    cursor: "pointer",
    padding: 0,
};

function CarouselWidget({ widget, outerMarginStyle }: { widget: Widget; outerMarginStyle?: CSSProperties }) {

    const settings = widget.content.carousel;
    const slides = settings?.slides ?? [];

    const [index, setIndex] = useState(0);

    useEffect(() => {
        if (index >= slides.length) {
            setIndex(0);
        }
    }, [slides.length, index]);

    useEffect(() => {

        if (!settings?.autoplay || slides.length <= 1) {
            return;
        }

        const timer = window.setInterval(() => {
            setIndex((current) => (current + 1) % slides.length);
        }, settings.autoplayDelay ?? 4000);

        return () => window.clearInterval(timer);

    }, [settings?.autoplay, settings?.autoplayDelay, slides.length]);

    if (slides.length === 0) {
        return (
            <div
                style={{
                    minHeight: 180,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    backgroundColor: "#f1f5f9",
                    border: "2px dashed #cbd5e1",
                    color: "#94a3b8",
                    fontSize: 14,
                    ...outerMarginStyle,
                }}
            >
                No slides yet — add slides in the Properties panel.
            </div>
        );
    }

    const slide = slides[index] ?? slides[0];
    const height = settings?.height ?? 420;
    const isCard = (slide.slideType ?? "image") === "card";

    return (
        <div
            style={{
                position: "relative",
                width: "100%",
                height,
                overflow: "hidden",
                borderRadius: 4,
                backgroundColor: settings?.backgroundColor ?? "#0f172a",
                ...outerMarginStyle,
            }}
        >

            {isCard ? (
                <div
                    style={{
                        position: "absolute",
                        inset: 0,
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        padding: 24,
                        boxSizing: "border-box",
                    }}
                >
                    <div
                        key={slide.id}
                        style={{
                            position: "relative",
                            width: "100%",
                            maxWidth: 560,
                            backgroundColor: slide.cardBackgroundColor ?? "#ffffff",
                            borderRadius: 6,
                            padding: "36px 40px",
                            boxSizing: "border-box",
                            boxShadow: "0 10px 30px rgba(0,0,0,0.15)",
                            textAlign: "center",
                        }}
                    >
                        <div
                            style={{
                                position: "absolute",
                                top: 14,
                                left: 20,
                                fontSize: 40,
                                fontWeight: 700,
                                lineHeight: 1,
                                fontFamily: "Georgia, serif",
                                color: slide.cardQuoteMarkColor ?? "#0f172a",
                                userSelect: "none",
                            }}
                        >
                            &ldquo;
                        </div>

                        {slide.quoteText && (
                            <p
                                style={{
                                    margin: "12px 0 18px",
                                    fontSize: 15,
                                    fontStyle: "italic",
                                    lineHeight: 1.6,
                                    color: slide.cardTextColor ?? "#334155",
                                }}
                            >
                                {slide.quoteText}
                            </p>
                        )}

                        {slide.authorName && renderStyledText(
                            "span",
                            slide.authorName,
                            {
                                display: "block",
                                fontSize: 14,
                                fontWeight: 700,
                                color: slide.cardAuthorColor ?? "#0f172a",
                            },
                            slide.titleOutline,
                            slide.titleShadow
                        )}

                        {slide.authorRole && (
                            <div
                                style={{
                                    fontSize: 13,
                                    marginTop: 2,
                                    color: "#94a3b8",
                                }}
                            >
                                {slide.authorRole}
                            </div>
                        )}
                    </div>
                </div>
            ) : (
                <>
                    {slide.imageUrl ? (
                        <img
                            key={slide.id}
                            src={slide.imageUrl}
                            alt={slide.title ?? ""}
                            style={{
                                width: "100%",
                                height: "100%",
                                objectFit: "cover",
                                display: "block",
                            }}
                        />
                    ) : (
                        <div
                            style={{
                                width: "100%",
                                height: "100%",
                                display: "flex",
                                alignItems: "center",
                                justifyContent: "center",
                                color: "#94a3b8",
                                fontSize: 14,
                            }}
                        >
                            No image
                        </div>
                    )}

                    <div
                        style={{
                            position: "absolute",
                            inset: 0,
                            backgroundColor: slide.overlayColor ?? "#000000",
                            opacity: slide.overlayOpacity ?? 0.35,
                        }}
                    />

                    <div
                        style={{
                            position: "absolute",
                            inset: 0,
                            display: "flex",
                            flexDirection: "column",
                            alignItems: "center",
                            justifyContent: "center",
                            textAlign: "center",
                            padding: 24,
                            color: "#ffffff",
                            boxSizing: "border-box",
                        }}
                    >
                        {slide.title && renderStyledText(
                            "h2",
                            slide.title,
                            { margin: "0 0 10px", fontSize: 28 },
                            slide.titleOutline,
                            slide.titleShadow
                        )}

                        {slide.paragraph && (
                            <p style={{ margin: "0 0 14px", fontSize: 15, maxWidth: 520 }}>
                                {slide.paragraph}
                            </p>
                        )}

                        {slide.buttonText && (
                            <a
                                href={slide.buttonUrl ?? "#"}
                                onClick={(event) => event.preventDefault()}
                                style={{
                                    padding: "10px 20px",
                                    backgroundColor: slide.buttonColor ?? "#2563eb",
                                    color: "#ffffff",
                                    borderRadius: 6,
                                    textDecoration: "none",
                                    fontSize: 14,
                                    fontWeight: 600,
                                }}
                            >
                                {slide.buttonText}
                            </a>
                        )}
                    </div>
                </>
            )}

            {(settings?.showArrows ?? true) && slides.length > 1 && (
                <>
                    <button
                        type="button"
                        onClick={(event) => {
                            event.stopPropagation();
                            setIndex((current) => (current - 1 + slides.length) % slides.length);
                        }}
                        style={{ ...arrowBtnStyle, left: 10 }}
                    >
                        ‹
                    </button>

                    <button
                        type="button"
                        onClick={(event) => {
                            event.stopPropagation();
                            setIndex((current) => (current + 1) % slides.length);
                        }}
                        style={{ ...arrowBtnStyle, right: 10 }}
                    >
                        ›
                    </button>
                </>
            )}

            {(settings?.showDots ?? true) && slides.length > 1 && (
                <div
                    style={{
                        position: "absolute",
                        bottom: 12,
                        left: 0,
                        right: 0,
                        display: "flex",
                        justifyContent: "center",
                        gap: 6,
                    }}
                >
                    {slides.map((s, i) => (
                        <button
                            key={s.id}
                            type="button"
                            onClick={(event) => {
                                event.stopPropagation();
                                setIndex(i);
                            }}
                            style={{
                                width: 8,
                                height: 8,
                                borderRadius: "50%",
                                border: "none",
                                padding: 0,
                                backgroundColor: i === index ? "#ffffff" : "rgba(255,255,255,0.5)",
                                cursor: "pointer",
                            }}
                        />
                    ))}
                </div>
            )}

        </div>
    );
}


// =================================================
// HOVER CARD REVEAL ANIMATIONS
// =================================================

function getHoverRevealStyle(
    type: string | undefined,
    hovered: boolean
): CSSProperties {

    const base = {
        transition: "opacity 0.3s ease, transform 0.35s ease",
    };

    switch (type) {

        case "slideDown":
            return {
                ...base,
                opacity: hovered ? 1 : 0,
                transform: hovered ? "translateY(0)" : "translateY(-16px)",
            };

        case "slideLeft":
            return {
                ...base,
                opacity: hovered ? 1 : 0,
                transform: hovered ? "translateX(0)" : "translateX(24px)",
            };

        case "slideRight":
            return {
                ...base,
                opacity: hovered ? 1 : 0,
                transform: hovered ? "translateX(0)" : "translateX(-24px)",
            };

        case "fade":
            return {
                opacity: hovered ? 1 : 0,
                transition: "opacity 0.35s ease",
            };

        case "zoomIn":
            return {
                ...base,
                opacity: hovered ? 1 : 0,
                transform: hovered ? "scale(1)" : "scale(0.85)",
            };

        case "slideUp":
        default:
            return {
                ...base,
                opacity: hovered ? 1 : 0,
                transform: hovered ? "translateY(0)" : "translateY(16px)",
            };
    }
}


// =================================================
// HOVER REVEAL CARD (separate component: needs its
// own hover state, same pattern as CarouselWidget)
// =================================================

function HoverCardWidget({ widget }: { widget: Widget }) {

    const card = widget.content.hoverCard;

    const [hovered, setHovered] = useState(false);

    if (!card) {
        return (
            <div
                style={{
                    minHeight: 180,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    backgroundColor: "#f1f5f9",
                    border: "2px dashed #cbd5e1",
                    color: "#94a3b8",
                    fontSize: 14,
                }}
            >
                Set up this widget in the Properties panel.
            </div>
        );
    }

    const overlayOpacity = hovered
        ? card.hoverOverlayOpacity ?? 0.75
        : card.overlayOpacity ?? 0.4;

    return (
        <div
            onMouseEnter={() => setHovered(true)}
            onMouseLeave={() => setHovered(false)}
            style={{
                position: "relative",
                width: "100%",
                minHeight: card.minHeight ?? 320,
                overflow: "hidden",
                boxSizing: "border-box",
                backgroundColor: "#0f172a",
                backgroundImage: card.imageUrl ? `url(${card.imageUrl})` : undefined,
                backgroundSize: "cover",
                backgroundPosition: "center",
                backgroundRepeat: "no-repeat",
            }}
        >

            <div
                style={{
                    position: "absolute",
                    inset: 0,
                    backgroundColor: card.overlayColor ?? "#000000",
                    opacity: overlayOpacity,
                    transition: "opacity 0.35s ease",
                }}
            />

            <div
                style={{
                    position: "absolute",
                    left: 0,
                    right: 0,
                    bottom: 0,
                    padding: card.padding ?? 24,
                    boxSizing: "border-box",
                    textAlign: card.textAlign ?? "left",
                    color: card.textColor ?? "#ffffff",
                }}
            >

                {card.title && (
                    <h3
                        style={{
                            margin: 0,
                            fontSize: card.titleFontSize ?? 22,
                            fontWeight: 700,
                        }}
                    >
                        {card.title}
                    </h3>
                )}

                {card.paragraph && (
                    <div
                        style={{
                            maxHeight: hovered ? 300 : 0,
                            overflow: "hidden",
                            transition: "max-height 0.4s ease",
                        }}
                    >
                        <p
                            style={{
                                margin: "10px 0 0",
                                fontSize: card.paragraphFontSize ?? 14,
                                lineHeight: 1.5,
                                ...getHoverRevealStyle(card.hoverAnimation, hovered),
                            }}
                        >
                            {card.paragraph}
                        </p>
                    </div>
                )}

            </div>

        </div>
    );
}


// =================================================
// ACCORDION / FAQ WIDGET (separate component: needs
// its own open/closed state per item, same pattern
// as CarouselWidget / HoverCardWidget)
// =================================================

function getAccordionIcon(
    style: string | undefined,
    open: boolean
): string {

    switch (style) {

        case "chevron":
            return open ? "︿" : "﹀";

        case "arrow":
            return open ? "↑" : "↓";

        case "plusMinus":
        default:
            return open ? "−" : "+";
    }
}

function AccordionWidget({ widget }: { widget: Widget }) {

    const settings = widget.content.accordion;

    const [openIds, setOpenIds] = useState<string[]>(
        () => (settings?.items ?? [])
            .filter((item) => item.defaultOpen)
            .map((item) => item.id)
    );

    if (!settings || settings.items.length === 0) {
        return (
            <div
                style={{
                    minHeight: 100,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    backgroundColor: "#f1f5f9",
                    border: "2px dashed #cbd5e1",
                    color: "#94a3b8",
                    fontSize: 14,
                }}
            >
                Add some questions in the Properties panel.
            </div>
        );
    }

    const toggleItem = (id: string) => {

        setOpenIds((current) => {

            const isOpen = current.includes(id);

            if (settings.allowMultipleOpen) {
                return isOpen
                    ? current.filter((openId) => openId !== id)
                    : [...current, id];
            }

            return isOpen ? [] : [id];
        });
    };

    return (
        <div
            style={{
                display: "flex",
                flexDirection: "column",
                gap: settings.itemSpacing ?? 14,
            }}
        >

            {settings.items.map((item) => {

                const isOpen = openIds.includes(item.id);

                return (
                    <div
                        key={item.id}
                        style={{
                            backgroundColor:
                                (isOpen
                                    ? settings.activeBackgroundColor
                                    : settings.backgroundColor) ?? "#ffffff",
                            borderRadius: settings.borderRadius ?? 10,
                            overflow: "hidden",
                            boxShadow: "0 1px 2px rgba(0,0,0,0.06)",
                        }}
                    >

                        <div
                            onClick={(event) => {
                                event.stopPropagation();
                                toggleItem(item.id);
                            }}
                            style={{
                                display: "flex",
                                alignItems: "center",
                                justifyContent: "space-between",
                                gap: 12,
                                padding: settings.padding ?? 20,
                                cursor: "pointer",
                            }}
                        >

                            <span
                                style={{
                                    fontWeight: 700,
                                    fontSize: settings.titleFontSize ?? 16,
                                    color: settings.titleColor ?? "#0f172a",
                                }}
                            >
                                {item.title}
                            </span>

                            <span
                                style={{
                                    flexShrink: 0,
                                    width: 26,
                                    height: 26,
                                    borderRadius: "50%",
                                    display: "flex",
                                    alignItems: "center",
                                    justifyContent: "center",
                                    backgroundColor: settings.iconColor ?? "#0f172a",
                                    color: settings.iconTextColor ?? "#ffffff",
                                    fontSize: 15,
                                    lineHeight: 1,
                                }}
                            >
                                {getAccordionIcon(settings.iconStyle, isOpen)}
                            </span>

                        </div>

                        <div
                            style={{
                                maxHeight: isOpen ? 600 : 0,
                                overflow: "hidden",
                                transition: "max-height 0.3s ease",
                            }}
                        >
                            <p
                                style={{
                                    margin: 0,
                                    padding: `0 ${settings.padding ?? 20}px ${settings.padding ?? 20}px`,
                                    fontSize: settings.contentFontSize ?? 14,
                                    lineHeight: 1.6,
                                    color: settings.contentColor ?? "#64748b",
                                }}
                            >
                                {item.content}
                            </p>
                        </div>

                    </div>
                );
            })}

        </div>
    );
}


// =================================================
// CONTACT FORM WIDGET ("Contact Us" form on one side,
// Google Map + address/phone/email on the other).
//
// In the builder canvas (isEditing) the fields stay
// read-only preview placeholders, same as before — typing
// into them shouldn't fight with drag/select. On the live
// published page (isEditing = false) they become a real
// controlled form that posts to our own Laravel backend,
// which emails settings.recipientEmail via Mail::to()
// (see App\Http\Controllers\Api\ContactFormController).
// =================================================

type ContactFormStatus = "idle" | "sending" | "success" | "error";

function ContactFormWidget(
    { widget, outerMarginStyle, isEditing = false }:
    { widget: Widget; outerMarginStyle?: CSSProperties; isEditing?: boolean }
) {

    const settings = widget.content.contactForm;

    const [fields, setFields] = useState({ name: "", email: "", message: "" });
    const [status, setStatus] = useState<ContactFormStatus>("idle");

    function updateField(key: keyof typeof fields, value: string) {
        setFields((f) => ({ ...f, [key]: value }));
    }

    async function handleSubmit(event: FormEvent) {
        event.preventDefault();

        if (!settings?.recipientEmail) {
            // Nothing configured in the Properties panel yet —
            // fail loudly in the console rather than silently
            // pretending the message went somewhere.
            console.error(
                "Contact form: no recipient email set on this widget " +
                "(Properties panel > Submit Button > Send Submissions To)."
            );
            setStatus("error");
            return;
        }

        setStatus("sending");

        try {
            await api.post("/public/contact-form", {
                recipient_email: settings.recipientEmail,
                name: fields.name,
                email: fields.email,
                message: fields.message,
            });

            setStatus("success");
            setFields({ name: "", email: "", message: "" });

        } catch (error) {
            console.error("Contact form submission failed:", error);
            setStatus("error");
        }
    }

    if (!settings) {
        return (
            <div
                style={{
                    minHeight: 100,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    backgroundColor: "#f1f5f9",
                    border: "2px dashed #cbd5e1",
                    color: "#94a3b8",
                    fontSize: 14,
                }}
            >
                Set up the contact form in the Properties panel.
            </div>
        );
    }

    const labelStyle: CSSProperties = {
        display: "block",
        marginBottom: 8,
        fontSize: 14,
        fontWeight: 600,
        color: settings.labelColor ?? "#0f172a",
    };

    const inputStyle: CSSProperties = {
        width: "100%",
        maxWidth: settings.maxFieldWidth ?? 480,
        boxSizing: "border-box",
        padding: "12px 14px",
        border: `1px solid ${settings.inputBorderColor ?? "#0f172a"}`,
        borderRadius: settings.borderRadius ?? 4,
        fontSize: 14,
        color: settings.inputTextColor ?? "#0f172a",
        backgroundColor: settings.inputBackgroundColor ?? "#ffffff",
        fontFamily: "inherit",
        outline: "none",
    };

    const formWidth = settings.formColumnWidth ?? 45;
    const isReversed = settings.layoutOrder === "form-right";

    // Horizontal placement of the whole (possibly capped-width) block
    // within the section.
    const containerJustify =
        settings.containerAlign === "center" ? "center"
            : settings.containerAlign === "right" ? "flex-end"
                : "flex-start";

    // Cross-axis alignment between the form column and the map column
    // — defaults to top-aligned, same as before this option existed.
    const crossAlign =
        settings.verticalAlign === "center" ? "center"
            : settings.verticalAlign === "bottom" ? "flex-end"
                : "flex-start";

    return (
        <div
            style={{
                // This is the general Style-tab margin (padding/margin,
                // per-side, responsive) — previously computed by the
                // caller but never applied here, so changing it in the
                // Spacing panel had no visible effect on this widget.
                ...outerMarginStyle,
                display: "flex",
                justifyContent: containerJustify,
            }}
        >
        <div
            style={{
                width: "100%",
                maxWidth: settings.containerMaxWidth || undefined,
                display: "flex",
                flexDirection: isReversed ? "row-reverse" : "row",
                flexWrap: "wrap",
                gap: settings.columnGap ?? 40,
                alignItems: crossAlign,
            }}
        >

            {/* ============ FORM SIDE ============ */}

            <div
                style={{
                    flex: `1 1 ${formWidth}%`,
                    minWidth: 260,
                }}
            >

                {settings.heading && (
                    <h2
                        style={{
                            margin: "0 0 20px 0",
                            fontSize: settings.headingFontSize ?? 32,
                            fontWeight: 700,
                            color: settings.headingColor ?? "#0f172a",
                        }}
                    >
                        {settings.heading}
                    </h2>
                )}

                {isEditing ? (
                    <div
                        onClick={(event) => event.stopPropagation()}
                        style={{ display: "flex", flexDirection: "column", gap: 18 }}
                    >

                        <div>
                            <label style={labelStyle}>Your Name</label>
                            <input
                                type="text"
                                placeholder={settings.namePlaceholder ?? "Name"}
                                style={inputStyle}
                                readOnly
                            />
                        </div>

                        <div>
                            <label style={labelStyle}>Email Address</label>
                            <input
                                type="email"
                                placeholder={settings.emailPlaceholder ?? "example@example.com"}
                                style={inputStyle}
                                readOnly
                            />
                        </div>

                        <div>
                            <label style={labelStyle}>Message</label>
                            <textarea
                                placeholder={settings.messagePlaceholder ?? "I would like to ask..."}
                                rows={5}
                                style={{ ...inputStyle, resize: "vertical", fontFamily: "inherit" }}
                                readOnly
                            />
                        </div>

                        <button
                            type="button"
                            style={{
                                width: "fit-content",
                                padding: "12px 28px",
                                border: "none",
                                borderRadius: settings.borderRadius ?? 4,
                                backgroundColor: settings.submitColor ?? "#111111",
                                color: settings.submitTextColor ?? "#ffffff",
                                fontSize: 14,
                                fontWeight: 600,
                                cursor: "pointer",
                                fontFamily: "inherit",
                            }}
                        >
                            {settings.submitText ?? "Submit"}
                        </button>

                    </div>
                ) : (
                    <form
                        onSubmit={handleSubmit}
                        style={{ display: "flex", flexDirection: "column", gap: 18 }}
                    >

                        <div>
                            <label style={labelStyle}>Your Name</label>
                            <input
                                type="text"
                                name="name"
                                placeholder={settings.namePlaceholder ?? "Name"}
                                style={inputStyle}
                                value={fields.name}
                                onChange={(e) => updateField("name", e.target.value)}
                                required
                            />
                        </div>

                        <div>
                            <label style={labelStyle}>Email Address</label>
                            <input
                                type="email"
                                name="email"
                                placeholder={settings.emailPlaceholder ?? "example@example.com"}
                                style={inputStyle}
                                value={fields.email}
                                onChange={(e) => updateField("email", e.target.value)}
                                required
                            />
                        </div>

                        <div>
                            <label style={labelStyle}>Message</label>
                            <textarea
                                name="message"
                                placeholder={settings.messagePlaceholder ?? "I would like to ask..."}
                                rows={5}
                                style={{ ...inputStyle, resize: "vertical", fontFamily: "inherit" }}
                                value={fields.message}
                                onChange={(e) => updateField("message", e.target.value)}
                                required
                            />
                        </div>

                        <button
                            type="submit"
                            disabled={status === "sending"}
                            style={{
                                width: "fit-content",
                                padding: "12px 28px",
                                border: "none",
                                borderRadius: settings.borderRadius ?? 4,
                                backgroundColor: settings.submitColor ?? "#111111",
                                color: settings.submitTextColor ?? "#ffffff",
                                fontSize: 14,
                                fontWeight: 600,
                                cursor: status === "sending" ? "default" : "pointer",
                                opacity: status === "sending" ? 0.7 : 1,
                                fontFamily: "inherit",
                            }}
                        >
                            {status === "sending" ? "Sending…" : (settings.submitText ?? "Submit")}
                        </button>

                        {status === "success" && (
                            <p style={{ margin: 0, fontSize: 13, color: "#16a34a" }}>
                                Thanks — your message has been sent.
                            </p>
                        )}

                        {status === "error" && (
                            <p style={{ margin: 0, fontSize: 13, color: "#dc2626" }}>
                                Something went wrong sending your message. Please try again.
                            </p>
                        )}

                    </form>
                )}

            </div>

            {/* ============ DIVIDER ============ */}

            {settings.showDivider && (
                <div
                    style={{
                        alignSelf: "stretch",
                        width: settings.dividerWidth ?? 1,
                        backgroundColor: settings.dividerColor ?? "#e2e8f0",
                        flexShrink: 0,
                    }}
                />
            )}

            {/* ============ MAP + DETAILS SIDE ============ */}

            <div
                style={{
                    flex: `1 1 ${100 - formWidth}%`,
                    minWidth: 260,
                    marginTop: settings.mapMarginTop ?? 0,
                    marginBottom: settings.mapMarginBottom ?? 0,
                    marginLeft: settings.mapMarginLeft ?? 0,
                    marginRight: settings.mapMarginRight ?? 0,
                }}
            >

                {settings.mapEmbedUrl ? (
                    <iframe
                        src={settings.mapEmbedUrl}
                        width="100%"
                        height={settings.mapHeight ?? 330}
                        style={{ border: 0, display: "block", borderRadius: settings.borderRadius ?? 4 }}
                        loading="lazy"
                        title="Location map"
                    />
                ) : (
                    <div
                        style={{
                            width: "100%",
                            height: settings.mapHeight ?? 330,
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                            backgroundColor: "#f1f5f9",
                            border: "2px dashed #cbd5e1",
                            color: "#94a3b8",
                            fontSize: 14,
                            boxSizing: "border-box",
                        }}
                    >
                        Add an address in the Properties panel
                    </div>
                )}

                <div
                    style={{
                        marginTop: 16,
                        display: "grid",
                        gridTemplateColumns: "auto 1fr",
                        rowGap: 6,
                        columnGap: 10,
                        fontSize: 14,
                    }}
                >

                    {settings.address && (
                        <>
                            <span style={{ color: settings.detailsLabelColor ?? "#64748b" }}>Address</span>
                            <span style={{ fontWeight: 700, color: settings.detailsTextColor ?? "#0f172a" }}>
                                {settings.address}
                            </span>
                        </>
                    )}

                    {settings.phone && (
                        <>
                            <span style={{ color: settings.detailsLabelColor ?? "#64748b" }}>Phone</span>
                            <span style={{ fontWeight: 700, color: settings.detailsTextColor ?? "#0f172a" }}>
                                {settings.phone}
                            </span>
                        </>
                    )}

                    {settings.email && (
                        <>
                            <span style={{ color: settings.detailsLabelColor ?? "#64748b" }}>Email</span>
                            <span style={{ fontWeight: 700, color: settings.detailsTextColor ?? "#0f172a" }}>
                                {settings.email}
                            </span>
                        </>
                    )}

                </div>

            </div>

        </div>
        </div>
    );
}


function WidgetRenderer({
    widget,
    selected,
    onSelect,
    device = "desktop",
    previewAnimation = false,
    previewTick = 0,
    selectedWidgetId = null,
    onSelectWidget,
    previewWidgetId = null,
    isEditing = false,
}: WidgetRendererProps) {

    const [
        animationKey,
        setAnimationKey,
    ] = useState(0);


    // =================================================
    // SCROLL-INTO-VIEW GATE FOR ENTRANCE ANIMATIONS
    //
    // Widgets used to kick off their entrance animation
    // (fadeIn, slideInUp, etc.) the instant they mounted —
    // so anything below the fold had already "played" its
    // animation before the user ever scrolled to it. This
    // watches the widget's own wrapper with an
    // IntersectionObserver and only allows the animation
    // once the wrapper has actually entered the viewport.
    // Once it has, we stop observing — the animation is a
    // one-shot entrance effect, not something that should
    // replay every time it scrolls in and out.
    // =================================================

    const widgetWrapperRef = useRef<HTMLDivElement | null>(null);

    const [
        hasEnteredViewport,
        setHasEnteredViewport,
    ] = useState(false);

    useEffect(() => {

        const node = widgetWrapperRef.current;

        if (!node) {

            return;
        }

        // Nothing to gate — skip setting up an observer entirely.
        if (!widget.styles.animation?.type
            || widget.styles.animation.type === "none") {

            return;
        }

        const observer = new IntersectionObserver(
            (entries) => {

                entries.forEach((entry) => {

                    if (entry.isIntersecting) {

                        setHasEnteredViewport(true);

                        observer.disconnect();
                    }
                });
            },
            {
                threshold: 0.15,
            }
        );

        observer.observe(node);

        return () => observer.disconnect();

    }, [widget.styles.animation?.type]);


    // =================================================
    // BUTTON INTERACTION STATE (hover / press / ripples)
    // Only read by renderButton(), but declared here —
    // rather than inside that function — so these hooks
    // are always called in the same order regardless of
    // widget.type.
    // =================================================

    const [
        isButtonHovered,
        setIsButtonHovered,
    ] = useState(false);

    const [
        isButtonActive,
        setIsButtonActive,
    ] = useState(false);

    const [
        buttonRipples,
        setButtonRipples,
    ] = useState<{ id: number; x: number; y: number }[]>([]);

    const rippleIdRef = useRef(0);


    // =================================================
    // ANIMATION PREVIEW
    // =================================================

    useEffect(() => {

        if (previewAnimation) {

            setAnimationKey(
                previous => previous + 1
            );

        }

    }, [previewAnimation, previewTick]);


    // =================================================
    // RESPONSIVE VALUE
    // =================================================

    function getResponsiveValue<T>(
        value: T | undefined,
        responsive:
            | {
                desktop?: T;
                tablet?: T;
                mobile?: T;
            }
            | undefined
    ): T | undefined {

        if (!responsive) {
            return value;
        }

        const deviceValue =
            responsive[device];

        if (
            deviceValue !== undefined
        ) {
            return deviceValue;
        }

        // A tablet-only override should still apply on mobile if no
        // mobile-specific value was ever set — same cascade the
        // column width/visibility helpers use, so "set it once for
        // tablet" behaves consistently everywhere in the builder.
        if (device === "mobile" && responsive.tablet !== undefined) {
            return responsive.tablet;
        }

        if (responsive.desktop !== undefined) {
            return responsive.desktop;
        }

        return value;
    }


    // =================================================
    // VALUES
    // =================================================

    const fontSize =
        getResponsiveValue(
            widget.styles.fontSize,
            widget.styles.responsive?.fontSize
        );


    const padding =
        getResponsiveValue(
            widget.styles.padding,
            widget.styles.responsive?.padding
        );


    const margin =
        getResponsiveValue(
            widget.styles.margin,
            widget.styles.responsive?.margin
        );


    // =================================================
    // PER-SIDE SPACING (padding/margin top/bottom/left/
    // right). Each side falls back to the uniform value
    // above when no side-specific override is set, the
    // same way CSS longhand overrides shorthand — so
    // existing widgets that only ever set the uniform
    // padding/margin keep working unchanged.
    // =================================================

    function resolveSide(
        base: number | undefined,
        responsiveBase:
            | { desktop?: number; tablet?: number; mobile?: number }
            | undefined,
        uniformFallback: number | undefined
    ): number | undefined {

        const resolved =
            getResponsiveValue(base, responsiveBase);

        return resolved !== undefined
            ? resolved
            : uniformFallback;
    }

    const paddingTop = resolveSide(
        widget.styles.paddingTop,
        widget.styles.responsive?.paddingTop,
        padding
    );

    const paddingBottom = resolveSide(
        widget.styles.paddingBottom,
        widget.styles.responsive?.paddingBottom,
        padding
    );

    const paddingLeft = resolveSide(
        widget.styles.paddingLeft,
        widget.styles.responsive?.paddingLeft,
        padding
    );

    const paddingRight = resolveSide(
        widget.styles.paddingRight,
        widget.styles.responsive?.paddingRight,
        padding
    );

    const marginTop = resolveSide(
        widget.styles.marginTop,
        widget.styles.responsive?.marginTop,
        margin
    );

    const marginBottom = resolveSide(
        widget.styles.marginBottom,
        widget.styles.responsive?.marginBottom,
        margin
    );

    const marginLeft = resolveSide(
        widget.styles.marginLeft,
        widget.styles.responsive?.marginLeft,
        margin
    );

    const marginRight = resolveSide(
        widget.styles.marginRight,
        widget.styles.responsive?.marginRight,
        margin
    );

    // Any per-side override present means we render four
    // longhand properties instead of the shorthand, so a
    // single-side override doesn't get clobbered by the
    // shorthand also being present in the same style object.
    const hasCustomPadding =
        paddingTop !== undefined ||
        paddingBottom !== undefined ||
        paddingLeft !== undefined ||
        paddingRight !== undefined;

    const hasCustomMargin =
        marginTop !== undefined ||
        marginBottom !== undefined ||
        marginLeft !== undefined ||
        marginRight !== undefined;

    const paddingStyle: CSSProperties = hasCustomPadding
        ? {
            paddingTop: paddingTop !== undefined ? `${paddingTop}px` : undefined,
            paddingBottom: paddingBottom !== undefined ? `${paddingBottom}px` : undefined,
            paddingLeft: paddingLeft !== undefined ? `${paddingLeft}px` : undefined,
            paddingRight: paddingRight !== undefined ? `${paddingRight}px` : undefined,
        }
        : {
            padding: padding !== undefined ? `${padding}px` : undefined,
        };

    const marginStyle: CSSProperties = hasCustomMargin
        ? {
            marginTop: marginTop !== undefined ? `${marginTop}px` : undefined,
            marginBottom: marginBottom !== undefined ? `${marginBottom}px` : undefined,
            marginLeft: marginLeft !== undefined ? `${marginLeft}px` : undefined,
            marginRight: marginRight !== undefined ? `${marginRight}px` : undefined,
        }
        : {
            margin: margin !== undefined ? `${margin}px` : undefined,
        };


    const textAlign =
        getResponsiveValue(
            widget.styles.textAlign,
            widget.styles.responsive?.textAlign
        );


    const fontFamily =
        getResponsiveValue(
            widget.styles.fontFamily,
            widget.styles.responsive?.fontFamily
        );


    const display =
        getResponsiveValue(
            "block",
            widget.styles.responsive?.display
        );


    // =================================================
    // ANIMATION
    // =================================================

    const animation =
        widget.styles.animation;


    // Only actually hand the browser an animation-name once the
    // widget has scrolled into view — otherwise everything on the
    // page (including sections far below the fold) would animate
    // the moment the page mounts. An explicit "preview" click from
    // the Properties panel is allowed to play immediately, since
    // the user is deliberately looking at that widget right now.
    const animationName =
        animation?.type &&
        animation.type !== "none" &&
        (hasEnteredViewport || previewAnimation)
            ? animation.type
            : undefined;


    const animationDuration =
        animation?.duration
            ? `${animation.duration}ms`
            : undefined;


    const animationDelay =
        animation?.delay
            ? `${animation.delay}ms`
            : undefined;


    // =================================================
    // COMMON STYLE
    // =================================================

    const commonStyle:
        CSSProperties = {

        display,

        ...marginStyle,

        ...paddingStyle,

        fontFamily:
            fontFamily ?? "Arial",

        animationName,

        animationDuration,

        animationDelay,

        animationIterationCount:
            animation?.infinite
                ? "infinite"
                : 1,

        animationFillMode:
            animationName
                ? "both"
                : undefined,

        animationTimingFunction:
            "ease",

        boxSizing: "border-box",
    };


    // =================================================
    // HEADING
    // =================================================

    function renderHeading() {

        return renderStyledText(
            "h2",
            widget.content.text ?? "Heading",
            {
                ...commonStyle,

                fontSize:
                    fontSize ?? 36,

                fontWeight:
                    widget.styles.fontWeight
                    ?? 700,

                color:
                    widget.styles.color
                    ?? "#222222",

                textAlign:
                    textAlign ?? "left",
            },
            widget.styles.textOutline,
            widget.styles.textShadow
        );
    }


    // =================================================
    // TEXT
    // =================================================

    function renderText() {

        return renderStyledText(
            "p",
            widget.content.text ?? "Text",
            {
                ...commonStyle,

                fontSize:
                    fontSize ?? 16,

                fontWeight:
                    widget.styles.fontWeight
                    ?? 400,

                color:
                    widget.styles.color
                    ?? "#333333",

                textAlign:
                    textAlign ?? "left",
            },
            widget.styles.textOutline,
            widget.styles.textShadow
        );
    }


    // =================================================
    // RICH TEXT (WYSIWYG editor output)
    // =================================================

    function renderRichText() {

        const richText = widget.content.richText;

        if (!richText?.html) {
            return (
                <div
                    style={{
                        minHeight: 60,
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        backgroundColor: "#f1f5f9",
                        border: "2px dashed #cbd5e1",
                        color: "#94a3b8",
                        fontSize: 14,
                    }}
                >
                    Set up this widget in the Properties panel.
                </div>
            );
        }

        return renderStyledHtml(
            richText.html,
            {
                ...commonStyle,

                fontSize:
                    fontSize ?? 16,

                color:
                    widget.styles.color
                    ?? "#333333",

                textAlign:
                    textAlign ?? "left",
            },
            widget.styles.textOutline,
            widget.styles.textShadow
        );
    }


    // =================================================
    // IMAGE
    // =================================================

    function renderImage() {

        if (!widget.content.src) {

            return (

                <div
                    style={{

                        ...commonStyle,

                        width: "100%",

                        minHeight: "180px",

                        display: "flex",

                        alignItems: "center",

                        justifyContent: "center",

                        backgroundColor: "#f1f5f9",

                        border:
                            "2px dashed #cbd5e1",

                        color: "#94a3b8",

                        fontSize: "14px",

                    }}
                >

                    No image selected

                </div>
            );
        }


        return (

            <div
                style={{
                    ...commonStyle,
                    position: "relative",
                    width:
                        widget.styles.width
                        ?? "100%",
                    maxWidth: "100%",
                }}
            >
                <img
                    src={widget.content.src}

                    alt={
                        widget.content.alt
                        ?? "Image"
                    }

                    style={{
                        display: "block",
                        width: "100%",
                        height: "auto",
                        objectFit: "contain",
                    }}

                    onError={(event) => {

                        event.currentTarget.style.display =
                            "none";

                    }}
                />

                <ParticleLayer settings={widget.styles.particles} />
            </div>
        );
    }


    // =================================================
    // BUTTON
    // =================================================

    function renderButton() {

        const buttonEffects =
            widget.styles.buttonEffects;

        const shape =
            buttonEffects?.shape ?? "rounded";

        const hoverEffect =
            buttonEffects?.hoverEffect ?? "none";

        const clickEffect =
            buttonEffects?.clickEffect ?? "none";

        const transitionMs =
            buttonEffects?.transitionDuration ?? 200;

        const circleSize =
            buttonEffects?.circleSize ?? 56;

        const baseBackground =
            widget.styles.backgroundColor
            ?? "#222222";

        const baseColor =
            widget.styles.color
            ?? "#ffffff";


        // =============================================
        // SHAPE
        // =============================================

        function getShapeStyle(): CSSProperties {

            switch (shape) {

                case "pill":
                    return { borderRadius: 999 };

                case "square":
                    return { borderRadius: 0 };

                case "circle":
                    return {
                        borderRadius: "50%",
                        width: circleSize,
                        height: circleSize,
                        padding: 0,
                        display: "inline-flex",
                        alignItems: "center",
                        justifyContent: "center",
                    };

                case "rounded":
                default:
                    return {
                        borderRadius:
                            widget.styles.borderRadius
                            ?? 6,
                    };
            }
        }


        // =============================================
        // HOVER
        // =============================================

        function getHoverStyle(): CSSProperties {

            if (!isButtonHovered) {
                return {};
            }

            const style: CSSProperties = {};

            if (buttonEffects?.hoverColor) {
                style.backgroundColor = buttonEffects.hoverColor;
            }

            if (buttonEffects?.hoverTextColor) {
                style.color = buttonEffects.hoverTextColor;
            }

            switch (hoverEffect) {

                case "lift":
                    style.transform = "translateY(-3px)";
                    style.boxShadow = "0 8px 16px rgba(0, 0, 0, 0.2)";
                    break;

                case "scale":
                    style.transform = "scale(1.06)";
                    break;

                case "darken":
                    style.filter = "brightness(0.85)";
                    break;

                case "lighten":
                    style.filter = "brightness(1.15)";
                    break;

                case "shadow":
                    style.boxShadow = "0 10px 22px rgba(0, 0, 0, 0.25)";
                    break;

                case "glow":
                    style.boxShadow =
                        `0 0 18px ${buttonEffects?.hoverColor ?? baseBackground}`;
                    break;
            }

            return style;
        }


        // =============================================
        // CLICK / PRESS
        // =============================================

        function getActiveStyle(): CSSProperties {

            if (!isButtonActive) {
                return {};
            }

            switch (clickEffect) {

                case "shrink":
                    return { transform: "scale(0.93)" };

                case "press":
                    return { transform: "translateY(2px)" };

                default:
                    return {};
            }
        }

        function spawnRipple(
            event: MouseEvent<HTMLButtonElement>
        ) {

            if (clickEffect !== "ripple") {
                return;
            }

            const rect =
                event.currentTarget.getBoundingClientRect();

            const id = rippleIdRef.current++;

            const ripple = {
                id,
                x: event.clientX - rect.left,
                y: event.clientY - rect.top,
            };

            setButtonRipples(
                previous => [...previous, ripple]
            );

            // Ripple animation runs 650ms — drop it from state
            // afterward so the DOM doesn't accumulate old spans.
            setTimeout(() => {
                setButtonRipples(
                    previous =>
                        previous.filter(r => r.id !== id)
                );
            }, 650);
        }

        return (

            <div
                style={{

                    width: "100%",

                    display: "flex",

                    justifyContent:
                        textAlign === "center"
                            ? "center"
                            : textAlign === "right"
                            ? "flex-end"
                            : "flex-start",

                    ...marginStyle,

                }}
            >

                <button
                    type="button"

                    onMouseEnter={() =>
                        setIsButtonHovered(true)
                    }

                    onMouseLeave={() => {
                        setIsButtonHovered(false);
                        setIsButtonActive(false);
                    }}

                    onMouseDown={(event) => {
                        setIsButtonActive(true);
                        spawnRipple(event);
                    }}

                    onMouseUp={() =>
                        setIsButtonActive(false)
                    }

                    style={{

                        ...commonStyle,

                        position: "relative",

                        overflow:
                            clickEffect === "ripple"
                                ? "hidden"
                                : "visible",

                        display: "inline-block",

                        width: "auto",

                        color: baseColor,

                        backgroundColor: baseBackground,

                        fontSize:
                            fontSize ?? 16,

                        fontWeight:
                            widget.styles.fontWeight
                            ?? 600,

                        fontFamily:
                            fontFamily ?? "Arial",

                        ...(!hasCustomPadding
                            && padding === undefined
                            && shape !== "circle"
                            ? { padding: "12px" }
                            : {}),

                        border: "none",

                        cursor: "pointer",

                        textAlign:
                            textAlign ?? "center",

                        // Margin now lives on the wrapper div above
                        // (so it moves the button as a whole within
                        // the flex-aligned row); zeroed here so it
                        // isn't applied twice.
                        margin: 0,

                        animationName:
                            undefined,

                        transition:
                            `transform ${transitionMs}ms ease, `
                            + `box-shadow ${transitionMs}ms ease, `
                            + `background-color ${transitionMs}ms ease, `
                            + `color ${transitionMs}ms ease, `
                            + `filter ${transitionMs}ms ease`,

                        // Shape overrides borderRadius (and, for
                        // "circle", width/height/padding/display).
                        ...getShapeStyle(),

                        // Hover/press styling layers on top last so
                        // it always wins over the resting shape/color.
                        ...getHoverStyle(),

                        ...getActiveStyle(),
                    }}
                >

                    {renderStyledText(
                        "span",
                        widget.content.text ?? "Button",
                        {
                            color: "currentColor",
                            fontSize: "inherit",
                            fontWeight: "inherit",
                            fontFamily: "inherit",
                        },
                        widget.styles.textOutline,
                        widget.styles.textShadow,
                        "span"
                    )}

                    {clickEffect === "ripple"
                        && buttonRipples.map((ripple) => (

                        <span
                            key={ripple.id}
                            style={{
                                position: "absolute",
                                left: ripple.x,
                                top: ripple.y,
                                width: 0,
                                height: 0,
                                borderRadius: "50%",
                                backgroundColor: "rgba(255, 255, 255, 0.55)",
                                transform: "translate(-50%, -50%)",
                                animation: "widgetButtonRipple 650ms ease-out",
                                pointerEvents: "none",
                            }}
                        />
                    ))}

                </button>

                {clickEffect === "ripple" && (
                    <style>{`
                        @keyframes widgetButtonRipple {
                            from { width: 0; height: 0; opacity: 0.55; }
                            to { width: 240px; height: 240px; opacity: 0; }
                        }
                    `}</style>
                )}

            </div>
        );
    }


    // =================================================
    // OVERLAY TEXT
    // =================================================

    function renderOverlayText() {

        const overlay = widget.content.overlayText;

        if (!overlay) {
            return (
                <div
                    style={{
                        minHeight: 180,
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        backgroundColor: "#f1f5f9",
                        border: "2px dashed #cbd5e1",
                        color: "#94a3b8",
                        fontSize: 14,
                    }}
                >
                    Set up this widget in the Properties panel.
                </div>
            );
        }

        const bg = overlay.background;

        const backgroundStyle: CSSProperties = {};

        if (bg?.type === "gradient") {

            const direction = bg.gradientDirection ?? "to right";

            backgroundStyle.backgroundImage =
                `linear-gradient(${direction}, ${bg.gradientFrom ?? "#6366f1"}, ${bg.gradientTo ?? "#8b5cf6"})`;

        } else if (bg?.type === "image" && bg.imageUrl) {

            backgroundStyle.backgroundImage = `url(${bg.imageUrl})`;
            backgroundStyle.backgroundSize = bg.backgroundSize ?? "cover";
            backgroundStyle.backgroundPosition = bg.backgroundPosition ?? "center";
            backgroundStyle.backgroundRepeat = bg.backgroundRepeat ?? "no-repeat";

        } else {

            backgroundStyle.backgroundColor = bg?.color ?? "#1e293b";
        }

        const justifyContent =
            overlay.verticalAlign === "top"
                ? "flex-start"
                : overlay.verticalAlign === "bottom"
                ? "flex-end"
                : "center";

        const alignItems =
            overlay.textAlign === "left"
                ? "flex-start"
                : overlay.textAlign === "right"
                ? "flex-end"
                : "center";

        return (
            <div
                style={{
                    position: "relative",
                    width: "100%",
                    minHeight: overlay.minHeight ?? 400,
                    overflow: "hidden",
                    boxSizing: "border-box",
                    ...backgroundStyle,
                }}
            >

                <div
                    style={{
                        position: "absolute",
                        inset: 0,
                        backgroundColor: overlay.overlayColor ?? "#000000",
                        opacity: overlay.overlayOpacity ?? 0.45,
                    }}
                />

                <ParticleLayer settings={bg?.particles} />

                <div
                    key={animationKey}

                    style={{
                        position: "relative",
                        zIndex: 1,
                        display: "flex",
                        flexDirection: "column",
                        minHeight: overlay.minHeight ?? 400,
                        justifyContent,
                        alignItems,
                        textAlign: overlay.textAlign ?? "center",
                        padding: overlay.padding ?? 40,
                        boxSizing: "border-box",

                        animationName,
                        animationDuration,
                        animationDelay,
                        animationIterationCount: animation?.infinite ? "infinite" : 1,
                        animationFillMode: animationName ? "both" : undefined,
                        animationTimingFunction: "ease",
                    }}
                >

                    {overlay.imageUrl && (
                        <img
                            src={overlay.imageUrl}
                            alt={overlay.imageAlt ?? ""}
                            style={{
                                display: "block",
                                width: overlay.imageWidth ?? 120,
                                maxWidth: "100%",
                                height: "auto",
                                marginBottom: 18,
                                objectFit: "contain",
                            }}
                            onError={(event) => {
                                event.currentTarget.style.display = "none";
                            }}
                        />
                    )}

                    {overlay.title && renderStyledText(
                        "h2",
                        overlay.title,
                        {
                            margin: "0 0 14px",
                            fontSize: overlay.titleFontSize ?? 40,
                            color: overlay.textColor ?? "#ffffff",
                        },
                        overlay.titleOutline,
                        overlay.titleShadow
                    )}

                    {overlay.paragraph && (
                        <p
                            style={{
                                margin: overlay.buttonText ? "0 0 18px" : 0,
                                fontSize: overlay.paragraphFontSize ?? 18,
                                color: overlay.textColor ?? "#ffffff",
                                maxWidth: 640,
                            }}
                        >
                            {overlay.paragraph}
                        </p>
                    )}

                    {overlay.buttonText && (
                        <a
                            href={overlay.buttonUrl ?? "#"}
                            onClick={(event) => event.preventDefault()}
                            style={{
                                display: "inline-block",
                                padding: "12px 24px",
                                backgroundColor: overlay.buttonColor ?? "#2563eb",
                                color: overlay.buttonTextColor ?? "#ffffff",
                                borderRadius: 6,
                                textDecoration: "none",
                                fontSize: 15,
                                fontWeight: 600,
                            }}
                        >
                            {overlay.buttonText}
                        </a>
                    )}

                </div>

            </div>
        );
    }


    // =================================================
    // COLUMNS (nested layout widget)
    // =================================================

    function renderColumns() {

        const settings = widget.content.columns;

        if (!settings || settings.columns.length === 0) {
            return (
                <div
                    style={{
                        minHeight: 100,
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        backgroundColor: "#f1f5f9",
                        border: "2px dashed #cbd5e1",
                        color: "#94a3b8",
                        fontSize: 14,
                    }}
                >
                    Set up columns in the Properties panel.
                </div>
            );
        }

        const isVertical = settings.direction === "vertical";

        const alignItems =
            settings.verticalAlign === "top"
                ? "flex-start"
                : settings.verticalAlign === "bottom"
                ? "flex-end"
                : settings.verticalAlign === "center"
                ? "center"
                : "stretch";

        // "Stack on mobile" only makes sense when the columns are
        // laid out side by side to begin with — a "vertical" layout
        // is already one column per row on every device.
        const stackOnMobile = !isVertical
            && (settings.stackOnMobile ?? true)
            && device === "mobile";

        return (
            <div
                style={{
                    display: "flex",
                    flexDirection: isVertical ? "column" : "row",
                    flexWrap: stackOnMobile ? "wrap" : "nowrap",
                    alignItems,
                    gap: settings.gap ?? 16,
                    width: "100%",
                    boxSizing: "border-box",
                }}
            >

                {settings.columns.map((col: NestedColumn) => {

                    const columnWidth =
                        isVertical || stackOnMobile
                            ? "100%"
                            : `${col.width}%`;

                    return (
                        <div
                            key={col.id}
                            style={{
                                flex: `0 0 ${columnWidth}`,
                                maxWidth: columnWidth,
                                boxSizing: "border-box",
                            }}
                        >
                            <NestedDroppableColumn columnId={col.id} minHeight={80} background={col.styles?.background} isEditing={isEditing}>

                                {col.widgets.length === 0 ? (
                                    isEditing && (
                                        <div
                                            style={{
                                                minHeight: 60,
                                                display: "flex",
                                                alignItems: "center",
                                                justifyContent: "center",
                                                color: "#94a3b8",
                                                fontSize: 13,
                                                pointerEvents: "none",
                                            }}
                                        >
                                            Drop widget here
                                        </div>
                                    )
                                ) : (
                                    col.widgets.map((child) => (
                                        <WidgetRenderer
                                            key={child.id}
                                            widget={child}
                                            device={device}
                                            selected={selectedWidgetId === child.id}
                                            onSelect={() => onSelectWidget?.(child.id)}
                                            selectedWidgetId={selectedWidgetId}
                                            onSelectWidget={onSelectWidget}
                                            previewAnimation={previewWidgetId === child.id}
                                            previewWidgetId={previewWidgetId}
                                            previewTick={previewTick}
                                            isEditing={isEditing}
                                        />
                                    ))
                                )}

                            </NestedDroppableColumn>
                        </div>
                    );
                })}

            </div>
        );
    }


    // =================================================
    // OVERLAY CANVAS (background + freely overlapping
    // widgets — position comes from each child's own
    // styles.overlayPosition, set in the Properties panel)
    // =================================================

    function renderOverlayCanvas() {

        const settings = widget.content.overlayCanvas;

        if (!settings) {
            return (
                <div
                    style={{
                        minHeight: 100,
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        backgroundColor: "#f1f5f9",
                        border: "2px dashed #cbd5e1",
                        color: "#94a3b8",
                        fontSize: 14,
                    }}
                >
                    Set up the background in the Properties panel.
                </div>
            );
        }

        return (
            <OverlayCanvasDroppable
                canvasId={widget.id}
                minHeight={settings.minHeight ?? 400}
                background={settings.background}
                isEditing={isEditing}
            >

                {settings.widgets.length === 0 && isEditing && (
                    <div
                        style={{
                            position: "absolute",
                            inset: 0,
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                            color: "#e2e8f0",
                            fontSize: 13,
                            pointerEvents: "none",
                        }}
                    >
                        Drop widgets here to overlap them on the background
                    </div>
                )}

                {settings.widgets.map((child) => {

                    const position = child.styles.overlayPosition;

                    // Resolve x/y/width for the CURRENT preview
                    // device, cascading mobile -> tablet -> desktop
                    // (base) the same way column widths already do
                    // elsewhere in the builder — so repositioning a
                    // child for mobile doesn't require also setting
                    // a tablet value, and a tablet-only override
                    // still applies on mobile until overridden there.
                    const tabletOverride = position?.responsive?.tablet;
                    const mobileOverride = position?.responsive?.mobile;

                    const resolvedX =
                        device === "mobile"
                            ? mobileOverride?.x ?? tabletOverride?.x ?? position?.x ?? 10
                            : device === "tablet"
                            ? tabletOverride?.x ?? position?.x ?? 10
                            : position?.x ?? 10;

                    const resolvedY =
                        device === "mobile"
                            ? mobileOverride?.y ?? tabletOverride?.y ?? position?.y ?? 10
                            : device === "tablet"
                            ? tabletOverride?.y ?? position?.y ?? 10
                            : position?.y ?? 10;

                    const resolvedWidth =
                        device === "mobile"
                            ? mobileOverride?.width ?? tabletOverride?.width ?? position?.width
                            : device === "tablet"
                            ? tabletOverride?.width ?? position?.width
                            : position?.width;

                    // Same cascade as width — undefined at every level
                    // means "auto", i.e. size to content, which is
                    // also the default for a widget that's never had
                    // its height touched.
                    const resolvedHeight =
                        device === "mobile"
                            ? mobileOverride?.height ?? tabletOverride?.height ?? position?.height
                            : device === "tablet"
                            ? tabletOverride?.height ?? position?.height
                            : position?.height;

                    return (
                        <div
                            key={child.id}
                            style={{
                                position: "absolute",
                                left: `${resolvedX}%`,
                                top: `${resolvedY}%`,
                                width: resolvedWidth
                                    ? `min(${resolvedWidth}%, ${Math.max(100 - resolvedX, 5)}%)`
                                    : undefined,
                                maxWidth: "100%",
                                height: resolvedHeight
                                    ? `${resolvedHeight}%`
                                    : undefined,
                                // A fixed height needs somewhere for
                                // content taller than it to go —
                                // scroll it inside the box rather than
                                // spilling out over whatever's below.
                                overflow: resolvedHeight ? "auto" : undefined,
                                zIndex: position?.zIndex ?? 1,
                            }}
                        >
                            <WidgetRenderer
                                widget={child}
                                device={device}
                                selected={selectedWidgetId === child.id}
                                onSelect={() => onSelectWidget?.(child.id)}
                                selectedWidgetId={selectedWidgetId}
                                onSelectWidget={onSelectWidget}
                                previewAnimation={previewWidgetId === child.id}
                                previewWidgetId={previewWidgetId}
                                previewTick={previewTick}
                                isEditing={isEditing}
                            />
                        </div>
                    );
                })}

            </OverlayCanvasDroppable>
        );
    }


    // =================================================
    // RENDER
    // =================================================

    function renderWidget() {

        switch (widget.type) {

            case "heading":
                return renderHeading();

            case "text":
                return renderText();

            case "image":
                return renderImage();

            case "button":
                return renderButton();

            case "carousel":
                return <CarouselWidget widget={widget} outerMarginStyle={marginStyle} />;

            case "overlay-text":
                return renderOverlayText();

            case "columns":
                return renderColumns();

            case "hover-card":
                return <HoverCardWidget widget={widget} />;

            case "rich-text":
                return renderRichText();

            case "overlay-canvas":
                return renderOverlayCanvas();

            case "accordion":
                return <AccordionWidget widget={widget} />;

            case "contact-form":
                return <ContactFormWidget widget={widget} outerMarginStyle={marginStyle} isEditing={isEditing} />;

            default:
                return null;
        }
    }


    // =================================================
    // WRAPPER ANIMATION
    //
    // Most widgets animate as a single block, so the
    // animation is applied to the outer wrapper below.
    // Overlay Text is the exception: its background
    // image should stay put while only the text/button
    // layer animates on top of it, so that widget wires
    // animationName/animationDuration/etc. onto its own
    // inner content div instead (see renderOverlayText)
    // and the wrapper below skips animating entirely.
    // =================================================

    const animatesInternally = widget.type === "overlay-text";

    const wrapperAnimationStyle:
        CSSProperties = animatesInternally
        ? {}
        : {

        animationName:
            animationName,

        animationDuration:
            animationDuration,

        animationDelay:
            animationDelay,

        animationIterationCount:
            animation?.infinite
                ? "infinite"
                : 1,

        animationFillMode:
            animationName
                ? "both"
                : undefined,

        animationTimingFunction:
            "ease",

    };


    // =================================================
    // MAIN
    // =================================================

    return (

        <div
            key={animatesInternally ? "static-wrap" : animationKey}

            ref={widgetWrapperRef}

            onClick={(event) => {

                event.stopPropagation();

                onSelect();
            }}

            style={{

                position: "relative",

                display:
                    display === "none"
                        ? "none"
                        : "block",

                outline:
                    selected
                        ? "2px solid #2563eb"
                        : "none",

                outlineOffset:
                    selected
                        ? "2px"
                        : "0",

                cursor: "pointer",

                marginBottom: "10px",

                ...wrapperAnimationStyle,

            }}
        >

            {renderWidget()}

        </div>
    );
}


export default WidgetRenderer;