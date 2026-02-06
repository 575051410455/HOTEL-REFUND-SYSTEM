import { useState, useMemo } from 'react';
import { useAuth } from '../contexts/auth-context';
import { MOCK_REFUND_REQUESTS, RefundRequest } from '../data/mock-data';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Badge } from '../components/ui/badge';
import { Button } from '../components/ui/button';
import { Textarea } from '../components/ui/textarea';
import { Label } from '../components/ui/label';
import { Separator } from '../components/ui/separator';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '../components/ui/table';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '../components/ui/alert-dialog';
import { CheckCircle, XCircle, FileText, Image as ImageIcon, Calendar, User } from 'lucide-react';
import { format } from 'date-fns';
import { th } from 'date-fns/locale';
import { toast } from 'sonner';

export default function Approvals() {
  const { user } = useAuth();
  const [selectedRequest, setSelectedRequest] = useState<RefundRequest | null>(null);
  const [rejectReason, setRejectReason] = useState('');
  const [showRejectDialog, setShowRejectDialog] = useState(false);

  // Filter pending requests
  const pendingRequests = useMemo(() => {
    return MOCK_REFUND_REQUESTS.filter((req) => req.status === 'pending');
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

  const handleApprove = () => {
    if (!selectedRequest) return;

    toast.success('อนุมัติคำขอสำเร็จ', {
      description: `คำขอ ${selectedRequest.id} ได้รับการอนุมัติแล้ว`,
    });

    setSelectedRequest(null);
  };

  const handleReject = () => {
    if (!selectedRequest || !rejectReason.trim()) {
      toast.error('กรุณาระบุเหตุผลที่ไม่อนุมัติ');
      return;
    }

    toast.success('ไม่อนุมัติคำขอ', {
      description: `คำขอ ${selectedRequest.id} ถูกปฏิเสธแล้ว`,
    });

    setSelectedRequest(null);
    setRejectReason('');
    setShowRejectDialog(false);
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div>
        <h2 className="text-2xl font-bold text-gray-900">รอการอนุมัติ</h2>
        <p className="text-gray-600 mt-1">
          คำขอที่รอการพิจารณาจากคุณ ({pendingRequests.length} รายการ)
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Side - Request List */}
        <Card className="lg:col-span-1">
          <CardHeader>
            <CardTitle className="text-base">รายการรอพิจารณา</CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            {pendingRequests.length === 0 ? (
              <div className="p-8 text-center">
                <CheckCircle className="w-12 h-12 mx-auto text-gray-400 mb-2" />
                <p className="text-gray-500">ไม่มีรายการรอพิจารณา</p>
              </div>
            ) : (
              <div className="divide-y">
                {pendingRequests.map((request) => (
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
                    <div className="flex justify-between items-center text-xs text-gray-500">
                      <span>{request.requesterName}</span>
                      <span className="font-medium text-blue-600">
                        {formatCurrency(request.totalAmount)}
                      </span>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Right Side - Request Details & Actions */}
        <Card className="lg:col-span-2">
          {!selectedRequest ? (
            <CardContent className="p-12 text-center">
              <FileText className="w-16 h-16 mx-auto text-gray-400 mb-4" />
              <p className="text-gray-500">เลือกคำขอจากรายการด้านซ้ายเพื่อดูรายละเอียด</p>
            </CardContent>
          ) : (
            <>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle>รายละเอียดคำขอ</CardTitle>
                  <Badge className="bg-yellow-100 text-yellow-800">รอพิจารณา</Badge>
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
                    <Label className="text-gray-500 text-xs">วันที่ยื่นคำขอ</Label>
                    <p className="font-medium flex items-center gap-1">
                      <Calendar className="w-4 h-4 text-gray-400" />
                      {formatDate(selectedRequest.requestDate)}
                    </p>
                  </div>
                </div>

                <Separator />

                {/* Requester Info */}
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label className="text-gray-500 text-xs">ผู้ขอเบิก</Label>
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

                <Separator />

                {/* Expense Details */}
                <div>
                  <Label className="text-gray-500 text-xs">รายละเอียดค่าใช้จ่าย</Label>
                  <p className="font-medium mt-1">{selectedRequest.title}</p>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label className="text-gray-500 text-xs">ประเภท</Label>
                    <div className="mt-1">
                      <Badge variant="outline">{selectedRequest.category}</Badge>
                    </div>
                  </div>
                  <div>
                    <Label className="text-gray-500 text-xs">รวม VAT</Label>
                    <p className="font-medium mt-1">
                      {selectedRequest.vatIncluded ? 'ใช่ (7%)' : 'ไม่รวม'}
                    </p>
                  </div>
                </div>

                <Separator />

                {/* Amount Breakdown */}
                <div className="bg-gray-50 rounded-lg p-4 space-y-2">
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-600">จำนวนเงินต้น:</span>
                    <span className="font-medium">{formatCurrency(selectedRequest.amount)}</span>
                  </div>
                  {selectedRequest.vatIncluded && (
                    <div className="flex justify-between text-sm">
                      <span className="text-gray-600">VAT 7%:</span>
                      <span className="font-medium text-blue-600">
                        +{formatCurrency(selectedRequest.vatAmount)}
                      </span>
                    </div>
                  )}
                  <Separator />
                  <div className="flex justify-between pt-1">
                    <span className="font-medium">ยอดรวมทั้งสิ้น:</span>
                    <span className="font-bold text-xl text-blue-600">
                      {formatCurrency(selectedRequest.totalAmount)}
                    </span>
                  </div>
                </div>

                {/* Receipt Preview */}
                {selectedRequest.evidenceUrl && (
                  <div>
                    <Label className="text-gray-500 text-xs mb-2 block">หลักฐานการจ่ายเงิน</Label>
                    <div className="border border-gray-200 rounded-lg p-4 bg-gray-50">
                      <div className="flex items-center gap-3">
                        <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center">
                          <ImageIcon className="w-6 h-6 text-blue-600" />
                        </div>
                        <div>
                          <p className="font-medium text-sm">{selectedRequest.evidenceUrl}</p>
                          <p className="text-xs text-gray-500">คลิกเพื่อดูรูปภาพ</p>
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                <Separator />

                {/* Action Panel */}
                <div className="space-y-3 pt-2">
                  <Label className="text-base font-semibold">การดำเนินการ</Label>
                  
                  <div className="grid grid-cols-2 gap-3">
                    <Button
                      onClick={handleApprove}
                      className="bg-green-600 hover:bg-green-700 gap-2"
                      size="lg"
                    >
                      <CheckCircle className="w-5 h-5" />
                      อนุมัติ
                    </Button>
                    <Button
                      onClick={() => setShowRejectDialog(true)}
                      variant="destructive"
                      className="gap-2"
                      size="lg"
                    >
                      <XCircle className="w-5 h-5" />
                      ไม่อนุมัติ
                    </Button>
                  </div>

                  <p className="text-xs text-gray-500 text-center">
                    การอนุมัติจะส่งต่อไปยังเจ้าหน้าที่บัญชีเพื่อดำเนินการจ่ายเงิน
                  </p>
                </div>
              </CardContent>
            </>
          )}
        </Card>
      </div>

      {/* Reject Dialog */}
      <AlertDialog open={showRejectDialog} onOpenChange={setShowRejectDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>ระบุเหตุผลที่ไม่อนุมัติ</AlertDialogTitle>
            <AlertDialogDescription>
              กรุณาระบุเหตุผลเพื่อให้ผู้ขอเบิกทราบและสามารถแก้ไขได้
            </AlertDialogDescription>
          </AlertDialogHeader>
          <div className="py-4">
            <Textarea
              placeholder="เช่น ไม่สอดคล้องกับนโยบายบริษัท, หลักฐานไม่ชัดเจน, เกินงบประมาณที่กำหนด..."
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
              rows={4}
              className="resize-none"
            />
          </div>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={() => setRejectReason('')}>ยกเลิก</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleReject}
              className="bg-red-600 hover:bg-red-700"
            >
              ยืนยันไม่อนุมัติ
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
