/**
 * 合规检查 —— 源自 B 的 src/data/complianceCheck.js，整合为经典脚本。
 * checkCompliance(text) -> { isSafe, foundWords[], safeText }
 * 命中极限词 / 违规话术时自动替换，供页面展示"合规已处理"。
 */
window.checkCompliance = (function () {
  const SAFE_REPLACEMENTS = {
    '全网最低': '以商品页面实时价格为准',
    '销量第一': '欢迎查看商品详情',
    '保证爆单': '欢迎按需选购',
    '日销千单': '具体销量以页面展示为准',
    '包治百病': '属于普通食品，不替代医疗建议',
    '100%有效': '实际体验因人而异',
    '绝对': '通常',
    '国家级': '相关资质以可核实的证明为准'
  };

  const forbiddenPattern = new RegExp(
    Object.keys(SAFE_REPLACEMENTS).sort((a, b) => b.length - a.length).join('|'),
    'g'
  );

  return function checkCompliance(text) {
    const foundWords = [];
    const safeText = String(text || '').replace(forbiddenPattern, (word) => {
      if (!foundWords.includes(word)) foundWords.push(word);
      return SAFE_REPLACEMENTS[word];
    });
    return { isSafe: foundWords.length === 0, foundWords, safeText };
  };
})();
