import { useState, useMemo } from 'react';
import { useAuth } from '../contexts/auth-context';
import { MOCK_REFUND_REQUESTS, RefundRequest } from '../data/mock-data';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Badge } from '../components/ui/badge';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { Separator } from '../components/ui/separator';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../components/ui/tabs';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '../components/ui/table';
import { 
  Upload, 
  X, 
  FileText, 
  CheckCircle, 
  Calendar, 
  User,
  Image as ImageIcon,
  Receipt
} from 'lucide-react';
import { format } from 'date-fns';
import { th } from 'date-fns/locale';
import { toast } from 'sonner';

export default function Payments() {
  const { user } = useAuth();
  const [selectedRequest, setSelectedRequest] = useState<RefundRequest | null>(null);
  const [paymentSlip, setPaymentSlip] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string>('');

  // Filter approved requests (ready for payment)
  const approvedRequests = useMemo(() => {
    return MOCK_REFUND_REQUESTS.filter((req) => req.status === 'approved');
  }, []);

  // Filter paid requests
  const paidRequests = useMemo(() => {
    return MOCK_REFUND_REQUESTS.filter((req) => req.status === 'paid');
  }, []);

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('th-TH', {
      style: 'currency',
      currency: 'THB',
    }).format(amount);
  };

  const formatDate = (dateString: string) => {
    try {
      return format(new Date(dateString), 'd MMMM yyyy', { locale: th });
    } catch {
      return dateString;
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setPaymentSlip(file);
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
      setPaymentSlip(file);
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

  const handleConfirmPayment = () => {
    if (!selectedRequest) return;

    if (!paymentSlip) {
      toast.error('กรุณาอัพโหลดหลักฐานการโอนเงิน');
      return;
    }

    toast.success('บันทึกการจ่ายเงินสำเร็จ', {
      description: `คำขอ ${selectedRequest.id} จ่ายเงินเรียบร้อยแล้ว`,
    });

    setSelectedRequest(null);
    setPaymentSlip(null);
    setPreviewUrl('');
  };

  const RequestList = ({ requests, title }: { requests: RefundRequest[]; title: string }) => (
    <Card className="lg:col-span-1">
      <CardHeader>
        <CardTitle className="text-base">{title}</CardTitle>
      </CardHeader>
      <CardContent className="p-0">
        {requests.length === 0 ? (
          <div className="p-8 text-center">
            <CheckCircle className="w-12 h-12 mx-auto text-gray-400 mb-2" />
            <p className="text-gray-500 text-sm">ไม่มีรายการ</p>
          </div>
        ) : (
          <div className="divide-y max-h-[600px] overflow-y-auto">
            {requests.map((request) => (
              <button
                key={request.id}
                onClick={() => setSelectedRequest(request)}
                className={`w-full text-left p-4 hover:bg-gray-50 transition-colors ${
                  selectedRequest?.id === request.id ? 'bg-blue-50 border-l-4 border-l-blue-600' : ''
                }`}
              >
                <div className="flex justify-between items-start mb-2">
                  <span className="font-medium text-sm">{request.id}</span>
                  <Badge variant="outline" className="text-xs">{request.category}</Badge>
                </div>
                <p className="text-sm text-gray-900 font-medium mb-1 line-clamp-2">
                  {request.title}
                </p>
                <div className="flex justify-between items-center text-xs text-gray-500 mb-2">
                  <span>{request.requesterName}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-xs text-gray-500">{request.department}</span>
                  <span className="font-medium text-sm text-blue-600">
                    {formatCurrency(request.totalAmount)}
                  </span>
                </div>
              </button>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div>
        <h2 className="text-2xl font-bold text-gray-900">การจ่ายเงิน</h2>
        <p className="text-gray-600 mt-1">
          จัดการการโอนเงินและบันทึกหลักฐานการจ่ายเงิน
        </p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">รอจ่ายเงิน</p>
                <p className="text-2xl font-bold text-orange-600 mt-1">
                  {approvedRequests.length} รายการ
                </p>
              </div>
              <div className="w-12 h-12 bg-orange-100 rounded-full flex items-center justify-center">
                <Receipt className="w-6 h-6 text-orange-600" />
              </div>
            </div>
            <p className="text-xs text-gray-500 mt-2">
              ยอดรวม {formatCurrency(approvedRequests.reduce((sum, r) => sum + r.totalAmount, 0))}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">จ่ายเงินแล้ว</p>
                <p className="text-2xl font-bold text-green-600 mt-1">
                  {paidRequests.length} รายการ
                </p>
              </div>
              <div className="w-12 h-12 bg-green-100 rounded-full flex items-center justify-center">
                <CheckCircle className="w-6 h-6 text-green-600" />
              </div>
            </div>
            <p className="text-xs text-gray-500 mt-2">
              ยอดรวม {formatCurrency(paidRequests.reduce((sum, r) => sum + r.totalAmount, 0))}
            </p>
          </CardContent>
        </Card>
      </div>

      <Tabs defaultValue="pending" className="space-y-4">
        <TabsList>
          <TabsTrigger value="pending">
            รอจ่ายเงิน ({approvedRequests.length})
          </TabsTrigger>
          <TabsTrigger value="completed">
            จ่ายแล้ว ({paidRequests.length})
          </TabsTrigger>
        </TabsList>

        <TabsContent value="pending" className="space-y-4">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <RequestList requests={approvedRequests} title="รายการรอจ่ายเงิน" />

            {/* Right Side - Payment Processing */}
            <Card className="lg:col-span-2">
              {!selectedRequest ? (
                <CardContent className="p-12 text-center">
                  <FileText className="w-16 h-16 mx-auto text-gray-400 mb-4" />
                  <p className="text-gray-500">เลือกคำขอจากรายการด้านซ้ายเพื่อดำเนินการจ่ายเงิน</p>
                </CardContent>
              ) : selectedRequest.status !== 'approved' ? (
                <CardContent className="p-12 text-center">
                  <CheckCircle className="w-16 h-16 mx-auto text-green-500 mb-4" />
                  <p className="text-gray-900 font-medium">รายการนี้จ่ายเงินแล้ว</p>
                  <p className="text-sm text-gray-500 mt-1">
                    จ่ายเงินเมื่อ {selectedRequest.paidDate ? formatDate(selectedRequest.paidDate) : '-'}
                  </p>
                </CardContent>
              ) : (
                <>
                  <CardHeader>
                    <div className="flex items-center justify-between">
                      <CardTitle>ดำเนินการจ่ายเงิน</CardTitle>
                      <Badge className="bg-blue-100 text-blue-800">อนุมัติแล้ว</Badge>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-6">
                    {/* Request Info */}
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <Label className="text-gray-500 text-xs">รหัสคำขอ</Label>
                        <p className="font-medium text-lg">{selectedRequest.id}</p>
                      </div>
                      <div>
                        <Label className="text-gray-500 text-xs">วันที่อนุมัติ</Label>
                        <p className="font-medium flex items-center gap-1">
                          <Calendar className="w-4 h-4 text-gray-400" />
                          {selectedRequest.approvedDate ? formatDate(selectedRequest.approvedDate) : '-'}
                        </p>
                      </div>
                    </div>

                    <Separator />

                    {/* Payee Info */}
                    <div>
                      <Label className="text-gray-500 text-xs mb-2 block">ข้อมูลผู้รับเงิน</Label>
                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <Label className="text-gray-500 text-xs">ชื่อ-นามสกุล</Label>
                          <p className="font-medium flex items-center gap-1">
                            <User className="w-4 h-4 text-gray-400" />
                            {selectedRequest.requesterName}
                          </p>
                        </div>
                        <div>
                          <Label className="text-gray-500 text-xs">แผนก</Label>
                          <p className="font-medium">{selectedRequest.department}</p>
                        </div>
                      </div>
                    </div>

                    <Separator />

                    {/* Expense Details */}
                    <div>
                      <Label className="text-gray-500 text-xs">รายละเอียด</Label>
                      <p className="font-medium mt-1">{selectedRequest.title}</p>
                    </div>

                    {/* Amount */}
                    <div className="bg-gradient-to-br from-blue-50 to-blue-100 rounded-lg p-6 space-y-2 border border-blue-200">
                      <div className="flex justify-between text-sm">
                        <span className="text-gray-700">จำนวนเงินต้น:</span>
                        <span className="font-medium">{formatCurrency(selectedRequest.amount)}</span>
                      </div>
                      {selectedRequest.vatIncluded && (
                        <div className="flex justify-between text-sm">
                          <span className="text-gray-700">VAT 7%:</span>
                          <span className="font-medium text-blue-700">
                            +{formatCurrency(selectedRequest.vatAmount)}
                          </span>
                        </div>
                      )}
                      <Separator className="bg-blue-200" />
                      <div className="flex justify-between pt-2">
                        <span className="font-semibold text-gray-900">จำนวนเงินที่ต้องโอน:</span>
                        <span className="font-bold text-2xl text-blue-700">
                          {formatCurrency(selectedRequest.totalAmount)}
                        </span>
                      </div>
                    </div>

                    {/* Approver Info */}
                    <div className="bg-gray-50 rounded-lg p-4">
                      <Label className="text-gray-500 text-xs">ผู้อนุมัติ</Label>
                      <p className="font-medium mt-1">{selectedRequest.approverName}</p>
                    </div>

                    <Separator />

                    {/* Payment Slip Upload */}
                    <div className="space-y-3">
                      <Label className="text-base font-semibold">อัพโหลดหลักฐานการโอนเงิน *</Label>
                      
                      {!paymentSlip ? (
                        <div
                          onDrop={handleDrop}
                          onDragOver={handleDragOver}
                          className="border-2 border-dashed border-gray-300 rounded-lg p-8 text-center hover:border-blue-400 transition-colors cursor-pointer bg-gray-50"
                        >
                          <input
                            type="file"
                            id="payment-slip-upload"
                            className="hidden"
                            accept="image/*"
                            onChange={handleFileUpload}
                          />
                          <label htmlFor="payment-slip-upload" className="cursor-pointer">
                            <Upload className="w-12 h-12 mx-auto text-gray-400 mb-3" />
                            <p className="text-sm font-medium text-gray-900 mb-1">
                              คลิกเพื่ออัพโหลดสลิปการโอนเงิน
                            </p>
                            <p className="text-xs text-gray-500">
                              รองรับไฟล์รูปภาพ PNG, JPG
                            </p>
                          </label>
                        </div>
                      ) : (
                        <div className="border-2 border-green-200 bg-green-50 rounded-lg p-4">
                          <div className="flex items-start gap-4">
                            {previewUrl && (
                              <img
                                src={previewUrl}
                                alt="Payment slip preview"
                                className="w-32 h-32 object-cover rounded-lg border-2 border-green-300"
                              />
                            )}
                            <div className="flex-1">
                              <div className="flex items-start justify-between">
                                <div>
                                  <p className="font-medium text-sm text-green-900">{paymentSlip.name}</p>
                                  <p className="text-xs text-green-700 mt-1">
                                    {(paymentSlip.size / 1024).toFixed(2)} KB
                                  </p>
                                  <Badge className="mt-2 bg-green-600">
                                    <CheckCircle className="w-3 h-3 mr-1" />
                                    พร้อมบันทึก
                                  </Badge>
                                </div>
                                <Button
                                  type="button"
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => {
                                    setPaymentSlip(null);
                                    setPreviewUrl('');
                                  }}
                                >
                                  <X className="w-4 h-4" />
                                </Button>
                              </div>
                            </div>
                          </div>
                        </div>
                      )}
                    </div>

                    <Separator />

                    {/* Action Button */}
                    <Button
                      onClick={handleConfirmPayment}
                      className="w-full bg-green-600 hover:bg-green-700 gap-2"
                      size="lg"
                      disabled={!paymentSlip}
                    >
                      <CheckCircle className="w-5 h-5" />
                      ยืนยันการจ่ายเงิน
                    </Button>

                    <p className="text-xs text-gray-500 text-center">
                      การยืนยันจะเปลี่ยนสถานะเป็น "จ่ายเงินแล้ว" และแจ้งเตือนผู้ขอเบิก
                    </p>
                  </CardContent>
                </>
              )}
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="completed" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>รายการจ่ายเงินแล้ว</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="rounded-md border">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>รหัส</TableHead>
                      <TableHead>วันที่จ่ายเงิน</TableHead>
                      <TableHead>ผู้รับเงิน</TableHead>
                      <TableHead>แผนก</TableHead>
                      <TableHead>รายละเอียด</TableHead>
                      <TableHead className="text-right">จำนวนเงิน</TableHead>
                      <TableHead>ผู้อนุมัติ</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {paidRequests.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={7} className="text-center py-12 text-gray-500">
                          ยังไม่มีรายการจ่ายเงิน
                        </TableCell>
                      </TableRow>
                    ) : (
                      paidRequests.map((request) => (
                        <TableRow key={request.id}>
                          <TableCell className="font-medium">{request.id}</TableCell>
                          <TableCell>
                            {request.paidDate ? formatDate(request.paidDate) : '-'}
                          </TableCell>
                          <TableCell>{request.requesterName}</TableCell>
                          <TableCell>{request.department}</TableCell>
                          <TableCell className="max-w-[200px] truncate">
                            {request.title}
                          </TableCell>
                          <TableCell className="text-right font-medium text-green-600">
                            {formatCurrency(request.totalAmount)}
                          </TableCell>
                          <TableCell className="text-sm text-gray-600">
                            {request.approverName}
                          </TableCell>
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
