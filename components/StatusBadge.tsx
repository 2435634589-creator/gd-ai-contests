import type { ContestStatus } from "@/lib/types";

const MAP: Record<ContestStatus, string> = {
  招募中: "bg-emerald-100 text-emerald-700",
  报名截止: "bg-amber-100 text-amber-700",
  进行中: "bg-sky-100 text-sky-700",
  已结束: "bg-gray-200 text-gray-500",
};

export default function StatusBadge({ status }: { status: ContestStatus }) {
  return (
    <span
      className={`inline-block text-xs px-2 py-0.5 rounded-full font-medium ${MAP[status]}`}
    >
      {status}
    </span>
  );
}
