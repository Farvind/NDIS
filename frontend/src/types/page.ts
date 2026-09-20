import type { HeaderSettings, FooterSettings, PageSettings } from "../builder/types/builder";

export interface PageContent {
    sections: any[];
    headerSettings?: HeaderSettings;
    footerSettings?: FooterSettings;
    pageSettings?: PageSettings;
}

export interface Page {
    id: number;
    title: string;
    slug: string;
    status: "draft" | "published";
    is_home?: boolean;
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
}