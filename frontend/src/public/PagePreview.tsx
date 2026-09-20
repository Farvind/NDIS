import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { getPage } from "../services/pageservice";
import type { Page } from "../types/page";
import PublicPageView from "./PublicPageView";
import type { PageBuilderData } from "../builder/types/builder";

function PagePreview() {
    const { id } = useParams();
    const [page, setPage] = useState<Page | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        if (!id) {
            return;
        }

        let cancelled = false;

        async function load() {
            try {
                const data = await getPage(Number(id));

                if (!cancelled) {
                    setPage(data);
                }
            } catch (err) {
                console.error(err);

                if (!cancelled) {
                    setError("Could not load this preview.");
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

    if (loading) {
        return <p className="site-status">Loading preview...</p>;
    }

    if (error || !page) {
        return <p className="site-status">{error ?? "Page not found."}</p>;
    }

    const data: PageBuilderData = {
        sections: page.content?.sections ?? [],
    };

    return (
        <div>
            {page.status === "draft" && (
                <p className="site-preview-banner">
                    Preview · {page.title} (draft)
                </p>
            )}
            <PublicPageView data={data} />
        </div>
    );
}

export default PagePreview;
