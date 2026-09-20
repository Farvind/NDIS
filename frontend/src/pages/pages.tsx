import { useEffect, useState } from "react";
import { getPages, deletePage, setHomePage } from "../services/pageservice";
import type { Page } from "../types/page";
import { useNavigate } from "react-router-dom";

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
                    {pages.map((page) => (
                        <div key={page.id}>
                            <h3>{page.title}</h3>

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