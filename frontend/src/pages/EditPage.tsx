import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { getPage, updatePage } from "../services/pageservice";
import type { Page } from "../types/page";

function EditPage() {
    const { id } = useParams();
    const navigate = useNavigate();

    const [page, setPage] = useState<Page | null>(null);
    const [title, setTitle] = useState("");
    const [slug, setSlug] = useState("");
    const [status, setStatus] = useState<"draft" | "published">("draft");
    const [isHome, setIsHome] = useState(false);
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
                    <label htmlFor="page-home">
                        <input
                            id="page-home"
                            type="checkbox"
                            checked={isHome}
                            onChange={(e) => setIsHome(e.target.checked)}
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
