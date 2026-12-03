import { useEffect, useState } from "react";
import type { CSSProperties, ReactNode } from "react";

import type { HeaderSettings } from "../types/builder";

export interface SiteHeaderNavItem {
    id: string | number;
    label: string;
    to: string;

    // When present, this item renders as a dropdown trigger and
    // `to` becomes optional in practice — pass "#" for a trigger
    // that shouldn't navigate anywhere on its own. Only one level
    // deep; a child's own `children` (if any) is ignored.
    children?: SiteHeaderNavItem[];
}

interface SiteHeaderViewProps {
    settings?: HeaderSettings;
    navItems: SiteHeaderNavItem[];

    // Used by the Builder's live preview to force a device width
    // regardless of the real browser window, so switching the
    // device toggle shows the hamburger without resizing anything.
    previewDevice?: "desktop" | "tablet" | "mobile";

    // Swaps <a>/router <Link> rendering for the preview, where
    // navigating away would break the builder.
    renderLink?: (to: string, children: ReactNode, style: CSSProperties) => ReactNode;
}

const TABLET_BREAKPOINT = 1024;

function useIsCompact(previewDevice?: "desktop" | "tablet" | "mobile") {
    const [windowWidth, setWindowWidth] = useState(
        typeof window !== "undefined" ? window.innerWidth : 1200
    );

    useEffect(() => {
        if (previewDevice) {
            return;
        }

        function onResize() {
            setWindowWidth(window.innerWidth);
        }

        window.addEventListener("resize", onResize);
        return () => window.removeEventListener("resize", onResize);
    }, [previewDevice]);

    // Tablet and mobile previews both collapse to the hamburger;
    // only the desktop preview shows the full nav.
    if (previewDevice) {
        return previewDevice !== "desktop";
    }

    return windowWidth <= TABLET_BREAKPOINT;
}

function defaultRenderLink(to: string, children: ReactNode, style: CSSProperties): ReactNode {
    return (
        <a href={to} style={style}>
            {children}
        </a>
    );
}

// ---------------------------------------------
// NAV LINK
//
// Handles the configurable hover style (color
// change, underline, or scale-up) via live state,
// since CSS alone can't be theme-driven like this.
// ---------------------------------------------

function HeaderNavLink({
    to,
    settings,
    renderLink,
    onClick,
    children,
}: {
    to: string;
    settings?: HeaderSettings;
    renderLink: (to: string, children: ReactNode, style: CSSProperties) => ReactNode;
    onClick?: () => void;
    children: ReactNode;
}) {
    const [hovered, setHovered] = useState(false);

    const hoverStyle = settings?.hoverStyle ?? "color";
    const linkColor = settings?.linkColor ?? "#d4d4d8";
    const hoverColor = settings?.linkHoverColor ?? "#ffffff";

    const style: CSSProperties = {
        color: hoverStyle === "color" && hovered ? hoverColor : linkColor,
        textDecoration: hoverStyle === "underline" && hovered ? "underline" : "none",
        transform: hoverStyle === "scale" && hovered ? "scale(1.08)" : "scale(1)",
        display: "inline-block",
        transition: "color 0.15s ease, transform 0.15s ease",
        cursor: "pointer",
    };

    return (
        <span
            onMouseEnter={() => setHovered(true)}
            onMouseLeave={() => setHovered(false)}
            onClick={onClick}
        >
            {renderLink(to, children, style)}
        </span>
    );
}

// ---------------------------------------------
// NAV DROPDOWN (desktop)
//
// Opens on hover (mouse) and on click (keyboard/touch), and closes
// when the pointer leaves the whole trigger+menu group. The trigger
// itself still renders as a normal HeaderNavLink so top-level color/
// hover styling stays consistent whether or not it has children.
// ---------------------------------------------

function HeaderNavDropdown({
    item,
    settings,
    renderLink,
}: {
    item: SiteHeaderNavItem;
    settings?: HeaderSettings;
    renderLink: (to: string, children: ReactNode, style: CSSProperties) => ReactNode;
}) {
    const [open, setOpen] = useState(false);

    const menuBg = settings?.backgroundColor ?? "#18181b";
    const linkColor = settings?.linkColor ?? "#d4d4d8";

    return (
        <div
            style={{ position: "relative", paddingBottom: 12 }}
            onMouseEnter={() => setOpen(true)}
            onMouseLeave={() => setOpen(false)}
        >
            <span
                onClick={() => setOpen((v) => !v)}
                style={{ display: "inline-flex", alignItems: "center", gap: 4, cursor: "pointer" }}
            >
                <HeaderNavLink to={item.to} settings={settings} renderLink={renderLink}>
                    {item.label}
                </HeaderNavLink>
                <span style={{ fontSize: 10, color: linkColor, transform: open ? "rotate(180deg)" : "none", transition: "transform 0.15s ease" }}>
                    ▾
                </span>
            </span>

            {open && item.children && item.children.length > 0 && (
                <div
                    style={{
                        position: "absolute",
                        top: "100%",
                        left: 0,
                        minWidth: 180,
                        backgroundColor: menuBg,
                        boxShadow: "0 8px 24px rgba(0,0,0,0.25)",
                        borderRadius: 6,
                        padding: "8px 0",
                        display: "flex",
                        flexDirection: "column",
                        zIndex: 101,
                    }}
                >
                    {item.children.map((child) => (
                        <div key={child.id} style={{ padding: "6px 16px" }}>
                            <HeaderNavLink to={child.to} settings={settings} renderLink={renderLink}>
                                {child.label}
                            </HeaderNavLink>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}

// ---------------------------------------------
// NAV ITEM (mobile)
//
// A mobile slide-out menu can't rely on hover, so an item with
// children gets its own expand/collapse toggle instead of a
// dropdown. Tapping the label still follows the link (or does
// nothing useful for a "#" trigger); tapping the chevron only
// expands/collapses the indented child list.
// ---------------------------------------------

function MobileNavItem({
    item,
    settings,
    renderLink,
    onNavigate,
}: {
    item: SiteHeaderNavItem;
    settings?: HeaderSettings;
    renderLink: (to: string, children: ReactNode, style: CSSProperties) => ReactNode;
    onNavigate: () => void;
}) {
    const [expanded, setExpanded] = useState(false);
    const hasChildren = Boolean(item.children && item.children.length > 0);

    return (
        <div>
            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <HeaderNavLink to={item.to} settings={settings} renderLink={renderLink} onClick={onNavigate}>
                    {item.label}
                </HeaderNavLink>

                {hasChildren && (
                    <button
                        type="button"
                        onClick={() => setExpanded((v) => !v)}
                        aria-label={expanded ? `Collapse ${item.label}` : `Expand ${item.label}`}
                        style={{
                            border: "none",
                            background: "none",
                            color: settings?.textColor ?? "#ffffff",
                            fontSize: 12,
                            cursor: "pointer",
                            padding: 4,
                            transform: expanded ? "rotate(180deg)" : "none",
                            transition: "transform 0.15s ease",
                        }}
                    >
                        ▾
                    </button>
                )}
            </div>

            {hasChildren && expanded && (
                <div style={{ display: "flex", flexDirection: "column", gap: 12, marginTop: 12, marginLeft: 16 }}>
                    {item.children!.map((child) => (
                        <HeaderNavLink key={child.id} to={child.to} settings={settings} renderLink={renderLink} onClick={onNavigate}>
                            {child.label}
                        </HeaderNavLink>
                    ))}
                </div>
            )}
        </div>
    );
}

function SiteHeaderView({
    settings,
    navItems,
    previewDevice,
    renderLink = defaultRenderLink,
}: SiteHeaderViewProps) {

    const isCompact = useIsCompact(previewDevice);
    const [menuOpen, setMenuOpen] = useState(false);
    const menuPosition = settings?.mobileMenuPosition ?? "right";

    // Close the mobile menu automatically if the preview
    // device switches back to desktop.
    useEffect(() => {
        if (!isCompact) {
            setMenuOpen(false);
        }
    }, [isCompact]);

    const headerStyle: CSSProperties = {
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        gap: 24,
        padding: "18px 40px",
        backgroundColor: settings?.backgroundColor ?? "#18181b",
        color: settings?.textColor ?? "#ffffff",
        position: (settings?.stickyHeader ?? true) && !previewDevice ? "sticky" : "relative",
        top: 0,
        zIndex: 100,
        boxSizing: "border-box",
        width: "100%",
    };

    const navStyle: CSSProperties = {
        display: "flex",
        flexWrap: "wrap",
        alignItems: "flex-start",
        gap: 18,
        fontFamily: settings?.navFontFamily ?? "inherit",
        fontSize: settings?.navFontSize ?? 14,
    };

    const logo = settings?.logoUrl ? (
        <img
            src={settings.logoUrl}
            alt={settings.logoText || "Logo"}
            style={{ width: settings.logoWidth ?? 140, display: "block" }}
        />
    ) : (
        <span style={{ fontSize: 20, fontWeight: 700, color: settings?.textColor ?? "#ffffff" }}>
            {settings?.logoText || "WestCoastDWA"}
        </span>
    );

    return (
        <header style={headerStyle}>
            {renderLink("/", logo, { textDecoration: "none" })}

            {isCompact ? (
                <button
                    type="button"
                    onClick={() => setMenuOpen((open) => !open)}
                    aria-label="Toggle menu"
                    style={{
                        border: "none",
                        background: "transparent",
                        cursor: "pointer",
                        padding: 4,
                        display: "flex",
                        flexDirection: "column",
                        gap: 5,
                    }}
                >
                    {[0, 1, 2].map((i) => (
                        <span
                            key={i}
                            style={{
                                width: 26,
                                height: 3,
                                borderRadius: 2,
                                backgroundColor: settings?.hamburgerColor ?? settings?.textColor ?? "#ffffff",
                            }}
                        />
                    ))}
                </button>
            ) : (
                <nav style={navStyle}>
                    {navItems.map((item) =>
                        item.children && item.children.length > 0 ? (
                            <HeaderNavDropdown
                                key={item.id}
                                item={item}
                                settings={settings}
                                renderLink={renderLink}
                            />
                        ) : (
                            <HeaderNavLink
                                key={item.id}
                                to={item.to}
                                settings={settings}
                                renderLink={renderLink}
                            >
                                {item.label}
                            </HeaderNavLink>
                        )
                    )}
                </nav>
            )}

            {isCompact && (
                <>
                    {/* Backdrop — only on the real site, not the fixed-size builder preview */}
                    {menuOpen && !previewDevice && (
                        <div
                            onClick={() => setMenuOpen(false)}
                            style={{
                                position: "fixed",
                                inset: 0,
                                backgroundColor: "rgba(0,0,0,0.4)",
                                zIndex: 98,
                            }}
                        />
                    )}

                    <div
                        style={{
                            position: previewDevice ? "absolute" : "fixed",
                            top: 0,
                            bottom: previewDevice ? undefined : 0,
                            height: previewDevice ? 260 : undefined,
                            left: menuPosition === "left" ? 0 : undefined,
                            right: menuPosition === "right" ? 0 : undefined,
                            width: "min(78%, 300px)",
                            transform: menuOpen ? "translateX(0)" : `translateX(${menuPosition === "left" ? "-100%" : "100%"})`,
                            transition: "transform 0.25s ease",
                            backgroundColor: settings?.mobileMenuBg ?? settings?.backgroundColor ?? "#18181b",
                            zIndex: 99,
                            padding: "24px 24px",
                            display: "flex",
                            flexDirection: "column",
                            gap: 16,
                            fontFamily: settings?.navFontFamily ?? "inherit",
                            fontSize: settings?.navFontSize ?? 16,
                            boxSizing: "border-box",
                            boxShadow: menuOpen ? "0 0 24px rgba(0,0,0,0.25)" : "none",
                        }}
                    >
                        <button
                            type="button"
                            onClick={() => setMenuOpen(false)}
                            aria-label="Close menu"
                            style={{
                                alignSelf: menuPosition === "left" ? "flex-end" : "flex-start",
                                border: "none",
                                background: "none",
                                color: settings?.textColor ?? "#ffffff",
                                fontSize: 22,
                                cursor: "pointer",
                                marginBottom: 8,
                                lineHeight: 1,
                            }}
                        >
                            ×
                        </button>

                        {navItems.map((item) => (
                            <MobileNavItem
                                key={item.id}
                                item={item}
                                settings={settings}
                                renderLink={renderLink}
                                onNavigate={() => setMenuOpen(false)}
                            />
                        ))}
                    </div>
                </>
            )}
        </header>
    );
}

export default SiteHeaderView;
