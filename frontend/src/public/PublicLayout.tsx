import { useCallback, useEffect, useRef, useState } from "react";
import { Link, Outlet } from "react-router-dom";
import { getPublicNav, getPublicHome } from "../services/pageservice";
import type { PublicNavPage } from "../types/page";
import type { HeaderSettings, FooterSettings, AccessibilitySettings } from "../builder/types/builder";
import AccessibilityWidget from "../accessibility/AccessibilityWidget";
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

// Turns the sorted, non-home page list into the id/label/to shape
// SiteHeaderView expects, with the synthetic Home entry pinned in
// front. Pages whose parent_id points at another page in the list
// are nested as that page's `children` (rendered as a dropdown)
// instead of appearing as their own top-level item. Only one level
// deep, matching SiteHeaderNavItem — a grandchild page just attaches
// to its immediate parent.
//
// Kept in sync with the identical helper in Builder.tsx, which uses
// it to build the same nav for the editor's live preview.
function buildNavItemsFromPages(
    sortedNonHomePages: PublicNavPage[]
): SiteHeaderNavItem[] {

    const byParent = new Map<number | null, PublicNavPage[]>();

    for (const page of sortedNonHomePages) {
        const key = page.parent_id ?? null;
        const siblings = byParent.get(key) ?? [];
        siblings.push(page);
        byParent.set(key, siblings);
    }

    const knownIds = new Set(sortedNonHomePages.map((p) => p.id));

    function toNavItem(page: PublicNavPage): SiteHeaderNavItem {
        const children = (byParent.get(page.id) ?? []).map((child) => ({
            id: child.id,
            label: child.title,
            to: `/p/${child.slug}`,
        }));

        return {
            id: page.id,
            label: page.title,
            to: `/p/${page.slug}`,
            children: children.length > 0 ? children : undefined,
        };
    }

    // Top-level = no parent_id, or a parent_id that isn't in this
    // (published) page list at all — treat an orphaned reference the
    // same as no parent rather than hiding the page from the nav.
    const topLevel = sortedNonHomePages.filter(
        (page) => page.parent_id == null || !knownIds.has(page.parent_id)
    );

    return [
        { id: "home", label: "Home", to: "/" },
        ...topLevel.map(toNavItem),
    ];
}

// Converts the header's manual "Custom Menu" links (see HeaderPanel)
// into the shape SiteHeaderView expects. Used instead of the
// page-derived tree above whenever headerSettings.useCustomNav is on.
function buildNavItemsFromCustomLinks(
    links: HeaderSettings["navLinks"]
): SiteHeaderNavItem[] {

    return (links ?? []).map((link) => ({
        id: link.id,
        label: link.label,
        to: link.url,
        children: link.children?.map((child) => ({
            id: child.id,
            label: child.label,
            to: child.url,
        })),
    }));
}

function PublicLayout() {
    const [pages, setPages] = useState<PublicNavPage[]>([]);
    const [headerSettings, setHeaderSettings] = useState<HeaderSettings | undefined>();
    const [footerSettings, setFooterSettings] = useState<FooterSettings | undefined>();
    const [accessibilitySettings, setAccessibilitySettings] = useState<AccessibilitySettings | undefined>();

    // Don't render the accessibility button until we know the
    // homepage's settings — otherwise it would flash on and then
    // vanish on sites where the admin has turned it off.
    const [settingsLoaded, setSettingsLoaded] = useState(false);

    // The read-aloud widget reads the text rendered inside <main>,
    // so it works for any page content, however it was created.
    const mainRef = useRef<HTMLElement>(null);
    const getMain = useCallback(() => mainRef.current, []);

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
                setAccessibilitySettings(home?.content?.accessibilitySettings);
            } catch (error) {
                console.error(error);
            } finally {
                if (!cancelled) {
                    setSettingsLoaded(true);
                }
            }
        }

        load();

        return () => {
            cancelled = true;
        };
    }, []);

    const navItems: SiteHeaderNavItem[] = headerSettings?.useCustomNav
        ? buildNavItemsFromCustomLinks(headerSettings.navLinks)
        : buildNavItemsFromPages(
              sortByNavOrder(pages.filter((page) => !page.is_home))
          );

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

            <main className="site-main" ref={mainRef}>
                <Outlet />
            </main>

            <SiteFooterView settings={footerSettings} />

            {settingsLoaded && (
                <AccessibilityWidget
                    settings={accessibilitySettings}
                    getRoot={getMain}
                />
            )}
        </div>
    );
}

export default PublicLayout;
