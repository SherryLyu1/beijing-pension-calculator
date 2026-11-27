# 北京灵活就业人员养老金测算工具 V1.0 实施计划

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 按 V1.3 规格书交付一个可离线使用、可部署到 GitHub Pages 的北京灵活就业人员养老金测算工具，并有可重复的自动化测试与 CI。

**Architecture:** Vite + Vue 3 单页应用；纯函数计算核心与 UI 分离；内置 `wageData.js` 官方数据 + 可选高级覆盖；localStorage 保存用户输入；`vite-plugin-singlefile` 产出单文件 HTML；GitHub Actions 负责测试、构建、部署。

**Tech Stack:** Node 20、Vite 6、Vue 3、JavaScript（JSDoc）、Vitest、@vue/test-utils、Playwright、zod、fast-check、ESLint、Prettier、GitHub Actions、GitHub Pages。

---

## 0. 先读这个

- **规格书：** `/Users/Lvshy/Downloads/北京灵活就业人员养老金测算工具.md`（文档 V1.3）。
- **产品范围：** 北京、城镇职工基本养老保险、灵活就业人员；只算基础养老金 + 个人账户养老金。
- **V1.0 不做：** 个人账户利息、非整岁退休按月折算、过渡性养老金、年金、退休后调整、通胀、多城市、自动抓取官网数据。
- **关键决策：**
  - 年龄用出生年份 + 退休年龄派生，退休年龄只支持整数 40–70。
  - 工资数据内置，普通用户不维护；高级用户可按年覆盖。
  - 个人账户新增随 K 变化：`缴费口径社平 × K × 8% × 12`。
  - 预测值不持久化；localStorage 只保存用户输入和覆盖。
  - 单文件 HTML 构建，file:// 可用，同时部署 GitHub Pages。
  - Node 20.20.2 / 22（`engines: ^20.19.0 || ^22.0.0`）；CI 用 Node 20。
  - zod 4.x（升级以清 high 安全公告；Task 9 的 `safeParse` / `error.issues` 用法兼容）。
  - `@vue/test-utils` 钉 `2.4.6`，避免 Node 22+ 传递依赖。
  - Vitest 显式排除 `tests/e2e/**`，E2E 只由 Playwright 收集。
  - Node 20 已 EOL；本机目前只有 20.20.2，先按 20 开发，V1.0 发布前升级到 Node 22 LTS（`.nvmrc`、CI、engines 同步）。
  - 跨口径优先级：用户覆盖 > 内置 > 预测 > 近似；近似只在目标口径没有锚点时使用。规格 4.4/12.2 的「只覆盖缴费口径 → 近似」示例需要在 Task 8 前澄清。
  - 错误类型约定：非整数/类型错误用 `TypeError`，范围/关系错误用 `RangeError`；参考代码中的 `Error` 以仓库实现为准。

**执行方式：** 每个任务按「写失败测试 → 运行确认失败 → 写最小实现 → 运行确认通过 → commit」执行。任务按顺序做，不要跳。

---

## 1. 里程碑

| 阶段 | 内容                         | 产出                                     | 预计     |
| ---- | ---------------------------- | ---------------------------------------- | -------- |
| M0   | 仓库、工具链、CI 骨架        | 能跑 `npm test` / `npm run build`；CI 绿 | 0.5–1 天 |
| M1   | 计算核心 + 数据层            | 纯函数 + 黄金用例全部通过                | 3–4 天   |
| M2   | 存储 + 校验                  | 输入校验、导入导出、覆盖持久化           | 1 天     |
| M3   | UI                           | 输入、结果、数据与假设、来源页、年度明细 | 3 天     |
| M4   | E2E + 可访问性 + 打印 + 离线 | Playwright 通过；单文件可离线打开        | 1–2 天   |
| M5   | 部署、文档、发布             | GitHub Pages 上线；v1.0.0 Release        | 1 天     |

有 AI 辅助约 10–12 个工作日；第一次做前端/Git 的话按 2–3 周估。

---

## 2. 架构与目录

```text
用户输入 ──> Vue 状态 ──> scenario 编排 ──> 纯函数计算 ──> 结果/明细
                  │                              │
                  └── localStorage               └── wageData.js + 覆盖 + 预测
```

```text
beijing-pension-calculator/
  index.html
  package.json
  vite.config.js
  vitest.config.js
  playwright.config.js
  eslint.config.js
  .prettierrc
  .gitignore
  README.md
  LICENSE
  CHANGELOG.md
  DISCLAIMER.md
  MODEL_SPECIFICATION.md

  docs/
    SOURCES.md
    DATA_UPDATE.md
    superpowers/plans/2026-11-26-beijing-pension-calculator.md

  src/
    main.js
    App.vue
    app/state.js

    config/
      modelConfig.js
      paymentMonths.js
      minimumContributionYears.js
      policySources.js

    calculator/
      ageTimeline.js
      wageForecast.js
      contributionCost.js
      pension.js
      eligibility.js
      scenario.js
      validation.js

    data/
      wageData.js          // 内置官方数据（只读）
      wageRepository.js    // 合并内置 + 覆盖 + 预测
      storage.js           // 用户输入和覆盖记录

    components/
      InputField.vue
      FixedParameter.vue
      CalculatedResult.vue
      ResultPanel.vue
      EligibilityAlert.vue
      WageDataTable.vue
      AnnualDetailTable.vue
      DataAssumptionsPage.vue
      DataSourceBadge.vue
      OverrideEditor.vue
      SourcesPage.vue
      SourceCitation.vue
      ModelCaveats.vue

    styles/
      variables.css
      layout.css
      components.css
      print.css

    utils/
      format.js
      number.js

  scripts/
    check-sources.mjs
    check-data-freshness.mjs
    check-single-file.mjs

  tests/
    unit/
      ageTimeline.test.js
      wageForecast.test.js
      pension.test.js
      contributionCost.test.js
      eligibility.test.js
      validation.test.js
      format.test.js
      goldenCase.test.js
    component/
      App.test.js
      ResultPanel.test.js
      DataAssumptionsPage.test.js
      SourcesPage.test.js
    e2e/
      happyPath.spec.js
      override.spec.js
      accessibility.spec.js
      mobile.spec.js
    fixtures/
      inputs.js
      golden-case.json
      wageData.fixture.js
```

---

## 3. 自动化测试规划

### 3.1 测试金字塔

| 层级     | 工具                     | 测什么                             | 数量目标  | 运行时机     |
| -------- | ------------------------ | ---------------------------------- | --------- | ------------ |
| 静态检查 | ESLint + Prettier        | 语法、风格、Vue 规则               | —         | 每次 push/PR |
| 单元测试 | Vitest                   | 纯函数、公式、边界                 | 80–120 个 | 每次 push/PR |
| 黄金用例 | Vitest                   | 完整场景所有中间值                 | 1–3 个    | 每次 push/PR |
| 属性测试 | fast-check               | 单调性、守恒、覆盖规则             | 10–20 个  | 每次 push/PR |
| 数据校验 | Vitest + zod             | wageData/sources/导入格式          | 10–20 个  | 每次 push/PR |
| 组件测试 | Vitest + @vue/test-utils | 输入、结果、警示、只读页           | 15–25 个  | 每次 push/PR |
| E2E      | Playwright               | 用户主流程、移动端、离线           | 6–10 个   | PR + main    |
| 可访问性 | axe-core                 | 严重/关键违规                      | 1–2 个    | PR + main    |
| 来源链接 | Node 脚本                | 官方链接可访问                     | —         | 每月定时     |
| 数据时效 | Node 脚本                | 数据截止年份                       | —         | 每月定时     |
| 人工检查 | —                        | 打印、Safari/Firefox、真实数据核对 | 清单      | 发版前       |

### 3.2 单元测试清单

**年龄时间轴：**

- 出生 1991、当前 2026、退休 60 → 当前 35、退休 2051、未来 25、年度 2027–2051、退休上一年 2050。
- 退休年龄非整数 → 抛错。
- 退休年龄 ≤ 当前年龄 → 抛错。
- 出生年份晚于当前年份 → 抛错。

**计发月数：**

- 40→233、55→170、60→139、65→101、70→56。
- 39、71、60.5 → 不支持。

**最低缴费年限：**

- 2029→15、2030→15.5、2035→18、2039→20、2040→20。
- 单调不下降。

**工资合并/预测：**

- 内置 2026=12000，g=2% → 2027=12240、2028=12484.8。
- 覆盖 2030=13000 → 2031=13260。
- 修改 g 不改变内置和覆盖。
- 只覆盖一个口径 → 另一口径近似并带标识。
- 关闭近似 → 缺失。
- 删除覆盖 → 恢复内置/预测。
- 数据截止年份之后全部为 forecast。

**缴费成本：**

- 12000 × 60% × 20% × 12 = 17280。
- K=100% → 28800；K=200% → 57600。

**个人账户新增：**

- 12000 × 60% × 8% × 12 = 6912。
- K=100% → 11520；K=200% → 23040。

**平均缴费指数：**

- 历史 0.6×10 年 + K=0.6×25 年 → 0.6。
- K=1.0 → (6+25)/35 = 0.8857142857。

**基础养老金：**

- 2050 计发基数 19301.2470、平均指数 0.6、35 年 → 5404.35。

**个人账户养老金：**

- 余额 325821.30、计发月数 139 → 2344.04。

**总养老金：**

- 5404.35 + 2344.04 = 7748.39。

**资格和回本：**

- 2051 年最低 20 年；19 年 → 不符合；20 年 → 符合。
- 累计投入 644553.25、月养老金 7748.39 → 回本 6.93 年。

**校验：**

- K 必须在 60%–300%。
- 退休年龄 40–70 且大于当前年龄。
- 预期寿命 ≥ 退休年龄。
- 历史年限/指数/余额 ≥ 0。
- 增长率合理范围 0%–20%。

### 3.3 黄金用例

固定夹具见 `tests/fixtures/golden-case.json`，预期值：

| 项目             |      预期 |
| ---------------- | --------: |
| 当前年龄         |        35 |
| 未来年限         |        25 |
| 退休年份         |      2051 |
| 退休上一年       |      2050 |
| 2050 计发基数    |  19301.25 |
| 未来工资合计     | 392050.87 |
| 个人账户累计新增 | 225821.30 |
| 退休账户余额     | 325821.30 |
| 个人账户养老金   |   2344.04 |
| 平均指数         |    0.6000 |
| 指数化工资       |  11580.75 |
| 基础养老金       |   5404.35 |
| 首月养老金       |   7748.39 |
| 未来缴费成本     | 564553.25 |
| 累计投入         | 644553.25 |
| 回本年限         |      6.93 |
| 最低缴费年限     |        20 |
| 累计缴费年限     |        35 |
| 资格             |      符合 |

K=100% 对照：账户新增 376368.83、账户养老金 3427.11、基础养老金 6369.41、首月 9796.53、成本 940922.08、回本 8.68（累计投入含历史 80,000；只算未来成本为 8.00）。

**规则：** 黄金值只有在模型口径变更并更新 CHANGELOG 后才能改，不能为了让测试通过而改预期。

### 3.4 属性测试

用 fast-check 生成合法输入，断言：

1. K 增大 → 缴费成本、个人账户新增、平均指数、基础养老金、总养老金不下降。
2. 年度明细数量 = 未来年限。
3. 年度成本之和 = 未来累计缴费成本（误差 < 0.01）。
4. 年度账户新增之和 = 未来个人账户累计新增（误差 < 0.01）。
5. 修改 g 不改变内置数据和用户覆盖。
6. 覆盖某一年后，后续预测以覆盖值为锚点；删除覆盖恢复。
7. 最低缴费年限在 2029–2039 单调不下降。
8. 近似模式开启时，缺失口径有近似标识；关闭时无值。

### 3.5 数据与 schema 测试

- `wageData`：年份唯一、升序、数值 > 0、source/sourceUrl/updatedAt 存在、最新年份与版本号一致。
- `policySources`：id 唯一、必填字段齐全、URL 格式合法。
- 导入 JSON：合法数据通过；缺字段、错误类型、重复年份、schemaVersion 不兼容被拒绝。
- `WAGE_DATA_LATEST_YEAR` 与数据数组一致。

### 3.6 组件测试

- `App`：渲染输入；改出生年份更新当前年龄；非法退休年龄显示错误；改 K 更新结果。
- `ResultPanel`：显示黄金值；资格警示出现/消失。
- `DataAssumptionsPage`：内置表只读；无编辑按钮；显示版本/截止日期；高级覆盖折叠。
- `OverrideEditor`：输入校验；保存后出现「用户覆盖」标识；删除后恢复。
- `SourcesPage`：渲染所有来源；链接有 `target="_blank"` 和 `rel="noopener noreferrer"`。
- `AnnualDetailTable`：行数 = 未来年限；K 改变更新账户/成本；移动端使用卡片布局（通过 class 断言）。

### 3.7 E2E 测试

- 主流程：填出生年份/退休年龄/历史数据 → 断言黄金首月养老金。
- 改 K=100% → 账户和总养老金按预期变化。
- 改 g → 预测工资变化，内置数据不变。
- 数据与假设页：显示 2025 数据、来源链接、只读。
- 高级覆盖：覆盖 2026 缴费口径 → 结果变化 + 「用户覆盖」标识；删除恢复。
- 资格警示：历史 0 年 + 退休 40 岁 → 累计 5 年 < 最低 16 年 → 红色警示。
- 数据过期：Playwright clock 设到 2028 → 显示过期警示。
- 移动端：390×844，无横向滚动，年度明细为卡片。
- 可访问性：axe 扫描，无 serious/critical。
- 离线：构建后 `file://` 打开 `dist/index.html`，页面可用（见 Task 19）。

### 3.8 覆盖率目标

- 全局：lines ≥ 85%、functions ≥ 85%、branches ≥ 80%、statements ≥ 85%。
- `src/calculator/**` 和 `src/data/**` 目标 ≥ 95%（代码评审时看报告，不强制单独阈值）。
- 覆盖率报告上传 CI artifact，PR 里可下载。

### 3.9 测试数据管理

- 测试夹具全部放 `tests/fixtures/`，不在测试文件里散落魔法数字。
- `wageData.fixture.js` 只用于测试，生产 `wageData.js` 必须是官方数据。
- 黄金用例 JSON 同时被单元测试和 E2E 使用，避免两套预期。
- 不把真实个人数据写进测试。

### 3.10 本地命令

```bash
npm run test          # 单元 + 组件（watch 用 npm run test:watch）
npm run test:unit     # Vitest + coverage
npm run test:e2e      # Playwright
npm run test:data     # 数据/schema 测试
npm run lint
npm run format:check
npm run build
npm run check:sources # 手动检查官方链接
npm run check:data    # 手动检查数据时效
```

---

## 4. CI 规划（GitHub Actions）

### 4.1 为什么用 GitHub Actions

- 项目托管在 GitHub，Pages 部署也在 GitHub；不需要额外账号。
- 公开仓库免费，个人项目够用。
- YAML 配置进仓库，任何人（包括 AI）都能复现。
- 对新手：每次 push/PR 自动跑测试，失败会告诉你哪一步、哪一行。

### 4.2 工作流总览

| 文件                                   | 触发             | 作用                                      |
| -------------------------------------- | ---------------- | ----------------------------------------- |
| `.github/workflows/ci.yml`             | push/PR 到 main  | lint、单元、数据、构建、E2E、统一门禁     |
| `.github/workflows/deploy.yml`         | push main / 手动 | 构建单文件并部署 GitHub Pages             |
| `.github/workflows/release.yml`        | push tag `v*`    | 构建并把单文件 HTML 上传到 GitHub Release |
| `.github/workflows/sources.yml`        | 每月 1 日 / 手动 | 检查官方来源链接；失败建 issue            |
| `.github/workflows/data-freshness.yml` | 每月 1 日 / 手动 | 检查内置数据是否过期；失败建 issue        |

### 4.3 `ci.yml`（完整）

```yaml
name: CI

on:
  push:
    branches: [main]
  pull_request:
    branches: [main]

concurrency:
  group: ci-${{ github.ref }}
  cancel-in-progress: true

permissions:
  contents: read

jobs:
  quality:
    name: Lint, Format & Audit
    runs-on: ubuntu-latest
    timeout-minutes: 15
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version-file: .nvmrc
          cache: npm
      - run: npm ci
      - run: npm run lint
      - run: npm run format:check
      - run: npm audit --omit=dev --audit-level=high

  unit:
    name: Unit & Golden Tests
    runs-on: ubuntu-latest
    timeout-minutes: 15
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version-file: .nvmrc
          cache: npm
      - run: npm ci
      # Task 8 后改为 npm run test:unit，启用覆盖率阈值
      - run: npm test
      - name: Upload coverage
        if: always()
        uses: actions/upload-artifact@v4
        with:
          name: coverage
          path: coverage/
          retention-days: 7
          if-no-files-found: ignore

  data:
    name: Data & Schema Tests
    runs-on: ubuntu-latest
    timeout-minutes: 15
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version-file: .nvmrc
          cache: npm
      - run: npm ci
      - run: npm run test:data

  build:
    name: Build Single File
    runs-on: ubuntu-latest
    timeout-minutes: 15
    needs: [unit]
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version-file: .nvmrc
          cache: npm
      - run: npm ci
      - run: npm run build
      - run: npm run check:single-file
      - uses: actions/upload-artifact@v4
        with:
          name: dist
          path: dist/
          retention-days: 7

  e2e:
    name: E2E & Accessibility
    runs-on: ubuntu-latest
    timeout-minutes: 20
    needs: [build]
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version-file: .nvmrc
          cache: npm
      - run: npm ci
      - uses: actions/download-artifact@v4
        with:
          name: dist
          path: dist
      - run: npx playwright install --with-deps chromium
      - run: npm run test:e2e
      - name: Upload Playwright report
        if: failure()
        uses: actions/upload-artifact@v4
        with:
          name: playwright-report
          path: playwright-report/
          retention-days: 7

  ci:
    name: CI Success
    if: always()
    needs: [quality, unit, data, build, e2e]
    runs-on: ubuntu-latest
    timeout-minutes: 15
    steps:
      - name: Assert required jobs succeeded
        if: contains(needs.*.result, 'failure') || contains(needs.*.result, 'cancelled') || contains(needs.*.result, 'skipped')
        run: exit 1
      - run: echo "All checks passed"
```

### 4.4 `deploy.yml`（完整）

```yaml
name: Deploy to GitHub Pages

on:
  push:
    branches: [main]
  workflow_dispatch:

permissions:
  contents: read
  pages: write
  id-token: write

concurrency:
  group: pages
  cancel-in-progress: false

jobs:
  build:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: 20
          cache: npm
      - run: npm ci
      - run: npm run build
      - uses: actions/upload-pages-artifact@v3
        with:
          path: dist

  deploy:
    environment:
      name: github-pages
      url: ${{ steps.deployment.outputs.page_url }}
    runs-on: ubuntu-latest
    needs: build
    steps:
      - name: Deploy
        id: deployment
        uses: actions/deploy-pages@v4
```

### 4.5 `release.yml`（完整）

```yaml
name: Release

on:
  push:
    tags: ["v*"]

permissions:
  contents: write

jobs:
  release:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: 20
          cache: npm
      - run: npm ci
      - run: npm run build
      - uses: softprops/action-gh-release@v2
        with:
          files: dist/index.html
          generate_release_notes: true
```

### 4.6 `sources.yml`（完整）

```yaml
name: Check Policy Sources

on:
  schedule:
    - cron: "0 2 1 * *"
  workflow_dispatch:

permissions:
  contents: read
  issues: write

jobs:
  check:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: 20
          cache: npm
      - run: npm ci
      - run: node scripts/check-sources.mjs
      - name: Open issue on failure
        if: failure()
        uses: actions/github-script@v7
        with:
          script: |
            await github.rest.issues.create({
              owner: context.repo.owner,
              repo: context.repo.repo,
              title: "政策来源链接检查失败",
              body: "每月自动检查发现官方来源链接无法访问。请查看 Actions 日志并更新 policySources.js。"
            });
```

> 官方站点可能对自动请求返回 403 或超时。`check-sources.mjs` 对 403 记录警告但不失败，对 404/5xx/超时失败。

### 4.7 `data-freshness.yml`（完整）

```yaml
name: Data Freshness

on:
  schedule:
    - cron: "0 2 1 * *"
  workflow_dispatch:

permissions:
  contents: read
  issues: write

jobs:
  check:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: 20
          cache: npm
      - run: npm ci
      - run: node scripts/check-data-freshness.mjs
      - name: Open issue on stale data
        if: failure()
        uses: actions/github-script@v7
        with:
          script: |
            await github.rest.issues.create({
              owner: context.repo.owner,
              repo: context.repo.repo,
              title: "内置工资数据可能过期",
              body: "内置数据截止年份已落后当前年份 2 年以上。请按 docs/DATA_UPDATE.md 更新 wageData.js。"
            });
```

### 4.8 分支保护与 PR 流程

1. GitHub 仓库 → Settings → Branches → Add rule：
   - Branch name pattern: `main`
   - Require a pull request before merging
   - Require status checks to pass: `CI Success`
   - Do not allow bypassing
2. 每次开发：
   ```bash
   git checkout -b feat/短描述
   # 改代码 + 测试
   git add .
   git commit -m "feat: 短描述"
   git push -u origin feat/短描述
   ```
3. 在 GitHub 开 PR → 等 `CI Success` → Squash merge。
4. 本地先跑 `npm run test:unit` 和 `npm run lint`，减少 CI 往返。

### 4.9 GitHub Pages 设置

1. 仓库 → Settings → Pages → Source: **GitHub Actions**。
2. push 到 main 后，`deploy.yml` 自动发布。
3. 页面地址：`https://<用户名>.github.io/beijing-pension-calculator/`。
4. 单文件构建已内联 JS/CSS，不需要额外路径配置；`vite.config.js` 用 `base: "./"`。

### 4.10 CI 排错

- 失败先看 job 名称：`quality` 是 lint/format；`unit` 是测试；`build` 是构建/单文件检查；`e2e` 是浏览器测试。
- 点进 job → 第一个红色 step → 看最后 30 行。
- 本地复现：`npm ci` 后跑对应 `npm run ...`。
- E2E 失败下载 `playwright-report` artifact，里面有截图和 trace。
- 不要在 CI 里重试掩盖不稳定测试；先修测试。

---

## 5. 任务分解（TDD）

### Task 1：初始化仓库与工具链

**Files:**

- Create: `package.json`, `vite.config.js`, `vitest.config.js`, `playwright.config.js`, `eslint.config.js`, `.prettierrc`, `.gitignore`, `.nvmrc`, `index.html`, `src/main.js`, `src/App.vue`, `src/styles/variables.css`, `src/styles/layout.css`, `src/styles/components.css`, `tests/component/App.test.js`

- [ ] **Step 1: 创建 `package.json`**

```json
{
  "name": "beijing-pension-calculator",
  "private": true,
  "version": "0.1.0",
  "type": "module",
  "engines": { "node": "^20.19.0 || ^22.0.0" },
  "scripts": {
    "dev": "vite",
    "build": "vite build",
    "preview": "vite preview",
    "lint": "eslint .",
    "format": "prettier --write .",
    "format:check": "prettier --check .",
    "test": "vitest run",
    "test:watch": "vitest",
    "test:unit": "vitest run --coverage",
    "test:data": "vitest run tests/unit/data.test.js",
    "test:e2e": "playwright test",
    "check:sources": "node scripts/check-sources.mjs",
    "check:data": "node scripts/check-data-freshness.mjs"
  },
  "dependencies": {
    "vue": "^3.5.13",
    "zod": "^4.6.7"
  },
  "devDependencies": {
    "@axe-core/playwright": "^4.10.1",
    "@eslint/js": "^9.17.0",
    "@playwright/test": "^1.49.1",
    "@vitejs/plugin-vue": "^5.2.1",
    "@vitest/coverage-v8": "^2.1.8",
    "@vue/test-utils": "2.4.6",
    "eslint": "^9.17.0",
    "eslint-config-prettier": "^10.1.8",
    "eslint-plugin-vue": "^9.32.0",
    "fast-check": "^3.23.1",
    "globals": "^15.14.0",
    "happy-dom": "^15.11.7",
    "prettier": "^3.4.2",
    "vite": "^6.0.5",
    "vite-plugin-singlefile": "^2.0.3",
    "vitest": "^2.1.8"
  }
}
```

- [ ] **Step 2: 创建配置文件**

`vite.config.js`：

```js
import { defineConfig } from "vite";
import vue from "@vitejs/plugin-vue";
import { viteSingleFile } from "vite-plugin-singlefile";

export default defineConfig({
  base: "./",
  plugins: [vue(), viteSingleFile()],
  build: { target: "es2020" },
});
```

`vitest.config.js`：

```js
import { defineConfig, configDefaults } from "vitest/config";
import vue from "@vitejs/plugin-vue";

export default defineConfig({
  plugins: [vue()],
  test: {
    environment: "happy-dom",
    exclude: [...configDefaults.exclude, "tests/e2e/**"],
    coverage: {
      provider: "v8",
      reporter: ["text", "html", "json-summary"],
      include: ["src/calculator/**", "src/data/**", "src/config/**"],
      thresholds: { lines: 85, functions: 85, branches: 80, statements: 85 },
    },
  },
});
```

`playwright.config.js`：

```js
import { defineConfig, devices } from "@playwright/test";

export default defineConfig({
  testDir: "tests/e2e",
  webServer: {
    command: "npm run dev -- --port 4173 --strictPort",
    port: 4173,
    reuseExistingServer: !process.env.CI,
  },
  retries: process.env.CI ? 1 : 0,
  reporter: [["html", { open: "never" }]],
  use: { baseURL: "http://localhost:4173", trace: "retain-on-failure" },
  projects: [
    { name: "chromium", use: { ...devices["Desktop Chrome"] } },
    { name: "mobile", use: { ...devices["Pixel 5"] } },
  ],
});
```

`eslint.config.js`：

```js
import js from "@eslint/js";
import eslintConfigPrettier from "eslint-config-prettier/flat";
import globals from "globals";
import pluginVue from "eslint-plugin-vue";

export default [
  js.configs.recommended,
  ...pluginVue.configs["flat/recommended"],
  {
    languageOptions: {
      globals: { ...globals.browser, ...globals.node },
    },
  },
  eslintConfigPrettier,
  { ignores: ["dist", "coverage", "playwright-report", "node_modules"] },
];
```

`.prettierrc`：

```json
{ "semi": true, "singleQuote": false, "printWidth": 100 }
```

`.gitignore`：

```text
node_modules/
dist/
coverage/
playwright-report/
test-results/
.DS_Store
```

`.nvmrc`：

```text
20.20.2
```

- [ ] **Step 3: 创建最小应用和失败测试**

`src/App.vue`：

```vue
<template>
  <main>
    <h1>北京灵活就业人员养老金测算工具</h1>
  </main>
</template>
```

`src/main.js`：

```js
import { createApp } from "vue";
import App from "./App.vue";
import "./styles/variables.css";
import "./styles/layout.css";
import "./styles/components.css";

createApp(App).mount("#app");
```

`src/styles/variables.css`：

```css
:root {
  --color-editable-bg: #eef6ff;
  --color-fixed-bg: #f3f4f6;
  --color-result-bg: #ecfdf3;
  --color-border: #d1d5db;
  --color-text: #111827;
  --color-danger: #b91c1c;
  font-family:
    system-ui,
    -apple-system,
    "PingFang SC",
    "Microsoft YaHei",
    sans-serif;
}
```

`src/styles/layout.css`：

```css
body {
  margin: 0;
  color: var(--color-text);
  background: #fff;
}
main {
  max-width: 1100px;
  margin: 0 auto;
  padding: 16px;
}
```

`src/styles/components.css`：

```css
.card {
  border: 1px solid var(--color-border);
  border-radius: 8px;
  padding: 12px;
}
```

`index.html`：

```html
<!doctype html>
<html lang="zh-CN">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>北京灵活就业人员养老金测算工具</title>
  </head>
  <body>
    <div id="app"></div>
    <script type="module" src="/src/main.js"></script>
  </body>
</html>
```

`tests/component/App.test.js`：

```js
import { describe, it, expect } from "vitest";
import { mount } from "@vue/test-utils";
import App from "../../src/App.vue";

describe("App", () => {
  it("renders the tool title", () => {
    const wrapper = mount(App);
    expect(wrapper.get("h1").text()).toBe("北京灵活就业人员养老金测算工具");
  });
});
```

- [ ] **Step 4: 安装依赖并运行测试**

Run: `npm install`
Run: `npm run test`
Expected: 1 test passed.

- [ ] **Step 5: 初始化 Git 并提交**

```bash
git init
git add .
git commit -m "chore: scaffold Vite + Vue project"
```

---

### Task 2：CI 骨架

**Files:**

- Create: `.github/workflows/ci.yml`, `scripts/singleFileCheck.mjs`, `scripts/check-single-file.mjs`, `tests/unit/singleFileCheck.test.js`
- Modify: `package.json`（增加 `check:single-file` 脚本）

- [ ] **Step 1: 创建 `scripts/check-single-file.mjs`**

```js
import { readFile, stat } from "node:fs/promises";

const html = await readFile("dist/index.html", "utf8");
const externalAsset = /<(script|link)[^>]+(src|href)="https?:/i;
if (externalAsset.test(html)) {
  console.error("Single-file check failed: external asset reference found");
  process.exit(1);
}
const { size } = await stat("dist/index.html");
if (size > 5 * 1024 * 1024) {
  console.warn(`Warning: dist/index.html is ${(size / 1024 / 1024).toFixed(1)} MB`);
}
console.log("Single-file check passed");
```

> 实际实现（commit `8390ef8`）已把纯逻辑拆到 `scripts/singleFileCheck.mjs`，CLI 使用 `fileURLToPath` + 递归 `readdir` 要求 `dist/` 只有 `index.html`，并新增 `tests/unit/singleFileCheck.test.js`。上面的初版代码仅用于说明需求，最终以仓库代码和测试为准。

- [ ] **Step 2: 创建 `ci.yml`**

内容与第 4.3 节一致。初次创建时先只启用 `quality`、`unit`、`build`、`ci` 四个 job；`data` 在 Task 14 后加入，`e2e` 在 Task 17 后加入。这样 CI 不会因为测试文件还没写而红。实际实现（commit `8390ef8`）加强了 gate：`if: always()` + `needs.*.result` 断言；所有 job 加 `timeout-minutes: 15`，并使用 `node-version-file: .nvmrc`。

- [ ] **Step 3: 本地验证**

Run: `npm run lint && npm run format:check && npm test && npm run build && npm run check:single-file`
Expected: 全部通过，`dist/index.html` 存在。

- [ ] **Step 4: 推送到 GitHub 并确认 CI 绿**

> 如果还没有 GitHub remote，先在本地 commit；CI 实跑推迟到远程仓库创建后。

```bash
git add .github/workflows/ci.yml scripts/check-single-file.mjs
git commit -m "ci: add GitHub Actions pipeline"
git branch -M main
git remote add origin <你的仓库地址>
git push -u origin main
```

在 GitHub Actions 页面确认 `CI Success` 通过。

---

### Task 3：常量与配置

**Files:**

- Create: `src/config/modelConfig.js`, `src/config/paymentMonths.js`, `src/config/minimumContributionYears.js`
- Test: `tests/unit/eligibility.test.js`（最低缴费年限部分）、`tests/unit/paymentMonths.test.js`（计发月数，spec 12.6）

- [ ] **Step 1: 写失败测试**

`tests/unit/eligibility.test.js`：

```js
import { describe, it, expect } from "vitest";
import { getMinimumContributionYears } from "../../src/config/minimumContributionYears.js";

describe("getMinimumContributionYears", () => {
  it.each([
    [2029, 15],
    [2030, 15.5],
    [2031, 16],
    [2035, 18],
    [2039, 20],
    [2051, 20],
  ])("returns %s -> %s", (year, expected) => {
    expect(getMinimumContributionYears(year)).toBe(expected);
  });
});
```

- [ ] **Step 2: 运行确认失败**

Run: `npx vitest run tests/unit/eligibility.test.js`
Expected: FAIL，模块不存在。

- [ ] **Step 3: 实现**

`src/config/modelConfig.js`：

```js
export const MODEL_CONFIG = Object.freeze({
  flexibleEmploymentContributionRate: 0.2,
  personalAccountAllocationRate: 0.08,
  basicPensionRate: 0.01,
  personalAccountInterestEnabled: false,
  coefficientMin: 0.6,
  coefficientMax: 3.0,
  growthRateMin: 0,
  growthRateMax: 0.2,
});
```

`src/config/paymentMonths.js`：

```js
export const PAYMENT_MONTHS = Object.freeze({
  40: 233,
  41: 230,
  42: 226,
  43: 223,
  44: 220,
  45: 216,
  46: 212,
  47: 208,
  48: 204,
  49: 199,
  50: 195,
  51: 190,
  52: 185,
  53: 180,
  54: 175,
  55: 170,
  56: 164,
  57: 158,
  58: 152,
  59: 145,
  60: 139,
  61: 132,
  62: 125,
  63: 117,
  64: 109,
  65: 101,
  66: 93,
  67: 84,
  68: 75,
  69: 65,
  70: 56,
});

export function getPaymentMonths(retirementAge) {
  const value = PAYMENT_MONTHS[retirementAge];
  if (value == null) {
    throw new Error(`Unsupported retirement age: ${retirementAge}`);
  }
  return value;
}
```

`src/config/minimumContributionYears.js`：

```js
export function getMinimumContributionYears(retirementYear) {
  if (retirementYear <= 2029) return 15;
  if (retirementYear >= 2039) return 20;
  return 15 + 0.5 * (retirementYear - 2029);
}
```

- [ ] **Step 4: 运行测试**

Run: `npx vitest run tests/unit/eligibility.test.js`
Expected: PASS。

> 实际实现补了 `tests/unit/paymentMonths.test.js`：40/45/50/55/60/65/70 的正常值，以及 39/71/60.5 抛错。

- [ ] **Step 5: Commit**

```bash
git add src/config tests/unit/eligibility.test.js
git commit -m "feat: add model constants and minimum contribution years"
```

---

### Task 4：年龄时间轴

**Files:**

- Create: `src/calculator/ageTimeline.js`
- Modify: `src/config/modelConfig.js`, `src/config/paymentMonths.js`, `src/config/minimumContributionYears.js`, `tests/unit/paymentMonths.test.js`, `tests/unit/eligibility.test.js`
- Test: `tests/unit/ageTimeline.test.js`

**同期完成 Task 3 代码审查修复：**

- `src/config/modelConfig.js`：增加 `retirementAgeMin: 40`、`retirementAgeMax: 70`；给关键参数加来源注释（S01/S03，最后核验 2026-11-26）。
- `src/config/paymentMonths.js`：`getPaymentMonths` 加 `Number.isInteger` + `Object.prototype.hasOwnProperty.call` 守卫，非法值抛 `RangeError`；错误信息中的 40–70 从 `MODEL_CONFIG.retirementAgeMin/Max` 派生；表头加来源注释（S01）。
- `tests/unit/paymentMonths.test.js`：补 `"constructor"`、`"60"`、`undefined` 抛错；补 40–70 连续性和严格单调递减断言。
- `tests/unit/eligibility.test.js`：补 2038→19.5、2040→20。
- `src/config/minimumContributionYears.js`：JSDoc 说明 retirementYear 必须为整数。

- [ ] **Step 1: 写失败测试**

```js
import { describe, it, expect } from "vitest";
import { buildTimeline } from "../../src/calculator/ageTimeline.js";

describe("buildTimeline", () => {
  it("builds the golden timeline", () => {
    const result = buildTimeline({
      birthYear: 1991,
      retirementAge: 60,
      currentYear: 2026,
    });
    expect(result.currentAge).toBe(35);
    expect(result.retirementYear).toBe(2051);
    expect(result.futureYears).toBe(25);
    expect(result.startYear).toBe(2027);
    expect(result.retirementPreviousYear).toBe(2050);
    expect(result.years).toHaveLength(25);
    expect(result.years[0]).toBe(2027);
    expect(result.years.at(-1)).toBe(2051);
  });

  it("rejects non-integer retirement age", () => {
    expect(() =>
      buildTimeline({
        birthYear: 1991,
        retirementAge: 60.5,
        currentYear: 2026,
      }),
    ).toThrow();
  });

  it("rejects retirement age not greater than current age (valid domain)", () => {
    expect(() => buildTimeline({ birthYear: 1980, retirementAge: 40, currentYear: 2026 })).toThrow(
      "retirementAge must be greater than currentAge",
    );
    expect(() => buildTimeline({ birthYear: 1966, retirementAge: 60, currentYear: 2026 })).toThrow(
      "retirementAge must be greater than currentAge",
    );
  });

  it("rejects non-integer currentYear", () => {
    expect(() =>
      buildTimeline({ birthYear: 1991, retirementAge: 60, currentYear: "2026" }),
    ).toThrow(TypeError);
    expect(() =>
      buildTimeline({ birthYear: 1991, retirementAge: 60, currentYear: 2026.5 }),
    ).toThrow(TypeError);
  });

  it("rejects retirement age outside 40-70", () => {
    expect(() =>
      buildTimeline({ birthYear: 1991, retirementAge: 39, currentYear: 2026 }),
    ).toThrow();
    expect(() =>
      buildTimeline({ birthYear: 1991, retirementAge: 71, currentYear: 2026 }),
    ).toThrow();
  });
});
```

> 实际测试还覆盖：非整数 birthYear / currentYear、birthYear > currentYear、40/70 接受、`futureYears = 1`、`years.length === futureYears`；每个抛错断言错误类型和消息。`buildTimeline` 对非整数抛 `TypeError`，对区间/关系错误抛 `RangeError`。

- [ ] **Step 2: 运行确认失败**

Run: `npx vitest run tests/unit/ageTimeline.test.js`
Expected: FAIL。

- [ ] **Step 3: 实现**

```js
import { MODEL_CONFIG } from "../config/modelConfig.js";

export function buildTimeline({ birthYear, retirementAge, currentYear }) {
  if (!Number.isInteger(birthYear)) throw new TypeError("birthYear must be an integer");
  if (!Number.isInteger(retirementAge)) throw new TypeError("retirementAge must be an integer");
  if (
    retirementAge < MODEL_CONFIG.retirementAgeMin ||
    retirementAge > MODEL_CONFIG.retirementAgeMax
  ) {
    throw new RangeError(
      `retirementAge must be ${MODEL_CONFIG.retirementAgeMin}-${MODEL_CONFIG.retirementAgeMax}`,
    );
  }
  if (!Number.isInteger(currentYear)) throw new TypeError("currentYear must be an integer");
  if (birthYear > currentYear) throw new RangeError("birthYear cannot be after currentYear");

  const currentAge = currentYear - birthYear;
  if (retirementAge <= currentAge) {
    throw new RangeError("retirementAge must be greater than currentAge");
  }

  const retirementYear = birthYear + retirementAge;
  const futureYears = retirementYear - currentYear;
  const startYear = currentYear + 1;
  const years = Array.from({ length: futureYears }, (_, i) => startYear + i);

  return {
    currentAge,
    retirementYear,
    futureYears,
    startYear,
    retirementPreviousYear: retirementYear - 1,
    years,
  };
}
```

- [ ] **Step 4: 运行测试**

Run: `npx vitest run tests/unit/ageTimeline.test.js`
Expected: PASS。

- [ ] **Step 5: Commit**

```bash
git add src/calculator/ageTimeline.js tests/unit/ageTimeline.test.js
git commit -m "feat: add age timeline calculator"
```

---

### Task 5：工资合并与预测

**Files:**

- Create: `src/data/wageData.js`, `src/calculator/wageForecast.js`
- Test: `tests/unit/wageForecast.test.js`, `tests/unit/data.test.js`, `tests/fixtures/wageData.fixture.js`

- [ ] **Step 1: 写测试夹具和失败测试**

`tests/fixtures/wageData.fixture.js`：

```js
export const WAGE_DATA_FIXTURE = [
  {
    year: 2026,
    contributionWage: 12000,
    pensionBase: 12000,
    source: "test fixture",
    sourceUrl: "",
    updatedAt: "2026-11-26",
  },
];
```

`tests/unit/wageForecast.test.js`：

```js
import { describe, it, expect } from "vitest";
import { mergeWageData, buildWageSeries, SOURCE } from "../../src/calculator/wageForecast.js";

const builtin = [
  {
    year: 2025,
    contributionWage: 11937,
    pensionBase: 12049,
    source: "official",
    sourceUrl: "u",
    updatedAt: "2026-11-26",
  },
];

describe("mergeWageData", () => {
  it("lets overrides win and marks them", () => {
    const merged = mergeWageData(builtin, [
      { year: 2025, contributionWage: 13000, remark: "what-if" },
    ]);
    expect(merged[0].contributionWage).toBe(13000);
    expect(merged[0].pensionBase).toBe(12049);
    expect(merged[0].sourceType).toBe(SOURCE.OVERRIDE);
    expect(merged[0].contributionSource).toBe(SOURCE.OVERRIDE);
    expect(merged[0].pensionSource).toBe(SOURCE.BUILTIN);
  });
});

describe("buildWageSeries", () => {
  it("forecasts forward at the growth rate", () => {
    const series = buildWageSeries({
      records: [
        {
          year: 2026,
          contributionWage: 12000,
          pensionBase: 12000,
          sourceType: SOURCE.BUILTIN,
        },
      ],
      startYear: 2026,
      endYear: 2028,
      growthRate: 0.02,
      fallbackEnabled: true,
    });
    expect(series[0].contributionWage).toBeCloseTo(12000, 6);
    expect(series[1].contributionWage).toBeCloseTo(12240, 6);
    expect(series[2].contributionWage).toBeCloseTo(12484.8, 6);
    expect(series[1].contributionSource).toBe(SOURCE.FORECAST);
    expect(series[1].pensionSource).toBe(SOURCE.FORECAST);
  });

  it("uses an override as the new forecast anchor", () => {
    const series = buildWageSeries({
      records: [
        {
          year: 2026,
          contributionWage: 12000,
          pensionBase: 12000,
          sourceType: SOURCE.BUILTIN,
        },
        { year: 2030, contributionWage: 13000, sourceType: SOURCE.OVERRIDE },
      ],
      startYear: 2026,
      endYear: 2031,
      growthRate: 0.02,
      fallbackEnabled: true,
    });
    expect(series.find((r) => r.year === 2030).contributionWage).toBe(13000);
    expect(series.find((r) => r.year === 2031).contributionWage).toBeCloseTo(13260, 6);
  });

  it("falls back to the other series when one is missing", () => {
    const series = buildWageSeries({
      records: [{ year: 2026, contributionWage: 12000, sourceType: SOURCE.BUILTIN }],
      startYear: 2026,
      endYear: 2026,
      growthRate: 0.02,
      fallbackEnabled: true,
    });
    expect(series[0].contributionWage).toBe(12000);
    expect(series[0].pensionBase).toBe(12000);
    expect(series[0].pensionSource).toBe(SOURCE.APPROXIMATE);
  });

  it("leaves missing data missing when fallback is off", () => {
    const series = buildWageSeries({
      records: [{ year: 2026, contributionWage: 12000, sourceType: SOURCE.BUILTIN }],
      startYear: 2026,
      endYear: 2026,
      growthRate: 0.02,
      fallbackEnabled: false,
    });
    expect(series[0].pensionBase).toBeNull();
    expect(series[0].pensionSource).toBeNull();
  });
});
```

- [ ] **Step 2: 运行确认失败**

Run: `npx vitest run tests/unit/wageForecast.test.js`
Expected: FAIL。

- [ ] **Step 3: 实现**

`src/calculator/wageForecast.js`：

```js
export const SOURCE = Object.freeze({
  BUILTIN: "builtin",
  OVERRIDE: "override",
  FORECAST: "forecast",
  APPROXIMATE: "approximate",
});

export function mergeWageData(builtinRecords, overrides = []) {
  const map = new Map();
  for (const record of builtinRecords) {
    map.set(record.year, {
      ...record,
      sourceType: SOURCE.BUILTIN,
      contributionSource: record.contributionWage != null ? SOURCE.BUILTIN : null,
      pensionSource: record.pensionBase != null ? SOURCE.BUILTIN : null,
    });
  }
  for (const override of overrides) {
    const base = map.get(override.year) ?? { year: override.year };
    map.set(override.year, {
      ...base,
      contributionWage: override.contributionWage ?? base.contributionWage ?? null,
      pensionBase: override.pensionBase ?? base.pensionBase ?? null,
      contributionSource:
        override.contributionWage != null ? SOURCE.OVERRIDE : (base.contributionSource ?? null),
      pensionSource: override.pensionBase != null ? SOURCE.OVERRIDE : (base.pensionSource ?? null),
      sourceType: SOURCE.OVERRIDE,
      remark: override.remark ?? base.remark,
      updatedAt: override.updatedAt ?? base.updatedAt,
    });
  }
  return [...map.values()].sort((a, b) => a.year - b.year);
}

export function buildWageSeries({
  records,
  startYear,
  endYear,
  growthRate,
  fallbackEnabled = true,
}) {
  const byYear = new Map(records.map((record) => [record.year, record]));
  const series = [];
  let lastContribution = null;
  let lastPension = null;

  for (let year = startYear; year <= endYear; year += 1) {
    const record = byYear.get(year);
    let contributionWage = null;
    let contributionSource = null;
    let pensionBase = null;
    let pensionSource = null;

    if (record?.contributionWage != null) {
      contributionWage = record.contributionWage;
      contributionSource = record.contributionSource ?? SOURCE.BUILTIN;
    } else if (lastContribution != null) {
      contributionWage = lastContribution * (1 + growthRate);
      contributionSource = SOURCE.FORECAST;
    } else if (fallbackEnabled && record?.pensionBase != null) {
      contributionWage = record.pensionBase;
      contributionSource = SOURCE.APPROXIMATE;
    } else if (fallbackEnabled && lastPension != null) {
      contributionWage = lastPension * (1 + growthRate);
      contributionSource = SOURCE.APPROXIMATE;
    }

    if (record?.pensionBase != null) {
      pensionBase = record.pensionBase;
      pensionSource = record.pensionSource ?? SOURCE.BUILTIN;
    } else if (lastPension != null) {
      pensionBase = lastPension * (1 + growthRate);
      pensionSource = SOURCE.FORECAST;
    } else if (fallbackEnabled && record?.contributionWage != null) {
      pensionBase = record.contributionWage;
      pensionSource = SOURCE.APPROXIMATE;
    } else if (fallbackEnabled && lastContribution != null) {
      pensionBase = lastContribution * (1 + growthRate);
      pensionSource = SOURCE.APPROXIMATE;
    }

    if (contributionWage != null) lastContribution = contributionWage;
    if (pensionBase != null) lastPension = pensionBase;

    series.push({
      year,
      contributionWage,
      pensionBase,
      contributionSource,
      pensionSource,
    });
  }

  return series;
}
```

`src/data/wageData.js`（生产文件先放 2025 官方数据；后续按 `docs/DATA_UPDATE.md` 补历史年份）：

```js
export const WAGE_DATA_VERSION = "2025.1";
export const WAGE_DATA_LAST_VERIFIED = "2026-11-26";

export const WAGE_DATA = [
  {
    year: 2025,
    contributionWage: 11937,
    pensionBase: 12049,
    source:
      "北京市人社局：2025年度缴费基数上下限通告（京人社发〔2025〕11号）；2025年养老金计发基数通告（京人社发〔2025〕13号）",
    sourceUrl: "https://rsj.beijing.gov.cn/xxgk/2024zcwj/202509/t20250918_4204880.html",
    updatedAt: "2026-11-26",
  },
];
```

`tests/unit/data.test.js`：

```js
import { describe, it, expect } from "vitest";
import { WAGE_DATA, WAGE_DATA_VERSION, WAGE_DATA_LAST_VERIFIED } from "../../src/data/wageData.js";

describe("wageData", () => {
  it("has unique ascending years", () => {
    const years = WAGE_DATA.map((record) => record.year);
    expect(new Set(years).size).toBe(years.length);
    expect([...years].sort((a, b) => a - b)).toEqual(years);
  });

  it("has positive values and sources", () => {
    for (const record of WAGE_DATA) {
      expect(record.contributionWage ?? record.pensionBase).toBeGreaterThan(0);
      expect(record.source).toBeTruthy();
      expect(record.updatedAt).toBeTruthy();
    }
  });

  it("has a version and last verified date", () => {
    expect(WAGE_DATA_VERSION).toMatch(/^\d{4}\.\d+$/);
    expect(WAGE_DATA_LAST_VERIFIED).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });
});
```

> 实际实现（commits `a56f2a5` + `3f4161d`）在参考代码上增加了：预置锚点按年份差复利（2025→2030 用 1.02^5）、`sourceType` 兜底、`WAGE_DATA` 冻结、merge/build 分支覆盖测试、数据测试加强。跨口径优先级见「先读这个」；以仓库代码为准。

- [ ] **Step 4: 运行测试**

Run: `npx vitest run tests/unit/wageForecast.test.js tests/unit/data.test.js`
Expected: PASS。

- [ ] **Step 5: Commit**

```bash
git add src/calculator/wageForecast.js src/data/wageData.js tests/unit/wageForecast.test.js tests/unit/data.test.js tests/fixtures/wageData.fixture.js
git commit -m "feat: add wage merge and forecast"
```

---

### Task 6：缴费成本 + 个人账户新增

**Files:**

- Create: `src/calculator/contributionCost.js`, `src/calculator/pension.js`
- Test: `tests/unit/contributionCost.test.js`, `tests/unit/pension.test.js`

- [ ] **Step 1: 写失败测试**

`tests/unit/contributionCost.test.js`：

```js
import { describe, it, expect } from "vitest";
import { calculateAnnualContributionCost } from "../../src/calculator/contributionCost.js";

describe("calculateAnnualContributionCost", () => {
  it("computes the golden cost", () => {
    expect(calculateAnnualContributionCost(12000, 0.6)).toBeCloseTo(17280, 6);
  });
  it("scales with K", () => {
    expect(calculateAnnualContributionCost(12000, 1.0)).toBeCloseTo(28800, 6);
    expect(calculateAnnualContributionCost(12000, 2.0)).toBeCloseTo(57600, 6);
  });
});
```

`tests/unit/pension.test.js`：

```js
import { describe, it, expect } from "vitest";
import {
  calculateAnnualPersonalAccountIncrease,
  calculateAverageContributionIndex,
  calculateBasicPension,
  calculatePersonalAccountPension,
  calculateTotalPension,
} from "../../src/calculator/pension.js";

describe("personal account increase", () => {
  it("computes the golden amount", () => {
    expect(calculateAnnualPersonalAccountIncrease(12000, 0.6)).toBeCloseTo(6912, 6);
    expect(calculateAnnualPersonalAccountIncrease(12000, 1.0)).toBeCloseTo(11520, 6);
    expect(calculateAnnualPersonalAccountIncrease(12000, 2.0)).toBeCloseTo(23040, 6);
  });
});

describe("average contribution index", () => {
  it("weights historical and future years", () => {
    expect(calculateAverageContributionIndex(0.6, 10, 0.6, 25)).toBeCloseTo(0.6, 10);
    expect(calculateAverageContributionIndex(0.6, 10, 1.0, 25)).toBeCloseTo(0.8857142857, 8);
  });
});

describe("basic pension", () => {
  it("computes the golden amount", () => {
    expect(calculateBasicPension(19301.247, 0.6, 35)).toBeCloseTo(5404.3492, 2);
  });
});

describe("personal account pension and total", () => {
  it("computes the golden amounts", () => {
    expect(calculatePersonalAccountPension(325821.3003, 139)).toBeCloseTo(2344.0381, 2);
    expect(calculateTotalPension(5404.3492, 2344.0381)).toBeCloseTo(7748.3873, 2);
  });
});
```

- [ ] **Step 2: 运行确认失败**

Run: `npx vitest run tests/unit/contributionCost.test.js tests/unit/pension.test.js`
Expected: FAIL。

- [ ] **Step 3: 实现**

`src/calculator/contributionCost.js`：

```js
import { MODEL_CONFIG } from "../config/modelConfig.js";

export function calculateAnnualContributionCost(contributionWage, coefficient) {
  return contributionWage * coefficient * MODEL_CONFIG.flexibleEmploymentContributionRate * 12;
}
```

`src/calculator/pension.js`：

```js
import { MODEL_CONFIG } from "../config/modelConfig.js";

export function calculateAnnualPersonalAccountIncrease(contributionWage, coefficient) {
  return contributionWage * coefficient * MODEL_CONFIG.personalAccountAllocationRate * 12;
}

export function calculateAverageContributionIndex(
  historicalIndex,
  historicalYears,
  futureIndex,
  futureYears,
) {
  const totalYears = historicalYears + futureYears;
  if (totalYears <= 0) throw new Error("Total contribution years must be greater than 0");
  return (historicalIndex * historicalYears + futureIndex * futureYears) / totalYears;
}

export function calculateBasicPension(pensionBase, averageIndex, totalContributionYears) {
  const indexedWage = pensionBase * averageIndex;
  return ((pensionBase + indexedWage) / 2) * totalContributionYears * MODEL_CONFIG.basicPensionRate;
}

export function calculatePersonalAccountPension(accountBalance, paymentMonths) {
  if (paymentMonths <= 0) throw new Error("paymentMonths must be greater than 0");
  return accountBalance / paymentMonths;
}

export function calculateTotalPension(basicPension, personalAccountPension) {
  return basicPension + personalAccountPension;
}
```

- [ ] **Step 4: 运行测试**

Run: `npx vitest run tests/unit/contributionCost.test.js tests/unit/pension.test.js`
Expected: PASS。

- [ ] **Step 5: Commit**

```bash
git add src/calculator/contributionCost.js src/calculator/pension.js tests/unit/contributionCost.test.js tests/unit/pension.test.js
git commit -m "feat: add pension formulas"
```

---

### Task 7：资格与回本

**Files:**

- Create: `src/calculator/eligibility.js`
- Test: `tests/unit/eligibility.test.js`

- [ ] **Step 1: 扩展失败测试**

在 `tests/unit/eligibility.test.js` 增加：

```js
import { checkEligibility, calculatePaybackYears } from "../../src/calculator/eligibility.js";

describe("checkEligibility", () => {
  it("fails below the minimum years", () => {
    expect(checkEligibility(19, 2051)).toEqual({
      minimumYears: 20,
      eligible: false,
    });
  });
  it("passes at the minimum years", () => {
    expect(checkEligibility(20, 2051)).toEqual({
      minimumYears: 20,
      eligible: true,
    });
  });
});

describe("calculatePaybackYears", () => {
  it("computes the golden payback", () => {
    expect(calculatePaybackYears(644553.25, 7748.39)).toBeCloseTo(6.9321, 3);
  });
});
```

- [ ] **Step 2: 运行确认失败**

Run: `npx vitest run tests/unit/eligibility.test.js`
Expected: FAIL（`checkEligibility` 未定义）。

- [ ] **Step 3: 实现**

`src/calculator/eligibility.js`：

```js
import { getMinimumContributionYears } from "../config/minimumContributionYears.js";

export function checkEligibility(totalContributionYears, retirementYear) {
  const minimumYears = getMinimumContributionYears(retirementYear);
  return {
    minimumYears,
    eligible: totalContributionYears >= minimumYears,
  };
}

export function calculatePaybackYears(totalInvestment, monthlyPension) {
  if (monthlyPension <= 0) throw new Error("monthlyPension must be greater than 0");
  return totalInvestment / (monthlyPension * 12);
}
```

- [ ] **Step 4: 运行测试**

Run: `npx vitest run tests/unit/eligibility.test.js`
Expected: PASS。

- [ ] **Step 5: Commit**

```bash
git add src/calculator/eligibility.js tests/unit/eligibility.test.js
git commit -m "feat: add eligibility and payback"
```

---

### Task 8：场景编排 + 黄金用例

**Files:**

- Create: `src/calculator/scenario.js`, `tests/fixtures/golden-case.json`
- Test: `tests/unit/goldenCase.test.js`, `tests/unit/scenario.test.js`
- Modify: `.github/workflows/ci.yml`

> 代码/测试已按「目标口径有锚点时 forecast 优先，无锚点才 approximate」实现；规格 4.4/12.2 的文字待同步（不阻塞）。

- [ ] **Step 1: 写夹具和失败测试**

`tests/fixtures/golden-case.json`：

```json
{
  "currentYear": 2026,
  "birthYear": 1991,
  "retirementAge": 60,
  "lifeExpectancy": 85,
  "historicalYears": 10,
  "historicalIndex": 0.6,
  "accountBalance": 100000,
  "historicalContribution": 80000,
  "coefficient": 0.6,
  "growthRate": 0.02,
  "wageData": [
    {
      "year": 2026,
      "contributionWage": 12000,
      "pensionBase": 12000,
      "source": "fixture",
      "sourceUrl": "",
      "updatedAt": "2026-11-26"
    }
  ],
  "expected": {
    "currentAge": 35,
    "retirementYear": 2051,
    "futureYears": 25,
    "retirementPreviousYear": 2050,
    "pensionBase2050": 19301.247,
    "sumWages": 392050.8686,
    "futureAccount": 225821.3003,
    "retirementBalance": 325821.3003,
    "personalAccountPension": 2344.0381,
    "averageIndex": 0.6,
    "indexedWage": 11580.7482,
    "basicPension": 5404.3492,
    "totalPension": 7748.3873,
    "futureCost": 564553.2508,
    "totalInvestment": 644553.2508,
    "totalContributionYears": 35,
    "paymentMonths": 139,
    "payoutYears": 25,
    "futurePensionStatic": 2324516.187,
    "paybackYears": 6.9321226,
    "minimumYears": 20,
    "eligible": true
  }
}
```

`tests/unit/goldenCase.test.js`：

```js
import { describe, it, expect } from "vitest";
import caseData from "../fixtures/golden-case.json";
import { calculateScenario } from "../../src/calculator/scenario.js";

describe("golden case", () => {
  it("matches every intermediate and final value", () => {
    const result = calculateScenario(caseData);
    const e = caseData.expected;

    expect(result.currentAge).toBe(e.currentAge);
    expect(result.retirementYear).toBe(e.retirementYear);
    expect(result.futureYears).toBe(e.futureYears);
    expect(result.retirementPreviousYear).toBe(e.retirementPreviousYear);
    expect(result.retirementPreviousPensionBase).toBeCloseTo(e.pensionBase2050, 4);
    expect(result.sumFutureWages).toBeCloseTo(e.sumWages, 4);
    expect(result.futureAccountIncrease).toBeCloseTo(e.futureAccount, 4);
    expect(result.retirementAccountBalance).toBeCloseTo(e.retirementBalance, 4);
    expect(result.personalAccountPension).toBeCloseTo(e.personalAccountPension, 4);
    expect(result.averageIndex).toBeCloseTo(e.averageIndex, 10);
    expect(result.indexedWage).toBeCloseTo(e.indexedWage, 4);
    expect(result.basicPension).toBeCloseTo(e.basicPension, 4);
    expect(result.totalPension).toBeCloseTo(e.totalPension, 4);
    expect(result.futureContributionCost).toBeCloseTo(e.futureCost, 4);
    expect(result.totalInvestment).toBeCloseTo(e.totalInvestment, 4);
    expect(result.paybackYears).toBeCloseTo(e.paybackYears, 3);
    expect(result.minimumYears).toBe(e.minimumYears);
    expect(result.eligible).toBe(e.eligible);
  });
});
```

- [ ] **Step 2: 运行确认失败**

Run: `npx vitest run tests/unit/goldenCase.test.js`
Expected: FAIL。

- [ ] **Step 3: 实现 `src/calculator/scenario.js`**

```js
import { buildTimeline } from "./ageTimeline.js";
import { buildWageSeries, mergeWageData } from "./wageForecast.js";
import { calculateAnnualContributionCost } from "./contributionCost.js";
import {
  calculateAnnualPersonalAccountIncrease,
  calculateAverageContributionIndex,
  calculateBasicPension,
  calculatePersonalAccountPension,
  calculateTotalPension,
} from "./pension.js";
import { checkEligibility, calculatePaybackYears } from "./eligibility.js";
import { getPaymentMonths } from "../config/paymentMonths.js";

export function calculateScenario(input) {
  const {
    currentYear,
    birthYear,
    retirementAge,
    lifeExpectancy,
    historicalYears,
    historicalIndex,
    accountBalance,
    historicalContribution = 0,
    coefficient,
    growthRate,
    wageData,
    overrides = [],
    fallbackEnabled = true,
  } = input;

  const timeline = buildTimeline({ birthYear, retirementAge, currentYear });
  if (lifeExpectancy < retirementAge) {
    throw new Error("lifeExpectancy must be greater than or equal to retirementAge");
  }

  const records = mergeWageData(wageData, overrides);
  const series = buildWageSeries({
    records,
    startYear: currentYear,
    endYear: timeline.retirementYear,
    growthRate,
    fallbackEnabled,
  });

  const contributionYears = series.filter(
    (row) => row.year >= timeline.startYear && row.year <= timeline.retirementYear,
  );
  if (contributionYears.some((row) => row.contributionWage == null || row.pensionBase == null)) {
    throw new Error("Missing wage data");
  }

  const annualRows = contributionYears.map((row) => ({
    ...row,
    annualCost: calculateAnnualContributionCost(row.contributionWage, coefficient),
    annualAccountIncrease: calculateAnnualPersonalAccountIncrease(
      row.contributionWage,
      coefficient,
    ),
  }));

  const futureContributionCost = annualRows.reduce((sum, row) => sum + row.annualCost, 0);
  const futureAccountIncrease = annualRows.reduce((sum, row) => sum + row.annualAccountIncrease, 0);
  const sumFutureWages = contributionYears.reduce((sum, row) => sum + row.contributionWage, 0);

  const retirementAccountBalance = accountBalance + futureAccountIncrease;
  const paymentMonths = getPaymentMonths(retirementAge);
  const personalAccountPension = calculatePersonalAccountPension(
    retirementAccountBalance,
    paymentMonths,
  );

  const totalContributionYears = historicalYears + timeline.futureYears;
  const averageIndex = calculateAverageContributionIndex(
    historicalIndex,
    historicalYears,
    coefficient,
    timeline.futureYears,
  );
  const retirementPreviousRow = series.find((row) => row.year === timeline.retirementPreviousYear);
  if (!retirementPreviousRow || retirementPreviousRow.pensionBase == null) {
    throw new Error("Missing pension base for retirement previous year");
  }
  const indexedWage = retirementPreviousRow.pensionBase * averageIndex;
  const basicPension = calculateBasicPension(
    retirementPreviousRow.pensionBase,
    averageIndex,
    totalContributionYears,
  );
  const totalPension = calculateTotalPension(basicPension, personalAccountPension);

  const eligibility = checkEligibility(totalContributionYears, timeline.retirementYear);
  const totalInvestment = historicalContribution + futureContributionCost;
  const paybackYears = calculatePaybackYears(totalInvestment, totalPension);
  const payoutYears = Math.max(lifeExpectancy - retirementAge, 0);

  return {
    ...timeline,
    paymentMonths,
    annualRows,
    sumFutureWages,
    futureContributionCost,
    futureAccountIncrease,
    retirementAccountBalance,
    personalAccountPension,
    totalContributionYears,
    averageIndex,
    retirementPreviousPensionBase: retirementPreviousRow.pensionBase,
    indexedWage,
    basicPension,
    totalPension,
    futurePensionStatic: totalPension * payoutYears * 12,
    payoutYears,
    totalInvestment,
    paybackYears,
    minimumYears: eligibility.minimumYears,
    eligible: eligibility.eligible,
  };
}
```

> 实际实现（commit `12a26ff`）在参考代码上增加了：golden 的 `totalContributionYears` / `paymentMonths` / `payoutYears` / `futurePensionStatic` 和 `annualRows` 断言；`tests/unit/scenario.test.js` 覆盖三条错误路径、averageIndex 接线、override 接线；删除 `Math.max(...,0)` 和 `!retirementPreviousRow` 死分支；缺失工资错误带年份/字段。以仓库代码为准。

- [ ] **Step 4: 运行测试**

Run: `npx vitest run tests/unit/goldenCase.test.js`
Expected: PASS。

- [ ] **Step 5: Commit**

```bash
git add src/calculator/scenario.js tests/fixtures/golden-case.json tests/unit/goldenCase.test.js
git commit -m "feat: add scenario orchestrator and golden case"
```

然后把 `.github/workflows/ci.yml` 的 unit job 从 `npm test` 改为 `npm run test:unit`，让 CI 开始强制覆盖率阈值，并提交：

```bash
git add .github/workflows/ci.yml
git commit -m "ci: enable coverage thresholds"
```

---

### Task 9：输入校验

**Files:**

- Create: `src/calculator/validation.js`
- Test: `tests/unit/validation.test.js`

使用 zod 4.x；`safeParse` 和 `error.issues` 的用法与计划代码一致。

> **实际落地（commits `76c0590` + `5b58a2a` + `edd226a`）：** 返回结构扩展为 `{ ok, errors, issues: [{ path, message }], value }`，便于字段级错误展示；zod 使用 `zhCN` 本地化；新增「出生年份不能晚于当前年份」「当前年龄不能小于 16 岁」校验，并保证这种情况只产生一条错误；schema 失败时仍收集可计算的年龄交叉错误（例如退休年龄 35 同时提示「退休年龄必须大于当前年龄」）；交叉错误全部收集，不再遇到第一条就返回。测试以 `tests/unit/validation.test.js` 为准，上面的参考代码只用于说明需求。
>
> **后续补漏（commit `e93b7b1`）：** 按规格 10.1/10.7 补上 `startContributionYear` 校验——必须是整数、不能晚于当前年份（阻塞）；早于出生年份或历史年限明显超过开始缴费至今的可用年限时只给非阻塞提示（`warnings`），界面用黄色 `validation-warnings` banner 展示，不阻止测算。

- [ ] **Step 1: 写失败测试**

```js
import { describe, it, expect } from "vitest";
import { validateInputs } from "../../src/calculator/validation.js";

const valid = {
  birthYear: 1991,
  retirementAge: 60,
  lifeExpectancy: 85,
  historicalYears: 10,
  historicalIndex: 0.6,
  accountBalance: 100000,
  historicalContribution: 80000,
  coefficient: 0.6,
  growthRate: 0.02,
  currentYear: 2026,
};

describe("validateInputs", () => {
  it("accepts valid inputs", () => {
    expect(validateInputs(valid).ok).toBe(true);
  });
  it("rejects K below 60%", () => {
    expect(validateInputs({ ...valid, coefficient: 0.5 }).ok).toBe(false);
  });
  it("rejects retirement age above 70", () => {
    expect(validateInputs({ ...valid, retirementAge: 71 }).ok).toBe(false);
  });
  it("rejects life expectancy below retirement age", () => {
    expect(validateInputs({ ...valid, lifeExpectancy: 59 }).ok).toBe(false);
  });
  it("rejects negative account balance", () => {
    expect(validateInputs({ ...valid, accountBalance: -1 }).ok).toBe(false);
  });
});
```

- [ ] **Step 2: 运行确认失败**

Run: `npx vitest run tests/unit/validation.test.js`
Expected: FAIL。

- [ ] **Step 3: 实现**

```js
import { z } from "zod";
import { MODEL_CONFIG } from "../config/modelConfig.js";

const schema = z.object({
  birthYear: z.number().int(),
  retirementAge: z.number().int().min(40).max(70),
  lifeExpectancy: z.number().int(),
  historicalYears: z.number().min(0),
  historicalIndex: z.number().min(0),
  accountBalance: z.number().min(0),
  historicalContribution: z.number().min(0).optional().default(0),
  coefficient: z.number().min(MODEL_CONFIG.coefficientMin).max(MODEL_CONFIG.coefficientMax),
  growthRate: z.number().min(MODEL_CONFIG.growthRateMin).max(MODEL_CONFIG.growthRateMax),
  currentYear: z.number().int(),
});

export function validateInputs(input) {
  const parsed = schema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      errors: parsed.error.issues.map((issue) => issue.message),
    };
  }
  if (parsed.data.retirementAge <= parsed.data.currentYear - parsed.data.birthYear) {
    return { ok: false, errors: ["退休年龄必须大于当前年龄"] };
  }
  if (parsed.data.lifeExpectancy < parsed.data.retirementAge) {
    return { ok: false, errors: ["预期寿命必须大于等于退休年龄"] };
  }
  return { ok: true, errors: [] };
}
```

- [ ] **Step 4: 运行测试**

Run: `npx vitest run tests/unit/validation.test.js`
Expected: PASS。

- [ ] **Step 5: Commit**

```bash
git add src/calculator/validation.js tests/unit/validation.test.js
git commit -m "feat: add input validation"
```

---

### Task 10：本地存储与导入导出

**Files:**

- Create: `src/data/storage.js`
- Test: `tests/unit/storage.test.js`

> **实际落地（commits `286e08d` + `baf94cb` + `8f425d1`）：** `saveState` / `exportState` / `importState` 使用严格 schema（必填字段、`schemaVersion: 3`、覆盖年份唯一），避免导出无法再导入的备份；`loadState` 保持宽松以兼容旧数据并回退默认值；所有 `localStorage` 访问包 try/catch，隐私模式/配额失败不崩溃；`savedAt` 使用 ISO 时间且序列化失败有兜底；`growthRate` 固定在顶层，不从 `inputs` 读取。测试以 `tests/unit/storage.test.js` 为准。

- [ ] **Step 1: 写失败测试**

```js
import { describe, it, expect, beforeEach } from "vitest";
import { saveState, loadState, exportState, importState } from "../../src/data/storage.js";

beforeEach(() => localStorage.clear());

describe("storage", () => {
  it("round-trips inputs and overrides", () => {
    const state = {
      inputs: { birthYear: 1991 },
      wageOverrides: [],
      growthRate: 0.02,
    };
    saveState(state);
    expect(loadState()).toEqual({ schemaVersion: 3, ...state });
  });
  it("rejects an incompatible schema version", () => {
    localStorage.setItem("pension-state", JSON.stringify({ schemaVersion: 1 }));
    expect(loadState().schemaVersion).toBe(3);
  });
  it("exports and imports JSON", () => {
    const state = {
      inputs: { birthYear: 1991 },
      wageOverrides: [],
      growthRate: 0.02,
    };
    const json = exportState(state);
    expect(importState(json)).toEqual({ schemaVersion: 3, ...state });
  });
});
```

- [ ] **Step 2: 运行确认失败**

Run: `npx vitest run tests/unit/storage.test.js`
Expected: FAIL。

- [ ] **Step 3: 实现**

```js
const KEY = "pension-state";
const SCHEMA_VERSION = 3;

export function saveState(state) {
  localStorage.setItem(KEY, JSON.stringify({ schemaVersion: SCHEMA_VERSION, ...state }));
}

export function loadState() {
  const raw = localStorage.getItem(KEY);
  if (!raw)
    return {
      schemaVersion: SCHEMA_VERSION,
      inputs: {},
      wageOverrides: [],
      growthRate: 0.02,
    };
  try {
    const parsed = JSON.parse(raw);
    if (parsed.schemaVersion !== SCHEMA_VERSION) {
      return {
        schemaVersion: SCHEMA_VERSION,
        inputs: {},
        wageOverrides: [],
        growthRate: 0.02,
      };
    }
    return parsed;
  } catch {
    return {
      schemaVersion: SCHEMA_VERSION,
      inputs: {},
      wageOverrides: [],
      growthRate: 0.02,
    };
  }
}

export function exportState(state) {
  return JSON.stringify({ schemaVersion: SCHEMA_VERSION, ...state }, null, 2);
}

export function importState(json) {
  const parsed = JSON.parse(json);
  if (parsed.schemaVersion !== SCHEMA_VERSION) throw new Error("不兼容的数据版本");
  return parsed;
}
```

- [ ] **Step 4: 运行测试**

Run: `npx vitest run tests/unit/storage.test.js`
Expected: PASS。

- [ ] **Step 5: Commit**

```bash
git add src/data/storage.js tests/unit/storage.test.js
git commit -m "feat: add local storage and import/export"
```

---

### Task 11：UI 外壳与输入

**Files:**

- Create/Modify: `src/App.vue`, `src/app/state.js`, `src/components/InputField.vue`, `src/components/FixedParameter.vue`
- Test: `tests/component/App.test.js`

**Requirements:**

- 顶部标题、三个标签页（测算 / 数据与假设 / 来源与说明）。
- 输入项：出生年份、退休年龄、预期寿命、历史缴费年限、历史平均指数、当前账户余额、历史缴费金额、K、g。
- 输入变化自动重算；非法输入显示错误，不静默计算。
- 当前年龄、退休年份等派生值只读展示。
- 测试：填出生年份/退休年龄后，当前年龄和退休年份正确；K 修改后结果变化。

**Key implementation:**

- `state.js` 用 `reactive` 保存输入、覆盖和当前年份；`computed` 调用 `calculateScenario`。
- `InputField.vue` props：`label`、`modelValue`、`type`、`unit`、`error`、`tag`；emit `update:modelValue`。
- 用 `aria-invalid` 和错误文本。

> **实际落地（commits `784ab69` + `5f8cb2a`，Task 11 代码审查已通过）：** 完成响应式 `createAppState`、三标签页（键盘导航 + `v-show` 保持 `aria-controls` 有效）、百分比显示（K/g 用 `displayScale = 100`）、字段级错误、自动保存、重置/清除、数据版本徽标；`FixedParameter` 从 `MODEL_CONFIG` 读取，不再硬编码。测试：`tests/unit/state.test.js`、`tests/component/App.test.js`、`tests/component/InputField.test.js`；全量 255 个测试通过，calculator/config/data 覆盖率 100%。
>
> **遗留的非阻塞改进：** ① 顶部错误 banner 同一字段可能重复（Task 12 去重）；② 字段级 zod 文案偏技术化；③ 出生年份晚于当前年时派生值可能为负（Task 12 置空）；④ `startContributionYear` 尚未做规格 10.1/10.7 的校验，留待数据页/发布前处理。

**Commit:** `feat: add input UI and reactive state`

---

### Task 12：结果面板与资格警示

**Files:**

- Create: `src/components/ResultPanel.vue`, `src/components/CalculatedResult.vue`, `src/components/EligibilityAlert.vue`, `src/components/ModelCaveats.vue`
- Test: `tests/component/ResultPanel.test.js`

**Requirements:**

- 展示：预计退休年份、当前年龄、未来年限、平均指数、基础养老金、个人账户养老金、首月养老金、未来成本、回本年限。
- 资格不足时红色警示；不修改用户输入。
- 个人账户口径说明、非整岁披露、过渡性养老金披露。
- 测试：黄金夹具下显示 7748.39；资格不足时警示文案出现。

> **实际落地（commits `bdc91de` + `1293f78` + `fbb73e1` + `a97b547`，规格与代码审查均已通过）：**
>
> - 四个展示组件拆分完成；结果网格展示 15 项，首月养老金带原始 `data-value`；资格不足为红色警示，满足为中性提示；个人账户披露明确写出「缴费基数（缴费口径社平工资 × K）的 8%，随 K 变化」。
> - 来源编号纠正：个人账户 → S01、S03；数据 → S04、S05；不计利息 → S09/V1.1；过渡性养老金 → S01；静态名义值不强行引来源；补「政策可能调整，以官方发布为准」。
> - 修复审查发现：`calcError` 时不再显示「填写完整参数」提示；历史投入缺失时标签改为「累计投入（仅未来成本）」并同时提示回本与累计投入；资格提示改为常驻 `role="status"` + `aria-live="polite"`；`dataInfo: null`、部分结果、`payoutYears: null` 均安全回退。
> - 年限显示改为「至少 1 位、最多 4 位」，避免 17.95 被显示成 18.0 后出现「18.0 低于 18.0」。
> - 测试：276 个通过；`ResultPanel.test.js` 12 项，覆盖黄金值、双单位、live region、小数年限、null dataInfo、部分结果、历史成本提示。
> - 遗留 Minor：页面级 `result: null → 有效结果` 时 live region 仍随结果卡片整体挂载；App 层 `calcError` 传递与根路径 banner 分支缺少集成测试。留待 Task 17。

**Commit:** `feat: add result panel and warnings`

---

### Task 13：数据与假设页 + 高级覆盖

**Files:**

- Create: `src/components/DataAssumptionsPage.vue`, `src/components/WageDataTable.vue`, `src/components/DataSourceBadge.vue`, `src/components/OverrideEditor.vue`
- Test: `tests/component/DataAssumptionsPage.test.js`

**Requirements:**

- 只读表：年度、缴费口径、计发基数、来源、数据源标识。
- 显示数据版本、截止年份、最后核验日期。
- 高级覆盖默认折叠；保存后显示「用户覆盖」；删除恢复。
- 内置数据无编辑/删除按钮。
- 数据过期（当前年份 − 截止年份 ≥ 2）显示警示。
- 测试：只读表无 edit 按钮；覆盖后标识出现；删除后恢复。

> **实际落地（commits `18dba66` + `1d0ff28`）：** 四个组件完成；只读工资表显示双口径、官方来源链接、更新时间与来源标识；高级覆盖默认折叠、勾选二次确认后才能保存，重复年份/空值/非整数年份均拦截；`wageOverrides` 走既有 watcher 持久化，不保存预测值。审查后修复：单口径覆盖时按「缴费 / 待遇」分别显示来源标识，避免把另一口径的内置值误标成用户覆盖；未勾确认时按 Enter 不再提交；单口径覆盖列表不再显示「— 元/月」。
>
> **说明：** 原计划的两个审查子代理因 API 余额不足（402）中断，Task 13 改由主会话人工审查；311 个测试、lint、format、build 全部通过。数据页当前只展示内置记录与覆盖记录，预测/近似标识组件已就绪，年度序列中的 forecast/approximate 展示留给 Task 15。

**Commit:** `feat: add data assumptions page and overrides`

---

### Task 14：来源页与引用组件

**Files:**

- Create: `src/components/SourcesPage.vue`, `src/components/SourceCitation.vue`
- Modify: `src/config/policySources.js`, `tests/unit/data.test.js`
- Test: `tests/component/SourcesPage.test.js`

**Requirements:**

- 渲染 S01–S09，包含标题、发文机关、文号、日期、链接、最后核验日期。
- 外部链接 `target="_blank" rel="noopener noreferrer"`。
- 固定参数和公式旁显示「依据 Sxx」。
- 测试：9 条来源；链接属性正确。
- 在 `tests/unit/data.test.js` 增加 `POLICY_SOURCES` 校验：id 唯一、必填字段齐全、URL 以 `http` 开头。
- 运行 `npm run test:data` 确认通过；此时可以在 CI 中启用 `data` job。

> **实际落地（commits `136ee04` + `399e985` + `d50a660`）：** `policySources.js` 集中维护 S01–S09；来源页展示标题、机关、文号/日期、用途、链接、核验日期和免责声明；`SourceCitation` 接入固定参数、模型说明和公式；点击引用会切到来源页并聚焦对应卡片；页脚增加「数据与政策来源」入口；所有官方 URL 均来自 `policySources.js`。CI 启用 `data` job（`npm run test:data`）。浏览器冒烟检查通过，来源页 9 条卡片正常。

**Commit:** `feat: add sources page and citations`

---

### Task 15：年度明细与移动端

**Files:**

- Create: `src/components/AnnualDetailTable.vue`
- Modify: `src/styles/components.css`
- Test: `tests/component/AnnualDetailTable.test.js`

**Requirements:**

- 年度行数 = 未来年限（黄金用例 25 行）。
- 列：年度、缴费口径、计发基数、数据源、K、缴费基数、成本、账户新增、累计。
- 移动端（≤ 640px）改为卡片布局，无横向滚动。
- 测试：行数正确；K 改变后账户/成本变化；移动端 class。

> **实际落地（commit `e6d1530`）：** `AnnualDetailTable` 展示 12 列年度明细（双口径、来源标识、K、缴费基数、成本、账户新增、累计成本/账户、来源说明）；桌面表格、≤640px 卡片；累计值由同一批 `annualRows` 逐行累加。黄金用例 25 行；K=100% 时成本 29,376.00、账户新增 11,750.40。测试 6 项。

**Commit:** `feat: add annual detail table`

---

### Task 16：打印样式

**Files:**

- Create: `src/styles/print.css`
- Modify: `src/styles/layout.css` / `src/App.vue`

**Requirements:**

- `@media print` 隐藏按钮、输入控件、标签页导航。
- 保留结果、年度明细、模型说明、来源页。
- 手动检查：Chrome 打印预览 → 保存 PDF。

> **实际落地（commit `1267b0c`）：** `print.css` 在 `@media print` 下隐藏导航、按钮、输入控件和高级覆盖编辑器，强制展开三个标签页，保留结果、年度明细、固定参数、数据表、模型说明和来源页；表头重复、卡片避免跨页断开；A4 页面。`tests/unit/printStyles.test.js` 校验关键规则。

**Commit:** `feat: add print styles`

---

### Task 17：E2E + 可访问性 + 离线

**Files:**

- Create: `tests/e2e/happyPath.spec.js`, `tests/e2e/override.spec.js`, `tests/e2e/accessibility.spec.js`, `tests/e2e/mobile.spec.js`
- Modify: `playwright.config.js`
- Note: `scripts/check-single-file.mjs` 已在 Task 2 完成

**E2E happy path:**

```js
import { test, expect } from "@playwright/test";

test("golden scenario", async ({ page }) => {
  await page.clock.install({ time: new Date("2026-11-26T00:00:00Z") });
  await page.goto("/");
  await page.getByLabel("出生年份").fill("1991");
  await page.getByLabel("退休年龄").fill("60");
  await page.getByLabel("预期寿命").fill("85");
  await page.getByLabel("历史累计缴费年限").fill("10");
  await page.getByLabel("历史平均缴费指数").fill("0.6");
  await page.getByLabel("当前个人账户累计余额").fill("100000");
  await page.getByLabel("历史累计缴费金额").fill("80000");
  await expect(page.getByTestId("total-pension")).toContainText("7,748.39");
});
```

**Requirements:**

- E2E 使用 fixture/内置测试数据？生产 `wageData.js` 是 2025 数据，黄金值基于 2026=12000。E2E 需要一个测试模式：URL `?fixture=golden` 时加载 `tests/fixtures/golden-case.json` 的工资数据；否则用生产数据。实现时在 `state.js` 读取 query 参数。测试里用 `page.goto("/?fixture=golden")`。
- 其他 E2E：K=100%、数据页只读、覆盖、资格警示、过期警示、移动端、axe。
- 单文件检查已在 Task 2 完成：`npm run check:single-file` 要求 `dist/` 只有 `index.html`，并检查远程 script/link。Task 17 如需覆盖图片/字体/CSS，扩展 `scripts/singleFileCheck.mjs` 和对应测试。
- offline：构建后 `file://` 打开，检查标题和关键文本；CI 的 e2e job 先从 build job 下载 `dist` artifact。

> **状态：暂缓（2026-11-27 CEO 决定）。** 不跑 Playwright E2E 套件，改为真实 Chrome 冒烟检查：黄金值 7,748.39、25 行年度明细、覆盖新增/删除、9 条来源、资格提示、移动端卡片与零横向滚动均通过；console 无 error/warning、无失败请求。开发模式保留 `?fixture=golden` 夹具（仅 `import.meta.env.DEV` 生效，生产构建移除）。`playwright.config.js` 和依赖保留，后续恢复 E2E 时可直接补测试；CI 暂不加入 e2e job。

**Commit:** `test: add E2E, accessibility and offline checks`

---

### Task 18：部署与发布

**Files:**

- Create: `.github/workflows/deploy.yml`, `.github/workflows/release.yml`, `.github/workflows/sources.yml`, `.github/workflows/data-freshness.yml`, `scripts/check-sources.mjs`, `scripts/check-data-freshness.mjs`
- Modify: `README.md`, `docs/SOURCES.md`, `docs/DATA_UPDATE.md`

**Steps:**

- 复制第 4.4–4.7 的 YAML。
- `check-sources.mjs`：读取 `policySources.js` 的 URL，`fetch` 超时 10s；403 警告，404/5xx/超时失败。
- `check-data-freshness.mjs`：读取 `WAGE_DATA` 最新年份；若 `currentYear - latestYear >= 2` 退出码 1。
- 设置 GitHub Pages Source = GitHub Actions。
- 打 tag `v0.1.0`，确认 Release 附件 `index.html`。

> **实际落地（commit `9950ac6`）：** 新增 `deploy.yml`、`release.yml`、`sources.yml`、`data-freshness.yml`；`scripts/check-sources.mjs`（403/429 警告，404/5xx/超时失败）和 `scripts/check-data-freshness.mjs`（落后 2 年失败），维护工作流会建 issue 或追加评论；`docs/SOURCES.md`、`docs/DATA_UPDATE.md` 完成。本地 `check:data` 通过。**GitHub Pages、Release 和远程 CI 尚未实跑：本地仓库没有 remote，需要先建仓库并推送。**

**Commit:** `ci: add deploy, release and maintenance workflows`

---

### Task 19：文档与发布检查

**Files:**

- Create/Modify: `README.md`, `LICENSE`, `CHANGELOG.md`, `DISCLAIMER.md`, `MODEL_SPECIFICATION.md`, `docs/SOURCES.md`, `docs/DATA_UPDATE.md`

**Checklist:**

- README：功能、使用、模型概要、数据版本、来源、隐私、免责声明、本地运行。
- MODEL_SPECIFICATION：链接到 V1.3 规格书（或直接复制核心章节）。
- SOURCES：9 条来源 + 最后核验日期。
- DATA_UPDATE：每年 9 月/11 月更新清单。
- LICENSE：MIT。
- CHANGELOG：0.1.0 初始版本。
- 打 tag `v1.0.0`，检查 GitHub Pages 和 Release。

> **实际落地（commit `e924e5a`）：** README、MODEL_SPECIFICATION、DISCLAIMER、CHANGELOG、MIT LICENSE 完成；版本号升到 `1.0.0`，lockfile 同步。发布检查：359 个测试通过、核心模块覆盖率 100%、lint/format/build/single-file/data freshness/`npm audit --omit=dev` 全部通过；Chrome 冒烟检查通过。**tag `v1.0.0`、GitHub Pages 和 Release 尚未执行，等远程仓库创建后按 README 操作。**

**Commit:** `docs: add project documentation`

---

## 6. 数据维护流程（你每年做什么）

1. **9 月左右**：查北京市人社局《关于 20XX 年度各项社会保险缴费工资基数上下限的通告》，取全口径社平（下限 ÷ 60% 或上限 ÷ 300%）。
2. **11 月左右**：查《关于 20XX 年本市参保人员社会保险待遇有关问题的通告》，取养老金计发基数。
3. 改 `src/data/wageData.js`：新增一年，填 `contributionWage`、`pensionBase`、`source`、`sourceUrl`、`updatedAt`。
4. 改 `WAGE_DATA_VERSION` 和 `WAGE_DATA_LAST_VERIFIED`。
5. 跑：
   ```bash
   npm run test:unit
   npm run test:data
   npm run build
   ```
6. 开 PR → CI 绿 → merge → 自动部署。
7. 如果忘了更新，页面会显示「数据截至 X 年」；落后 2 年以上会出现过期警示。每月 CI 会开 issue 提醒。

**不需要改计算逻辑，不需要用户维护工资表。**

---

## 7. 风险与对策

| 风险                                     | 对策                                                 |
| ---------------------------------------- | ---------------------------------------------------- |
| 政策调整（最低年限、退休年龄、计发基数） | 数据/规则集中管理；来源页标注；测试覆盖；发版说明    |
| 内置数据过期                             | 数据版本 + 截止年份 + 过期警示 + 每月 CI issue       |
| 官方链接失效                             | 每月 `sources.yml` 检查；失败建 issue；保留标题/文号 |
| 数值精度                                 | 内部全精度，展示两位小数；黄金用例锁值               |
| 新手 Git 操作                            | 小步提交；每任务一 commit；PR + CI 门禁              |
| E2E 不稳定                               | 用 data-testid；避免依赖动画；失败看 trace           |
| 单文件过大                               | `check-single-file.mjs` 警告；当前预计 < 2MB         |
| 范围膨胀                                 | V1.0 明确不做利息/非整岁/过渡性养老金/多城市         |
| 浏览器兼容                               | Playwright Chromium；发版前手动 Safari/Firefox       |

---

## 8. 完成定义（Definition of Done）

- [x] `npm run lint`、`npm run format:check` 通过。
- [x] `npm run test:unit` 通过，核心模块覆盖率 100%。
- [x] 黄金用例所有中间值和最终值通过。
- [ ] `npm run test:e2e` 通过（桌面 + 移动 + a11y）——**暂缓，CEO 决定先做真实 Chrome 冒烟检查**。
- [x] `npm run build` 产出单文件 `dist/index.html`，`file://` 可打开（Chrome 冒烟已验证）。
- [ ] CI 的 `CI Success` 在 main 上绿——**本地无 remote，尚未实跑**。
- [ ] GitHub Pages 可访问——**本地无 remote，尚未部署**。
- [x] 页面显示数据版本、截止年份、最后核验日期。
- [x] 数据与假设页只读；高级覆盖可用并带标识。
- [x] 来源页 9 条官方来源可点击。
- [x] README、MODEL_SPECIFICATION、SOURCES、DATA_UPDATE、DISCLAIMER、CHANGELOG 完整。
- [ ] v1.0.0 Release 附件包含 `index.html`——**尚未打 tag/发布**。
- [x] 没有 console error；移动端无横向滚动（桌面 1280、移动 390 实测）。
