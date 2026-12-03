// =====================================================
// WIDGET TYPES
// =====================================================

export type WidgetType =
    | "heading"
    | "text"
    | "image"
    | "button"
    | "carousel"
    | "overlay-text"
    | "overlay-bg"
    | "paragraph"
    | "map"
    | "social"
    | "columns"
    | "hover-card"
    | "rich-text"
    | "overlay-canvas"
    | "accordion"
    | "contact-form";

export type DeviceType =
    | "desktop"
    | "tablet"
    | "mobile";

export type AnimationType =
    | "none"
    | "fadeIn"
    | "fadeInUp"
    | "fadeInDown"
    | "fadeInLeft"
    | "fadeInRight"
    | "zoomIn"
    | "slideInUp";

export type TextAlign =
    | "left"
    | "center"
    | "right";

export type GradientDirection =
    | "to right"
    | "to left"
    | "to bottom"
    | "to top"
    | "to bottom right"
    | "to bottom left"
    | "135deg"
    | "45deg";

export type BackgroundType =
    | "solid"
    | "gradient"
    | "image";

export type GradientType =
    | "linear"
    | "radial";

export type SocialPlatform =
    | "facebook"
    | "instagram"
    | "twitter"
    | "linkedin"
    | "youtube"
    | "tiktok"
    | "pinterest"
    | "github"
    | "website";


// =====================================================
// RESPONSIVE
// =====================================================

export interface ResponsiveValue<T> {
    desktop?: T;
    tablet?: T;
    mobile?: T;
}


// =====================================================
// ANIMATION
// =====================================================

export interface WidgetAnimation {
    type?: AnimationType;
    duration?: number;
    delay?: number;
    infinite?: boolean;
}


// =====================================================
// BUTTON EFFECTS (shape presets + hover/click interaction
// styling for the "button" widget). Kept as its own nested
// object on WidgetStyles — rather than flat fields — so it
// reads as one cohesive "how this button behaves" bundle
// and doesn't clutter WidgetStyles with button-only keys.
// =====================================================

export type ButtonShape =
    | "rounded"   // uses WidgetStyles.borderRadius
    | "pill"      // fully rounded ends
    | "square"    // sharp corners
    | "circle";   // fixed width/height, radius 50%

export type ButtonHoverEffect =
    | "none"
    | "lift"      // moves up + shadow
    | "scale"     // grows slightly
    | "darken"    // darkens background
    | "lighten"   // lightens background
    | "shadow"    // shadow grows, no movement
    | "glow";     // soft colored glow

export type ButtonClickEffect =
    | "none"
    | "shrink"    // scales down while pressed
    | "press"     // shifts down while pressed
    | "ripple";   // expanding circle from the click point

export interface ButtonEffects {
    shape?: ButtonShape;

    // Diameter in px, only used when shape === "circle".
    circleSize?: number;

    hoverEffect?: ButtonHoverEffect;

    // Optional overrides applied on hover; when omitted the
    // button's normal background/text color is kept and only
    // the hoverEffect (transform/shadow/filter) is shown.
    hoverColor?: string;
    hoverTextColor?: string;

    clickEffect?: ButtonClickEffect;

    // How long hover/click transitions take, in ms.
    transitionDuration?: number;
}


// =====================================================
// BACKGROUND
// =====================================================

export interface BackgroundSettings {
    type?: BackgroundType;

    // Solid / overlay color
    color?: string;

    // Gradient
    gradientType?: GradientType;
    gradientFrom?: string;
    gradientTo?: string;
    gradientMid?: string;
    gradientDirection?: GradientDirection;

    // Image
    imageUrl?: string;
    backgroundSize?: "cover" | "contain" | "auto" | "100% 100%";
    backgroundPosition?: string;
    backgroundRepeat?: "no-repeat" | "repeat" | "repeat-x" | "repeat-y";

    // Overlay (used on top of image)
    overlayColor?: string;
    overlayOpacity?: number;

    // Floating particle layer, drawn above this background and
    // below the widget's own content (image/text/anything sitting
    // on top of it) — see ParticleSettings.
    particles?: ParticleSettings;
}

// A lightweight animated-particle layer (snow, stars, floating
// dots/bubbles, sparkles, confetti) that can sit on any of the
// background types above, showing through behind whatever content
// (image, text, widgets) is placed over it. Rendered with a single
// <canvas> — see ParticleLayer.
export type ParticleType = "snow" | "stars" | "bubbles" | "dots" | "confetti" | "sparkles";

export interface ParticleSettings {
    enabled?: boolean;
    type?: ParticleType;

    // How many particles are on screen at once.
    count?: number;

    // Particles are tinted between these two colors at random per
    // particle (set both the same for a single flat color).
    color?: string;
    secondaryColor?: string;

    minSize?: number;
    maxSize?: number;

    // Roughly pixels/second at speed 1 — scales the whole effect
    // up or down without changing its character.
    speed?: number;

    minOpacity?: number;
    maxOpacity?: number;

    // "down"/"up" gives a steady drift (snow falling, bubbles
    // rising); "random" wanders each particle independently
    // (sparkles, ambient dust). Ignored by "confetti", which always
    // falls with a bit of tumble.
    direction?: "down" | "up" | "random";
}


// =====================================================
// TEXT OUTLINE / TEXT SHADOW
//
// Both support either a flat color or a two-stop gradient
// fill, matching the solid/gradient pattern already used by
// BackgroundSettings elsewhere in the builder. Gradient fills
// are rendered by WidgetRenderer using stacked background-clip:
// text copies (there's no native CSS gradient text-stroke or
// gradient text-shadow), so keep the shape identical to
// BackgroundSettings' gradient fields for consistency.
// =====================================================

export type TextEffectFillType = "color" | "gradient";

export interface TextOutlineSettings {
    enabled?: boolean;

    // Stroke thickness in px.
    width?: number;

    fillType?: TextEffectFillType;

    // Used when fillType === "color"
    color?: string;

    // Used when fillType === "gradient"
    gradientFrom?: string;
    gradientTo?: string;
    gradientDirection?: GradientDirection;
}

export interface TextShadowSettings {
    enabled?: boolean;

    offsetX?: number;
    offsetY?: number;
    blur?: number;

    fillType?: TextEffectFillType;

    // Used when fillType === "color"
    color?: string;

    // Used when fillType === "gradient"
    gradientFrom?: string;
    gradientTo?: string;
    gradientDirection?: GradientDirection;
}


// =====================================================
// WIDGET STYLES
// =====================================================

export interface WidgetStyles {

    color?: string;

    backgroundColor?: string;

    fontSize?: number;

    fontWeight?: number;

    fontFamily?: string;

    textAlign?: TextAlign;

    padding?: number;
    paddingTop?: number;
    paddingBottom?: number;
    paddingLeft?: number;
    paddingRight?: number;

    margin?: number;
    marginTop?: number;
    marginBottom?: number;
    marginLeft?: number;
    marginRight?: number;

    lineHeight?: number;

    width?: string;

    borderRadius?: number;

    border?: string;
    borderColor?: string;
    borderWidth?: number;
    borderStyle?: string;

    responsive?: {
        fontSize?: ResponsiveValue<number>;

        // Uniform (all-sides) padding/margin — kept for backward
        // compatibility. When a per-side value below is also set for
        // the active device, the per-side value wins for that side,
        // same as CSS shorthand vs. longhand.
        padding?: ResponsiveValue<number>;
        margin?: ResponsiveValue<number>;

        // Per-side, per-device overrides so spacing (and therefore
        // layout) can be tuned independently for desktop/tablet/mobile
        // — e.g. more top margin on mobile portrait than on desktop.
        paddingTop?: ResponsiveValue<number>;
        paddingBottom?: ResponsiveValue<number>;
        paddingLeft?: ResponsiveValue<number>;
        paddingRight?: ResponsiveValue<number>;

        marginTop?: ResponsiveValue<number>;
        marginBottom?: ResponsiveValue<number>;
        marginLeft?: ResponsiveValue<number>;
        marginRight?: ResponsiveValue<number>;

        textAlign?: ResponsiveValue<TextAlign>;
        display?: ResponsiveValue<"block" | "none">;
        fontFamily?: ResponsiveValue<string>;
    };

    animation?: WidgetAnimation;

    // Floating particle layer over this widget's own content (not
    // tied to a BackgroundSettings background) — currently only
    // wired up for the Image widget, but available generically.
    particles?: ParticleSettings;

    // Text outline (stroke) — solid color or gradient. Only read by
    // widgets that render user-authored text directly from
    // widget.styles (heading/text/button/rich-text). Widgets with
    // multiple distinct text fields (overlay-text, hover-card,
    // accordion, contact-form) instead keep their own titleOutline/
    // headingOutline etc. on their content object — see builder.ts.
    textOutline?: TextOutlineSettings;

    // Text shadow — solid color or gradient. Same widgets as above.
    textShadow?: TextShadowSettings;

    // Button-only: shape preset + hover/click interaction styling.
    // Only read by the "button" widget's renderer.
    buttonEffects?: ButtonEffects;

    // Only set when this widget is a child living inside an
    // "overlay-canvas" widget's freeform area — controls where it
    // sits on top of the background image so multiple widgets can
    // overlap. Position/size are percentages of the canvas so they
    // hold up across breakpoints.
    overlayPosition?: OverlayPosition;
}


// =====================================================
// CAROUSEL
// =====================================================

export type CarouselSlideType = "image" | "card";

export interface CarouselSlide {
    id: string;

    // Which layout this slide renders as. Defaults to "image" when
    // omitted, so existing slides keep working unchanged.
    slideType?: CarouselSlideType;

    // ---- "image" slide fields (background photo + overlay text) ----
    imageUrl?: string;
    title?: string;
    paragraph?: string;
    buttonText?: string;
    buttonUrl?: string;
    buttonColor?: string;
    overlayColor?: string;
    overlayOpacity?: number;

    // ---- "card" slide fields (testimonial-style card with quote
    // marks, quote text, and an author name/role — no photo) ----
    quoteText?: string;
    authorName?: string;
    authorRole?: string;
    cardBackgroundColor?: string;
    cardTextColor?: string;
    cardAuthorColor?: string;
    cardQuoteMarkColor?: string;

    // Text outline (stroke) / shadow on this slide's headline text —
    // the "title" for image slides, the "authorName" for card slides
    // — solid color or gradient, same shape as WidgetStyles.textOutline/
    // textShadow (see there for rendering notes).
    titleOutline?: TextOutlineSettings;
    titleShadow?: TextShadowSettings;
}

export interface CarouselSettings {
    slides: CarouselSlide[];
    autoplay?: boolean;
    autoplayDelay?: number;   // ms
    showArrows?: boolean;
    showDots?: boolean;
    transition?: "slide" | "fade";
    height?: number;          // px

    // Outer background behind the slide — most visible with "card"
    // slides, which don't have their own photo (e.g. dark backdrop
    // behind a white testimonial card). Defaults to "#0f172a".
    backgroundColor?: string;
}


// =====================================================
// SOCIAL
// =====================================================

export interface SocialLink {
    id: string;
    platform: SocialPlatform;
    url: string;
    label?: string;
}

export interface SocialSettings {
    links: SocialLink[];
    iconSize?: number;
    iconColor?: string;
    hoverColor?: string;
    backgroundColor?: string;
    spacing?: number;
    alignment?: TextAlign;
    showLabels?: boolean;
    borderRadius?: number;
}


// =====================================================
// OVERLAY TEXT
// =====================================================

export interface OverlayTextContent {
    backgroundUrl?: string;
    backgroundType?: BackgroundType;
    background?: BackgroundSettings;
    overlayColor?: string;
    overlayOpacity?: number;
    imageUrl?: string;
    imageAlt?: string;
    imageWidth?: number;
    title?: string;
    paragraph?: string;
    buttonText?: string;
    buttonUrl?: string;
    buttonColor?: string;
    buttonTextColor?: string;
    textColor?: string;
    textAlign?: TextAlign;
    verticalAlign?: "top" | "center" | "bottom";
    minHeight?: number;
    padding?: number;
    titleFontSize?: number;
    paragraphFontSize?: number;

    // Text outline (stroke) / shadow on the title only — solid
    // color or gradient, same shape as WidgetStyles.textOutline/
    // textShadow (see there for rendering notes).
    titleOutline?: TextOutlineSettings;
    titleShadow?: TextShadowSettings;
}


// =====================================================
// COLUMNS (nested layout widget — a "widget" that is
// itself a row of columns you can drop any other
// widget into, including another Columns widget)
// =====================================================

export interface NestedColumn {
    id: string;
    width: number;        // percentage 1-100
    widgets: Widget[];
    styles?: ColumnStyles;
}

export interface ColumnsSettings {
    columns: NestedColumn[];
    gap?: number;                                   // px, gap between columns
    verticalAlign?: "top" | "center" | "bottom" | "stretch";
    stackOnMobile?: boolean;                         // stack columns vertically on mobile
    direction?: "horizontal" | "vertical";           // layout direction on desktop/tablet — side by side, or one on top of another. Defaults to "horizontal". stackOnMobile only applies when direction is "horizontal", since "vertical" is already stacked.
}


export type HoverAnimationType =
    | "slideUp"
    | "slideDown"
    | "slideLeft"
    | "slideRight"
    | "fade"
    | "zoomIn";


// =====================================================
// HOVER CARD (image with a title that's always visible,
// and a paragraph that reveals on hover)
// =====================================================

export interface HoverCardContent {
    imageUrl?: string;
    title?: string;
    paragraph?: string;
    overlayColor?: string;
    overlayOpacity?: number;        // dim overlay shown at rest
    hoverOverlayOpacity?: number;   // darker overlay shown on hover
    textColor?: string;
    textAlign?: TextAlign;
    titleFontSize?: number;
    paragraphFontSize?: number;
    minHeight?: number;
    padding?: number;
    hoverAnimation?: HoverAnimationType;   // how the paragraph reveals on hover

    // Text outline (stroke) / shadow on the title only — solid
    // color or gradient, same shape as WidgetStyles.textOutline/
    // textShadow (see there for rendering notes).
    titleOutline?: TextOutlineSettings;
    titleShadow?: TextShadowSettings;
}


// =====================================================
// RICH TEXT (WYSIWYG text editor: mixes headings,
// paragraphs, bold/italic/strikethrough in one block)
// =====================================================

export interface RichTextContent {
    html?: string;
}


// =====================================================
// ACCORDION (FAQ-style dropdown list — a title row
// that toggles a child content area open/closed,
// shown with a +/- indicator)
// =====================================================

export interface AccordionItem {
    id: string;
    title: string;
    content: string;
    defaultOpen?: boolean;
}

export type AccordionIconStyle =
    | "plusMinus"
    | "chevron"
    | "arrow";

export interface AccordionSettings {
    items: AccordionItem[];

    // behaviour
    allowMultipleOpen?: boolean;

    // appearance
    iconStyle?: AccordionIconStyle;
    itemSpacing?: number;
    borderRadius?: number;

    titleColor?: string;
    titleFontSize?: number;
    contentColor?: string;
    contentFontSize?: number;

    // Text outline (stroke) / shadow on item titles — solid color
    // or gradient, applied uniformly across all items (same shape
    // as WidgetStyles.textOutline/textShadow; see there for
    // rendering notes).
    titleOutline?: TextOutlineSettings;
    titleShadow?: TextShadowSettings;

    backgroundColor?: string;
    activeBackgroundColor?: string;

    iconColor?: string;
    iconTextColor?: string;

    padding?: number;
}


// =====================================================
// CONTACT FORM (a "Contact Us" form on one side and a
// Google Map + address/phone/email details on the other,
// side by side — stacks on mobile)
// =====================================================

export interface ContactFormContent {

    // heading (above the form)
    heading?: string;
    headingColor?: string;
    headingFontSize?: number;

    // Text outline (stroke) / shadow on the heading only — solid
    // color or gradient, same shape as WidgetStyles.textOutline/
    // textShadow (see there for rendering notes).
    headingOutline?: TextOutlineSettings;
    headingShadow?: TextShadowSettings;

    // form fields
    namePlaceholder?: string;
    emailPlaceholder?: string;
    messagePlaceholder?: string;

    labelColor?: string;
    inputBorderColor?: string;
    inputBackgroundColor?: string;
    inputTextColor?: string;

    // "I'm not a robot" checkbox

    // submit button
    submitText?: string;
    submitColor?: string;
    submitTextColor?: string;
    borderRadius?: number;

    // Where form submissions get emailed. Set by the site admin in
    // the builder — never shown to site visitors.
    recipientEmail?: string;

    // map (Google Maps embed — no API key needed, built
    // from the address, or a custom embed URL)
    mapEmbedUrl?: string;
    mapHeight?: number;

    // details shown under the map
    address?: string;
    phone?: string;
    email?: string;
    detailsLabelColor?: string;
    detailsTextColor?: string;

    // layout
    columnGap?: number;
    formColumnWidth?: number;   // percentage, 1-100
    layoutOrder?: "form-left" | "form-right"; // which side the form sits on
    maxFieldWidth?: number;     // px cap on input/textarea/button width

    // Overall block sizing/position on the page. This is separate
    // from the generic Style-tab margin (which only shifts the
    // block around) — without a width cap, formColumnWidth/
    // (100-formColumnWidth) are percentages of whatever the page
    // is wide, so on a full-width section the map side can balloon
    // even though the form side looks fine. Setting containerMaxWidth
    // keeps the two columns in the same proportions the builder
    // preview shows, and containerAlign controls where that
    // (now possibly narrower-than-the-page) block sits.
    containerMaxWidth?: number;  // px cap on the whole two-column block; unset = full width
    containerAlign?: "left" | "center" | "right";
    verticalAlign?: "top" | "center" | "bottom"; // cross-axis alignment between the form column and the map column

    // divider between the form and the map
    showDivider?: boolean;
    dividerColor?: string;
    dividerWidth?: number;      // px

    // Margin around the map + details column only (independent of
    // the form column and of the widget's overall Style-tab margin).
    mapMarginTop?: number;
    mapMarginBottom?: number;
    mapMarginLeft?: number;
    mapMarginRight?: number;
}


// =====================================================
// OVERLAY BG (background block)
// =====================================================

export interface OverlayBgContent {
    background?: BackgroundSettings;
    minHeight?: number;
    contentHtml?: string;
}


// =====================================================
// OVERLAY CANVAS (background image/color/gradient with
// any number of other widgets placed freely on top of
// it, so they can overlap — e.g. heading + button over
// a photo)
// =====================================================

export interface OverlayPositionOverride {
    x?: number;      // % from left, 0-100
    y?: number;       // % from top, 0-100
    width?: number;    // % width of the canvas
    height?: number;    // % height of the canvas, optional (auto/content-sized if omitted)
}

export interface OverlayPosition {
    x: number;          // % from left, 0-100 (desktop / base value)
    y: number;           // % from top, 0-100 (desktop / base value)
    width?: number;       // % width of the canvas, optional (auto if omitted)
    height?: number;       // % height of the canvas, optional (auto/content-sized if omitted)
    zIndex?: number;       // stacking order among the canvas's children

    // Per-device overrides so a child dropped on an Overlay Canvas can
    // be repositioned/resized independently for tablet and mobile —
    // both portrait and landscape reflow through these three buckets,
    // the same breakpoints used everywhere else in the builder (see
    // DeviceType). Falls back to the base x/y/width/height (desktop)
    // values above when a bucket has no override, and mobile falls
    // back to tablet before desktop — same cascade used for column
    // widths.
    responsive?: {
        tablet?: OverlayPositionOverride;
        mobile?: OverlayPositionOverride;
    };
}

export interface OverlayCanvasContent {
    background?: BackgroundSettings;
    minHeight?: number;
    widgets: Widget[];      // each child's placement lives on child.styles.overlayPosition
}


// =====================================================
// WIDGET CONTENT
// =====================================================

export interface WidgetContent {
    // text / heading / button / paragraph
    text?: string;

    // image / overlay-text bg
    src?: string;
    alt?: string;

    // button / social
    url?: string;

    // carousel
    carousel?: CarouselSettings;

    // overlay-text
    overlayText?: OverlayTextContent;

    // overlay-bg
    overlayBg?: OverlayBgContent;

    // google map
    mapEmbedUrl?: string;
    mapWidth?: string;
    mapHeight?: number;

    // social media
    social?: SocialSettings;

    // columns (nested layout widget)
    columns?: ColumnsSettings;

    // hover reveal card
    hoverCard?: HoverCardContent;

    // rich text editor
    richText?: RichTextContent;

    // background + freely-placed overlapping widgets
    overlayCanvas?: OverlayCanvasContent;

    // FAQ-style expand/collapse list
    accordion?: AccordionSettings;

    // "Contact Us" form + map/details
    contactForm?: ContactFormContent;
}


// =====================================================
// WIDGET
// =====================================================

export interface Widget {

    id: string;

    type: WidgetType;

    content: WidgetContent;

    styles: WidgetStyles;
}


// =====================================================
// COLUMN
// =====================================================

export interface ColumnStyles {
    width?: number;               // percentage 1-100
    backgroundColor?: string;
    background?: BackgroundSettings;
    paddingTop?: number;
    paddingBottom?: number;
    paddingLeft?: number;
    paddingRight?: number;
    marginTop?: number;
    marginBottom?: number;
    borderWidth?: number;
    borderColor?: string;
    borderStyle?: string;
    borderRadius?: number;
    responsive?: {
        width?: ResponsiveValue<number>;
        display?: ResponsiveValue<"block" | "none">;
    };
}

export interface Column {
    id: string;
    width: number;        // percentage (legacy + convenience)
    widgets: Widget[];
    styles?: ColumnStyles;
}


// =====================================================
// ROW
// =====================================================

export interface RowStyles {
    paddingTop?: number;
    paddingBottom?: number;
    paddingLeft?: number;
    paddingRight?: number;
    marginTop?: number;
    marginBottom?: number;
    columnGap?: number;
    maxWidth?: string;
    alignment?: "stretch" | "center" | "flex-start" | "flex-end";
}

export interface Row {
    id: string;
    columns: Column[];
    styles?: RowStyles;
}


// =====================================================
// SECTION STYLES
// =====================================================

export interface SectionStyles {
    backgroundColor?: string;
    background?: BackgroundSettings;
    paddingTop?: number;
    paddingBottom?: number;
    paddingLeft?: number;
    paddingRight?: number;
    marginTop?: number;
    marginBottom?: number;
    minHeight?: number;
}


// =====================================================
// SECTION
// =====================================================

export interface Section {
    id: string;
    rows: Row[];
    styles: SectionStyles;
}


// =====================================================
// PAGE SETTINGS
// =====================================================

export interface PageSettings {
    background?: BackgroundSettings;
}


// =====================================================
// HEADER SETTINGS
// =====================================================

export interface HeaderSocialLink {
    id: string;
    platform: SocialPlatform;
    url: string;
}

export interface HeaderSettings {
    // Logo
    logoUrl?: string;
    logoText?: string;
    logoWidth?: number;
    logoAlignment?: "left" | "center";

    // When true, the site header uses the manual `navLinks` menu
    // below instead of the automatic "one nav item per published
    // page" list. Off by default so existing sites keep behaving
    // exactly as before.
    useCustomNav?: boolean;

    // Navigation
    // `children` turns a top-level link into a dropdown: its own
    // `url` still works as a normal link (or can be left as "#" if
    // it's just a dropdown trigger), and each child renders inside
    // the dropdown menu below it. Only one level deep — dropdowns
    // don't nest inside dropdowns.
    navLinks?: Array<{
        id: string;
        label: string;
        url: string;
        children?: Array<{
            id: string;
            label: string;
            url: string;
        }>;
    }>;

    // Social
    socialLinks?: HeaderSocialLink[];
    showSocial?: boolean;

    // Colors
    backgroundColor?: string;
    textColor?: string;
    linkColor?: string;
    linkHoverColor?: string;
    hamburgerColor?: string;
    mobileMenuBg?: string;

    // Typography
    navFontFamily?: string;
    navFontSize?: number;

    // Hover behavior for nav links
    hoverStyle?: "color" | "underline" | "scale";

    // Layout
    stickyHeader?: boolean;
    showOnMobile?: boolean;
    showOnTablet?: boolean;

    // Mobile menu behavior
    mobileMenuPosition?: "left" | "right";
}


// =====================================================
// FOOTER SETTINGS
// =====================================================

export interface FooterSettings {
    // Content
    copyrightText?: string;

    // Facebook page button
    showFacebookButton?: boolean;
    facebookUrl?: string;
    facebookButtonStyle?: "icon" | "button";
    facebookButtonText?: string;
    facebookButtonColor?: string;

    // Colors
    backgroundColor?: string;
    textColor?: string;

    // Layout
    layout?: "space-between" | "center" | "left" | "right";
}


// =====================================================
// ACCESSIBILITY WIDGET SETTINGS
//
// Admin-side config for the floating accessibility button on the
// live site (read-aloud with word highlighting + dyslexia-friendly
// reading tools). Like header/footer settings, the live site reads
// these from the HOMEPAGE's content, so they apply site-wide.
// Every field is optional: a page created through the backend with
// no accessibilitySettings at all still gets the widget with the
// defaults in src/accessibility/defaults.ts.
// =====================================================

export interface AccessibilitySettings {
    // Master switch. Defaults to true.
    enabled?: boolean;

    // Which features visitors get. All default to true.
    enableReadAloud?: boolean;
    enableDyslexiaTools?: boolean;
    enableClickToRead?: boolean;   // "click any paragraph to read from there"
    allowHide?: boolean;           // visitors can minimise the button to a small tab

    showOnMobile?: boolean;

    // Floating button placement/look
    position?: "bottom-right" | "bottom-left";
    offsetX?: number;              // px from the side edge
    offsetY?: number;              // px from the bottom edge
    buttonSize?: number;           // px diameter
    buttonColor?: string;
    iconColor?: string;
    accentColor?: string;          // panel toggles/sliders
    label?: string;                // tooltip + screen-reader label

    // Read-aloud defaults (visitors can change both in the panel)
    defaultRate?: number;          // 0.5 – 2
    highlightColor?: string;       // word highlight colour
}


// =====================================================
// PAGE BUILDER DATA
// =====================================================

export interface PageBuilderData {
    sections: Section[];
    pageSettings?: PageSettings;
    headerSettings?: HeaderSettings;
    footerSettings?: FooterSettings;
    accessibilitySettings?: AccessibilitySettings;
}


// =====================================================
// LEGACY (for migration shim)
// =====================================================

export interface LegacyColumn {
    id: string;
    width: number;
    widgets: Widget[];
}

export interface LegacySection {
    id: string;
    columns: LegacyColumn[];
    styles: {
        backgroundColor?: string;
        paddingTop?: number;
        paddingBottom?: number;
        paddingLeft?: number;
        paddingRight?: number;
    };
}