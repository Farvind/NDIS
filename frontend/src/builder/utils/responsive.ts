import { useEffect, useState } from "react";

import type { Column, DeviceType, ResponsiveValue } from "../types/builder";

// Reads a per-device override (e.g. a column's responsive width, a
// widget's responsive fontSize, or display: none on tablet). Falls
// back toward desktop the same way CSS longhand cascades, so a
// tablet-only override still applies on mobile if no mobile-specific
// value was ever set.
export function getResponsiveValue<T>(
    responsive: ResponsiveValue<T> | undefined,
    device: DeviceType
): T | undefined {

    if (!responsive) {
        return undefined;
    }

    const deviceValue = responsive[device];

    if (deviceValue !== undefined) {
        return deviceValue;
    }

    if (device === "mobile" && responsive.tablet !== undefined) {
        return responsive.tablet;
    }

    return responsive.desktop;
}

export function getColumnWidth(column: Column, device: DeviceType): number {

    const override = getResponsiveValue(
        column.styles?.responsive?.width,
        device
    );

    if (override !== undefined) {
        return override;
    }

    // No explicit override: stack columns to full width on mobile by
    // default (standard page-builder behavior), keep the authored
    // width on desktop/tablet.
    if (device === "mobile") {
        return 100;
    }

    return column.width;
}

export function isColumnHidden(column: Column, device: DeviceType): boolean {
    return getResponsiveValue(column.styles?.responsive?.display, device) === "none";
}

// ---------------------------------------------
// REAL-DEVICE DETECTION FOR THE LIVE SITE
//
// The editor's device is an explicit toggle the person clicks
// (desktop/tablet/mobile) — there's no "real" viewport to read. The
// published site has no such toggle: it needs to work out which
// bucket an actual visitor's screen falls into so the same
// responsive overrides that were previewed in the editor actually
// apply. These breakpoints match the common desktop/tablet/mobile
// convention (same as Tailwind's md/lg cutoffs). If the site's CSS
// uses different breakpoints for its own layout switches, update
// these two numbers to match so nothing feels inconsistent.
// ---------------------------------------------

const TABLET_MAX_WIDTH = 1023;
const MOBILE_MAX_WIDTH = 767;

function widthToDevice(width: number): DeviceType {
    if (width <= MOBILE_MAX_WIDTH) {
        return "mobile";
    }
    if (width <= TABLET_MAX_WIDTH) {
        return "tablet";
    }
    return "desktop";
}

// Tracks the visitor's actual viewport and returns which responsive
// bucket it falls into, updating live on resize/rotation. Use this
// (instead of hardcoding "desktop") anywhere the public site renders
// builder content.
export function useViewportDevice(): DeviceType {

    const [device, setDevice] = useState<DeviceType>(() => {
        if (typeof window === "undefined") {
            return "desktop";
        }
        return widthToDevice(window.innerWidth);
    });

    useEffect(() => {
        function handleResize() {
            setDevice(widthToDevice(window.innerWidth));
        }

        handleResize();
        window.addEventListener("resize", handleResize);

        return () => {
            window.removeEventListener("resize", handleResize);
        };
    }, []);

    return device;
}
