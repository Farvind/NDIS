import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { CSSProperties, ReactNode } from "react";
import { createPortal } from "react-dom";
import { useLocation } from "react-router-dom";

import "@fontsource/opendyslexic/400.css";
import "@fontsource/opendyslexic/700.css";
import "@fontsource/lexend/400.css";
import "@fontsource/lexend/700.css";
import "./accessibility.css";

import type { AccessibilitySettings } from "../builder/types/builder";
import { resolveAccessibilitySettings } from "./defaults";
import { useSpeechReader } from "./useSpeechReader";
import {
    DYSLEXIA_PRESET,
    TINT_COLORS,
    applyPrefsToDocument,
    clearPrefsFromDocument,
    defaultPrefs,
    isDyslexiaModeOn,
    loadPrefs,
    savePrefs,
} from "./preferences";
import type { ReadingFont, ReadingTint, VisitorPrefs } from "./preferences";

interface AccessibilityWidgetProps {
    settings?: AccessibilitySettings;
    // The element whose text gets read aloud — the public layout's <main>.
    getRoot: () => HTMLElement | null;
}

const HIGHLIGHT_SWATCHES = ["#fde047", "#86efac", "#7dd3fc", "#f9a8d4", "#fdba74"];

const FONT_OPTIONS: Array<{ value: ReadingFont; label: string; family?: string }> = [
    { value: "default", label: "Site font" },
    { value: "opendyslexic", label: "OpenDyslexic", family: "\"OpenDyslexic\", sans-serif" },
    { value: "lexend", label: "Lexend", family: "\"Lexend\", sans-serif" },
    { value: "verdana", label: "Verdana", family: "Verdana, sans-serif" },
];

const TINT_OPTIONS: Array<{ value: ReadingTint; label: string }> = [
    { value: "none", label: "None" },
    { value: "cream", label: "Cream" },
    { value: "blue", label: "Blue" },
    { value: "green", label: "Green" },
    { value: "peach", label: "Peach" },
];

// ---------------------------------------------
// ICONS (inline so there's no icon-font dependency)
// ---------------------------------------------

function AccessibilityIcon() {
    return (
        <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
            <circle cx="12" cy="4" r="2.2" />
            <path d="M4.2 8.2c.1-.6.6-1 1.2-.9 2.1.4 4.3.6 6.6.6s4.5-.2 6.6-.6c.6-.1 1.1.3 1.2.9.1.5-.3 1.1-.8 1.2-1.6.3-3.3.5-5 .6v3.4l1.9 6.9c.2.6-.2 1.2-.8 1.4-.6.1-1.1-.2-1.3-.8L12 15.7l-1.8 5.2c-.2.6-.7.9-1.3.8-.6-.2-1-.8-.8-1.4l1.9-6.9V10c-1.7-.1-3.4-.3-5-.6-.5-.1-.9-.7-.8-1.2z" />
        </svg>
    );
}

function PlayIcon() {
    return <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 5.5v13a1 1 0 0 0 1.5.9l10.2-6.5a1 1 0 0 0 0-1.7L9.5 4.6A1 1 0 0 0 8 5.5z" /></svg>;
}

function PauseIcon() {
    return <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="6" y="5" width="4" height="14" rx="1" /><rect x="14" y="5" width="4" height="14" rx="1" /></svg>;
}

function StopIcon() {
    return <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="6" y="6" width="12" height="12" rx="2" /></svg>;
}

function PrevIcon() {
    return <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M6 6h2v12H6zM9.5 12l8.5 6V6z" /></svg>;
}

function NextIcon() {
    return <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M16 6h2v12h-2zM6 18l8.5-6L6 6z" /></svg>;
}

function CloseIcon() {
    return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg>;
}

function SoundWaves() {
    return (
        <span className="a11y-waves" aria-hidden="true">
            <span /><span /><span /><span />
        </span>
    );
}

// ---------------------------------------------
// SMALL CONTROLS
// ---------------------------------------------

function Switch({ checked, onChange, label, description }: {
    checked: boolean;
    onChange: (next: boolean) => void;
    label: string;
    description?: string;
}) {
    return (
        <button
            type="button"
            role="switch"
            aria-checked={checked}
            className={checked ? "a11y-switch-row is-on" : "a11y-switch-row"}
            onClick={() => onChange(!checked)}
        >
            <span className="a11y-switch-text">
                <span className="a11y-switch-label">{label}</span>
                {description && <span className="a11y-switch-desc">{description}</span>}
            </span>
            <span className="a11y-switch" aria-hidden="true"><span /></span>
        </button>
    );
}

function Slider({ label, value, min, max, step, display, onChange }: {
    label: string;
    value: number;
    min: number;
    max: number;
    step: number;
    display: string;
    onChange: (value: number) => void;
}) {
    return (
        <label className="a11y-slider">
            <span className="a11y-slider-head">
                <span>{label}</span>
                <span className="a11y-slider-value">{display}</span>
            </span>
            <input
                type="range"
                min={min}
                max={max}
                step={step}
                value={value}
                onChange={(event) => onChange(Number(event.target.value))}
            />
        </label>
    );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
    return (
        <section className="a11y-section">
            <h3 className="a11y-section-title">{title}</h3>
            {children}
        </section>
    );
}

// ---------------------------------------------
// WIDGET
// ---------------------------------------------

function AccessibilityWidget({ settings, getRoot }: AccessibilityWidgetProps) {

    const config = useMemo(() => resolveAccessibilitySettings(settings), [settings]);
    const location = useLocation();

    const [open, setOpen] = useState(false);

    const [prefs, setPrefs] = useState<VisitorPrefs>(() =>
        loadPrefs(defaultPrefs(config.defaultRate, config.highlightColor))
    );

    const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);

    const panelRef = useRef<HTMLDivElement>(null);
    const fabRef = useRef<HTMLButtonElement>(null);

    const reader = useSpeechReader({
        getRoot,
        rate: prefs.rate,
        voiceURI: prefs.voiceURI,
    });

    const readAloudOn = config.enableReadAloud && reader.supported;
    const clickToReadOn = readAloudOn && config.enableClickToRead && prefs.clickToRead;

    const updatePrefs = useCallback((updates: Partial<VisitorPrefs>) => {
        setPrefs((current) => {
            const next = { ...current, ...updates };
            savePrefs(next);
            return next;
        });
    }, []);

    // Apply font / spacing / size / highlight colour to the live page.
    useEffect(() => {
        applyPrefsToDocument(prefs, {
            dyslexiaTools: config.enabled && config.enableDyslexiaTools,
            clickToRead: config.enabled && clickToReadOn,
            accentColor: config.accentColor,
        });
    }, [prefs, config, clickToReadOn]);

    // Leaving the public site (or the admin disabling the widget)
    // removes every override from <html>.
    useEffect(() => clearPrefsFromDocument, []);

    // Stop talking when the visitor navigates to another page.
    const { stop } = reader;

    useEffect(() => {
        stop();
    }, [location.pathname, stop]);

    // Voices load asynchronously in Chrome (voiceschanged).
    useEffect(() => {
        if (!reader.supported) {
            return;
        }

        const synth = window.speechSynthesis;

        const load = () => {
            const pageLang = (document.documentElement.lang || navigator.language || "en").slice(0, 2).toLowerCase();

            const list = synth.getVoices().slice().sort((a, b) => {
                const aMatch = a.lang.toLowerCase().startsWith(pageLang) ? 0 : 1;
                const bMatch = b.lang.toLowerCase().startsWith(pageLang) ? 0 : 1;
                return aMatch - bMatch || a.name.localeCompare(b.name);
            });

            setVoices(list);
        };

        load();
        synth.addEventListener("voiceschanged", load);

        return () => synth.removeEventListener("voiceschanged", load);
    }, [reader.supported]);

    // "Click to read": clicking any text starts reading from there.
    // Captured before links/buttons get the click, so following a link
    // doesn't happen while this mode is on.
    const { playFromElement } = reader;

    useEffect(() => {
        const root = getRoot();

        if (!clickToReadOn || !root) {
            return;
        }

        const handler = (event: MouseEvent) => {
            const target = event.target as Element | null;

            if (!target || target.closest(".a11y-widget, input, textarea, select")) {
                return;
            }

            if (playFromElement(target)) {
                event.preventDefault();
                event.stopPropagation();
            }
        };

        root.addEventListener("click", handler, true);

        return () => root.removeEventListener("click", handler, true);
    }, [clickToReadOn, getRoot, playFromElement]);

    // Escape closes the panel and returns focus to the button.
    useEffect(() => {
        if (!open) {
            return;
        }

        const onKey = (event: KeyboardEvent) => {
            if (event.key === "Escape") {
                setOpen(false);
                fabRef.current?.focus();
            }
        };

        window.addEventListener("keydown", onKey);
        panelRef.current?.focus();

        return () => window.removeEventListener("keydown", onKey);
    }, [open]);

    if (!config.enabled) {
        return null;
    }

    const dyslexiaOn = isDyslexiaModeOn(prefs);

    function toggleDyslexiaMode(next: boolean) {
        updatePrefs(next
            ? DYSLEXIA_PRESET
            : { font: "default", letterSpacing: 0, wordSpacing: 0, lineHeight: 0, tint: "none" });
    }

    function resetAll() {
        reader.stop();
        const fresh = defaultPrefs(config.defaultRate, config.highlightColor);
        setPrefs(fresh);
        savePrefs(fresh);
    }

    const playing = reader.status === "playing";
    const active = reader.status !== "idle";
    const progress = reader.blockCount > 0 && reader.blockIndex >= 0
        ? (reader.blockIndex + 1) / reader.blockCount
        : 0;

    const ringRadius = 46;
    const ringCircumference = 2 * Math.PI * ringRadius;

    const rootStyle = {
        "--a11y-btn": config.buttonColor,
        "--a11y-icon": config.iconColor,
        "--a11y-accent": config.accentColor,
        "--a11y-size": `${config.buttonSize}px`,
        "--a11y-ox": `${config.offsetX}px`,
        "--a11y-oy": `${config.offsetY}px`,
    } as CSSProperties;

    const className = [
        "a11y-widget",
        `a11y-pos-${config.position}`,
        config.showOnMobile ? "" : "a11y-hide-mobile",
    ].join(" ");

    const tint = config.enableDyslexiaTools && prefs.tint !== "none"
        ? TINT_COLORS[prefs.tint]
        : null;

    return createPortal(
        <>
            {tint && (
                <div className="a11y-tint" style={{ backgroundColor: tint }} aria-hidden="true" />
            )}

            <div className={className} style={rootStyle} data-a11y-skip>

                {prefs.minimised && config.allowHide ? (

                    <button
                        type="button"
                        className="a11y-tab"
                        onClick={() => updatePrefs({ minimised: false })}
                        aria-label={`Show ${config.label}`}
                        title={`Show ${config.label}`}
                    >
                        <AccessibilityIcon />
                    </button>

                ) : (
                    <>
                        {open && (
                            <div
                                ref={panelRef}
                                className="a11y-panel"
                                role="dialog"
                                aria-label={config.label}
                                tabIndex={-1}
                            >
                                <header className="a11y-panel-head">
                                    <h2>Accessibility</h2>
                                    <button
                                        type="button"
                                        className="a11y-icon-btn"
                                        onClick={() => setOpen(false)}
                                        aria-label="Close accessibility panel"
                                    >
                                        <CloseIcon />
                                    </button>
                                </header>

                                <div className="a11y-panel-body">

                                    {config.enableReadAloud && (
                                        <Section title="Read aloud">
                                            {!reader.supported ? (
                                                <p className="a11y-note">
                                                    Your browser doesn't support text-to-speech.
                                                </p>
                                            ) : (
                                                <>
                                                    <div className="a11y-player">
                                                        <button type="button" className="a11y-icon-btn" onClick={reader.prev} aria-label="Previous paragraph" disabled={!active}>
                                                            <PrevIcon />
                                                        </button>

                                                        <button
                                                            type="button"
                                                            className="a11y-play"
                                                            onClick={() => playing ? reader.pause() : reader.status === "paused" ? reader.resume() : reader.play()}
                                                            aria-label={playing ? "Pause reading" : reader.status === "paused" ? "Resume reading" : "Read this page aloud"}
                                                        >
                                                            {playing ? <PauseIcon /> : <PlayIcon />}
                                                            <span>{playing ? "Pause" : reader.status === "paused" ? "Resume" : "Read page"}</span>
                                                        </button>

                                                        <button type="button" className="a11y-icon-btn" onClick={reader.next} aria-label="Next paragraph" disabled={!active}>
                                                            <NextIcon />
                                                        </button>

                                                        <button type="button" className="a11y-icon-btn" onClick={reader.stop} aria-label="Stop reading" disabled={!active}>
                                                            <StopIcon />
                                                        </button>
                                                    </div>

                                                    <p className="a11y-progress" aria-live="polite">
                                                        {active
                                                            ? `Paragraph ${reader.blockIndex + 1} of ${reader.blockCount}`
                                                            : "Words are highlighted as they're read."}
                                                    </p>

                                                    <Slider
                                                        label="Speed"
                                                        value={prefs.rate}
                                                        min={0.5}
                                                        max={2}
                                                        step={0.1}
                                                        display={`${prefs.rate.toFixed(1)}×`}
                                                        onChange={(rate) => updatePrefs({ rate })}
                                                    />

                                                    {voices.length > 0 && (
                                                        <label className="a11y-field">
                                                            <span>Voice</span>
                                                            <select
                                                                value={prefs.voiceURI ?? ""}
                                                                onChange={(event) => updatePrefs({ voiceURI: event.target.value || null })}
                                                            >
                                                                <option value="">Browser default</option>
                                                                {voices.map((voice) => (
                                                                    <option key={voice.voiceURI} value={voice.voiceURI}>
                                                                        {voice.name} ({voice.lang})
                                                                    </option>
                                                                ))}
                                                            </select>
                                                        </label>
                                                    )}

                                                    <div className="a11y-field">
                                                        <span>Highlight colour</span>
                                                        <div className="a11y-swatches">
                                                            {HIGHLIGHT_SWATCHES.map((color) => (
                                                                <button
                                                                    key={color}
                                                                    type="button"
                                                                    className={prefs.highlightColor === color ? "a11y-swatch is-on" : "a11y-swatch"}
                                                                    style={{ backgroundColor: color }}
                                                                    onClick={() => updatePrefs({ highlightColor: color })}
                                                                    aria-label={`Highlight colour ${color}`}
                                                                    aria-pressed={prefs.highlightColor === color}
                                                                />
                                                            ))}
                                                        </div>
                                                    </div>

                                                    {config.enableClickToRead && (
                                                        <Switch
                                                            checked={prefs.clickToRead}
                                                            onChange={(clickToRead) => updatePrefs({ clickToRead })}
                                                            label="Click to read"
                                                            description="Click any text to start reading from there"
                                                        />
                                                    )}
                                                </>
                                            )}
                                        </Section>
                                    )}

                                    {config.enableDyslexiaTools && (
                                        <Section title="Reading">
                                            <Switch
                                                checked={dyslexiaOn}
                                                onChange={toggleDyslexiaMode}
                                                label="Dyslexia friendly"
                                                description="Clearer font, extra spacing, softer background"
                                            />

                                            <div className="a11y-field">
                                                <span>Font</span>
                                                <div className="a11y-segmented">
                                                    {FONT_OPTIONS.map((font) => (
                                                        <button
                                                            key={font.value}
                                                            type="button"
                                                            className={prefs.font === font.value ? "is-on" : ""}
                                                            style={font.family ? { fontFamily: font.family } : undefined}
                                                            onClick={() => updatePrefs({ font: font.value })}
                                                            aria-pressed={prefs.font === font.value}
                                                        >
                                                            {font.label}
                                                        </button>
                                                    ))}
                                                </div>
                                            </div>

                                            <Slider
                                                label="Text size"
                                                value={prefs.textScale}
                                                min={1}
                                                max={1.6}
                                                step={0.05}
                                                display={`${Math.round(prefs.textScale * 100)}%`}
                                                onChange={(textScale) => updatePrefs({ textScale })}
                                            />

                                            <Slider
                                                label="Letter spacing"
                                                value={prefs.letterSpacing}
                                                min={0}
                                                max={0.2}
                                                step={0.01}
                                                display={prefs.letterSpacing === 0 ? "Normal" : `+${prefs.letterSpacing.toFixed(2)}em`}
                                                onChange={(letterSpacing) => updatePrefs({ letterSpacing })}
                                            />

                                            <Slider
                                                label="Word spacing"
                                                value={prefs.wordSpacing}
                                                min={0}
                                                max={0.5}
                                                step={0.02}
                                                display={prefs.wordSpacing === 0 ? "Normal" : `+${prefs.wordSpacing.toFixed(2)}em`}
                                                onChange={(wordSpacing) => updatePrefs({ wordSpacing })}
                                            />

                                            <Slider
                                                label="Line height"
                                                value={prefs.lineHeight || 1.2}
                                                min={1.2}
                                                max={2.4}
                                                step={0.1}
                                                display={prefs.lineHeight === 0 ? "Normal" : prefs.lineHeight.toFixed(1)}
                                                onChange={(value) => updatePrefs({ lineHeight: value <= 1.2 ? 0 : value })}
                                            />

                                            <div className="a11y-field">
                                                <span>Background tint</span>
                                                <div className="a11y-swatches">
                                                    {TINT_OPTIONS.map((t) => (
                                                        <button
                                                            key={t.value}
                                                            type="button"
                                                            className={prefs.tint === t.value ? "a11y-swatch is-on" : "a11y-swatch"}
                                                            style={{ backgroundColor: t.value === "none" ? "#ffffff" : TINT_COLORS[t.value] }}
                                                            onClick={() => updatePrefs({ tint: t.value })}
                                                            aria-label={`${t.label} background tint`}
                                                            aria-pressed={prefs.tint === t.value}
                                                            title={t.label}
                                                        >
                                                            {t.value === "none" && <span className="a11y-swatch-none" />}
                                                        </button>
                                                    ))}
                                                </div>
                                            </div>
                                        </Section>
                                    )}
                                </div>

                                <footer className="a11y-panel-foot">
                                    <button type="button" className="a11y-link-btn" onClick={resetAll}>
                                        Reset all
                                    </button>

                                    {config.allowHide && (
                                        <button
                                            type="button"
                                            className="a11y-link-btn"
                                            onClick={() => {
                                                setOpen(false);
                                                updatePrefs({ minimised: true });
                                            }}
                                        >
                                            Hide button
                                        </button>
                                    )}
                                </footer>
                            </div>
                        )}

                        {active && !open && (
                            <div className="a11y-mini" role="group" aria-label="Reading controls">
                                <button
                                    type="button"
                                    className="a11y-icon-btn"
                                    onClick={() => playing ? reader.pause() : reader.resume()}
                                    aria-label={playing ? "Pause reading" : "Resume reading"}
                                >
                                    {playing ? <PauseIcon /> : <PlayIcon />}
                                </button>
                                <button
                                    type="button"
                                    className="a11y-icon-btn"
                                    onClick={reader.stop}
                                    aria-label="Stop reading"
                                >
                                    <StopIcon />
                                </button>
                            </div>
                        )}

                        <button
                            ref={fabRef}
                            type="button"
                            className={playing ? "a11y-fab is-reading" : "a11y-fab"}
                            onClick={() => setOpen((v) => !v)}
                            aria-label={config.label}
                            aria-expanded={open}
                            title={config.label}
                        >
                            {playing ? <SoundWaves /> : <AccessibilityIcon />}

                            {active && (
                                <svg className="a11y-ring" viewBox="0 0 100 100" aria-hidden="true">
                                    <circle cx="50" cy="50" r={ringRadius} className="a11y-ring-track" />
                                    <circle
                                        cx="50"
                                        cy="50"
                                        r={ringRadius}
                                        className="a11y-ring-fill"
                                        strokeDasharray={ringCircumference}
                                        strokeDashoffset={ringCircumference * (1 - progress)}
                                    />
                                </svg>
                            )}
                        </button>
                    </>
                )}
            </div>
        </>,
        document.body
    );
}

export default AccessibilityWidget;
