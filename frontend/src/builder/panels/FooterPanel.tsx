import type { FooterSettings } from "../types/builder";

import {
    fieldRow,
    sectionTitle,
    colorRow,
    inputStyle,
} from "./panelHelpers";


interface FooterPanelProps {
    settings?: FooterSettings;
    onUpdate: (updates: Partial<FooterSettings>) => void;
}

function FooterPanel({
    settings = {},
    onUpdate,
}: FooterPanelProps) {

    const showFacebookButton = settings.showFacebookButton ?? true;

    return (
        <div>

            <h2 style={{ marginTop: 0 }}>Site Footer</h2>

            <p style={{ color: "#64748b", fontSize: 13, marginTop: -6, marginBottom: 20 }}>
                These settings apply to the footer shown across the whole site.
                They take effect once this page is set as the Home page.
            </p>

            {/* ============ CONTENT ============ */}

            {sectionTitle("Content")}

            {fieldRow("Copyright / Footer Text",
                <input
                    type="text"
                    value={settings.copyrightText ?? ""}
                    onChange={(e) => onUpdate({ copyrightText: e.target.value })}
                    style={inputStyle}
                    placeholder="© 2026 Blackhorse. All rights reserved."
                />
            )}


            {/* ============ FACEBOOK BUTTON ============ */}

            {sectionTitle("Facebook Page Button")}

            <label style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 13, color: "#475569", cursor: "pointer", marginBottom: 16 }}>
                <input
                    type="checkbox"
                    checked={showFacebookButton}
                    onChange={(e) => onUpdate({ showFacebookButton: e.target.checked })}
                />
                Show Facebook button in footer
            </label>

            {showFacebookButton && (
                <>
                    {fieldRow("Facebook Page URL",
                        <input
                            type="text"
                            value={settings.facebookUrl ?? ""}
                            onChange={(e) => onUpdate({ facebookUrl: e.target.value })}
                            style={inputStyle}
                            placeholder="https://facebook.com/yourpage"
                        />
                    )}

                    <p style={{ color: "#94a3b8", fontSize: 12, marginTop: -10, marginBottom: 16 }}>
                        Clicking the button opens this URL in a new tab. The button
                        is hidden on the live site if this is left blank.
                    </p>

                    {fieldRow("Button Style",
                        <div style={{ display: "flex", gap: 5 }}>
                            {([
                                { value: "icon", label: "Icon only" },
                                { value: "button", label: "Icon + label" },
                            ] as const).map((opt) => (
                                <button
                                    key={opt.value}
                                    type="button"
                                    onClick={() => onUpdate({ facebookButtonStyle: opt.value })}
                                    style={{
                                        flex: 1,
                                        padding: "8px 4px",
                                        border: (settings.facebookButtonStyle ?? "icon") === opt.value
                                            ? "2px solid #2563eb"
                                            : "1px solid #cbd5e1",
                                        backgroundColor: (settings.facebookButtonStyle ?? "icon") === opt.value
                                            ? "#eff6ff"
                                            : "#fff",
                                        borderRadius: 5,
                                        cursor: "pointer",
                                        fontSize: 12,
                                        fontFamily: "inherit",
                                    }}
                                >
                                    {opt.label}
                                </button>
                            ))}
                        </div>
                    )}

                    {(settings.facebookButtonStyle ?? "icon") === "button" && fieldRow("Button Label",
                        <input
                            type="text"
                            value={settings.facebookButtonText ?? ""}
                            onChange={(e) => onUpdate({ facebookButtonText: e.target.value })}
                            style={inputStyle}
                            placeholder="Follow us on Facebook"
                        />
                    )}

                    {colorRow("Button Color", settings.facebookButtonColor ?? "#1877F2", (v) => onUpdate({ facebookButtonColor: v }))}
                </>
            )}


            {/* ============ COLORS ============ */}

            {sectionTitle("Colors")}

            {colorRow("Background", settings.backgroundColor ?? "#18181b", (v) => onUpdate({ backgroundColor: v }))}
            {colorRow("Text Color", settings.textColor ?? "#ffffff", (v) => onUpdate({ textColor: v }))}


            {/* ============ LAYOUT ============ */}

            {sectionTitle("Layout")}

            {fieldRow("Content Alignment",
                <div style={{ display: "flex", gap: 5 }}>
                    {([
                        { value: "space-between", label: "Split" },
                        { value: "center", label: "Center" },
                        { value: "left", label: "Left" },
                        { value: "right", label: "Right" },
                    ] as const).map((opt) => (
                        <button
                            key={opt.value}
                            type="button"
                            onClick={() => onUpdate({ layout: opt.value })}
                            style={{
                                flex: 1,
                                padding: "8px 4px",
                                border: (settings.layout ?? "space-between") === opt.value
                                    ? "2px solid #2563eb"
                                    : "1px solid #cbd5e1",
                                backgroundColor: (settings.layout ?? "space-between") === opt.value
                                    ? "#eff6ff"
                                    : "#fff",
                                borderRadius: 5,
                                cursor: "pointer",
                                fontSize: 12,
                                fontFamily: "inherit",
                            }}
                        >
                            {opt.label}
                        </button>
                    ))}
                </div>
            )}

            <p style={{ color: "#94a3b8", fontSize: 12, marginTop: 10 }}>
                "Split" puts the footer text on one side and the Facebook
                button on the other; the others center or align everything
                together as a group.
            </p>

        </div>
    );
}

export default FooterPanel;
