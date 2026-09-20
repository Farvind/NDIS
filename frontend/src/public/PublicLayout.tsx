import { useEffect, useState } from "react";
import { Link, Outlet } from "react-router-dom";
import { getPublicNav, getPublicHome } from "../services/pageservice";
import type { PublicNavPage } from "../types/page";
import type { HeaderSettings, FooterSettings } from "../builder/types/builder";
import SiteHeaderView from "../builder/components/SiteHeaderView";
import type { SiteHeaderNavItem } from "../builder/components/SiteHeaderView";
import SiteFooterView from "../builder/components/SiteFooterView";

// ---------------------------------------------
// NAV ORDERING
//
// Sorts the (non-home) pages that appear in the header
// nav by their nav_order, lowest first. Pages that don't
// have a nav_order yet are left in whatever order the
// backend returned them, but pushed after every page that
// does have one — otherwise an unset (undefined) nav_order
// would sort unpredictably next to explicit numbers. Ties
// (equal nav_order) keep their relative backend order,
// since Array.prototype.sort in modern JS engines is
// guaranteed stable.
//
// Kept in sync with the identical helper in Builder.tsx,
// which uses it to build the same nav for the editor's
// live preview.
// ---------------------------------------------

function sortByNavOrder<T extends { nav_order?: number }>(
    pages: T[]
): T[] {

    return [...pages].sort((a, b) => {

        const aHasOrder = typeof a.nav_order === "number";
        const bHasOrder = typeof b.nav_order === "number";

        if (aHasOrder && bHasOrder) {
            return (a.nav_order as number) - (b.nav_order as number);
        }

        if (aHasOrder) {
            return -1;
        }

        if (bHasOrder) {
            return 1;
        }

        return 0;
    });
}

function PublicLayout() {
    const [pages, setPages] = useState<PublicNavPage[]>([]);
    const [headerSettings, setHeaderSettings] = useState<HeaderSettings | undefined>();
    const [footerSettings, setFooterSettings] = useState<FooterSettings | undefined>();

    useEffect(() => {
        let cancelled = false;

        async function load() {
            try {
                const [navPages, home] = await Promise.all([
                    getPublicNav(),
                    getPublicHome().catch(() => null),
                ]);

                if (cancelled) {
                    return;
                }

                setPages(navPages);
                setHeaderSettings(home?.content?.headerSettings);
                setFooterSettings(home?.content?.footerSettings);
            } catch (error) {
                console.error(error);
            }
        }

        load();

        return () => {
            cancelled = true;
        };
    }, []);

    const navItems: SiteHeaderNavItem[] = [
        // Home is always pinned first, no matter what nav_order
        // it was given — only the remaining pages are sorted by it.
        { id: "home", label: "Home", to: "/" },
        ...sortByNavOrder(
            pages.filter((page) => !page.is_home)
        ).map((page) => ({
            id: page.id,
            label: page.title,
            to: `/p/${page.slug}`,
        })),
    ];

    return (
        <div className="site">
            <SiteHeaderView
                settings={headerSettings}
                navItems={navItems}
                renderLink={(to, children, style) => (
                    <Link to={to} style={style}>
                        {children}
                    </Link>
                )}
            />

            <main className="site-main">
                <Outlet />
            </main>

            <SiteFooterView settings={footerSettings} />
        </div>
    );
}

export default PublicLayout;
