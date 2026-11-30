# 北京灵活就业人员养老金测算工具

按历史参保、未来缴费策略与北京官方工资数据，估算退休后首月养老金与回本年限。

- 单文件构建：`dist/index.html`，可直接双击打开或部署到静态站点。
- 数据不离开浏览器：没有后端、账号、统计脚本；输入与覆盖只保存在 `localStorage`。
- 不是官方核定系统，结果仅供参考。

## 功能

- 灵活就业 / 职工养老两种参保类型切换。
- 出生年份 + 退休年龄推算当前年龄、退休年份、未来缴费年限。
- 基础养老金 + 个人账户养老金；区分缴费口径与待遇口径。
- 灵活就业：未来缴费系数 K（60%–300%）联动缴费成本、账户新增和养老金。
- 职工养老：当前月工资按社平 60%–300% 封顶；个人 8% + 单位 16%，仅个人 8% 进账户。
- 最低缴费年限 2030–2039 过渡规则与领取资格警示。
- 年度计算明细（桌面表格 / 移动端卡片；职工模式拆分个人/单位缴费）。
- 数据与假设页：只读内置数据、数据版本、高级覆盖（默认折叠，需确认）。
- 来源与说明页：S01–S09 官方文件、查询入口、可点击引用。
- 自动保存、JSON 导入导出、恢复默认、打印样式。

## 本地运行

要求 Node.js 22 LTS（`22.22.2` 已验证，见 `.nvmrc`）。Node 20 已停止维护。

```bash
npm ci
npm run dev
```

打开终端提示的地址。开发模式支持黄金夹具：

```text
http://localhost:5173/?fixture=golden
```

以下数字使用 `?fixture=golden` 的 2026 年测试工资数据；普通模式使用内置 2025 数据，结果会不同。

输入 1991 年出生、60 岁退休、85 岁预期寿命、历史 10 年、历史指数 0.6、账户余额 100000、历史缴费 80000，首月养老金应显示 **7,748.39 元/月**。

切到「职工养老」，输入历史指数 1.0、当前月工资 12000、个人工资增长 2%、社平增长 2%，首月养老金应显示 **10,182.55 元/月**，2027 年个人缴费 11,750.40 元、单位缴费 23,500.80 元。

## 构建与检查

```bash
npm test             # 全部单元/组件测试
npm run test:unit    # 带覆盖率（核心模块 100%）
npm run test:data    # 数据与来源清单校验
npm run lint
npm run format:check
npm run build        # 生成单文件 dist/index.html
npm run check:single-file
npm run check:data   # 数据时效检查
```

E2E/Playwright 套件暂缓，当前用真实 Chrome 做冒烟检查。

## 数据版本

| 项目               | 值           |
| ------------------ | ------------ |
| 数据版本           | 2026.1       |
| 数据截止           | 2026 年      |
| 最后核验           | 2026-11-30   |
| 内置 2026 缴费口径 | 12,116 元/月 |
| 内置 2026 计发基数 | 12,170 元/月 |

数据由维护者每年更新，见 [docs/DATA_UPDATE.md](docs/DATA_UPDATE.md)。数据落后当前年份 2 年以上时，页面会提示过期。

## 模型与来源

- 模型摘要：[MODEL_SPECIFICATION.md](MODEL_SPECIFICATION.md)
- 政策来源：[docs/SOURCES.md](docs/SOURCES.md)
- 免责声明：[DISCLAIMER.md](DISCLAIMER.md)

核心口径：基础养老金 + 个人账户养老金；职工模式个人 8% + 单位 16%，单位部分不进个人账户、不参与个人回本。不计利息、不计过渡性养老金、退休年龄只支持整数。完整说明以项目规格书 V1.3 为准。

## 职工养老 MVP 的限制

- 退休年龄仍由用户输入 40–70 的整数，不自动套用性别/岗位退休表。
- 不计算过渡性养老金和视同缴费年限；1998 年前参加工作的人员结果可能偏低。
- 历史缴费指数、账户余额建议从个人权益记录单核对。
- 回本年限按个人缴费计算，单位缴费只作为成本展示。

## 隐私

- 输入、工资覆盖、增长率与导出数据只在本机浏览器处理。
- 没有网络请求保存个人数据；官方来源链接只在新标签页打开。
- 清除浏览器站点数据会删除本地保存，建议定期导出 JSON 备份。

## 项目结构

```text
src/
  App.vue                 页面与标签页
  app/state.js            响应式状态、校验、自动保存
  calculator/             时间轴、工资预测、养老金、资格、场景编排
  components/             输入、结果、数据页、来源页、年度明细
  config/                 模型参数、计发月数、最低年限、政策来源
  data/                   内置工资数据、localStorage
  styles/                 布局、组件、打印样式
tests/
  unit/                   计算、校验、存储、格式、数据
  component/              Vue 组件
  fixtures/               黄金用例
docs/
  SOURCES.md              政策来源
  DATA_UPDATE.md          年度数据更新
```

## 部署

仓库已包含：

- `.github/workflows/ci.yml`：lint/format、单元、数据、单文件构建与统一门禁。
- `.github/workflows/deploy.yml`：push main 后部署 GitHub Pages。
- `.github/workflows/release.yml`：push `v*` tag 后把 `dist/index.html` 上传到 Release。
- `.github/workflows/sources.yml`、`data-freshness.yml`：每月检查来源链接与数据时效。

首次发布到 GitHub 时：

1. 新建仓库并 push `main`。
2. Settings → Pages → Source 选择 **GitHub Actions**。
3. 打 tag 并 push：`git tag v1.0.0 && git push origin v1.0.0`。
4. 检查 Pages 地址和 Release 附件 `index.html`。

本地仓库当前没有 remote，因此上述工作流尚未在 GitHub 实跑。

## License

[MIT](LICENSE)
