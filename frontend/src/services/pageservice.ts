import api from "./api";
import type { Page, PublicNavPage } from "../types/page";

export async function getPages(): Promise<Page[]> {
    const response = await api.get<Page[]>("/pages");

    return response.data;
}

export async function getPage(id: number): Promise<Page> {
    const response = await api.get<Page>(`/pages/${id}`);

    return response.data;
}

export async function createPage(data: {
    title: string;
    slug?: string;
    status?: "draft" | "published";
    parent_id?: number | null;
    content?: {
        sections: any[];
    };
}): Promise<Page> {
    const response = await api.post<Page>("/pages", data);

    return response.data;
}

export async function updatePage(
    id: number,
    data: Partial<Page>
): Promise<Page> {
    const response = await api.put<Page>(`/pages/${id}`, data);

    return response.data;
}

export async function deletePage(id: number): Promise<void> {
    await api.delete(`/pages/${id}`);
}

export async function setHomePage(id: number): Promise<Page> {
    const response = await api.post<Page>(`/pages/${id}/home`);

    return response.data;
}

export async function getPublicNav(): Promise<PublicNavPage[]> {
    const response = await api.get<PublicNavPage[]>("/public/nav");

    return response.data;
}

export async function getPublicHome(): Promise<Page> {
    const response = await api.get<Page>("/public/home");

    return response.data;
}

export async function getPublicPage(slug: string): Promise<Page> {
    const response = await api.get<Page>(`/public/pages/${slug}`);

    return response.data;
}