import type { CSSProperties } from "react";

import type { FooterSettings } from "../builder/types/builder";

interface SiteFooterViewProps {
    settings?: FooterSettings;
}

const justifyContentByLayout: Record<
    NonNullable<FooterSettings["layout"]>,
    CSSProperties["justifyContent"]
> = {
    "space-between": "space-between",
    center: "center",
    left: "flex-start",
    right: "flex-end",
};

// Inline so the footer never depends on an external icon package —
// same reasoning as the hamburger bars in SiteHeaderView being drawn
// with plain <span> rectangles instead of an icon font.
function FacebookIcon({ color, size = 18 }: { color: string; size?: number }) {
    return (
        <svg
            width={size}
            height={size}
            viewBox="0 0 24 24"
            xmlns="http://www.w3.org/2000/svg"
            aria-hidden="true"
        >
            <path
                fill={color}
                d="M22 12.06C22 6.53 17.52 2.04 12 2.04S2 6.53 2 12.06c0 5 3.66 9.15 8.44 9.9v-7.01H7.9v-2.89h2.54V9.85c0-2.51 1.49-3.9 3.77-3.9 1.09 0 2.24.2 2.24.2v2.46h-1.26c-1.24 0-1.63.77-1.63 1.56v1.87h2.78l-.45 2.89h-2.33v7.01c4.78-.75 8.44-4.9 8.44-9.9Z"
            />
        </svg>
    );
}

function FacebookButton({ settings }: { settings?: FooterSettings }) {

    const facebookUrl = settings?.facebookUrl?.trim();

    if (!facebookUrl) {
        return null;
    }

    const showButton = settings?.showFacebookButton ?? true;

    if (!showButton) {
        return null;
    }

    const style = settings?.facebookButtonStyle ?? "icon";
    const color = settings?.facebookButtonColor ?? "#1877F2";
    const label = settings?.facebookButtonText || "Follow us on Facebook";

    const commonStyle: CSSProperties = {
        display: "inline-flex",
        alignItems: "center",
        gap: 8,
        textDecoration: "none",
        cursor: "pointer",
    };

    if (style === "button") {
        return (
            <a
                href={facebookUrl}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={label}
                style={{
                    ...commonStyle,
                    padding: "8px 16px",
                    borderRadius: 6,
                    backgroundColor: color,
                    color: "#ffffff",
                    fontSize: 13,
                    fontWeight: 600,
                }}
            >
                <FacebookIcon color="#ffffff" size={16} />
                {label}
            </a>
        );
    }

    return (
        <a
            href={facebookUrl}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Visit our Facebook page"
            style={{
                ...commonStyle,
                width: 36,
                height: 36,
                borderRadius: "50%",
                backgroundColor: color,
                justifyContent: "center",
            }}
        >
            <FacebookIcon color="#ffffff" />
        </a>
    );
}

function SiteFooterView({ settings }: SiteFooterViewProps) {

    const layout = settings?.layout ?? "space-between";

    const footerStyle: CSSProperties = {
        display: "flex",
        flexWrap: "wrap",
        alignItems: "center",
        justifyContent: justifyContentByLayout[layout],
        gap: 16,
        padding: "24px 40px",
        backgroundColor: settings?.backgroundColor ?? "#18181b",
        color: settings?.textColor ?? "#ffffff",
        boxSizing: "border-box",
        width: "100%",
        fontSize: 13,
    };

    const copyrightText =
        settings?.copyrightText || `© ${new Date().getFullYear()} Blackhorse Services`;

    return (
        <footer style={footerStyle}>
            {copyrightText && (
                <span style={{ color: settings?.textColor ?? "#ffffff" }}>
                    {copyrightText}
                </span>
            )}

            <FacebookButton settings={settings} />
        </footer>
    );
}

export default SiteFooterView;
