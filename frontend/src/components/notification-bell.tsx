import { useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { Bell, Check, CheckCheck, CreditCard, X } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import {
  useNotifications,
  useMarkNotificationRead,
  useMarkAllNotificationsRead,
} from "@/hooks/use-request-queries";

function timeAgo(dateStr: string) {
  const now = Date.now();
  const date = new Date(dateStr).getTime();
  const diff = now - date;
  const minutes = Math.floor(diff / 60000);
  if (minutes < 1) return "เมื่อสักครู่";
  if (minutes < 60) return `${minutes} นาทีที่แล้ว`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} ชั่วโมงที่แล้ว`;
  const days = Math.floor(hours / 24);
  return `${days} วันที่แล้ว`;
}

const typeConfig: Record<string, { icon: typeof Check; className: string }> = {
  approved: { icon: Check, className: "text-green-600 bg-green-100 dark:bg-green-900/30" },
  rejected: { icon: X, className: "text-red-600 bg-red-100 dark:bg-red-900/30" },
  paid: { icon: CreditCard, className: "text-blue-600 bg-blue-100 dark:bg-blue-900/30" },
};

export function NotificationBell() {
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();
  const { data: raw } = useNotifications();
  const markRead = useMarkNotificationRead();
  const markAllRead = useMarkAllNotificationsRead();

  const result = raw as { data: { notifications: Array<{ id: string; type: string; title: string; message: string; is_read: boolean; request_id: string | null; created_at: string }>; unread_count: number } } | undefined;
  const notifications = result?.data?.notifications ?? [];
  const unreadCount = result?.data?.unread_count ?? 0;

  function handleClick(notif: typeof notifications[number]) {
    if (!notif.is_read) {
      markRead.mutate(notif.id);
    }
    if (notif.request_id) {
      navigate({ to: "/request/$id", params: { id: notif.request_id } });
    }
    setOpen(false);
  }

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button variant="outline" size="icon" className="relative">
          <Bell className="h-[1.2rem] w-[1.2rem]" />
          {unreadCount > 0 && (
            <span className="absolute -top-1 -right-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-destructive px-1 text-[10px] font-bold text-white">
              {unreadCount > 99 ? "99+" : unreadCount}
            </span>
          )}
          <span className="sr-only">การแจ้งเตือน</span>
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-80 p-0">
        <div className="flex items-center justify-between px-4 py-3">
          <h4 className="text-sm font-semibold">การแจ้งเตือน</h4>
          {unreadCount > 0 && (
            <Button
              variant="ghost"
              size="sm"
              className="h-auto px-2 py-1 text-xs"
              onClick={() => markAllRead.mutate()}
            >
              <CheckCheck className="mr-1 h-3 w-3" />
              อ่านทั้งหมด
            </Button>
          )}
        </div>
        <Separator />
        <ScrollArea className="max-h-80">
          {notifications.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-8 text-muted-foreground">
              <Bell className="mb-2 h-8 w-8 opacity-30" />
              <p className="text-sm">ไม่มีการแจ้งเตือน</p>
            </div>
          ) : (
            <div className="flex flex-col">
              {notifications.map((notif) => {
                const config = typeConfig[notif.type] ?? typeConfig.approved;
                const Icon = config.icon;
                return (
                  <button
                    key={notif.id}
                    type="button"
                    onClick={() => handleClick(notif)}
                    className={`flex w-full gap-3 px-4 py-3 text-left transition-colors hover:bg-accent ${
                      !notif.is_read ? "bg-accent/50" : ""
                    }`}
                  >
                    <div className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${config.className}`}>
                      <Icon className="h-4 w-4" />
                    </div>
                    <div className="flex-1 space-y-1 overflow-hidden">
                      <p className="truncate text-sm font-medium">{notif.title}</p>
                      <p className="line-clamp-2 text-xs text-muted-foreground">
                        {notif.message}
                      </p>
                      <p className="text-xs text-muted-foreground/70">
                        {timeAgo(notif.created_at)}
                      </p>
                    </div>
                    {!notif.is_read && (
                      <div className="mt-2 h-2 w-2 shrink-0 rounded-full bg-primary" />
                    )}
                  </button>
                );
              })}
            </div>
          )}
        </ScrollArea>
      </PopoverContent>
    </Popover>
  );
}
