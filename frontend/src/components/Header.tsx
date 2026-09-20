interface HeaderProps {
    collapsed?: boolean;
    onToggleSidebar?: () => void;
}

function Header({ collapsed = false, onToggleSidebar }: HeaderProps) {
    return (
        <header
            className="header"
            style={{ display: "flex", alignItems: "center", gap: 12 }}
        >

            <button
                type="button"
                onClick={onToggleSidebar}
                aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
                title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
                style={{
                    width: 32,
                    height: 32,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    border: "1px solid #e2e8f0",
                    borderRadius: 6,
                    background: "#ffffff",
                    color: "#334155",
                    cursor: "pointer",
                    fontSize: 16,
                    lineHeight: 1,
                    flexShrink: 0,
                }}
            >
                {collapsed ? "»" : "«"}
            </button>

            <h1 style={{ margin: 0 }}>CMS</h1>

            <div className="admin" style={{ marginLeft: "auto" }}>
                Admin
            </div>

        </header>
    );
}

export default Header;
