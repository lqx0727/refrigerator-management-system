from flask import Blueprint, request, jsonify
from datetime import datetime, date
from src.models.models import db, Transaction, Item, Refrigerator, RefrigeratorShare
from src.routes.auth import require_auth
from sqlalchemy import and_, func

transaction_bp = Blueprint('transaction', __name__)

def check_refrigerator_access(user, refrigerator_id, require_edit=False):
    """检查用户对冰箱的访问权限"""
    refrigerator = Refrigerator.query.get(refrigerator_id)
    if not refrigerator:
        return None, '冰箱不存在'
    
    # 检查是否是所有者
    if refrigerator.owner_id == user.id:
        return refrigerator, None
    
    # 检查是否有分享权限
    share = RefrigeratorShare.query.filter_by(
        refrigerator_id=refrigerator_id,
        user_id=user.id
    ).first()
    
    if not share:
        return None, '无权访问此冰箱'
    
    if require_edit and share.permission != 'edit':
        return None, '无编辑权限'
    
    return refrigerator, None

@transaction_bp.route('', methods=['POST'])
@require_auth
def create_transaction():
    """创建交易记录（消耗或增加物品）"""
    try:
        user = request.current_user
        data = request.get_json()
        
        item_id = data.get('item_id')
        transaction_type = data.get('transaction_type')  # 'consume' or 'add'
        quantity = data.get('quantity')
        transaction_date = data.get('transaction_date')
        
        if not all([item_id, transaction_type, quantity is not None]):
            return jsonify({'error': '物品ID、交易类型和数量都是必填项'}), 400
        
        if transaction_type not in ['consume', 'add']:
            return jsonify({'error': '交易类型必须是 consume 或 add'}), 400
        
        # 获取物品信息
        item = Item.query.get(item_id)
        if not item:
            return jsonify({'error': '物品不存在'}), 404
        
        # 检查权限
        refrigerator, error = check_refrigerator_access(user, item.refrigerator_id, require_edit=True)
        if error:
            return jsonify({'error': error}), 403 if '无权' in error else 404
        
        quantity = float(quantity)
        
        # 检查消耗数量是否超过库存
        if transaction_type == 'consume' and quantity > item.quantity:
            return jsonify({'error': f'消耗数量({quantity})超过库存({item.quantity})'}), 400
        
        # 解析交易日期
        if transaction_date:
            try:
                transaction_date = datetime.fromisoformat(transaction_date.replace('Z', '+00:00'))
            except ValueError:
                return jsonify({'error': '日期格式错误'}), 400
        else:
            transaction_date = datetime.utcnow()
        
        # 计算总价值
        total_value = quantity * item.unit_price
        
        # 创建交易记录
        transaction = Transaction(
            item_id=item_id,
            user_id=user.id,
            transaction_type=transaction_type,
            quantity=quantity,
            unit_price=item.unit_price,
            total_value=total_value,
            transaction_date=transaction_date
        )
        
        # 更新物品库存
        if transaction_type == 'consume':
            item.quantity -= quantity
        else:  # add
            item.quantity += quantity
        
        db.session.add(transaction)
        db.session.commit()
        
        return jsonify({
            'message': '交易记录创建成功',
            'transaction': transaction.to_dict(),
            'updated_item': item.to_dict()
        }), 201
        
    except Exception as e:
        db.session.rollback()
        return jsonify({'error': str(e)}), 500

@transaction_bp.route('', methods=['GET'])
@require_auth
def get_transactions():
    """获取交易记录"""
    try:
        user = request.current_user
        refrigerator_id = request.args.get('refrigerator_id', type=int)
        start_date = request.args.get('start_date')
        end_date = request.args.get('end_date')
        transaction_type = request.args.get('transaction_type')
        
        if not refrigerator_id:
            return jsonify({'error': '冰箱ID是必填项'}), 400
        
        # 检查权限
        refrigerator, error = check_refrigerator_access(user, refrigerator_id)
        if error:
            return jsonify({'error': error}), 403 if '无权' in error else 404
        
        # 构建查询
        query = db.session.query(Transaction).join(Item).filter(
            Item.refrigerator_id == refrigerator_id,
            Transaction.is_reverted == False
        )
        
        # 日期过滤
        if start_date:
            try:
                start_date = datetime.fromisoformat(start_date).date()
                query = query.filter(func.date(Transaction.transaction_date) >= start_date)
            except ValueError:
                return jsonify({'error': '开始日期格式错误'}), 400
        
        if end_date:
            try:
                end_date = datetime.fromisoformat(end_date).date()
                query = query.filter(func.date(Transaction.transaction_date) <= end_date)
            except ValueError:
                return jsonify({'error': '结束日期格式错误'}), 400
        
        # 交易类型过滤
        if transaction_type:
            query = query.filter(Transaction.transaction_type == transaction_type)
        
        transactions = query.order_by(Transaction.transaction_date.desc()).all()
        
        return jsonify([transaction.to_dict() for transaction in transactions]), 200
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@transaction_bp.route('/daily-summary', methods=['GET'])
@require_auth
def get_daily_summary():
    """获取每日消耗汇总"""
    try:
        user = request.current_user
        refrigerator_id = request.args.get('refrigerator_id', type=int)
        start_date = request.args.get('start_date')
        end_date = request.args.get('end_date')
        
        if not refrigerator_id:
            return jsonify({'error': '冰箱ID是必填项'}), 400
        
        # 检查权限
        refrigerator, error = check_refrigerator_access(user, refrigerator_id)
        if error:
            return jsonify({'error': error}), 403 if '无权' in error else 404
        
        # 构建查询
        query = db.session.query(
            func.date(Transaction.transaction_date).label('date'),
            func.sum(Transaction.total_value).label('total_value'),
            func.count(Transaction.id).label('transaction_count')
        ).join(Item).filter(
            Item.refrigerator_id == refrigerator_id,
            Transaction.transaction_type == 'consume',
            Transaction.is_reverted == False
        )
        
        # 日期过滤
        if start_date:
            try:
                start_date = datetime.fromisoformat(start_date).date()
                query = query.filter(func.date(Transaction.transaction_date) >= start_date)
            except ValueError:
                return jsonify({'error': '开始日期格式错误'}), 400
        
        if end_date:
            try:
                end_date = datetime.fromisoformat(end_date).date()
                query = query.filter(func.date(Transaction.transaction_date) <= end_date)
            except ValueError:
                return jsonify({'error': '结束日期格式错误'}), 400
        
        results = query.group_by(func.date(Transaction.transaction_date)).order_by(
            func.date(Transaction.transaction_date).desc()
        ).all()
        
        summary = []
        for result in results:
            summary.append({
                'date': result.date.isoformat(),
                'total_value': float(result.total_value or 0),
                'transaction_count': result.transaction_count
            })
        
        return jsonify(summary), 200
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@transaction_bp.route('/period-summary', methods=['GET'])
@require_auth
def get_period_summary():
    """获取时间段消耗汇总"""
    try:
        user = request.current_user
        refrigerator_id = request.args.get('refrigerator_id', type=int)
        start_date = request.args.get('start_date')
        end_date = request.args.get('end_date')
        
        if not refrigerator_id:
            return jsonify({'error': '冰箱ID是必填项'}), 400
        
        if not start_date or not end_date:
            return jsonify({'error': '开始日期和结束日期都是必填项'}), 400
        
        # 检查权限
        refrigerator, error = check_refrigerator_access(user, refrigerator_id)
        if error:
            return jsonify({'error': error}), 403 if '无权' in error else 404
        
        try:
            start_date = datetime.fromisoformat(start_date).date()
            end_date = datetime.fromisoformat(end_date).date()
        except ValueError:
            return jsonify({'error': '日期格式错误'}), 400
        
        # 获取时间段内的所有消耗交易
        transactions = db.session.query(Transaction).join(Item).filter(
            Item.refrigerator_id == refrigerator_id,
            Transaction.transaction_type == 'consume',
            Transaction.is_reverted == False,
            func.date(Transaction.transaction_date) >= start_date,
            func.date(Transaction.transaction_date) <= end_date
        ).order_by(Transaction.transaction_date.desc()).all()
        
        # 计算总价值
        total_value = sum(t.total_value for t in transactions)
        
        return jsonify({
            'start_date': start_date.isoformat(),
            'end_date': end_date.isoformat(),
            'total_value': total_value,
            'transaction_count': len(transactions),
            'transactions': [t.to_dict() for t in transactions]
        }), 200
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@transaction_bp.route('/<int:transaction_id>/revert', methods=['POST'])
@require_auth
def revert_transaction(transaction_id):
    """撤销交易记录"""
    try:
        user = request.current_user
        
        transaction = Transaction.query.get(transaction_id)
        if not transaction:
            return jsonify({'error': '交易记录不存在'}), 404
        
        if transaction.is_reverted:
            return jsonify({'error': '交易记录已被撤销'}), 400
        
        # 获取物品信息
        item = Item.query.get(transaction.item_id)
        if not item:
            return jsonify({'error': '关联物品不存在'}), 404
        
        # 检查权限
        refrigerator, error = check_refrigerator_access(user, item.refrigerator_id, require_edit=True)
        if error:
            return jsonify({'error': error}), 403 if '无权' in error else 404
        
        # 撤销操作：恢复库存
        if transaction.transaction_type == 'consume':
            item.quantity += transaction.quantity
        else:  # add
            # 检查撤销增加操作时库存是否足够
            if item.quantity < transaction.quantity:
                return jsonify({'error': f'撤销失败：当前库存({item.quantity})不足以撤销增加操作({transaction.quantity})'}), 400
            item.quantity -= transaction.quantity
        
        # 标记交易为已撤销
        transaction.is_reverted = True
        
        db.session.commit()
        
        return jsonify({
            'message': '交易撤销成功',
            'transaction': transaction.to_dict(),
            'updated_item': item.to_dict()
        }), 200
        
    except Exception as e:
        db.session.rollback()
        return jsonify({'error': str(e)}), 500

