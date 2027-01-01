"use client";

import React, { useCallback, useEffect, useRef } from "react";

export type SketchTool = "pen" | "highlighter" | "eraser";

export interface SketchStroke {
  id: string;
  tool: SketchTool;
  color: string;
  size: number;
  points: Array<{ x: number; y: number }>;
}

interface SketchCanvasProps {
  active: boolean;
  visible: boolean;
  whiteboardMode: boolean;
  tool: SketchTool;
  color: string;
  size: number;
  strokes: SketchStroke[];
  onCommitStroke: (stroke: SketchStroke) => void;
  exportRef?: React.MutableRefObject<HTMLCanvasElement | null>;
}

export function SketchCanvas({
  active,
  visible,
  whiteboardMode,
  tool,
  color,
  size,
  strokes,
  onCommitStroke,
  exportRef,
}: SketchCanvasProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const drawingRef = useRef<SketchStroke | null>(null);

  const drawSingleStroke = (
    ctx: CanvasRenderingContext2D,
    stroke: SketchStroke,
    width: number,
    height: number
  ) => {
    if (stroke.points.length === 0) return;
    ctx.save();
    ctx.lineCap = "round";
    ctx.lineJoin = "round";

    if (stroke.tool === "eraser") {
      ctx.globalCompositeOperation = "destination-out";
      ctx.strokeStyle = "rgba(0,0,0,1)";
      ctx.lineWidth = stroke.size * 2.4;
      ctx.globalAlpha = 1;
    } else if (stroke.tool === "highlighter") {
      ctx.globalCompositeOperation = "source-over";
      ctx.strokeStyle = stroke.color;
      ctx.lineWidth = stroke.size * 2.6;
      ctx.globalAlpha = 0.35;
    } else {
      ctx.globalCompositeOperation = "source-over";
      ctx.strokeStyle = stroke.color;
      ctx.lineWidth = stroke.size;
      ctx.globalAlpha = 1;
    }

    ctx.beginPath();
    const pts = stroke.points;
    const p0x = pts[0].x * width;
    const p0y = pts[0].y * height;

    if (pts.length === 1) {
      ctx.arc(p0x, p0y, Math.max(1, ctx.lineWidth / 2), 0, Math.PI * 2);
      ctx.fillStyle = ctx.strokeStyle;
      ctx.fill();
    } else {
      ctx.moveTo(p0x, p0y);
      for (let i = 1; i < pts.length - 1; i++) {
        const cx = pts[i].x * width;
        const cy = pts[i].y * height;
        const nx = pts[i + 1].x * width;
        const ny = pts[i + 1].y * height;
        ctx.quadraticCurveTo(cx, cy, (cx + nx) / 2, (cy + ny) / 2);
      }
      const last = pts[pts.length - 1];
      ctx.lineTo(last.x * width, last.y * height);
      ctx.stroke();
    }
    ctx.restore();
  };

  const renderAll = useCallback(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;

    const rect = container.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;

    const dpr = window.devicePixelRatio || 1;
    const targetW = Math.round(rect.width * dpr);
    const targetH = Math.round(rect.height * dpr);
    if (canvas.width !== targetW || canvas.height !== targetH) {
      canvas.width = targetW;
      canvas.height = targetH;
    }

    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.save();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, rect.width, rect.height);

    if (visible) {
      for (const s of strokes) {
        drawSingleStroke(ctx, s, rect.width, rect.height);
      }
      if (drawingRef.current) {
        drawSingleStroke(ctx, drawingRef.current, rect.width, rect.height);
      }
    }
    ctx.restore();
  }, [strokes, visible]);

  useEffect(() => {
    renderAll();
  }, [renderAll]);

  useEffect(() => {
    const el = containerRef.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(() => renderAll());
    ro.observe(el);
    return () => ro.disconnect();
  }, [renderAll]);

  const toNormalizedPoint = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    const x = Math.min(1, Math.max(0, (e.clientX - rect.left) / Math.max(1, rect.width)));
    const y = Math.min(1, Math.max(0, (e.clientY - rect.top) / Math.max(1, rect.height)));
    return { x, y };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!active) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    const pt = toNormalizedPoint(e);
    drawingRef.current = {
      id: `stk-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      tool,
      color: whiteboardMode && tool !== "eraser" && color === "#FFFFFF" ? "#111827" : color,
      size,
      points: [pt],
    };
    renderAll();
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!active || !drawingRef.current) return;
    const pt = toNormalizedPoint(e);
    drawingRef.current.points.push(pt);
    renderAll();
  };

  const finishStroke = () => {
    if (!drawingRef.current) return;
    const committed = drawingRef.current;
    drawingRef.current = null;
    if (committed.points.length > 0) {
      onCommitStroke(committed);
    }
    renderAll();
  };

  if (!visible && !active) return null;

  return (
    <div
      ref={containerRef}
      className={`absolute inset-0 z-20 transition-colors ${
        whiteboardMode ? "bg-white" : "bg-transparent"
      } ${active ? "pointer-events-auto" : "pointer-events-none"}`}
    >
      <canvas
        ref={(el) => {
          canvasRef.current = el;
          if (exportRef) exportRef.current = el;
        }}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={finishStroke}
        onPointerCancel={finishStroke}
        className={`w-full h-full block touch-none ${
          active
            ? tool === "eraser"
              ? "cursor-cell"
              : "cursor-crosshair"
            : "pointer-events-none"
        }`}
      />
    </div>
  );
}
