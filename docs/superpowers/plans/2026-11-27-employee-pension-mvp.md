# 职工养老 MVP（A 方案）实施计划

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 在现有单引擎中加入「职工养老」参保类型，复用时间轴、工资预测、养老金公式、资格与回本逻辑，支持个人 8% / 单位 16% 的缴费与成本展示，不计算过渡性养老金和视同缴费。

**Architecture:** 以 `inputs.scheme`（`flexible` / `employee`）选择参保类型；新增 scheme 配置与「缴费基数策略」函数，把灵活就业的「社平 × K」和职工的「本人工资按社平 60%–300% 封顶」统一成 `contributionBase + contributionIndex`，再交给同一套缴费、账户、养老金和资格计算。`scheme` 存在 `inputs` 内，避免 storage schema 升级，旧数据默认灵活就业。

**Tech Stack:** Vue 3、JavaScript、Vitest、Vue Test Utils、zod 4、Vite。

> **执行状态（2026-11-27）：已完成。** Commits：`22727a4`（scheme/基数）、`dcde394`（场景）、`195cab2`（校验）、`561fd60`（状态）、`ec15674`（UI）、`6ab7057`（结果）、`ed12f9c`（年度/公式）、`cc48e3d`（文档）。384 个测试通过，核心模块覆盖率 100%；Chrome 生产单文件实测职工模式 10,310.13 元/月（生产 2025 数据），夹具职工用例 10,182.55 元/月。

---

## 0. 范围与假设

- 只做北京；退休年龄仍由用户输入 40–70 的整数，不自动套用性别/岗位退休表。
- 职工模式输入：当前月工资、个人工资年增长率、社平工资年增长率 `g`、历史缴费年限、历史平均缴费指数、账户余额、历史个人缴费金额。
- 缴费基数 = 当前月工资按个人工资增长率增长后，落在当年社平工资的 60%–300% 区间内。
- 职工费率：个人 8%，单位 16%，个人账户划入 8%；单位部分不进入个人账户。
- 回本年限只按**个人**缴费成本计算；单位缴费单独展示。
- 不做过渡性养老金、视同缴费年限、个人账户利息。
- 灵活就业现有结果必须逐值不变（golden case 回归）。

## 1. 文件结构

- Create: `src/config/schemeConfig.js` — scheme 枚举、费率、标签。
- Create: `src/calculator/contributionBase.js` — 按 scheme 计算缴费基数与缴费指数。
- Modify: `src/calculator/contributionCost.js` — 通用年度个人/单位缴费。
- Modify: `src/calculator/pension.js` — 按缴费基数计算账户新增（新增 `calculateAnnualAccountIncrease`）。
- Modify: `src/calculator/scenario.js` — 编排两种 scheme，输出个人/单位成本。
- Modify: `src/calculator/validation.js` — scheme 条件校验。
- Modify: `src/app/state.js` — scheme 默认值、切换、保存、计算。
- Create: `src/components/SchemeSelector.vue` — 参保类型切换。
- Modify: `src/App.vue` — 条件输入、固定参数、结果接线。
- Modify: `src/components/ResultPanel.vue`、`ModelCaveats.vue`、`AnnualDetailTable.vue`、`FormulaNotes.vue` — 职工口径展示。
- Create: `tests/fixtures/employee-golden-case.json` — 职工黄金用例。
- Create/Modify tests: `tests/unit/schemeConfig.test.js`、`contributionBase.test.js`、`contributionCost.test.js`、`pension.test.js`、`scenario.test.js`、`validation.test.js`、`state.test.js`、`tests/component/SchemeSelector.test.js`、`App.test.js`、`ResultPanel.test.js`、`AnnualDetailTable.test.js`、`SourcesPage.test.js`（FormulaNotes 可放这里）。
- Modify docs: `README.md`、`MODEL_SPECIFICATION.md`、`CHANGELOG.md`、`package.json`（1.1.0）。

## 2. 职工黄金用例

`tests/fixtures/employee-golden-case.json`：

```json
{
  "scheme": "employee",
  "currentYear": 2026,
  "birthYear": 1991,
  "retirementAge": 60,
  "lifeExpectancy": 85,
  "historicalYears": 10,
  "historicalIndex": 1.0,
  "accountBalance": 100000,
  "historicalContribution": 80000,
  "currentMonthlyWage": 12000,
  "wageGrowthRate": 0.02,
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
    "totalContributionYears": 35,
    "averageIndex": 1.0,
    "retirementPreviousPensionBase": 19301.246993702713,
    "basicPension": 6755.43644779595,
    "futureAccountIncrease": 376368.83386791823,
    "retirementAccountBalance": 476368.83386791823,
    "personalAccountPension": 3427.113912718836,
    "totalPension": 10182.550360514786,
    "futurePersonalCost": 376368.83386791823,
    "futureEmployerCost": 752737.6677358365,
    "futureTotalCost": 1129106.5016037547,
    "totalInvestment": 456368.83386791823,
    "paybackYears": 3.7348930090375885,
    "minimumYears": 20,
    "eligible": true
  }
}
```

---

### Task 1: Scheme 配置与缴费基数

**Files:**

- Create: `src/config/schemeConfig.js`
- Create: `src/calculator/contributionBase.js`
- Modify: `src/calculator/contributionCost.js`
- Test: `tests/unit/schemeConfig.test.js`, `tests/unit/contributionBase.test.js`, `tests/unit/contributionCost.test.js`

- [ ] **Step 1: 写失败测试**

`tests/unit/schemeConfig.test.js`：

```js
import { describe, it, expect } from "vitest";
import {
  SCHEME,
  SCHEME_CONFIG,
  getSchemeConfig,
  normalizeScheme,
} from "../../src/config/schemeConfig.js";

describe("schemeConfig", () => {
  it("defines flexible and employee rates", () => {
    expect(SCHEME_CONFIG.flexible.personalContributionRate).toBe(0.2);
    expect(SCHEME_CONFIG.flexible.employerContributionRate).toBe(0);
    expect(SCHEME_CONFIG.employee.personalContributionRate).toBe(0.08);
    expect(SCHEME_CONFIG.employee.employerContributionRate).toBe(0.16);
    expect(SCHEME_CONFIG.employee.accountAllocationRate).toBe(0.08);
  });

  it("normalizes unknown schemes to flexible", () => {
    expect(normalizeScheme("employee")).toBe(SCHEME.EMPLOYEE);
    expect(normalizeScheme("other")).toBe(SCHEME.FLEXIBLE);
    expect(normalizeScheme(undefined)).toBe(SCHEME.FLEXIBLE);
    expect(getSchemeConfig("employee").label).toBe("职工养老");
  });
});
```

`tests/unit/contributionBase.test.js`：

```js
import { describe, it, expect } from "vitest";
import { calculateContributionBase } from "../../src/calculator/contributionBase.js";

const baseInput = {
  contributionWage: 12000,
  coefficient: 0.6,
  currentMonthlyWage: 12000,
  wageGrowthRate: 0.02,
  currentYear: 2026,
};

describe("calculateContributionBase", () => {
  it("uses social wage times K for flexible employment", () => {
    const result = calculateContributionBase({
      ...baseInput,
      scheme: "flexible",
      year: 2027,
    });
    expect(result.base).toBe(7200);
    expect(result.index).toBe(0.6);
    expect(result.capped).toBe(false);
  });

  it("uses grown wage for employee and keeps it inside 60%-300%", () => {
    const result = calculateContributionBase({
      ...baseInput,
      scheme: "employee",
      contributionWage: 12240,
      year: 2027,
    });
    expect(result.index).toBeCloseTo(1, 10);
    expect(result.base).toBeCloseTo(12240, 10);
  });

  it("caps a low employee wage at 60% of social wage", () => {
    const result = calculateContributionBase({
      ...baseInput,
      scheme: "employee",
      contributionWage: 12240,
      currentMonthlyWage: 5000,
      year: 2027,
    });
    expect(result.index).toBe(0.6);
    expect(result.base).toBeCloseTo(7344, 10);
    expect(result.capped).toBe(true);
  });

  it("caps a high employee wage at 300% of social wage", () => {
    const result = calculateContributionBase({
      ...baseInput,
      scheme: "employee",
      contributionWage: 12240,
      currentMonthlyWage: 50000,
      year: 2027,
    });
    expect(result.index).toBe(3);
    expect(result.base).toBeCloseTo(36720, 10);
    expect(result.capped).toBe(true);
  });

  it("rejects missing employee wage and non-positive social wage", () => {
    expect(() =>
      calculateContributionBase({
        ...baseInput,
        scheme: "employee",
        currentMonthlyWage: null,
        year: 2027,
      }),
    ).toThrow(TypeError);
    expect(() =>
      calculateContributionBase({
        ...baseInput,
        scheme: "flexible",
        contributionWage: 0,
        year: 2027,
      }),
    ).toThrow(RangeError);
  });
});
```

`tests/unit/contributionCost.test.js` 追加（合并到现有 import，避免重复导入）：

```js
import {
  calculateAnnualContributionCost,
  calculateAnnualContributions,
} from "../../src/calculator/contributionCost.js";

it("splits personal and employer annual contributions", () => {
  const result = calculateAnnualContributions(12000, {
    personalRate: 0.08,
    employerRate: 0.16,
  });
  expect(result.personal).toBeCloseTo(11520, 10);
  expect(result.employer).toBeCloseTo(23040, 10);
  expect(result.total).toBeCloseTo(34560, 10);
});

it("defaults employer rate to zero", () => {
  const result = calculateAnnualContributions(12000, { personalRate: 0.08 });
  expect(result.employer).toBe(0);
  expect(result.total).toBeCloseTo(11520, 10);
});
```

`tests/unit/pension.test.js` 追加：

```js
import { calculateAnnualAccountIncrease } from "../../src/calculator/pension.js";

it("calculates annual account increase from contribution base", () => {
  expect(calculateAnnualAccountIncrease(12000)).toBeCloseTo(11520, 10);
});
```

- [ ] **Step 2: 运行确认失败**

Run: `npx vitest run tests/unit/schemeConfig.test.js tests/unit/contributionBase.test.js tests/unit/contributionCost.test.js`
Expected: FAIL（模块/函数不存在）。

- [ ] **Step 3: 实现**

`src/config/schemeConfig.js`：

```js
import { MODEL_CONFIG } from "./modelConfig.js";

export const SCHEME = Object.freeze({
  FLEXIBLE: "flexible",
  EMPLOYEE: "employee",
});

export const SCHEME_OPTIONS = Object.freeze([
  {
    value: SCHEME.FLEXIBLE,
    label: "灵活就业",
    description: "自己选缴费基数，费率 20%，全部由个人承担。",
  },
  {
    value: SCHEME.EMPLOYEE,
    label: "职工养老",
    description: "按本人工资缴费，个人 8% + 单位 16%，仅个人 8% 进账户。",
  },
]);

export const SCHEME_CONFIG = Object.freeze({
  [SCHEME.FLEXIBLE]: Object.freeze({
    label: "灵活就业",
    personalContributionRate: MODEL_CONFIG.flexibleEmploymentContributionRate,
    employerContributionRate: 0,
    accountAllocationRate: MODEL_CONFIG.personalAccountAllocationRate,
    baseMode: "coefficient",
  }),
  [SCHEME.EMPLOYEE]: Object.freeze({
    label: "职工养老",
    personalContributionRate: 0.08,
    employerContributionRate: 0.16,
    accountAllocationRate: MODEL_CONFIG.personalAccountAllocationRate,
    baseMode: "wage",
  }),
});

export function normalizeScheme(value) {
  return value === SCHEME.EMPLOYEE ? SCHEME.EMPLOYEE : SCHEME.FLEXIBLE;
}

export function getSchemeConfig(value) {
  return SCHEME_CONFIG[normalizeScheme(value)];
}
```

`src/calculator/contributionBase.js`：

```js
import { MODEL_CONFIG } from "../config/modelConfig.js";
import { getSchemeConfig, normalizeScheme } from "../config/schemeConfig.js";

export function calculateContributionBase({
  scheme,
  contributionWage,
  coefficient,
  currentMonthlyWage,
  wageGrowthRate,
  year,
  currentYear,
}) {
  if (!Number.isFinite(contributionWage) || contributionWage <= 0) {
    throw new RangeError("contributionWage must be greater than 0");
  }
  const config = getSchemeConfig(scheme);
  if (config.baseMode === "coefficient") {
    if (!Number.isFinite(coefficient)) {
      throw new TypeError("coefficient must be a finite number");
    }
    return { base: contributionWage * coefficient, index: coefficient, capped: false };
  }
  if (!Number.isFinite(currentMonthlyWage) || currentMonthlyWage <= 0) {
    throw new TypeError("currentMonthlyWage must be greater than 0");
  }
  const wage = currentMonthlyWage * Math.pow(1 + (wageGrowthRate ?? 0), year - currentYear);
  const rawIndex = wage / contributionWage;
  const index = Math.min(
    Math.max(rawIndex, MODEL_CONFIG.coefficientMin),
    MODEL_CONFIG.coefficientMax,
  );
  return {
    base: contributionWage * index,
    index,
    capped: index !== rawIndex,
  };
}
```

`src/calculator/contributionCost.js` 追加：

```js
export function calculateAnnualContributions(contributionBase, { personalRate, employerRate = 0 }) {
  const personal = contributionBase * personalRate * 12;
  const employer = contributionBase * employerRate * 12;
  return { personal, employer, total: personal + employer };
}
```

`src/calculator/pension.js` 追加：

```js
/**
 * 按缴费基数计算个人账户年度新增。
 *
 * @param {number} contributionBase 缴费基数（元/月）。
 * @returns {number} 个人账户年新增（元/年）。
 */
export function calculateAnnualAccountIncrease(contributionBase) {
  return contributionBase * MODEL_CONFIG.personalAccountAllocationRate * 12;
}
```

- [ ] **Step 4: 运行确认通过**

Run: `npx vitest run tests/unit/schemeConfig.test.js tests/unit/contributionBase.test.js tests/unit/contributionCost.test.js`
Expected: PASS。

- [ ] **Step 5: Commit**

```bash
git add src/config/schemeConfig.js src/calculator/contributionBase.js src/calculator/contributionCost.js tests/unit/schemeConfig.test.js tests/unit/contributionBase.test.js tests/unit/contributionCost.test.js
git commit -m "feat: add scheme config and contribution base strategies"
```

---

### Task 2: 场景编排支持两种 scheme

**Files:**

- Create: `tests/fixtures/employee-golden-case.json`
- Modify: `src/calculator/scenario.js`
- Test: `tests/unit/scenario.test.js`、`tests/unit/employeeGoldenCase.test.js`

- [ ] **Step 1: 写失败测试**

先创建上面的职工黄金夹具。再写 `tests/unit/employeeGoldenCase.test.js`：

```js
import { describe, it, expect } from "vitest";
import caseData from "../fixtures/employee-golden-case.json";
import { calculateScenario } from "../../src/calculator/scenario.js";

describe("employee golden case", () => {
  it("matches employee pension and split contribution costs", () => {
    const result = calculateScenario(caseData);
    const e = caseData.expected;

    expect(result.scheme).toBe("employee");
    expect(result.currentAge).toBe(e.currentAge);
    expect(result.retirementYear).toBe(e.retirementYear);
    expect(result.futureYears).toBe(e.futureYears);
    expect(result.totalContributionYears).toBe(e.totalContributionYears);
    expect(result.averageIndex).toBeCloseTo(e.averageIndex, 10);
    expect(result.retirementPreviousPensionBase).toBeCloseTo(e.retirementPreviousPensionBase, 6);
    expect(result.basicPension).toBeCloseTo(e.basicPension, 6);
    expect(result.futureAccountIncrease).toBeCloseTo(e.futureAccountIncrease, 6);
    expect(result.retirementAccountBalance).toBeCloseTo(e.retirementAccountBalance, 6);
    expect(result.personalAccountPension).toBeCloseTo(e.personalAccountPension, 6);
    expect(result.totalPension).toBeCloseTo(e.totalPension, 6);
    expect(result.futureContributionCost).toBeCloseTo(e.futurePersonalCost, 6);
    expect(result.futureEmployerCost).toBeCloseTo(e.futureEmployerCost, 6);
    expect(result.futureTotalContributionCost).toBeCloseTo(e.futureTotalCost, 6);
    expect(result.totalInvestment).toBeCloseTo(e.totalInvestment, 6);
    expect(result.paybackYears).toBeCloseTo(e.paybackYears, 6);
    expect(result.minimumYears).toBe(e.minimumYears);
    expect(result.eligible).toBe(e.eligible);
    expect(result.annualRows).toHaveLength(25);
    expect(result.annualRows[0].contributionBase).toBeCloseTo(12240, 6);
  });
});
```

- [ ] **Step 2: 运行确认失败**

Run: `npx vitest run tests/unit/employeeGoldenCase.test.js`
Expected: FAIL（`scheme`/`futureEmployerCost` 不存在或数值不符）。

- [ ] **Step 3: 实现**

在 `scenario.js` 中：

1. 导入：

```js
import { calculateContributionBase } from "./contributionBase.js";
import { calculateAnnualContributions } from "./contributionCost.js";
import { getSchemeConfig, normalizeScheme } from "../config/schemeConfig.js";
import { calculateAnnualAccountIncrease } from "./pension.js";
```

2. 解构新增：

```js
scheme = "flexible",
currentMonthlyWage,
wageGrowthRate = growthRate,
```

3. 在 annualRows 前计算配置：

```js
const normalizedScheme = normalizeScheme(scheme);
const schemeConfig = getSchemeConfig(normalizedScheme);
```

4. 替换 annualRows map：

```js
const annualRows = contributionYears.map((row) => {
  const { base, index, capped } = calculateContributionBase({
    scheme: normalizedScheme,
    contributionWage: row.contributionWage,
    coefficient,
    currentMonthlyWage,
    wageGrowthRate,
    year: row.year,
    currentYear,
  });
  const contributions = calculateAnnualContributions(base, {
    personalRate: schemeConfig.personalContributionRate,
    employerRate: schemeConfig.employerContributionRate,
  });
  return {
    ...row,
    contributionBase: base,
    contributionIndex: index,
    contributionCapped: capped,
    annualCost: contributions.personal,
    employerCost: contributions.employer,
    totalAnnualCost: contributions.total,
    annualAccountIncrease: calculateAnnualAccountIncrease(base),
  };
});
```

5. 汇总：

```js
const futureContributionCost = annualRows.reduce((sum, row) => sum + row.annualCost, 0);
const futureEmployerCost = annualRows.reduce((sum, row) => sum + row.employerCost, 0);
const futureTotalContributionCost = annualRows.reduce((sum, row) => sum + row.totalAnnualCost, 0);
const futureAccountIncrease = annualRows.reduce((sum, row) => sum + row.annualAccountIncrease, 0);
const sumContributionBases = annualRows.reduce((sum, row) => sum + row.contributionBase, 0);
```

6. 平均指数：

```js
const futureAverageIndex =
  annualRows.length > 0
    ? annualRows.reduce((sum, row) => sum + row.contributionIndex, 0) / annualRows.length
    : 0;
const averageIndex = calculateAverageContributionIndex(
  historicalIndex,
  historicalYears,
  normalizedScheme === "employee" ? futureAverageIndex : coefficient,
  timeline.futureYears,
);
```

7. 返回对象新增：

```js
scheme: normalizedScheme,
personalContributionRate: schemeConfig.personalContributionRate,
employerContributionRate: schemeConfig.employerContributionRate,
futureEmployerCost,
futureTotalContributionCost,
sumContributionBases,
```

`futureContributionCost` 保持「个人未来缴费成本」语义；`totalInvestment` 保持「历史个人缴费 + 未来个人缴费」。

- [ ] **Step 4: 运行确认通过**

Run:

```bash
npx vitest run tests/unit/employeeGoldenCase.test.js tests/unit/goldenCase.test.js tests/unit/scenario.test.js
```

Expected: PASS，灵活就业 golden 数值不变。

- [ ] **Step 5: Commit**

```bash
git add src/calculator/scenario.js src/calculator/pension.js tests/fixtures/employee-golden-case.json tests/unit/employeeGoldenCase.test.js tests/unit/scenario.test.js
git commit -m "feat: calculate employee scenario with split contributions"
```

---

### Task 3: scheme 条件校验

**Files:**

- Modify: `src/calculator/validation.js`
- Test: `tests/unit/validation.test.js`

- [ ] **Step 1: 写失败测试**

追加：

```js
it("requires coefficient in flexible mode", () => {
  const input = { ...valid, scheme: "flexible" };
  delete input.coefficient;
  const result = validateInputs(input);
  expect(result.ok).toBe(false);
  expect(result.issues.some((i) => i.path[0] === "coefficient")).toBe(true);
});

it("accepts employee mode with wage inputs and no coefficient", () => {
  const input = {
    ...valid,
    scheme: "employee",
    currentMonthlyWage: 12000,
    wageGrowthRate: 0.02,
  };
  delete input.coefficient;
  const result = validateInputs(input);
  expect(result.ok).toBe(true);
  expect(result.value.scheme).toBe("employee");
  expect(result.value.currentMonthlyWage).toBe(12000);
});

it("requires current wage in employee mode", () => {
  const result = validateInputs({
    ...valid,
    scheme: "employee",
    currentMonthlyWage: null,
    wageGrowthRate: 0.02,
  });
  expect(result.ok).toBe(false);
  expect(result.issues.some((i) => i.path[0] === "currentMonthlyWage")).toBe(true);
});

it("rejects wage growth rate outside 0%-20%", () => {
  const result = validateInputs({
    ...valid,
    scheme: "employee",
    currentMonthlyWage: 12000,
    wageGrowthRate: 0.21,
  });
  expect(result.ok).toBe(false);
});

it("requires wage growth rate in employee mode", () => {
  const result = validateInputs({
    ...valid,
    scheme: "employee",
    currentMonthlyWage: 12000,
    wageGrowthRate: null,
  });
  expect(result.ok).toBe(false);
  expect(result.issues.some((i) => i.path[0] === "wageGrowthRate")).toBe(true);
});
```

- [ ] **Step 2: 运行确认失败**

Run: `npx vitest run tests/unit/validation.test.js`
Expected: FAIL。

- [ ] **Step 3: 实现**

在 `inputSchema` 中加入（用 optional 而不是 default，避免污染 `value` 破坏既有精确断言）：

```js
scheme: z.enum(["flexible", "employee"]).optional(),
currentMonthlyWage: z.number().positive().nullish(),
wageGrowthRate: z.number().min(0).max(0.2).nullish(),
```

把 `coefficient` 改为：

```js
coefficient: z
  .number()
  .min(MODEL_CONFIG.coefficientMin)
  .max(MODEL_CONFIG.coefficientMax)
  .optional(),
```

新增：

```js
function collectSchemeIssues(data) {
  const issues = [];
  const scheme = data?.scheme === "employee" ? "employee" : "flexible";
  if (scheme === "flexible" && !Number.isFinite(data?.coefficient)) {
    issues.push({ path: ["coefficient"], message: "请输入未来缴费指数 K" });
  }
  if (scheme === "employee") {
    if (!Number.isFinite(data?.currentMonthlyWage) || data.currentMonthlyWage <= 0) {
      issues.push({ path: ["currentMonthlyWage"], message: "请输入当前月工资" });
    }
    if (!Number.isFinite(data?.wageGrowthRate)) {
      issues.push({ path: ["wageGrowthRate"], message: "请输入个人工资年增长率" });
    }
  }
  return issues;
}
```

在 `validateInputs` 中，年龄/开始年份检查之后：

```js
issues.push(...collectSchemeIssues(data));
```

注意：schema 失败时也执行；字段错误可能和 schema 重复，界面按字段去重。

- [ ] **Step 4: 运行确认通过**

Run: `npx vitest run tests/unit/validation.test.js`
Expected: PASS。

- [ ] **Step 5: Commit**

```bash
git add src/calculator/validation.js tests/unit/validation.test.js
git commit -m "feat: validate scheme-specific inputs"
```

---

### Task 4: 状态与持久化

**Files:**

- Modify: `src/app/state.js`
- Test: `tests/unit/state.test.js`

- [ ] **Step 1: 写失败测试**

追加：

```js
it("defaults to flexible and switches scheme without clearing common inputs", () => {
  const state = createAppState({ currentYear: 2026 });
  fillValid(state);

  expect(state.inputs.scheme).toBe("flexible");
  state.setScheme("employee");
  expect(state.inputs.scheme).toBe("employee");
  expect(state.inputs.birthYear).toBe(1991);
  expect(state.result.value).toBeNull();

  state.inputs.currentMonthlyWage = 12000;
  state.inputs.wageGrowthRate = 0.02;
  expect(state.result.value.totalPension).toBeGreaterThan(0);
  expect(state.result.value.futureEmployerCost).toBeGreaterThan(0);
});

it("persists scheme and restores it", async () => {
  const state = createAppState({ currentYear: 2026 });
  state.setScheme("employee");
  await nextTick();

  expect(readStoredState().inputs.scheme).toBe("employee");
  const reloaded = createAppState({ currentYear: 2026 });
  expect(reloaded.inputs.scheme).toBe("employee");
});
```

- [ ] **Step 2: 运行确认失败**

Run: `npx vitest run tests/unit/state.test.js`
Expected: FAIL（`setScheme`/字段不存在）。

- [ ] **Step 3: 实现**

`defaultInputs()` 增加：

```js
scheme: "flexible",
currentMonthlyWage: null,
wageGrowthRate: DEFAULT_GROWTH_RATE,
```

同步更新 `tests/unit/state.test.js` 中「starts from defaults」的完整对象断言，加入这三个字段。

新增函数：

```js
function setScheme(value) {
  inputs.scheme = value === "employee" ? "employee" : "flexible";
  markTouched("scheme");
}
```

在返回对象中暴露 `setScheme`。保留 `growthRate` 顶层不变；`scheme`、`currentMonthlyWage`、`wageGrowthRate` 都在 `inputs` 内，自动走现有 watcher 持久化。

`reset()` / `clearInputs()` 使用 `defaultInputs()`，因此会回到灵活就业。

- [ ] **Step 4: 运行确认通过**

Run: `npx vitest run tests/unit/state.test.js tests/unit/storage.test.js`
Expected: PASS；storage schema 不变。

- [ ] **Step 5: Commit**

```bash
git add src/app/state.js tests/unit/state.test.js
git commit -m "feat: add scheme state and persistence"
```

---

### Task 5: 参保类型 UI 与输入

**Files:**

- Create: `src/components/SchemeSelector.vue`
- Modify: `src/App.vue`
- Modify: `src/styles/components.css`
- Test: `tests/component/SchemeSelector.test.js`、`tests/component/App.test.js`

- [ ] **Step 1: 写失败测试**

`tests/component/SchemeSelector.test.js`：

```js
import { describe, it, expect } from "vitest";
import { mount } from "@vue/test-utils";
import SchemeSelector from "../../src/components/SchemeSelector.vue";

describe("SchemeSelector", () => {
  it("renders both schemes and emits the selected value", async () => {
    const wrapper = mount(SchemeSelector, { props: { modelValue: "flexible" } });
    const employee = wrapper.get('input[value="employee"]');

    await employee.setValue(true);
    expect(wrapper.emitted("update:modelValue")).toEqual([["employee"]]);
    expect(wrapper.text()).toContain("职工养老");
    expect(wrapper.text()).toContain("个人 8% + 单位 16%");
  });
});
```

`App.test.js` 追加：

```js
it("switches to employee inputs and hides K", async () => {
  const wrapper = mount(App);
  await wrapper.get('[data-testid="scheme-employee"]').setValue(true);
  await nextTick();

  expect(wrapper.find("#current-monthly-wage").exists()).toBe(true);
  expect(wrapper.find("#wage-growth-rate").exists()).toBe(true);
  expect(wrapper.find("#coefficient").exists()).toBe(false);
  expect(wrapper.text()).toContain("个人 8% + 单位 16%");
});
```

- [ ] **Step 2: 运行确认失败**

Run: `npx vitest run tests/component/SchemeSelector.test.js tests/component/App.test.js`
Expected: FAIL。

- [ ] **Step 3: 实现**

`src/components/SchemeSelector.vue`：

```vue
<script setup>
import { SCHEME_OPTIONS } from "../config/schemeConfig.js";

defineProps({
  modelValue: { type: String, default: "flexible" },
});
defineEmits(["update:modelValue"]);
</script>

<template>
  <fieldset class="scheme-selector" data-testid="scheme-selector">
    <legend class="card__title">参保类型</legend>
    <div class="scheme-selector__options">
      <label
        v-for="option in SCHEME_OPTIONS"
        :key="option.value"
        class="scheme-option"
        :class="{ 'scheme-option--active': modelValue === option.value }"
      >
        <input
          type="radio"
          name="scheme"
          :value="option.value"
          :checked="modelValue === option.value"
          :data-testid="`scheme-${option.value}`"
          @change="$emit('update:modelValue', option.value)"
        />
        <span class="scheme-option__title">{{ option.label }}</span>
        <span class="scheme-option__description">{{ option.description }}</span>
      </label>
    </div>
  </fieldset>
</template>
```

在 `App.vue`：

- 导入 `SchemeSelector` 和 `getSchemeConfig`，解构 `setScheme`。
- 在计算面板第一个 card 前加：

```vue
<SchemeSelector :model-value="inputs.scheme" @update:model-value="setScheme" />
```

- `FIELD_LABELS` 增加：

```js
scheme: "参保类型",
currentMonthlyWage: "当前月工资",
wageGrowthRate: "个人工资年增长率",
```

- 历史缴费金额说明动态：

```vue
:description=" inputs.scheme === 'employee' ?
'历史个人累计缴费金额，只用于个人累计投入和回本年限，不影响养老金。' :
'只用于累计投入和回本年限，不影响养老金金额；留空按 0 计算。' "
```

- C 区：

```vue
<InputField v-if="inputs.scheme === 'flexible'" id="coefficient" label="未来缴费指数 K" ... />
<template v-else>
  <InputField
    id="current-monthly-wage"
    label="当前月工资"
    :model-value="inputs.currentMonthlyWage"
    unit="元/月"
    :error="inputError('currentMonthlyWage')"
    required
    :min="0.01"
    :step="0.01"
    description="按当年社平工资的 60%–300% 封顶后作为缴费基数。"
    @update:model-value="(value) => updateInput('currentMonthlyWage', value)"
  />
  <InputField
    id="wage-growth-rate"
    label="个人工资年增长率"
    :model-value="inputs.wageGrowthRate"
    :display-scale="100"
    unit="%"
    :error="inputError('wageGrowthRate')"
    required
    :min="0"
    :max="20"
    :step="0.1"
    description="用于预测未来个人工资和缴费基数。"
    @update:model-value="(value) => updateInput('wageGrowthRate', value)"
  />
</template>
```

- g 的 label/description 动态：

```vue
:label="inputs.scheme === 'employee' ? '社平工资年增长率 g' : '工资年增长率 g'" :description="
inputs.scheme === 'employee' ? '用于预测未来社平工资和计发基数。' :
'用于预测未来缴费工资与计发基数。' "
```

- `fixedRates` 改为：

```js
const fixedRates = computed(() => {
  const config = getSchemeConfig(inputs.scheme);
  return {
    personal: Math.round(config.personalContributionRate * 100),
    employer: Math.round(config.employerContributionRate * 100),
    account: Math.round(config.accountAllocationRate * 100),
    basic: Math.round(MODEL_CONFIG.basicPensionRate * 100),
  };
});
```

- 固定参数网格按 scheme 条件渲染：灵活就业保留现有三张；职工显示「个人缴费比例 8%」「单位缴费比例 16%」「个人账户划入比例 8%」「基础养老金计发比例 1%」「记账利率 不计算利息」。

CSS 增加 `.scheme-selector`、`.scheme-selector__options`、`.scheme-option`，移动端单列。

- [ ] **Step 4: 运行确认通过**

Run: `npx vitest run tests/component/SchemeSelector.test.js tests/component/App.test.js`
Expected: PASS。

- [ ] **Step 5: Commit**

```bash
git add src/components/SchemeSelector.vue src/App.vue src/styles/components.css tests/component/SchemeSelector.test.js tests/component/App.test.js
git commit -m "feat: add scheme selector and employee inputs"
```

---

### Task 6: 结果面板与模型披露

**Files:**

- Modify: `src/components/ResultPanel.vue`、`src/components/ModelCaveats.vue`
- Modify: `src/App.vue`
- Test: `tests/component/ResultPanel.test.js`

- [ ] **Step 1: 写失败测试**

追加：

```js
it("shows split personal and employer costs in employee mode", () => {
  const employeeResult = calculateScenario(employeeCase);
  const wrapper = mountPanel({ scheme: "employee", result: employeeResult });

  expect(wrapper.get('[data-testid="future-cost"]').text()).toContain("376,368.83 元");
  expect(wrapper.get('[data-testid="future-employer-cost"]').text()).toContain("752,737.67 元");
  expect(wrapper.get('[data-testid="future-total-cost"]').text()).toContain("1,129,106.50 元");
  expect(wrapper.get('[data-testid="total-investment"]').text()).toContain("456,368.83 元");
  expect(wrapper.get('[data-testid="model-caveats"]').text()).toContain("单位缴费");
});
```

`mountPanel` 默认 props 增加 `scheme: "flexible"`；文件顶部导入 `employeeCase from "../fixtures/employee-golden-case.json"`。

- [ ] **Step 2: 运行确认失败**

Run: `npx vitest run tests/component/ResultPanel.test.js`
Expected: FAIL。

- [ ] **Step 3: 实现**

`ResultPanel.vue`：

- props 增加 `scheme: { type: String, default: "flexible" }`。
- `rows` 中：
  - `future-cost` 标签：`props.scheme === "employee" ? "未来个人缴费成本" : "未来累计缴费成本"`。
  - 在 `future-cost` 后插入 employee-only 行：
    ```js
    ...(props.scheme === "employee"
      ? [
          { key: "future-employer-cost", label: "未来单位缴费成本", value: result.futureEmployerCost, unit: "元", format: "number", precision: 2, testId: "future-employer-cost" },
          { key: "future-total-cost", label: "未来合计缴费成本", value: result.futureTotalContributionCost, unit: "元", format: "number", precision: 2, testId: "future-total-cost" },
        ]
      : []),
    ```
  - `total-investment` 标签：employee 用「个人累计投入」。
  - 历史成本备注 employee 文案：「历史个人缴费金额未填写，回本年限与个人累计投入只含未来个人缴费。」
- 传 `<ModelCaveats :data-info="dataInfo" :scheme="scheme" />`。
- `ModelCaveats.vue` props 增加 `scheme` 默认 flexible；在列表中加入 employee-only：
  ```
  职工模式：个人缴费 8%、单位缴费 16%，仅个人 8% 进入个人账户（依据 S01、S03）。
  ```
  并保留「不计算过渡性养老金」。
- `App.vue` 给 ResultPanel 传 `:scheme="inputs.scheme"`。

- [ ] **Step 4: 运行确认通过**

Run: `npx vitest run tests/component/ResultPanel.test.js`
Expected: PASS。

- [ ] **Step 5: Commit**

```bash
git add src/components/ResultPanel.vue src/components/ModelCaveats.vue src/App.vue tests/component/ResultPanel.test.js
git commit -m "feat: show employee contribution split in results"
```

---

### Task 7: 年度明细与公式说明

**Files:**

- Modify: `src/components/AnnualDetailTable.vue`、`src/components/FormulaNotes.vue`
- Modify: `src/App.vue`
- Test: `tests/component/AnnualDetailTable.test.js`、`tests/component/SourcesPage.test.js`

- [ ] **Step 1: 写失败测试**

`AnnualDetailTable.test.js` 顶部补充：

```js
import employeeCase from "../fixtures/employee-golden-case.json";
const employeeResult = calculateScenario(employeeCase);
```

追加：

```js
it("shows employee personal and employer costs per year", () => {
  const wrapper = mountTable({
    rows: employeeResult.annualRows,
    coefficient: null,
    scheme: "employee",
  });
  const row = wrapper.get('[data-testid="annual-row-2027"]');

  expect(row.text()).toContain("100.00%");
  expect(row.text()).toContain("11,750.40");
  expect(row.text()).toContain("23,500.80");
});
```

`SourcesPage.test.js` 的 FormulaNotes 测试追加：

```js
it("shows employee contribution rates", () => {
  const wrapper = mount(FormulaNotes, { props: { scheme: "employee" } });
  expect(wrapper.text()).toContain("个人缴费 = 缴费基数 × 8%");
  expect(wrapper.text()).toContain("单位缴费 = 缴费基数 × 16%");
});
```

- [ ] **Step 2: 运行确认失败**

Run: `npx vitest run tests/component/AnnualDetailTable.test.js tests/component/SourcesPage.test.js`
Expected: FAIL。

- [ ] **Step 3: 实现**

`AnnualDetailTable.vue`：

- props 增加 `scheme` 默认 `"flexible"`。
- `displayRows`：`contributionBase` 优先用 `row.contributionBase`，没有时回退 `contributionWage * coefficient`。
- 表格在 employee 时增加两列（放在个人年缴费后）：
  - `单位年缴费（元）`：`formatNumber(row.employerCost, 2)`；
  - 累计单位缴费：新增 `cumulativeEmployer`。
- 个人成本列 label 动态：flexible「年缴费成本」；employee「个人年缴费」。
- K/缴费指数列：employee 显示 `formatNumber(row.contributionIndex * 100, 2) + "%"`；flexible 保持 `coefficientText`。
- 卡片同样按 scheme 增加单位成本。
- `App.vue` 传 `:scheme="inputs.scheme"`。

`FormulaNotes.vue`：

- props `scheme` 默认 flexible。
- 基础养老金、账户养老金、最低年限不变。
- 个人缴费/账户新增行按 scheme 显示：
  - flexible：「缴费基数 × 20%」「缴费基数 × 8%」；
  - employee：「个人缴费 = 缴费基数 × 8%」「单位缴费 = 缴费基数 × 16%」「个人账户新增 = 缴费基数 × 8%」。
- `App.vue` 传 `:scheme="inputs.scheme"`。

- [ ] **Step 4: 运行确认通过**

Run: `npx vitest run tests/component/AnnualDetailTable.test.js tests/component/SourcesPage.test.js`
Expected: PASS。

- [ ] **Step 5: Commit**

```bash
git add src/components/AnnualDetailTable.vue src/components/FormulaNotes.vue src/App.vue tests/component/AnnualDetailTable.test.js tests/component/SourcesPage.test.js
git commit -m "feat: show employee costs in annual detail and formulas"
```

---

### Task 8: 文档与浏览器验收

**Files:**

- Modify: `README.md`、`MODEL_SPECIFICATION.md`、`CHANGELOG.md`、`package.json`/`package-lock.json`
- Test: 全量检查 + Chrome 冒烟

- [ ] **Step 1: 更新文档**

README：

- 功能增加「灵活就业 / 职工养老切换；职工个人 8% + 单位 16%」。
- 模型说明增加职工模式假设与限制。
- 版本改 1.1.0。

MODEL_SPECIFICATION：

- 新增「职工养老模式」一节：缴费基数封顶、个人/单位费率、平均指数、成本与回本口径、不做过渡性养老金。

CHANGELOG：

```md
## [1.1.0] - 2026-11-27

### Added

- 新增职工养老 MVP：个人 8% + 单位 16%，缴费基数按社平 60%–300% 封顶。
- 结果与年度明细拆分个人/单位缴费成本；回本年限按个人成本计算。
```

`package.json` 版本改为 `1.1.0`，运行 `npm install --package-lock-only --ignore-scripts` 同步 lockfile。

- [ ] **Step 2: 全量检查**

```bash
export PATH="/Users/Lvshy/.nvm/versions/node/v20.20.2/bin:$PATH"
npm test
npm run test:unit
npm run test:data
npm run lint
npm run format:check
npm run build
npm run check:single-file
npm run check:data
```

Expected: 全部 PASS，核心模块覆盖率 100%。

- [ ] **Step 3: Chrome 冒烟**

启动 `npm run dev -- --port 4173 --strictPort`，用真实 Chrome：

- 切到职工养老；
- 输入出生 1991、退休 60、预期寿命 85、历史 10 年、历史指数 1.0、账户 100000、历史个人缴费 80000、当前月工资 12000、个人工资增长 2%、社平增长 2%；
- 首月养老金应为 **10,182.55**；
- 年度明细显示个人 11,520、单位 23,040（2027 年）；
- 移动端无横向滚动，console 无 error。

- [ ] **Step 4: Commit**

```bash
git add README.md MODEL_SPECIFICATION.md CHANGELOG.md package.json package-lock.json
git commit -m "docs: document employee pension MVP"
```

---

## 3. 自审清单

- [ ] scheme 存在 `inputs` 内，旧本地数据无需迁移，默认灵活就业。
- [ ] 灵活就业 golden case 所有中间值不变。
- [ ] 职工缴费基数上下限 60%/300% 有边界测试。
- [ ] 单位缴费不进入个人账户，回本只按个人成本。
- [ ] 不计算过渡性养老金在结果页和文档中明确披露。
- [ ] 切换 scheme 不丢失共同输入。
- [ ] 所有新字段有中文 label、错误提示和 aria 关联。
- [ ] 移动端年度明细仍用卡片，无横向滚动。
