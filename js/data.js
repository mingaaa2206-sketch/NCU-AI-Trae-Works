/**
 * 数据与规则层 —— B（助农数据 & 脚本专家）的专属文件。
 *
 * A（本角色）这里是「临时 Mock 占位」，先把页面跑通、把接口钉死。
 * B 交付后，用真实数据替换本文件内部实现，但必须保持导出接口不变：
 *
 *   window.AGRI_DATA = {
 *     products,                        // 特产数组
 *     buildScript(product) -> [{ time, label, text }],   // 4 段式脚本
 *     answerLocally(question, product) -> string         // 价格/发货/售后本地兜底
 *   }
 *
 * 接口契约（字段名三方共同确认，勿改）：
 *   product = { id, name, origin, price, unit, shipDays, afterSale, sellingPoints[] }
 */
window.AGRI_DATA = (function () {
  // 4 个江西特产（产地均为真实主产区，仅用于比赛演示）
  const products = [
    {
      id: 'navel',
      name: '赣南脐橙',
      origin: '江西 · 赣州',
      price: 29,
      unit: '5 斤',
      shipDays: 48,
      afterSale: '坏果包赔',
      sellingPoints: ['赣南丘陵产区', '秋冬应季鲜果', '皮薄易剥']
    },
    {
      id: 'mandarin',
      name: '南丰蜜桔',
      origin: '江西 · 抚州南丰',
      price: 25,
      unit: '5 斤',
      shipDays: 48,
      afterSale: '坏果包赔',
      sellingPoints: ['南丰原产', '皮薄多汁', '酸甜适口']
    },
    {
      id: 'chrysanthemum',
      name: '婺源皇菊',
      origin: '江西 · 上饶婺源',
      price: 39,
      unit: '2 罐',
      shipDays: 72,
      afterSale: '罐装破损补发',
      sellingPoints: ['婺源山地种植', '一朵一杯', '清香回甘']
    },
    {
      id: 'pomelo',
      name: '井冈蜜柚',
      origin: '江西 · 吉安',
      price: 35,
      unit: '2 个',
      shipDays: 48,
      afterSale: '坏果包赔',
      sellingPoints: ['井冈山麓产区', '果肉细嫩', '耐储存']
    }
  ];

  /**
   * 4 段式脚本模板（每段 30–45 秒，可直接照读）。
   * 文案里的 {price}/{shipDays} 等全部取自 product，改价后会自动同步。
   */
  function buildScript(p) {
    return [
      {
        time: '0:00',
        label: '开场',
        text: `家人们好，欢迎来到助农直播间，我是今天的讲解员。今天给大家带来的是来自${p.origin}的${p.name}，规格是${p.unit}。今天不催单，咱们先把产地、品质、价格和发货都讲清楚，觉得合适再下单。`
      },
      {
        time: '0:45',
        label: '产地卖点',
        text: `先看产地。${p.name}来自${p.origin}，是它的主产区。${p.sellingPoints.join('、')}。大家看（演示时举起产品），我们卖的就是这个产区、这个季节的货，产地信息在页面上都能看到，不夸大。`
      },
      {
        time: '1:30',
        label: '价格发货',
        text: `价格说清楚：直播间演示价 ${p.price} 元 / ${p.unit}。下单后 ${p.shipDays} 小时内发货。价格、规格以页面显示为准；我在这儿现场改价，客服的回答也会跟着同步。`
      },
      {
        time: '2:15',
        label: '售后下单',
        text: `最后说售后，让大家放心：${p.afterSale}。收到货有任何问题，随时联系客服。想要的朋友点下方购物袋，选规格、填地址就行。今天不承诺销量，只把东西讲明白，你们看合适再拍。`
      }
    ];
  }

  /** 本地兜底问答：断网 / AI 超时也能答价格、发货、售后（通关要求） */
  function answerLocally(question, p) {
    const q = question || '';
    const hit = (...words) => words.some((w) => q.includes(w));

    if (hit('便宜', '优惠', '少点', '打折', '砍价', '价格', '多少钱', '价')) {
      return `现在是直播间演示价：¥${p.price} / ${p.unit}（${p.origin} · ${p.name}）。价格以页面显示为准，没有额外折扣承诺，觉得合适再下单。`;
    }
    if (hit('发货', '多久', '物流', '快递', '几天', '送到', '时效')) {
      return `${p.name}下单后 ${p.shipDays} 小时内发货，具体到货时间以页面说明为准。`;
    }
    if (hit('坏', '售后', '退', '赔', '破损', '质量', '不新鲜', '烂')) {
      return `售后政策是「${p.afterSale}」。收到有问题随时找客服，我们会跟进处理。`;
    }
    if (hit('产地', '哪里', '哪产', '正宗', '原产', '地方', '哪的')) {
      return `${p.name}的产地是${p.origin}，产地信息以商家实供为准。`;
    }
    if (hit('甜', '好吃', '口感', '怎么样', '品质', '新鲜')) {
      return `${p.sellingPoints.join('、')}。口感因人而异，建议按需少量先试。`;
    }
    return `这个问题我记下了。你可以直接问价格、发货或售后，也可以看中间的 3 分钟脚本，里面都写清楚了。`;
  }

  return { products, buildScript, answerLocally };
})();
