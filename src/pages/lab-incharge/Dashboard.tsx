import React from 'react';
import { motion } from 'framer-motion';
import { Package, Wrench, AlertTriangle, Clock } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/contexts/AuthContext';
import StatsCard from '@/components/common/StatsCard';
import ActivityFeed from '@/components/common/ActivityFeed';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { useQuery } from '@tanstack/react-query';
import { inventoryApi } from '@/lib/services/inventory.service';
import { requestApi } from '@/lib/services/request.service';
import { maintenanceApi } from '@/lib/services/maintenance.service';

const LabInchargeDashboard: React.FC = () => {
  const { user } = useAuth();
  const { data: inventoryItems = [] } = useQuery({ 
    queryKey: ['inventory', 'my-department'], 
    queryFn: () => inventoryApi.getMyDepartment(),
    enabled: !!user
  });
  const { data: pendingRequests = [] } = useQuery({ 
    queryKey: ['requests', 'PENDING_IN_CHARGE'], 
    queryFn: () => requestApi.getPendingInCharge() 
  });
  const { data: maintenanceLogs = [] } = useQuery({ queryKey: ['maintenance'], queryFn: maintenanceApi.getAll });

  const lowStockAlerts = inventoryItems.filter(i => i.quantity <= i.threshold).length;
  const inMaintenance = maintenanceLogs.filter(m => m.status === 'PENDING' || m.status === 'IN_SERVICE').length;

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-serif font-bold">Lab In-Charge Dashboard</h1>
          {user?.department && (
            <p className="text-muted-foreground">{user.department}</p>
          )}
        </div>
        <Button onClick={() => window.location.href='/lab-incharge/requests'} variant="outline" className="gap-2">
          <Clock className="h-4 w-4" />
          View Pending Approvals
        </Button>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatsCard title="Lab Equipment" value={inventoryItems.filter(i => i.departmentId === user?.departmentId).length} icon={Package} variant="primary" />
        <div onClick={() => window.location.href='/lab-incharge/requests'} className="cursor-pointer">
          <StatsCard title="Pending Approvals" value={pendingRequests.length} icon={Clock} variant="warning" />
        </div>
        <StatsCard title="In Maintenance" value={inMaintenance} icon={Wrench} variant="destructive" />
        <StatsCard title="Low Stock Alerts" value={lowStockAlerts} icon={AlertTriangle} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card className="col-span-1">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <div>
              <CardTitle className="font-serif">Action Required</CardTitle>
              <CardDescription>Inventory requests awaiting your technical review</CardDescription>
            </div>
            <Button variant="ghost" size="sm" onClick={() => window.location.href='/lab-incharge/requests'} className="text-primary hover:text-primary/80">
              View All
            </Button>
          </CardHeader>
          <CardContent>
            {pendingRequests.length > 0 ? (
              <div className="space-y-4">
                {pendingRequests.slice(0, 5).map((req) => (
                  <div key={req.id} className="flex items-center justify-between p-3 rounded-lg border bg-card hover:bg-accent/10 transition-colors">
                    <div className="space-y-1">
                      <p className="text-sm font-medium leading-none">{req.itemName}</p>
                      <p className="text-xs text-muted-foreground uppercase tracking-wider">{req.itemType} • Qty: {req.quantity}</p>
                    </div>
                    <Button size="sm" variant="outline" onClick={() => window.location.href='/lab-incharge/requests'}>Review</Button>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-8 text-muted-foreground text-sm">
                No pending requests.
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="col-span-1">
          <CardHeader>
             <CardTitle className="font-serif">Recent Activity</CardTitle>
          </CardHeader>
          <CardContent>
             <div className="text-center py-8 text-muted-foreground text-sm">No recent activity</div>
          </CardContent>
        </Card>
      </div>
    </motion.div>
  );
};

export default LabInchargeDashboard;
