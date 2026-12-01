# 卡片执行计划：DATA-003

## 目标

把「来源角色」和「来源年度版本」拆开：每条工资记录引用具体的 `{ sourceId, year }`，页面按记录年度解析到正确链接。

## 设计

- 保持 S01–S09 编号稳定，不新增年度 ID。
- `policySources.js` 增加年度版本查询：
  - `S04`：2025、2026 两个待遇口径版本；
  - `S05`：2025、2026 两个缴费口径版本；
  - `getPolicySource(id, year)`：有 year 时取对应版本，否则取最新。
- `wageData.js` 每条记录增加：
  ```js
  sourceRefs: {
    contributionWage: { sourceId: "S05", year: 2025 },
    pensionBase: { sourceId: "S04", year: 2025 },
  }
  ```
- 自由文本 `source` 保留作展示说明，但追溯以 `sourceRefs` 为准。

## 任务

- [ ] 重构 `policySources.js` 年度版本结构，保持旧 `getPolicySource(id)` 行为。
- [ ] `wageData.js` 两条记录补 `sourceRefs`，2025/2026 分别指向对应版本。
- [ ] `WageDataTable.vue` 按行年度解析来源链接，不再只用记录级 `sourceUrl`。
- [ ] `SourcesPage.vue` 默认展示最新版，可展开历史版本。
- [ ] 数据测试：每条 `sourceRefs` 可解析、年度匹配、冻结。
- [ ] 组件测试：2025/2026 链接分别正确。
- [ ] 1280 / 390 检查。

## 验收

- 2025 行缴费/计发分别链接到 2025 S05/S04；
- 2026 行分别链接到 2026 S05/S04；
- 来源页可查历史版本；
- 不再依赖 free-text 文号追溯历史。

## 风险

- 改动来源结构会影响数据测试、WageDataTable、SourcesPage；先写兼容层再迁移。
- 2025 年文号与 URL 需核对官方页面，不能凭印象补。
