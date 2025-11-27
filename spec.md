

## 📘 Never-miss-a-wordChrome 插件需求&技术文档

# **“实时翻译 + 生词本 + Anki 集成插件”**

---

# ## 1. 产品简介

### **1.1 产品目标**

实现一个 Chrome 插件，基于 LLM 对选中的文本进行实时翻译，并允许用户将单词/句子加入生词本，同时支持云端同步与一键导入 Anki。

### **1.2 产品定位**

* 面向英语阅读、学习场景的沉浸式辅助工具
* 轻量、现代、极简
* 高效加入生词本
* 自动与 Supabase 同步
* 一键导入到 Anki（支持用户自定义 Note Type）

### **1.3 使用场景**

* 用户在网页阅读时遇到不懂的单词或句子
* 选中即可翻译，并判断是否加入生词本
* 在管理页面查看和编辑生词
* 最终同步或导入到 Anki 用于复习

---

# ## 2. 核心功能总览

### **2.1 自动弹出的翻译浮窗**

* 用户选中文本 ➝ 触发翻译（快捷键或右键菜单）
* 浮窗展示翻译与其他辅助信息
* 可一键添加到生词本

### **2.2 生词本管理**

* 支持搜索、筛选、标签过滤
* 支持批量删除、批量编辑标签
* 支持分页
* 支持扩展信息折叠展开

### **2.3 Anki 一键导入**

* 自动生成 Note，根据字段映射入库
* 支持用户自定义 Deck、Note Type
* 支持自定义字段映射
* 支持导入结果摘要

### **2.4 设置页面**

* LLM 服务切换 + API Key 配置
* 显示设置（音标、例句、英英解释开关）
* 翻译 prompt 自定义
* 多语言 UI（中文/英文）
* 自定义快捷键
* 同步开关

### **2.5 Supabase 同步**

* 默认本地存储
* 用户登录后可同步到 Supabase
* 支持本地缓存后批量同步
* 支持 sync_status 标记

### **2.6 多语言 UI**

* 支持中文/英文切换
* UI 与翻译内容语言保持一致

---

# ## 3. 用户流程（User Flow）

### **3.1 文本翻译流程**

1. 用户选中页面文本
2. 按默认快捷键（例如：`Alt+T`）或右键菜单“翻译”
3. 显示加载状态
4. LLM 返回 JSON
5. 浮窗生成并展示翻译
6. 用户可选择加入生词本

### **3.2 添加到生词本流程**

1. 用户点击“添加到生词本”
2. 数据写入本地
3. 若 Supabase 可用：同步并更新 sync_status
4. 若不可用：提示“云端同步失败，但已保存在本地”

### **3.3 编辑与管理生词**

* 用户进入生词本页面
* 执行筛选/搜索
* 点击单条可查看细节
* 批量选中可执行删除/标签修改

### **3.4 Anki 导入流程**

1. 用户点击“一键导入到 Anki”
2. 检测 Anki Connect 是否可用
3. 写入 Note
4. 显示导入日志（成功/失败数量）

### **3.5 登录同步流程**

* 未登录：只用本地存储
* 登录后：本地数据 push 到 Supabase
* 后续新增内容都会自动同步

---

# ## 4. UI 规格

---

## **4.1 翻译浮窗**

### **外观**

* 极简、现代风格
* 浅色/深色主题切换
* 圆角、轻微阴影
* 有渐隐出现动画
* 支持拖拽移动位置
* 点击浮窗外关闭

### **布局结构（四个模块）**

1. **顶部 — 原文区域**
2. **主要内容 — 翻译区域**
3. **附加信息（折叠）**
4. **底部操作按钮**

   * 加入生词本
   * 复制翻译
   * 设置入口

### **加载 & 更新行为**

* 若用户快速多次选择文本：

  * 显示 loading 骨架屏
  * 有防抖
  * 自动更新内容（不会生成多个浮窗）

---

## **4.2 生词本管理页面**

### **上方工具栏**

* 搜索框
* 标签筛选
* 下拉筛选
* 全选 / 取消全选
* 批量删除
* 批量标签管理

### **单条生词记录卡片**

* 单词/句子
* 翻译
* 标签
* 扩展信息折叠按钮（例句、音标、相似词）

### **分页**

* 默认每页 20 条
* 支持跳页

---

## **4.3 设置页面**

### 分为多个 Tab：

1. **LLM 配置**
2. **翻译与显示设置**
3. **生词本设置**
4. **快捷键设置**
5. **语言设置（中/英）**
6. **同步设置（Supabase）**

每项附带简短帮助说明。

---

# ## 5. 技术架构

---

## **5.1 插件结构（Manifest V3）**

```
/src
  /content-scripts
  /background
  /popup
  /options
  /libs
  /styles
manifest.json
```

---

## **5.2 各模块职责**

### **Content Script**

* 监听用户选中内容
* 注入浮窗 UI
* 与 background 通信
* 发送 LLM 请求
* 渲染翻译结果

### **Background Service Worker**

* 调用 LLM Provider API
* 管理重试与优先级切换
* 写入本地数据库
* 同步到 Supabase
* 与 Anki Connect 通信

### **Popup**

* 插件入口界面（简化）
* 显示基础信息或快速入口

### **Options（设置页面）**

* 配置管理
* LLM 配置
* 本地和云端的设置同步

---

## **5.3 架构示意图（ASCII）**

```
[User Action] 
     |
     v
[Content Script] -- highlight -> trigger
     |
     v
[Background Service Worker]
     |       \
     |        \--> [LLM Provider API]
     |                |
     |                v
     |<- JSON result -/
     |
     v
[Content Script] -- render floating window
     |
     v
[Add to Vocab]
     |
     v
[Local DB] <--> [Supabase Sync]
 
[Export to Anki]
     |
     v
[Anki Connect API]
```

---

# ## 6. LLM 交互规范

---

## **6.1 Prompt 基础要求**

* JSON 格式输出
* 不包含多余文本
* 严格遵循字段格式
* 支持用户自定义 prompt（句子翻译用）

---

## **6.2 上下文策略**

* 默认只发送选中句
* 用户可设置前后 N 句
* 发送源语言/目标语言
* 不发送页面信息
* 没有长度限制

---

## **6.3 LLM 返回 JSON（单词）**

```json
{
  "type": "word",
  "word": "example",
  "translation": "例子；示例",
  "definition_en": "a thing that shows what something is like",
  "context_sentence": "This is an example sentence.",
  "context_sentence_translation": "这是一个示例句子。",
  "similar_words": ["sample", "instance", "case"],
  "phonetic": "/ɪgˈzɑːmpəl/"
}
```

---

## **6.4 LLM 返回 JSON（句子）**

```json
{
  "type": "sentence",
  "sentence": "This is an example sentence.",
  "sentence_translation_literal": "这是一个示例句子。",
  "sentence_translation_natural": "这是一个很典型的例句。",
  "keywords": ["example", "sentence"],
  "context": ""
}
```

---

# ## 7. 数据结构（Supabase Schema）

---

## **7.1 表：`vocab_items`**

| 字段名         | 类型     | 说明                      |
| ----------- | ------ | ----------------------- |
| id          | uuid   | 主键                      |
| user_id     | text   | 用户 ID                   |
| type        | text   | `"word"` 或 `"sentence"` |
| source_text | text   | 原文                      |
| translation | text   | 翻译                      |
| tags        | text[] | 标签数组                    |
| meta        | jsonb  | 序号、时间等                  |

### **单词字段**

| 字段名                          | 类型     |
| ---------------------------- | ------ |
| word                         | text   |
| definition_en                | text   |
| context_sentence             | text   |
| context_sentence_translation | text   |
| phonetic                     | text   |
| similar_words                | text[] |

### **句子字段**

| 字段名                          | 类型     |
| ---------------------------- | ------ |
| sentence                     | text   |
| sentence_translation_literal | text   |
| sentence_translation_natural | text   |
| keywords                     | text[] |
| context                      | text   |

### **同步相关**

| 字段名          | 类型      | 描述            |           |          |               |
| ------------ | ------- | ------------- | --------- | -------- | ------------- |
| sync_status  | text    | `"local_only" | "pending" | "synced" | "sync_error"` |
| is_deleted   | boolean | 软删除           |           |          |               |
| anki_note_id | text    | 可选            |           |          |               |

---

# ## 8. Anki Connect 集成规范

---

## **8.1 Note Type（统一，用户可修改）**

字段：

* Word / Sentence（原文）
* Meaning / Translation
* Definition_EN
* Context Sentence
* Keywords
* Tags
* Meta（唯一标识）

---

## **8.2 默认卡片布局**

### **正面**

* 只显示原文（单词或句子）

### **背面**

* 所有其他字段按顺序排布
* 极简现代风格排版（CSS）

---

## **8.3 导入与异常处理**

* 自动检测 Anki Connect 是否可用
* 可导入重复单词（依赖 Meta 区分）
* 失败/成功数量汇总显示

---

# ## 9. 权限与安全

---

## **9.1 Chrome 权限（必须）**

* `activeTab`
* `scripting`
* `contextMenus`
* `storage`
* `clipboardWrite`
* `clipboardRead`
* `notifications`
* `webRequest`（如需要特殊 header）

---

## **9.2 数据安全策略**

* 选中文本：仅用于翻译，不自动存储
* 生词本：用户点击后才存储
* API Key：仅本地加密保存
* 免费额度：限制使用频率

---

## **9.3 Supabase RLS**

* 启用 Row-Level Security
* 用户仅能访问自己的数据
* 未登录则只使用本地存储

---

# ## 10. 错误处理与重试策略

---

### **LLM 请求失败**

* 简短提示：“翻译失败，请稍后重试”
* 自动重试 2 次
* 再失败自动切换到下一个 LLM 服务
* 免费额度用完：提示用户配置 API Key

### **Supabase 同步失败**

* 提示：“云端同步失败，但已保存在本地”
* item 显示 sync_error 标记

### **Anki Connect 异常**

* 弹框提示：“请打开 Anki 并启用 Anki Connect 插件”
* 显示导入摘要（成功/失败条数）

---

# ## 11. 设置页规范

---

### **LLM 配置**

* 多服务切换（OpenAI / Claude / DeepSeek / OpenRouter）
* 用户可输入 API Key
* 支持免费额度
* 服务优先级可调整

### **翻译与显示设置**

* 翻译语言
* 用户自定义 prompt
* 音标、例句、英英解释开关

### **生词本设置**

* 默认标签
* 导入/导出设置

### **快捷键**

* 自定义
* 默认（例如 `Alt+T`）

### **语言设置**

* 中文 / 英文

### **同步**

* 登录后启用云端同步
* 支持导入/导出设置
