from flask_sqlalchemy import SQLAlchemy
from datetime import datetime
from werkzeug.security import generate_password_hash, check_password_hash

db = SQLAlchemy()

class User(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    username = db.Column(db.String(80), unique=True, nullable=False)
    email = db.Column(db.String(120), unique=True, nullable=False)
    password_hash = db.Column(db.String(255), nullable=False)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    
    # 关系
    owned_refrigerators = db.relationship('Refrigerator', backref='owner', lazy=True, foreign_keys='Refrigerator.owner_id')
    transactions = db.relationship('Transaction', backref='user', lazy=True)

    def set_password(self, password):
        self.password_hash = generate_password_hash(password)

    def check_password(self, password):
        return check_password_hash(self.password_hash, password)

    def to_dict(self):
        return {
            'id': self.id,
            'username': self.username,
            'email': self.email,
            'created_at': self.created_at.isoformat() if self.created_at else None
        }

class Refrigerator(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(100), nullable=False)
    owner_id = db.Column(db.Integer, db.ForeignKey('user.id'), nullable=False)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    
    # 关系
    items = db.relationship('Item', backref='refrigerator', lazy=True, cascade='all, delete-orphan')
    groups = db.relationship('Group', backref='refrigerator', lazy=True, cascade='all, delete-orphan')
    shares = db.relationship('RefrigeratorShare', backref='refrigerator', lazy=True, cascade='all, delete-orphan')

    def to_dict(self):
        return {
            'id': self.id,
            'name': self.name,
            'owner_id': self.owner_id,
            'owner_username': self.owner.username if self.owner else None,
            'created_at': self.created_at.isoformat() if self.created_at else None
        }

class Group(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(100), nullable=False)
    refrigerator_id = db.Column(db.Integer, db.ForeignKey('refrigerator.id'), nullable=False)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    
    # 关系
    items = db.relationship('Item', backref='group', lazy=True)

    def to_dict(self):
        return {
            'id': self.id,
            'name': self.name,
            'refrigerator_id': self.refrigerator_id,
            'created_at': self.created_at.isoformat() if self.created_at else None
        }

class Item(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(100), nullable=False)
    quantity = db.Column(db.Float, nullable=False, default=0)
    unit = db.Column(db.String(50), nullable=False)
    unit_price = db.Column(db.Float, nullable=False)  # 单价
    refrigerator_id = db.Column(db.Integer, db.ForeignKey('refrigerator.id'), nullable=False)
    group_id = db.Column(db.Integer, db.ForeignKey('group.id'), nullable=True)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    
    # 关系
    transactions = db.relationship('Transaction', backref='item', lazy=True)

    @property
    def total_value(self):
        return self.quantity * self.unit_price

    def to_dict(self):
        return {
            'id': self.id,
            'name': self.name,
            'quantity': self.quantity,
            'unit': self.unit,
            'unit_price': self.unit_price,
            'total_value': self.total_value,
            'refrigerator_id': self.refrigerator_id,
            'group_id': self.group_id,
            'group_name': self.group.name if self.group else None,
            'created_at': self.created_at.isoformat() if self.created_at else None,
            'updated_at': self.updated_at.isoformat() if self.updated_at else None
        }

class Transaction(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    item_id = db.Column(db.Integer, db.ForeignKey('item.id'), nullable=False)
    user_id = db.Column(db.Integer, db.ForeignKey('user.id'), nullable=False)
    transaction_type = db.Column(db.String(20), nullable=False)  # 'consume' or 'add'
    quantity = db.Column(db.Float, nullable=False)
    unit_price = db.Column(db.Float, nullable=False)  # 记录当时的单价
    total_value = db.Column(db.Float, nullable=False)  # 总价值
    transaction_date = db.Column(db.DateTime, default=datetime.utcnow)
    is_reverted = db.Column(db.Boolean, default=False)  # 是否已撤销
    
    def to_dict(self):
        return {
            'id': self.id,
            'item_id': self.item_id,
            'item_name': self.item.name if self.item else None,
            'user_id': self.user_id,
            'username': self.user.username if self.user else None,
            'transaction_type': self.transaction_type,
            'quantity': self.quantity,
            'unit': self.item.unit if self.item else None,
            'unit_price': self.unit_price,
            'total_value': self.total_value,
            'transaction_date': self.transaction_date.isoformat() if self.transaction_date else None,
            'is_reverted': self.is_reverted
        }

class RefrigeratorShare(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    refrigerator_id = db.Column(db.Integer, db.ForeignKey('refrigerator.id'), nullable=False)
    user_id = db.Column(db.Integer, db.ForeignKey('user.id'), nullable=False)
    permission = db.Column(db.String(20), default='edit')  # 'view' or 'edit'
    shared_at = db.Column(db.DateTime, default=datetime.utcnow)
    
    # 关系
    user = db.relationship('User', backref='shared_refrigerators')

    def to_dict(self):
        return {
            'id': self.id,
            'refrigerator_id': self.refrigerator_id,
            'user_id': self.user_id,
            'username': self.user.username if self.user else None,
            'permission': self.permission,
            'shared_at': self.shared_at.isoformat() if self.shared_at else None
        }

