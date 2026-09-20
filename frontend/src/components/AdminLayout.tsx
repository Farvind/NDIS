import { useEffect, useState } from "react";
import { Outlet } from "react-router-dom";
import Sidebar from "./Sidebar";
import Header from "./Header";

const SIDEBAR_COLLAPSED_KEY = "admin-sidebar-collapsed";

function AdminLayout() {

    // Persisted so the sidebar stays collapsed while you're working
    // in the page builder, across route changes and reloads.
    const [collapsed, setCollapsed] = useState(() => {
        if (typeof window === "undefined") return false;
        return window.localStorage.getItem(SIDEBAR_COLLAPSED_KEY) === "1";
    });

    useEffect(() => {
        window.localStorage.setItem(SIDEBAR_COLLAPSED_KEY, collapsed ? "1" : "0");
    }, [collapsed]);

    return (
        <div className="cms">
            <Sidebar collapsed={collapsed} />

            <div className="main">
                <Header
                    collapsed={collapsed}
                    onToggleSidebar={() => setCollapsed((prev) => !prev)}
                />

                <main className="content">
                    <Outlet />
                </main>
            </div>
        </div>
    );
}

export default AdminLayout;
