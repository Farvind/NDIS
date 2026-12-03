import { useRef } from "react";
import type { HeaderSettings } from "../types/builder";
import type { PublicNavPage } from "../../types/page";

import {
    fieldRow,
    sectionTitle,
    colorRow,
    inputStyle,
    selectStyle,
} from "./panelHelpers";


interface HeaderPanelProps {
    settings?: HeaderSettings;
    onUpdate: (updates: Partial<HeaderSettings>) => void;

    // The non-home pages currently shown in the nav, already
    // sorted by nav_order. Optional so the panel still renders
    // fine before the page list has loaded (or if a caller
    // doesn't wire reordering up at all).
    navPages?: PublicNavPage[];

    // Called with the full list of non-home page ids in their
    // new order whenever the user nudges one up or down.
    onReorderNav?: (orderedIds: Array<PublicNavPage["id"]>) => void;
}

// Local id generator for new nav links/sub-links — doesn't need to
// match the app-wide createId helper's format, just be unique
// within this settings object.
function newLinkId(): string {
    return `navlink-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

type NavLink = NonNullable<HeaderSettings["navLinks"]>[number];

const smallButtonStyle: React.CSSProperties = {
    border: "1px solid #cbd5e1",
    borderRadius: 4,
    background: "#fff",
    cursor: "pointer",
    fontSize: 12,
    lineHeight: 1,
    fontFamily: "inherit",
    padding: "5px 8px",
};

const fontOptions = [
    "Arial, sans-serif",
    "Helvetica, sans-serif",
    "Georgia, serif",
    "'Times New Roman', serif",
    "'Courier New', monospace",
    "Verdana, sans-serif",
    "'Trebuchet MS', sans-serif",
];

function HeaderPanel({
    settings = {},
    onUpdate,
    navPages = [],
    onReorderNav,
}: HeaderPanelProps) {

    const fileInputRef = useRef<HTMLInputElement>(null);

    function handleFileSelected(e: React.ChangeEvent<HTMLInputElement>) {
        const file = e.target.files?.[0];

        if (!file) {
            return;
        }

        if (!file.type.startsWith("image/")) {
            window.alert("Please choose an image file.");
            return;
        }

        if (file.size > 2 * 1024 * 1024) {
            window.alert("Please choose an image under 2MB.");
            return;
        }

        const reader = new FileReader();

        reader.onload = () => {
            if (typeof reader.result === "string") {
                onUpdate({ logoUrl: reader.result });
            }
        };

        reader.readAsDataURL(file);

        // Allow re-selecting the same file later
        e.target.value = "";
    }

    const navLinks: NavLink[] = settings.navLinks ?? [];

    function updateNavLinks(next: NavLink[]) {
        onUpdate({ navLinks: next });
    }

    function pageToLink(page: PublicNavPage): { label: string; url: string } {
        return { label: page.title, url: `/p/${page.slug}` };
    }

    function addTopLevelLink(fromPage?: PublicNavPage) {
        const base = fromPage ? pageToLink(fromPage) : { label: "New link", url: "#" };
        updateNavLinks([
            ...navLinks,
            { id: newLinkId(), ...base },
        ]);
    }

    function updateTopLevelLink(id: string, updates: Partial<NavLink>) {
        updateNavLinks(
            navLinks.map((link) => (link.id === id ? { ...link, ...updates } : link))
        );
    }

    function removeTopLevelLink(id: string) {
        updateNavLinks(navLinks.filter((link) => link.id !== id));
    }

    function moveTopLevelLink(id: string, direction: -1 | 1) {
        const index = navLinks.findIndex((link) => link.id === id);
        const targetIndex = index + direction;

        if (index === -1 || targetIndex < 0 || targetIndex >= navLinks.length) {
            return;
        }

        const reordered = [...navLinks];
        [reordered[index], reordered[targetIndex]] = [reordered[targetIndex], reordered[index]];
        updateNavLinks(reordered);
    }

    function addSubLink(parentId: string, fromPage?: PublicNavPage) {
        const base = fromPage ? pageToLink(fromPage) : { label: "New sub-link", url: "#" };
        updateNavLinks(
            navLinks.map((link) =>
                link.id === parentId
                    ? {
                          ...link,
                          children: [
                              ...(link.children ?? []),
                              { id: newLinkId(), ...base },
                          ],
                      }
                    : link
            )
        );
    }

    function updateSubLink(
        parentId: string,
        childId: string,
        updates: Partial<NonNullable<NavLink["children"]>[number]>
    ) {
        updateNavLinks(
            navLinks.map((link) =>
                link.id === parentId
                    ? {
                          ...link,
                          children: (link.children ?? []).map((child) =>
                              child.id === childId ? { ...child, ...updates } : child
                          ),
                      }
                    : link
            )
        );
    }

    function removeSubLink(parentId: string, childId: string) {
        updateNavLinks(
            navLinks.map((link) =>
                link.id === parentId
                    ? { ...link, children: (link.children ?? []).filter((child) => child.id !== childId) }
                    : link
            )
        );
    }

    function moveSubLink(parentId: string, childId: string, direction: -1 | 1) {
        updateNavLinks(
            navLinks.map((link) => {
                if (link.id !== parentId) {
                    return link;
                }

                const children = [...(link.children ?? [])];
                const index = children.findIndex((child) => child.id === childId);
                const targetIndex = index + direction;

                if (index === -1 || targetIndex < 0 || targetIndex >= children.length) {
                    return link;
                }

                [children[index], children[targetIndex]] = [children[targetIndex], children[index]];
                return { ...link, children };
            })
        );
    }

    function moveNavPage(pageId: PublicNavPage["id"], direction: -1 | 1) {

        if (!onReorderNav) {
            return;
        }

        const currentIds = navPages.map((page) => page.id);
        const index = currentIds.indexOf(pageId);
        const targetIndex = index + direction;

        if (index === -1 || targetIndex < 0 || targetIndex >= currentIds.length) {
            return;
        }

        const reorderedIds = [...currentIds];

        [reorderedIds[index], reorderedIds[targetIndex]] =
            [reorderedIds[targetIndex], reorderedIds[index]];

        onReorderNav(reorderedIds);
    }

    return (
        <div>

            <h2 style={{ marginTop: 0 }}>Site Header</h2>

            <p style={{ color: "#64748b", fontSize: 13, marginTop: -6, marginBottom: 20 }}>
                These settings apply to the header shown across the whole site.
                They take effect once this page is set as the Home page.
            </p>

            {/* ============ LOGO ============ */}

            {sectionTitle("Logo")}

            {fieldRow("Logo Text",
                <input
                    type="text"
                    value={settings.logoText ?? ""}
                    onChange={(e) => onUpdate({ logoText: e.target.value })}
                    style={inputStyle}
                    placeholder="Blackhorse"
                />
            )}

            {fieldRow("Logo Image",
                <div>
                    {settings.logoUrl && (
                        <div
                            style={{
                                display: "flex",
                                alignItems: "center",
                                gap: 10,
                                marginBottom: 8,
                                padding: 8,
                                border: "1px solid #e2e8f0",
                                borderRadius: 6,
                            }}
                        >
                            <img
                                src={settings.logoUrl}
                                alt="Logo preview"
                                style={{ maxHeight: 36, maxWidth: 120, display: "block" }}
                            />
                            <button
                                type="button"
                                onClick={() => onUpdate({ logoUrl: "" })}
                                style={{
                                    marginLeft: "auto",
                                    border: "none",
                                    background: "none",
                                    color: "#dc2626",
                                    cursor: "pointer",
                                    fontSize: 12,
                                }}
                            >
                                Remove
                            </button>
                        </div>
                    )}

                    <input
                        ref={fileInputRef}
                        type="file"
                        accept="image/*"
                        onChange={handleFileSelected}
                        style={{ display: "none" }}
                    />

                    <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        style={{
                            width: "100%",
                            padding: "9px 11px",
                            border: "1px dashed #94a3b8",
                            borderRadius: 6,
                            backgroundColor: "#f8fafc",
                            cursor: "pointer",
                            fontSize: 13,
                            fontFamily: "inherit",
                        }}
                    >
                        {settings.logoUrl ? "Replace image" : "Upload image"}
                    </button>
                </div>
            )}

            {fieldRow("...or Logo Image URL",
                <input
                    type="text"
                    value={settings.logoUrl?.startsWith("data:") ? "" : settings.logoUrl ?? ""}
                    onChange={(e) => onUpdate({ logoUrl: e.target.value })}
                    style={inputStyle}
                    placeholder="https://..."
                />
            )}

            <p style={{ color: "#94a3b8", fontSize: 12, marginTop: -10, marginBottom: 16 }}>
                Uploaded images are stored directly with the page (max 2MB). Check the
                live preview above the canvas to confirm it looks right.
            </p>

            {settings.logoUrl && fieldRow("Logo Width (px)",
                <input
                    type="number" min={20} max={400}
                    value={settings.logoWidth ?? 140}
                    onChange={(e) => onUpdate({ logoWidth: Number(e.target.value) })}
                    style={inputStyle}
                />
            )}


            {/* ============ MENU MODE ============ */}

            {sectionTitle("Navigation Menu")}

            <label style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 13, color: "#475569", cursor: "pointer", marginBottom: 16 }}>
                <input
                    type="checkbox"
                    checked={settings.useCustomNav ?? false}
                    onChange={(e) => onUpdate({ useCustomNav: e.target.checked })}
                />
                Use a custom menu instead of the automatic page list
            </label>

            {settings.useCustomNav ? (
                <div style={{ marginBottom: 20 }}>

                    <p style={{ color: "#94a3b8", fontSize: 12, marginTop: -6, marginBottom: 10 }}>
                        Build your own menu with any labels and URLs you like. Give an
                        item sub-links to turn it into a dropdown.
                    </p>

                    <div style={{ display: "flex", flexDirection: "column", gap: 12, marginBottom: 12 }}>
                        {navLinks.length === 0 && (
                            <div style={{ padding: "10px 11px", fontSize: 13, color: "#94a3b8", border: "1px dashed #e2e8f0", borderRadius: 6 }}>
                                No menu items yet — add one below.
                            </div>
                        )}

                        {navLinks.map((link, index) => (
                            <div
                                key={link.id}
                                style={{
                                    border: "1px solid #e2e8f0",
                                    borderRadius: 6,
                                    padding: 10,
                                }}
                            >
                                <div style={{ display: "flex", gap: 6, marginBottom: 6 }}>
                                    <input
                                        type="text"
                                        value={link.label}
                                        onChange={(e) => updateTopLevelLink(link.id, { label: e.target.value })}
                                        placeholder="Label"
                                        style={{ ...inputStyle, flex: 1 }}
                                    />

                                    <button type="button" style={smallButtonStyle} disabled={index === 0} onClick={() => moveTopLevelLink(link.id, -1)} aria-label={`Move ${link.label} up`}>↑</button>
                                    <button type="button" style={smallButtonStyle} disabled={index === navLinks.length - 1} onClick={() => moveTopLevelLink(link.id, 1)} aria-label={`Move ${link.label} down`}>↓</button>
                                    <button type="button" style={{ ...smallButtonStyle, color: "#dc2626" }} onClick={() => removeTopLevelLink(link.id)} aria-label={`Remove ${link.label}`}>✕</button>
                                </div>

                                <input
                                    type="text"
                                    value={link.url}
                                    onChange={(e) => updateTopLevelLink(link.id, { url: e.target.value })}
                                    placeholder="URL (e.g. /p/about or # if it's just a dropdown trigger)"
                                    style={{ ...inputStyle, marginBottom: 8 }}
                                />

                                {(link.children ?? []).length > 0 && (
                                    <div style={{ display: "flex", flexDirection: "column", gap: 6, marginLeft: 16, marginBottom: 8 }}>
                                        {(link.children ?? []).map((child, childIndex) => (
                                            <div key={child.id} style={{ display: "flex", gap: 6, alignItems: "center" }}>
                                                <input
                                                    type="text"
                                                    value={child.label}
                                                    onChange={(e) => updateSubLink(link.id, child.id, { label: e.target.value })}
                                                    placeholder="Sub-link label"
                                                    style={{ ...inputStyle, flex: 1 }}
                                                />
                                                <input
                                                    type="text"
                                                    value={child.url}
                                                    onChange={(e) => updateSubLink(link.id, child.id, { url: e.target.value })}
                                                    placeholder="URL"
                                                    style={{ ...inputStyle, flex: 1 }}
                                                />
                                                <button type="button" style={smallButtonStyle} disabled={childIndex === 0} onClick={() => moveSubLink(link.id, child.id, -1)} aria-label={`Move ${child.label} up`}>↑</button>
                                                <button type="button" style={smallButtonStyle} disabled={childIndex === (link.children?.length ?? 0) - 1} onClick={() => moveSubLink(link.id, child.id, 1)} aria-label={`Move ${child.label} down`}>↓</button>
                                                <button type="button" style={{ ...smallButtonStyle, color: "#dc2626" }} onClick={() => removeSubLink(link.id, child.id)} aria-label={`Remove ${child.label}`}>✕</button>
                                            </div>
                                        ))}
                                    </div>
                                )}

                                <div style={{ display: "flex", gap: 6 }}>
                                    <select
                                        defaultValue=""
                                        onChange={(e) => {
                                            const page = navPages.find((p) => String(p.id) === e.target.value);
                                            if (page) {
                                                addSubLink(link.id, page);
                                            }
                                            e.target.value = "";
                                        }}
                                        style={{ ...selectStyle, flex: 1 }}
                                    >
                                        <option value="" disabled>
                                            {navPages.length === 0 ? "No pages available" : "Add an existing page…"}
                                        </option>
                                        {navPages.map((page) => (
                                            <option key={page.id} value={String(page.id)}>
                                                {page.title}
                                            </option>
                                        ))}
                                    </select>

                                    <button
                                        type="button"
                                        onClick={() => addSubLink(link.id)}
                                        style={smallButtonStyle}
                                    >
                                        + Custom link
                                    </button>
                                </div>
                            </div>
                        ))}
                    </div>

                    <div style={{ display: "flex", gap: 6 }}>
                        <select
                            defaultValue=""
                            onChange={(e) => {
                                const page = navPages.find((p) => String(p.id) === e.target.value);
                                if (page) {
                                    addTopLevelLink(page);
                                }
                                e.target.value = "";
                            }}
                            style={{ ...selectStyle, flex: 1 }}
                        >
                            <option value="" disabled>
                                {navPages.length === 0 ? "No pages available" : "Add an existing page…"}
                            </option>
                            {navPages.map((page) => (
                                <option key={page.id} value={String(page.id)}>
                                    {page.title}
                                </option>
                            ))}
                        </select>

                        <button
                            type="button"
                            onClick={() => addTopLevelLink()}
                            style={{
                                padding: "9px 11px",
                                border: "1px dashed #94a3b8",
                                borderRadius: 6,
                                backgroundColor: "#f8fafc",
                                cursor: "pointer",
                                fontSize: 13,
                                fontFamily: "inherit",
                                whiteSpace: "nowrap",
                            }}
                        >
                            + Custom link
                        </button>
                    </div>

                </div>
            ) : (
                <>
                    <p style={{ color: "#94a3b8", fontSize: 12, marginTop: -10, marginBottom: 10 }}>
                        Home always shows first. Use the arrows to control the order the
                        rest of your pages appear in the nav menu.
                    </p>

                    <div
                        style={{
                            border: "1px solid #e2e8f0",
                            borderRadius: 6,
                            overflow: "hidden",
                            marginBottom: 20,
                        }}
                    >
                        <div
                            style={{
                                display: "flex",
                                alignItems: "center",
                                gap: 8,
                                padding: "9px 11px",
                                fontSize: 13,
                                color: "#94a3b8",
                                backgroundColor: "#f8fafc",
                                borderBottom: "1px solid #e2e8f0",
                            }}
                        >
                            <span style={{ flex: 1 }}>Home</span>
                            <span style={{ fontSize: 11 }}>Always first</span>
                        </div>

                        {navPages.length === 0 ? (
                            <div style={{ padding: "10px 11px", fontSize: 13, color: "#94a3b8" }}>
                                No other published pages yet.
                            </div>
                        ) : (
                            navPages.map((page, index) => (
                        <div
                            key={page.id}
                            style={{
                                display: "flex",
                                alignItems: "center",
                                gap: 8,
                                padding: "9px 11px",
                                fontSize: 13,
                                color: "#334155",
                                borderBottom:
                                    index < navPages.length - 1
                                        ? "1px solid #f1f5f9"
                                        : "none",
                            }}
                        >
                            <span
                                style={{
                                    flex: 1,
                                    overflow: "hidden",
                                    textOverflow: "ellipsis",
                                    whiteSpace: "nowrap",
                                }}
                            >
                                {page.title}
                            </span>

                            <button
                                type="button"
                                disabled={index === 0}
                                onClick={() => moveNavPage(page.id, -1)}
                                aria-label={`Move ${page.title} up`}
                                style={{
                                    width: 24,
                                    height: 24,
                                    border: "1px solid #cbd5e1",
                                    borderRadius: 4,
                                    background: "#fff",
                                    cursor: index === 0 ? "default" : "pointer",
                                    opacity: index === 0 ? 0.35 : 1,
                                    fontSize: 12,
                                    lineHeight: 1,
                                    fontFamily: "inherit",
                                }}
                            >
                                ↑
                            </button>

                            <button
                                type="button"
                                disabled={index === navPages.length - 1}
                                onClick={() => moveNavPage(page.id, 1)}
                                aria-label={`Move ${page.title} down`}
                                style={{
                                    width: 24,
                                    height: 24,
                                    border: "1px solid #cbd5e1",
                                    borderRadius: 4,
                                    background: "#fff",
                                    cursor:
                                        index === navPages.length - 1
                                            ? "default"
                                            : "pointer",
                                    opacity:
                                        index === navPages.length - 1
                                            ? 0.35
                                            : 1,
                                    fontSize: 12,
                                    lineHeight: 1,
                                    fontFamily: "inherit",
                                }}
                            >
                                ↓
                            </button>
                        </div>
                            ))
                        )}
                    </div>
                </>
            )}


            {/* ============ TYPOGRAPHY ============ */}

            {sectionTitle("Navigation Typography")}

            {fieldRow("Font Family",
                <select
                    value={settings.navFontFamily ?? fontOptions[0]}
                    onChange={(e) => onUpdate({ navFontFamily: e.target.value })}
                    style={selectStyle}
                >
                    {fontOptions.map((f) => (
                        <option key={f} value={f} style={{ fontFamily: f }}>
                            {f.split(",")[0].replace(/'/g, "")}
                        </option>
                    ))}
                </select>
            )}

            {fieldRow("Font Size (px)",
                <input
                    type="number" min={10} max={32}
                    value={settings.navFontSize ?? 14}
                    onChange={(e) => onUpdate({ navFontSize: Number(e.target.value) })}
                    style={inputStyle}
                />
            )}


            {/* ============ HOVER STYLE ============ */}

            {sectionTitle("Link Hover Style")}

            {fieldRow("On Hover",
                <div style={{ display: "flex", gap: 5 }}>
                    {([
                        { value: "color", label: "Color" },
                        { value: "underline", label: "Underline" },
                        { value: "scale", label: "Scale up" },
                    ] as const).map((opt) => (
                        <button
                            key={opt.value}
                            type="button"
                            onClick={() => onUpdate({ hoverStyle: opt.value })}
                            style={{
                                flex: 1,
                                padding: "8px 4px",
                                border: (settings.hoverStyle ?? "color") === opt.value
                                    ? "2px solid #2563eb"
                                    : "1px solid #cbd5e1",
                                backgroundColor: (settings.hoverStyle ?? "color") === opt.value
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

            {colorRow("Hover Color", settings.linkHoverColor ?? "#ffffff", (v) => onUpdate({ linkHoverColor: v }))}


            {/* ============ COLORS ============ */}

            {sectionTitle("Colors")}

            {colorRow("Background", settings.backgroundColor ?? "#18181b", (v) => onUpdate({ backgroundColor: v }))}
            {colorRow("Logo / Text Color", settings.textColor ?? "#ffffff", (v) => onUpdate({ textColor: v }))}
            {colorRow("Link Color", settings.linkColor ?? "#d4d4d8", (v) => onUpdate({ linkColor: v }))}


            {/* ============ LAYOUT ============ */}

            {sectionTitle("Layout")}

            <label style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 13, color: "#475569", cursor: "pointer", marginBottom: 16 }}>
                <input
                    type="checkbox"
                    checked={settings.stickyHeader ?? true}
                    onChange={(e) => onUpdate({ stickyHeader: e.target.checked })}
                />
                Sticky header (stays at top when scrolling)
            </label>


            {/* ============ MOBILE / TABLET ============ */}

            {sectionTitle("Mobile & Tablet Menu")}

            <p style={{ color: "#94a3b8", fontSize: 12, marginTop: -10, marginBottom: 14 }}>
                Below tablet width, the nav automatically collapses into a hamburger menu.
                Use the device toggle above the canvas to preview it.
            </p>

            {colorRow("Hamburger Icon Color", settings.hamburgerColor ?? settings.textColor ?? "#ffffff", (v) => onUpdate({ hamburgerColor: v }))}
            {colorRow("Mobile Menu Background", settings.mobileMenuBg ?? settings.backgroundColor ?? "#18181b", (v) => onUpdate({ mobileMenuBg: v }))}

            {fieldRow("Menu Opens From",
                <div style={{ display: "flex", gap: 5 }}>
                    {(["left", "right"] as const).map((side) => (
                        <button
                            key={side}
                            type="button"
                            onClick={() => onUpdate({ mobileMenuPosition: side })}
                            style={{
                                flex: 1,
                                padding: "8px 4px",
                                border: (settings.mobileMenuPosition ?? "right") === side
                                    ? "2px solid #2563eb"
                                    : "1px solid #cbd5e1",
                                backgroundColor: (settings.mobileMenuPosition ?? "right") === side
                                    ? "#eff6ff"
                                    : "#fff",
                                borderRadius: 5,
                                cursor: "pointer",
                                fontSize: 12,
                                textTransform: "capitalize",
                                fontFamily: "inherit",
                            }}
                        >
                            {side}
                        </button>
                    ))}
                </div>
            )}

        </div>
    );
}

export default HeaderPanel;
