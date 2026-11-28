interface Props {
  label: string;
  value: number; // 0..10
  display?: string;
  color?: string;
}

export default function StatBar({ label, value, display, color = "#22e5ff" }: Props) {
  return (
    <div className="flex items-center gap-2 text-xs sm:text-sm">
      <span className="w-[6.4rem] shrink-0 whitespace-nowrap tracking-wider text-white/65 uppercase">{label}</span>
      <div className="relative h-2 flex-1 overflow-hidden rounded-sm bg-white/10">
        <div
          className="absolute inset-y-0 left-0 rounded-sm"
          style={{ width: `${Math.min(100, value * 10)}%`, background: `linear-gradient(90deg, ${color}99, ${color})` }}
        />
      </div>
      <span className="w-[4.6rem] shrink-0 whitespace-nowrap text-right font-semibold tabular-nums">{display ?? value}</span>
    </div>
  );
}
