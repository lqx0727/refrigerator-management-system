import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Share, Trash2, Users } from 'lucide-react';
import { refrigeratorAPI } from '../lib/api';

const ShareDialog = ({ refrigerator }) => {
  const [open, setOpen] = useState(false);
  const [username, setUsername] = useState('');
  const [shares, setShares] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (open) {
      loadShares();
    }
  }, [open]);

  const loadShares = async () => {
    try {
      const response = await refrigeratorAPI.getShares(refrigerator.id);
      setShares(response.data);
    } catch (error) {
      console.error('加载分享列表失败:', error);
    }
  };

  const handleShare = async (e) => {
    e.preventDefault();
    if (!username.trim()) {
      setError('请输入用户名');
      return;
    }

    setLoading(true);
    setError('');

    try {
      await refrigeratorAPI.share(refrigerator.id, {
        username: username.trim(),
        permission: 'edit'
      });
      
      setUsername('');
      loadShares();
    } catch (error) {
      setError(error.response?.data?.error || '分享失败');
    } finally {
      setLoading(false);
    }
  };

  const handleUnshare = async (userId) => {
    try {
      await refrigeratorAPI.unshare(refrigerator.id, userId);
      loadShares();
    } catch (error) {
      setError(error.response?.data?.error || '取消分享失败');
    }
  };

  return (
    <Dialog open={open} onOpenChange={(open) => {
      setOpen(open);
      if (!open) {
        setUsername('');
        setError('');
      }
    }}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm">
          <Share className="h-4 w-4 mr-2" />
          分享管理
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center space-x-2">
            <Users className="h-5 w-5" />
            <span>分享冰箱</span>
          </DialogTitle>
          <DialogDescription>
            与其他用户分享 "{refrigerator.name}"，让他们也能管理库存
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6">
          {error && (
            <Alert variant="destructive">
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          {/* 添加分享 */}
          <form onSubmit={handleShare} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="username">用户名</Label>
              <Input
                id="username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="输入要分享给的用户名"
                required
              />
            </div>
            
            <Button type="submit" className="w-full" disabled={loading}>
              {loading ? '分享中...' : '分享冰箱'}
            </Button>
          </form>

          {/* 已分享列表 */}
          <div className="space-y-3">
            <h4 className="font-medium text-sm">已分享给:</h4>
            {shares.length === 0 ? (
              <p className="text-sm text-gray-500 text-center py-4">
                还没有分享给任何人
              </p>
            ) : (
              <div className="space-y-2">
                {shares.map((share) => (
                  <div
                    key={share.id}
                    className="flex items-center justify-between p-3 bg-gray-50 rounded-lg"
                  >
                    <div className="flex items-center space-x-3">
                      <div>
                        <p className="font-medium text-sm">{share.username}</p>
                        <p className="text-xs text-gray-500">
                          {new Date(share.shared_at).toLocaleDateString()}
                        </p>
                      </div>
                      <Badge variant="secondary" className="text-xs">
                        {share.permission === 'edit' ? '编辑' : '查看'}
                      </Badge>
                    </div>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleUnshare(share.user_id)}
                      className="text-red-600 hover:text-red-700"
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default ShareDialog;

