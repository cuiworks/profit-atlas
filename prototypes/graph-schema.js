/**
 * 极简商业利润网状图 Schema (Pure Data)
 * AI 只需输出此轻量 JSON，Player 自动完成力导向排布、利润占比圆环映射与节点下钻。
 */
window.PROFIT_NETWORK_SCHEMAS = [
  {
    schemaVersion: "2.0-graph",
    id: "fresh-tea-network",
    trigger: {
      id: "root",
      label: "15元鲜果茶",
      unitPrice: 15.0,
      currency: "¥"
    },
    nodes: [
      {
        id: "n_brand",
        label: "品牌总部",
        tier: "winner",
        profitShare: 22,
        costPct: 62,
        marginPct: 38,
        unitAmount: 1.65,
        players: ["蜜雪冰城", "古茗", "霸王茶姬"],
        children: [
          { id: "n_brand_1", label: "统采物料加价", profitShare: 15, marginPct: 34, unitAmount: 1.25 },
          { id: "n_brand_2", label: "加盟与管理费", profitShare: 7, marginPct: 75, unitAmount: 0.40 }
        ]
      },
      {
        id: "n_platform",
        label: "外卖/团购平台",
        tier: "winner",
        profitShare: 24,
        costPct: 30,
        marginPct: 70,
        unitAmount: 2.25,
        players: ["美团", "抖音本地生活", "饿了么"],
        children: [
          { id: "n_platform_1", label: "基础佣金抽成", profitShare: 10, marginPct: 60, unitAmount: 1.05 },
          { id: "n_platform_2", label: "竞价投流广告", profitShare: 14, marginPct: 82, unitAmount: 1.20 }
        ]
      },
      {
        id: "n_landlord",
        label: "商圈房东",
        tier: "winner",
        profitShare: 19,
        costPct: 18,
        marginPct: 82,
        unitAmount: 2.40,
        players: ["购物中心", "临街业主", "转店中介"],
        children: [
          { id: "n_landlord_1", label: "商铺固定租金", profitShare: 15, marginPct: 85, unitAmount: 2.00 },
          { id: "n_landlord_2", label: "转让费与物业", profitShare: 4, marginPct: 65, unitAmount: 0.40 }
        ]
      },
      {
        id: "n_ingredients",
        label: "原料/糖浆厂",
        tier: "normal",
        profitShare: 14,
        costPct: 66,
        marginPct: 34,
        unitAmount: 3.60,
        players: ["佳禾食品", "德馨食品", "田野股份"],
        children: [
          { id: "n_ing_1", label: "风味糖浆代工", profitShare: 8, marginPct: 38, unitAmount: 1.80 },
          { id: "n_ing_2", label: "茶底与鲜果基地", profitShare: 6, marginPct: 24, unitAmount: 1.80 }
        ]
      },
      {
        id: "n_store",
        label: "加盟店主",
        tier: "squeezed",
        profitShare: 12,
        costPct: 87,
        marginPct: 13,
        unitAmount: 4.20,
        players: ["单店加盟商", "夫妻店"],
        children: [
          { id: "n_store_1", label: "店员人工水电", profitShare: 0, marginPct: 0, unitAmount: 2.25 },
          { id: "n_store_2", label: "店主实际净利", profitShare: 12, marginPct: 13, unitAmount: 1.95 }
        ]
      },
      {
        id: "n_packaging",
        label: "包材/设备商",
        tier: "normal",
        profitShare: 9,
        costPct: 72,
        marginPct: 28,
        unitAmount: 0.90,
        players: ["家联科技", "南王科技", "二手设备商"],
        children: [
          { id: "n_pkg_1", label: "定制杯与吸管", profitShare: 5, marginPct: 26, unitAmount: 0.65 },
          { id: "n_pkg_2", label: "制冰/封口设备", profitShare: 4, marginPct: 38, unitAmount: 0.25 }
        ]
      }
    ],
    links: [
      { source: "root", target: "n_store", label: "消费支付" },
      { source: "root", target: "n_platform", label: "线上点单" },
      { source: "n_platform", target: "n_store", label: "流量抽佣" },
      { source: "n_store", target: "n_landlord", label: "房租支出" },
      { source: "n_store", target: "n_brand", label: "强制进货" },
      { source: "n_brand", target: "n_ingredients", label: "原料集采" },
      { source: "n_brand", target: "n_packaging", label: "包材集采" },
      { source: "n_packaging", target: "n_store", label: "设备耗材" }
    ]
  },
  {
    schemaVersion: "2.0-graph",
    id: "parcel-station-network",
    trigger: {
      id: "root",
      label: "小区快递驿站",
      unitPrice: 2.2,
      currency: "¥"
    },
    nodes: [
      {
        id: "p_hq",
        label: "快递总部",
        tier: "winner",
        profitShare: 29,
        costPct: 76,
        marginPct: 24,
        unitAmount: 0.42,
        players: ["中通", "圆通", "韵达"],
        children: [
          { id: "p_hq_1", label: "电子面单费", profitShare: 18, marginPct: 68, unitAmount: 0.22 },
          { id: "p_hq_2", label: "中转规模溢价", profitShare: 11, marginPct: 18, unitAmount: 0.20 }
        ]
      },
      {
        id: "p_upsell",
        label: "寄件与副业",
        tier: "winner",
        profitShare: 26,
        costPct: 48,
        marginPct: 52,
        unitAmount: 0.0,
        players: ["散客退换寄件", "社区团购", "洗护代收"],
        children: [
          { id: "p_up_1", label: "散客寄件差价", profitShare: 18, marginPct: 55, unitAmount: 0.0 },
          { id: "p_up_2", label: "团购与洗护佣金", profitShare: 8, marginPct: 42, unitAmount: 0.0 }
        ]
      },
      {
        id: "p_trunk",
        label: "干线与分拣",
        tier: "normal",
        profitShare: 16,
        costPct: 82,
        marginPct: 18,
        unitAmount: 0.78,
        players: ["甩挂车队", "中科微至"],
        children: [
          { id: "p_tr_1", label: "重卡干线运输", profitShare: 9, marginPct: 14, unitAmount: 0.50 },
          { id: "p_tr_2", label: "自动分拣设备", profitShare: 7, marginPct: 32, unitAmount: 0.28 }
        ]
      },
      {
        id: "p_saas",
        label: "灯条/短信商",
        tier: "normal",
        profitShare: 13,
        costPct: 42,
        marginPct: 58,
        unitAmount: 0.0,
        players: ["智能灯条厂", "短信云通道", "出库仪厂商"],
        children: [
          { id: "p_sa_1", label: "无人灯条硬件", profitShare: 7, marginPct: 48, unitAmount: 0.0 },
          { id: "p_sa_2", label: "取件码短信费", profitShare: 6, marginPct: 65, unitAmount: 0.0 }
        ]
      },
      {
        id: "p_station",
        label: "驿站派件盘",
        tier: "squeezed",
        profitShare: 9,
        costPct: 69,
        marginPct: 31,
        unitAmount: 0.55,
        players: ["菜鸟驿站", "兔喜生活", "妈妈驿站"],
        children: [
          { id: "p_st_1", label: "底商房租人工", profitShare: 0, marginPct: 0, unitAmount: 0.38 },
          { id: "p_st_2", label: "派件留存净利", profitShare: 9, marginPct: 31, unitAmount: 0.17 }
        ]
      },
      {
        id: "p_branch",
        label: "末端派件网点",
        tier: "squeezed",
        profitShare: 7,
        costPct: 84,
        marginPct: 16,
        unitAmount: 0.45,
        players: ["区县加盟网点", "片区快递员"],
        children: [
          { id: "p_br_1", label: "短驳与快递员", profitShare: 7, marginPct: 16, unitAmount: 0.35 },
          { id: "p_br_2", label: "投诉延误罚款", profitShare: 0, marginPct: 0, unitAmount: 0.10 }
        ]
      }
    ],
    links: [
      { source: "p_hq", target: "p_trunk", label: "面单路由" },
      { source: "p_trunk", target: "p_branch", label: "干线到站" },
      { source: "p_branch", target: "p_station", label: "派费 ¥0.55" },
      { source: "p_station", target: "root", label: "邻居取件" },
      { source: "root", target: "p_upsell", label: "流量转化" },
      { source: "p_saas", target: "p_station", label: "硬件/短信" },
      { source: "p_upsell", target: "p_branch", label: "散客寄件" }
    ]
  }
];
