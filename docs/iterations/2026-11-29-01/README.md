# 迭代看板：2026-11-29-01

- **状态**：已收尾
- **开始日期**：2026-11-29
- **收尾日期**：2026-11-29
- **目标一句话**：把当前 `main` 推到 GitHub，跑通 CI、Pages 和 Release。
- **本次不做什么**：不改业务代码，不做新功能，不升级 Node，不更新数据。
- **关联卡片总览**：[`docs/backlog/CARDS.md`](../../backlog/CARDS.md)

## 本次选中

| ID      | 卡片                                   | 状态      | 下一步 | 阻塞 | 计划                     |
| ------- | -------------------------------------- | --------- | ------ | ---- | ------------------------ |
| REL-001 | GitHub remote、CI、Pages、Release 实跑 | ✅ 已完成 | —      | —    | [plan](plans/REL-001.md) |

## 待拍板 / 外部依赖

- [x] GitHub 仓库：`https://github.com/SherryLyu1/beijing-pension-calculator`，Public。
- [x] 首次 Release 版本号：`v1.1.0`。
- [x] 本机 GitHub 认证已包含 `workflow` scope（gh keyring）。

## 进度记录

| 日期       | 卡片    | 状态变化        | 说明                                                                               |
| ---------- | ------- | --------------- | ---------------------------------------------------------------------------------- |
| 2026-11-29 | REL-001 | 未开始 → 进行中 | 建立迭代和计划，等待仓库/认证确认                                                  |
| 2026-11-29 | REL-001 | 进行中          | 添加 origin；合并远程 Initial commit；push 被 GitHub 拒绝：token 缺 workflow scope |
| 2026-11-29 | REL-001 | 进行中 → 已完成 | gh 登录带 workflow scope；push main；CI/Pages/Release 全绿                         |

## 收尾

- **完成**：REL-001。CI Success、Pages、v1.1.0 Release 全部通过。
- **顺延**：无。
- **取消**：无。
- **遗留风险**：Actions 出现 Node 20 deprecation 警告，交由 ENV-001（Node 22 升级）处理。
- **Pages**：https://sherrylyu1.github.io/beijing-pension-calculator/
- **Release**：https://github.com/SherryLyu1/beijing-pension-calculator/releases/tag/v1.1.0
- [x] 已回写 `CARDS.md`。
- [x] 已保留计划文件。
