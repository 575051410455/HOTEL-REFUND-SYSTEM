import { useState, useMemo } from 'react';
import { useAuth } from '../contexts/auth-context';
import { MOCK_REFUND_REQUESTS, RefundRequest, RefundStatus, ExpenseCategory, getAuditLogsForRequest } from '../data/mock-data';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Badge } from '../components/ui/badge';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { Textarea } from '../components/ui/textarea';
import { Switch } from '../components/ui/switch';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '../components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../components/ui/select';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '../components/ui/table';
import { 
  Plus, 
  Upload, 
  X, 
  FileText,
  Calendar as CalendarIcon,
  Eye
} from 'lucide-react';
import { format } from 'date-fns';
import { th } from 'date-fns/locale';
import { toast } from 'sonner';
import AuditLogViewer from '../components/audit-log-viewer';
import { Separator } from '../components/ui/separator';

export default function MyRequests() {
  const { user } = useAuth();
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [selectedRequest, setSelectedRequest] = useState<RefundRequest | null>(null);

  // Form state
  const [title, setTitle] = useState('');
  const [requestDate, setRequestDate] = useState(format(new Date(), 'yyyy-MM-dd'));
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState<ExpenseCategory>('Travel');
  const [vatIncluded, setVatIncluded] = useState(true);
  const [uploadedFile, setUploadedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string>('');

  // Get user's requests
  const userRequests = useMemo(() => {
    return MOCK_REFUND_REQUESTS.filter(
      (req) => req.requesterId === user?.id
    );
  }, [user]);

  // Calculate VAT
  const calculateVAT = (baseAmount: number, includeVAT: boolean) => {
    if (!includeVAT) return { vatAmount: 0, totalAmount: baseAmount };
    
    const vatAmount = Math.round(baseAmount * 0.07);
    const totalAmount = baseAmount + vatAmount;
    
    return { vatAmount, totalAmount };
  };

  const amountNum = parseFloat(amount) || 0;
  const { vatAmount, totalAmount } = calculateVAT(amountNum, vatIncluded);

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setUploadedFile(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setPreviewUrl(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    const file = e.dataTransfer.files[0];
    if (file && file.type.startsWith('image/')) {
      setUploadedFile(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setPreviewUrl(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
  };

  const resetForm = () => {
    setTitle('');
    setRequestDate(format(new Date(), 'yyyy-MM-dd'));
    setAmount('');
    setCategory('Travel');
    setVatIncluded(true);
    setUploadedFile(null);
    setPreviewUrl('');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!title || !amount || !uploadedFile) {
      toast.error('กรุณากรอกข้อมูลให้ครบถ้วน');
      return;
    }

    // In a real app, this would send data to backend
    toast.success('สร้างคำขอเบิกเงินสำเร็จ', {
      description: `รหัสคำขอ: REQ-2026-${String(MOCK_REFUND_REQUESTS.length + 1).padStart(3, '0')}`,
    });

    resetForm();
    setIsDialogOpen(false);
  };

  const getStatusBadge = (status: RefundStatus) => {
    const variants: Record<RefundStatus, { variant: "default" | "secondary" | "destructive" | "outline"; label: string; className?: string }> = {
      pending: { variant: 'secondary', label: 'รอดำเนินการ', className: 'bg-yellow-100 text-yellow-800 hover:bg-yellow-100' },
      approved: { variant: 'default', label: 'อนุมัติแล้ว', className: 'bg-blue-100 text-blue-800 hover:bg-blue-100' },
      paid: { variant: 'default', label: 'จ่ายเงินแล้ว', className: 'bg-green-100 text-green-800 hover:bg-green-100' },
      rejected: { variant: 'destructive', label: 'ไม่อนุมัติ', className: 'bg-red-100 text-red-800 hover:bg-red-100' },
    };

    const config = variants[status];
    return (
      <Badge variant={config.variant} className={config.className}>
        {config.label}
      </Badge>
    );
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('th-TH', {
      style: 'currency',
      currency: 'THB',
    }).format(amount);
  };

  const formatDate = (dateString: string) => {
    try {
      return format(new Date(dateString), 'd MMM yyyy', { locale: th });
    } catch {
      return dateString;
    }
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">คำขอของฉัน</h2>
          <p className="text-gray-600 mt-1">จัดการคำขอเบิกเงินของคุณ</p>
        </div>
        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogTrigger asChild>
            <Button className="bg-blue-600 hover:bg-blue-700 gap-2">
              <Plus className="w-4 h-4" />
              สร้างคำขอใหม่
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>สร้างคำขอเบิกเงินใหม่</DialogTitle>
              <DialogDescription>
                กรอกรายละเอียดและแนบหลักฐานการจ่ายเงิน
              </DialogDescription>
            </DialogHeader>

            <form onSubmit={handleSubmit} className="space-y-6 mt-4">
              {/* Title */}
              <div className="space-y-2">
                <Label htmlFor="title">หัวข้อ / รายละเอียดค่าใช้จ่าย *</Label>
                <Input
                  id="title"
                  placeholder="เช่น ค่าเดินทางพบลูกค้า, ค่าอาหาร, ซื้ออุปกรณ์..."
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  required
                />
              </div>

              {/* Date and Category */}
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="date">วันที่ *</Label>
                  <div className="relative">
                    <CalendarIcon className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400 pointer-events-none" />
                    <Input
                      id="date"
                      type="date"
                      value={requestDate}
                      onChange={(e) => setRequestDate(e.target.value)}
                      className="pl-10"
                      required
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="category">ประเภทค่าใช้จ่าย *</Label>
                  <Select value={category} onValueChange={(val) => setCategory(val as ExpenseCategory)}>
                    <SelectTrigger id="category">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Travel">เดินทาง</SelectItem>
                      <SelectItem value="Food">อาหาร</SelectItem>
                      <SelectItem value="Equipment">อุปกรณ์</SelectItem>
                      <SelectItem value="Office Supplies">เครื่องเขียน</SelectItem>
                      <SelectItem value="Other">อื่นๆ</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              {/* Amount */}
              <div className="space-y-2">
                <Label htmlFor="amount">จำนวนเงิน (บาท) *</Label>
                <Input
                  id="amount"
                  type="number"
                  min="0"
                  step="0.01"
                  placeholder="0.00"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  required
                />
              </div>

              {/* VAT Toggle */}
              <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                <div className="space-y-0.5">
                  <Label htmlFor="vat" className="text-base">
                    รวม VAT 7%
                  </Label>
                  <p className="text-sm text-gray-500">
                    เปิดใช้งานเพื่อคำนวณภาษีมูลค่าเพิ่มอัตโนมัติ
                  </p>
                </div>
                <Switch
                  id="vat"
                  checked={vatIncluded}
                  onCheckedChange={setVatIncluded}
                />
              </div>

              {/* Calculation Summary */}
              {amountNum > 0 && (
                <div className="p-4 bg-blue-50 rounded-lg space-y-2 border border-blue-100">
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-600">จำนวนเงินต้น:</span>
                    <span className="font-medium">{formatCurrency(amountNum)}</span>
                  </div>
                  {vatIncluded && (
                    <div className="flex justify-between text-sm">
                      <span className="text-gray-600">VAT 7%:</span>
                      <span className="font-medium text-blue-600">
                        +{formatCurrency(vatAmount)}
                      </span>
                    </div>
                  )}
                  <div className="flex justify-between pt-2 border-t border-blue-200">
                    <span className="font-medium">ยอดรวมทั้งสิ้น:</span>
                    <span className="font-bold text-lg text-blue-600">
                      {formatCurrency(totalAmount)}
                    </span>
                  </div>
                </div>
              )}

              {/* File Upload */}
              <div className="space-y-2">
                <Label>อัพโหลดหลักฐานการจ่ายเงิน *</Label>
                {!uploadedFile ? (
                  <div
                    onDrop={handleDrop}
                    onDragOver={handleDragOver}
                    className="border-2 border-dashed border-gray-300 rounded-lg p-8 text-center hover:border-blue-400 transition-colors cursor-pointer"
                  >
                    <input
                      type="file"
                      id="file-upload"
                      className="hidden"
                      accept="image/*"
                      onChange={handleFileUpload}
                    />
                    <label htmlFor="file-upload" className="cursor-pointer">
                      <Upload className="w-12 h-12 mx-auto text-gray-400 mb-4" />
                      <p className="text-sm font-medium text-gray-900 mb-1">
                        คลิกเพื่ออัพโหลดหรือลากไฟล์มาวาง
                      </p>
                      <p className="text-xs text-gray-500">
                        รองรับไฟล์รูปภาพ PNG, JPG (ขนาดไม่เกิน 10MB)
                      </p>
                    </label>
                  </div>
                ) : (
                  <div className="border border-gray-200 rounded-lg p-4">
                    <div className="flex items-start gap-4">
                      {previewUrl && (
                        <img
                          src={previewUrl}
                          alt="Preview"
                          className="w-24 h-24 object-cover rounded-lg"
                        />
                      )}
                      <div className="flex-1">
                        <p className="font-medium text-sm">{uploadedFile.name}</p>
                        <p className="text-xs text-gray-500 mt-1">
                          {(uploadedFile.size / 1024).toFixed(2)} KB
                        </p>
                      </div>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => {
                          setUploadedFile(null);
                          setPreviewUrl('');
                        }}
                      >
                        <X className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>
                )}
              </div>

              {/* Submit Buttons */}
              <div className="flex justify-end gap-3 pt-4 border-t">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    resetForm();
                    setIsDialogOpen(false);
                  }}
                >
                  ยกเลิก
                </Button>
                <Button type="submit" className="bg-blue-600 hover:bg-blue-700">
                  ส่งคำขอ
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {/* Requests Table */}
      <Card>
        <CardHeader>
          <CardTitle>รายการคำขอทั้งหมด ({userRequests.length})</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="rounded-md border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>รหัส</TableHead>
                  <TableHead>วันที่</TableHead>
                  <TableHead>รายละเอียด</TableHead>
                  <TableHead>ประเภท</TableHead>
                  <TableHead className="text-right">จำนวนเงิน</TableHead>
                  <TableHead>สถานะ</TableHead>
                  <TableHead>ผู้อนุมัติ</TableHead>
                  <TableHead className="text-right">การดำเนินการ</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {userRequests.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={8} className="text-center py-12">
                      <FileText className="w-12 h-12 mx-auto text-gray-400 mb-2" />
                      <p className="text-gray-500">ยังไม่มีคำขอเบิกเงิน</p>
                      <p className="text-sm text-gray-400 mt-1">
                        คลิก "สร้างคำขอใหม่" เพื่อเริ่มต้น
                      </p>
                    </TableCell>
                  </TableRow>
                ) : (
                  userRequests.map((request) => (
                    <TableRow key={request.id}>
                      <TableCell className="font-medium">{request.id}</TableCell>
                      <TableCell>{formatDate(request.requestDate)}</TableCell>
                      <TableCell className="max-w-[250px] truncate" title={request.title}>
                        {request.title}
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline">{request.category}</Badge>
                      </TableCell>
                      <TableCell className="text-right font-medium">
                        {formatCurrency(request.totalAmount)}
                      </TableCell>
                      <TableCell>{getStatusBadge(request.status)}</TableCell>
                      <TableCell className="text-sm text-gray-600">
                        {request.approverName || '-'}
                      </TableCell>
                      <TableCell className="text-right">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setSelectedRequest(request)}
                        >
                          <Eye className="w-4 h-4 mr-1" />
                          ดู
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      {/* Detail Dialog */}
      <Dialog open={!!selectedRequest} onOpenChange={() => setSelectedRequest(null)}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>รายละเอียดคำขอ {selectedRequest?.id}</DialogTitle>
            <DialogDescription>
              ข้อมูลรายละเอียดและสถานะของคำขอเบิกเงิน
            </DialogDescription>
          </DialogHeader>
          {selectedRequest && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label className="text-gray-500">วันที่ขอเบิก</Label>
                  <p className="font-medium">{formatDate(selectedRequest.requestDate)}</p>
                </div>
                <div>
                  <Label className="text-gray-500">สถานะ</Label>
                  <div className="mt-1">{getStatusBadge(selectedRequest.status)}</div>
                </div>
              </div>

              <div>
                <Label className="text-gray-500">รายละเอียด</Label>
                <p className="font-medium">{selectedRequest.title}</p>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label className="text-gray-500">ประเภท</Label>
                  <p className="font-medium">{selectedRequest.category}</p>
                </div>
                <div>
                  <Label className="text-gray-500">แผนก</Label>
                  <p className="font-medium">{selectedRequest.department}</p>
                </div>
              </div>

              <div className="p-4 bg-gray-50 rounded-lg space-y-2">
                <div className="flex justify-between text-sm">
                  <span>จำนวนเงินต้น:</span>
                  <span className="font-medium">{formatCurrency(selectedRequest.amount)}</span>
                </div>
                {selectedRequest.vatIncluded && (
                  <div className="flex justify-between text-sm">
                    <span>VAT 7%:</span>
                    <span className="font-medium">+{formatCurrency(selectedRequest.vatAmount)}</span>
                  </div>
                )}
                <div className="flex justify-between pt-2 border-t">
                  <span className="font-medium">ยอดรวมทั้งสิ้น:</span>
                  <span className="font-bold text-lg">{formatCurrency(selectedRequest.totalAmount)}</span>
                </div>
              </div>

              {selectedRequest.approverName && (
                <div>
                  <Label className="text-gray-500">ผู้อนุมัติ</Label>
                  <p className="font-medium">{selectedRequest.approverName}</p>
                  {selectedRequest.approvedDate && (
                    <p className="text-sm text-gray-500">
                      วันที่อนุมัติ: {formatDate(selectedRequest.approvedDate)}
                    </p>
                  )}
                </div>
              )}

              {selectedRequest.status === 'rejected' && selectedRequest.rejectedReason && (
                <div className="p-4 bg-red-50 border border-red-200 rounded-lg">
                  <Label className="text-red-800">เหตุผลที่ไม่อนุมัติ</Label>
                  <p className="text-sm text-red-600 mt-1">{selectedRequest.rejectedReason}</p>
                </div>
              )}

              {selectedRequest.status === 'paid' && selectedRequest.paidDate && (
                <div className="p-4 bg-green-50 border border-green-200 rounded-lg">
                  <Label className="text-green-800">ข้อมูลการจ่ายเงิน</Label>
                  <p className="text-sm text-green-600 mt-1">
                    จ่ายเงินเรียบร้อยแล้ว วันที่ {formatDate(selectedRequest.paidDate)}
                  </p>
                </div>
              )}

              <Separator />

              {/* Audit Log */}
              <AuditLogViewer 
                logs={getAuditLogsForRequest(selectedRequest.id)}
                requestId={selectedRequest.id}
              />
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}