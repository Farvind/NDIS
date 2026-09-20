import { useState } from "react";
import type { CSSProperties, ReactNode } from "react";

interface BuilderLayoutProps {
    sidebar: ReactNode;
    canvas: ReactNode;
    properties: ReactNode;
}

// On phones/small tablets a 3-column grid (elements | canvas | properties)
// has nowhere to go — there just isn't enough width. Below the
// `--stacked` breakpoint (see index.css) the layout switches to a single
// full-width pane at a time, controlled by this tab bar. The tab bar
// itself is hidden by CSS above that breakpoint, so on desktop/iPad
// landscape all three panels keep showing side by side as before.
type PanelTab = "sidebar" | "canvas" | "properties";

// Width for a collapsed side panel's thin rail — just enough to hold
// the expand button. Uses a CSS var with this as the fallback, so if
// the stylesheet defines --builder-collapsed-width it wins.
const COLLAPSED_WIDTH = "var(--builder-collapsed-width, 40px)";

const collapseButtonStyle: CSSProperties = {
    border: "none",
    background: "none",
    cursor: "pointer",
    fontSize: 12,
    color: "#64748b",
    padding: "6px 4px",
    width: "100%",
    textAlign: "center",
};

function BuilderLayout({
    sidebar,
    canvas,
    properties,
}: BuilderLayoutProps) {

    const [activePanel, setActivePanel] =
        useState<PanelTab>("canvas");

    // Desktop-only collapse state (WordPress-style: hide a panel down
    // to a thin rail to give the canvas more room, without losing the
    // 3-column layout the way the mobile tab bar does).
    const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
    const [propertiesCollapsed, setPropertiesCollapsed] = useState(false);

    const tabs: { id: PanelTab; label: string }[] = [
        { id: "sidebar", label: "Elements" },
        { id: "canvas", label: "Canvas" },
        { id: "properties", label: "Properties" },
    ];

    // Only override the grid's column widths while something is
    // collapsed — otherwise leave the stylesheet's own widths alone
    // so nothing changes for the default (nothing-collapsed) case.
    const gridTemplateColumns = (sidebarCollapsed || propertiesCollapsed)
        ? [
            sidebarCollapsed ? COLLAPSED_WIDTH : "var(--builder-sidebar-width, 260px)",
            "1fr",
            propertiesCollapsed ? COLLAPSED_WIDTH : "var(--builder-properties-width, 320px)",
        ].join(" ")
        : undefined;

    return (
        <div
            className={`builder-layout builder-layout--active-${activePanel}`}
            style={gridTemplateColumns ? { gridTemplateColumns } : undefined}
        >

            <div className="builder-mobile-tabs">
                {tabs.map((tab) => (
                    <button
                        key={tab.id}
                        type="button"
                        className={
                            activePanel === tab.id
                                ? "builder-mobile-tab active"
                                : "builder-mobile-tab"
                        }
                        onClick={() => setActivePanel(tab.id)}
                    >
                        {tab.label}
                    </button>
                ))}
            </div>

            <aside className="builder-sidebar" style={sidebarCollapsed ? { overflow: "hidden", padding: 0 } : undefined}>
                <button
                    type="button"
                    onClick={() => setSidebarCollapsed((v) => !v)}
                    title={sidebarCollapsed ? "Show Elements panel" : "Collapse Elements panel"}
                    style={collapseButtonStyle}
                >
                    {sidebarCollapsed ? "▶" : "◀ Collapse"}
                </button>
                {!sidebarCollapsed && sidebar}
            </aside>

            <main className="builder-canvas">
                {canvas}
            </main>

            <aside className="builder-properties" style={propertiesCollapsed ? { overflow: "hidden", padding: 0 } : undefined}>
                <button
                    type="button"
                    onClick={() => setPropertiesCollapsed((v) => !v)}
                    title={propertiesCollapsed ? "Show Properties panel" : "Collapse Properties panel"}
                    style={collapseButtonStyle}
                >
                    {propertiesCollapsed ? "◀" : "Collapse ▶"}
                </button>
                {!propertiesCollapsed && properties}
            </aside>

        </div>
    );
}

export default BuilderLayout;