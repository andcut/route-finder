import type { Meta } from "../lib/types";

type DataBadgeProps = {
  meta: Meta | null;
  loading?: boolean;
};

const formatWindow = (windowValue: string) => {
  const [year, month] = windowValue.split("-").map(Number);
  if (!year || !month) return windowValue;
  const date = new Date(Date.UTC(year, month - 1, 1));
  return date.toLocaleString("en-US", { month: "long", year: "numeric" });
};

const formatDate = (timestamp: string) => {
  const date = new Date(timestamp);
  if (Number.isNaN(date.getTime())) return timestamp;
  return date.toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
};

const DataBadge = ({ meta, loading }: DataBadgeProps) => {
  if (loading) {
    return <div className="data-badge">Loading data window...</div>;
  }

  if (!meta) {
    return <div className="data-badge">No data loaded.</div>;
  }

  return (
    <div className="data-badge">
      <span>Flight data: {formatWindow(meta.window)}</span>
      {meta.days_present && meta.days_expected && (
        <span>
          Coverage: {meta.days_present}/{meta.days_expected} days
        </span>
      )}
      {meta.airports_count && meta.routes_count && (
        <span>
          Airports: {meta.airports_count.toLocaleString()} | Routes:{" "}
          {meta.routes_count.toLocaleString()}
        </span>
      )}
      {meta.source && <span>Source: {meta.source}</span>}
      <span>Generated: {formatDate(meta.generated_at)}</span>
    </div>
  );
};

export default DataBadge;
