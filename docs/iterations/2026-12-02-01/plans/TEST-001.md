# 卡片执行计划：TEST-001

## 目标

把 UI 组件、`src/app/state.js`、`src/utils/format.js` 纳入覆盖率统计，让覆盖率反映真实产品代码，而不是只统计计算模块。

## 现状

`vitest.config.js` 的 coverage include 只有：

```js
["src/calculator/**", "src/data/**", "src/config/**"];
```

组件、状态、格式化没有统计，覆盖率数字偏乐观。

## 任务

- [ ] 将 `src/components/**`、`src/app/**`、`src/utils/**` 加入 include。
- [ ] 跑一次覆盖率，记录当前基线。
- [ ] 根据基线设置合理阈值，不为了数字补无意义测试。
- [ ] 补齐明显缺口：错误分支、空状态、边界输入。
- [ ] CI 的 `test:unit` 保持通过，覆盖率报告可下载。

## 验收

- 覆盖率包含 UI/state/format；
- 阈值在 CI 中生效；
- 新增阈值不会因为已有未测分支频繁失败；
- 不降低现有测试质量。

## 风险

- 一次性纳入全部 UI 会让覆盖率骤降：先记录基线，再分批补测试或分层阈值。
- 不要用 `/* c8 ignore */` 掩盖真实缺口。
