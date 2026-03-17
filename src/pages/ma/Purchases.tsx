import React from 'react';
import { motion } from 'framer-motion';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { ShoppingCart, FileText, ExternalLink, Loader2 } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { requestApi } from '@/lib/services/request.service';
import { useToast } from '@/hooks/use-toast';

const MAPurchases: React.FC = () => {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  // Fetch approved requests (Ready for Purchase)
  const { data: approvedRequests = [], isLoading } = useQuery({
    queryKey: ['requests', 'APPROVED'],
    queryFn: () => requestApi.getByStatus('APPROVED')
  });

  const purchaseMutation = useMutation({
    mutationFn: (id: number) => requestApi.purchase(id, { purchaseDetails: 'PO Generated via System' }), // Hardcoded for demo
    onSuccess: (_, id) => {
      queryClient.invalidateQueries({ queryKey: ['requests', 'APPROVED'] });
      toast({
        title: "PO Generated",
        description: `Purchase Order for Request #${id} has been generated and marked as PURCHASED.`,
        className: "bg-green-50 border-green-200"
      });
    },
    onError: () => {
      toast({ title: 'Error', description: 'Failed to generate PO', variant: 'destructive' });
    }
  });

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-serif font-bold">Procurement</h1>
          <p className="text-muted-foreground">Manage purchase orders for approved requests</p>
        </div>
        <Button variant="outline" onClick={() => navigate('/ma/stock-in')}>
           Go to Stock-In
        </Button>
      </div>

      <div className="grid gap-6">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <ShoppingCart className="w-5 h-5 text-primary" />
              Pending Purchase Orders
            </CardTitle>
            <CardDescription>
              These requests have been approved by the HOD and require a Purchase Order.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {isLoading ? (
                <div className="flex justify-center py-10"><Loader2 className="h-8 w-8 text-primary animate-spin" /></div>
              ) : approvedRequests.length === 0 ? (
                <div className="text-center py-10 border-2 border-dashed rounded-xl text-muted-foreground">
                   No pending requests to purchase.
                </div>
              ) : (
                approvedRequests.map(req => (
                  <div
                    key={req.id}
                    className="flex flex-col md:flex-row md:items-center justify-between p-4 border rounded-lg hover:bg-muted/30 transition-colors gap-4"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-3">
                         <span className="font-bold text-lg">REQ-{req.id.toString().padStart(4, '0')}</span>
                         <Badge variant="outline" className="bg-green-50 text-green-700 border-green-200">
                           {req.status}
                         </Badge>
                      </div>
                      <p className="text-sm text-muted-foreground">
                        Requested by UID: <span className="font-medium text-foreground">{req.requestedById}</span> (Dept {req.departmentId})
                      </p>
                      <div className="flex flex-wrap gap-2 mt-2">
                           <Badge variant="secondary">
                             {req.itemName} (Qty: {req.quantity})
                           </Badge>
                      </div>
                    </div>

                    <div className="flex items-center gap-4 md:border-l md:pl-4">
                       <Button 
                          className="btn-primary-gradient whitespace-nowrap"
                          onClick={() => purchaseMutation.mutate(req.id)}
                          disabled={purchaseMutation.isPending}
                       >
                          <FileText className="w-4 h-4 mr-2" />
                          {purchaseMutation.isPending ? "Processing..." : "Generate PO"}
                       </Button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </CardContent>
        </Card>

        {/* Purchase History Placeholder */}
        <Card>
          <CardHeader>
            <CardTitle>Recent Purchase Orders</CardTitle>
          </CardHeader>
          <CardContent>
             <div className="text-sm text-muted-foreground">
                <div className="flex justify-between py-3 border-b">
                   <span>PO-2024-055 (Office Desks)</span>
                   <Badge variant="outline">Completed</Badge>
                </div>
                <div className="flex justify-between py-3 border-b">
                   <span>PO-2024-054 (Conference Chairs)</span>
                   <Badge variant="outline">Shipped</Badge>
                </div>
             </div>
             <Button variant="link" className="px-0 mt-2">View Full History</Button>
          </CardContent>
        </Card>
      </div>
    </motion.div>
  );
};

export default MAPurchases;