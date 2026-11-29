/**
 * 合规检查 —— 源自 B 的 src/data/complianceCheck.js，整合为经典脚本。
 * checkCompliance(text) -> { isSafe, foundWords[], safeText }
 * 命中极限词 / 违规话术时自动替换，供页面展示"合规已处理"。
 */
window.checkCompliance = (function () {
  const SAFE_REPLACEMENTS = {
    '全网最低价': '价格信息请以商品页面核实为准',
    '全网最低': '价格信息请以商品页面核实为准',
    '全网第一': '相关信息请核实',
    '销量第一': '销量信息请以页面可核实数据为准',
    '销量冠军': '销量信息请以页面可核实数据为准',
    '保证爆单': '销售情况需核实，不作承诺',
    '保证销量': '销售情况需核实，不作承诺',
    '稳赚不赔': '经营结果不作承诺',
    '日销千单': '具体销量以页面可核实数据为准',
    '日销万单': '具体销量以页面可核实数据为准',
    '包治百病': '医疗相关说法需核实，不作功效承诺',
    '根治': '医疗相关说法需核实，不作功效承诺',
    '治愈': '医疗相关说法需核实，不作功效承诺',
    '治疗': '医疗相关说法需核实，不作功效承诺',
    '降血糖': '健康相关说法需核实，不作功效承诺',
    '降血压': '健康相关说法需核实，不作功效承诺',
    '抗癌': '健康相关说法需核实，不作功效承诺',
    '防癌': '健康相关说法需核实，不作功效承诺',
    '100%有效': '效果相关说法需核实，不作承诺',
    '百分百有效': '效果相关说法需核实，不作承诺',
    '绝对有效': '效果相关说法需核实，不作承诺',
    '绝对': '相关说法需核实',
    '国家级': '相关资质以可核实的证明为准',
    '世界级': '相关资质以可核实的证明为准',
    '最高级': '等级信息需核实',
    '最顶级': '等级信息需核实',
    '顶级': '等级信息需核实',
    '独一无二': '相关说法需核实',
    '永久有效': '有效期限需核实',
    '零风险': '相关条件需核实',
    '最便宜': '价格信息请以商品页面核实为准'
  };

  const forbiddenPattern = new RegExp(
    Object.keys(SAFE_REPLACEMENTS)
      .sort((a, b) => b.length - a.length)
      .map((word) => word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))
      .join('|'),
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
