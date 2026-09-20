import type {
    PageBuilderData,
    Section,
    LegacySection,
    Row,
} from "../types/builder";

import { createId } from "./createID";


// Wrap legacy columns (Section without rows) into a single Row
function migrateLegacySection(
    legacy: LegacySection
): Section {

    const row: Row = {
        id: createId("row"),
        columns: legacy.columns.map((col) => ({
            ...col,
            styles: {
                width: col.width,
            },
        })),
        styles: {},
    };

    return {
        id: legacy.id,
        rows: [row],
        styles: {
            backgroundColor: legacy.styles.backgroundColor,
            paddingTop: legacy.styles.paddingTop,
            paddingBottom: legacy.styles.paddingBottom,
            paddingLeft: legacy.styles.paddingLeft,
            paddingRight: legacy.styles.paddingRight,
        },
    };
}


// Detect whether a section uses the legacy (no-rows) schema
function isLegacySection(
    section: unknown
): section is LegacySection {
    if (
        !section ||
        typeof section !== "object"
    ) {
        return false;
    }

    const s = section as Record<string, unknown>;

    return (
        Array.isArray(s["columns"]) &&
        !Array.isArray(s["rows"])
    );
}


// Main migration entry point — safe to call on already-migrated data
export function migrateBuilderData(
    raw: unknown
): PageBuilderData {

    if (!raw || typeof raw !== "object") {
        return { sections: [] };
    }

    const data = raw as Record<string, unknown>;

    const rawSections = data["sections"];

    if (!Array.isArray(rawSections)) {
        return { sections: [] };
    }

    const migratedSections: Section[] =
        rawSections.map((section: unknown) => {

            if (isLegacySection(section)) {
                return migrateLegacySection(section);
            }

            // Already in the new schema
            return section as Section;
        });

    return {
        sections: migratedSections,
        pageSettings: (data["pageSettings"] as PageBuilderData["pageSettings"]) ?? undefined,
        headerSettings: (data["headerSettings"] as PageBuilderData["headerSettings"]) ?? undefined,
    };
}
