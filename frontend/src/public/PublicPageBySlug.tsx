import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { getPublicPage } from "../services/pageservice";
import type { Page } from "../types/page";
import PublicPageView from "./PublicPageView";
import type { PageBuilderData } from "../builder/types/builder";

function PublicPageBySlug() {
    const { slug } = useParams();
    const [page, setPage] = useState<Page | null>(null);
    const [loading, setLoading] = useState(true);
    const [missing, setMissing] = useState(false);

    useEffect(() => {
        if (!slug) {
            return;
        }

        const pageSlug = slug;
        let cancelled = false;

        async function load() {
            try {
                const data = await getPublicPage(pageSlug);

                if (!cancelled) {
                    setPage(data);
                    setMissing(false);
                }
            } catch {
                if (!cancelled) {
                    setMissing(true);
                    setPage(null);
                }
            } finally {
                if (!cancelled) {
                    setLoading(false);
                }
            }
        }

        setLoading(true);
        load();

        return () => {
            cancelled = true;
        };
    }, [slug]);

    if (loading) {
        return <p className="site-status">Loading...</p>;
    }

    if (missing || !page) {
        return (
            <div className="site-empty">
                <h1>Page not found</h1>
                <p>This page is not published or does not exist.</p>
            </div>
        );
    }

    const data: PageBuilderData = {
        sections: page.content?.sections ?? [],
    };

    return <PublicPageView data={data} />;
}

export default PublicPageBySlug;
