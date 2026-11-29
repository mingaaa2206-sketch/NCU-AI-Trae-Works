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

const forbiddenPattern = new RegExp(Object.keys(SAFE_REPLACEMENTS).sort((a, b) => b.length - a.length).join('|'), 'g');

export function checkCompliance(text) {
  const foundWords = [];
  const safeText = text.replace(forbiddenPattern, (word) => {
    if (!foundWords.includes(word)) foundWords.push(word);
    return SAFE_REPLACEMENTS[word];
  });

  return { isSafe: foundWords.length === 0, foundWords, safeText };
}
