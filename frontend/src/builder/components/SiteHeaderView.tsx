import { useEffect, useState } from "react";
import type { CSSProperties, ReactNode } from "react";

import type { HeaderSettings } from "../builder/types/builder";

export interface SiteHeaderNavItem {
    id: string | number;
    label: string;
    to: string;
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
            {settings?.logoText || "Blackhorse"}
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
                    {navItems.map((item) => (
                        <HeaderNavLink
                            key={item.id}
                            to={item.to}
                            settings={settings}
                            renderLink={renderLink}
                        >
                            {item.label}
                        </HeaderNavLink>
                    ))}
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
                            <HeaderNavLink
                                key={item.id}
                                to={item.to}
                                settings={settings}
                                renderLink={renderLink}
                                onClick={() => setMenuOpen(false)}
                            >
                                {item.label}
                            </HeaderNavLink>
                        ))}
                    </div>
                </>
            )}
        </header>
    );
}

export default SiteHeaderView;
