import { NavLink } from "react-router-dom";

interface SidebarProps {
    collapsed?: boolean;
}

interface NavItem {
    to: string;
    label: string;
}

const navItems: NavItem[] = [
    { to: "/admin", label: "Dashboard" },
    { to: "/pages", label: "Pages" },
    { to: "/pages/new", label: "New Page" },
];

function Sidebar({ collapsed = false }: SidebarProps) {
    return (
        <aside className={collapsed ? "sidebar collapsed" : "sidebar"}>

            <div className="sidebar-logo" title="WestCoastDWA">
                {collapsed ? "W" : "WestCoastDWA"}
            </div>

            <nav className="sidebar-nav">

                {navItems.map((item) => (
                    <NavLink
                        key={item.to}
                        to={item.to}
                        title={item.label}
                        end={item.to === "/admin"}
                        className={({ isActive }) =>
                            isActive ? "nav-link active" : "nav-link"
                        }
                    >
                        {collapsed ? item.label.charAt(0) : item.label}
                    </NavLink>
                ))}

                <NavLink
                    to="/"
                    target="_blank"
                    rel="noreferrer"
                    title="View website"
                    className="nav-link"
                >
                    {collapsed ? "↗" : "View website"}
                </NavLink>

            </nav>

        </aside>
    );
}

export default Sidebar;
