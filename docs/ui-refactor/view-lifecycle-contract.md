# UI06 页面生命周期

mountView(root, context, {signal}) → {context,signal,dispose,invalidate,hasUnsavedChanges,setUnsavedChanges,isCurrent,guard,transition}。

同一 DOM 挂载点只保留一个活动视图；新挂载先清理旧视图、取消旧请求、清空受保护内容。guard 应包住异步请求完成后的 DOM 提交，不应把整个异步加载函数包进去后误认为后续写入自动受保护。

普通导航有未保存内容时，transition 返回 UNSAVED_CHANGES，不改变当前上下文。用户明确放弃后才允许切换；身份失效、撤权等安全变化必须 invalidate，无条件清掉敏感节点与草稿标记。需要保留的未知外部操作只保留原业务操作 ID 与上下文引用，由原运行时回读，不把凭据或内容塞进 localStorage。

dispose 可重复调用，旧控制器不能清理后来挂载的视图。所有者、店铺和任务/版本关联沿 UI02，不从浏览器全局标题推断。原 CEO 组件的会话清理暂不改写，本模块供新工作区调用，避免破坏已验证旧页。
