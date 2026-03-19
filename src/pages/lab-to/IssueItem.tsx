import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { motion } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast';
import { ArrowRightLeft, Loader2, CheckCircle2, AlertCircle, History, Package } from 'lucide-react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { inventoryApi } from '@/lib/services/inventory.service';
import { issueApi } from '@/lib/services/issue.service';
import { useAuth } from '@/contexts/AuthContext';
import { Textarea } from '@/components/ui/textarea';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { format } from 'date-fns';

const IssueItem: React.FC = () => {
  const { toast } = useToast();
  const { user } = useAuth();
  const queryClient = useQueryClient();

  const [selectedItemId, setSelectedItemId] = useState('');
  const [studentId, setStudentId] = useState('');
  const [quantity, setQuantity] = useState('1');
  const [description, setDescription] = useState('');
  const [expectedReturnDate, setExpectedReturnDate] = useState('');

  // ── Queries ──
  const { data: inventoryItems = [], isLoading: isInventoryLoading } = useQuery({ 
    queryKey: ['inventory', 'my-department'], 
    queryFn: () => inventoryApi.getMyDepartment(),
    enabled: !!user
  });

  const { data: activeIssues = [], isLoading: isIssuesLoading } = useQuery({
    queryKey: ['issues', 'active', user?.departmentId],
    queryFn: () => user?.departmentId ? issueApi.getActiveByDept(user.departmentId) : Promise.resolve([]),
    enabled: !!user?.departmentId
  });

  // ── Mutations ──
  const issueMutation = useMutation({
    mutationFn: (data: any) => issueApi.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['inventory'] });
      queryClient.invalidateQueries({ queryKey: ['issues'] });
      toast({ title: "Success", description: "Equipment issued successfully." });
      // Reset form
      setStudentId('');
      setSelectedItemId('');
      setQuantity('1');
      setDescription('');
      setExpectedReturnDate('');
    },
    onError: (error: any) => {
      toast({ 
        title: "Error", 
        description: error.response?.data?.message || "Failed to issue equipment.",
        variant: "destructive" 
      });
    }
  });

  const returnMutation = useMutation({
    mutationFn: (id: number) => issueApi.returnItem(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['inventory'] });
      queryClient.invalidateQueries({ queryKey: ['issues'] });
      toast({ title: "Success", description: "Equipment marked as returned." });
    },
    onError: () => {
      toast({ title: "Error", description: "Failed to return equipment.", variant: "destructive" });
    }
  });

  // Filter only active inventory items for selection
  const availableItems = inventoryItems.filter(i => i.status === 'ACTIVE' && i.quantity > 0);

  const handleIssue = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedItemId || !studentId || !quantity || !expectedReturnDate) {
      toast({ title: "Validation Error", description: "Please fill in all required fields.", variant: "destructive" });
      return;
    }

    issueMutation.mutate({
      inventoryItemId: parseInt(selectedItemId),
      quantity: parseInt(quantity),
      issuedToRegNo: studentId,
      description: description,
      expectedReturnDate: new Date(expectedReturnDate).toISOString()
    });
  };

  const isLoading = isInventoryLoading || isIssuesLoading;

  if (isLoading && inventoryItems.length === 0) {
    return <div className="flex justify-center p-12"><Loader2 className="h-8 w-8 text-primary animate-spin" /></div>;
  }

  return (
    <motion.div 
      initial={{ opacity: 0, y: 10 }} 
      animate={{ opacity: 1, y: 0 }} 
      className="max-w-6xl mx-auto space-y-8 pb-12"
    >
      <div>
        <h1 className="text-3xl font-serif font-bold text-slate-800">Issue Equipment</h1>
        <p className="text-muted-foreground">Manage temporary issuance of lab items to students and staff</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Left: Issue Form */}
        <Card className="lg:col-span-1 shadow-md border-primary/10">
          <CardHeader>
            <CardTitle className="text-xl flex items-center gap-2">
              <ArrowRightLeft className="w-5 h-5 text-primary" /> New Issue Record
            </CardTitle>
            <CardDescription>Record a new equipment loan</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleIssue} className="space-y-5">
              <div className="space-y-2">
                <Label htmlFor="item">Equipment <span className="text-destructive">*</span></Label>
                <Select value={selectedItemId} onValueChange={setSelectedItemId}>
                  <SelectTrigger id="item">
                    <SelectValue placeholder="Select available item" />
                  </SelectTrigger>
                  <SelectContent>
                    {availableItems.map(item => (
                      <SelectItem key={item.id} value={item.id.toString()}>
                        {item.name} (Avail: {item.quantity})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="regNo">Reg No <span className="text-destructive">*</span></Label>
                  <Input
                    id="regNo"
                    placeholder="2020/E/..."
                    value={studentId}
                    onChange={(e) => setStudentId(e.target.value)}
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="qty">Quantity <span className="text-destructive">*</span></Label>
                  <Input
                    id="qty"
                    type="number"
                    min="1"
                    value={quantity}
                    onChange={(e) => setQuantity(e.target.value)}
                    required
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="returnDate">Expected Return Date <span className="text-destructive">*</span></Label>
                <Input 
                  id="returnDate"
                  type="date" 
                  value={expectedReturnDate}
                  onChange={(e) => setExpectedReturnDate(e.target.value)}
                  required 
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="desc">Description / Purpose</Label>
                <Textarea
                  id="desc"
                  placeholder="e.g. For project work in Lab A"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  rows={2}
                />
              </div>

              <Button 
                type="submit" 
                className="w-full btn-primary-gradient"
                disabled={issueMutation.isPending}
              >
                {issueMutation.isPending ? <><Loader2 className="w-4 h-4 mr-2 animate-spin" /> Issuing...</> : 'Issue Item'}
              </Button>
            </form>
          </CardContent>
        </Card>

        {/* Right: Active Issues List */}
        <Card className="lg:col-span-2 shadow-md border-primary/10">
          <CardHeader>
            <CardTitle className="text-xl flex items-center gap-2">
              <History className="w-5 h-5 text-primary" /> Active Issues
            </CardTitle>
            <CardDescription>Currently borrowed items in your department</CardDescription>
          </CardHeader>
          <CardContent>
            {isIssuesLoading ? (
              <div className="flex justify-center p-8"><Loader2 className="h-6 w-6 animate-spin" /></div>
            ) : activeIssues.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-12 text-muted-foreground bg-slate-50 rounded-lg border border-dashed">
                <Package className="w-12 h-12 opacity-20 mb-2" />
                <p>No active issues found</p>
              </div>
            ) : (
              <div className="rounded-md border overflow-hidden">
                <Table>
                  <TableHeader className="bg-muted/50">
                    <TableRow>
                      <TableHead>Item</TableHead>
                      <TableHead>Issued To</TableHead>
                      <TableHead>Qty</TableHead>
                      <TableHead>Due Date</TableHead>
                      <TableHead className="text-right">Action</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {activeIssues.map((issue) => (
                      <TableRow key={issue.id} className="hover:bg-muted/30 transition-colors">
                        <TableCell className="font-medium">
                          {issue.itemName || `Item ${issue.inventoryItemId}`}
                        </TableCell>
                        <TableCell>
                          <div className="text-sm font-semibold text-slate-700">{issue.issuedToRegNo}</div>
                        </TableCell>
                        <TableCell>{issue.quantity}</TableCell>
                        <TableCell>
                          <div className={`text-xs flex items-center gap-1 ${
                            new Date(issue.expectedReturnDate) < new Date() ? 'text-red-500 font-bold' : 'text-muted-foreground'
                          }`}>
                            {new Date(issue.expectedReturnDate) < new Date() && <AlertCircle className="w-3 h-3" />}
                            {format(new Date(issue.expectedReturnDate), 'MMM d, yyyy')}
                          </div>
                        </TableCell>
                        <TableCell className="text-right">
                          <Button 
                            size="sm" 
                            variant="outline" 
                            className="h-8 border-green-200 text-green-700 hover:bg-green-50 hover:text-green-800"
                            onClick={() => returnMutation.mutate(issue.id)}
                            disabled={returnMutation.isPending}
                          >
                            {returnMutation.isPending ? <Loader2 className="w-3 h-3 animate-spin" /> : <CheckCircle2 className="w-3.5 h-3.5 mr-1" />}
                            Return
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </motion.div>
  );
};

export default IssueItem;