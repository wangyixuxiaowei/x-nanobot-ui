# nanobot-ui 会话管理功能开发完成

## 已开发的功能

### 1. 后端 API (Python/FastAPI)

#### 新增文件
- `backend/nanobot_ui/api/sessions.py` - 会话管理 API 路由

#### 扩展文件
- `backend/nanobot_ui/services/nanobot_service.py` - 添加会话管理方法
- `backend/nanobot_ui/api/chat.py` - 支持 session_key 参数

#### API 接口
```
POST   /api/sessions              - 创建新会话
GET    /api/sessions              - 获取会话列表（支持搜索、分页）
GET    /api/sessions/recent       - 获取最近会话
GET    /api/sessions/{key}        - 获取会话详情（含消息）
PUT    /api/sessions/{key}        - 更新会话（重命名）
DELETE /api/sessions/{key}        - 删除会话
DELETE /api/sessions/batch        - 批量删除
POST   /api/sessions/{key}/stop   - 停止生成
```

### 2. 前端组件 (TypeScript/Lit)

#### 新增文件
- `frontend/src/components/session-selector.ts` - 会话选择器下拉框组件
- `frontend/src/pages/sessions-page.ts` - 会话管理页面

#### 扩展文件
- `frontend/src/services/api.ts` - 添加会话相关 API 方法
- `frontend/src/pages/chat-page.ts` - 集成会话选择器、停止按钮、工具栏
- `frontend/src/components/sidebar.ts` - 添加"会话管理"导航项
- `frontend/src/main.ts` - 添加会话管理页面路由

#### 界面功能
1. **对话页面**
   - 顶部工具栏：会话选择器下拉框 + 新建会话按钮
   - 刷新按钮：重新加载当前会话历史
   - 清空按钮：清空当前会话并创建新会话
   - 停止按钮：AI 生成时显示，可中断生成

2. **会话管理页面**
   - 搜索框：按标题搜索会话
   - 会话表格：显示标题、消息数、创建/更新时间
   - 分页：支持翻页浏览
   - 批量操作：多选删除
   - 单条操作：查看、删除

### 3. 样式更新
- `frontend/index.html` - 添加 CSS 变量（danger-hover, danger-color-light, accent-color-light, border-color-light）

## 功能使用流程

### 新建会话
1. 在对话页面点击工具栏的「+ 新会话」按钮
2. 或点击会话选择器下拉框中的「新建会话」

### 切换会话
1. 点击工具栏的会话选择器下拉框
2. 选择要切换的会话

### 查看所有会话
1. 点击左侧导航「会话管理」
2. 或在会话选择器中点击「查看全部会话」

### 删除会话
1. 在会话管理页面，点击单条会话的删除按钮
2. 或使用多选框批量删除

### 停止生成
1. 当 AI 正在回复时，发送按钮会变成「停止」按钮
2. 点击即可中断生成

## 数据存储

会话数据存储在 nanobot 的 workspace 目录：
- 路径：`{workspace}/sessions/{session_key}.jsonl`
- 格式：JSON Lines，首行为 metadata，后续为消息记录

## 兼容性

- 保持原有配置、定时任务、状态页面功能不变
- 聊天功能现在与会话系统关联，每条消息都会保存到对应会话
- 向后兼容：未指定 session_key 时使用默认会话

## 待优化项（可选）

1. 会话重命名功能（API 已支持，UI 待添加）
2. 会话导出/导入
3. 消息搜索
4. WebSocket 实时消息推送
5. 消息编辑/重新生成
