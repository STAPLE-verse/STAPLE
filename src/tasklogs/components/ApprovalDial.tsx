const RADIUS = 46
const CIRCUMFERENCE = 2 * Math.PI * RADIUS

// The approval ring, in theme colours: primary for approved, warning for not approved, secondary
// for pending. The middle stays the percent approved.
export const ApprovalDial = ({
  approved,
  notApproved,
  all,
}: {
  approved: number
  notApproved: number
  all: number
}) => {
  const pending = all - approved - notApproved
  const percent = all > 0 ? Math.round((approved / all) * 100) : 0

  let start = 0
  const segments = [
    { name: "approved", count: approved, color: "oklch(var(--p))" },
    { name: "not approved", count: notApproved, color: "oklch(var(--wa))" },
    { name: "pending", count: pending, color: "oklch(var(--s))" },
  ].map((segment) => {
    const length = all > 0 ? (segment.count / all) * CIRCUMFERENCE : 0
    const placed = { ...segment, length, start }
    start += length
    return placed
  })

  return (
    <svg
      viewBox="0 0 100 100"
      className="h-full w-full"
      role="img"
      aria-label={segments.map((s) => `${s.count} ${s.name}`).join(", ")}
    >
      {segments
        .filter((segment) => segment.length > 0)
        .map((segment) => (
          <circle
            key={segment.name}
            data-segment={segment.name}
            cx="50"
            cy="50"
            r={RADIUS}
            fill="none"
            stroke={segment.color}
            strokeWidth="8"
            strokeDasharray={`${segment.length} ${CIRCUMFERENCE - segment.length}`}
            strokeDashoffset={-segment.start}
            // start at twelve o'clock
            transform="rotate(-90 50 50)"
          />
        ))}
      <text
        x="50"
        y="50"
        textAnchor="middle"
        dominantBaseline="central"
        fontSize="16"
        fontWeight="bold"
        fill="oklch(var(--p))"
      >
        {percent}%
      </text>
    </svg>
  )
}
