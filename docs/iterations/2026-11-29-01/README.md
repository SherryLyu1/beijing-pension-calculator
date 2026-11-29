# 迭代看板：2026-11-29-01

- **状态**：进行中
- **开始日期**：2026-11-29
- **目标一句话**：把当前 `main` 推到 GitHub，跑通 CI、Pages 和 Release。
- **本次不做什么**：不改业务代码，不做新功能，不升级 Node，不更新数据。
- **关联卡片总览**：[`docs/backlog/CARDS.md`](../../backlog/CARDS.md)

## 本次选中

| ID      | 卡片                                   | 状态      | 下一步              | 阻塞                           | 计划                     |
| ------- | -------------------------------------- | --------- | ------------------- | ------------------------------ | ------------------------ |
| REL-001 | GitHub remote、CI、Pages、Release 实跑 | 🟡 进行中 | 完成 gh 登录并 push | GitHub token 缺 workflow scope | [plan](plans/REL-001.md) |

## 待拍板 / 外部依赖

- [x] GitHub 仓库：`https://github.com/SherryLyu1/beijing-pension-calculator`，Public。
- [x] 首次 Release 版本号：`v1.1.0`。
- [ ] 本机 GitHub 认证需包含 `workflow` scope（当前 keychain token 不足）。

## 进度记录

| 日期       | 卡片    | 状态变化        | 说明                                                                               |
| ---------- | ------- | --------------- | ---------------------------------------------------------------------------------- |
| 2026-11-29 | REL-001 | 未开始 → 进行中 | 建立迭代和计划，等待仓库/认证确认                                                  |
| 2026-11-29 | REL-001 | 进行中          | 添加 origin；合并远程 Initial commit；push 被 GitHub 拒绝：token 缺 workflow scope |

## 收尾

- **完成**：
- **顺延**：
- **取消**：
- **遗留风险**：
- [ ] 已回写 `CARDS.md`。
- [ ] 已保留计划文件。
