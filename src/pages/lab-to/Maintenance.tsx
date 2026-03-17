import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Wrench, AlertTriangle, CheckCircle, Clock } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter
} from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast';
import { format } from 'date-fns';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { maintenanceApi } from '@/lib/services/maintenance.service';
import { inventoryApi } from '@/lib/services/inventory.service';
import { useAuth } from '@/contexts/AuthContext';

const LabTOMaintenance: React.FC = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [selectedItemId, setSelectedItemId] = useState('');
  const [description, setDescription] = useState('');

  // Fetch data
  const { data: logs = [], isLoading: loadingLogs } = useQuery({
    queryKey: ['maintenance'],
    queryFn: maintenanceApi.getAll
  });

  const { data: inventoryItems = [] } = useQuery({ 
    queryKey: ['inventory', 'my-department'], 
    queryFn: () => inventoryApi.getMyDepartment(),
    enabled: !!user
  });

  // Submit Mutation
  const requestMutation = useMutation({
    mutationFn: (data: any) => maintenanceApi.request(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['maintenance'] });
      setIsDialogOpen(false);
      toast({
        title: "Maintenance Logged",
        description: "The issue has been recorded and scheduled for review.",
        className: "bg-blue-50 border-blue-200"
      });
      setSelectedItemId('');
      setDescription('');
    },
    onError: () => {
      toast({ title: "Error", description: "Failed to log maintenance.", variant: "destructive" });
    }
  });

  // Complete Mutation
  const completeMutation = useMutation({
    mutationFn: (id: number) => maintenanceApi.complete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['maintenance'] });
      toast({ title: "Marked as Completed", className: "bg-green-50" });
    }
  });

  const handleLogMaintenance = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedItemId) {
      toast({ title: 'Validation Error', description: 'Please select an item', variant: 'destructive' });
      return;
    }
    requestMutation.mutate({
      inventoryItemId: parseInt(selectedItemId),
      description: description
    });
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'completed': return 'bg-green-100 text-green-700';
      case 'in_progress': return 'bg-yellow-100 text-yellow-700';
      case 'scheduled': return 'bg-blue-100 text-blue-700';
      default: return 'bg-slate-100 text-slate-700';
    }
  };

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-serif font-bold">Maintenance Logs</h1>
          <p className="text-muted-foreground">Track equipment repairs and service history</p>
        </div>

        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogTrigger asChild>
            <Button className="btn-destructive-gradient bg-destructive text-white hover:bg-destructive/90">
              <AlertTriangle className="w-4 h-4 mr-2" />
              Report Issue
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Log Maintenance Issue</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleLogMaintenance} className="space-y-4 py-4">
              <div className="space-y-2">
                <Label>Select Equipment</Label>
                <Select value={selectedItemId} onValueChange={setSelectedItemId}>
                  <SelectTrigger>
                    <SelectValue placeholder="Search equipment..." />
                  </SelectTrigger>
                  <SelectContent>
                    {inventoryItems.map(item => (
                      <SelectItem key={item.id} value={item.id.toString()}>{item.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Issue Type</Label>
                <Select defaultValue="corrective">
                  <SelectTrigger>
                     <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="corrective">Breakdown / Repair</SelectItem>
                    <SelectItem value="preventive">Scheduled Service</SelectItem>
                    <SelectItem value="calibration">Calibration</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Description of Issue</Label>
                <Textarea placeholder="Describe the problem..." required value={description} onChange={e => setDescription(e.target.value)} />
              </div>
              <DialogFooter>
                <Button variant="outline" type="button" onClick={() => setIsDialogOpen(false)}>Cancel</Button>
                <Button type="submit" disabled={requestMutation.isPending}>
                  {requestMutation.isPending ? "Submitting..." : "Submit Log"}
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <div className="grid gap-4">
        {loadingLogs ? (
          <div className="py-10 text-center text-muted-foreground">Loading maintenance records...</div>
        ) : logs.length === 0 ? (
          <div className="py-10 text-center text-muted-foreground">No maintenance records found.</div>
        ) : (
          logs.map(log => (
             <Card key={log.id}>
             <CardHeader className="pb-2">
               <div className="flex justify-between items-start">
                  <div>
                    <CardTitle className="text-lg">Item #{log.inventoryItemId}</CardTitle>
                    <CardDescription>Reported by UID: {log.requestedById}</CardDescription>
                  </div>
                  <Badge variant="outline" className={getStatusColor(log.status)}>
                    {log.status.replace('_', ' ').toUpperCase()}
                  </Badge>
               </div>
             </CardHeader>
             <CardContent>
                <p className="text-sm mb-4">{log.description}</p>
                <div className="flex items-center gap-4 text-xs text-muted-foreground">
                  <span className="flex items-center gap-1">
                    <Clock className="w-3 h-3" /> Logged: {log.startDate ? format(new Date(log.startDate), 'MMM d, yyyy') : 'Recently'}
                  </span>
                </div>

                {log.status === 'APPROVED' && (
                   <Button 
                     size="sm" 
                     variant="outline" 
                     className="mt-4 w-full sm:w-auto"
                     onClick={() => completeMutation.mutate(log.id)}
                     disabled={completeMutation.isPending}
                   >
                     <CheckCircle className="w-4 h-4 mr-2 text-green-600" />
                     {completeMutation.isPending ? "Marking..." : "Mark as Completed"}
                   </Button>
                )}
             </CardContent>
           </Card>
        )))}
      </div>
    </motion.div>
  );
};

export default LabTOMaintenance;