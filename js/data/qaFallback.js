/**
 * 本地兜底问答 —— 源自 B 的 src/data/qaFallback.js，整合为经典脚本。
 * answerQuestionLocal(question, productInfo) -> { reply, basis }
 * 断网 / AI 超时也能答价格、发货、售后。
 */
window.answerQuestionLocal = function (question, productInfo) {
  const { name, origin, spec, price, shipping, afterSale, sellingPoints } = productInfo;

  if (/价格|多少钱|几块|几元|贵|优惠|规格|多大|几斤|克装/.test(question)) {
    return {
      reply: `这款${name}是${spec}，页面标价${price}元，实际下单价格请看商品页面。`,
      basis: `依据${price}元/${spec}的商品标价与规格`
    };
  }

  if (/发货|快递|配送|物流|包邮|运费|多久到|几天到|哪里发/.test(question)) {
    return {
      reply: `发货安排是这样：${shipping}。具体能不能送到您那儿，请下单前看看页面说明。`,
      basis: `依据发货说明：${shipping}`
    };
  }

  if (/售后|退货|退款|坏|损|压伤|赔|受潮|质量问题/.test(question)) {
    return {
      reply: `要是收到货有问题，${afterSale}。您先留好照片和包装，找客服说清楚就行。`,
      basis: `依据售后规则：${afterSale}`
    };
  }

  if (/产地|哪里产|哪里种|品质|好吃|口感|新鲜|正宗|怎么样/.test(question)) {
    return {
      reply: `这款${name}标注的产地是${origin}。${sellingPoints[0]}，具体样子我可以拿近点给您看看。`,
      basis: `依据产地${origin}及商品卖点`
    };
  }

  return {
    reply: `您问的这点我先不瞎说，这款${name}标注的产地是${origin}，页面标价${price}元；发货说明是${shipping}，售后按这条来：${afterSale}。其他细节我帮您核对清楚再答。`,
    basis: `依据产地${origin}、标价${price}元、发货和售后说明；其他问题待核实`
  };
};
