# 卡片执行计划：DATA-005

## 目标

让 `check-sources` 检查所有年度版本和历史链接，而不只是 `POLICY_SOURCES` 顶层的 9 条 URL；链接失效时仍由月度 workflow 自动开 issue。

## 现状

- `scripts/check-sources.mjs` 遍历 `POLICY_SOURCES`，只读 `source.url`。
- DATA-003 给 S04/S05 增加了 `versions[]`；现在只有 2026 一个版本，所以顶层 URL 碰巧覆盖。
- `wageData.js` 2025 的 `sourceUrl` 是历史链接，不在检查范围。
- `tests/unit/maintenanceScripts.test.js` 用 mock fetch 测了状态分类，但没有测版本展开。

## 设计

- 新增 `collectSourceTargets(sources, wageData)`：
  - 输出 `{ id, year, url, kind }`；
  - 无 `versions` 的来源输出 `{ id, year: null }`；
  - 有 `versions` 的来源逐个输出 `S04/2026`；
  - `wageData` 中 `kind: "historical"` 的记录输出 `WAGEDATA/2025`。
- `checkSources` 改为遍历 targets；输出标签为 `S04/2026`、`WAGEDATA/2025`。
- 403/429 仍为警告；404/5xx/超时失败。
- 保持 CLI 退出码规则不变。

## 任务

- [ ] 实现 `collectSourceTargets` 并导出。
- [ ] `checkSources` 支持 targets，保留自定义 sources/fetch 注入。
- [ ] 更新 CLI 输出标签。
- [ ] 单测：版本展开、历史链接、标签格式、失败计数。
- [ ] 实跑 `npm run check:sources`，确认 9 条来源 + 版本/历史目标都通过。
- [ ] 更新 `docs/SOURCES.md` 说明检查范围。

## 验收

- 月度 workflow 能发现历史版本链接 404；
- 现有 9 条来源行为不变；
- 不把网络检查塞进 `npm test`，避免 CI 不稳定。

## 风险

- 历史链接可能本身已下线，首次纳入会产生新告警；先实跑确认，必要时标 `optional: true`。
- 目标数量会随版本增长，保持 10 秒超时和串行请求，避免给官方站点压力。
