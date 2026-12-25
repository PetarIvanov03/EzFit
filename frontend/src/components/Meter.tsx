/** Eaten against the goal. Over the goal the bar is full and changes colour; the words next to it say the same. */
export function Meter({ label, value, goal, isThin }: { label: string; value: number; goal: number; isThin?: boolean }) {
  const isOver = value > goal
  return (
    <div
      role="meter"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={goal}
      aria-valuenow={Math.min(Math.round(value), goal)}
      aria-valuetext={`${Math.round(value)} of ${goal}`}
      className={`overflow-hidden rounded-full bg-well ${isThin ? "h-1.5" : "h-3"}`}
    >
      <div
        className={`h-full rounded-full transition-[width] duration-300 ${isOver ? "bg-care" : "bg-accent"}`}
        style={{ width: `${goal > 0 ? Math.min(100, (value / goal) * 100) : 0}%` }}
      />
    </div>
  )
}
