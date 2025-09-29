import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Plus, Edit, Trash2, Package, Users, Share, Settings } from 'lucide-react';
import { itemAPI, refrigeratorAPI } from '../lib/api';
import { useAuth } from '../hooks/useAuth.jsx';
import TransactionDialog from './TransactionDialog';
import ShareDialog from './ShareDialog';

const ItemManager = ({ refrigerator, onRefrigeratorDeleted }) => {
  const { user } = useAuth();
  const [items, setItems] = useState([]);
  const [groups, setGroups] = useState([]);
  const [selectedGroup, setSelectedGroup] = useState('all');
  const [loading, setLoading] = useState(true);
  const [showItemDialog, setShowItemDialog] = useState(false);
  const [showGroupDialog, setShowGroupDialog] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [editingGroup, setEditingGroup] = useState(null);
  const [error, setError] = useState('');

  const [itemForm, setItemForm] = useState({
    name: '',
    quantity: '',
    unit: '',
    unit_price: '',
    group_id: '',
  });

  const [groupForm, setGroupForm] = useState({
    name: '',
  });

  const isOwner = refrigerator.owner_id === user?.id;

  useEffect(() => {
    if (refrigerator) {
      loadItems();
      loadGroups();
    }
  }, [refrigerator, selectedGroup]);

  const loadItems = async () => {
    try {
      const groupId = selectedGroup === 'all' ? null : selectedGroup;
      const response = await itemAPI.getAll(refrigerator.id, groupId);
      setItems(response.data);
    } catch (error) {
      console.error('加载物品失败:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadGroups = async () => {
    try {
      const response = await itemAPI.getGroups(refrigerator.id);
      setGroups(response.data);
    } catch (error) {
      console.error('加载分组失败:', error);
    }
  };

  const handleItemSubmit = async (e) => {
    e.preventDefault();
    setError('');

    try {
      const data = {
        ...itemForm,
        refrigerator_id: refrigerator.id,
        quantity: parseFloat(itemForm.quantity) || 0,
        unit_price: parseFloat(itemForm.unit_price),
        group_id: itemForm.group_id || null,
      };

      if (editingItem) {
        await itemAPI.update(editingItem.id, data);
      } else {
        await itemAPI.create(data);
      }

      setItemForm({ name: '', quantity: '', unit: '', unit_price: '', group_id: '' });
      setEditingItem(null);
      setShowItemDialog(false);
      loadItems();
    } catch (error) {
      setError(error.response?.data?.error || '操作失败');
    }
  };

  const handleGroupSubmit = async (e) => {
    e.preventDefault();
    setError('');

    try {
      const data = {
        ...groupForm,
        refrigerator_id: refrigerator.id,
      };

      if (editingGroup) {
        await itemAPI.updateGroup(editingGroup.id, data);
      } else {
        await itemAPI.createGroup(data);
      }

      setGroupForm({ name: '' });
      setEditingGroup(null);
      setShowGroupDialog(false);
      loadGroups();
    } catch (error) {
      setError(error.response?.data?.error || '操作失败');
    }
  };

  const handleDeleteItem = async (item) => {
    if (window.confirm(`确定要删除物品"${item.name}"吗？`)) {
      try {
        await itemAPI.delete(item.id);
        loadItems();
      } catch (error) {
        setError(error.response?.data?.error || '删除失败');
      }
    }
  };

  const handleDeleteGroup = async (group) => {
    if (window.confirm(`确定要删除分组"${group.name}"吗？该分组下的物品将移到未分组。`)) {
      try {
        await itemAPI.deleteGroup(group.id);
        loadGroups();
        loadItems();
        if (selectedGroup === group.id.toString()) {
          setSelectedGroup('all');
        }
      } catch (error) {
        setError(error.response?.data?.error || '删除失败');
      }
    }
  };

  const handleDeleteRefrigerator = async () => {
    if (window.confirm(`确定要删除冰箱"${refrigerator.name}"吗？这将删除所有相关数据且无法恢复。`)) {
      try {
        await refrigeratorAPI.delete(refrigerator.id);
        onRefrigeratorDeleted(refrigerator.id);
      } catch (error) {
        setError(error.response?.data?.error || '删除失败');
      }
    }
  };

  const openEditItem = (item) => {
    setEditingItem(item);
    setItemForm({
      name: item.name,
      quantity: item.quantity.toString(),
      unit: item.unit,
      unit_price: item.unit_price.toString(),
      group_id: item.group_id?.toString() || '',
    });
    setShowItemDialog(true);
  };

  const openEditGroup = (group) => {
    setEditingGroup(group);
    setGroupForm({ name: group.name });
    setShowGroupDialog(true);
  };

  const resetItemForm = () => {
    setItemForm({ name: '', quantity: '', unit: '', unit_price: '', group_id: '' });
    setEditingItem(null);
    setError('');
  };

  const resetGroupForm = () => {
    setGroupForm({ name: '' });
    setEditingGroup(null);
    setError('');
  };

  if (loading) {
    return <div className="text-center py-8">加载中...</div>;
  }

  return (
    <div className="space-y-6">
      {/* 冰箱信息和操作 */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="flex items-center space-x-2">
                <Package className="h-5 w-5" />
                <span>{refrigerator.name}</span>
                {!isOwner && <Badge variant="outline">共享</Badge>}
              </CardTitle>
              <CardDescription>
                {isOwner ? '您拥有的冰箱' : `由 ${refrigerator.owner_username} 分享`}
              </CardDescription>
            </div>
            <div className="flex space-x-2">
              {isOwner && (
                <>
                  <ShareDialog refrigerator={refrigerator} />
                  <Button variant="outline" size="sm" onClick={handleDeleteRefrigerator}>
                    <Trash2 className="h-4 w-4 mr-2" />
                    删除冰箱
                  </Button>
                </>
              )}
            </div>
          </div>
        </CardHeader>
      </Card>

      {error && (
        <Alert variant="destructive">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      <Tabs defaultValue="items" className="space-y-4">
        <TabsList>
          <TabsTrigger value="items">物品列表</TabsTrigger>
          <TabsTrigger value="groups">分组管理</TabsTrigger>
        </TabsList>

        <TabsContent value="items" className="space-y-4">
          {/* 物品管理工具栏 */}
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <Select value={selectedGroup} onValueChange={setSelectedGroup}>
                <SelectTrigger className="w-48">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">全部物品</SelectItem>
                  <SelectItem value="">未分组</SelectItem>
                  {groups.map((group) => (
                    <SelectItem key={group.id} value={group.id.toString()}>
                      {group.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <Dialog open={showItemDialog} onOpenChange={(open) => {
              setShowItemDialog(open);
              if (!open) resetItemForm();
            }}>
              <DialogTrigger asChild>
                <Button>
                  <Plus className="h-4 w-4 mr-2" />
                  添加物品
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>{editingItem ? '编辑物品' : '添加物品'}</DialogTitle>
                </DialogHeader>
                <form onSubmit={handleItemSubmit} className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="name">物品名称</Label>
                      <Input
                        id="name"
                        value={itemForm.name}
                        onChange={(e) => setItemForm({ ...itemForm, name: e.target.value })}
                        required
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="quantity">数量</Label>
                      <Input
                        id="quantity"
                        type="number"
                        step="0.01"
                        value={itemForm.quantity}
                        onChange={(e) => setItemForm({ ...itemForm, quantity: e.target.value })}
                        required
                      />
                    </div>
                  </div>
                  
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="unit">单位</Label>
                      <Input
                        id="unit"
                        value={itemForm.unit}
                        onChange={(e) => setItemForm({ ...itemForm, unit: e.target.value })}
                        placeholder="例如：个、斤、升"
                        required
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="unit_price">单价</Label>
                      <Input
                        id="unit_price"
                        type="number"
                        step="0.01"
                        value={itemForm.unit_price}
                        onChange={(e) => setItemForm({ ...itemForm, unit_price: e.target.value })}
                        required
                      />
                    </div>
                  </div>
                  
                  <div className="space-y-2">
                    <Label htmlFor="group">分组</Label>
                    <Select value={itemForm.group_id} onValueChange={(value) => setItemForm({ ...itemForm, group_id: value })}>
                      <SelectTrigger>
                        <SelectValue placeholder="选择分组（可选）" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="">无分组</SelectItem>
                        {groups.map((group) => (
                          <SelectItem key={group.id} value={group.id.toString()}>
                            {group.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  
                  <div className="flex justify-end space-x-2">
                    <Button type="button" variant="outline" onClick={() => setShowItemDialog(false)}>
                      取消
                    </Button>
                    <Button type="submit">
                      {editingItem ? '更新' : '添加'}
                    </Button>
                  </div>
                </form>
              </DialogContent>
            </Dialog>
          </div>

          {/* 物品列表 */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {items.length === 0 ? (
              <div className="col-span-full text-center py-8 text-gray-500">
                暂无物品，点击添加物品开始管理
              </div>
            ) : (
              items.map((item) => (
                <Card key={item.id} className="hover:shadow-md transition-shadow">
                  <CardHeader className="pb-3">
                    <div className="flex items-center justify-between">
                      <CardTitle className="text-lg">{item.name}</CardTitle>
                      <div className="flex space-x-1">
                        <Button variant="ghost" size="sm" onClick={() => openEditItem(item)}>
                          <Edit className="h-4 w-4" />
                        </Button>
                        <Button variant="ghost" size="sm" onClick={() => handleDeleteItem(item)}>
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                    {item.group_name && (
                      <Badge variant="secondary" className="w-fit">
                        {item.group_name}
                      </Badge>
                    )}
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <div className="grid grid-cols-2 gap-2 text-sm">
                      <div>
                        <span className="text-gray-500">库存:</span>
                        <span className="ml-1 font-medium">{item.quantity} {item.unit}</span>
                      </div>
                      <div>
                        <span className="text-gray-500">单价:</span>
                        <span className="ml-1 font-medium">¥{item.unit_price}</span>
                      </div>
                    </div>
                    <div className="text-sm">
                      <span className="text-gray-500">总价值:</span>
                      <span className="ml-1 font-medium text-green-600">¥{item.total_value.toFixed(2)}</span>
                    </div>
                    <div className="flex space-x-2">
                      <TransactionDialog
                        item={item}
                        type="consume"
                        onSuccess={loadItems}
                        trigger={
                          <Button variant="outline" size="sm" className="flex-1">
                            消耗
                          </Button>
                        }
                      />
                      <TransactionDialog
                        item={item}
                        type="add"
                        onSuccess={loadItems}
                        trigger={
                          <Button variant="outline" size="sm" className="flex-1">
                            增加
                          </Button>
                        }
                      />
                    </div>
                  </CardContent>
                </Card>
              ))
            )}
          </div>
        </TabsContent>

        <TabsContent value="groups" className="space-y-4">
          {/* 分组管理工具栏 */}
          <div className="flex justify-end">
            <Dialog open={showGroupDialog} onOpenChange={(open) => {
              setShowGroupDialog(open);
              if (!open) resetGroupForm();
            }}>
              <DialogTrigger asChild>
                <Button>
                  <Plus className="h-4 w-4 mr-2" />
                  添加分组
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>{editingGroup ? '编辑分组' : '添加分组'}</DialogTitle>
                </DialogHeader>
                <form onSubmit={handleGroupSubmit} className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="groupName">分组名称</Label>
                    <Input
                      id="groupName"
                      value={groupForm.name}
                      onChange={(e) => setGroupForm({ ...groupForm, name: e.target.value })}
                      placeholder="例如：蔬菜、肉类、饮料"
                      required
                    />
                  </div>
                  
                  <div className="flex justify-end space-x-2">
                    <Button type="button" variant="outline" onClick={() => setShowGroupDialog(false)}>
                      取消
                    </Button>
                    <Button type="submit">
                      {editingGroup ? '更新' : '添加'}
                    </Button>
                  </div>
                </form>
              </DialogContent>
            </Dialog>
          </div>

          {/* 分组列表 */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {groups.length === 0 ? (
              <div className="col-span-full text-center py-8 text-gray-500">
                暂无分组，点击添加分组开始分类管理
              </div>
            ) : (
              groups.map((group) => (
                <Card key={group.id}>
                  <CardHeader>
                    <div className="flex items-center justify-between">
                      <CardTitle className="text-lg">{group.name}</CardTitle>
                      <div className="flex space-x-1">
                        <Button variant="ghost" size="sm" onClick={() => openEditGroup(group)}>
                          <Edit className="h-4 w-4" />
                        </Button>
                        <Button variant="ghost" size="sm" onClick={() => handleDeleteGroup(group)}>
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <p className="text-sm text-gray-500">
                      创建时间: {new Date(group.created_at).toLocaleDateString()}
                    </p>
                  </CardContent>
                </Card>
              ))
            )}
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default ItemManager;

