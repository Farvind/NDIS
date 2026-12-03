import { useEffect, useRef } from "react";
import type { CSSProperties } from "react";

import type { ParticleSettings } from "../types/builder";

interface ParticleLayerProps {
    settings?: ParticleSettings;
}

interface Particle {
    x: number; // 0–1, fraction of canvas width
    y: number; // 0–1, fraction of canvas height
    size: number;
    opacity: number;
    color: string;
    speedX: number; // fraction of width per second
    speedY: number; // fraction of height per second
    // confetti-only tumble
    rotation: number;
    spin: number;
    // stars/sparkles-only twinkle
    twinklePhase: number;
}

function randomBetween(min: number, max: number): number {
    return min + Math.random() * (max - min);
}

function pickColor(color: string, secondary: string): string {
    return Math.random() < 0.5 ? color : secondary;
}

function makeParticle(
    settings: Required<Pick<ParticleSettings,
        "type" | "color" | "secondaryColor" | "minSize" | "maxSize" | "speed" | "minOpacity" | "maxOpacity" | "direction"
    >>,
    // Spawns "at rest" (spread across the whole canvas) when true —
    // used only for the very first batch, so the effect doesn't
    // start empty and stream in from one edge.
    initial: boolean
): Particle {

    const { type, color, secondaryColor, minSize, maxSize, speed, minOpacity, maxOpacity, direction } = settings;

    let x = Math.random();
    let y = initial ? Math.random() : direction === "up" ? 1.05 : -0.05;

    if (type === "confetti") {
        y = initial ? Math.random() : -0.05;
    }

    if (direction === "random" || type === "stars" || type === "sparkles") {
        y = Math.random();
    }

    const baseSpeed = (0.03 + Math.random() * 0.05) * speed;

    let speedX = 0;
    let speedY = 0;

    if (type === "confetti") {
        speedY = baseSpeed * 1.5;
        speedX = randomBetween(-0.02, 0.02) * speed;
    } else if (type === "stars" || type === "sparkles") {
        speedX = 0;
        speedY = 0;
    } else if (direction === "random") {
        speedX = randomBetween(-0.02, 0.02) * speed;
        speedY = randomBetween(-0.02, 0.02) * speed;
    } else if (direction === "up") {
        speedY = -baseSpeed;
        speedX = randomBetween(-0.01, 0.01) * speed;
    } else {
        speedY = baseSpeed;
        speedX = randomBetween(-0.01, 0.01) * speed;
    }

    return {
        x,
        y,
        size: randomBetween(minSize, maxSize),
        opacity: randomBetween(minOpacity, maxOpacity),
        color: pickColor(color, secondaryColor),
        speedX,
        speedY,
        rotation: Math.random() * Math.PI * 2,
        spin: randomBetween(-2, 2),
        twinklePhase: Math.random() * Math.PI * 2,
    };
}

function drawParticle(ctx: CanvasRenderingContext2D, p: Particle, type: ParticleSettings["type"], w: number, h: number, t: number) {

    const px = p.x * w;
    const py = p.y * h;

    let opacity = p.opacity;

    if (type === "stars" || type === "sparkles") {
        // Twinkle: oscillate opacity over time rather than sitting
        // at a fixed brightness.
        opacity = p.opacity * (0.4 + 0.6 * Math.abs(Math.sin(t / 800 + p.twinklePhase)));
    }

    ctx.globalAlpha = Math.max(0, Math.min(1, opacity));
    ctx.fillStyle = p.color;

    if (type === "confetti") {
        ctx.save();
        ctx.translate(px, py);
        ctx.rotate(p.rotation);
        ctx.fillRect(-p.size / 2, -p.size / 4, p.size, p.size / 2);
        ctx.restore();
        return;
    }

    if (type === "sparkles" || type === "stars") {
        // Simple 4-point sparkle/star made of two crossed lines
        // tapered at the tips, cheaper than a full star path.
        ctx.save();
        ctx.translate(px, py);
        const s = p.size;
        ctx.beginPath();
        ctx.moveTo(0, -s);
        ctx.lineTo(s * 0.25, -s * 0.25);
        ctx.lineTo(s, 0);
        ctx.lineTo(s * 0.25, s * 0.25);
        ctx.lineTo(0, s);
        ctx.lineTo(-s * 0.25, s * 0.25);
        ctx.lineTo(-s, 0);
        ctx.lineTo(-s * 0.25, -s * 0.25);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
        return;
    }

    // snow / bubbles / dots — all a plain circle, they only differ
    // in their default color/size/motion (set where they're used).
    ctx.beginPath();
    ctx.arc(px, py, p.size, 0, Math.PI * 2);
    ctx.fill();

    if (type === "bubbles") {
        // A faint highlight ring so bubbles don't read as flat dots.
        ctx.globalAlpha = Math.max(0, Math.min(1, opacity * 0.5));
        ctx.beginPath();
        ctx.arc(px - p.size * 0.3, py - p.size * 0.3, p.size * 0.3, 0, Math.PI * 2);
        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = 1;
        ctx.stroke();
    }
}

const layerStyle: CSSProperties = {
    position: "absolute",
    inset: 0,
    width: "100%",
    height: "100%",
    pointerEvents: "none",
};

// Renders a continuously-animated particle layer into a <canvas>
// that fills its parent. The parent must be position:relative (or
// otherwise establish a positioning context) for this to sit
// correctly over its background and behind its other children —
// give it a lower z-index than whatever content should show on top.
function ParticleLayer({ settings }: ParticleLayerProps) {

    const canvasRef = useRef<HTMLCanvasElement | null>(null);
    const particlesRef = useRef<Particle[]>([]);
    const frameRef = useRef<number>(0);

    const enabled = settings?.enabled ?? false;
    const type = settings?.type ?? "snow";
    const count = settings?.count ?? 60;
    const color = settings?.color ?? "#ffffff";
    const secondaryColor = settings?.secondaryColor ?? color;
    const minSize = settings?.minSize ?? 2;
    const maxSize = settings?.maxSize ?? 6;
    const speed = settings?.speed ?? 1;
    const minOpacity = settings?.minOpacity ?? 0.3;
    const maxOpacity = settings?.maxOpacity ?? 0.9;
    const direction = settings?.direction ?? "down";

    useEffect(() => {
        const canvas = canvasRef.current;

        if (!canvas || !enabled) {
            return;
        }

        const ctx = canvas.getContext("2d");

        if (!ctx) {
            return;
        }

        const particleSettings = { type, color, secondaryColor, minSize, maxSize, speed, minOpacity, maxOpacity, direction };

        particlesRef.current = Array.from({ length: count }, () => makeParticle(particleSettings, true));

        let width = 0;
        let height = 0;
        let dpr = Math.min(window.devicePixelRatio || 1, 2);

        function resize() {
            const parent = canvas!.parentElement;
            if (!parent) return;

            width = parent.clientWidth;
            height = parent.clientHeight;

            canvas!.width = width * dpr;
            canvas!.height = height * dpr;
            canvas!.style.width = `${width}px`;
            canvas!.style.height = `${height}px`;

            ctx!.setTransform(dpr, 0, 0, dpr, 0, 0);
        }

        resize();

        const resizeObserver = new ResizeObserver(resize);
        if (canvas.parentElement) {
            resizeObserver.observe(canvas.parentElement);
        }

        let lastTime = performance.now();

        function tick(now: number) {
            const dt = Math.min(now - lastTime, 100) / 1000;
            lastTime = now;

            ctx!.clearRect(0, 0, width, height);

            for (const p of particlesRef.current) {
                p.x += p.speedX * dt;
                p.y += p.speedY * dt;
                p.rotation += p.spin * dt;

                // Wrap around any edge so the effect runs forever
                // without needing to keep respawning particles.
                if (p.y > 1.05) { p.y = -0.05; p.x = Math.random(); }
                if (p.y < -0.05) { p.y = 1.05; p.x = Math.random(); }
                if (p.x > 1.05) p.x = -0.05;
                if (p.x < -0.05) p.x = 1.05;

                drawParticle(ctx!, p, type, width, height, now);
            }

            ctx!.globalAlpha = 1;

            frameRef.current = requestAnimationFrame(tick);
        }

        frameRef.current = requestAnimationFrame(tick);

        return () => {
            cancelAnimationFrame(frameRef.current);
            resizeObserver.disconnect();
        };
        // Re-running on every settings field keeps live edits in the
        // Builder (dragging the "Amount" slider, etc.) reflected
        // immediately rather than only on next mount.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [enabled, type, count, color, secondaryColor, minSize, maxSize, speed, minOpacity, maxOpacity, direction]);

    if (!enabled) {
        return null;
    }

    return <canvas ref={canvasRef} style={layerStyle} />;
}

export default ParticleLayer;
