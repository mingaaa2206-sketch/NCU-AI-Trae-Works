# 县域助农 · 3 分钟直播工作台

让老家有特产的农户，今晚就能开一场 3 分钟直播：**选特产 → 出可照读脚本 → 模拟客服问答**。

不承诺销量，不虚构产地。

## 功能

- 三栏工作台：选品卡（产地/价格/规格/发货/售后）、3 分钟脚本、客服问答。
- 选品联动脚本；**现场改价，中间脚本与右边客服回答实时同步**。
- 4 段式脚本可直接照读，支持**提词模式（全屏大字）**与**语音播报**（Web Speech，离线可用）。
- 客服问答覆盖**价格 / 发货 / 售后**；AI 超时或断网自动回落本地兜底。
- 合规词库自动检查脚本与回答，命中极限词自动替换。

## 运行

直接双击 `index.html` 即可（纯静态、无需构建）。

或起一个本地服务：

```bash
python3 -m http.server 8000
# 打开 http://localhost:8000/index.html
```

## 目录

```
index.html
css/style.css
js/app.js                      页面逻辑（A：主理 / 页面架构）
js/ai.js                       AI + 语音接入层（C 预留，当前为可用的离线兜底实现）
js/data/products.js            特产数据（B：助农数据）
js/data/scriptTemplates.js     4 段式脚本模板（B）
js/data/qaFallback.js          价格/发货/售后 本地兜底问答（B）
js/data/complianceCheck.js     合规词库与替换规则（B）
```

## 接入真实大模型

在 `index.html` 中于脚本加载前设置：

```js
window.AGRI_CONFIG = { aiEndpoint: 'https://your-api/chat' };
```

接口：`POST` JSON `{ question, product }` → 返回 `{ answer | reply: string, basis?: string }`。
4 秒内未返回或报错，自动回落到本地兜底问答。

## 说明

- 价格、发货时效为演示数据，产地信息以商家实供为准，不承诺销量。
- 仓库各分支中未找到 C 的原始 AI/语音代码，`js/ai.js` 为本项目整合时补齐的可运行实现。
