import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Undo2, Calendar, TrendingDown, TrendingUp, User } from 'lucide-react';
import { transactionAPI } from '../lib/api';

const TransactionManager = ({ refrigerator }) => {
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filters, setFilters] = useState({
    start_date: '',
    end_date: '',
    transaction_type: 'all',
  });

  useEffect(() => {
    if (refrigerator) {
      loadTransactions();
    }
  }, [refrigerator, filters]);

  const loadTransactions = async () => {
    try {
      const params = {
        refrigerator_id: refrigerator.id,
        ...(filters.start_date && { start_date: filters.start_date }),
        ...(filters.end_date && { end_date: filters.end_date }),
        ...(filters.transaction_type !== 'all' && { transaction_type: filters.transaction_type }),
      };

      const response = await transactionAPI.getAll(params);
      setTransactions(response.data);
    } catch (error) {
      console.error('加载交易记录失败:', error);
      setError('加载交易记录失败');
    } finally {
      setLoading(false);
    }
  };

  const handleRevert = async (transaction) => {
    if (window.confirm(`确定要撤销这条${transaction.transaction_type === 'consume' ? '消耗' : '增加'}记录吗？`)) {
      try {
        await transactionAPI.revert(transaction.id);
        loadTransactions();
      } catch (error) {
        setError(error.response?.data?.error || '撤销失败');
      }
    }
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleString('zh-CN');
  };

  const getTransactionIcon = (type) => {
    return type === 'consume' ? (
      <TrendingDown className="h-4 w-4 text-red-500" />
    ) : (
      <TrendingUp className="h-4 w-4 text-green-500" />
    );
  };

  const getTransactionBadge = (type) => {
    return type === 'consume' ? (
      <Badge variant="destructive">消耗</Badge>
    ) : (
      <Badge variant="secondary">增加</Badge>
    );
  };

  if (loading) {
    return <div className="text-center py-8">加载中...</div>;
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center space-x-2">
            <Calendar className="h-5 w-5" />
            <span>交易记录</span>
          </CardTitle>
          <CardDescription>
            查看和管理 {refrigerator.name} 的所有消耗和增加记录
          </CardDescription>
        </CardHeader>
        <CardContent>
          {/* 筛选器 */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
            <div className="space-y-2">
              <Label htmlFor="start_date">开始日期</Label>
              <Input
                id="start_date"
                type="date"
                value={filters.start_date}
                onChange={(e) => setFilters({ ...filters, start_date: e.target.value })}
              />
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="end_date">结束日期</Label>
              <Input
                id="end_date"
                type="date"
                value={filters.end_date}
                onChange={(e) => setFilters({ ...filters, end_date: e.target.value })}
              />
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="transaction_type">交易类型</Label>
              <Select value={filters.transaction_type} onValueChange={(value) => setFilters({ ...filters, transaction_type: value })}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">全部</SelectItem>
                  <SelectItem value="consume">消耗</SelectItem>
                  <SelectItem value="add">增加</SelectItem>
                </SelectContent>
              </Select>
            </div>
            
            <div className="flex items-end">
              <Button
                variant="outline"
                onClick={() => setFilters({ start_date: '', end_date: '', transaction_type: 'all' })}
                className="w-full"
              >
                清除筛选
              </Button>
            </div>
          </div>

          {error && (
            <Alert variant="destructive" className="mb-4">
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          {/* 交易记录列表 */}
          <div className="space-y-4">
            {transactions.length === 0 ? (
              <div className="text-center py-8 text-gray-500">
                {Object.values(filters).some(v => v && v !== 'all') 
                  ? '没有符合条件的交易记录' 
                  : '暂无交易记录'
                }
              </div>
            ) : (
              transactions.map((transaction) => (
                <Card key={transaction.id} className="hover:shadow-md transition-shadow">
                  <CardContent className="p-4">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-4">
                        {getTransactionIcon(transaction.transaction_type)}
                        <div>
                          <div className="flex items-center space-x-2">
                            <h4 className="font-medium">{transaction.item_name}</h4>
                            {getTransactionBadge(transaction.transaction_type)}
                          </div>
                          <div className="flex items-center space-x-4 text-sm text-gray-500 mt-1">
                            <span className="flex items-center space-x-1">
                              <User className="h-3 w-3" />
                              <span>{transaction.username}</span>
                            </span>
                            <span>{formatDate(transaction.transaction_date)}</span>
                          </div>
                        </div>
                      </div>
                      
                      <div className="flex items-center space-x-4">
                        <div className="text-right">
                          <div className="font-medium">
                            {transaction.quantity} {transaction.unit}
                          </div>
                          <div className={`text-sm ${
                            transaction.transaction_type === 'consume' 
                              ? 'text-red-600' 
                              : 'text-green-600'
                          }`}>
                            {transaction.transaction_type === 'consume' ? '-' : '+'}¥{transaction.total_value.toFixed(2)}
                          </div>
                        </div>
                        
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleRevert(transaction)}
                          className="text-orange-600 hover:text-orange-700"
                        >
                          <Undo2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default TransactionManager;

