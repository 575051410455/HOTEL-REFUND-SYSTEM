import { useState } from "react"
import { createFileRoute, useNavigate } from "@tanstack/react-router"
import { useMutation } from "@tanstack/react-query"
import { Controller, useForm, useWatch } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { z } from "zod"
import { toast } from "sonner"
import { format } from "date-fns" // Import เพิ่ม
import {
  IconArrowLeft,
  IconCalculator,
  IconCalendar,
  IconUpload,
  IconX,
} from "@tabler/icons-react"

import { cn } from "@/lib/utils" // Import เพิ่ม
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Checkbox } from "@/components/ui/checkbox"
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover" // Import เพิ่ม
import { Calendar } from "@/components/ui/calendar" // Import เพิ่ม

import {
  Field,
  FieldError,
  FieldLabel,
} from "@/components/ui/field"

export const Route = createFileRoute("/_authenticated/request/new")({
  component: RequestFormPage,
})

// --- Constants & Helpers ---
const CATEGORIES = ["Travel", "Food", "Equipment", "Office Supplies", "Other"] as const
const VAT_RATE = 0.07

function formatCurrency(amount: number) {
  return new Intl.NumberFormat("th-TH", {
    style: "currency",
    currency: "THB",
    minimumFractionDigits: 2,
  }).format(amount)
}

// --- Zod Schema ---
const requestFormSchema = z.object({
  title: z.string().min(1, "Expense title is required"),
  // แก้ไข: เปลี่ยนจาก string เป็น date object
  requestDate: z.date({ message: "Please select a date" }),
  category: z.string().min(1, "Please select a category"),
  amount: z
    .number({ message: "Amount must be a number" })
    .min(0.01, "Amount must be greater than 0"),
  vatIncluded: z.boolean(),
  description: z.string().optional(),
  evidence: z
    .custom<File>((v) => v instanceof File, { message: "Receipt image is required" })
    .refine((file) => file.size <= 10 * 1024 * 1024, "File size must be less than 10MB")
    .nullable(),
})

type RequestFormValues = z.infer<typeof requestFormSchema>

function RequestFormPage() {
  const navigate = useNavigate()
  const [previewUrl, setPreviewUrl] = useState<string | null>(null)

  // 1. Setup Form
  const form = useForm<RequestFormValues>({
    resolver: zodResolver(requestFormSchema),
    defaultValues: {
      title: "",
      category: "",
      amount: 0,
      vatIncluded: false,
      description: "",
      evidence: null,
    },
  })

  // 2. Real-time Calculation
  const watchedAmount = useWatch({ control: form.control, name: "amount" }) || 0
  const watchedVatIncluded = useWatch({ control: form.control, name: "vatIncluded" })

  const vatAmount = watchedVatIncluded ? watchedAmount * VAT_RATE : 0
  const totalAmount = watchedAmount + vatAmount

  // 3. File Handling Logic
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) {
      if (file.size > 10 * 1024 * 1024) {
        toast.error("File size must be less than 10MB")
        return
      }
      form.setValue("evidence", file, { shouldValidate: true })
      setPreviewUrl(URL.createObjectURL(file))
    }
  }

  const removeFile = () => {
    form.setValue("evidence", null, { shouldValidate: true })
    if (previewUrl) {
      URL.revokeObjectURL(previewUrl)
      setPreviewUrl(null)
    }
  }

  // 4. API Mutation
  const submitMutation = useMutation({
    mutationFn: async (values: RequestFormValues) => {
      const formData = new FormData()
      formData.append("title", values.title)
      formData.append("category", values.category)
      // แปลง Date object กลับเป็น String เพื่อส่ง API (YYYY-MM-DD)
      formData.append("request_date", format(values.requestDate, "yyyy-MM-dd"))
      formData.append("amount", values.amount.toString())
      formData.append("vat_included", String(values.vatIncluded))
      if (values.description) formData.append("description", values.description)
      if (values.evidence) formData.append("evidence", values.evidence)

      const token = localStorage.getItem("accessToken")
      const res = await fetch("/api/requests", {
        method: "POST",
        headers: {
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: formData,
      })

      if (!res.ok) {
        const err = await res.json().catch(() => ({ message: "Submit failed" }))
        throw new Error(err.message || "Submit failed")
      }
      return res.json()
    },
    onSuccess: () => {
      toast.success("Expense request submitted successfully!")
      navigate({ to: "/dashboard" })
    },
    onError: (err: Error) => {
      toast.error(err.message)
    },
  })

  const onSubmit = (values: RequestFormValues) => {
    submitMutation.mutate(values)
  }

  return (
    <div className="flex flex-1 flex-col">
      <div className="mx-auto w-full max-w-3xl px-4 py-6 md:px-6">
        <button
          type="button"
          onClick={() => navigate({ to: "/dashboard" })}
          className="text-muted-foreground hover:text-foreground mb-6 flex items-center gap-2 transition-colors"
        >
          <IconArrowLeft className="size-5" />
          <span className="font-medium">Back to Dashboard</span>
        </button>

        <Card>
          <CardHeader className=" rounded-t-lg">
            <CardTitle className="text-2xl">New Expense Request</CardTitle>
            <CardDescription>
              Fill in the details of your expense claim
            </CardDescription>
          </CardHeader>

          <CardContent className="pt-6">
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
              
              <Field>
                <FieldLabel htmlFor="title">Expense Title</FieldLabel>
                <Input
                  id="title"
                  placeholder="e.g., Client meeting - Bangkok"
                  {...form.register("title")}
                />
                <FieldError>{form.formState.errors.title?.message}</FieldError>
              </Field>

              <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
                
                {/* --- Date Picker Section (Modified) --- */}
                <Field>
                  <FieldLabel>Expense Date</FieldLabel>
                  <Controller
                    control={form.control}
                    name="requestDate"
                    render={({ field }) => {
                      // field.value is Date at runtime but starts undefined before user picks
                      const value = field.value as Date | undefined
                      return (
                      <Popover>
                        <PopoverTrigger asChild>
                          <Button
                            variant={"outline"}
                            className={cn(
                              "w-full pl-3 text-left font-normal",
                              !value && "text-muted-foreground"
                            )}
                          >
                            {value ? (
                              format(value, "PPP")
                            ) : (
                              <span>Pick a date</span>
                            )}
                            <IconCalendar className="ml-auto size-4 opacity-50" />
                          </Button>
                        </PopoverTrigger>
                        <PopoverContent className="w-auto p-0" align="start">
                          <Calendar
                            mode="single"
                            selected={value}
                            onSelect={field.onChange}
                            disabled={(date) =>
                              date > new Date() || date < new Date("1900-01-01")
                            }
                            initialFocus
                          />
                        </PopoverContent>
                      </Popover>
                    )}}
                  />
                  <FieldError>{form.formState.errors.requestDate?.message}</FieldError>
                </Field>

                <Field>
                  <FieldLabel htmlFor="category">Category</FieldLabel>
                  <Controller
                    control={form.control}
                    name="category"
                    render={({ field }) => (
                      <Select onValueChange={field.onChange} defaultValue={field.value}>
                        <SelectTrigger id="category">
                          <SelectValue placeholder="Select category" />
                        </SelectTrigger>
                        <SelectContent>
                          {CATEGORIES.map((cat) => (
                            <SelectItem key={cat} value={cat}>
                              {cat}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    )}
                  />
                  <FieldError>{form.formState.errors.category?.message}</FieldError>
                </Field>
              </div>

              {/* ... (ส่วน Amount, VAT, Description, File Upload เหมือนเดิม) ... */}
              <Field>
                <FieldLabel htmlFor="amount">Amount (THB)</FieldLabel>
                <Input
                  id="amount"
                  type="number"
                  min="0"
                  step="0.01"
                  placeholder="0.00"
                  {...form.register("amount", { valueAsNumber: true })}
                />
                <FieldError>{form.formState.errors.amount?.message}</FieldError>
              </Field>

              <div className="rounded-lg border bg-blue-50 p-4 dark:bg-blue-950/30">
                <div className="flex items-start gap-3">
                  <Controller
                    control={form.control}
                    name="vatIncluded"
                    render={({ field }) => (
                      <Checkbox
                        id="vat"
                        checked={field.value}
                        onCheckedChange={field.onChange}
                        className="mt-1"
                      />
                    )}
                  />
                  <div className="flex-1">
                    <Label htmlFor="vat" className="cursor-pointer font-medium">
                      Include VAT (7%)
                    </Label>
                    <p className="text-muted-foreground mt-1 text-sm">
                      Check this if VAT should be added to the amount
                    </p>
                  </div>
                  <IconCalculator className="text-primary size-5" />
                </div>

                {watchedAmount > 0 && watchedVatIncluded && (
                  <div className="mt-4 space-y-2 border-t pt-4">
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">Base Amount:</span>
                      <span className="font-medium">{formatCurrency(watchedAmount)}</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">VAT (7%):</span>
                      <span className="font-medium">{formatCurrency(vatAmount)}</span>
                    </div>
                    <div className="flex justify-between border-t pt-2 text-base">
                      <span className="font-semibold">Total Amount:</span>
                      <span className="text-primary font-bold">
                        {formatCurrency(totalAmount)}
                      </span>
                    </div>
                  </div>
                )}
              </div>

              <Field>
                <FieldLabel htmlFor="description">Description</FieldLabel>
                <Textarea
                  id="description"
                  rows={4}
                  placeholder="Add any additional details about this expense..."
                  {...form.register("description")}
                />
              </Field>

              <Field>
                <FieldLabel>Receipt Image</FieldLabel>
                {!previewUrl ? (
                  <label
                    htmlFor="evidence-upload"
                    className="border-muted-foreground/25 hover:border-primary/50 hover:bg-muted/50 flex cursor-pointer flex-col items-center gap-2 rounded-lg border-2 border-dashed p-8 transition-colors"
                  >
                    <IconUpload className="text-muted-foreground size-8" />
                    <span className="text-muted-foreground text-sm font-medium">
                      Click to upload receipt image
                    </span>
                    <span className="text-muted-foreground text-xs">
                      JPEG, PNG, WEBP (max 10MB)
                    </span>
                    <input
                      id="evidence-upload"
                      type="file"
                      accept="image/*"
                      onChange={handleFileChange}
                      className="hidden"
                    />
                  </label>
                ) : (
                  <div className="relative rounded-lg border p-4">
                    <button
                      type="button"
                      onClick={removeFile}
                      className="bg-destructive text-destructive-foreground absolute -right-2 -top-2 rounded-full p-1"
                    >
                      <IconX className="size-4" />
                    </button>
                    <img
                      src={previewUrl}
                      alt="Receipt preview"
                      className="mx-auto max-h-48 rounded object-contain"
                    />
                    <p className="text-muted-foreground mt-2 text-center text-sm">
                      Receipt Attached
                    </p>
                  </div>
                )}
                <FieldError>{form.formState.errors.evidence?.message}</FieldError>
              </Field>

              <div className="flex gap-4 border-t pt-6">
                <Button
                  type="button"
                  variant="outline"
                  className="flex-1"
                  onClick={() => navigate({ to: "/dashboard" })}
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  className="flex-1"
                  disabled={submitMutation.isPending}
                >
                  {submitMutation.isPending ? "Submitting..." : "Submit Request"}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}