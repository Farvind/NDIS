import type { HeaderSettings, FooterSettings, PageSettings, AccessibilitySettings } from "../builder/types/builder";

export interface PageContent {
    sections: any[];
    headerSettings?: HeaderSettings;
    footerSettings?: FooterSettings;
    pageSettings?: PageSettings;
    accessibilitySettings?: AccessibilitySettings;
}

export interface Page {
    id: number;
    title: string;
    slug: string;
    status: "draft" | "published";
    is_home?: boolean;
    // The page this one is nested under, for real subpage hierarchy
    // (distinct from the header's manual custom-menu nesting). null
    // or undefined means it's a top-level page.
    parent_id?: number | null;
    // Where this page falls in the header nav menu, lowest first.
    // The homepage is always pinned to the front of the menu
    // regardless of its own nav_order, so this only matters for
    // ordering the non-home pages relative to each other. Pages
    // without a nav_order fall back to the end of the list, in
    // whatever order the backend returned them.
    nav_order?: number;
    content: PageContent;
    created_at: string;
    updated_at: string;
}

export interface PublicNavPage {
    id: number;
    title: string;
    slug: string;
    is_home: boolean;
    nav_order?: number;
    parent_id?: number | null;
}