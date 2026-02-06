import { AuditLog } from '../data/mock-data';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import { Badge } from './ui/badge';
import { 
  FileText, 
  CheckCircle, 
  XCircle, 
  DollarSign,
  Clock
} from 'lucide-react';
import { format } from 'date-fns';
import { th } from 'date-fns/locale';

interface AuditLogViewerProps {
  logs: AuditLog[];
  requestId?: string;
}

export default function AuditLogViewer({ logs, requestId }: AuditLogViewerProps) {
  const getActionIcon = (action: AuditLog['action']) => {
    switch (action) {
      case 'created':
        return <FileText className="w-5 h-5 text-blue-600" />;
      case 'approved':
        return <CheckCircle className="w-5 h-5 text-green-600" />;
      case 'rejected':
        return <XCircle className="w-5 h-5 text-red-600" />;
      case 'paid':
        return <DollarSign className="w-5 h-5 text-purple-600" />;
    }
  };

  const getActionLabel = (action: AuditLog['action']) => {
    switch (action) {
      case 'created':
        return 'สร้างคำขอ';
      case 'approved':
        return 'อนุมัติ';
      case 'rejected':
        return 'ไม่อนุมัติ';
      case 'paid':
        return 'จ่ายเงิน';
    }
  };

  const getActionBadgeColor = (action: AuditLog['action']) => {
    switch (action) {
      case 'created':
        return 'bg-blue-100 text-blue-800';
      case 'approved':
        return 'bg-green-100 text-green-800';
      case 'rejected':
        return 'bg-red-100 text-red-800';
      case 'paid':
        return 'bg-purple-100 text-purple-800';
    }
  };

  const formatTimestamp = (timestamp: string) => {
    try {
      return format(new Date(timestamp), 'd MMM yyyy HH:mm น.', { locale: th });
    } catch {
      return timestamp;
    }
  };

  if (logs.length === 0) {
    return (
      <Card>
        <CardContent className="p-8 text-center">
          <Clock className="w-12 h-12 mx-auto text-gray-400 mb-2" />
          <p className="text-gray-500">ยังไม่มีประวัติการดำเนินการ</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Clock className="w-5 h-5" />
          ประวัติการดำเนินการ
          {requestId && <span className="text-sm font-normal text-gray-500">({requestId})</span>}
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {logs.map((log, index) => (
            <div key={log.id} className="relative">
              {/* Timeline connector */}
              {index !== logs.length - 1 && (
                <div className="absolute left-[19px] top-10 bottom-0 w-px bg-gray-200" />
              )}
              
              <div className="flex gap-4">
                {/* Icon */}
                <div className="relative z-10 flex-shrink-0 w-10 h-10 rounded-full bg-white border-2 border-gray-200 flex items-center justify-center">
                  {getActionIcon(log.action)}
                </div>

                {/* Content */}
                <div className="flex-1 pb-6">
                  <div className="flex items-start justify-between mb-1">
                    <div className="flex items-center gap-2">
                      <Badge className={getActionBadgeColor(log.action)}>
                        {getActionLabel(log.action)}
                      </Badge>
                      <span className="font-medium text-gray-900">{log.actorName}</span>
                    </div>
                    <span className="text-xs text-gray-500">
                      {formatTimestamp(log.timestamp)}
                    </span>
                  </div>
                  
                  {log.comment && (
                    <p className="text-sm text-gray-600 mt-2 bg-gray-50 p-3 rounded-lg">
                      {log.comment}
                    </p>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
