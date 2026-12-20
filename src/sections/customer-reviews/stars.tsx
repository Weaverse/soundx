import { useId } from "react";

export const STAR_LEVELS = [1, 2, 3, 4, 5] as const;
const STAR_PATH =
  "M12 1.8l3.08 6.25 6.9 1-5 4.88 1.18 6.88L12 17.56l-6.16 3.25 1.18-6.88-5-4.88 6.9-1L12 1.8z";

export function RatingStar({ size, fill }: { size: number; fill: number }) {
  let clip = useId();
  let partial = fill > 0 && fill < 1;
  return (
    <svg
      aria-hidden="true"
      focusable="false"
      viewBox="0 0 24 24"
      width={size}
      height={size}
      fill="none"
    >
      {partial && (
        <defs>
          <clipPath id={clip}>
            <rect width={24 * fill} height="24" />
          </clipPath>
        </defs>
      )}
      <path
        d={STAR_PATH}
        fill={fill >= 1 ? "currentColor" : "none"}
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      {partial && (
        <path d={STAR_PATH} fill="currentColor" clipPath={`url(#${clip})`} />
      )}
    </svg>
  );
}

export function RatingStars({ value, size }: { value: number; size: 16 | 28 }) {
  return (
    <span className="soundx-reviews__stars" data-size={size} aria-hidden="true">
      {STAR_LEVELS.map((level) => (
        <RatingStar
          key={level}
          size={size}
          fill={Math.max(0, value - level + 1)}
        />
      ))}
    </span>
  );
}
