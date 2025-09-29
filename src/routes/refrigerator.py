from flask import Blueprint, request, jsonify
from src.models.models import db, Refrigerator, RefrigeratorShare, User
from src.routes.auth import require_auth

refrigerator_bp = Blueprint('refrigerator', __name__)

@refrigerator_bp.route('', methods=['GET'])
@require_auth
def get_refrigerators():
    """获取用户的所有冰箱（拥有的和被分享的）"""
    try:
        user = request.current_user
        
        # 获取用户拥有的冰箱
        owned_refrigerators = Refrigerator.query.filter_by(owner_id=user.id).all()
        
        # 获取被分享给用户的冰箱
        shared_refrigerator_ids = db.session.query(RefrigeratorShare.refrigerator_id).filter_by(user_id=user.id).all()
        shared_refrigerator_ids = [r[0] for r in shared_refrigerator_ids]
        shared_refrigerators = Refrigerator.query.filter(Refrigerator.id.in_(shared_refrigerator_ids)).all()
        
        result = {
            'owned': [r.to_dict() for r in owned_refrigerators],
            'shared': [r.to_dict() for r in shared_refrigerators]
        }
        
        return jsonify(result), 200
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@refrigerator_bp.route('', methods=['POST'])
@require_auth
def create_refrigerator():
    """创建新冰箱"""
    try:
        user = request.current_user
        data = request.get_json()
        name = data.get('name')
        
        if not name:
            return jsonify({'error': '冰箱名称是必填项'}), 400
        
        refrigerator = Refrigerator(name=name, owner_id=user.id)
        db.session.add(refrigerator)
        db.session.commit()
        
        return jsonify({
            'message': '冰箱创建成功',
            'refrigerator': refrigerator.to_dict()
        }), 201
        
    except Exception as e:
        db.session.rollback()
        return jsonify({'error': str(e)}), 500

@refrigerator_bp.route('/<int:refrigerator_id>', methods=['GET'])
@require_auth
def get_refrigerator(refrigerator_id):
    """获取特定冰箱详情"""
    try:
        user = request.current_user
        
        refrigerator = Refrigerator.query.get(refrigerator_id)
        if not refrigerator:
            return jsonify({'error': '冰箱不存在'}), 404
        
        # 检查权限
        if refrigerator.owner_id != user.id:
            share = RefrigeratorShare.query.filter_by(
                refrigerator_id=refrigerator_id,
                user_id=user.id
            ).first()
            if not share:
                return jsonify({'error': '无权访问此冰箱'}), 403
        
        return jsonify(refrigerator.to_dict()), 200
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@refrigerator_bp.route('/<int:refrigerator_id>', methods=['PUT'])
@require_auth
def update_refrigerator(refrigerator_id):
    """更新冰箱信息"""
    try:
        user = request.current_user
        data = request.get_json()
        
        refrigerator = Refrigerator.query.get(refrigerator_id)
        if not refrigerator:
            return jsonify({'error': '冰箱不存在'}), 404
        
        # 只有所有者可以更新冰箱信息
        if refrigerator.owner_id != user.id:
            return jsonify({'error': '只有冰箱所有者可以更新冰箱信息'}), 403
        
        if 'name' in data:
            refrigerator.name = data['name']
        
        db.session.commit()
        
        return jsonify({
            'message': '冰箱更新成功',
            'refrigerator': refrigerator.to_dict()
        }), 200
        
    except Exception as e:
        db.session.rollback()
        return jsonify({'error': str(e)}), 500

@refrigerator_bp.route('/<int:refrigerator_id>', methods=['DELETE'])
@require_auth
def delete_refrigerator(refrigerator_id):
    """删除冰箱"""
    try:
        user = request.current_user
        
        refrigerator = Refrigerator.query.get(refrigerator_id)
        if not refrigerator:
            return jsonify({'error': '冰箱不存在'}), 404
        
        # 只有所有者可以删除冰箱
        if refrigerator.owner_id != user.id:
            return jsonify({'error': '只有冰箱所有者可以删除冰箱'}), 403
        
        db.session.delete(refrigerator)
        db.session.commit()
        
        return jsonify({'message': '冰箱删除成功'}), 200
        
    except Exception as e:
        db.session.rollback()
        return jsonify({'error': str(e)}), 500

@refrigerator_bp.route('/<int:refrigerator_id>/share', methods=['POST'])
@require_auth
def share_refrigerator(refrigerator_id):
    """分享冰箱给其他用户"""
    try:
        user = request.current_user
        data = request.get_json()
        username = data.get('username')
        permission = data.get('permission', 'edit')
        
        if not username:
            return jsonify({'error': '用户名是必填项'}), 400
        
        refrigerator = Refrigerator.query.get(refrigerator_id)
        if not refrigerator:
            return jsonify({'error': '冰箱不存在'}), 404
        
        # 只有所有者可以分享冰箱
        if refrigerator.owner_id != user.id:
            return jsonify({'error': '只有冰箱所有者可以分享冰箱'}), 403
        
        # 查找要分享给的用户
        target_user = User.query.filter_by(username=username).first()
        if not target_user:
            return jsonify({'error': '用户不存在'}), 404
        
        # 检查是否已经分享过
        existing_share = RefrigeratorShare.query.filter_by(
            refrigerator_id=refrigerator_id,
            user_id=target_user.id
        ).first()
        
        if existing_share:
            return jsonify({'error': '已经分享给该用户'}), 400
        
        # 创建分享记录
        share = RefrigeratorShare(
            refrigerator_id=refrigerator_id,
            user_id=target_user.id,
            permission=permission
        )
        
        db.session.add(share)
        db.session.commit()
        
        return jsonify({
            'message': '冰箱分享成功',
            'share': share.to_dict()
        }), 201
        
    except Exception as e:
        db.session.rollback()
        return jsonify({'error': str(e)}), 500

@refrigerator_bp.route('/<int:refrigerator_id>/shares', methods=['GET'])
@require_auth
def get_refrigerator_shares(refrigerator_id):
    """获取冰箱的分享列表"""
    try:
        user = request.current_user
        
        refrigerator = Refrigerator.query.get(refrigerator_id)
        if not refrigerator:
            return jsonify({'error': '冰箱不存在'}), 404
        
        # 只有所有者可以查看分享列表
        if refrigerator.owner_id != user.id:
            return jsonify({'error': '只有冰箱所有者可以查看分享列表'}), 403
        
        shares = RefrigeratorShare.query.filter_by(refrigerator_id=refrigerator_id).all()
        
        return jsonify([share.to_dict() for share in shares]), 200
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@refrigerator_bp.route('/<int:refrigerator_id>/unshare/<int:user_id>', methods=['DELETE'])
@require_auth
def unshare_refrigerator(refrigerator_id, user_id):
    """取消分享冰箱"""
    try:
        user = request.current_user
        
        refrigerator = Refrigerator.query.get(refrigerator_id)
        if not refrigerator:
            return jsonify({'error': '冰箱不存在'}), 404
        
        # 只有所有者可以取消分享
        if refrigerator.owner_id != user.id:
            return jsonify({'error': '只有冰箱所有者可以取消分享'}), 403
        
        share = RefrigeratorShare.query.filter_by(
            refrigerator_id=refrigerator_id,
            user_id=user_id
        ).first()
        
        if not share:
            return jsonify({'error': '分享记录不存在'}), 404
        
        db.session.delete(share)
        db.session.commit()
        
        return jsonify({'message': '取消分享成功'}), 200
        
    except Exception as e:
        db.session.rollback()
        return jsonify({'error': str(e)}), 500

