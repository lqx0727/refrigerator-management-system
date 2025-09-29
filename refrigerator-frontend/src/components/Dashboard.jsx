import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Plus, Refrigerator, Users, BarChart3, LogOut } from 'lucide-react';
import { useAuth } from '../hooks/useAuth.jsx';
import { refrigeratorAPI } from '../lib/api';
import RefrigeratorManager from './RefrigeratorManager';
import ItemManager from './ItemManager';
import TransactionManager from './TransactionManager';
import Statistics from './Statistics';

const Dashboard = () => {
  const { user, logout } = useAuth();
  const [refrigerators, setRefrigerators] = useState({ owned: [], shared: [] });
  const [selectedRefrigerator, setSelectedRefrigerator] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadRefrigerators();
  }, []);

  const loadRefrigerators = async () => {
    try {
      const response = await refrigeratorAPI.getAll();
      setRefrigerators(response.data);
      
      // 如果有冰箱，默认选择第一个
      const allRefrigerators = [...response.data.owned, ...response.data.shared];
      if (allRefrigerators.length > 0 && !selectedRefrigerator) {
        setSelectedRefrigerator(allRefrigerators[0]);
      }
    } catch (error) {
      console.error('加载冰箱列表失败:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleRefrigeratorCreated = (newRefrigerator) => {
    setRefrigerators(prev => ({
      ...prev,
      owned: [...prev.owned, newRefrigerator]
    }));
    setSelectedRefrigerator(newRefrigerator);
  };

  const handleRefrigeratorDeleted = (deletedId) => {
    setRefrigerators(prev => ({
      owned: prev.owned.filter(r => r.id !== deletedId),
      shared: prev.shared.filter(r => r.id !== deletedId)
    }));
    
    if (selectedRefrigerator?.id === deletedId) {
      const remaining = [...refrigerators.owned, ...refrigerators.shared]
        .filter(r => r.id !== deletedId);
      setSelectedRefrigerator(remaining.length > 0 ? remaining[0] : null);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-lg">加载中...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* 顶部导航 */}
      <header className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center space-x-4">
              <Refrigerator className="h-8 w-8 text-blue-600" />
              <h1 className="text-xl font-semibold text-gray-900">冰箱管理</h1>
            </div>
            
            <div className="flex items-center space-x-4">
              <span className="text-sm text-gray-600">欢迎，{user?.username}</span>
              <Button variant="outline" size="sm" onClick={logout}>
                <LogOut className="h-4 w-4 mr-2" />
                退出
              </Button>
            </div>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
          {/* 左侧冰箱列表 */}
          <div className="lg:col-span-1">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center justify-between">
                  我的冰箱
                  <RefrigeratorManager onRefrigeratorCreated={handleRefrigeratorCreated} />
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                {refrigerators.owned.length === 0 && refrigerators.shared.length === 0 ? (
                  <p className="text-sm text-gray-500 text-center py-4">
                    还没有冰箱，创建一个开始管理吧！
                  </p>
                ) : (
                  <>
                    {refrigerators.owned.map((fridge) => (
                      <div
                        key={fridge.id}
                        className={`p-3 rounded-lg cursor-pointer transition-colors ${
                          selectedRefrigerator?.id === fridge.id
                            ? 'bg-blue-100 border-blue-300'
                            : 'bg-gray-50 hover:bg-gray-100'
                        }`}
                        onClick={() => setSelectedRefrigerator(fridge)}
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-medium">{fridge.name}</span>
                          <Badge variant="secondary">拥有</Badge>
                        </div>
                      </div>
                    ))}
                    
                    {refrigerators.shared.map((fridge) => (
                      <div
                        key={fridge.id}
                        className={`p-3 rounded-lg cursor-pointer transition-colors ${
                          selectedRefrigerator?.id === fridge.id
                            ? 'bg-blue-100 border-blue-300'
                            : 'bg-gray-50 hover:bg-gray-100'
                        }`}
                        onClick={() => setSelectedRefrigerator(fridge)}
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-medium">{fridge.name}</span>
                          <Badge variant="outline">
                            <Users className="h-3 w-3 mr-1" />
                            共享
                          </Badge>
                        </div>
                        <p className="text-xs text-gray-500 mt-1">
                          所有者: {fridge.owner_username}
                        </p>
                      </div>
                    ))}
                  </>
                )}
              </CardContent>
            </Card>
          </div>

          {/* 右侧主内容区 */}
          <div className="lg:col-span-3">
            {selectedRefrigerator ? (
              <Tabs defaultValue="items" className="space-y-6">
                <TabsList className="grid w-full grid-cols-3">
                  <TabsTrigger value="items">物品管理</TabsTrigger>
                  <TabsTrigger value="transactions">消耗记录</TabsTrigger>
                  <TabsTrigger value="statistics">统计分析</TabsTrigger>
                </TabsList>

                <TabsContent value="items">
                  <ItemManager 
                    refrigerator={selectedRefrigerator}
                    onRefrigeratorDeleted={handleRefrigeratorDeleted}
                  />
                </TabsContent>

                <TabsContent value="transactions">
                  <TransactionManager refrigerator={selectedRefrigerator} />
                </TabsContent>

                <TabsContent value="statistics">
                  <Statistics refrigerator={selectedRefrigerator} />
                </TabsContent>
              </Tabs>
            ) : (
              <Card>
                <CardContent className="flex flex-col items-center justify-center py-12">
                  <Refrigerator className="h-16 w-16 text-gray-400 mb-4" />
                  <h3 className="text-lg font-medium text-gray-900 mb-2">
                    选择或创建一个冰箱
                  </h3>
                  <p className="text-gray-500 text-center mb-6">
                    选择左侧的冰箱开始管理，或创建一个新的冰箱
                  </p>
                  <RefrigeratorManager onRefrigeratorCreated={handleRefrigeratorCreated} />
                </CardContent>
              </Card>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;

