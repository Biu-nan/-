// Local walkthrough only. It uses no business API, credentials, or external writes.
globalThis.createPurchaseWalkthrough = function createPurchaseWalkthrough(storage, clock = Date.now) {
  const key = 'yikua-gallery-purchase-027-v1';
  const taskId = 'PO-027';
  const draftId = 'PD-027';
  const storeId = '400370';
  const skus = ['INSERT-S', 'INSERT-M'];
  const initialRows = [12, 6];
  const editable = new Set(['draft', 'pending', 'approved']);
  const eventTypes = new Set(['saved','requested','approved','returned','unknown','readback','verified']);
  const validQuantity = value => Number.isSafeInteger(value) && value > 0;
  const validBatch = values => Array.isArray(values) && values.length === skus.length && values.every(validQuantity);
  const validVersion = value => Number.isSafeInteger(value) && value >= 2;
  const event = (type, version, detail = '') => ({ type, version, detail, at: new Date(clock()).toISOString() });
  const fresh = () => ({ version: 2, quantities: initialRows, edits: initialRows.map(String), nextRequest: 1, request: null, operation: null, checked: false, events: [event('saved', 2)] });
  let state = fresh();
  try {
    const saved = JSON.parse(storage?.getItem(key) ?? 'null');
    const validRequest = request => !request || (/^DEMO-APR-027-\d+$/.test(request.id) && request.version === saved.version &&
      validBatch(request.quantities) && Number.isFinite(request.expiresAt) && typeof request.approved === 'boolean');
    const validReceipt = receipt => !receipt || (receipt.id === `DEMO-DXM-D027-v${saved.version}` && receipt.storeId === storeId &&
      receipt.version === saved.version && validBatch(receipt.quantities));
    const validOperation = operation => !operation || (saved.request?.approved && operation.id === `DEMO-OP-027-v${saved.version}` &&
      operation.version === saved.version && validReceipt(operation.receipt));
    if (saved && validVersion(saved.version) && validBatch(saved.quantities) &&
        saved.edits?.length === skus.length && saved.edits.every(value => typeof value === 'string') &&
        Number.isSafeInteger(saved.nextRequest) && saved.nextRequest > 0 && validRequest(saved.request) && validOperation(saved.operation) &&
        typeof saved.checked === 'boolean' && (!saved.checked || saved.operation?.receipt) &&
        Array.isArray(saved.events) && saved.events.every(entry => entry && eventTypes.has(entry.type) && validVersion(entry.version) &&
          typeof entry.detail === 'string' && Number.isFinite(Date.parse(entry.at)))) state = saved;
  } catch { /* An unavailable tab cache does not prevent the preview from working. */ }

  function commit(change, type, detail) {
    state = { ...state, ...change };
    if (type) state.events = [...state.events, event(type, state.version, detail)];
    try { storage?.setItem(key, JSON.stringify(state)); } catch { /* Continue in memory. */ }
    return { ok: true };
  }

  function getState() {
    const expired = Boolean(state.request && state.request.expiresAt <= clock());
    const stage = state.checked ? 'verified' : state.operation?.receipt ? 'readback' : state.operation ? 'unknown'
      : state.request?.approved && !expired ? 'approved' : state.request && !expired ? 'pending' : 'draft';
    const dirty = state.edits.some((value, index) => value !== String(state.quantities[index]));
    return { ...structuredClone(state), taskId, draftId, storeId, skus: [...skus], stage, dirty, expired, canEdit: editable.has(stage) };
  }

  function validate() {
    const issue = state.edits.findIndex(value => !/^\d+$/.test(value) || !validQuantity(Number(value)));
    return issue === -1 ? { ok: true } : { ok: false, message: `${skus[issue]} 的数量须为正整数。`, index: issue };
  }

  function unchangedVersion(version) {
    return version === state.version;
  }

  function requestMatches(id) {
    return state.request?.id === id && state.request.version === state.version &&
      state.request.quantities.every((quantity, index) => quantity === state.quantities[index]);
  }

  function apply(action, { version, requestId, operationId, index, value, checks } = {}) {
    if (!unchangedVersion(version)) return { ok: false, message: '草稿已换版，请查看当前版本再操作。' };
    const { stage, dirty, canEdit } = getState();
    if (action === 'edit' && canEdit && Number.isInteger(index) && index >= 0 && index < skus.length && typeof value === 'string') {
      const edits = [...state.edits];
      edits[index] = value.slice(0, 16);
      return commit({ edits });
    }
    if (action === 'reset' && canEdit) return commit({ edits: state.quantities.map(String) });
    if (action === 'save' && canEdit) {
      const validity = validate();
      if (!validity.ok || !dirty) return validity;
      const quantities = state.edits.map(Number);
      const invalidated = state.request?.id;
      if (quantities.every((quantity, index) => quantity === state.quantities[index])) return commit({ edits: quantities.map(String) });
      return commit({ quantities, edits: quantities.map(String), version: state.version + 1, request: null }, 'saved', invalidated ?? '');
    }
    if (dirty && ['request', 'approve', 'submit'].includes(action)) return { ok: false, message: '有未保存的改量。请先保存或恢复已保存数量。' };
    if (action === 'request' && stage === 'draft') {
      const request = { id: `DEMO-APR-027-${state.nextRequest}`, version: state.version, quantities: [...state.quantities], expiresAt: clock() + 60 * 60 * 1000, approved: false };
      return commit({ request, nextRequest: state.nextRequest + 1 }, 'requested', request.id);
    }
    if (action === 'approve' && stage === 'pending' && requestMatches(requestId)) {
      return commit({ request: { ...state.request, approved: true } }, 'approved', requestId);
    }
    if (action === 'return' && stage === 'pending' && requestMatches(requestId)) {
      return commit({ request: null }, 'returned', requestId);
    }
    if (action === 'submit' && stage === 'approved' && requestMatches(requestId)) {
      const operation = { id: `DEMO-OP-027-v${state.version}`, version: state.version, receipt: null };
      return commit({ operation }, 'unknown', operation.id);
    }
    if (action === 'lookup' && stage === 'unknown' && state.operation.id === operationId) {
      const receipt = { id: `DEMO-DXM-D027-v${state.version}`, storeId, version: state.version, quantities: [...state.request.quantities] };
      return commit({ operation: { ...state.operation, receipt } }, 'readback', receipt.id);
    }
    if (action === 'verify' && stage === 'readback' && state.operation.id === operationId) {
      const { receipt } = state.operation;
      if (!checks?.store || !checks?.quantities) return { ok: false, message: '请先勾选店铺与草稿身份、SKU 与数量两项核对。' };
      if (receipt.storeId !== storeId || receipt.version !== state.version || !receipt.quantities.every((quantity, index) => quantity === state.quantities[index])) {
        return { ok: false, message: '回读内容与批准版本不一致，保留待核验。' };
      }
      return commit({ checked: true }, 'verified', receipt.id);
    }
    return { ok: false, message: '当前事项状态或有效期已变化，请核对当前办理步骤。' };
  }

  return { getState, validate, apply };
};
