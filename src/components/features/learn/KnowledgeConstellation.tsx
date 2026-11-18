"use client";

import { useMemo, useState } from "react";
import { motion } from "framer-motion";
import type { AnalyticsNode, KnowledgeGroup } from "@/types/student";

/**
 * Bản đồ Chòm sao Tri thức.
 *
 * Mỗi `knowledge_nodes` là một ngôi sao:
 * - Đỏ  → WEAK (chưa vững, cần ôn)
 * - Vàng → DEVELOPING (đang tiến bộ)
 * - Xanh ngọc → MASTERED (đã thành thạo)
 *
 * Độ sáng (opacity + quầng glow) tỉ lệ với `masteryScore` trong khoảng 0–10,
 * nên ngôi sao càng sáng thì chủ đề đó càng vững.
 */

const PALETTE: Record<KnowledgeGroup, { core: string; glow: string; label: string }> = {
  MASTERED: { core: "#10b981", glow: "#6ee7b7", label: "Thành thạo" },
  DEVELOPING: { core: "#f59e0b", glow: "#fcd34d", label: "Đang phát triển" },
  WEAK: { core: "#ef4444", glow: "#fca5a5", label: "Cần ôn" },
};

/** Điểm mastery tối đa dùng để chuẩn hoá độ sáng (≥10 coi như sáng nhất). */
const MASTERY_CEILING = 10;
const WIDTH = 480;
const HEIGHT = 300;
const PADDING = 42;

interface PositionedNode extends AnalyticsNode {
  cx: number;
  cy: number;
  radius: number;
}

/** Bán kính sao: 7px cơ bản, cộng thêm theo số lượt luyện tập (tối đa +5px). */
function nodeRadius(node: AnalyticsNode): number {
  return 7 + (Math.min(node.attemptsCount, 10) / 10) * 5;
}

/** Độ sáng 0.35–1 theo masteryScore (điểm âm → mờ nhất). */
function brightness(masteryScore: number): number {
  const ratio = Math.max(0, Math.min(1, masteryScore / MASTERY_CEILING));
  return 0.35 + ratio * 0.65;
}

/**
 * Bố trí theo vành đồng tâm: nhóm yếu ở giữa (cần chú ý nhất),
 * nhóm khá ở vành giữa, nhóm thành thạo ở vành ngoài.
 */
function layoutNodes(nodes: AnalyticsNode[]): PositionedNode[] {
  const rings: Record<KnowledgeGroup, AnalyticsNode[]> = {
    WEAK: nodes.filter((n) => n.group === "WEAK"),
    DEVELOPING: nodes.filter((n) => n.group === "DEVELOPING"),
    MASTERED: nodes.filter((n) => n.group === "MASTERED"),
  };
  const centerX = WIDTH / 2;
  const centerY = HEIGHT / 2;
  const ringConfig: Array<{ group: KnowledgeGroup; scale: number }> = [
    { group: "WEAK", scale: 0.28 },
    { group: "DEVELOPING", scale: 0.62 },
    { group: "MASTERED", scale: 1 },
  ];
  const maxRadius = Math.min(WIDTH, HEIGHT) / 2 - PADDING;
  const placed: PositionedNode[] = [];

  for (const { group, scale } of ringConfig) {
    const bucket = rings[group];
    if (!bucket.length) continue;

    if (bucket.length === 1 && group === "WEAK") {
      const node = bucket[0];
      placed.push({ ...node, cx: centerX, cy: centerY, radius: nodeRadius(node) });
      continue;
    }

    const ringRadius = maxRadius * scale;
    bucket.forEach((node, i) => {
      const angle = (i / bucket.length) * Math.PI * 2 - Math.PI / 2;
      placed.push({
        ...node,
        cx: centerX + Math.cos(angle) * ringRadius,
        cy: centerY + Math.sin(angle) * ringRadius,
        radius: nodeRadius(node),
      });
    });
  }

  return placed;
}

interface KnowledgeConstellationProps {
  nodes: AnalyticsNode[];
}

export function KnowledgeConstellation({ nodes }: KnowledgeConstellationProps) {
  const positioned = useMemo(() => layoutNodes(nodes), [nodes]);
  const [activeId, setActiveId] = useState<string | null>(null);

  if (!positioned.length) {
    return (
      <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center">
        <p className="text-sm font-medium text-slate-600">Chưa có chủ đề nào trong bộ đề này.</p>
        <p className="mt-1 text-sm text-slate-500">Hãy luyện tập để chòm sao tri thức bắt đầu toả sáng.</p>
      </div>
    );
  }

  const active = positioned.find((node) => node.id === activeId) ?? null;

  return (
    <div className="space-y-4">
      <div className="relative overflow-hidden rounded-2xl border border-slate-800 bg-slate-950">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-70"
          style={{
            background:
              "radial-gradient(ellipse at 30% 20%, rgba(124,58,237,0.22), transparent 55%), radial-gradient(ellipse at 75% 80%, rgba(14,165,233,0.18), transparent 55%)",
          }}
        />
        <svg viewBox={`0 0 ${WIDTH} ${HEIGHT}`} className="relative block w-full" role="img" aria-label="Bản đồ Chòm sao Tri thức">
          {/* Đường nối các ngôi sao cùng vành */}
          {positioned.map((node, i) =>
            positioned.slice(i + 1).map((other) => {
              if (other.group !== node.group) return null;
              const dist = Math.hypot(other.cx - node.cx, other.cy - node.cy);
              if (dist > 150) return null;
              return <line key={`${node.id}-${other.id}`} x1={node.cx} y1={node.cy} x2={other.cx} y2={other.cy} stroke="#334155" strokeWidth="1" strokeDasharray="3 5" opacity="0.55" />;
            }),
          )}

          {/* Ngôi sao */}
          {positioned.map((node) => {
            const pal = PALETTE[node.group];
            const alpha = brightness(node.masteryScore);
            const isActive = node.id === activeId;
            return (
              <g
                key={node.id}
                onMouseEnter={() => setActiveId(node.id)}
                onMouseLeave={() => setActiveId(null)}
                onFocus={() => setActiveId(node.id)}
                onBlur={() => setActiveId(null)}
                tabIndex={0}
                role="button"
                aria-label={`${node.topicName} – ${pal.label}, ${node.masteryScore.toFixed(1)} điểm`}
                className="cursor-pointer outline-none"
              >
                <motion.circle
                  cx={node.cx}
                  cy={node.cy}
                  r={node.radius * 2.6}
                  fill={pal.glow}
                  animate={{ opacity: [alpha * 0.14, alpha * 0.34, alpha * 0.14] }}
                  transition={{ duration: 2.8 + (node.orderIndex % 5) * 0.35, repeat: Infinity, ease: "easeInOut" }}
                />
                <motion.circle
                  cx={node.cx}
                  cy={node.cy}
                  r={node.radius}
                  fill={pal.core}
                  opacity={alpha}
                  animate={isActive ? { r: node.radius * 1.35 } : { r: node.radius }}
                  transition={{ type: "spring", stiffness: 260, damping: 18 }}
                  stroke={isActive ? "#f8fafc" : "transparent"}
                  strokeWidth="1.5"
                />
                <text x={node.cx} y={node.cy + node.radius + 13} textAnchor="middle" fill={isActive ? "#f8fafc" : "#94a3b8"} fontSize="9" fontWeight={isActive ? 700 : 500}>
                  {node.topicName.length > 20 ? `${node.topicName.slice(0, 19)}…` : node.topicName}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-4">
          {(Object.keys(PALETTE) as KnowledgeGroup[]).map((group) => (
            <span key={group} className="inline-flex items-center gap-2 text-xs font-medium text-slate-600">
              <span className="h-3 w-3 rounded-full" style={{ backgroundColor: PALETTE[group].core }} aria-hidden="true" />
              {PALETTE[group].label}
            </span>
          ))}
        </div>
        <p className="text-xs text-slate-500">
          {active ? `${active.topicName}: ${active.masteryScore.toFixed(1)} điểm · ${active.attemptsCount} lượt · ${active.avgResponseTime.toFixed(1)}s` : "Rê chuột hoặc chạm vào một ngôi sao để xem chi tiết."}
        </p>
      </div>
    </div>
  );
}

