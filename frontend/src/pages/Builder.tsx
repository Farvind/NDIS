
import { useEffect, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";

import {
    DndContext,
    pointerWithin,
    PointerSensor,
    useSensor,
    useSensors,
} from "@dnd-kit/core";

import type {
    CollisionDetection,
} from "@dnd-kit/core";

import type {
    DragEndEvent,
} from "@dnd-kit/core";

import type {
    PageBuilderData,
    Widget,
    WidgetType,
    HeaderSettings,
    FooterSettings,
    SectionStyles,
    BackgroundSettings,
    Section,
    AccessibilitySettings,
} from "../builder/types/builder";

import AccessibilityPanel
    from "../builder/panels/AccessibilityPanel";

import {
    createDefaultBuilder,
} from "../builder/utils/defaultBuilder";

import {
    createId,
} from "../builder/utils/createID";

import {
    createWidget,
} from "../builder/utils/createWidget";

import BuilderLayout
    from "../builder/components/BuilderLayout";

import BuilderCanvas
    from "../builder/components/BuilderCanvas";

import ListViewPanel
    from "../builder/panels/ListViewPanel";

import ElementsPanel
    from "../builder/panels/ElementsPanel";

import PropertiesPanel
    from "../builder/panels/PropertiesPanel";

import HeaderPanel
    from "../builder/panels/HeaderPanel";

import FooterPanel
    from "../builder/panels/FooterPanel";

import PageBackgroundPanel
    from "../builder/panels/PageBackgroundPanel";

import SiteHeaderView
    from "../builder/components/SiteHeaderView";

import type {
    SiteHeaderNavItem,
} from "../builder/components/SiteHeaderView";

import SiteFooterView
    from "../builder/components/SiteFooterView";

import {
    getPage,
    updatePage,
    getPublicNav,
} from "../services/pageservice";

import type {
    PublicNavPage,
} from "../types/page";


// ---------------------------------------------
// NAV ORDERING
//
// Sorts the (non-home) pages that appear in the header
// nav by their nav_order, lowest first. Pages that don't
// have a nav_order yet are left in whatever order the
// backend returned them, but pushed after every page that
// does have one — otherwise an unset (undefined) nav_order
// would sort unpredictably next to explicit numbers. Ties
// (equal nav_order) keep their relative backend order,
// since Array.prototype.sort in modern JS engines is
// guaranteed stable.
// ---------------------------------------------

function sortByNavOrder<T extends { nav_order?: number }>(
    pages: T[]
): T[] {

    return [...pages].sort((a, b) => {

        const aHasOrder = typeof a.nav_order === "number";
        const bHasOrder = typeof b.nav_order === "number";

        if (aHasOrder && bHasOrder) {
            return (a.nav_order as number) - (b.nav_order as number);
        }

        if (aHasOrder) {
            return -1;
        }

        if (bHasOrder) {
            return 1;
        }

        return 0;
    });
}


// ---------------------------------------------
// RECURSIVE WIDGET-TREE HELPERS
//
// A "columns" widget can itself contain other
// widgets (including more "columns" widgets)
// nested inside its own columns. These helpers
// walk that tree so drag/drop, selection, and
// updates all work at any nesting depth.
// ---------------------------------------------

function findWidgetDeep(
    widgets: Widget[],
    widgetId: string
): Widget | null {

    for (const widget of widgets) {

        if (widget.id === widgetId) {
            return widget;
        }

        if (widget.type === "columns" && widget.content.columns) {
            for (const col of widget.content.columns.columns) {
                const found = findWidgetDeep(col.widgets, widgetId);
                if (found) {
                    return found;
                }
            }
        }

        if (widget.type === "overlay-canvas" && widget.content.overlayCanvas) {
            const found = findWidgetDeep(widget.content.overlayCanvas.widgets, widgetId);
            if (found) {
                return found;
            }
        }
    }

    return null;
}

function updateWidgetDeep(
    widgets: Widget[],
    widgetId: string,
    updates: Partial<Widget>
): Widget[] {

    return widgets.map((widget) => {

        if (widget.id === widgetId) {
            return { ...widget, ...updates };
        }

        if (widget.type === "columns" && widget.content.columns) {
            return {
                ...widget,
                content: {
                    ...widget.content,
                    columns: {
                        ...widget.content.columns,
                        columns: widget.content.columns.columns.map((col) => ({
                            ...col,
                            widgets: updateWidgetDeep(col.widgets, widgetId, updates),
                        })),
                    },
                },
            };
        }

        if (widget.type === "overlay-canvas" && widget.content.overlayCanvas) {
            return {
                ...widget,
                content: {
                    ...widget.content,
                    overlayCanvas: {
                        ...widget.content.overlayCanvas,
                        widgets: updateWidgetDeep(
                            widget.content.overlayCanvas.widgets,
                            widgetId,
                            updates
                        ),
                    },
                },
            };
        }

        return widget;
    });
}

function deleteWidgetDeep(
    widgets: Widget[],
    widgetId: string
): Widget[] {

    return widgets
        .filter((widget) => widget.id !== widgetId)
        .map((widget) => {

            if (widget.type === "columns" && widget.content.columns) {
                return {
                    ...widget,
                    content: {
                        ...widget.content,
                        columns: {
                            ...widget.content.columns,
                            columns: widget.content.columns.columns.map((col) => ({
                                ...col,
                                widgets: deleteWidgetDeep(col.widgets, widgetId),
                            })),
                        },
                    },
                };
            }

            if (widget.type === "overlay-canvas" && widget.content.overlayCanvas) {
                return {
                    ...widget,
                    content: {
                        ...widget.content,
                        overlayCanvas: {
                            ...widget.content.overlayCanvas,
                            widgets: deleteWidgetDeep(
                                widget.content.overlayCanvas.widgets,
                                widgetId
                            ),
                        },
                    },
                };
            }

            return widget;
        });
}

// ---------------------------------------------
// DEEP CLONE WITH FRESH IDS
//
// Used by both "paste widget" (Ctrl+V) and "duplicate section" —
// copying a widget or section verbatim (same ids) would give React
// duplicate keys and make the original and the copy edit as if they
// were the same element, since everything is looked up by id.
// ---------------------------------------------

function cloneWidgetWithNewIds(widget: Widget): Widget {

    const cloned: Widget = {
        ...widget,
        id: createId("widget"),
        content: { ...widget.content },
    };

    if (widget.type === "columns" && widget.content.columns) {
        cloned.content = {
            ...cloned.content,
            columns: {
                ...widget.content.columns,
                columns: widget.content.columns.columns.map((col) => ({
                    ...col,
                    id: createId("column"),
                    widgets: col.widgets.map(cloneWidgetWithNewIds),
                })),
            },
        };
    }

    if (widget.type === "overlay-canvas" && widget.content.overlayCanvas) {
        cloned.content = {
            ...cloned.content,
            overlayCanvas: {
                ...widget.content.overlayCanvas,
                widgets: widget.content.overlayCanvas.widgets.map(cloneWidgetWithNewIds),
            },
        };
    }

    return cloned;
}

function cloneSectionWithNewIds(section: Section): Section {
    return {
        ...section,
        id: createId("section"),
        rows: section.rows.map((row) => ({
            ...row,
            id: createId("row"),
            columns: row.columns.map((column) => ({
                ...column,
                id: createId("column"),
                widgets: column.widgets.map(cloneWidgetWithNewIds),
            })),
        })),
    };
}

// Finds the *immediate* container that holds the given widget id, at
// any nesting depth — a top-level column id, a nested column id
// inside a "columns" widget, or an overlay-canvas widget's own id
// (since its children live in a flat array keyed by the widget's id,
// not a column). This is what insertWidgetIntoNestedColumn actually
// expects as a target: passing an outer ancestor's id instead of the
// true immediate container silently inserts as a sibling one level
// too high (e.g. next to an Overlay Canvas instead of inside it).
function findImmediateContainerId(
    widgets: Widget[],
    widgetId: string,
    containerId: string
): string | null {

    if (widgets.some((widget) => widget.id === widgetId)) {
        return containerId;
    }

    for (const widget of widgets) {

        if (widget.type === "columns" && widget.content.columns) {
            for (const col of widget.content.columns.columns) {
                const found = findImmediateContainerId(col.widgets, widgetId, col.id);
                if (found) {
                    return found;
                }
            }
        }

        if (widget.type === "overlay-canvas" && widget.content.overlayCanvas) {
            const found = findImmediateContainerId(
                widget.content.overlayCanvas.widgets,
                widgetId,
                widget.id
            );
            if (found) {
                return found;
            }
        }
    }

    return null;
}

function findColumnIdContainingWidget(
    data: PageBuilderData,
    widgetId: string
): string | null {

    for (const section of data.sections) {
        for (const row of section.rows) {
            for (const column of row.columns) {
                const found = findImmediateContainerId(column.widgets, widgetId, column.id);
                if (found) {
                    return found;
                }
            }
        }
    }

    return null;
}

// Last column of the last row of the last section — the default
// "append to the end of the page" target when nothing else applies.
function lastColumnId(data: PageBuilderData): string | null {

    const lastSection = data.sections[data.sections.length - 1];

    if (!lastSection) {
        return null;
    }

    const lastRow = lastSection.rows[lastSection.rows.length - 1];

    if (!lastRow) {
        return null;
    }

    const lastColumn = lastRow.columns[lastRow.columns.length - 1];

    return lastColumn ? lastColumn.id : null;
}

// Works out a tidy, non-overlapping spot for the next widget dropped
// onto an overlay canvas. The previous formula used `existingCount % 5`,
// which meant the 6th widget landed exactly on top of the 1st, the
// 7th on the 2nd, and so on — this instead stacks widgets top to
// bottom in a predictable order, nudging right slightly on each row
// so they're still individually selectable if they end up overlapping
// near the bottom of a short canvas.
function nextOverlayPosition(existingCount: number) {

    const stepY = 14; // percent of canvas height between widgets
    const stepX = 4;  // slight horizontal nudge so overlapping items are still separately clickable

    return {
        x: Math.min(40, 8 + existingCount * stepX),
        y: Math.min(82, 8 + existingCount * stepY),
        width: 40,
        zIndex: existingCount + 1,
    };
}

function insertWidgetIntoNestedColumn(
    widgets: Widget[],
    targetColumnId: string,
    newWidget: Widget
): { widgets: Widget[]; inserted: boolean } {

    let inserted = false;

    const updated = widgets.map((widget) => {

        if (inserted) {
            return widget;
        }

        // Overlay-canvas: the widget itself IS the drop target (a single
        // freeform area), unlike "columns" which exposes one droppable id
        // per column. Newly dropped widgets get a default position so
        // they're visible immediately; fine-tuning happens in the
        // Properties panel.
        if (widget.type === "overlay-canvas" && widget.content.overlayCanvas) {

            if (widget.id === targetColumnId) {
                inserted = true;

                const existingCount = widget.content.overlayCanvas.widgets.length;

                const positionedWidget: Widget = {
                    ...newWidget,
                    styles: {
                        ...newWidget.styles,
                        overlayPosition: nextOverlayPosition(existingCount),
                    },
                };

                return {
                    ...widget,
                    content: {
                        ...widget.content,
                        overlayCanvas: {
                            ...widget.content.overlayCanvas,
                            widgets: [...widget.content.overlayCanvas.widgets, positionedWidget],
                        },
                    },
                };
            }

            // Not the direct target — the drop might target something
            // nested deeper inside this canvas's own widgets (e.g. a
            // columns widget placed on top of the background).
            const result = insertWidgetIntoNestedColumn(
                widget.content.overlayCanvas.widgets,
                targetColumnId,
                newWidget
            );

            if (result.inserted) {
                inserted = true;

                return {
                    ...widget,
                    content: {
                        ...widget.content,
                        overlayCanvas: { ...widget.content.overlayCanvas, widgets: result.widgets },
                    },
                };
            }

            return widget;
        }

        if (widget.type !== "columns" || !widget.content.columns) {
            return widget;
        }

        const directMatch = widget.content.columns.columns.some(
            (col) => col.id === targetColumnId
        );

        if (directMatch) {
            inserted = true;

            return {
                ...widget,
                content: {
                    ...widget.content,
                    columns: {
                        ...widget.content.columns,
                        columns: widget.content.columns.columns.map((col) =>
                            col.id === targetColumnId
                                ? { ...col, widgets: [...col.widgets, newWidget] }
                                : col
                        ),
                    },
                },
            };
        }

        // Not a direct child column — recurse into each column's widgets
        // in case the drop target lives deeper (columns-in-columns).
        const deeperColumns = widget.content.columns.columns.map((col) => {

            if (inserted) {
                return col;
            }

            const result = insertWidgetIntoNestedColumn(
                col.widgets,
                targetColumnId,
                newWidget
            );

            if (result.inserted) {
                inserted = true;
            }

            return { ...col, widgets: result.widgets };
        });

        return {
            ...widget,
            content: {
                ...widget.content,
                columns: { ...widget.content.columns, columns: deeperColumns },
            },
        };
    });

    return { widgets: updated, inserted };
}


// ---------------------------------------------
// COLLISION DETECTION
//
// Drop zones nest: a "columns" or "overlay-canvas"
// widget's own drop zone sits fully inside its parent
// column's drop zone. The default rectIntersection
// strategy compares raw overlap area and can resolve
// to the outer zone even when the pointer is clearly
// over the inner one. pointerWithin fixes most of that,
// but when several nested zones all contain the pointer
// we still want the smallest (most specific) one to win,
// so this wraps it with an explicit smallest-area pick.
// ---------------------------------------------

const collisionDetectionStrategy: CollisionDetection = (args) => {

    const collisions = pointerWithin(args);

    if (collisions.length <= 1) {
        return collisions;
    }

    const withArea = collisions.map((collision) => {

        const rect = args.droppableRects.get(collision.id);

        const area = rect
            ? rect.width * rect.height
            : Number.POSITIVE_INFINITY;

        return { collision, area };
    });

    withArea.sort((a, b) => a.area - b.area);

    return [withArea[0].collision];
};


function contentToBuilder(
    content: { sections?: PageBuilderData["sections"]; headerSettings?: PageBuilderData["headerSettings"]; footerSettings?: PageBuilderData["footerSettings"]; pageSettings?: PageBuilderData["pageSettings"]; accessibilitySettings?: PageBuilderData["accessibilitySettings"] } | null | undefined
): PageBuilderData {

    if (!content?.sections || !Array.isArray(content.sections)) {
        return createDefaultBuilder();
    }

    const sections = content.sections.map((section: any) => {

        // New structure already exists
        if (section.rows && Array.isArray(section.rows)) {
            return section;
        }

        // Convert old structure:
        // Section -> columns
        // into:
        // Section -> rows -> columns
        if (section.columns && Array.isArray(section.columns)) {
            return {
                ...section,

                rows: [
                    {
                        id: createId("row"),

                        columns: section.columns,
                    },
                ],
            };
        }

        // Fallback for invalid sections
        return {
            ...section,

            rows: [
                {
                    id: createId("row"),
                    columns: [],
                },
            ],
        };
    });

    return {
        sections,
        headerSettings: content.headerSettings,
        footerSettings: content.footerSettings,
        pageSettings: content.pageSettings,
        accessibilitySettings: content.accessibilitySettings,
    };
}


function Builder() {

    const { id } = useParams();
    const navigate = useNavigate();
    const pageId = Number(id);

    const [pageTitle, setPageTitle] = useState("");
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [saveMessage, setSaveMessage] = useState<string | null>(null);
    const [error, setError] = useState<string | null>(null);

    const [builderData, setBuilderData] =
        useState<PageBuilderData>(
            createDefaultBuilder()
        );

    const [selectedWidgetId, setSelectedWidgetId] =
        useState<string | null>(null);

    const [editingHeader, setEditingHeader] =
        useState(false);

    const [editingFooter, setEditingFooter] =
        useState(false);

    const [editingPageSettings, setEditingPageSettings] =
        useState(false);

    const [editingAccessibility, setEditingAccessibility] =
        useState(false);

    const [headerPreviewDevice, setHeaderPreviewDevice] =
        useState<"desktop" | "tablet" | "mobile">("desktop");

    const [footerPreviewDevice, setFooterPreviewDevice] =
        useState<"desktop" | "tablet" | "mobile">("desktop");

    // Lets the editor preview the canvas itself at tablet/mobile widths,
    // so per-device column widths, visibility, and widget styles (already
    // stored on the data but previously never rendered anywhere but
    // "desktop") can actually be seen and edited before publishing.
    const [canvasPreviewDevice, setCanvasPreviewDevice] =
        useState<"desktop" | "tablet" | "mobile">("desktop");

    const [previewNavItems, setPreviewNavItems] =
        useState<SiteHeaderNavItem[]>([]);

    // The raw (non-home) pages backing that preview, kept around
    // so the Header panel can show/reorder them by nav_order —
    // previewNavItems alone only has the id/label/to shape the
    // header view needs to render, not enough to reorder from.
    const [navPages, setNavPages] =
        useState<PublicNavPage[]>([]);

    const [previewWidgetId, setPreviewWidgetId] =
        useState<string | null>(null);

    const [previewTick, setPreviewTick] =
        useState(0);

    // Holds the last widget copied with Ctrl/Cmd+C, so Ctrl/Cmd+V can
    // paste a fresh copy of it. Deliberately just the widget data (not
    // an id reference) so copying, then deleting the original, then
    // pasting, still works.
    const [clipboardWidget, setClipboardWidget] =
        useState<Widget | null>(null);

    // WordPress-style "List View": a floating drawer over the canvas
    // showing the whole page as a nested Section > Row > Column >
    // Widget tree, so you can see and jump to structure that isn't
    // currently visible on screen.
    const [listViewOpen, setListViewOpen] =
        useState(false);

    // A small activation distance so the elements-panel entries can be
    // both dragged onto the canvas AND clicked as plain buttons — with
    // no distance threshold, dnd-kit's PointerSensor treats every
    // click as a zero-pixel drag and swallows the click event.
    const sensors = useSensors(
        useSensor(PointerSensor, {
            activationConstraint: { distance: 8 },
        })
    );


    // ---------------------------------------------
    // UNDO / REDO HISTORY
    //
    // `history` holds past snapshots of builderData,
    // `future` holds snapshots undone but not yet
    // redone. commitBuilderData() is the single place
    // that should ever change builderData as a result
    // of a user edit, so every edit path (add/delete/
    // move section, drag-drop, widget updates, header
    // updates) goes through it.
    //
    // Rapid-fire edits (typing in a text field, dragging
    // a color/number input) pass { coalesce: true } so
    // they merge into a single undo step instead of one
    // step per keystroke; discrete actions (add/delete/
    // move/drop) always get their own step.
    // ---------------------------------------------

    const MAX_HISTORY = 50;
    const COMMIT_COALESCE_MS = 800;

    const [history, setHistory] =
        useState<PageBuilderData[]>([]);

    const [future, setFuture] =
        useState<PageBuilderData[]>([]);

    const lastCommitTimeRef = useRef(0);

    function commitBuilderData(
        next: PageBuilderData,
        options?: { coalesce?: boolean }
    ) {
        const now = Date.now();

        const withinCoalesceWindow =
            Boolean(options?.coalesce) &&
            now - lastCommitTimeRef.current < COMMIT_COALESCE_MS;

        if (!withinCoalesceWindow) {
            const nextHistory = [...history, builderData];

            setHistory(
                nextHistory.length > MAX_HISTORY
                    ? nextHistory.slice(nextHistory.length - MAX_HISTORY)
                    : nextHistory
            );

            setFuture([]);
        }

        lastCommitTimeRef.current = now;
        setBuilderData(next);
    }

    function undo() {
        if (history.length === 0) {
            return;
        }

        const prev = history[history.length - 1];

        setHistory(history.slice(0, -1));

        setFuture(
            [builderData, ...future].slice(0, MAX_HISTORY)
        );

        setBuilderData(prev);
        lastCommitTimeRef.current = 0;
    }

    function redo() {
        if (future.length === 0) {
            return;
        }

        const next = future[0];

        setFuture(future.slice(1));

        setHistory(
            [...history, builderData].slice(-MAX_HISTORY)
        );

        setBuilderData(next);
        lastCommitTimeRef.current = 0;
    }


    // ---------------------------------------------
    // DELETE WIDGET
    // ---------------------------------------------

    function deleteWidget(widgetId: string) {

        const next: PageBuilderData = {
            ...builderData,

            sections: builderData.sections.map((section) => ({
                ...section,

                rows: section.rows.map((row) => ({
                    ...row,

                    columns: row.columns.map((column) => ({
                        ...column,
                        widgets: deleteWidgetDeep(column.widgets, widgetId),
                    })),
                })),
            })),
        };

        commitBuilderData(next);
        setSelectedWidgetId(null);
    }


    // ---------------------------------------------
    // KEYBOARD SHORTCUTS
    // (Delete/Backspace to remove the selected widget,
    // Ctrl/Cmd+Z to undo, Ctrl/Cmd+Shift+Z or Ctrl+Y
    // to redo)
    // ---------------------------------------------

    useEffect(() => {

        function handleKeyDown(event: KeyboardEvent) {

            const target = event.target as HTMLElement | null;

            const isTypingTarget =
                target != null &&
                (
                    target.tagName === "INPUT" ||
                    target.tagName === "TEXTAREA" ||
                    target.tagName === "SELECT" ||
                    target.isContentEditable
                );

            const isModifierPressed =
                event.ctrlKey || event.metaKey;

            const key = event.key.toLowerCase();

            const isUndo =
                isModifierPressed &&
                !event.shiftKey &&
                key === "z";

            const isRedo =
                isModifierPressed &&
                (
                    (event.shiftKey && key === "z") ||
                    key === "y"
                );

            if (isUndo) {
                event.preventDefault();
                undo();
                return;
            }

            if (isRedo) {
                event.preventDefault();
                redo();
                return;
            }

            if (isTypingTarget) {
                return;
            }

            if (
                (event.key === "Delete" || event.key === "Backspace") &&
                selectedWidgetId &&
                !editingHeader &&
                !editingFooter
            ) {
                event.preventDefault();
                deleteWidget(selectedWidgetId);
                return;
            }

            // Copy/paste the selected widget. Only intercepted outside
            // of text fields (see isTypingTarget above) so normal
            // browser copy/paste inside inputs is never touched.
            if (isModifierPressed && key === "c" && selectedWidgetId && !editingHeader && !editingFooter) {
                copySelectedWidget();
                return;
            }

            if (isModifierPressed && key === "v" && clipboardWidget && !editingHeader && !editingFooter) {
                event.preventDefault();
                pasteWidget();
            }
        }

        window.addEventListener("keydown", handleKeyDown);

        return () => {
            window.removeEventListener("keydown", handleKeyDown);
        };
    });

    useEffect(() => {
        if (!id || Number.isNaN(pageId)) {
            setError("Invalid page.");
            setLoading(false);
            return;
        }

        let cancelled = false;

        async function load() {
            try {
                const page = await getPage(pageId);

                if (cancelled) {
                    return;
                }

                setPageTitle(page.title);
                setBuilderData(contentToBuilder(page.content));
                setError(null);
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
    }, [id, pageId]);


    async function savePage() {
        if (!pageId || Number.isNaN(pageId)) {
            return;
        }

        setSaving(true);
        setSaveMessage(null);
        setError(null);

        try {
            await updatePage(pageId, {
                content: {
                    sections: builderData.sections,
                    headerSettings: builderData.headerSettings,
                    footerSettings: builderData.footerSettings,
                    pageSettings: builderData.pageSettings,
                    accessibilitySettings: builderData.accessibilitySettings,
                },
            });

            setSaveMessage("Page saved.");
        } catch (err) {
            console.error(err);
            setError("Could not save page.");
        } finally {
            setSaving(false);
        }
    }


    function previewAnimation() {

        if (!selectedWidgetId) {
            return;
        }

        const id = selectedWidgetId;

        setPreviewWidgetId(null);

        window.setTimeout(() => {
            setPreviewWidgetId(id);
            setPreviewTick((tick) => tick + 1);
        }, 20);
    }


    // ---------------------------------------------
    // ADD SECTION
    // ---------------------------------------------
function addSection() {
    const newSection = {
        id: createId("section"),

        rows: [
            {
                id: createId("row"),

                columns: [
                    {
                        id: createId("column"),

                        width: 100,

                        widgets: [],
                    },
                ],
            },
        ],

        styles: {
            backgroundColor: "#ffffff",

            paddingTop: 60,
            paddingBottom: 60,

            paddingLeft: 30,
            paddingRight: 30,

            marginTop: 0,
            marginBottom: 20,
        },
    };

    commitBuilderData({
        ...builderData,

        sections: [
            ...builderData.sections,
            newSection,
        ],
    });
}


    // ---------------------------------------------
    // DELETE SECTION
    // ---------------------------------------------

    function deleteSection(sectionId: string) {
        commitBuilderData({
            ...builderData,

            sections: builderData.sections.filter(
                (section) => section.id !== sectionId
            ),
        });
    }


    // ---------------------------------------------
    // MOVE SECTION (reorder up/down)
    // ---------------------------------------------

    function moveSection(sectionId: string, direction: -1 | 1) {

        const index = builderData.sections.findIndex(
            (section) => section.id === sectionId
        );

        if (index === -1) {
            return;
        }

        const newIndex = index + direction;

        if (newIndex < 0 || newIndex >= builderData.sections.length) {
            return;
        }

        const nextSections = [...builderData.sections];
        const [moved] = nextSections.splice(index, 1);
        nextSections.splice(newIndex, 0, moved);

        commitBuilderData({
            ...builderData,
            sections: nextSections,
        });
    }


    // ---------------------------------------------
    // DUPLICATE SECTION
    // (the section-level equivalent of copy+paste, since
    // sections don't have a "selected" concept the way
    // widgets do for Ctrl+C/Ctrl+V to hook into)
    // ---------------------------------------------

    function duplicateSection(sectionId: string) {

        const index = builderData.sections.findIndex(
            (section) => section.id === sectionId
        );

        if (index === -1) {
            return;
        }

        const cloned = cloneSectionWithNewIds(builderData.sections[index]);

        const nextSections = [...builderData.sections];
        nextSections.splice(index + 1, 0, cloned);

        commitBuilderData({
            ...builderData,
            sections: nextSections,
        });
    }


    // ---------------------------------------------
    // INSERT A WIDGET INTO A GIVEN TOP-LEVEL COLUMN
    // Shared by click-to-add and paste — both need to drop
    // a ready-made widget somewhere without a drag event.
    // ---------------------------------------------

    function insertWidgetIntoColumn(
        targetColumnId: string,
        widget: Widget
    ): PageBuilderData {

        return {
            ...builderData,

            sections: builderData.sections.map((section) => ({
                ...section,

                rows: section.rows.map((row) => ({
                    ...row,

                    columns: row.columns.map((column) => {

                        if (column.id === targetColumnId) {
                            return {
                                ...column,
                                widgets: [...column.widgets, widget],
                            };
                        }

                        const nested = insertWidgetIntoNestedColumn(
                            column.widgets,
                            targetColumnId,
                            widget
                        );

                        if (nested.inserted) {
                            return { ...column, widgets: nested.widgets };
                        }

                        return column;
                    }),
                })),
            })),
        };
    }

    // Works out where a click-to-add or a paste should land: right
    // alongside the currently selected widget's column if there is
    // one, otherwise at the very end of the page.
    function defaultInsertColumnId(): string | null {

        if (selectedWidgetId) {
            const columnId = findColumnIdContainingWidget(
                builderData,
                selectedWidgetId
            );

            if (columnId) {
                return columnId;
            }
        }

        return lastColumnId(builderData);
    }


    // ---------------------------------------------
    // ADD WIDGET BY CLICK (elements panel buttons)
    // ---------------------------------------------

    function addWidgetAtEnd(type: WidgetType) {

        const targetColumnId = defaultInsertColumnId();

        if (!targetColumnId) {
            // No sections/columns exist yet to drop into.
            return;
        }

        const newWidget = createWidget(type);

        commitBuilderData(insertWidgetIntoColumn(targetColumnId, newWidget));
        setSelectedWidgetId(newWidget.id);
    }


    // ---------------------------------------------
    // COPY / PASTE WIDGET (Ctrl/Cmd+C, Ctrl/Cmd+V)
    // ---------------------------------------------

    function copySelectedWidget() {

        const widget = getSelectedWidget();

        if (widget) {
            setClipboardWidget(widget);
        }
    }

    function pasteWidget() {

        if (!clipboardWidget) {
            return;
        }

        const targetColumnId = defaultInsertColumnId();

        if (!targetColumnId) {
            return;
        }

        const newWidget = cloneWidgetWithNewIds(clipboardWidget);

        commitBuilderData(insertWidgetIntoColumn(targetColumnId, newWidget));
        setSelectedWidgetId(newWidget.id);
    }


    // ---------------------------------------------
    // UPDATE SECTION STYLES (e.g. manual margin edits)
    // ---------------------------------------------

    function updateSectionStyles(
        sectionId: string,
        updates: Partial<SectionStyles>
    ) {

        const next: PageBuilderData = {
            ...builderData,

            sections: builderData.sections.map((section) =>
                section.id === sectionId
                    ? { ...section, styles: { ...section.styles, ...updates } }
                    : section
            ),
        };

        // Same coalescing as updateWidget — typing into a margin
        // input fires on every keystroke.
        commitBuilderData(next, { coalesce: true });
    }


    // ---------------------------------------------
    // DRAG & DROP
    // ---------------------------------------------

    function handleDragEnd(
        event: DragEndEvent
    ) {

        const {
            active,
            over,
        } = event;


        console.log(
            "DRAG END:",
            active.id,
            over?.id
        );


        if (!over) {
            return;
        }


        const widgetType =
            active.data.current?.type as
                | WidgetType
                | undefined;


        if (!widgetType) {

            console.log(
                "No widget type found"
            );

            return;
        }


        const columnId =
            String(over.id);


        console.log(
            "Widget:",
            widgetType
        );


        console.log(
            "Dropped on:",
            columnId
        );


        const newWidget =
            createWidget(widgetType);


        const next: PageBuilderData = {
    ...builderData,

    sections: builderData.sections.map(
        (section) => ({
            ...section,

            rows: section.rows.map(
                (row) => ({
                    ...row,

                    columns: row.columns.map(
                        (column) => {

                            if (
                                column.id === columnId
                            ) {
                                return {
                                    ...column,

                                    widgets: [
                                        ...column.widgets,
                                        newWidget,
                                    ],
                                };
                            }

                            // The drop target might be a nested column
                            // living inside a "columns" widget somewhere
                            // in this column's widget tree.
                            const nested = insertWidgetIntoNestedColumn(
                                column.widgets,
                                columnId,
                                newWidget
                            );

                            if (nested.inserted) {
                                return {
                                    ...column,
                                    widgets: nested.widgets,
                                };
                            }

                            return column;
                        }
                    ),
                })
            ),
        })
    ),
};

        commitBuilderData(next);


        // Select the newly-created widget
        setSelectedWidgetId(
            newWidget.id
        );
    }


    // ---------------------------------------------
    // FIND SELECTED WIDGET
    // ---------------------------------------------

   function getSelectedWidget(): Widget | null {

    if (!selectedWidgetId) {
        return null;
    }

    for (
        const section
        of builderData.sections
    ) {

        for (
            const row
            of section.rows
        ) {

            for (
                const column
                of row.columns
            ) {

                const found = findWidgetDeep(
                    column.widgets,
                    selectedWidgetId
                );

                if (found) {
                    return found;
                }
            }
        }
    }

    return null;
}

    // ---------------------------------------------
    // UPDATE WIDGET
    // ---------------------------------------------

    function updateWidget(
        widgetId: string,
        updates: Partial<Widget>
    ) {

       const next: PageBuilderData = {

    ...builderData,

    sections:
        builderData.sections.map(
            (section) => ({

                ...section,

                rows:
                    section.rows.map(
                        (row) => ({

                            ...row,

                            columns:
                                row.columns.map(
                                    (column) => ({

                                        ...column,

                                        widgets:
                                            updateWidgetDeep(
                                                column.widgets,
                                                widgetId,
                                                updates
                                            ),
                                    })
                                ),
                        })
                    ),
            })
        ),
};

        // Property edits (typing, dragging a color/number
        // input) fire on every keystroke — coalesce them so
        // undo steps through meaningful checkpoints instead
        // of one step per character.
        commitBuilderData(next, { coalesce: true });
    }


    // ---------------------------------------------
    // SELECTION MODE (widget vs. site header)
    // ---------------------------------------------

    function selectWidget(widgetId: string) {
        setEditingHeader(false);
        setEditingFooter(false);
        setEditingPageSettings(false);
        setEditingAccessibility(false);
        setSelectedWidgetId(widgetId);
    }

    // Turns the sorted, non-home page list into the id/label/to
    // shape SiteHeaderView expects, with the synthetic Home entry
    // pinned in front. Pages whose parent_id points at another page
    // in the list are nested as that page's `children` (rendered as
    // a dropdown) instead of appearing as their own top-level item.
    // Only one level deep, matching SiteHeaderNavItem/navLinks — a
    // grandchild page just attaches to its immediate parent, so if
    // that parent is itself nested, the grandchild rides along as
    // a normal (non-dropdown) child of the top-level grandparent's
    // dropdown rather than a third menu level.
    // Shared by the initial load and by reordering, so the two
    // never drift into building the list differently.
    function buildPreviewNavItems(
        sortedNonHomePages: PublicNavPage[]
    ): SiteHeaderNavItem[] {

        const byParent = new Map<number | null, PublicNavPage[]>();

        for (const page of sortedNonHomePages) {
            const key = page.parent_id ?? null;
            const siblings = byParent.get(key) ?? [];
            siblings.push(page);
            byParent.set(key, siblings);
        }

        const knownIds = new Set(sortedNonHomePages.map((p) => p.id));

        function toNavItem(page: PublicNavPage): SiteHeaderNavItem {
            const children = (byParent.get(page.id) ?? []).map((child) => ({
                id: child.id,
                label: child.title,
                to: `/p/${child.slug}`,
            }));

            return {
                id: page.id,
                label: page.title,
                to: `/p/${page.slug}`,
                children: children.length > 0 ? children : undefined,
            };
        }

        // Top-level = no parent_id, or a parent_id that isn't in
        // this (published) page list at all — treat an orphaned
        // reference the same as no parent rather than hiding the
        // page from the nav entirely.
        const topLevel = sortedNonHomePages.filter(
            (page) => page.parent_id == null || !knownIds.has(page.parent_id)
        );

        return [
            { id: "home", label: "Home", to: "/" },
            ...topLevel.map(toNavItem),
        ];
    }

    // Converts the manual `navLinks` editor's data into the shape
    // SiteHeaderView expects. Used instead of buildPreviewNavItems's
    // page-derived list whenever headerSettings.useCustomNav is on.
    function buildCustomNavItems(
        links: NonNullable<PageBuilderData["headerSettings"]>["navLinks"]
    ): SiteHeaderNavItem[] {

        return (links ?? []).map((link) => ({
            id: link.id,
            label: link.label,
            to: link.url,
            children: link.children?.map((child) => ({
                id: child.id,
                label: child.label,
                to: child.url,
            })),
        }));
    }

    function editHeader() {
        setSelectedWidgetId(null);
        setEditingPageSettings(false);
        setEditingFooter(false);
        setEditingAccessibility(false);
        setEditingHeader(true);

        if (previewNavItems.length === 0) {
            getPublicNav()
                .then((fetchedPages) => {
                    // Home is always pinned first in the nav,
                    // no matter what nav_order it was given —
                    // only the remaining pages are sorted by it.
                    const sortedNonHome = sortByNavOrder(
                        fetchedPages.filter((page) => !page.is_home)
                    );

                    setNavPages(sortedNonHome);
                    setPreviewNavItems(buildPreviewNavItems(sortedNonHome));
                })
                .catch((err) => console.error(err));
        }
    }

    // Persists a new menu order after the user drags/nudges a page
    // in the Header panel. Reassigns nav_order sequentially (0, 1,
    // 2, ...) to match the new order exactly, saves each changed
    // page, and updates both the reorder list and the live preview
    // so the panel and the header mock-up never fall out of sync.
    function reorderNavPages(orderedIds: Array<PublicNavPage["id"]>) {

        const byId = new Map(
            navPages.map((page) => [page.id, page])
        );

        const reordered = orderedIds
            .map((id) => byId.get(id))
            .filter((page): page is PublicNavPage => Boolean(page))
            .map((page, index) => ({
                ...page,
                nav_order: index,
            }));

        setNavPages(reordered);
        setPreviewNavItems(buildPreviewNavItems(reordered));

        reordered.forEach((page) => {
            updatePage(Number(page.id), { nav_order: page.nav_order })
                .catch((err) => console.error(err));
        });
    }

    function editPageBackground() {
        setSelectedWidgetId(null);
        setEditingHeader(false);
        setEditingFooter(false);
        setEditingAccessibility(false);
        setEditingPageSettings(true);
    }

    function editFooter() {
        setSelectedWidgetId(null);
        setEditingPageSettings(false);
        setEditingHeader(false);
        setEditingAccessibility(false);
        setEditingFooter(true);
    }

    function editAccessibility() {
        setSelectedWidgetId(null);
        setEditingPageSettings(false);
        setEditingHeader(false);
        setEditingFooter(false);
        setEditingAccessibility(true);
    }

    function updateAccessibilitySettings(updates: Partial<AccessibilitySettings>) {
        commitBuilderData(
            {
                ...builderData,
                accessibilitySettings: {
                    ...builderData.accessibilitySettings,
                    ...updates,
                },
            },
            { coalesce: true }
        );
    }

    function updateHeaderSettings(updates: Partial<HeaderSettings>) {
        commitBuilderData(
            {
                ...builderData,
                headerSettings: {
                    ...builderData.headerSettings,
                    ...updates,
                },
            },
            { coalesce: true }
        );
    }

    function updateFooterSettings(updates: Partial<FooterSettings>) {
        commitBuilderData(
            {
                ...builderData,
                footerSettings: {
                    ...builderData.footerSettings,
                    ...updates,
                },
            },
            { coalesce: true }
        );
    }

    function updatePageBackground(updates: Partial<BackgroundSettings>) {
        commitBuilderData(
            {
                ...builderData,
                pageSettings: {
                    ...builderData.pageSettings,
                    background: {
                        ...builderData.pageSettings?.background,
                        ...updates,
                    },
                },
            },
            { coalesce: true }
        );
    }


    // ---------------------------------------------
    // RENDER
    // ---------------------------------------------

    if (loading) {
        return <p>Loading builder...</p>;
    }

    if (error && !pageTitle) {
        return <p>{error}</p>;
    }

    return (

        <DndContext
            sensors={
                sensors
            }
            collisionDetection={
                collisionDetectionStrategy
            }
            onDragEnd={
                handleDragEnd
            }
        >

            <div className="builder-shell">
            <div className="builder-toolbar">
                <div>
                    <strong>{pageTitle || "Builder"}</strong>
                    {saveMessage && <span> {saveMessage}</span>}
                    {error && <span> {error}</span>}
                </div>

                <div>
                    <button
                        type="button"
                        onClick={() => setListViewOpen((open) => !open)}
                        title="List View — see the whole page structure"
                        style={{
                            border: listViewOpen
                                ? "2px solid #2563eb"
                                : "1px solid #cbd5e1",
                            backgroundColor: listViewOpen ? "#eff6ff" : "#fff",
                        }}
                    >
                        ☰ List View
                    </button>

                    <button
                        type="button"
                        onClick={undo}
                        disabled={history.length === 0}
                        title="Undo (Ctrl+Z)"
                    >
                        ↶ Undo
                    </button>

                    <button
                        type="button"
                        onClick={redo}
                        disabled={future.length === 0}
                        title="Redo (Ctrl+Shift+Z)"
                    >
                        ↷ Redo
                    </button>

                    <button
                        type="button"
                        onClick={() =>
                            navigate(`/pages/${pageId}/edit`)
                        }
                    >
                        Edit page
                    </button>

                    <button
                        type="button"
                        onClick={editPageBackground}
                    >
                        🎨 Page Background
                    </button>

                    <button
                        type="button"
                        onClick={editAccessibility}
                        title="Read-aloud & dyslexia-friendly button on the live site"
                        style={{
                            border: editingAccessibility
                                ? "2px solid #2563eb"
                                : "1px solid #cbd5e1",
                            backgroundColor: editingAccessibility ? "#eff6ff" : "#fff",
                        }}
                    >
                        ♿ Accessibility
                    </button>

                    <button
                        type="button"
                        onClick={() =>
                            window.open(
                                `/preview/${pageId}`,
                                "_blank",
                                "noopener,noreferrer"
                            )
                        }
                    >
                        Preview
                    </button>

                    <button
                        type="button"
                        onClick={savePage}
                        disabled={saving}
                    >
                        {saving ? "Saving..." : "Save page"}
                    </button>
                </div>
            </div>

            <BuilderLayout

                sidebar={

                    <ElementsPanel
                        onAddSection={
                            addSection
                        }

                        onEditHeader={
                            editHeader
                        }

                        onEditFooter={
                            editFooter
                        }

                        onAddWidget={
                            addWidgetAtEnd
                        }
                    />

                }


                canvas={

                    <div style={{ position: "relative", height: "100%" }}>

                        {listViewOpen && (
                            <ListViewPanel
                                data={builderData}
                                selectedWidgetId={selectedWidgetId}
                                onSelectWidget={(widgetId) => {
                                    setSelectedWidgetId(widgetId);
                                }}
                                onClose={() => setListViewOpen(false)}
                            />
                        )}

                        {!editingHeader && !editingFooter && (
                            <div
                                style={{
                                    display: "flex",
                                    justifyContent: "flex-end",
                                    gap: 6,
                                    marginBottom: 16,
                                }}
                            >
                                {(["desktop", "tablet", "mobile"] as const).map((d) => (
                                    <button
                                        key={d}
                                        type="button"
                                        onClick={() => setCanvasPreviewDevice(d)}
                                        title={`Preview canvas at ${d} width`}
                                        style={{
                                            padding: "6px 12px",
                                            fontSize: 12,
                                            textTransform: "capitalize",
                                            border: canvasPreviewDevice === d
                                                ? "2px solid #2563eb"
                                                : "1px solid #cbd5e1",
                                            backgroundColor: canvasPreviewDevice === d
                                                ? "#eff6ff"
                                                : "#fff",
                                            borderRadius: 5,
                                            cursor: "pointer",
                                        }}
                                    >
                                        {d}
                                    </button>
                                ))}
                            </div>
                        )}

                        {editingHeader && (
                            <div style={{ marginBottom: 16 }}>
                                <div
                                    style={{
                                        display: "flex",
                                        justifyContent: "flex-end",
                                        gap: 6,
                                        marginBottom: 8,
                                    }}
                                >
                                    {(["desktop", "tablet", "mobile"] as const).map((d) => (
                                        <button
                                            key={d}
                                            type="button"
                                            onClick={() => setHeaderPreviewDevice(d)}
                                            style={{
                                                padding: "6px 12px",
                                                fontSize: 12,
                                                textTransform: "capitalize",
                                                border: headerPreviewDevice === d
                                                    ? "2px solid #2563eb"
                                                    : "1px solid #cbd5e1",
                                                backgroundColor: headerPreviewDevice === d
                                                    ? "#eff6ff"
                                                    : "#fff",
                                                borderRadius: 5,
                                                cursor: "pointer",
                                            }}
                                        >
                                            {d}
                                        </button>
                                    ))}
                                </div>

                                <div
                                    style={{
                                        border: "1px solid #cbd5e1",
                                        borderRadius: 6,
                                        overflow: "hidden",
                                        maxWidth:
                                            headerPreviewDevice === "mobile" ? 380
                                            : headerPreviewDevice === "tablet" ? 900
                                            : "100%",
                                        margin: headerPreviewDevice === "desktop" ? 0 : "0 auto",
                                    }}
                                >
                                    <SiteHeaderView
                                        settings={builderData.headerSettings}
                                        navItems={
                                            builderData.headerSettings?.useCustomNav
                                                ? buildCustomNavItems(builderData.headerSettings.navLinks)
                                                : previewNavItems
                                        }
                                        previewDevice={headerPreviewDevice}
                                        renderLink={(_to, children, style) => (
                                            <span style={style}>{children}</span>
                                        )}
                                    />
                                </div>
                            </div>
                        )}

                        {editingFooter && (
                            <div style={{ marginBottom: 16 }}>
                                <div
                                    style={{
                                        display: "flex",
                                        justifyContent: "flex-end",
                                        gap: 6,
                                        marginBottom: 8,
                                    }}
                                >
                                    {(["desktop", "tablet", "mobile"] as const).map((d) => (
                                        <button
                                            key={d}
                                            type="button"
                                            onClick={() => setFooterPreviewDevice(d)}
                                            style={{
                                                padding: "6px 12px",
                                                fontSize: 12,
                                                textTransform: "capitalize",
                                                border: footerPreviewDevice === d
                                                    ? "2px solid #2563eb"
                                                    : "1px solid #cbd5e1",
                                                backgroundColor: footerPreviewDevice === d
                                                    ? "#eff6ff"
                                                    : "#fff",
                                                borderRadius: 5,
                                                cursor: "pointer",
                                            }}
                                        >
                                            {d}
                                        </button>
                                    ))}
                                </div>

                                <div
                                    style={{
                                        border: "1px solid #cbd5e1",
                                        borderRadius: 6,
                                        overflow: "hidden",
                                        maxWidth:
                                            footerPreviewDevice === "mobile" ? 380
                                            : footerPreviewDevice === "tablet" ? 900
                                            : "100%",
                                        margin: footerPreviewDevice === "desktop" ? 0 : "0 auto",
                                    }}
                                >
                                    <SiteFooterView
                                        settings={builderData.footerSettings}
                                    />
                                </div>
                            </div>
                        )}

                        <div
                            style={{
                                maxWidth:
                                    canvasPreviewDevice === "mobile" ? 380
                                    : canvasPreviewDevice === "tablet" ? 900
                                    : "100%",
                                margin: canvasPreviewDevice === "desktop" ? 0 : "0 auto",
                                border: canvasPreviewDevice === "desktop"
                                    ? undefined
                                    : "1px solid #cbd5e1",
                                borderRadius: canvasPreviewDevice === "desktop" ? undefined : 6,
                                overflow: canvasPreviewDevice === "desktop" ? undefined : "hidden",
                            }}
                        >
                            <BuilderCanvas
                                data={
                                    builderData
                                }

                                selectedWidgetId={
                                    selectedWidgetId
                                }

                                previewWidgetId={
                                    previewWidgetId
                                }

                                previewTick={
                                    previewTick
                                }

                                onSelectWidget={
                                    selectWidget
                                }

                                onDeleteSection={
                                    deleteSection
                                }

                                onDuplicateSection={
                                    duplicateSection
                                }

                                onMoveSection={
                                    moveSection
                                }

                                onUpdateSectionStyles={
                                    updateSectionStyles
                                }

                                device={
                                    canvasPreviewDevice
                                }
                            />
                        </div>
                    </div>

                }


                properties={

                    editingAccessibility ? (

                        <AccessibilityPanel
                            settings={
                                builderData.accessibilitySettings
                            }

                            onUpdate={
                                updateAccessibilitySettings
                            }
                        />

                    ) : editingPageSettings ? (

                        <PageBackgroundPanel
                            background={
                                builderData.pageSettings?.background
                            }

                            onUpdate={
                                updatePageBackground
                            }
                        />

                    ) : editingHeader ? (

                        <HeaderPanel
                            settings={
                                builderData.headerSettings
                            }

                            onUpdate={
                                updateHeaderSettings
                            }

                            navPages={
                                navPages
                            }

                            onReorderNav={
                                reorderNavPages
                            }
                        />

                    ) : editingFooter ? (

                        <FooterPanel
                            settings={
                                builderData.footerSettings
                            }

                            onUpdate={
                                updateFooterSettings
                            }
                        />

                    ) : (

                        <PropertiesPanel
                            widget={
                                getSelectedWidget()
                            }

                            onUpdateWidget={
                                updateWidget
                            }

                            onPreviewAnimation={
                                previewAnimation
                            }
                        />

                    )

                }

            />

            </div>

        </DndContext>
    );
}


export default Builder;

