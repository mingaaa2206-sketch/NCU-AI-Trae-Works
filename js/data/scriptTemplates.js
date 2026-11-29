/**
 * 3 分钟脚本模板 —— 源自 B 的 src/data/scriptTemplates.js，整合为经典脚本。
 * generateLocalScript(productInfo, style) -> [{ time, title, action, speech }]
 * style: 'energetic' 热情版 | 其它（默认）亲切版
 */
window.generateLocalScript = function (productInfo, style) {
  const { name, origin, spec, price, shipping, afterSale, sellingPoints } = productInfo;
  const points = (sellingPoints || []).filter(Boolean).join('；');
  const pointSpeech = points ? `商品资料标注：${points}。` : '更多商品特点还待核实，咱先看页面和包装说明。';

  if (style === 'energetic') {
    return [
      {
        time: '0:00-0:30',
        title: '破冰留人',
        action: '拿起产品，对着镜头打招呼',
        speech: `朋友们，看过来！今天一起看看这款${name}！想看细节吗？扣个“看”，我把产品拿近些！`
      },
      {
        time: '0:30-1:30',
        title: '品质实证',
        action: '展示实物、包装与可核对的产地信息',
        speech: `产地看这里：${origin}，这是商品标注的信息！${pointSpeech}想看实物还是包装？评论告诉我，我拿近点给大家看！`
      },
      {
        time: '1:30-2:30',
        title: '价格机制',
        action: '展示规格与店铺页面价格',
        speech: `规格${spec}，页面标价${price}元！看清楚了吗？想核对价格就扣个“价格”！下单前看页面实时价格和规格，适合自己再拍！`
      },
      {
        time: '2:30-3:00',
        title: '售后兜底与引导',
        action: '指向发货、售后说明与商品链接',
        speech: `发货怎么安排？${shipping}！售后也说明白：${afterSale}。还有什么想问的？评论打出来！先核对，再选购，合适就点链接看看！`
      }
    ];
  }

  return [
    {
      time: '0:00-0:30',
      title: '破冰留人',
      action: '手拿产品，像和邻居聊天一样打招呼',
      speech: `大家好呀，今天跟大伙聊聊这款${name}。先别急着买，我拿给你们看看。`
    },
    {
      time: '0:30-1:30',
      title: '品质实证',
      action: '展示实物、包装与可核对的产地信息',
      speech: `这款标注的产地是${origin}，咱一起看看实物和包装。${pointSpeech}有什么想看的，尽管问，我给大伙看清楚。`
    },
    {
      time: '1:30-2:30',
      title: '价格机制',
      action: '展示规格与店铺页面价格',
      speech: `规格是${spec}，页面标价${price}元。买前再看看页面上的实时价格和规格，觉得合适再下单。`
    },
    {
      time: '2:30-3:00',
      title: '售后兜底与引导',
      action: '指向发货、售后说明与商品链接',
      speech: `发货是这么安排的：${shipping}。万一有问题，${afterSale}。不明白的先问我，弄清楚再拍就好。`
    }
  ];
};
