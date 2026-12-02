import { useEffect, useState, type CSSProperties, type ReactNode } from "react";

type Size = CSSProperties["width"];

export function Skeleton({ shape = "line", width, height, className }: { shape?: "line" | "block" | "circle"; width?: Size; height?: Size; className?: string }) {
  return <span className={`skeleton skeleton-${shape}${className ? ` ${className}` : ""}`} style={{ width, height }} aria-hidden="true" />;
}

// The hidden status mounts empty and fills in after, so screen readers announce the change.
export function Loading({ label, className, children }: { label: string; className?: string; children: ReactNode }) {
  const [status, setStatus] = useState("");
  useEffect(() => setStatus(label), [label]);
  return (
    <>
      <span className="sr-only" role="status">{status}</span>
      <div className={`skeleton-area${className ? ` ${className}` : ""}`} aria-busy="true">
        {children}
      </div>
    </>
  );
}

export function SkeletonText({ lines = 3 }: { lines?: number }) {
  return (
    <div className="skeleton-text">
      {Array.from({ length: lines }, (_, index) => (
        <Skeleton key={index} width={index === lines - 1 ? "60%" : undefined} />
      ))}
    </div>
  );
}

export function SkeletonFields({ count }: { count: number }) {
  return (
    <div className="skeleton-fields">
      {Array.from({ length: count }, (_, index) => (
        <div key={index} className="skeleton-field">
          <Skeleton width={96} />
          <Skeleton shape="block" />
        </div>
      ))}
    </div>
  );
}
