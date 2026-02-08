import type { ReactNode } from "react";
import { useState } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { format } from "date-fns";
import {
  IconArrowLeft,
  IconBuilding,
  IconCalendar,
  IconCategory,
  IconCheck,
  IconFileText,
  IconReceipt,
  IconUpload,
  IconUser,
  IconX,
} from "@tabler/icons-react";

import { cn } from "@/lib/utils";
import { useAuth } from "@/lib/auth";
import {
  useApproveRequest,
  usePayRequest,
  useRejectRequest,
  useRequest,
  useRequestAuditLogs,
} from "@/hooks/use-request-queries";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";

export const Route = createFileRoute("/_authenticated/request/$id")({
  component: RequestDetailPage,
});

// --- Helpers ---

function formatCurrency(amount: number) {
  return new Intl.NumberFormat("th-TH", {
    style: "currency",
    currency: "THB",
    minimumFractionDigits: 2,
  }).format(amount);
}

function formatDate(dateStr: string) {
  return format(new Date(dateStr), "PPP");
}

type StatusVariant = "secondary" | "default" | "destructive" | "outline";

function getStatusBadge(status: string) {
  const map: Record<string, { label: string; variant: StatusVariant }> = {
    pending: { label: "รอดำเนินการ", variant: "secondary" },
    approved: { label: "อนุมัติแล้ว", variant: "default" },
    rejected: { label: "ไม่อนุมัติ", variant: "destructive" },
    paid: { label: "จ่ายแล้ว", variant: "outline" },
  };
  const info = map[status] ?? { label: status, variant: "outline" as const };
  return <Badge variant={info.variant}>{info.label}</Badge>;
}

// --- Schemas ---

const rejectSchema = z.object({
  reason: z.string().min(1, "กรุณาระบุเหตุผลในการปฏิเสธ"),
});

const paySchema = z.object({
  paymentReference: z.string().optional(),
});

// --- Response type ---

interface RequestDetail {
  id: string;
  request_date: string;
  requester: { id: string; name: string };
  department: { id: string; name: string };
  title: string;
  category: string;
  amount: number;
  vat_included: boolean;
  vat_amount: number;
  total_amount: number;
  status: string;
  evidence_url: string | null;
  evidence_filename: string | null;
  approver: { id: string; name: string } | null;
  approved_date: string | null;
  rejected_reason: string | null;
  paid_date: string | null;
  payment_slip_url: string | null;
  payment_reference: string | null;
  created_at: string;
  updated_at: string;
}

interface AuditLog {
  id: string;
  action: string;
  actor: { id: string; name: string };
  comment: string | null;
  created_at: string;
}

// --- Page ---

function RequestDetailPage() {
  const { id } = Route.useParams();
  const navigate = useNavigate();
  const { user } = useAuth();

  const { data: rawData, isLoading, isError } = useRequest(id);
  const { data: rawLogs } = useRequestAuditLogs(id);

  const expense = (rawData as { data: RequestDetail } | undefined)?.data;
  const auditLogs = (rawLogs as { data: Array<AuditLog> } | undefined)?.data;

  const canApprove =
    (user?.role === "approver" || user?.role === "admin") &&
    expense?.status === "pending";
  const canPay =
    (user?.role === "accountant" || user?.role === "admin") &&
    expense?.status === "approved";

  if (isLoading) return <LoadingSkeleton />;

  if (isError || !expense) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center py-12">
        <IconFileText className="text-muted-foreground mb-4 size-12" />
        <p className="text-muted-foreground mb-4">ไม่พบคำขอเบิกค่าใช้จ่าย</p>
        <Button variant="outline" onClick={() => navigate({ to: "/dashboard" })}>
          กลับหน้าหลัก
        </Button>
      </div>
    );
  }

  return (
    <div className="flex flex-1 flex-col">
      <div className="mx-auto w-full max-w-7xl px-4 py-6 md:px-6">
        {/* Back Button */}
        <button
          type="button"
          onClick={() => navigate({ to: "/dashboard" })}
          className="text-muted-foreground hover:text-foreground mb-6 flex items-center gap-2 transition-colors"
        >
          <IconArrowLeft className="size-5" />
          <span className="font-medium">กลับหน้าหลัก</span>
        </button>

        {/* Split Layout */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          {/* Left Side */}
          <div className="space-y-6 lg:col-span-2">
            <RequestInfoCard expense={expense} />
            <ReceiptCard expense={expense} />
          </div>

          {/* Right Side */}
          <div className="lg:col-span-1">
            <div className="sticky top-24 space-y-6">
              <ActionsCard
                expense={expense}
                canApprove={canApprove}
                canPay={canPay}
              />
              <HistoryCard expense={expense} auditLogs={auditLogs} />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// --- Sub-components ---

function RequestInfoCard({ expense }: { expense: RequestDetail }) {
  return (
    <Card>
      <CardHeader>
        <div className="flex items-start justify-between">
          <div>
            <CardTitle className="text-2xl">{expense.title}</CardTitle>
            <CardDescription className="mt-1">{expense.category}</CardDescription>
          </div>
          {getStatusBadge(expense.status)}
        </div>
      </CardHeader>

      <CardContent className="space-y-6">
        {/* Detail Grid */}
        <div className="grid grid-cols-2 gap-4">
          <DetailItem icon={<IconReceipt className="size-5" />} label="รหัสคำขอ" value={expense.id} />
          <DetailItem icon={<IconCalendar className="size-5" />} label="วันที่เบิก" value={formatDate(expense.request_date)} />
          <DetailItem icon={<IconUser className="size-5" />} label="ผู้ขอเบิก" value={expense.requester.name} />
          <DetailItem icon={<IconBuilding className="size-5" />} label="แผนก" value={expense.department.name} />
          <DetailItem icon={<IconCategory className="size-5" />} label="หมวดหมู่" value={expense.category} />
        </div>

        <Separator />

        {/* Amount Breakdown */}
        <div className="bg-muted/50 rounded-lg p-4">
          <h3 className="mb-3 font-semibold">รายละเอียดจำนวนเงิน</h3>
          <div className="space-y-2">
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">จำนวนเงินฐาน:</span>
              <span className="font-medium">{formatCurrency(expense.amount)}</span>
            </div>
            {expense.vat_included && (
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">VAT (7%):</span>
                <span className="font-medium">{formatCurrency(expense.vat_amount)}</span>
              </div>
            )}
            <Separator />
            <div className="flex justify-between text-lg">
              <span className="font-bold">ยอดรวม:</span>
              <span className="text-primary font-bold">{formatCurrency(expense.total_amount)}</span>
            </div>
          </div>
        </div>

        {/* Approval Info */}
        {expense.status === "approved" && expense.approver && (
          <div className="rounded-lg border border-green-200 bg-green-50 p-4 dark:border-green-900 dark:bg-green-950/30">
            <p className="text-sm">
              <span className="font-medium">อนุมัติโดย:</span> {expense.approver.name}
              {expense.approved_date && <> เมื่อ {formatDate(expense.approved_date)}</>}
            </p>
          </div>
        )}

        {expense.status === "paid" && expense.approver && (
          <div className="rounded-lg border border-green-200 bg-green-50 p-4 dark:border-green-900 dark:bg-green-950/30">
            <p className="text-sm">
              <span className="font-medium">อนุมัติโดย:</span> {expense.approver.name}
              {expense.approved_date && <> เมื่อ {formatDate(expense.approved_date)}</>}
            </p>
            {expense.paid_date && (
              <p className="mt-1 text-sm">
                <span className="font-medium">จ่ายเงินเมื่อ:</span> {formatDate(expense.paid_date)}
                {expense.payment_reference && <> (Ref: {expense.payment_reference})</>}
              </p>
            )}
          </div>
        )}

        {expense.status === "rejected" && expense.rejected_reason && (
          <div className="rounded-lg border border-red-200 bg-red-50 p-4 dark:border-red-900 dark:bg-red-950/30">
            <p className="mb-1 text-sm font-medium text-red-900 dark:text-red-300">เหตุผลที่ปฏิเสธ:</p>
            <p className="text-sm text-red-800 dark:text-red-400">{expense.rejected_reason}</p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

function DetailItem({ icon, label, value }: { icon: ReactNode; label: string; value: string }) {
  return (
    <div className="flex items-center gap-3">
      <div className="bg-primary/10 text-primary rounded-lg p-2">{icon}</div>
      <div>
        <p className="text-muted-foreground text-xs">{label}</p>
        <p className="font-semibold">{value}</p>
      </div>
    </div>
  );
}

function ReceiptCard({ expense }: { expense: RequestDetail }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>หลักฐานใบเสร็จ</CardTitle>
      </CardHeader>
      <CardContent>
        {expense.evidence_url ? (
          <div className="overflow-hidden rounded-lg border">
            <img src={expense.evidence_url} alt="Receipt" className="h-auto w-full" />
          </div>
        ) : (
          <div className="flex flex-col items-center rounded-lg border-2 border-dashed p-12 text-center">
            <IconFileText className="text-muted-foreground mb-2 size-12" />
            <p className="text-muted-foreground">ไม่มีใบเสร็จ</p>
          </div>
        )}

        {expense.payment_slip_url && (
          <div className="mt-4">
            <h4 className="mb-2 text-sm font-semibold">สลิปการจ่ายเงิน</h4>
            <div className="overflow-hidden rounded-lg border">
              <img src={expense.payment_slip_url} alt="Payment slip" className="h-auto w-full" />
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

function ActionsCard({
  expense,
  canApprove,
  canPay,
}: {
  expense: RequestDetail;
  canApprove: boolean;
  canPay: boolean;
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>การดำเนินการ</CardTitle>
      </CardHeader>
      <CardContent>
        {canApprove && <ApproverActions expense={expense} />}
        {canPay && <AccountantActions expense={expense} />}
        {!canApprove && !canPay && <StatusInfo expense={expense} />}
      </CardContent>
    </Card>
  );
}

function ApproverActions({ expense }: { expense: RequestDetail }) {
  const navigate = useNavigate();
  const approveMutation = useApproveRequest();
  const rejectMutation = useRejectRequest();

  const rejectForm = useForm<z.infer<typeof rejectSchema>>({
    resolver: zodResolver(rejectSchema),
    defaultValues: { reason: "" },
  });

  const handleApprove = () => {
    approveMutation.mutate(
      { id: expense.id },
      { onSuccess: () => navigate({ to: "/dashboard" }) },
    );
  };

  const handleReject = (values: z.infer<typeof rejectSchema>) => {
    rejectMutation.mutate(
      { id: expense.id, reason: values.reason },
      { onSuccess: () => navigate({ to: "/dashboard" }) },
    );
  };

  const isProcessing = approveMutation.isPending || rejectMutation.isPending;

  return (
    <div className="space-y-4">
      {/* Approve */}
      <AlertDialog>
        <AlertDialogTrigger asChild>
          <Button className="w-full" disabled={isProcessing}>
            <IconCheck className="mr-2 size-5" />
            อนุมัติคำขอ
          </Button>
        </AlertDialogTrigger>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>ยืนยันการอนุมัติ</AlertDialogTitle>
            <AlertDialogDescription>
              คุณต้องการอนุมัติคำขอเบิก &quot;{expense.title}&quot; จำนวน{" "}
              {formatCurrency(expense.total_amount)} ใช่หรือไม่?
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>ยกเลิก</AlertDialogCancel>
            <AlertDialogAction onClick={handleApprove} disabled={isProcessing}>
              {approveMutation.isPending ? "กำลังดำเนินการ..." : "ยืนยันอนุมัติ"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <div className="relative">
        <div className="absolute inset-0 flex items-center">
          <Separator />
        </div>
        <div className="relative flex justify-center text-xs">
          <span className="bg-card text-muted-foreground px-2">หรือ</span>
        </div>
      </div>

      {/* Reject */}
      <Form {...rejectForm}>
        <form onSubmit={rejectForm.handleSubmit(handleReject)} className="space-y-3">
          <FormField
            control={rejectForm.control}
            name="reason"
            render={({ field }) => (
              <FormItem>
                <FormLabel>เหตุผลในการปฏิเสธ</FormLabel>
                <FormControl>
                  <Textarea
                    rows={4}
                    placeholder="ระบุเหตุผลในการปฏิเสธ..."
                    {...field}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <Button
            type="submit"
            variant="destructive"
            className="w-full"
            disabled={isProcessing}
          >
            <IconX className="mr-2 size-5" />
            {rejectMutation.isPending ? "กำลังดำเนินการ..." : "ปฏิเสธคำขอ"}
          </Button>
        </form>
      </Form>
    </div>
  );
}

function AccountantActions({ expense }: { expense: RequestDetail }) {
  const navigate = useNavigate();
  const payMutation = usePayRequest();
  const [paymentSlip, setPaymentSlip] = useState<File | null>(null);

  const payForm = useForm<z.infer<typeof paySchema>>({
    resolver: zodResolver(paySchema),
    defaultValues: { paymentReference: "" },
  });

  const handlePay = (values: z.infer<typeof paySchema>) => {
    payMutation.mutate(
      {
        id: expense.id,
        paymentReference: values.paymentReference,
        paymentSlip,
      },
      { onSuccess: () => navigate({ to: "/dashboard" }) },
    );
  };

  return (
    <div className="space-y-4">
      <div className="rounded-lg border border-green-200 bg-green-50 p-4 dark:border-green-900 dark:bg-green-950/30">
        <p className="text-sm">คำขอนี้ได้รับการอนุมัติแล้ว พร้อมดำเนินการจ่ายเงิน</p>
      </div>

      <Form {...payForm}>
        <form onSubmit={payForm.handleSubmit(handlePay)} className="space-y-4">
          <FormField
            control={payForm.control}
            name="paymentReference"
            render={({ field }) => (
              <FormItem>
                <FormLabel>เลขอ้างอิงการจ่ายเงิน</FormLabel>
                <FormControl>
                  <Input placeholder="เช่น TRF-20260208-001" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <div className="space-y-2">
            <FormLabel>สลิปการจ่ายเงิน</FormLabel>
            <div className="rounded-lg border-2 border-dashed p-4 text-center">
              <input
                type="file"
                accept="image/*,.pdf"
                onChange={(e) => setPaymentSlip(e.target.files?.[0] ?? null)}
                className="hidden"
                id="payment-slip"
              />
              <label
                htmlFor="payment-slip"
                className="flex cursor-pointer flex-col items-center gap-2"
              >
                <IconUpload className="text-muted-foreground size-8" />
                <span className="text-muted-foreground text-sm">
                  {paymentSlip ? paymentSlip.name : "คลิกเพื่ออัปโหลดสลิป"}
                </span>
              </label>
            </div>
          </div>

          <Button
            type="submit"
            className="w-full"
            disabled={payMutation.isPending}
          >
            <IconCheck className="mr-2 size-5" />
            {payMutation.isPending ? "กำลังดำเนินการ..." : "ยืนยันการจ่ายเงิน"}
          </Button>
        </form>
      </Form>
    </div>
  );
}

function StatusInfo({ expense }: { expense: RequestDetail }) {
  return (
    <div className="py-4 text-center">
      <p className="text-muted-foreground">
        {expense.status === "pending" && "รอการอนุมัติ"}
        {expense.status === "rejected" && "คำขอนี้ถูกปฏิเสธ"}
        {expense.status === "approved" && "รอดำเนินการจ่ายเงิน"}
        {expense.status === "paid" && "ดำเนินการจ่ายเงินแล้ว"}
      </p>
    </div>
  );
}

function HistoryCard({ expense, auditLogs }: { expense: RequestDetail; auditLogs?: Array<AuditLog> }) {
  const actionLabels: Record<string, string> = {
    created: "สร้างคำขอ",
    approved: "อนุมัติ",
    rejected: "ปฏิเสธ",
    paid: "จ่ายเงิน",
  };

  const actionColors: Record<string, string> = {
    created: "bg-blue-600",
    approved: "bg-green-600",
    rejected: "bg-red-600",
    paid: "bg-emerald-600",
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">ประวัติคำขอ</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-3">
          <TimelineItem
            dotClass="bg-blue-600"
            label="สร้างคำขอ"
            actor={expense.requester.name}
            date={expense.created_at}
          />
          {auditLogs?.map((log) => (
            <TimelineItem
              key={log.id}
              dotClass={actionColors[log.action] ?? "bg-gray-600"}
              label={actionLabels[log.action] ?? log.action}
              actor={log.actor.name}
              date={log.created_at}
              comment={log.comment}
            />
          ))}
        </div>
      </CardContent>
    </Card>
  );
}

function TimelineItem({
  dotClass,
  label,
  actor,
  date,
  comment,
}: {
  dotClass: string;
  label: string;
  actor: string;
  date: string;
  comment?: string | null;
}) {
  return (
    <div className="flex gap-3">
      <div className={cn("mt-2 size-2 shrink-0 rounded-full", dotClass)} />
      <div>
        <p className="text-sm font-medium">{label}</p>
        <p className="text-muted-foreground text-xs">
          {actor} &middot; {formatDate(date)}
        </p>
        {comment && <p className="text-muted-foreground mt-1 text-xs italic">{comment}</p>}
      </div>
    </div>
  );
}

function LoadingSkeleton() {
  return (
    <div className="flex flex-1 flex-col">
      <div className="mx-auto w-full max-w-7xl px-4 py-6 md:px-6">
        <Skeleton className="mb-6 h-6 w-40" />
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          <div className="space-y-6 lg:col-span-2">
            <Skeleton className="h-96 w-full rounded-xl" />
            <Skeleton className="h-48 w-full rounded-xl" />
          </div>
          <div>
            <Skeleton className="h-64 w-full rounded-xl" />
          </div>
        </div>
      </div>
    </div>
  );
}
