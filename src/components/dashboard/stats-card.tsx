import { cn } from "@/lib/utils";
import type { LucideIcon } from "lucide-react";

interface StatsCardProps {
  title: string;
  value: string | number;
  delta?: string;
  deltaPositive?: boolean;
  icon: LucideIcon;
  iconColor?: string;
}

export function StatsCard({
  title,
  value,
  delta,
  deltaPositive,
  icon: Icon,
  iconColor = "text-primary",
}: StatsCardProps) {
  return (
    <div className="bg-card border rounded-xl p-5 space-y-3">
      <div className="flex items-center justify-between">
        <p className="text-sm text-muted-foreground">{title}</p>
        <div className={cn("p-2 rounded-lg bg-muted", iconColor)}>
          <Icon className="w-4 h-4" />
        </div>
      </div>
      <div>
        <p className="text-2xl font-bold">{value}</p>
        {delta && (
          <p
            className={cn(
              "text-xs mt-0.5",
              deltaPositive ? "text-emerald-600" : "text-destructive",
            )}
          >
            {delta}
          </p>
        )}
      </div>
    </div>
  );
}
