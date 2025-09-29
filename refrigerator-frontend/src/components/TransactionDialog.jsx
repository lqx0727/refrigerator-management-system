import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { transactionAPI } from '../lib/api';

const TransactionDialog = ({ item, type, onSuccess, trigger }) => {
  const [open, setOpen] = useState(false);
  const [quantity, setQuantity] = useState('');
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const isConsume = type === 'consume';
  const title = isConsume ? '消耗物品' : '增加物品';
  const description = isConsume 
    ? `从库存中消耗 ${item.name}` 
    : `向库存中增加 ${item.name}`;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    const qty = parseFloat(quantity);
    if (!qty || qty <= 0) {
      setError('请输入有效的数量');
      return;
    }

    if (isConsume && qty > item.quantity) {
      setError(`消耗数量不能超过库存 (${item.quantity} ${item.unit})`);
      return;
    }

    setLoading(true);

    try {
      await transactionAPI.create({
        item_id: item.id,
        transaction_type: type,
        quantity: qty,
        transaction_date: new Date(date).toISOString(),
      });

      setQuantity('');
      setDate(new Date().toISOString().split('T')[0]);
      setOpen(false);
      onSuccess();
    } catch (error) {
      setError(error.response?.data?.error || '操作失败');
    } finally {
      setLoading(false);
    }
  };

  const calculateValue = () => {
    const qty = parseFloat(quantity);
    if (qty && item.unit_price) {
      return (qty * item.unit_price).toFixed(2);
    }
    return '0.00';
  };

  return (
    <Dialog open={open} onOpenChange={(open) => {
      setOpen(open);
      if (!open) {
        setQuantity('');
        setError('');
        setDate(new Date().toISOString().split('T')[0]);
      }
    }}>
      <DialogTrigger asChild>
        {trigger}
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          {/* 物品信息 */}
          <div className="bg-gray-50 p-4 rounded-lg">
            <h4 className="font-medium mb-2">{item.name}</h4>
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div>
                <span className="text-gray-500">当前库存:</span>
                <span className="ml-1 font-medium">{item.quantity} {item.unit}</span>
              </div>
              <div>
                <span className="text-gray-500">单价:</span>
                <span className="ml-1 font-medium">¥{item.unit_price}</span>
              </div>
            </div>
          </div>

          {error && (
            <Alert variant="destructive">
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="quantity">
                  {isConsume ? '消耗数量' : '增加数量'}
                </Label>
                <Input
                  id="quantity"
                  type="number"
                  step="0.01"
                  min="0.01"
                  max={isConsume ? item.quantity : undefined}
                  value={quantity}
                  onChange={(e) => setQuantity(e.target.value)}
                  placeholder={`单位: ${item.unit}`}
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="date">日期</Label>
                <Input
                  id="date"
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  required
                />
              </div>
            </div>

            {quantity && (
              <div className="bg-blue-50 p-3 rounded-lg">
                <div className="text-sm">
                  <span className="text-gray-600">
                    {isConsume ? '消耗' : '增加'}价值:
                  </span>
                  <span className="ml-1 font-medium text-blue-600">
                    ¥{calculateValue()}
                  </span>
                </div>
                {isConsume && (
                  <div className="text-sm mt-1">
                    <span className="text-gray-600">操作后库存:</span>
                    <span className="ml-1 font-medium">
                      {(item.quantity - parseFloat(quantity || 0)).toFixed(2)} {item.unit}
                    </span>
                  </div>
                )}
              </div>
            )}

            <div className="flex justify-end space-x-2">
              <Button type="button" variant="outline" onClick={() => setOpen(false)}>
                取消
              </Button>
              <Button type="submit" disabled={loading}>
                {loading ? '处理中...' : (isConsume ? '确认消耗' : '确认增加')}
              </Button>
            </div>
          </form>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default TransactionDialog;

