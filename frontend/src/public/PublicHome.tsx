import { useEffect, useState } from "react";
import { getPublicHome } from "../services/pageservice";
import type { Page } from "../types/page";
import PublicPageView from "./PublicPageView";
import type { PageBuilderData } from "../builder/types/builder";

function PublicHome() {
    const [page, setPage] = useState<Page | null>(null);
    const [loading, setLoading] = useState(true);
    const [missing, setMissing] = useState(false);

    useEffect(() => {
        let cancelled = false;

        async function load() {
            try {
                const data = await getPublicHome();

                if (!cancelled) {
                    setPage(data);
                }
            } catch {
                if (!cancelled) {
                    setMissing(true);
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
    }, []);

    if (loading) {
        return <p className="site-status">Loading...</p>;
    }

    if (missing || !page) {
        return (
            <div className="site-empty">
                <h1>Welcome</h1>
                <p>
                    No homepage is set yet. In the CMS, publish a page and
                    choose Set as homepage.
                </p>
            </div>
        );
    }

    const data: PageBuilderData = {
        sections: page.content?.sections ?? [],
    };

    return <PublicPageView data={data} />;
}

export default PublicHome;
