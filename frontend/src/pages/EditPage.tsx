import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { getPage, getPages, updatePage } from "../services/pageservice";
import type { Page } from "../types/page";

function EditPage() {
    const { id } = useParams();
    const navigate = useNavigate();

    const [page, setPage] = useState<Page | null>(null);
    const [title, setTitle] = useState("");
    const [slug, setSlug] = useState("");
    const [status, setStatus] = useState<"draft" | "published">("draft");
    const [isHome, setIsHome] = useState(false);
    const [parentId, setParentId] = useState<number | "">("");
    const [allPages, setAllPages] = useState<Page[]>([]);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        if (!id) {
            return;
        }

        let cancelled = false;

        async function load() {
            try {
                const data = await getPage(Number(id));

                if (cancelled) {
                    return;
                }

                setPage(data);
                setTitle(data.title);
                setSlug(data.slug);
                setStatus(data.status);
                setIsHome(Boolean(data.is_home));
                setParentId(data.parent_id ?? "");
            } catch (err) {
                console.error(err);

                if (!cancelled) {
                    setError("Could not load this page.");
                }
            } finally {
                if (!cancelled) {
                    setLoading(false);
                }
            }
        }

        load();

        return () => {
            cancelled = true;
        };
    }, [id]);

    // Full page list for the "Parent Page" picker. Loaded separately
    // from the single page above since it's needed regardless of
    // when that finishes, and doesn't need to block the form.
    useEffect(() => {
        let cancelled = false;

        getPages()
            .then((data) => {
                if (!cancelled) {
                    setAllPages(data);
                }
            })
            .catch((err) => console.error(err));

        return () => {
            cancelled = true;
        };
    }, []);

    // A page can't be nested under itself or under one of its own
    // descendants — that would create a loop. Walk down from the
    // current page collecting every descendant id to exclude them
    // (and the page itself) from the picker.
    function getDescendantIds(pageId: number, pages: Page[]): Set<number> {
        const excluded = new Set<number>([pageId]);
        let added = true;

        while (added) {
            added = false;
            for (const p of pages) {
                if (
                    p.parent_id != null &&
                    excluded.has(p.parent_id) &&
                    !excluded.has(p.id)
                ) {
                    excluded.add(p.id);
                    added = true;
                }
            }
        }

        return excluded;
    }

    const parentOptions = page
        ? allPages.filter((p) => !getDescendantIds(page.id, allPages).has(p.id))
        : allPages;

    async function handleSubmit(event: React.FormEvent) {
        event.preventDefault();

        if (!page) {
            return;
        }

        setSaving(true);
        setError(null);

        try {
            const updated = await updatePage(page.id, {
                title,
                slug,
                status,
                is_home: isHome,
                parent_id: parentId === "" ? null : Number(parentId),
            });

            setPage(updated);
            navigate("/pages");
        } catch (err) {
            console.error(err);
            setError("Could not save page. Check that the slug is unique.");
        } finally {
            setSaving(false);
        }
    }

    if (loading) {
        return <p>Loading page...</p>;
    }

    if (!page) {
        return <p>{error ?? "Page not found."}</p>;
    }

    return (
        <div>
            <h1>Edit Page</h1>

            {error && <p>{error}</p>}

            <form onSubmit={handleSubmit}>
                <div>
                    <label htmlFor="page-title">Title</label>

                    <input
                        id="page-title"
                        value={title}
                        onChange={(e) => setTitle(e.target.value)}
                        required
                    />
                </div>

                <div>
                    <label htmlFor="page-slug">Slug</label>

                    <input
                        id="page-slug"
                        value={slug}
                        onChange={(e) => setSlug(e.target.value)}
                    />
                </div>

                <div>
                    <label htmlFor="page-status">Status</label>

                    <select
                        id="page-status"
                        value={status}
                        onChange={(e) =>
                            setStatus(e.target.value as "draft" | "published")
                        }
                    >
                        <option value="draft">Draft</option>
                        <option value="published">Published</option>
                    </select>
                </div>

                <div>
                    <label htmlFor="page-parent">Parent Page</label>

                    <select
                        id="page-parent"
                        value={parentId}
                        onChange={(e) =>
                            setParentId(e.target.value === "" ? "" : Number(e.target.value))
                        }
                        disabled={isHome}
                    >
                        <option value="">None (top-level page)</option>
                        {parentOptions.map((p) => (
                            <option key={p.id} value={p.id}>
                                {p.title}
                            </option>
                        ))}
                    </select>

                    {isHome && (
                        <p>The homepage can't be nested under another page.</p>
                    )}
                </div>

                <div>
                    <label htmlFor="page-home">
                        <input
                            id="page-home"
                            type="checkbox"
                            checked={isHome}
                            onChange={(e) => {
                                setIsHome(e.target.checked);
                                if (e.target.checked) {
                                    setParentId("");
                                }
                            }}
                        />
                        Use as website homepage
                    </label>
                </div>

                <button type="submit" disabled={saving}>
                    {saving ? "Saving..." : "Save Page"}
                </button>

                <button
                    type="button"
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
                    type="button"
                    onClick={() => navigate(`/builder/${page.id}`)}
                >
                    Edit layout
                </button>
            </form>
        </div>
    );
}

export default EditPage;
