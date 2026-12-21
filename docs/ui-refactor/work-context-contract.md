# UI02 具体工作上下文契约

实现：public/ui/work-context.js。parseWorkContext(input, {expectedStoreId?, expectedTaskVersion?}) → 冻结的 WorkContext；encodeWorkContext(context) → #work= 百分号编码 JSON。

必填：storeId、domain、objectType、objectId、taskId、taskVersion（正安全整数）、contextVersion（不透明来源版本）、asOf（带时区 ISO 时间）、sourceRef。可选：runId、workflowVersion、agentConfigVersion；未获得保持 null，不推断。

domain：market/product/sales/supply/delivery/finance。旧对象与专业记录通过来源映射，不能根据标题或 SKU 自动合并；sourceRef 保留原权威命名空间，跨来源 taskId 不能直接视为同一事项。

错误：INVALID_WORK_CONTEXT（结构/枚举/版本/时间缺失或非法），STORE_MISMATCH（当前店铺不符），VERSION_CONFLICT（预期任务版本不符）。未知字段拒绝，防止把 UI 任意参数当运行命令。文本字段作为数据处理，不产生 HTML，也不包含凭据。

ID 责任：objectId 是业务对象，不等于 taskId；同对象可多任务，同任务可多 run。业务相关版本属于原权威，本模块不分配或递增版本。asOf 是来源更新时间，不是动作已发生证明，陈旧判断由 UI03 按具体源要求处理。

深链接只用于定位，不是授权票据。每次读取/写操作仍以现有后端身份、店铺、对象和有效授权检查为准。直接打开旧路由继续支持；跨视角、刷新与返回沿用同一上下文，不能自动创建任务或重跑动作。
