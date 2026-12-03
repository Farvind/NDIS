import { useCallback, useEffect, useRef, useState } from "react";
import { clearHighlights, setHighlight } from "./highlight";

// =====================================================
// READ-ALOUD ENGINE (Web Speech API)
//
// Reads whatever is actually rendered on the page, not the builder
// JSON — so it works identically for pages made in the editor, pages
// created through the backend API, rich-text HTML, carousels, etc.
//
// 1. collectBlocks() walks the visible text nodes under the content
//    root and groups them into "blocks" (a paragraph, a heading, a
//    button label...), remembering which character of the block's
//    text came from which DOM text node.
// 2. Each block is split into short chunks (~1–2 sentences). Chrome
//    silently stops long utterances after ~15s, so never hand the
//    synthesiser a whole long paragraph at once.
// 3. The utterance's `boundary` events report the character index of
//    the word being spoken; we map that back to a DOM Range and
//    highlight it. Some voices (e.g. Chrome's online "Google" voices,
//    many Android voices) never fire boundary events, so if none
//    arrive a timer estimates word timing from the speech rate.
// =====================================================

export type ReaderStatus = "idle" | "playing" | "paused";

interface Segment {
    node: Text;
    start: number; // index range of this node's text within block.text
    end: number;
}

interface Block {
    el: HTMLElement;
    text: string;
    segments: Segment[];
}

interface Chunk {
    block: number;
    offset: number; // where chunk.text starts within its block's text
    text: string;
}

const SKIP_SELECTOR = [
    "script", "style", "noscript", "template", "textarea", "select", "option",
    "svg", "canvas", "iframe", "[aria-hidden='true']", "[hidden]",
    "[data-a11y-skip]", ".a11y-widget",
].join(",");

const HAS_WORD = /[\p{L}\p{N}]/u;
const MAX_CHUNK = 220;

function isVisible(el: HTMLElement): boolean {
    const withCheck = el as HTMLElement & {
        checkVisibility?: (o?: { visibilityProperty?: boolean; checkVisibilityCSS?: boolean }) => boolean;
    };

    if (typeof withCheck.checkVisibility === "function") {
        // Deliberately not checking opacity: hover-reveal text (e.g. the
        // Hover Card paragraph) is opacity:0 until hovered, and a screen
        // reader user should still hear it.
        return withCheck.checkVisibility({ visibilityProperty: true, checkVisibilityCSS: true });
    }

    return el.getClientRects().length > 0 && getComputedStyle(el).visibility !== "hidden";
}

function nearestBlock(
    start: HTMLElement,
    root: HTMLElement,
    cache: WeakMap<HTMLElement, boolean>
): HTMLElement {

    let el: HTMLElement | null = start;

    while (el && el !== root) {
        let isBlock = cache.get(el);

        if (isBlock === undefined) {
            const display = getComputedStyle(el).display;
            isBlock = display !== "inline" && display !== "contents";
            cache.set(el, isBlock);
        }

        if (isBlock) {
            return el;
        }

        el = el.parentElement;
    }

    return root;
}

function rectsOverlap(a: DOMRect, b: DOMRect): boolean {
    return a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;
}

function collectBlocks(root: HTMLElement): Block[] {

    const displayCache = new WeakMap<HTMLElement, boolean>();
    const visibleCache = new WeakMap<HTMLElement, boolean>();

    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
        acceptNode(node) {
            const parent = node.parentElement;

            if (!parent || !node.nodeValue || !node.nodeValue.trim()) {
                return NodeFilter.FILTER_REJECT;
            }

            if (parent.closest(SKIP_SELECTOR)) {
                return NodeFilter.FILTER_REJECT;
            }

            let visible = visibleCache.get(parent);

            if (visible === undefined) {
                visible = isVisible(parent);
                visibleCache.set(parent, visible);
            }

            return visible ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT;
        },
    });

    const blocks: Block[] = [];
    let current: Block | null = null;
    let node: Node | null;

    while ((node = walker.nextNode())) {
        const textNode = node as Text;
        const blockEl = nearestBlock(textNode.parentElement as HTMLElement, root, displayCache);

        if (!current || current.el !== blockEl) {
            current = { el: blockEl, text: "", segments: [] };
            blocks.push(current);
        }

        if (current.text.length && !/\s$/.test(current.text)) {
            current.text += " ";
        }

        const start = current.text.length;
        current.text += textNode.nodeValue ?? "";
        current.segments.push({ node: textNode, start, end: current.text.length });
    }

    // Drop blocks with nothing pronounceable, and de-duplicate text
    // that is visually stacked on itself — WidgetRenderer draws
    // gradient outlines/shadows as extra copies of the same text
    // layered behind the real one, which would otherwise be read 2–3x.
    // (Adding aria-hidden="true" to those decorative copies in
    // WidgetRenderer is the cleaner fix, and is respected above.)
    const result: Block[] = [];

    for (const block of blocks) {
        const trimmed = block.text.trim();

        if (!HAS_WORD.test(trimmed)) {
            continue;
        }

        const prev = result[result.length - 1];

        if (
            prev &&
            prev.text.trim() === trimmed &&
            rectsOverlap(prev.el.getBoundingClientRect(), block.el.getBoundingClientRect())
        ) {
            continue;
        }

        result.push(block);
    }

    return result;
}

function splitIntoChunks(text: string): Array<{ offset: number; text: string }> {

    const out: Array<{ offset: number; text: string }> = [];
    let pos = 0;

    while (pos < text.length) {
        while (pos < text.length && /\s/.test(text[pos])) {
            pos++;
        }

        if (pos >= text.length) {
            break;
        }

        let end = Math.min(text.length, pos + MAX_CHUNK);

        if (end < text.length) {
            const windowText = text.slice(pos, end);
            const sentenceEnd = /[.!?;:](?=\s)/g;
            let cut = -1;
            let match: RegExpExecArray | null;

            while ((match = sentenceEnd.exec(windowText))) {
                cut = match.index + 1;
            }

            if (cut < MAX_CHUNK * 0.3) {
                const space = windowText.lastIndexOf(" ");

                if (space > MAX_CHUNK * 0.3) {
                    cut = space;
                }
            }

            if (cut > 0) {
                end = pos + cut;
            }
        }

        const piece = text.slice(pos, end);

        if (HAS_WORD.test(piece)) {
            out.push({ offset: pos, text: piece });
        }

        pos = end;
    }

    return out;
}

function rangeFor(block: Block, start: number, end: number): Range | null {

    const segment = block.segments.find((s) => start < s.end && end > s.start);

    if (!segment || !segment.node.isConnected) {
        return null;
    }

    try {
        const range = document.createRange();
        range.setStart(segment.node, Math.max(start, segment.start) - segment.start);
        range.setEnd(segment.node, Math.min(end, segment.end) - segment.start);
        return range;
    } catch {
        return null;
    }
}

function blockRange(block: Block): Range | null {

    const first = block.segments[0];
    const last = block.segments[block.segments.length - 1];

    if (!first?.node.isConnected || !last?.node.isConnected) {
        return null;
    }

    try {
        const range = document.createRange();
        range.setStart(first.node, 0);
        range.setEnd(last.node, last.node.length);
        return range;
    } catch {
        return null;
    }
}

function highlightWord(block: Block, index: number, length?: number) {

    let end: number;

    if (length && length > 0) {
        end = index + length;
    } else {
        const rest = block.text.slice(index);
        const space = rest.search(/\s/);
        end = index + (space === -1 ? rest.length : space);
    }

    setHighlight("a11y-word", end > index ? rangeFor(block, index, end) : null);
}

function scrollIntoViewIfNeeded(el: HTMLElement) {

    const rect = el.getBoundingClientRect();
    const margin = 80;

    if (rect.top < margin || rect.bottom > window.innerHeight - margin) {
        const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
        el.scrollIntoView({ block: "center", behavior: reduce ? "auto" : "smooth" });
    }
}

export function isSpeechSupported(): boolean {
    return typeof window !== "undefined" &&
        "speechSynthesis" in window &&
        typeof window.SpeechSynthesisUtterance !== "undefined";
}

interface Options {
    getRoot: () => HTMLElement | null;
    rate: number;
    voiceURI: string | null;
}

export function useSpeechReader({ getRoot, rate, voiceURI }: Options) {

    const supported = isSpeechSupported();

    const [status, setStatusState] = useState<ReaderStatus>("idle");
    const [blockIndex, setBlockIndex] = useState(-1);
    const [blockCount, setBlockCount] = useState(0);

    const statusRef = useRef<ReaderStatus>("idle");
    const blocksRef = useRef<Block[]>([]);
    const chunksRef = useRef<Chunk[]>([]);
    const chunkIndexRef = useRef(0);
    const currentBlockRef = useRef(-1);

    // Bumped on every new utterance / stop. Callbacks from an older
    // utterance (Chrome fires onend/onerror for cancelled ones) see a
    // stale token and do nothing.
    const tokenRef = useRef(0);
    const estimatorRef = useRef<number | null>(null);

    const rateRef = useRef(rate);
    const voiceRef = useRef(voiceURI);

    const setStatus = useCallback((next: ReaderStatus) => {
        statusRef.current = next;
        setStatusState(next);
    }, []);

    const stopEstimator = useCallback(() => {
        if (estimatorRef.current !== null) {
            window.clearTimeout(estimatorRef.current);
            estimatorRef.current = null;
        }
    }, []);

    const finish = useCallback(() => {
        tokenRef.current++;
        stopEstimator();

        if (supported) {
            window.speechSynthesis.cancel();
        }

        clearHighlights();
        currentBlockRef.current = -1;
        setBlockIndex(-1);
        setStatus("idle");
    }, [setStatus, stopEstimator, supported]);

    const runEstimator = useCallback((token: number, chunk: Chunk, block: Block) => {

        const words = Array.from(chunk.text.matchAll(/\S+/g));
        let i = 0;

        const step = () => {
            if (token !== tokenRef.current || i >= words.length) {
                return;
            }

            const word = words[i];
            highlightWord(block, chunk.offset + (word.index ?? 0), word[0].length);

            // ~165 words/min at rate 1, longer words take longer.
            const base = 60000 / (165 * rateRef.current);
            const factor = Math.max(0.6, Math.min(2.2, word[0].length / 5));

            i++;
            estimatorRef.current = window.setTimeout(step, base * factor);
        };

        step();
    }, []);

    const speakChunk = useCallback(function speakChunkImpl(index: number) {

        stopEstimator();

        const chunks = chunksRef.current;

        if (index >= chunks.length) {
            finish();
            return;
        }

        chunkIndexRef.current = index;

        const chunk = chunks[index];
        const block = blocksRef.current[chunk.block];

        if (currentBlockRef.current !== chunk.block) {
            currentBlockRef.current = chunk.block;
            setBlockIndex(chunk.block);
            setHighlight("a11y-block", blockRange(block));
            setHighlight("a11y-word", null);
            scrollIntoViewIfNeeded(block.el);
        }

        const token = ++tokenRef.current;
        const utterance = new SpeechSynthesisUtterance(chunk.text);
        const voice = window.speechSynthesis.getVoices().find((v) => v.voiceURI === voiceRef.current);

        utterance.rate = rateRef.current;

        if (voice) {
            utterance.voice = voice;
            utterance.lang = voice.lang;
        } else if (document.documentElement.lang) {
            utterance.lang = document.documentElement.lang;
        }

        let gotBoundary = false;

        utterance.onboundary = (event) => {
            if (token !== tokenRef.current || (event.name && event.name !== "word")) {
                return;
            }

            gotBoundary = true;
            stopEstimator();
            highlightWord(block, chunk.offset + event.charIndex, event.charLength);
        };

        utterance.onstart = () => {
            if (token !== tokenRef.current) {
                return;
            }

            // Give real boundary events a moment to show up before
            // falling back to estimated word timing.
            estimatorRef.current = window.setTimeout(() => {
                if (!gotBoundary && token === tokenRef.current) {
                    runEstimator(token, chunk, block);
                }
            }, 350);
        };

        utterance.onend = () => {
            if (token === tokenRef.current) {
                speakChunkImpl(index + 1);
            }
        };

        utterance.onerror = (event) => {
            if (token !== tokenRef.current) {
                return;
            }

            if (event.error === "interrupted" || event.error === "canceled") {
                return;
            }

            console.warn("Read aloud error:", event.error);
            speakChunkImpl(index + 1);
        };

        window.speechSynthesis.speak(utterance);
    }, [finish, runEstimator, stopEstimator]);

    // Cancels whatever is speaking, then starts chunk `index` a beat
    // later — Chrome sometimes drops a speak() issued in the same tick
    // as cancel().
    const startAtChunk = useCallback((index: number) => {

        window.speechSynthesis.cancel();
        stopEstimator();

        const token = ++tokenRef.current;
        setStatus("playing");

        window.setTimeout(() => {
            if (token === tokenRef.current) {
                speakChunk(index);
            }
        }, 60);
    }, [setStatus, speakChunk, stopEstimator]);

    const startFromBlock = useCallback((blocks: Block[], startBlock: number) => {

        blocksRef.current = blocks;
        chunksRef.current = blocks.flatMap((block, blockIdx) =>
            splitIntoChunks(block.text).map((c) => ({ block: blockIdx, offset: c.offset, text: c.text }))
        );
        setBlockCount(blocks.length);
        currentBlockRef.current = -1;

        const first = chunksRef.current.findIndex((c) => c.block >= startBlock);

        if (first === -1) {
            finish();
            return;
        }

        startAtChunk(first);
    }, [finish, startAtChunk]);

    // Always re-scan the page when starting, so content that changed
    // since last time (navigation, accordion opened, carousel moved)
    // is picked up.
    const play = useCallback((startBlock = 0) => {
        const root = getRoot();

        if (!supported || !root) {
            return;
        }

        const blocks = collectBlocks(root);

        if (blocks.length === 0) {
            return;
        }

        startFromBlock(blocks, startBlock);
    }, [getRoot, startFromBlock, supported]);

    // Starts reading at whichever block the clicked element belongs to.
    const playFromElement = useCallback((target: Element) => {
        const root = getRoot();

        if (!supported || !root) {
            return false;
        }

        const blocks = collectBlocks(root);
        const indexByEl = new Map<Element, number>();

        blocks.forEach((block, i) => {
            if (!indexByEl.has(block.el)) {
                indexByEl.set(block.el, i);
            }
        });

        let el: Element | null = target;

        while (el && el !== root.parentElement) {
            const found = indexByEl.get(el);

            if (found !== undefined) {
                startFromBlock(blocks, found);
                return true;
            }

            el = el.parentElement;
        }

        return false;
    }, [getRoot, startFromBlock, supported]);

    // Pause = cancel and remember the chunk; resume restarts that
    // chunk (at most a sentence or two back). speechSynthesis.pause()
    // is unreliable — it's a no-op on Android Chrome and some voices
    // never resume on desktop Chrome either.
    const pause = useCallback(() => {
        if (statusRef.current !== "playing") {
            return;
        }

        tokenRef.current++;
        stopEstimator();
        window.speechSynthesis.cancel();
        setHighlight("a11y-word", null);
        setStatus("paused");
    }, [setStatus, stopEstimator]);

    const resume = useCallback(() => {
        if (statusRef.current !== "paused") {
            return;
        }

        startAtChunk(chunkIndexRef.current);
    }, [startAtChunk]);

    const skipBlock = useCallback((direction: 1 | -1) => {

        if (statusRef.current === "idle") {
            play(0);
            return;
        }

        const target = Math.max(0, currentBlockRef.current + direction);
        const index = chunksRef.current.findIndex((c) => c.block === target);

        if (index === -1) {
            if (direction === 1) {
                finish();
            }
            return;
        }

        currentBlockRef.current = -1; // force block highlight refresh
        startAtChunk(index);
    }, [finish, play, startAtChunk]);

    // Speed/voice changed mid-sentence: apply it straight away by
    // restarting the current chunk.
    useEffect(() => {
        const changed = rateRef.current !== rate || voiceRef.current !== voiceURI;

        rateRef.current = rate;
        voiceRef.current = voiceURI;

        if (changed && statusRef.current === "playing") {
            startAtChunk(chunkIndexRef.current);
        }
    }, [rate, voiceURI, startAtChunk]);

    // Never keep talking after the widget goes away.
    useEffect(() => {
        return () => {
            tokenRef.current++;
            if (estimatorRef.current !== null) {
                window.clearTimeout(estimatorRef.current);
            }
            if (isSpeechSupported()) {
                window.speechSynthesis.cancel();
            }
            clearHighlights();
        };
    }, []);

    return {
        supported,
        status,
        blockIndex,
        blockCount,
        play,
        playFromElement,
        pause,
        resume,
        stop: finish,
        next: () => skipBlock(1),
        prev: () => skipBlock(-1),
    };
}
