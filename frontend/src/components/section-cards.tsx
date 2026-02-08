import {
  IconCash,
  IconClock,
  IconCoinOff,
  IconReceipt,
} from "@tabler/icons-react"

import type { DashboardStats } from "@/hooks/use-request-queries"

import { Badge } from "@/components/ui/badge"
import {
  Card,
  CardAction,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { useDashboardStats } from "@/hooks/use-request-queries"

function formatCurrency(amount: number) {
  return new Intl.NumberFormat("th-TH", {
    style: "currency",
    currency: "THB",
    minimumFractionDigits: 0,
  }).format(amount)
}

export function SectionCards() {
  const { data: raw, isLoading } = useDashboardStats()
  const stats = (raw as { data: DashboardStats } | undefined)?.data

  if (isLoading) {
    return (
      <div className="grid grid-cols-1 gap-4 px-4 lg:px-6 @xl/main:grid-cols-2 @5xl/main:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <Skeleton key={i} className="h-32 rounded-xl" />
        ))}
      </div>
    )
  }

  const cards = [
    {
      label: "ยอมรวมทั้งหมด",
      value: formatCurrency(stats?.total_requested ?? 0),
      subtitle: `${stats?.total_requests ?? 0} คำขอ`,
      icon: IconReceipt,
      badge: null,
    },
    {
      label: "รออนุมัติ",
      value: String(stats?.pending_count ?? 0),
      subtitle: "รอการตรวจสอบ",
      icon: IconClock,
      badge:
        (stats?.pending_count ?? 0) > 0
          ? { text: `${stats?.pending_count} รายการ`, variant: "secondary" as const }
          : null,
    },
    {
      label: "จ่ายแล้วเดือนนี้",
      value: formatCurrency(stats?.paid_this_month ?? 0),
      subtitle: `${stats?.paid_count ?? 0} รายการจ่ายแล้ว`,
      icon: IconCash,
      badge: null,
    },
    {
      label: "ไม่อนุมัติ",
      value: String(stats?.rejected_count ?? 0),
      subtitle: "คำขอที่ถูกปฏิเสธ",
      icon: IconCoinOff,
      badge: null,
    },
  ]

  return (
    <div className="*:data-[slot=card]:from-primary/5 *:data-[slot=card]:to-card dark:*:data-[slot=card]:bg-card grid grid-cols-1 gap-4 px-4 `*:data-[slot=card]:bg-linear-to-t` *:data-[slot=card]:shadow-xs lg:px-6 @xl/main:grid-cols-2 @5xl/main:grid-cols-4">
      {cards.map((card) => (
        <Card key={card.label} className="@container/card">
          <CardHeader>
            <CardDescription className="flex items-center gap-2">
              <card.icon className="size-4" />
              {card.label}
            </CardDescription>
            <CardTitle className="text-2xl font-semibold tabular-nums @[250px]/card:text-3xl">
              {card.value}
            </CardTitle>
            {card.badge && (
              <CardAction>
                <Badge variant={card.badge.variant}>{card.badge.text}</Badge>
              </CardAction>
            )}
          </CardHeader>
          <CardFooter className="flex-col items-start gap-1.5 text-sm">
            <div className="text-muted-foreground">{card.subtitle}</div>
          </CardFooter>
        </Card>
      ))}
    </div>
  )
}
