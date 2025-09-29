import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { BarChart3, Calendar, TrendingDown, DollarSign } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, LineChart, Line } from 'recharts';
import { transactionAPI } from '../lib/api';

const Statistics = ({ refrigerator }) => {
  const [dailySummary, setDailySummary] = useState([]);
  const [periodSummary, setPeriodSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [dateRange, setDateRange] = useState({
    start_date: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0], // 30天前
    end_date: new Date().toISOString().split('T')[0], // 今天
  });

  useEffect(() => {
    if (refrigerator) {
      loadStatistics();
    }
  }, [refrigerator]);

  const loadStatistics = async () => {
    try {
      setLoading(true);
      
      // 加载每日汇总（最近30天）
      const dailyResponse = await transactionAPI.getDailySummary({
        refrigerator_id: refrigerator.id,
        start_date: dateRange.start_date,
        end_date: dateRange.end_date,
      });
      
      setDailySummary(dailyResponse.data);
      
      // 加载时间段汇总
      await loadPeriodSummary();
      
    } catch (error) {
      console.error('加载统计数据失败:', error);
      setError('加载统计数据失败');
    } finally {
      setLoading(false);
    }
  };

  const loadPeriodSummary = async () => {
    try {
      const response = await transactionAPI.getPeriodSummary({
        refrigerator_id: refrigerator.id,
        start_date: dateRange.start_date,
        end_date: dateRange.end_date,
      });
      
      setPeriodSummary(response.data);
    } catch (error) {
      console.error('加载时间段汇总失败:', error);
    }
  };

  const handleDateRangeChange = (field, value) => {
    setDateRange(prev => ({ ...prev, [field]: value }));
  };

  const handleRefresh = () => {
    loadStatistics();
  };

  // 格式化图表数据
  const chartData = dailySummary.map(item => ({
    date: new Date(item.date).toLocaleDateString('zh-CN', { month: 'short', day: 'numeric' }),
    value: item.total_value,
    count: item.transaction_count,
  })).reverse(); // 反转数组，让最新的日期在右边

  if (loading) {
    return <div className="text-center py-8">加载中...</div>;
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center space-x-2">
            <BarChart3 className="h-5 w-5" />
            <span>消耗统计</span>
          </CardTitle>
          <CardDescription>
            分析 {refrigerator.name} 的消耗趋势和统计数据
          </CardDescription>
        </CardHeader>
        <CardContent>
          {/* 日期范围选择 */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
            <div className="space-y-2">
              <Label htmlFor="start_date">开始日期</Label>
              <Input
                id="start_date"
                type="date"
                value={dateRange.start_date}
                onChange={(e) => handleDateRangeChange('start_date', e.target.value)}
              />
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="end_date">结束日期</Label>
              <Input
                id="end_date"
                type="date"
                value={dateRange.end_date}
                onChange={(e) => handleDateRangeChange('end_date', e.target.value)}
              />
            </div>
            
            <div className="flex items-end">
              <Button onClick={handleRefresh} className="w-full">
                刷新数据
              </Button>
            </div>
          </div>

          {error && (
            <Alert variant="destructive" className="mb-4">
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          {/* 统计卡片 */}
          {periodSummary && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
              <Card>
                <CardContent className="p-4">
                  <div className="flex items-center space-x-2">
                    <DollarSign className="h-5 w-5 text-green-600" />
                    <div>
                      <p className="text-sm text-gray-600">总消耗金额</p>
                      <p className="text-2xl font-bold text-green-600">
                        ¥{periodSummary.total_value.toFixed(2)}
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>
              
              <Card>
                <CardContent className="p-4">
                  <div className="flex items-center space-x-2">
                    <TrendingDown className="h-5 w-5 text-blue-600" />
                    <div>
                      <p className="text-sm text-gray-600">消耗次数</p>
                      <p className="text-2xl font-bold text-blue-600">
                        {periodSummary.transaction_count}
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>
              
              <Card>
                <CardContent className="p-4">
                  <div className="flex items-center space-x-2">
                    <Calendar className="h-5 w-5 text-purple-600" />
                    <div>
                      <p className="text-sm text-gray-600">平均每日消耗</p>
                      <p className="text-2xl font-bold text-purple-600">
                        ¥{periodSummary.transaction_count > 0 
                          ? (periodSummary.total_value / Math.max(1, dailySummary.length)).toFixed(2)
                          : '0.00'
                        }
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          )}

          {/* 图表 */}
          {chartData.length > 0 ? (
            <div className="space-y-6">
              {/* 每日消耗金额趋势 */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">每日消耗金额趋势</CardTitle>
                </CardHeader>
                <CardContent>
                  <ResponsiveContainer width="100%" height={300}>
                    <LineChart data={chartData}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="date" />
                      <YAxis />
                      <Tooltip 
                        formatter={(value) => [`¥${value.toFixed(2)}`, '消耗金额']}
                        labelFormatter={(label) => `日期: ${label}`}
                      />
                      <Line 
                        type="monotone" 
                        dataKey="value" 
                        stroke="#3b82f6" 
                        strokeWidth={2}
                        dot={{ fill: '#3b82f6', strokeWidth: 2, r: 4 }}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>

              {/* 每日消耗次数 */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">每日消耗次数</CardTitle>
                </CardHeader>
                <CardContent>
                  <ResponsiveContainer width="100%" height={300}>
                    <BarChart data={chartData}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="date" />
                      <YAxis />
                      <Tooltip 
                        formatter={(value) => [`${value}次`, '消耗次数']}
                        labelFormatter={(label) => `日期: ${label}`}
                      />
                      <Bar dataKey="count" fill="#10b981" />
                    </BarChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>
            </div>
          ) : (
            <div className="text-center py-8 text-gray-500">
              选择的时间范围内没有消耗记录
            </div>
          )}

          {/* 详细交易列表 */}
          {periodSummary && periodSummary.transactions && periodSummary.transactions.length > 0 && (
            <Card className="mt-6">
              <CardHeader>
                <CardTitle className="text-lg">详细消耗记录</CardTitle>
                <CardDescription>
                  {dateRange.start_date} 至 {dateRange.end_date} 期间的所有消耗记录
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-2 max-h-96 overflow-y-auto">
                  {periodSummary.transactions.map((transaction) => (
                    <div
                      key={transaction.id}
                      className="flex items-center justify-between p-3 bg-gray-50 rounded-lg"
                    >
                      <div>
                        <p className="font-medium">{transaction.item_name}</p>
                        <p className="text-sm text-gray-500">
                          {transaction.username} • {new Date(transaction.transaction_date).toLocaleString('zh-CN')}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="font-medium">{transaction.quantity} {transaction.unit}</p>
                        <p className="text-sm text-red-600">-¥{transaction.total_value.toFixed(2)}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default Statistics;

