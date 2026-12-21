// Scenario data for the gallery. The events are examples of the handoff protocol.
(() => {
  const actors = {
    human: { kind: 'human', id: 'demo-owner', label: '经营者' },
    ceo: { kind: 'ceo', id: 'ceo-agent', label: 'CEO Agent' },
    inventory: { kind: 'agent', id: 'purchase-inventory', label: '采购库存 Agent' },
    design: { kind: 'agent', id: 'ae-product-design', label: '速卖通产品设计 Agent' },
  };

  function makeEvents(runId, taskId, entries) {
    const eventId = seq => `${runId}-${String(seq).padStart(2, '0')}`;
    return entries.map(([time, type, from, to, note, payload, parent, evidence], index) => ({
      schemaVersion: '1.0', eventId: eventId(index + 1), runId, seq: index + 1,
      ts: `2026-11-20T${time}:00+08:00`, type, from: actors[from], to: actors[to], taskId,
      parentEventId: parent ? eventId(parent) : null, note, payload, evidence: evidence ?? [],
    }));
  }

  const stock = { kind: 'db-row', ref: 'demo:inventory/400370/INSERT-S/1030' };
  const draft = { kind: 'file', ref: 'demo:proposal/PO-027/v2' };

  globalThis.agentGroupDemo = [
    {
      route: 'agent-groups', title: '主力 SKU 销量下滑', subject: '纳物一店 · SKU INSERT-S',
      state: '待补素材版本', owner: actors.human.label, next: '提供当前已发布 Listing 的主图或已审素材版本，供商品设计复核。',
      action: ['production', '查看商品资料'],
      events: makeEvents('DEMO-R-SKU-018', 'DEMO-OPS-018', [
        ['10:30', 'INTENT', 'human', 'ceo', '判断这个 SKU 销量下滑后今天先处理什么。先查供给与商品资料。',
          { goal: '明确今天的工作顺序', constraints: ['不改价', '不发起推广'], scope: '400370 / INSERT-S' }],
        ['10:32', 'DELEGATED', 'ceo', 'inventory', '核对同截点实仓可用、确认在途和需求时点。',
          { objective: '核对实际现货能否覆盖近期需求', acceptance: '列出数量、到货时点和证据', permissionCeiling: '只读' }, 1],
        ['10:34', 'ACCEPTED', 'inventory', 'ceo', '已受理库存核对，预计 10:42 提供结论。', { eta: '10:42', missing: [] }, 2],
        ['10:42', 'DELIVERED', 'inventory', 'ceo', '可用现货 24 件，需求 48 件，确认在途 12 件晚于需求时点。',
          { artifacts: [stock.ref], selfClaim: '近期现货不足' }, 2, [stock]],
        ['10:44', 'DELEGATED', 'ceo', 'design', '优先处理供给，并行准备商品诊断。确认库存 Agent 可把已核对的 SKU 范围交给商品设计。',
          { objective: '核对同一 SKU 的已发布素材版本', acceptance: '列出依据和缺失资料', permissionCeiling: '只读', contextRefs: [stock.ref] }, 4],
        ['10:45', 'HANDOFF', 'inventory', 'design', '交付 SKU 范围、库存截点和供给约束。先做素材核对，推广安排待供给确认。',
          { ceoConfirmed: true, handoffPayload: { sku: 'INSERT-S', storeId: '400370', inventoryRef: stock.ref } }, 5, [stock]],
        ['10:47', 'ACCEPTED', 'design', 'ceo', '已收到采购库存 Agent 的资料，按 INSERT-S 核对素材。',
          { eta: '素材版本齐备后 15 分钟', missing: ['已发布主图版本'] }, 6],
        ['10:52', 'BLOCKED', 'design', 'ceo', '缺当前已发布主图的版本记录，请经营者补齐后再比对。',
          { reason: 'MISSING_DATA', detail: '当前主图或已审素材版本待补', blockingOn: '经营者提供可核对版本' }, 7],
      ]),
    },
    {
      route: 'agent-groups-purchase', title: '采购草稿 PD-027', subject: '纳物一店 · PO-027 · 草稿 v2',
      state: '待人工审批', owner: actors.human.label, next: '核对本次店小秘采购草稿创建范围，审批有效至 11:30。',
      action: ['approval', '打开采购草稿审批'],
      events: makeEvents('DEMO-R-PO-027', 'PO-027', [
        ['10:30', 'INTENT', 'human', 'ceo', '请核算缺口并准备草稿，创建店小秘草稿前提交审批。',
          { goal: '准备补货草稿', scope: '400370 / PO-027', constraints: ['正式下单和付款不在范围内'] }],
        ['10:32', 'DELEGATED', 'ceo', 'inventory', '按同截点库存与需求出建议，按 SKU 提供依据。',
          { objective: '形成补货建议', acceptance: '逐行能回查 SKU、数量和截点', permissionCeiling: '只读和本地草案' }, 1],
        ['10:35', 'ACCEPTED', 'inventory', 'ceo', '已受理补货核算，预计 10:42 交付建议。', { eta: '10:42' }, 2],
        ['10:42', 'DELIVERED', 'inventory', 'ceo', '交付 18 件补货建议，INSERT-S 12 件、INSERT-M 6 件。',
          { artifacts: [draft.ref], selfClaim: '补货建议已准备' }, 2, [draft]],
        ['10:44', 'HUMAN_GATE', 'ceo', 'human', '请确认是否允许按 PD-027 v2 创建店小秘采购草稿，逾时继续等待。',
          { question: '是否批准创建此版本的草稿？', options: ['批准', '退回'], impact: '仅创建店小秘待审核草稿', defaultIfIgnored: 'stall', deadline: '11:30' }, 4, [draft]],
      ]),
    },
  ];
})();
