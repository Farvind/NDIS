// =====================================================
// TEXT HIGHLIGHTING WITHOUT TOUCHING THE DOM
//
// Wrapping the spoken word in a <mark> would mean mutating DOM that
// React owns — the next re-render would either throw or silently
// undo it. Instead this uses the CSS Custom Highlight API (Chrome/
// Edge 105+, Safari 17.2+, Firefox 140+): we register plain Range
// objects and style them with ::highlight() in accessibility.css.
//
// Older browsers get a fallback: absolutely positioned boxes drawn
// over the word's on-screen rectangles, in a layer appended to
// <body> (outside React's tree).
// =====================================================

export type HighlightName = "a11y-word" | "a11y-block";

interface HighlightRegistryLike {
    set(name: string, value: unknown): void;
    delete(name: string): void;
}

function getRegistry(): HighlightRegistryLike | null {
    const css = (globalThis as { CSS?: { highlights?: HighlightRegistryLike } }).CSS;
    const HighlightCtor = (globalThis as { Highlight?: unknown }).Highlight;

    if (css?.highlights && typeof HighlightCtor === "function") {
        return css.highlights;
    }

    return null;
}

const fallbackLayers = new Map<HighlightName, HTMLDivElement>();

function fallbackLayer(name: HighlightName): HTMLDivElement {
    let layer = fallbackLayers.get(name);

    if (!layer) {
        layer = document.createElement("div");
        layer.className = `a11y-hl-layer a11y-hl-layer--${name}`;
        layer.setAttribute("aria-hidden", "true");
        document.body.appendChild(layer);
        fallbackLayers.set(name, layer);
    }

    return layer;
}

export function setHighlight(name: HighlightName, range: Range | null) {

    const registry = getRegistry();

    if (registry) {
        if (!range) {
            registry.delete(name);
            return;
        }

        const HighlightCtor = (globalThis as unknown as {
            Highlight: new (...ranges: Range[]) => { priority: number };
        }).Highlight;

        const highlight = new HighlightCtor(range);

        // Word highlight paints over the softer paragraph highlight.
        highlight.priority = name === "a11y-word" ? 2 : 1;
        registry.set(name, highlight);
        return;
    }

    const layer = fallbackLayer(name);
    layer.replaceChildren();

    if (!range) {
        return;
    }

    for (const rect of Array.from(range.getClientRects())) {
        const box = document.createElement("div");
        box.className = "a11y-hl-box";
        box.style.top = `${rect.top + window.scrollY}px`;
        box.style.left = `${rect.left + window.scrollX}px`;
        box.style.width = `${rect.width}px`;
        box.style.height = `${rect.height}px`;
        layer.appendChild(box);
    }
}

export function clearHighlights() {
    setHighlight("a11y-word", null);
    setHighlight("a11y-block", null);
}
