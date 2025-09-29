# 冰箱库存管理系统

一个功能完整的冰箱库存管理Web应用，支持物品记录、消耗/增加管理、日期统计、分组功能、用户登录和协作编辑。

## 功能特性

### 核心功能
- **用户管理**: 用户注册、登录、认证
- **冰箱管理**: 创建和管理多个冰箱
- **物品管理**: 添加、编辑、删除物品，支持自定义单位和价格
- **库存操作**: 消耗和增加物品，自动计算价格和更新库存
- **分组管理**: 按类别对物品进行分组管理
- **协作功能**: 分享冰箱给其他用户，支持协作编辑
- **交易记录**: 详细记录所有消耗和增加操作
- **统计分析**: 按日期查看消耗统计，支持图表展示
- **撤销功能**: 支持撤销错误的操作记录

### 技术特性
- **响应式设计**: 支持桌面和移动设备
- **实时更新**: 多用户协作时实时同步数据
- **数据持久化**: SQLite数据库存储
- **RESTful API**: 标准化的后端接口
- **现代化UI**: 基于Tailwind CSS和shadcn/ui组件

## 技术栈

### 后端
- **框架**: Flask (Python)
- **数据库**: SQLite
- **认证**: JWT Token
- **API**: RESTful设计

### 前端
- **框架**: React 18
- **构建工具**: Vite
- **样式**: Tailwind CSS
- **组件库**: shadcn/ui
- **图标**: Lucide React
- **图表**: Recharts
- **HTTP客户端**: Axios

## 项目结构

```
refrigerator-app/
├── src/                    # Flask后端源码
│   ├── main.py            # 应用入口
│   ├── models/            # 数据模型
│   ├── routes/            # API路由
│   ├── static/            # 静态文件（前端构建产物）
│   └── database/          # 数据库文件
├── refrigerator-frontend/ # React前端源码
│   ├── src/
│   │   ├── components/    # React组件
│   │   ├── hooks/         # 自定义Hooks
│   │   ├── lib/          # 工具库
│   │   └── App.jsx       # 主应用组件
│   ├── public/           # 公共资源
│   └── package.json      # 前端依赖
├── requirements.txt      # Python依赖
├── venv/                # Python虚拟环境
└── README.md            # 项目说明
```

## 快速开始

### 环境要求
- Python 3.8+
- Node.js 16+
- npm 或 pnpm

### 安装和运行

1. **克隆项目**
```bash
git clone <repository-url>
cd refrigerator-app
```

2. **设置后端**
```bash
# 激活虚拟环境
source venv/bin/activate

# 安装依赖
pip install -r requirements.txt

# 运行后端服务
python src/main.py
```

3. **设置前端**（开发模式）
```bash
cd refrigerator-frontend

# 安装依赖
pnpm install

# 运行开发服务器
pnpm run dev
```

4. **构建前端**（生产模式）
```bash
cd refrigerator-frontend

# 构建前端
pnpm run build

# 复制构建产物到后端静态目录
cp -r dist/* ../src/static/
```

### 访问应用

- 开发模式: http://localhost:3000 (前端) + http://localhost:5000 (后端)
- 生产模式: http://localhost:5000 (集成模式)

## API文档

### 认证接口
- `POST /api/auth/register` - 用户注册
- `POST /api/auth/login` - 用户登录

### 冰箱管理
- `GET /api/refrigerators` - 获取用户冰箱列表
- `POST /api/refrigerators` - 创建新冰箱
- `PUT /api/refrigerators/{id}` - 更新冰箱信息
- `DELETE /api/refrigerators/{id}` - 删除冰箱

### 物品管理
- `GET /api/items` - 获取物品列表
- `POST /api/items` - 添加新物品
- `PUT /api/items/{id}` - 更新物品信息
- `DELETE /api/items/{id}` - 删除物品

### 交易记录
- `GET /api/transactions` - 获取交易记录
- `POST /api/transactions` - 创建交易记录
- `POST /api/transactions/{id}/revert` - 撤销交易

### 分享功能
- `POST /api/refrigerators/{id}/share` - 分享冰箱
- `DELETE /api/refrigerators/{id}/share/{user_id}` - 取消分享

## 使用说明

### 1. 注册和登录
- 首次使用需要注册账户
- 使用用户名和密码登录系统

### 2. 创建冰箱
- 登录后点击"新建冰箱"
- 输入冰箱名称（如：家用冰箱、办公室冰箱）

### 3. 管理物品
- 在冰箱中添加物品，设置名称、数量、单位和价格
- 可以创建分组来分类管理物品
- 支持编辑和删除物品

### 4. 库存操作
- 点击"消耗"按钮记录物品使用
- 点击"增加"按钮记录物品补充
- 系统自动计算价格和更新库存

### 5. 分享协作
- 点击"分享管理"按钮
- 输入要分享的用户名
- 被分享用户可以查看和编辑冰箱

### 6. 查看统计
- 在"统计"标签页查看消耗趋势
- 支持按日期范围筛选
- 提供图表和详细记录

### 7. 撤销操作
- 在交易记录中点击撤销按钮
- 可以撤销错误的消耗或增加操作

## 部署说明

### 本地部署
1. 按照"快速开始"部分的说明设置环境
2. 构建前端并复制到后端静态目录
3. 运行Flask应用即可

### 云端部署
- 支持部署到各种云平台（Heroku、Railway、Vercel等）
- 需要配置环境变量和数据库连接
- 前端可以单独部署到CDN

## 开发说明

### 添加新功能
1. 后端：在`src/routes/`中添加新的路由文件
2. 前端：在`refrigerator-frontend/src/components/`中添加新组件
3. 数据库：在`src/models/`中定义新的数据模型

### 自定义样式
- 修改`refrigerator-frontend/src/App.css`
- 使用Tailwind CSS类名进行样式定制

### API扩展
- 在对应的路由文件中添加新的端点
- 更新前端API调用代码

## 许可证

MIT License

## 贡献

欢迎提交Issue和Pull Request来改进这个项目。

## 联系方式

如有问题或建议，请通过GitHub Issues联系。

