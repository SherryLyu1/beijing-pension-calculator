import { fileURLToPath } from "node:url";
import { POLICY_SOURCES } from "../src/config/policySources.js";

const DEFAULT_TIMEOUT_MS = 10_000;
const USER_AGENT = "beijing-pension-calculator-source-check/1.0";

/**
 * 对官方来源的 HTTP 状态分类。
 *
 * 403/429 视为站点拒绝自动请求，只警告；404、5xx 等视为链接失效。
 *
 * @param {number} status HTTP 状态码。
 * @returns {"ok"|"warn"|"fail"} 分类结果。
 */
export function classifySourceStatus(status) {
  if (status >= 200 && status < 400) {
    return "ok";
  }
  if (status === 403 || status === 429) {
    return "warn";
  }
  return "fail";
}

/**
 * 检查全部官方来源。
 *
 * @param {object} [options]
 * @param {Array<object>} [options.sources] 来源列表，默认使用 POLICY_SOURCES。
 * @param {typeof fetch} [options.fetchImpl] 可注入的 fetch，便于测试。
 * @param {number} [options.timeoutMs] 单条请求超时。
 * @returns {Promise<{results: Array<object>, failures: number, warnings: number}>} 检查结果。
 */
export async function checkSources({
  sources = POLICY_SOURCES,
  fetchImpl = fetch,
  timeoutMs = DEFAULT_TIMEOUT_MS,
} = {}) {
  const results = [];

  for (const source of sources) {
    try {
      const response = await fetchImpl(source.url, {
        method: "GET",
        redirect: "follow",
        headers: { "user-agent": USER_AGENT },
        signal: AbortSignal.timeout(timeoutMs),
      });
      results.push({
        id: source.id,
        url: source.url,
        status: response.status,
        outcome: classifySourceStatus(response.status),
      });
    } catch (error) {
      results.push({
        id: source.id,
        url: source.url,
        status: null,
        outcome: "fail",
        error: error instanceof Error ? error.message : String(error),
      });
    }
  }

  return {
    results,
    failures: results.filter((result) => result.outcome === "fail").length,
    warnings: results.filter((result) => result.outcome === "warn").length,
  };
}

/**
 * CLI 入口。
 *
 * @returns {Promise<void>}
 */
async function main() {
  const { results, failures, warnings } = await checkSources();
  for (const result of results) {
    const status = result.status ?? "ERROR";
    console.log(`${result.outcome.toUpperCase().padEnd(4)} ${result.id} ${status} ${result.url}`);
    if (result.error) {
      console.log(`     ${result.error}`);
    }
  }
  console.log(`\n来源检查完成：${results.length} 条，失败 ${failures}，警告 ${warnings}`);
  if (failures > 0) {
    process.exitCode = 1;
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  await main();
}
