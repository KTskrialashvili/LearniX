import { Star } from "lucide-react";

export default function Rating({ value = 0, count, compact = false }) {
  return (
    <span className="rating" title={`${value} out of 10`}>
      <Star size={compact ? 14 : 16} fill="currentColor" />
      <strong>{value || "New"}</strong>
      {count !== undefined && (
        <span>
          ({count} {count === 1 ? "review" : "reviews"})
        </span>
      )}
    </span>
  );
}
