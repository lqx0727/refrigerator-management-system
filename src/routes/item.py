from flask import Blueprint, request, jsonify
from src.models.models import db, Item, Group, Refrigerator, RefrigeratorShare
from src.routes.auth import require_auth

item_bp = Blueprint('item', __name__)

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

@item_bp.route('', methods=['GET'])
@require_auth
def get_items():
    """获取物品列表"""
    try:
        user = request.current_user
        refrigerator_id = request.args.get('refrigerator_id', type=int)
        group_id = request.args.get('group_id', type=int)
        
        if not refrigerator_id:
            return jsonify({'error': '冰箱ID是必填项'}), 400
        
        # 检查权限
        refrigerator, error = check_refrigerator_access(user, refrigerator_id)
        if error:
            return jsonify({'error': error}), 403 if '无权' in error else 404
        
        # 构建查询
        query = Item.query.filter_by(refrigerator_id=refrigerator_id)
        
        if group_id:
            query = query.filter_by(group_id=group_id)
        
        items = query.all()
        
        return jsonify([item.to_dict() for item in items]), 200
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@item_bp.route('', methods=['POST'])
@require_auth
def create_item():
    """创建新物品"""
    try:
        user = request.current_user
        data = request.get_json()
        
        name = data.get('name')
        quantity = data.get('quantity', 0)
        unit = data.get('unit')
        unit_price = data.get('unit_price')
        refrigerator_id = data.get('refrigerator_id')
        group_id = data.get('group_id')
        
        if not all([name, unit, unit_price is not None, refrigerator_id]):
            return jsonify({'error': '物品名称、单位、单价和冰箱ID都是必填项'}), 400
        
        # 检查权限
        refrigerator, error = check_refrigerator_access(user, refrigerator_id, require_edit=True)
        if error:
            return jsonify({'error': error}), 403 if '无权' in error else 404
        
        # 如果指定了分组，检查分组是否存在且属于该冰箱
        if group_id:
            group = Group.query.filter_by(id=group_id, refrigerator_id=refrigerator_id).first()
            if not group:
                return jsonify({'error': '分组不存在或不属于该冰箱'}), 400
        
        item = Item(
            name=name,
            quantity=float(quantity),
            unit=unit,
            unit_price=float(unit_price),
            refrigerator_id=refrigerator_id,
            group_id=group_id
        )
        
        db.session.add(item)
        db.session.commit()
        
        return jsonify({
            'message': '物品创建成功',
            'item': item.to_dict()
        }), 201
        
    except Exception as e:
        db.session.rollback()
        return jsonify({'error': str(e)}), 500

@item_bp.route('/<int:item_id>', methods=['GET'])
@require_auth
def get_item(item_id):
    """获取特定物品详情"""
    try:
        user = request.current_user
        
        item = Item.query.get(item_id)
        if not item:
            return jsonify({'error': '物品不存在'}), 404
        
        # 检查权限
        refrigerator, error = check_refrigerator_access(user, item.refrigerator_id)
        if error:
            return jsonify({'error': error}), 403 if '无权' in error else 404
        
        return jsonify(item.to_dict()), 200
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@item_bp.route('/<int:item_id>', methods=['PUT'])
@require_auth
def update_item(item_id):
    """更新物品信息"""
    try:
        user = request.current_user
        data = request.get_json()
        
        item = Item.query.get(item_id)
        if not item:
            return jsonify({'error': '物品不存在'}), 404
        
        # 检查权限
        refrigerator, error = check_refrigerator_access(user, item.refrigerator_id, require_edit=True)
        if error:
            return jsonify({'error': error}), 403 if '无权' in error else 404
        
        # 更新字段
        if 'name' in data:
            item.name = data['name']
        if 'quantity' in data:
            item.quantity = float(data['quantity'])
        if 'unit' in data:
            item.unit = data['unit']
        if 'unit_price' in data:
            item.unit_price = float(data['unit_price'])
        if 'group_id' in data:
            group_id = data['group_id']
            if group_id:
                group = Group.query.filter_by(id=group_id, refrigerator_id=item.refrigerator_id).first()
                if not group:
                    return jsonify({'error': '分组不存在或不属于该冰箱'}), 400
            item.group_id = group_id
        
        db.session.commit()
        
        return jsonify({
            'message': '物品更新成功',
            'item': item.to_dict()
        }), 200
        
    except Exception as e:
        db.session.rollback()
        return jsonify({'error': str(e)}), 500

@item_bp.route('/<int:item_id>', methods=['DELETE'])
@require_auth
def delete_item(item_id):
    """删除物品"""
    try:
        user = request.current_user
        
        item = Item.query.get(item_id)
        if not item:
            return jsonify({'error': '物品不存在'}), 404
        
        # 检查权限
        refrigerator, error = check_refrigerator_access(user, item.refrigerator_id, require_edit=True)
        if error:
            return jsonify({'error': error}), 403 if '无权' in error else 404
        
        db.session.delete(item)
        db.session.commit()
        
        return jsonify({'message': '物品删除成功'}), 200
        
    except Exception as e:
        db.session.rollback()
        return jsonify({'error': str(e)}), 500

# 分组管理路由
@item_bp.route('/groups', methods=['GET'])
@require_auth
def get_groups():
    """获取分组列表"""
    try:
        user = request.current_user
        refrigerator_id = request.args.get('refrigerator_id', type=int)
        
        if not refrigerator_id:
            return jsonify({'error': '冰箱ID是必填项'}), 400
        
        # 检查权限
        refrigerator, error = check_refrigerator_access(user, refrigerator_id)
        if error:
            return jsonify({'error': error}), 403 if '无权' in error else 404
        
        groups = Group.query.filter_by(refrigerator_id=refrigerator_id).all()
        
        return jsonify([group.to_dict() for group in groups]), 200
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@item_bp.route('/groups', methods=['POST'])
@require_auth
def create_group():
    """创建新分组"""
    try:
        user = request.current_user
        data = request.get_json()
        
        name = data.get('name')
        refrigerator_id = data.get('refrigerator_id')
        
        if not name or not refrigerator_id:
            return jsonify({'error': '分组名称和冰箱ID都是必填项'}), 400
        
        # 检查权限
        refrigerator, error = check_refrigerator_access(user, refrigerator_id, require_edit=True)
        if error:
            return jsonify({'error': error}), 403 if '无权' in error else 404
        
        group = Group(name=name, refrigerator_id=refrigerator_id)
        
        db.session.add(group)
        db.session.commit()
        
        return jsonify({
            'message': '分组创建成功',
            'group': group.to_dict()
        }), 201
        
    except Exception as e:
        db.session.rollback()
        return jsonify({'error': str(e)}), 500

@item_bp.route('/groups/<int:group_id>', methods=['PUT'])
@require_auth
def update_group(group_id):
    """更新分组信息"""
    try:
        user = request.current_user
        data = request.get_json()
        
        group = Group.query.get(group_id)
        if not group:
            return jsonify({'error': '分组不存在'}), 404
        
        # 检查权限
        refrigerator, error = check_refrigerator_access(user, group.refrigerator_id, require_edit=True)
        if error:
            return jsonify({'error': error}), 403 if '无权' in error else 404
        
        if 'name' in data:
            group.name = data['name']
        
        db.session.commit()
        
        return jsonify({
            'message': '分组更新成功',
            'group': group.to_dict()
        }), 200
        
    except Exception as e:
        db.session.rollback()
        return jsonify({'error': str(e)}), 500

@item_bp.route('/groups/<int:group_id>', methods=['DELETE'])
@require_auth
def delete_group(group_id):
    """删除分组"""
    try:
        user = request.current_user
        
        group = Group.query.get(group_id)
        if not group:
            return jsonify({'error': '分组不存在'}), 404
        
        # 检查权限
        refrigerator, error = check_refrigerator_access(user, group.refrigerator_id, require_edit=True)
        if error:
            return jsonify({'error': error}), 403 if '无权' in error else 404
        
        # 将该分组下的物品的group_id设为None
        items = Item.query.filter_by(group_id=group_id).all()
        for item in items:
            item.group_id = None
        
        db.session.delete(group)
        db.session.commit()
        
        return jsonify({'message': '分组删除成功'}), 200
        
    except Exception as e:
        db.session.rollback()
        return jsonify({'error': str(e)}), 500

