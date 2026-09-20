import type {
    Widget,
    CarouselSlide,
    CarouselSettings,
    WidgetAnimation,
} from "../types/builder";

import { createId } from "../utils/createID";

import {
    fieldRow,
    inputStyle,
    selectStyle,
    sectionTitle,
    colorRow,
    animationSection,
    textEffectsSection,
    labelStyle,
} from "./panelHelpers";

interface CarouselPanelProps {
    widget: Widget;
    updateContent: (key: string, value: unknown) => void;
    updateAnimation: (key: string, value: unknown) => void;
    onPreviewAnimation?: () => void;
}

const defaultCarousel: CarouselSettings = {
    slides: [],
    autoplay: false,
    autoplayDelay: 4000,
    showArrows: true,
    showDots: true,
    transition: "slide",
    height: 420,
};

function emptySlide(): CarouselSlide {
    return {
        id: createId("slide"),
        slideType: "image",
        imageUrl: "",
        title: "New Slide",
        paragraph: "",
        overlayColor: "#000000",
        overlayOpacity: 0.35,
    };
}

function emptyCardDefaults(): Partial<CarouselSlide> {
    return {
        quoteText: "What our customers are saying...",
        authorName: "Customer Name",
        authorRole: "Role / Company",
        cardBackgroundColor: "#ffffff",
        cardTextColor: "#334155",
        cardAuthorColor: "#0f172a",
        cardQuoteMarkColor: "#0f172a",
    };
}

const miniBtnStyle = {
    padding: "4px 9px",
    fontSize: 12,
    border: "1px solid #cbd5e1",
    borderRadius: 4,
    backgroundColor: "#ffffff",
    cursor: "pointer",
};

export function CarouselPanel({
    widget,
    updateContent,
    updateAnimation,
    onPreviewAnimation,
}: CarouselPanelProps) {

    const carousel: CarouselSettings =
        widget.content.carousel ?? defaultCarousel;

    const animation: WidgetAnimation | undefined = widget.styles.animation;

    function updateCarousel(patch: Partial<CarouselSettings>) {
        updateContent("carousel", { ...carousel, ...patch });
    }

    function updateSlide(slideId: string, patch: Partial<CarouselSlide>) {
        updateCarousel({
            slides: carousel.slides.map((s) =>
                s.id === slideId ? { ...s, ...patch } : s
            ),
        });
    }

    function addSlide() {
        updateCarousel({ slides: [...carousel.slides, emptySlide()] });
    }

    function removeSlide(slideId: string) {
        updateCarousel({
            slides: carousel.slides.filter((s) => s.id !== slideId),
        });
    }

    function moveSlide(index: number, direction: -1 | 1) {
        const newIndex = index + direction;

        if (newIndex < 0 || newIndex >= carousel.slides.length) {
            return;
        }

        const next = [...carousel.slides];
        const [moved] = next.splice(index, 1);
        next.splice(newIndex, 0, moved);

        updateCarousel({ slides: next });
    }

    function handleSlideImageUpload(slideId: string, file: File) {
        const reader = new FileReader();

        reader.onload = () => {
            updateSlide(slideId, { imageUrl: String(reader.result) });
        };

        reader.readAsDataURL(file);
    }

    return (
        <>
            {sectionTitle("Carousel Settings")}

            <label style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 13, color: "#475569", cursor: "pointer", marginBottom: 14 }}>
                <input
                    type="checkbox"
                    checked={carousel.autoplay ?? false}
                    onChange={(e) => updateCarousel({ autoplay: e.target.checked })}
                />
                Autoplay
            </label>

            {carousel.autoplay && fieldRow("Autoplay Delay (ms)",
                <input
                    type="number"
                    min={500}
                    step={500}
                    value={carousel.autoplayDelay ?? 4000}
                    onChange={(e) => updateCarousel({ autoplayDelay: Number(e.target.value) })}
                    style={inputStyle}
                />
            )}

            <label style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 13, color: "#475569", cursor: "pointer", marginBottom: 10 }}>
                <input
                    type="checkbox"
                    checked={carousel.showArrows ?? true}
                    onChange={(e) => updateCarousel({ showArrows: e.target.checked })}
                />
                Show arrows
            </label>

            <label style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 13, color: "#475569", cursor: "pointer", marginBottom: 14 }}>
                <input
                    type="checkbox"
                    checked={carousel.showDots ?? true}
                    onChange={(e) => updateCarousel({ showDots: e.target.checked })}
                />
                Show dots
            </label>

            {fieldRow("Transition",
                <select
                    value={carousel.transition ?? "slide"}
                    onChange={(e) => updateCarousel({ transition: e.target.value as CarouselSettings["transition"] })}
                    style={selectStyle}
                >
                    <option value="slide">Slide</option>
                    <option value="fade">Fade</option>
                </select>
            )}

            {fieldRow("Height (px)",
                <input
                    type="number"
                    min={100}
                    value={carousel.height ?? 420}
                    onChange={(e) => updateCarousel({ height: Number(e.target.value) })}
                    style={inputStyle}
                />
            )}

            {colorRow("Background Color", carousel.backgroundColor ?? "#0f172a", (v) => updateCarousel({ backgroundColor: v }))}

            {sectionTitle(`Slides (${carousel.slides.length})`)}

            {carousel.slides.map((slide, index) => (

                <div
                    key={slide.id}
                    style={{
                        border: "1px solid #e2e8f0",
                        borderRadius: 8,
                        padding: 14,
                        marginBottom: 14,
                    }}
                >

                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
                        <strong style={{ fontSize: 13, color: "#0f172a" }}>Slide {index + 1}</strong>

                        <div style={{ display: "flex", gap: 6 }}>
                            <button type="button" onClick={() => moveSlide(index, -1)} disabled={index === 0} style={miniBtnStyle}>↑</button>
                            <button type="button" onClick={() => moveSlide(index, 1)} disabled={index === carousel.slides.length - 1} style={miniBtnStyle}>↓</button>
                            <button type="button" onClick={() => removeSlide(slide.id)} style={{ ...miniBtnStyle, color: "#dc2626", borderColor: "#dc2626" }}>Remove</button>
                        </div>
                    </div>

                    {fieldRow("Slide Type",
                        <select
                            value={slide.slideType ?? "image"}
                            onChange={(e) => {
                                const nextType = e.target.value as CarouselSlide["slideType"];
                                if (nextType === "card" && !slide.quoteText && !slide.authorName) {
                                    updateSlide(slide.id, { slideType: nextType, ...emptyCardDefaults() });
                                } else {
                                    updateSlide(slide.id, { slideType: nextType });
                                }
                            }}
                            style={selectStyle}
                        >
                            <option value="image">Image</option>
                            <option value="card">Card (quote/testimonial)</option>
                        </select>,
                        10
                    )}

                    {(slide.slideType ?? "image") === "image" ? (
                        <>
                            {fieldRow("Upload Image",
                                <input
                                    type="file"
                                    accept="image/*"
                                    onChange={(e) => {
                                        const file = e.target.files?.[0];
                                        if (file) {
                                            handleSlideImageUpload(slide.id, file);
                                        }
                                    }}
                                    style={{ width: "100%", fontSize: 13 }}
                                />,
                                8
                            )}

                            {fieldRow("Image URL",
                                <input
                                    type="text"
                                    value={slide.imageUrl ?? ""}
                                    onChange={(e) => updateSlide(slide.id, { imageUrl: e.target.value })}
                                    placeholder="https://example.com/image.jpg"
                                    style={inputStyle}
                                />,
                                8
                            )}

                            {fieldRow("Title",
                                <input
                                    type="text"
                                    value={slide.title ?? ""}
                                    onChange={(e) => updateSlide(slide.id, { title: e.target.value })}
                                    style={inputStyle}
                                />,
                                8
                            )}

                            {fieldRow("Paragraph",
                                <textarea
                                    rows={2}
                                    value={slide.paragraph ?? ""}
                                    onChange={(e) => updateSlide(slide.id, { paragraph: e.target.value })}
                                    style={{ ...inputStyle, resize: "vertical" }}
                                />,
                                8
                            )}

                            {colorRow("Overlay Color", slide.overlayColor ?? "#000000", (v) => updateSlide(slide.id, { overlayColor: v }))}

                            {fieldRow("Overlay Opacity",
                                <input
                                    type="range"
                                    min={0}
                                    max={1}
                                    step={0.05}
                                    value={slide.overlayOpacity ?? 0.35}
                                    onChange={(e) => updateSlide(slide.id, { overlayOpacity: Number(e.target.value) })}
                                    style={{ width: "100%" }}
                                />,
                                4
                            )}
                        </>
                    ) : (
                        <>
                            {fieldRow("Quote Text",
                                <textarea
                                    rows={3}
                                    value={slide.quoteText ?? ""}
                                    onChange={(e) => updateSlide(slide.id, { quoteText: e.target.value })}
                                    style={{ ...inputStyle, resize: "vertical" }}
                                />,
                                8
                            )}

                            {fieldRow("Author Name",
                                <input
                                    type="text"
                                    value={slide.authorName ?? ""}
                                    onChange={(e) => updateSlide(slide.id, { authorName: e.target.value })}
                                    style={inputStyle}
                                />,
                                8
                            )}

                            {fieldRow("Author Role",
                                <input
                                    type="text"
                                    value={slide.authorRole ?? ""}
                                    onChange={(e) => updateSlide(slide.id, { authorRole: e.target.value })}
                                    placeholder="e.g. Homeowner"
                                    style={inputStyle}
                                />,
                                8
                            )}

                            {colorRow("Card Background", slide.cardBackgroundColor ?? "#ffffff", (v) => updateSlide(slide.id, { cardBackgroundColor: v }))}

                            {colorRow("Quote Text Color", slide.cardTextColor ?? "#334155", (v) => updateSlide(slide.id, { cardTextColor: v }))}

                            {colorRow("Author Name Color", slide.cardAuthorColor ?? "#0f172a", (v) => updateSlide(slide.id, { cardAuthorColor: v }))}

                            {colorRow("Quote Mark Color", slide.cardQuoteMarkColor ?? "#0f172a", (v) => updateSlide(slide.id, { cardQuoteMarkColor: v }))}
                        </>
                    )}

                    <div style={{ marginTop: 6 }}>
                        <label style={labelStyle}>
                            Text Effects — {(slide.slideType ?? "image") === "card" ? "Author Name" : "Title"}
                        </label>

                        {textEffectsSection(
                            slide.titleOutline,
                            slide.titleShadow,
                            (key, value) => updateSlide(slide.id, {
                                titleOutline: { ...slide.titleOutline, [key]: value },
                            }),
                            (key, value) => updateSlide(slide.id, {
                                titleShadow: { ...slide.titleShadow, [key]: value },
                            })
                        )}
                    </div>

                </div>
            ))}

            <button
                type="button"
                onClick={addSlide}
                style={{
                    width: "100%",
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
                + Add Slide
            </button>

            {animationSection(animation, updateAnimation, onPreviewAnimation)}
        </>
    );
}

export default CarouselPanel;
