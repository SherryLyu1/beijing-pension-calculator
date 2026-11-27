# 年度数据更新

内置工资数据由项目维护者每年更新一次，普通用户不需要编辑。

## 数据文件

- 内置数据：`src/data/wageData.js`
- 数据版本：`WAGE_DATA_VERSION`
- 最后核验日期：`WAGE_DATA_LAST_VERIFIED`
- 数据截止年份：内置数据中的最大年度
- 政策来源：`src/config/policySources.js`

## 每年更新清单

1. **北京缴费基数上下限通告**（通常 9 月左右发布）
   - 读取全口径社平工资。
   - 可由「缴费基数下限 ÷ 60%」或「缴费基数上限 ÷ 300%」推导。
2. **北京养老金计发基数通告**（通常 11 月左右发布）
   - 读取当年计发基数。
3. 在 `src/data/wageData.js` 增加或修改对应年度：
   - `year`：整数年度；
   - `contributionWage`：缴费口径月社平；
   - `pensionBase`：待遇口径计发基数；
   - `source`：来源说明；
   - `sourceUrl`：官方链接；
   - `updatedAt`：最近更新日期。
4. 更新 `WAGE_DATA_VERSION`（例如 `2026.1`）和 `WAGE_DATA_LAST_VERIFIED`。
5. 同步更新 `src/config/policySources.js` 中对应年份的 S04/S05 条目和 `lastVerified`。
6. 运行：
   ```bash
   npm run test:data
   npm run test:unit
   npm run build
   npm run check:single-file
   ```
7. 发布新版本；页面会自动显示新的数据截止年份、版本和核验日期。

## 注意事项

- 不保存预测值；预测只由 `g` 在运行时生成。
- 内置数据只读，用户覆盖单独存储在 localStorage。
- 每条内置记录必须有 `source`、`sourceUrl` 和 `updatedAt`。
- 数据落后当前年份 2 年以上时，页面会提示「内置数据可能过期」；GitHub Actions 每月检查并建 issue。
- 开源后可以接受数据更新 PR，但必须由维护者核对官方来源后再合并。
