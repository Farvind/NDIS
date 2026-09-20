import type { PageBuilderData } from "../builder/types/builder";
import WidgetRenderer from "../builder/widgets/WidgetRenderer";
import { getColumnWidth, isColumnHidden, useViewportDevice } from "../builder/utils/responsive";

interface PublicPageViewProps {
    data: PageBuilderData;
}

function PublicPageView({ data }: PublicPageViewProps) {

    // Which responsive bucket the visitor's actual screen falls into.
    // Without this, every widget/column rendered here defaulted to its
    // desktop styles regardless of screen size — tablet/mobile
    // overrides set in the editor never had anywhere to apply.
    const device = useViewportDevice();

    if (!data.sections.length) {
        return (
            <div className="site-empty">
                <p>This page has no content yet.</p>
            </div>
        );
    }

    return (
        <div className="site-page">
            {data.sections.map((section) => (
                <section
                    key={section.id}
                    className="site-section"
                    style={{
                        backgroundColor:
                            section.styles.backgroundColor || "#ffffff",
                        paddingTop: section.styles.paddingTop ?? 60,
                        paddingBottom: section.styles.paddingBottom ?? 60,
                        paddingLeft: section.styles.paddingLeft ?? 30,
                        paddingRight: section.styles.paddingRight ?? 30,
                        marginTop: section.styles.marginTop ?? 0,
                        marginBottom: section.styles.marginBottom ?? 20,
                    }}
                >
                    {section.rows.map((row) => (
                        <div
                            key={row.id}
                            className="site-row"
                            style={{
                                display: "flex",
                                flexWrap: "wrap",
                                gap: row.styles?.columnGap ?? 16,
                                marginBottom: 16,
                            }}
                        >
                            {row.columns.map((column) => {

                                if (isColumnHidden(column, device)) {
                                    return null;
                                }

                                const width = getColumnWidth(column, device);

                                return (
                                    <div
                                        key={column.id}
                                        className="site-column"
                                        style={{
                                            flex: `0 0 ${width}%`,
                                            maxWidth: `${width}%`,
                                            boxSizing: "border-box",
                                        }}
                                    >
                                        {column.widgets.map((widget) => (
                                            <WidgetRenderer
                                                key={widget.id}
                                                widget={widget}
                                                device={device}
                                                selected={false}
                                                onSelect={() => undefined}
                                            />
                                        ))}
                                    </div>
                                );
                            })}
                        </div>
                    ))}
                </section>
            ))}
        </div>
    );
}

export default PublicPageView;

