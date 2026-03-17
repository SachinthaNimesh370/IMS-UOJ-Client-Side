import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Package, ArrowRightLeft, Wrench, AlertTriangle, Plus, Activity, Clock } from 'lucide-react';
import StatsCard from '@/components/common/StatsCard';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import DataTable, { Column } from '@/components/common/DataTable';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import RequestHistoryTimeline from '@/components/requests/RequestHistoryTimeline';
import { useQuery } from '@tanstack/react-query';
import { inventoryApi } from '@/lib/services/inventory.service';
import { maintenanceApi } from '@/lib/services/maintenance.service';
import { requestApi } from '@/lib/services/request.service';
import { useAuth } from '@/contexts/AuthContext';
import { InventoryRequest } from '@/lib/types';
import { format } from 'date-fns';

const LabTODashboard: React.FC = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [selectedRequest, setSelectedRequest] = useState<InventoryRequest | null>(null);

  const { data: inventoryItems = [] } = useQuery({ 
    queryKey: ['inventory', 'my-department'], 
    queryFn: () => inventoryApi.getMyDepartment(),
    enabled: !!user
  });
  
  const { data: maintenanceLogs = [] } = useQuery({ queryKey: ['maintenance'], queryFn: maintenanceApi.getAll });

  const { data: myRequests = [] } = useQuery({
    queryKey: ['requests', 'my'],
    queryFn: () => requestApi.getMyRequests(),
    enabled: !!user
  });

  const getProgressInfo = (status: string) => {
    const steps = [
      { id: 'PENDING_IN_CHARGE', label: 'In-Charge Approval', step: 1 },
      { id: 'PENDING_MA', label: 'MA Approval', step: 2 },
      { id: 'PENDING_HOD', label: 'HOD Approval', step: 3 },
      { id: 'PENDING_ADMIN', label: 'Admin Approval', step: 4 },
      { id: 'PENDING_WELFARE', label: 'Welfare Verification', step: 5 },
      { id: 'COMPLETED', label: 'Request Completed', step: 5 },
      { id: 'REJECTED', label: 'Request Rejected', step: 0 }
    ];

    const current = steps.find(s => s.id === status);
    if (!current) return { label: status, step: 0, total: 5 };
    if (status === 'REJECTED') return { label: 'Rejected', step: 0, total: 5 };
    if (status === 'COMPLETED') return { label: 'Completed', step: 5, total: 5 };
    
    return { label: current.label, step: current.step, total: 5 };
  };

  const maintenanceNeeded = maintenanceLogs.filter(m => m.status === 'PENDING').length;
  const lowStockAlerts = inventoryItems.filter(i => i.quantity <= (i.threshold || 5)).length;

  const inventoryColumns: Column<any>[] = [
    { key: 'name', label: 'Item Name' },
    { key: 'type', label: 'Type', render: (val: string) => <Badge variant="outline">{val}</Badge> },
    { key: 'quantity', label: 'Stock Qty' },
    { 
      key: 'status', 
      label: 'Status', 
      render: (val: string) => (
        <Badge variant={val === 'ACTIVE' ? 'default' : 'destructive'} className={val === 'ACTIVE' ? 'bg-emerald-500 hover:bg-emerald-600' : ''}>
          {val}
        </Badge>
      )
    }
  ];

  const requestColumns: Column<any>[] = [
    { key: 'id', label: 'Req ID', render: (val: number) => <span className="font-mono text-muted-foreground">REQ-{val.toString().padStart(4, '0')}</span> },
    { key: 'itemName', label: 'Item Name' },
    { key: 'quantity', label: 'Qty' },
    { key: 'requestDate', label: 'Date', render: (val: string) => format(new Date(val), 'MMM d, yyyy') },
    { 
      key: 'status', 
      label: 'Progress', 
      render: (val: string) => {
        const info = getProgressInfo(val);
        if (val === 'COMPLETED') return <Badge variant="default" className="bg-emerald-500 hover:bg-emerald-600">Completed</Badge>;
        if (val === 'REJECTED') return <Badge variant="destructive">Rejected</Badge>;
        return (
          <div className="flex flex-col gap-1 min-w-[120px]">
            <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider">Step {info.step}/5</span>
            <span className="text-xs font-medium text-amber-600">{info.label}</span>
            <div className="w-full h-1 bg-muted rounded-full overflow-hidden">
               <div className="h-full bg-amber-500" style={{ width: `${(info.step/5) * 100}%` }} />
            </div>
          </div>
        );
      }
    }
  ];

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-serif font-bold">Lab Operations</h1>
          {user?.department && (
            <p className="text-muted-foreground">{user.department}</p>
          )}
        </div>
        <Button className="btn-primary-gradient" onClick={() => navigate('/lab-to/create-request')}>
          <Plus className="w-4 h-4 mr-2" /> Request New Equipment
        </Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <StatsCard title="Lab Equipment" value={inventoryItems.length} icon={Package} variant="primary" />
        <StatsCard title="Pending Requests" value={myRequests.filter(r => r.status !== 'COMPLETED' && r.status !== 'REJECTED').length} icon={Clock} variant="warning" />
        <StatsCard title="Maintenance Needed" value={maintenanceNeeded} icon={Wrench} variant="destructive" />
        <StatsCard title="Low Stock Alerts" value={lowStockAlerts} icon={AlertTriangle} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <Card className="hover:shadow-lg transition-shadow cursor-pointer" onClick={() => navigate('/lab-to/issue')}>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <ArrowRightLeft className="w-5 h-5 text-primary" />
                  Issue & Return
                </CardTitle>
                <CardDescription>Manage equipment lending to students/staff</CardDescription>
              </CardHeader>
              <CardContent>
                <Button variant="secondary" className="w-full">Go to Issue Counter</Button>
              </CardContent>
            </Card>

            <Card className="hover:shadow-lg transition-shadow cursor-pointer" onClick={() => navigate('/lab-to/maintenance')}>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Wrench className="w-5 h-5 text-destructive" />
                  Maintenance Logs
                </CardTitle>
                <CardDescription>Report repairs and track service status</CardDescription>
              </CardHeader>
              <CardContent>
                <Button variant="secondary" className="w-full">Log Maintenance</Button>
              </CardContent>
            </Card>
          </div>

          <Tabs defaultValue="inventory">
            <TabsList>
              <TabsTrigger value="inventory">Lab Inventory</TabsTrigger>
              <TabsTrigger value="requests">All My Requests</TabsTrigger>
            </TabsList>
            
            <TabsContent value="inventory" className="mt-4">
              <Card>
                <CardContent className="pt-6">
                  <DataTable 
                    data={inventoryItems} 
                    columns={inventoryColumns} 
                    searchPlaceholder="Search lab equipment..."
                    emptyMessage="No equipment found in this lab."
                  />
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="requests" className="mt-4">
              <Card>
                <CardContent className="pt-6">
                  <DataTable 
                    data={myRequests} 
                    columns={requestColumns} 
                    searchPlaceholder="Search requests..."
                    emptyMessage="You haven't submitted any equipment requests yet."
                    onRowClick={(req) => setSelectedRequest(req as InventoryRequest)}
                  />
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        </div>

        <div className="lg:col-span-1">
          <Card>
            <CardHeader>
              <CardTitle className="font-serif">My Recent Requests</CardTitle>
              <CardDescription>Track status of latest submissions</CardDescription>
            </CardHeader>
            <CardContent>
              {myRequests.length > 0 ? (
                <div className="space-y-4">
                  {myRequests.slice(0, 5).map((req) => {
                    const info = getProgressInfo(req.status);
                    const isRejected = req.status === 'REJECTED';
                    const isCompleted = req.status === 'COMPLETED';
                    
                    return (
                      <div key={req.id} onClick={() => setSelectedRequest(req)} className="p-3 rounded-lg border bg-card hover:bg-accent/10 transition-colors cursor-pointer group">
                        <div className="flex justify-between items-start mb-2">
                           <div className="space-y-1">
                              <p className="text-sm font-medium leading-none group-hover:text-primary transition-colors">{req.itemName}</p>
                              <p className="text-[10px] text-muted-foreground uppercase">REQ-{req.id.toString().padStart(4, '0')}</p>
                           </div>
                           {isCompleted && <Badge className="bg-emerald-500">Done</Badge>}
                           {isRejected && <Badge variant="destructive">Rejected</Badge>}
                        </div>
                        
                        {!isCompleted && !isRejected && (
                          <div className="space-y-1">
                            <div className="flex justify-between text-[10px]">
                              <span className="font-semibold text-amber-600 uppercase">{info.label}</span>
                              <span className="text-muted-foreground">{info.step}/5</span>
                            </div>
                            <div className="w-full h-1 bg-muted rounded-full overflow-hidden">
                              <div className="h-full bg-amber-500" style={{ width: `${(info.step/5) * 100}%` }} />
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="text-center py-6 text-muted-foreground text-sm">
                  No requests yet.
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Request Timeline Dialog */}
      <Dialog open={!!selectedRequest} onOpenChange={(open) => !open && setSelectedRequest(null)}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto border-none shadow-2xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 font-serif text-2xl">
              <Activity className="w-6 h-6 text-primary" />
              Request Track Log
            </DialogTitle>
            <DialogDescription className="text-base">
              Detail and history for <span className="font-bold text-foreground">{selectedRequest?.itemName}</span>
            </DialogDescription>
          </DialogHeader>
          
          {selectedRequest && (
            <div className="mt-4 space-y-6">
              <div className="grid grid-cols-2 gap-4 p-4 rounded-xl bg-muted/30 border">
                 <div>
                    <p className="text-xs text-muted-foreground uppercase font-bold tracking-tight">Status</p>
                    <p className="font-medium">{selectedRequest.status.replace(/_/g, ' ')}</p>
                 </div>
                 <div>
                    <p className="text-xs text-muted-foreground uppercase font-bold tracking-tight">Quantity</p>
                    <p className="font-medium">{selectedRequest.quantity}</p>
                 </div>
                 <div>
                    <p className="text-xs text-muted-foreground uppercase font-bold tracking-tight">Item Type</p>
                    <p className="font-medium uppercase">{selectedRequest.itemType}</p>
                 </div>
                 <div>
                    <p className="text-xs text-muted-foreground uppercase font-bold tracking-tight">Date Submited</p>
                    <p className="font-medium">{format(new Date(selectedRequest.requestDate || Date.now()), 'PPP')}</p>
                 </div>
              </div>

              <div className="space-y-4">
                <h4 className="font-bold text-lg flex items-center gap-2">
                  <Clock className="w-4 h-4" />
                  Approval Journey
                </h4>
                <RequestHistoryTimeline 
                  history={selectedRequest.history || []} 
                  currentStatus={selectedRequest.status}
                />
              </div>
            </div>
          )}
          
          <div className="flex justify-end pt-4 border-t mt-6">
            <Button onClick={() => setSelectedRequest(null)} className="btn-primary-gradient">Close Tracker</Button>
          </div>
        </DialogContent>
      </Dialog>
    </motion.div>
  );
};
export default LabTODashboard;