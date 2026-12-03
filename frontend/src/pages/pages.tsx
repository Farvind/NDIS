import { useEffect, useState } from "react";
import { getPages, deletePage, setHomePage } from "../services/pageservice";
import type { Page } from "../types/page";
import { useNavigate } from "react-router-dom";

function orderPagesHierarchically(
    pages: Page[]
): Array<{ page: Page; depth: number }> {

    const byParent = new Map<number | null, Page[]>();

    for (const page of pages) {
        const key = page.parent_id ?? null;
        const siblings = byParent.get(key) ?? [];
        siblings.push(page);
        byParent.set(key, siblings);
    }

    const result: Array<{ page: Page; depth: number }> = [];
    const visited = new Set<number>();

    function walk(parentId: number | null, depth: number) {
        for (const page of byParent.get(parentId) ?? []) {
            if (visited.has(page.id)) {
                continue;
            }
            visited.add(page.id);
            result.push({ page, depth });
            walk(page.id, depth + 1);
        }
    }

    walk(null, 0);

    // Anything whose parent_id pointed at a page that no longer
    // exists never got visited above — show it top-level rather
    // than silently dropping it.
    for (const page of pages) {
        if (!visited.has(page.id)) {
            result.push({ page, depth: 0 });
        }
    }

    return result;
}

function Pages() {
    const [pages, setPages] = useState<Page[]>([]);
    const [loading, setLoading] = useState(true);
    const navigate = useNavigate();

    useEffect(() => {
        loadPages();
    }, []);

    async function loadPages() {
        try {
            const data = await getPages();

            setPages(data);
        } catch (error) {
            console.error(error);
        } finally {
            setLoading(false);
        }
    }

    async function handleSetHome(id: number) {
        try {
            await setHomePage(id);
            await loadPages();
        } catch (error) {
            console.error(error);
        }
    }

    async function handleDelete(id: number) {
        const confirmed = window.confirm(
            "Are you sure you want to delete this page?"
        );

        if (!confirmed) {
            return;
        }

        await deletePage(id);

        setPages((current) =>
            current.filter((page) => page.id !== id)
        );
    }

    if (loading) {
        return <p>Loading pages...</p>;
    }

    return (
        <div>
            <div className="page-header">
                <h1>Pages</h1>

                <button
                    onClick={() => navigate("/pages/new")}
                >
                    + New Page
                </button>
            </div>

            {pages.length === 0 ? (
                <p>No pages found.</p>
            ) : (
                <div>
                    {orderPagesHierarchically(pages).map(({ page, depth }) => (
                        <div key={page.id} style={{ marginLeft: depth * 28 }}>
                            {depth > 0 && (
                                <span style={{ color: "#94a3b8", marginRight: 6 }}>
                                    ↳
                                </span>
                            )}

                            <h3 style={{ display: "inline" }}>{page.title}</h3>

                            <p>
                                /{page.slug}
                            </p>

                            <span>
                                {page.status}
                                {page.is_home ? " · homepage" : ""}
                            </span>

                            <button
                                onClick={() =>
                                    window.open(
                                        `/preview/${page.id}`,
                                        "_blank",
                                        "noopener,noreferrer"
                                    )
                                }
                            >
                                Preview
                            </button>

                            <button
                                onClick={() =>
                                    navigate(
                                        `/pages/${page.id}/edit`
                                    )
                                }
                            >
                                Edit
                            </button>

                            <button
                                onClick={() =>
                                    navigate(
                                        `/builder/${page.id}`
                                    )
                                }
                            >
                                Builder
                            </button>

                            <button
                                onClick={() =>
                                    handleSetHome(page.id)
                                }
                                disabled={page.is_home}
                            >
                                {page.is_home
                                    ? "Homepage"
                                    : "Set as homepage"}
                            </button>

                            <button
                                onClick={() =>
                                    handleDelete(page.id)
                                }
                            >
                                Delete
                            </button>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}

export default Pages;