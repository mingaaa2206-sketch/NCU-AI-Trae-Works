/**
 * 本地兜底问答 —— 源自 B 的 src/data/qaFallback.js，整合为经典脚本。
 * answerQuestionLocal(question, productInfo) -> { reply, basis }
 * 断网 / AI 超时也能回答商品信息，未知细节待核实。
 */
window.answerQuestionLocal = function (question, productInfo) {
  const { name, origin, spec, price, shipping, afterSale, sellingPoints } = productInfo;
  const points = (sellingPoints || []).filter(Boolean).join('；');

  if (/售后|退货|退款|损坏|破损|压伤|赔|质量问题|坏了|变质|发霉|(?:收到|到货|拿到).*(?:受潮|坏|损)|(?:受潮|坏|损).*(?:收到|到货|拿到)/.test(question)) {
    return {
      reply: `要是收到货有问题，${afterSale}。您先留好照片和包装，联系客户服务核实处理。`,
      basis: `依据售后规则：${afterSale}`
    };
  }

  if (/储存|储藏|保存|存放|保质期|保质|放多久|放几天|冷藏|冷冻|受潮|防潮|开封/.test(question)) {
    return {
      reply: `这款${name}的储存条件、开封后保存方式和保质期天数还需核实，请先查看包装标签或向客服确认。如何防潮也要按包装说明来，暂不建议具体保存天数。`,
      basis: '商品资料未提供储存条件与保质期，待核实'
    };
  }

  if (/吃法|怎么吃|如何吃|食用|冲泡|泡水|怎么泡|如何泡|水温|开水|煮|泡多久/.test(question)) {
    return {
      reply: `这款${name}具体怎么吃、是否适合冲泡，以及冲泡水温、用量和时长都还待核实。咱先看包装食用说明，或请客服确认后再操作。`,
      basis: '商品资料未提供食用或冲泡说明，水温、用量和时长待核实'
    };
  }

  if (/礼盒|送礼|送人|礼品|礼袋/.test(question)) {
    return {
      reply: `这款${name}目前提供的规格是${spec}。是否有礼盒、礼袋以及送礼包装还待核实，请先看商品页面或向客服确认，不先承诺礼盒配置。`,
      basis: `依据商品规格${spec}；礼盒与送礼包装待核实`
    };
  }

  if (/价格|多少钱|几块|几元|贵|优惠|便宜|多买|买多|折扣|打折|满减|团购|批发|规格|多大|几斤|克装/.test(question)) {
    return {
      reply: `这款${name}是${spec}，页面标价${price}元，实际下单价格请看商品页面。是否能便宜、多买是否有优惠以及具体折扣都待核实，以页面活动或客服确认为准。`,
      basis: `依据${price}元/${spec}的商品标价与规格；优惠和多买折扣待核实`
    };
  }

  if (/发货|快递|配送|物流|包邮|运费|多久到|几天到|哪里发/.test(question)) {
    return {
      reply: `发货安排是这样：${shipping}。具体能不能送到您那儿，请下单前看看页面说明。`,
      basis: `依据发货说明：${shipping}`
    };
  }

  if (/产地|哪里产|哪里种|品质|好吃|口感|新鲜|正宗|怎么样/.test(question)) {
    return {
      reply: `这款${name}标注的产地是${origin}。${points ? `商品资料标注：${points}。` : '更多品质和口感细节还待核实。'}具体信息请结合商品页面和包装核对。`,
      basis: `依据产地${origin}${points ? '及商品卖点' : '；其他品质细节待核实'}`
    };
  }

  return {
    reply: `您问的这点我先不瞎说，这款${name}标注的产地是${origin}，页面标价${price}元；发货说明是${shipping}，售后按这条来：${afterSale}。其他细节我帮您核对清楚再答。`,
    basis: `依据产地${origin}、标价${price}元、发货和售后说明；其他问题待核实`
  };
};
