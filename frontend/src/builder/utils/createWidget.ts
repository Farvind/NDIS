import type {
    Widget,
    WidgetType,
} from "../types/builder";

import { createId } from "./createID";


export function createWidget(
    type: WidgetType
): Widget {

    const defaultAnimation = {
        type: "none" as const,
        duration: 600,
        delay: 0,
        infinite: false,
    };

    switch (type) {

        // =================================================
        // HEADING
        // =================================================

        case "heading":
            return {
                id: createId("widget"),
                type: "heading",
                content: {
                    text: "New Heading",
                },
                styles: {
                    fontSize: 36,
                    fontWeight: 700,
                    fontFamily: "Arial",
                    textAlign: "left",
                    color: "#222222",
                    animation: defaultAnimation,
                },
            };


        // =================================================
        // TEXT
        // =================================================

        case "text":
            return {
                id: createId("widget"),
                type: "text",
                content: {
                    text: "Add your text here...",
                },
                styles: {
                    fontSize: 16,
                    fontWeight: 400,
                    fontFamily: "Arial",
                    textAlign: "left",
                    color: "#333333",
                    animation: defaultAnimation,
                },
            };


        // =================================================
        // PARAGRAPH
        // =================================================

        case "paragraph":
            return {
                id: createId("widget"),
                type: "paragraph",
                content: {
                    text: "Enter your paragraph text here. You can customise the font size, weight, colour, alignment, line height, and spacing.",
                },
                styles: {
                    fontSize: 16,
                    fontWeight: 400,
                    fontFamily: "Arial",
                    textAlign: "left",
                    color: "#333333",
                    lineHeight: 1.7,
                    paddingTop: 0,
                    paddingBottom: 0,
                    paddingLeft: 0,
                    paddingRight: 0,
                    marginTop: 0,
                    marginBottom: 16,
                    animation: defaultAnimation,
                },
            };


        // =================================================
        // IMAGE
        // =================================================

        case "image":
            return {
                id: createId("widget"),
                type: "image",
                content: {
                    src: "",
                    alt: "Image",
                },
                styles: {
                    width: "100%",
                    animation: defaultAnimation,
                },
            };


        // =================================================
        // BUTTON
        // =================================================

        case "button":
            return {
                id: createId("widget"),
                type: "button",
                content: {
                    text: "Click Me",
                    url: "#",
                },
                styles: {
                    color: "#ffffff",
                    backgroundColor: "#222222",
                    fontSize: 16,
                    fontWeight: 600,
                    fontFamily: "Arial",
                    padding: 12,
                    textAlign: "center",
                    borderRadius: 6,
                    animation: defaultAnimation,
                },
            };


        // =================================================
        // CAROUSEL
        // =================================================

        case "carousel":
            return {
                id: createId("widget"),
                type: "carousel",
                content: {
                    carousel: {
                        slides: [
                            {
                                id: createId("slide"),
                                imageUrl: "",
                                title: "Slide One",
                                paragraph: "Add a short description for this slide.",
                                overlayColor: "#000000",
                                overlayOpacity: 0.35,
                            },
                            {
                                id: createId("slide"),
                                imageUrl: "",
                                title: "Slide Two",
                                paragraph: "Another great slide with your content.",
                                overlayColor: "#000000",
                                overlayOpacity: 0.35,
                            },
                        ],
                        autoplay: false,
                        autoplayDelay: 4000,
                        showArrows: true,
                        showDots: true,
                        transition: "slide",
                        height: 420,
                    },
                },
                styles: {
                    animation: defaultAnimation,
                },
            };


        // =================================================
        // OVERLAY TEXT
        // =================================================

        case "overlay-text":
            return {
                id: createId("widget"),
                type: "overlay-text",
                content: {
                    overlayText: {
                        backgroundUrl: "",
                        backgroundType: "solid",
                        background: {
                            type: "solid",
                            color: "#1e293b",
                        },
                        overlayColor: "#000000",
                        overlayOpacity: 0.45,
                        title: "Your Title Here",
                        paragraph: "Add a compelling description to support your heading.",
                        textColor: "#ffffff",
                        textAlign: "center",
                        verticalAlign: "center",
                        minHeight: 400,
                        padding: 40,
                        titleFontSize: 40,
                        paragraphFontSize: 18,
                    },
                },
                styles: {
                    animation: defaultAnimation,
                },
            };


        // =================================================
        // OVERLAY BG
        // =================================================

        case "overlay-bg":
            return {
                id: createId("widget"),
                type: "overlay-bg",
                content: {
                    overlayBg: {
                        background: {
                            type: "gradient",
                            gradientType: "linear",
                            gradientFrom: "#6366f1",
                            gradientTo: "#8b5cf6",
                            gradientDirection: "to right",
                        },
                        minHeight: 300,
                    },
                },
                styles: {
                    animation: defaultAnimation,
                },
            };


        // =================================================
        // COLUMNS (nested layout container)
        // =================================================

        case "columns":
            return {
                id: createId("widget"),
                type: "columns",
                content: {
                    columns: {
                        columns: [
                            {
                                id: createId("column"),
                                width: 50,
                                widgets: [],
                            },
                            {
                                id: createId("column"),
                                width: 50,
                                widgets: [],
                            },
                        ],
                        gap: 16,
                        verticalAlign: "stretch",
                        stackOnMobile: true,
                    },
                },
                styles: {
                    animation: defaultAnimation,
                },
            };


        // =================================================
        // GOOGLE MAP
        // =================================================

        case "map":
            return {
                id: createId("widget"),
                type: "map",
                content: {
                    mapEmbedUrl: "",
                    mapWidth: "100%",
                    mapHeight: 400,
                },
                styles: {
                    animation: defaultAnimation,
                },
            };


        // =================================================
        // HOVER CARD
        // =================================================

        case "hover-card":
            return {
                id: createId("widget"),
                type: "hover-card",
                content: {
                    hoverCard: {
                        imageUrl: "",
                        title: "Card Title",
                        paragraph: "Add a short description that appears when someone hovers over this card.",
                        overlayColor: "#000000",
                        overlayOpacity: 0.4,
                        hoverOverlayOpacity: 0.75,
                        textColor: "#ffffff",
                        textAlign: "left",
                        titleFontSize: 22,
                        paragraphFontSize: 14,
                        minHeight: 320,
                        padding: 24,
                        hoverAnimation: "slideUp",
                    },
                },
                styles: {
                    animation: defaultAnimation,
                },
            };


        // =================================================
        // RICH TEXT (WYSIWYG editor)
        // =================================================

        case "rich-text":
            return {
                id: createId("widget"),
                type: "rich-text",
                content: {
                    richText: {
                        html: "<p>Add your text here. Use the toolbar above to add headings, bold, italic, or strikethrough formatting.</p>",
                    },
                },
                styles: {
                    fontSize: 16,
                    fontFamily: "Arial",
                    textAlign: "left",
                    color: "#333333",
                    animation: defaultAnimation,
                },
            };


        // =================================================
        // OVERLAY CANVAS (background + freeform overlap)
        // =================================================

        case "overlay-canvas":
            return {
                id: createId("widget"),
                type: "overlay-canvas",
                content: {
                    overlayCanvas: {
                        background: {
                            type: "image",
                            imageUrl: "",
                            backgroundSize: "cover",
                            backgroundPosition: "center",
                            overlayColor: "#000000",
                            overlayOpacity: 0.35,
                        },
                        minHeight: 400,
                        widgets: [],
                    },
                },
                styles: {
                    animation: defaultAnimation,
                },
            };


        // =================================================
        // SOCIAL
        // =================================================

        case "social":
            return {
                id: createId("widget"),
                type: "social",
                content: {
                    social: {
                        links: [
                            {
                                id: createId("social"),
                                platform: "facebook",
                                url: "https://facebook.com",
                                label: "Facebook",
                            },
                            {
                                id: createId("social"),
                                platform: "instagram",
                                url: "https://instagram.com",
                                label: "Instagram",
                            },
                            {
                                id: createId("social"),
                                platform: "twitter",
                                url: "https://twitter.com",
                                label: "X (Twitter)",
                            },
                        ],
                        iconSize: 28,
                        iconColor: "#334155",
                        hoverColor: "#2563eb",
                        spacing: 12,
                        alignment: "left",
                        showLabels: false,
                        borderRadius: 6,
                    },
                },
                styles: {
                    animation: defaultAnimation,
                },
            };
        // =================================================
        // ACCORDION / FAQ
        // =================================================

        case "accordion":
            return {
                id: createId("widget"),
                type: "accordion",
                content: {
                    accordion: {
                        items: [
                            {
                                id: createId("item"),
                                title: "What cleaning and property services do you offer?",
                                content: "We offer a full range of residential and commercial cleaning services, tailored to your needs.",
                            },
                            {
                                id: createId("item"),
                                title: "Are your cleaners fully insured and professionally trained?",
                                content: "Yes. Every member of our team is background-checked, insured, and trained to a high standard.",
                            },
                            {
                                id: createId("item"),
                                title: "Do you offer one-time and regular cleaning services?",
                                content: "Absolutely — book a single visit or set up a recurring schedule that fits your routine.",
                            },
                            {
                                id: createId("item"),
                                title: "Do you bring your own cleaning equipment and supplies?",
                                content: "Yes. Our team arrives fully equipped with professional cleaning tools and high-quality, eco-friendly cleaning products to ensure outstanding results.",
                                defaultOpen: true,
                            },
                        ],
                        allowMultipleOpen: false,
                        iconStyle: "plusMinus",
                        itemSpacing: 14,
                        borderRadius: 10,
                        titleColor: "#0f172a",
                        titleFontSize: 16,
                        contentColor: "#64748b",
                        contentFontSize: 14,
                        backgroundColor: "#ffffff",
                        activeBackgroundColor: "#ffffff",
                        iconColor: "#0f172a",
                        iconTextColor: "#ffffff",
                        padding: 20,
                    },
                },
                styles: {
                    animation: defaultAnimation,
                },
            };


        // =================================================
        // CONTACT FORM (form + map/details side by side)
        // =================================================

        case "contact-form": {

            const defaultAddress = "43 Wickham St, East Perth WA 6004, Australia";

            return {
                id: createId("widget"),
                type: "contact-form",
                content: {
                    contactForm: {
                        heading: "Contact Us",
                        headingColor: "#0f172a",
                        headingFontSize: 32,

                        namePlaceholder: "Name",
                        emailPlaceholder: "example@example.com",
                        messagePlaceholder: "I would like to ask...",

                        labelColor: "#0f172a",
                        inputBorderColor: "#0f172a",
                        inputBackgroundColor: "#ffffff",
                        inputTextColor: "#0f172a",


                        submitText: "Submit",
                        submitColor: "#111111",
                        submitTextColor: "#ffffff",
                        borderRadius: 4,

                        mapEmbedUrl: `https://www.google.com/maps?q=${encodeURIComponent(defaultAddress)}&output=embed`,
                        mapHeight: 330,

                        address: defaultAddress,
                        phone: "+61486049248",
                        email: "admin@blackhorseproperties.com.au",
                        detailsLabelColor: "#64748b",
                        detailsTextColor: "#0f172a",

                        columnGap: 40,
                        formColumnWidth: 45,
                    },
                },
                styles: {
                    animation: defaultAnimation,
                },
            };
        }
    }
}