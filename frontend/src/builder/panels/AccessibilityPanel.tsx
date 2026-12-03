import type { CSSProperties, ReactNode } from "react";

import type { AccessibilitySettings } from "../types/builder";
import { resolveAccessibilitySettings } from "../../accessibility/defaults";

interface AccessibilityPanelProps {
    settings?: AccessibilitySettings;
    onUpdate: (updates: Partial<AccessibilitySettings>) => void;
}

const labelStyle: CSSProperties = {
    display: "block",
    marginBottom: 6,
    fontSize: 13,
    fontWeight: 600,
    color: "#334155",
};

const inputStyle: CSSProperties = {
    width: "100%",
    padding: "8px 10px",
    boxSizing: "border-box",
    border: "1px solid #cbd5e1",
    borderRadius: 4,
    fontSize: 13,
    backgroundColor: "#ffffff",
};

const groupStyle: CSSProperties = {
    marginBottom: 20,
    paddingBottom: 16,
    borderBottom: "1px solid #e2e8f0",
};

const groupTitleStyle: CSSProperties = {
    margin: "0 0 12px",
    fontSize: 11,
    fontWeight: 700,
    letterSpacing: "0.06em",
    textTransform: "uppercase",
    color: "#64748b",
};

function Group({ title, children }: { title: string; children: ReactNode }) {
    return (
        <div style={groupStyle}>
            <h4 style={groupTitleStyle}>{title}</h4>
            {children}
        </div>
    );
}

function Checkbox({ checked, onChange, label, hint }: {
    checked: boolean;
    onChange: (value: boolean) => void;
    label: string;
    hint?: string;
}) {
    return (
        <label style={{ display: "flex", gap: 10, alignItems: "flex-start", marginBottom: 10, cursor: "pointer" }}>
            <input
                type="checkbox"
                checked={checked}
                onChange={(event) => onChange(event.target.checked)}
                style={{ marginTop: 2 }}
            />
            <span>
                <span style={{ fontSize: 13, color: "#0f172a" }}>{label}</span>
                {hint && <span style={{ display: "block", fontSize: 11, color: "#64748b", marginTop: 2 }}>{hint}</span>}
            </span>
        </label>
    );
}

function ColorField({ label, value, onChange }: {
    label: string;
    value: string;
    onChange: (value: string) => void;
}) {
    return (
        <div>
            <label style={labelStyle}>{label}</label>
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <input
                    type="color"
                    value={value}
                    onChange={(event) => onChange(event.target.value)}
                    style={{ width: 40, height: 32, padding: 2, border: "1px solid #cbd5e1", borderRadius: 4, cursor: "pointer" }}
                />
                <span style={{ fontSize: 12, color: "#64748b" }}>{value}</span>
            </div>
        </div>
    );
}

function AccessibilityPanel({ settings, onUpdate }: AccessibilityPanelProps) {

    // Show the effective value (saved value, or default) in every
    // field, so the panel reflects exactly what the live site does.
    const s = resolveAccessibilitySettings(settings);

    return (
        <div>
            <h3 style={{ marginTop: 0 }}>Accessibility Widget</h3>

            <p style={{ fontSize: 12, color: "#64748b", lineHeight: 1.5, marginTop: 0, marginBottom: 18 }}>
                A floating button on the live site with read-aloud (words highlighted as they're
                spoken) and dyslexia-friendly reading tools. Like the header, the live site uses the
                <strong> homepage's </strong> settings, so set this up in the homepage's builder.
                It reads whatever is on the page, so pages created through the backend work too.
            </p>

            <Group title="General">
                <Checkbox
                    checked={s.enabled}
                    onChange={(enabled) => onUpdate({ enabled })}
                    label="Show accessibility button on the live site"
                />
                <Checkbox
                    checked={s.showOnMobile}
                    onChange={(showOnMobile) => onUpdate({ showOnMobile })}
                    label="Show on phones"
                />
                <Checkbox
                    checked={s.allowHide}
                    onChange={(allowHide) => onUpdate({ allowHide })}
                    label="Let visitors hide the button"
                    hint="Shrinks it to a small faded circle they can bring back"
                />
            </Group>

            <Group title="Features">
                <Checkbox
                    checked={s.enableReadAloud}
                    onChange={(enableReadAloud) => onUpdate({ enableReadAloud })}
                    label="Read aloud (text-to-speech)"
                    hint="Uses the visitor's browser voices — no API key or cost"
                />
                <Checkbox
                    checked={s.enableClickToRead}
                    onChange={(enableClickToRead) => onUpdate({ enableClickToRead })}
                    label="Click-to-read option"
                    hint="Visitors can click any paragraph to start reading there"
                />
                <Checkbox
                    checked={s.enableDyslexiaTools}
                    onChange={(enableDyslexiaTools) => onUpdate({ enableDyslexiaTools })}
                    label="Dyslexia-friendly reading tools"
                    hint="Font (OpenDyslexic, Lexend…), text size, spacing, background tint"
                />

                <div style={{ marginTop: 12 }}>
                    <label style={labelStyle}>
                        Default reading speed ({s.defaultRate.toFixed(1)}×)
                    </label>
                    <input
                        type="range"
                        min={0.5}
                        max={2}
                        step={0.1}
                        value={s.defaultRate}
                        onChange={(event) => onUpdate({ defaultRate: Number(event.target.value) })}
                        style={{ width: "100%" }}
                    />
                </div>
            </Group>

            <Group title="Button">
                <div style={{ marginBottom: 12 }}>
                    <label style={labelStyle}>Position</label>
                    <select
                        value={s.position}
                        onChange={(event) => onUpdate({ position: event.target.value as AccessibilitySettings["position"] })}
                        style={inputStyle}
                    >
                        <option value="bottom-right">Bottom right</option>
                        <option value="bottom-left">Bottom left</option>
                    </select>
                </div>

                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, marginBottom: 12 }}>
                    <div>
                        <label style={labelStyle}>Side offset (px)</label>
                        <input
                            type="number"
                            value={s.offsetX}
                            onChange={(event) => onUpdate({ offsetX: Number(event.target.value) })}
                            style={inputStyle}
                        />
                    </div>
                    <div>
                        <label style={labelStyle}>Bottom offset (px)</label>
                        <input
                            type="number"
                            value={s.offsetY}
                            onChange={(event) => onUpdate({ offsetY: Number(event.target.value) })}
                            style={inputStyle}
                        />
                    </div>
                </div>

                <div style={{ marginBottom: 12 }}>
                    <label style={labelStyle}>Size ({s.buttonSize}px)</label>
                    <input
                        type="range"
                        min={44}
                        max={80}
                        step={2}
                        value={s.buttonSize}
                        onChange={(event) => onUpdate({ buttonSize: Number(event.target.value) })}
                        style={{ width: "100%" }}
                    />
                </div>

                <div style={{ marginBottom: 12 }}>
                    <label style={labelStyle}>Label (tooltip / screen readers)</label>
                    <input
                        type="text"
                        value={s.label}
                        onChange={(event) => onUpdate({ label: event.target.value })}
                        style={inputStyle}
                    />
                </div>

                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                    <ColorField label="Button colour" value={s.buttonColor} onChange={(buttonColor) => onUpdate({ buttonColor })} />
                    <ColorField label="Icon colour" value={s.iconColor} onChange={(iconColor) => onUpdate({ iconColor })} />
                    <ColorField label="Panel accent" value={s.accentColor} onChange={(accentColor) => onUpdate({ accentColor })} />
                    <ColorField label="Word highlight" value={s.highlightColor} onChange={(highlightColor) => onUpdate({ highlightColor })} />
                </div>
            </Group>

            <div>
                <h4 style={groupTitleStyle}>Preview</h4>
                <div
                    style={{
                        position: "relative",
                        height: 120,
                        border: "1px dashed #cbd5e1",
                        borderRadius: 8,
                        backgroundColor: "#f8fafc",
                        opacity: s.enabled ? 1 : 0.4,
                    }}
                >
                    <div
                        style={{
                            position: "absolute",
                            bottom: Math.min(s.offsetY, 40),
                            [s.position === "bottom-left" ? "left" : "right"]: Math.min(s.offsetX, 40),
                            width: s.buttonSize,
                            height: s.buttonSize,
                            borderRadius: "50%",
                            backgroundColor: s.buttonColor,
                            color: s.iconColor,
                            display: "grid",
                            placeItems: "center",
                            boxShadow: "0 6px 20px rgba(15,23,42,0.28)",
                        }}
                        title={s.label}
                    >
                        <svg viewBox="0 0 24 24" fill="currentColor" width="52%" height="52%" aria-hidden="true">
                            <circle cx="12" cy="4" r="2.2" />
                            <path d="M4.2 8.2c.1-.6.6-1 1.2-.9 2.1.4 4.3.6 6.6.6s4.5-.2 6.6-.6c.6-.1 1.1.3 1.2.9.1.5-.3 1.1-.8 1.2-1.6.3-3.3.5-5 .6v3.4l1.9 6.9c.2.6-.2 1.2-.8 1.4-.6.1-1.1-.2-1.3-.8L12 15.7l-1.8 5.2c-.2.6-.7.9-1.3.8-.6-.2-1-.8-.8-1.4l1.9-6.9V10c-1.7-.1-3.4-.3-5-.6-.5-.1-.9-.7-.8-1.2z" />
                        </svg>
                    </div>
                </div>
                <p style={{ fontSize: 11, color: "#64748b", marginTop: 8 }}>
                    Remember to click <strong>Save page</strong>. Open Preview to try reading aloud.
                </p>
            </div>
        </div>
    );
}

export default AccessibilityPanel;
