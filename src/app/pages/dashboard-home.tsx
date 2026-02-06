import { useState, useMemo } from 'react';
import { useNavigate } from 'react-router';
import { useAuth } from '../contexts/auth-context';
import { MOCK_REFUND_REQUESTS, RefundRequest, RefundStatus, ExpenseCategory } from '../data/mock-data';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Badge } from '../components/ui/badge';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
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
  DollarSign, 
  Clock, 
  CheckCircle, 
  Plus,
  Filter,
  Calendar,
  Search
} from 'lucide-react';
import { format } from 'date-fns';
import { th } from 'date-fns/locale';

export default function DashboardHome() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');

  // Filter requests based on user role
  const userRequests = useMemo(() => {
    return MOCK_REFUND_REQUESTS;
  }, []);

  // Apply filters
  const filteredRequests = useMemo(() => {
    return userRequests.filter((req) => {
      // Search filter
      if (searchQuery) {
        const query = searchQuery.toLowerCase();
        const matchesSearch =
          req.id.toLowerCase().includes(query) ||
          req.title.toLowerCase().includes(query) ||
          req.requesterName.toLowerCase().includes(query);
        if (!matchesSearch) return false;
      }

      // Status filter
      if (statusFilter !== 'all' && req.status !== statusFilter) {
        return false;
      }

      // Category filter
      if (categoryFilter !== 'all' && req.category !== categoryFilter) {
        return false;
      }

      // Date range filter
      if (dateFrom && req.requestDate < dateFrom) {
        return false;
      }
      if (dateTo && req.requestDate > dateTo) {
        return false;
      }

      return true;
    });
  }, [userRequests, searchQuery, statusFilter, categoryFilter, dateFrom, dateTo]);

  // Calculate stats
  const stats = useMemo(() => {
    const currentMonth = new Date().getMonth();
    const currentYear = new Date().getFullYear();

    const totalRequested = userRequests.reduce((sum, req) => sum + req.totalAmount, 0);
    const pendingCount = userRequests.filter((req) => req.status === 'pending').length;
    
    const paidThisMonth = userRequests
      .filter((req) => {
        if (!req.paidDate) return false;
        const paidDate = new Date(req.paidDate);
        return paidDate.getMonth() === currentMonth && paidDate.getFullYear() === currentYear;
      })
      .reduce((sum, req) => sum + req.totalAmount, 0);

    return {
      totalRequested,
      pendingCount,
      paidThisMonth,
    };
  }, [userRequests]);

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
          <h2 className="text-2xl font-bold text-gray-900">แดชบอร์ด</h2>
          <p className="text-gray-600 mt-1">ภาพรวมคำขอเบิกเงินทั้งหมด</p>
        </div>
        {(user?.role === 'user' || user?.role === 'admin') && (
          <Button 
            onClick={() => navigate('/dashboard/my-requests')}
            className="bg-blue-600 hover:bg-blue-700 gap-2"
          >
            <Plus className="w-4 h-4" />
            สร้างคำขอใหม่
          </Button>
        )}
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-gray-600">
              ยอดรวมทั้งหมด
            </CardTitle>
            <DollarSign className="h-4 w-4 text-gray-400" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-gray-900">
              {formatCurrency(stats.totalRequested)}
            </div>
            <p className="text-xs text-gray-500 mt-1">
              จากคำขอทั้งหมด {userRequests.length} รายการ
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-gray-600">
              รอดำเนินการ
            </CardTitle>
            <Clock className="h-4 w-4 text-yellow-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-yellow-600">
              {stats.pendingCount} รายการ
            </div>
            <p className="text-xs text-gray-500 mt-1">
              รอการอนุมัติหรือตรวจสอบ
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-gray-600">
              จ่ายเงินเดือนนี้
            </CardTitle>
            <CheckCircle className="h-4 w-4 text-green-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600">
              {formatCurrency(stats.paidThisMonth)}
            </div>
            <p className="text-xs text-gray-500 mt-1">
              ประจำเดือนกุมภาพันธ์ 2026
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Filters */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Filter className="w-5 h-5" />
            ค้นหาและกรองข้อมูล
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
            <div className="space-y-2">
              <Label htmlFor="search">ค้นหา</Label>
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                <Input
                  id="search"
                  placeholder="ID, ชื่อ, รายละเอียด..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-10"
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="status">สถานะ</Label>
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger id="status">
                  <SelectValue placeholder="ทั้งหมด" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">ทั้งหมด</SelectItem>
                  <SelectItem value="pending">รอดำเนินการ</SelectItem>
                  <SelectItem value="approved">อนุมัติแล้ว</SelectItem>
                  <SelectItem value="paid">จ่ายเงินแล้ว</SelectItem>
                  <SelectItem value="rejected">ไม่อนุมัติ</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="category">ประเภท</Label>
              <Select value={categoryFilter} onValueChange={setCategoryFilter}>
                <SelectTrigger id="category">
                  <SelectValue placeholder="ทั้งหมด" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">ทั้งหมด</SelectItem>
                  <SelectItem value="Travel">เดินทาง</SelectItem>
                  <SelectItem value="Food">อาหาร</SelectItem>
                  <SelectItem value="Equipment">อุปกรณ์</SelectItem>
                  <SelectItem value="Office Supplies">เครื่องเขียน</SelectItem>
                  <SelectItem value="Other">อื่นๆ</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="dateFrom">วันที่เริ่มต้น</Label>
              <div className="relative">
                <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400 pointer-events-none" />
                <Input
                  id="dateFrom"
                  type="date"
                  value={dateFrom}
                  onChange={(e) => setDateFrom(e.target.value)}
                  className="pl-10"
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="dateTo">วันที่สิ้นสุด</Label>
              <div className="relative">
                <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400 pointer-events-none" />
                <Input
                  id="dateTo"
                  type="date"
                  value={dateTo}
                  onChange={(e) => setDateTo(e.target.value)}
                  className="pl-10"
                />
              </div>
            </div>
          </div>

          {(searchQuery || statusFilter !== 'all' || categoryFilter !== 'all' || dateFrom || dateTo) && (
            <div className="mt-4 flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  setSearchQuery('');
                  setStatusFilter('all');
                  setCategoryFilter('all');
                  setDateFrom('');
                  setDateTo('');
                }}
              >
                ล้างตัวกรอง
              </Button>
              <span className="text-sm text-gray-600">
                แสดง {filteredRequests.length} จาก {userRequests.length} รายการ
              </span>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Data Table */}
      <Card>
        <CardHeader>
          <CardTitle>รายการคำขอเบิกเงิน</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="rounded-md border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-[120px]">รหัส</TableHead>
                  <TableHead>วันที่</TableHead>
                  <TableHead>ผู้ขอเบิก</TableHead>
                  <TableHead>แผนก</TableHead>
                  <TableHead>รายละเอียด</TableHead>
                  <TableHead>ประเภท</TableHead>
                  <TableHead className="text-right">จำนวนเงิน</TableHead>
                  <TableHead>สถานะ</TableHead>
                  <TableHead className="text-right">การดำเนินการ</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredRequests.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={9} className="text-center py-8 text-gray-500">
                      ไม่พบข้อมูล
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredRequests.map((request) => (
                    <TableRow key={request.id}>
                      <TableCell className="font-medium">{request.id}</TableCell>
                      <TableCell>{formatDate(request.requestDate)}</TableCell>
                      <TableCell>{request.requesterName}</TableCell>
                      <TableCell>{request.department}</TableCell>
                      <TableCell className="max-w-[200px] truncate" title={request.title}>
                        {request.title}
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline">{request.category}</Badge>
                      </TableCell>
                      <TableCell className="text-right font-medium">
                        {formatCurrency(request.totalAmount)}
                      </TableCell>
                      <TableCell>{getStatusBadge(request.status)}</TableCell>
                      <TableCell className="text-right">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => {
                            // Navigate based on user role and status
                            if (user?.role === 'approver' && request.status === 'pending') {
                              navigate('/dashboard/approvals');
                            } else if (user?.role === 'accountant' && request.status === 'approved') {
                              navigate('/dashboard/payments');
                            } else {
                              navigate('/dashboard/my-requests');
                            }
                          }}
                        >
                          ดูรายละเอียด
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
    </div>
  );
}
