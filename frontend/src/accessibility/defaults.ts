import type { AccessibilitySettings } from "../builder/types/builder";

export type ResolvedAccessibilitySettings = Required<AccessibilitySettings>;

// Used whenever a field is missing — including pages created through
// the backend that have no accessibilitySettings in their content at
// all, so the widget still shows up with sensible defaults.
export const DEFAULT_ACCESSIBILITY_SETTINGS: ResolvedAccessibilitySettings = {
    enabled: true,
    enableReadAloud: true,
    enableDyslexiaTools: true,
    enableClickToRead: true,
    allowHide: true,
    showOnMobile: true,
    position: "bottom-right",
    offsetX: 20,
    offsetY: 20,
    buttonSize: 56,
    buttonColor: "#1d4ed8",
    iconColor: "#ffffff",
    accentColor: "#1d4ed8",
    label: "Accessibility options",
    defaultRate: 1,
    highlightColor: "#fde047",
};

export function resolveAccessibilitySettings(
    settings?: AccessibilitySettings | null
): ResolvedAccessibilitySettings {

    const resolved = { ...DEFAULT_ACCESSIBILITY_SETTINGS };

    if (!settings) {
        return resolved;
    }

    // Only copy fields that are actually set, so an explicit
    // `null`/`undefined` coming back from the API (e.g. a Laravel
    // model that serialises empty columns as null) never wipes a default.
    for (const key of Object.keys(settings) as Array<keyof AccessibilitySettings>) {
        const value = settings[key];

        if (value !== undefined && value !== null && value !== "") {
            (resolved as Record<string, unknown>)[key] = value;
        }
    }

    return resolved;
}
