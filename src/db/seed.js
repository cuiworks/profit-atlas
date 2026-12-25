import { getConfig } from "../config/env.js";
import { createDatabase } from "./database.js";
import { createGraphRepo } from "./graphRepo.js";
import { validateAndNormalizeGraph } from "../schema/graphSchema.js";

export const SEED_GRAPHS = [
  {
    id: "seed-fresh-tea-15",
    prompt: "楼下 15 元一杯的鲜果茶",
    schema: {
      schemaVersion: "2.1-graph",
      id: "seed-fresh-tea-15",
      trigger: { id: "root", label: "15元鲜果茶", unitPrice: 15.0, currency: "¥" },
      nodes: [
        {
          id: "n_brand",
          label: "品牌总部",
          tier: "winner",
          profitShare: 21,
          marginPct: 22,
          unitRevenue: 4.55,
          unitAmount: 1.0,
          insight: "九成收入来自向加盟商卖原料，不靠直营卖茶赚钱",
          players: ["蜜雪冰城", "古茗", "霸王茶姬"],
          children: [
            {
              id: "n_brand_1",
              label: "统采物料加价",
              tier: "winner",
              profitShare: 15,
              marginPct: 20,
              unitRevenue: 3.6,
              unitAmount: 0.72,
              insight: "万店规模集采压价，赚取稳定供应链剪刀差",
              players: ["大咖国际", "品牌中央仓"]
            },
            {
              id: "n_brand_2",
              label: "加盟与管理费",
              tier: "winner",
              profitShare: 6,
              marginPct: 70,
              unitRevenue: 0.4,
              unitAmount: 0.28,
              insight: "按店收加盟费与流水抽点，边际成本极低",
              players: ["品牌招商中心"]
            }
          ]
        },
        {
          id: "n_platform",
          label: "外卖与投流平台",
          tier: "winner",
          profitShare: 22,
          marginPct: 35,
          unitRevenue: 3.0,
          unitAmount: 1.05,
          insight: "神券补贴多由商家分摊，竞价投流抽水最狠",
          players: ["美团", "抖音本地生活", "饿了么"],
          children: [
            {
              id: "n_platform_1",
              label: "基础佣金抽成",
              tier: "winner",
              profitShare: 9,
              marginPct: 30,
              unitRevenue: 1.43,
              unitAmount: 0.43,
              insight: "每单线上成交固定抽取技术服务费",
              players: ["美团外卖", "饿了么"]
            },
            {
              id: "n_platform_2",
              label: "竞价投流广告",
              tier: "winner",
              profitShare: 13,
              marginPct: 55,
              unitRevenue: 1.13,
              unitAmount: 0.62,
              insight: "500米内门店越密集，买曝光点击单价越高",
              players: ["点金推广", "抖音本地推"]
            }
          ]
        },
        {
          id: "n_landlord",
          label: "商圈房东",
          tier: "winner",
          profitShare: 17,
          marginPct: 68,
          unitRevenue: 1.19,
          unitAmount: 0.81,
          insight: "好点位生意越火续约越涨租，旱涝保收",
          players: ["购物中心", "临街业主", "转店中介"],
          children: [
            {
              id: "n_landlord_1",
              label: "商铺固定租金",
              tier: "winner",
              profitShare: 13,
              marginPct: 72,
              unitRevenue: 0.86,
              unitAmount: 0.62,
              insight: "淡季同样按月收租，优先吃走门店现金流",
              players: ["核心商圈业主"]
            },
            {
              id: "n_landlord_2",
              label: "转让费与物业",
              tier: "normal",
              profitShare: 4,
              marginPct: 55,
              unitRevenue: 0.35,
              unitAmount: 0.19,
              insight: "街区换手率越高，中介和物业赚得越稳",
              players: ["商业地产中介"]
            }
          ]
        },
        {
          id: "n_ingredients",
          label: "原料与糖浆厂",
          tier: "normal",
          profitShare: 13,
          marginPct: 16,
          unitRevenue: 3.88,
          unitAmount: 0.62,
          insight: "风味糖浆与奶基底工业化走量，配方绑定难替换",
          players: ["佳禾食品", "德馨食品", "田野股份"],
          children: [
            {
              id: "n_ing_1",
              label: "风味糖浆代工",
              tier: "normal",
              profitShare: 8,
              marginPct: 20,
              unitRevenue: 1.9,
              unitAmount: 0.38,
              insight: "爆款风味定制配方毛利显著高于大宗原料",
              players: ["德馨食品", "鲜活饮品"]
            },
            {
              id: "n_ing_2",
              label: "茶底与鲜果基地",
              tier: "normal",
              profitShare: 5,
              marginPct: 12,
              unitRevenue: 2.0,
              unitAmount: 0.24,
              insight: "产地直采靠规模平抑气候与损耗波动",
              players: ["茶园合作社", "冷链贸易商"]
            }
          ]
        },
        {
          id: "n_store",
          label: "加盟店主",
          tier: "squeezed",
          profitShare: 11,
          marginPct: 9,
          unitRevenue: 5.89,
          unitAmount: 0.53,
          insight: "前期垫资28万风险最大，日销过170杯才算保本",
          players: ["单店加盟商", "夫妻店"],
          children: [
            {
              id: "n_store_1",
              label: "店主实际净利",
              tier: "squeezed",
              profitShare: 11,
              marginPct: 9,
              unitRevenue: 5.89,
              unitAmount: 0.53,
              insight: "未扣装修折旧前的经营净利，淡季极易转亏",
              players: ["一线加盟商"]
            },
            {
              id: "n_store_2",
              label: "人工水电与报损",
              tier: "squeezed",
              profitShare: 0,
              marginPct: 0,
              unitRevenue: 0,
              unitAmount: 0,
              insight: "鲜果隔夜损耗与高峰排班人力吞噬毛利",
              players: ["门店店员"]
            }
          ]
        },
        {
          id: "n_packaging",
          label: "包材与设备商",
          tier: "normal",
          profitShare: 8,
          marginPct: 18,
          unitRevenue: 2.11,
          unitAmount: 0.38,
          insight: "每轮IP联名都要重印杯袋，只赌总出杯量不赌单店",
          players: ["家联科技", "南王科技", "二手设备商"],
          children: [
            {
              id: "n_pkg_1",
              label: "定制杯与保温袋",
              tier: "normal",
              profitShare: 5,
              marginPct: 15,
              unitRevenue: 1.6,
              unitAmount: 0.24,
              insight: "高频消耗品持续复购，联名换版自带溢价",
              players: ["恒鑫生活", "富岭股份"]
            },
            {
              id: "n_pkg_2",
              label: "制冰机与二手回收",
              tier: "winner",
              profitShare: 3,
              marginPct: 35,
              unitRevenue: 0.4,
              unitAmount: 0.14,
              insight: "开店卖新设备，闭店两折回收再五折卖新手",
              players: ["商用设备厂", "二手收尸队"]
            }
          ]
        },
        {
          id: "n_fintech",
          label: "支付SaaS与税费",
          tier: "normal",
          profitShare: 8,
          marginPct: 40,
          unitRevenue: 0.95,
          unitAmount: 0.38,
          insight: "每杯扫码抽支付费率+小程序收银年费，积少成多",
          players: ["微信/支付宝", "美团收银", "税务合规"],
          children: [
            {
              id: "n_fin_1",
              label: "支付通道费率",
              tier: "winner",
              profitShare: 5,
              marginPct: 48,
              unitRevenue: 0.5,
              unitAmount: 0.24,
              insight: "按流水千分之三至六自动扣除，无坏账风险",
              players: ["微信支付", "支付宝"]
            },
            {
              id: "n_fin_2",
              label: "点单SaaS与质检",
              tier: "normal",
              profitShare: 3,
              marginPct: 32,
              unitRevenue: 0.44,
              unitAmount: 0.14,
              insight: "小程序会员系统按店收年费，黏性极强",
              players: ["哗啦啦", "客如云"]
            }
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
        { source: "n_packaging", target: "n_store", label: "设备耗材" },
        { source: "n_store", target: "n_fintech", label: "支付与SaaS" }
      ],
      disruptors: [
        {
          name: "9.9元现磨咖啡",
          threatLevel: "high",
          shareImpact: "抢占下午茶钱包",
          reason: "更低单价与提神复购高频分流15元中端果茶客群",
          players: ["瑞幸咖啡", "库迪咖啡"]
        },
        {
          name: "瓶装无糖茶饮",
          threatLevel: "medium",
          shareImpact: "分流日常解渴",
          reason: "5元即饮无糖茶以零糖低价和零等待替代现制茶",
          players: ["东方树叶", "三得利"]
        }
      ]
    }
  },
  {
    id: "seed-parcel-station",
    prompt: "小区门口的快递驿站",
    schema: {
      schemaVersion: "2.1-graph",
      id: "seed-parcel-station",
      trigger: { id: "root", label: "小区快递驿站", unitPrice: 2.2, currency: "¥" },
      nodes: [
        {
          id: "p_hq",
          label: "快递总部",
          tier: "winner",
          profitShare: 27,
          marginPct: 24,
          unitRevenue: 1.08,
          unitAmount: 0.26,
          insight: "靠电子面单与亿级包裹规模效应沉淀稳定净利",
          players: ["中通", "圆通", "韵达"],
          children: [
            {
              id: "p_hq_1",
              label: "电子面单费",
              tier: "winner",
              profitShare: 17,
              marginPct: 65,
              unitRevenue: 0.25,
              unitAmount: 0.16,
              insight: "按票收取面单路由费，边际成本接近零",
              players: ["通达系总部"]
            },
            {
              id: "p_hq_2",
              label: "中转规模溢价",
              tier: "normal",
              profitShare: 10,
              marginPct: 16,
              unitRevenue: 0.62,
              unitAmount: 0.1,
              insight: "全自动转运中心摊薄单票操作成本",
              players: ["全国转运枢纽"]
            }
          ]
        },
        {
          id: "p_upsell",
          label: "寄件与社区副业",
          tier: "winner",
          profitShare: 25,
          marginPct: 48,
          unitRevenue: 0.5,
          unitAmount: 0.24,
          insight: "把免费取件邻居转成高毛利寄件与团购，一单顶25单派件",
          players: ["散客退换寄件", "社区团购", "洗护代收"],
          children: [
            {
              id: "p_up_1",
              label: "散客寄件差价",
              tier: "winner",
              profitShare: 17,
              marginPct: 52,
              unitRevenue: 0.31,
              unitAmount: 0.16,
              insight: "退换货寄件单票净赚4~6元，零额外获客费",
              players: ["菜鸟裹裹", "线下议价"]
            },
            {
              id: "p_up_2",
              label: "团购与洗护抽佣",
              tier: "normal",
              profitShare: 8,
              marginPct: 38,
              unitRevenue: 0.21,
              unitAmount: 0.08,
              insight: "不压货不占地，纯赚邻居信任介绍费",
              players: ["多多买菜", "中央洗护厂"]
            }
          ]
        },
        {
          id: "p_trunk",
          label: "干线与自动分拣",
          tier: "normal",
          profitShare: 15,
          marginPct: 12,
          unitRevenue: 1.17,
          unitAmount: 0.14,
          insight: "大挂车满载率与自动分拣机抠出微薄工业利润",
          players: ["甩挂车队", "中科微至"],
          children: [
            {
              id: "p_tr_1",
              label: "重卡干线运输",
              tier: "normal",
              profitShare: 8,
              marginPct: 9,
              unitRevenue: 0.89,
              unitAmount: 0.08,
              insight: "燃油与高速费占比高，极度依赖双程满载",
              players: ["专线甩挂车队"]
            },
            {
              id: "p_tr_2",
              label: "交叉带分拣设备",
              tier: "winner",
              profitShare: 7,
              marginPct: 28,
              unitRevenue: 0.21,
              unitAmount: 0.06,
              insight: "替代大量夜班分拣工的硬核卖铲人",
              players: ["中科微至", "金锋馥"]
            }
          ]
        },
        {
          id: "p_saas",
          label: "灯条与短信卖铲人",
          tier: "winner",
          profitShare: 12,
          marginPct: 45,
          unitRevenue: 0.24,
          unitAmount: 0.11,
          insight: "无论驿站换几个老板，智能灯条与取件码短信月月收租",
          players: ["智能灯条厂", "短信云通道", "出库仪厂商"],
          children: [
            {
              id: "p_sa_1",
              label: "无人灯条与门禁",
              tier: "normal",
              profitShare: 6,
              marginPct: 38,
              unitRevenue: 0.16,
              unitAmount: 0.06,
              insight: "帮老板省1名人工，单站改造费1~2万",
              players: ["物联网硬件商"]
            },
            {
              id: "p_sa_2",
              label: "取件码短信通道",
              tier: "winner",
              profitShare: 6,
              marginPct: 58,
              unitRevenue: 0.09,
              unitAmount: 0.05,
              insight: "每件3~5分钱短信费，日均千件月月必缴",
              players: ["云通信服务商"]
            }
          ]
        },
        {
          id: "p_landlord",
          label: "社区底商房东",
          tier: "winner",
          profitShare: 9,
          marginPct: 65,
          unitRevenue: 0.14,
          unitAmount: 0.09,
          insight: "紧挨小区门口的底商稀缺，稳吃驿站最大固定成本",
          players: ["社区商铺业主", "转店中介"],
          children: [
            {
              id: "p_land_1",
              label: "底商月租",
              tier: "winner",
              profitShare: 6,
              marginPct: 70,
              unitRevenue: 0.09,
              unitAmount: 0.06,
              insight: "件量越稳的小区门口铺位租金越难谈降",
              players: ["个人业主"]
            },
            {
              id: "p_land_2",
              label: "接盘转让溢价",
              tier: "normal",
              profitShare: 3,
              marginPct: 55,
              unitRevenue: 0.05,
              unitAmount: 0.03,
              insight: "新手最容易在虚报件量的高额转让费上踩坑",
              players: ["本地转让平台"]
            }
          ]
        },
        {
          id: "p_station",
          label: "驿站基础派件盘",
          tier: "squeezed",
          profitShare: 6,
          marginPct: 11,
          unitRevenue: 0.55,
          unitAmount: 0.06,
          insight: "纯靠每件5毛派费仅够糊口，核心价值是换取进店流量",
          players: ["菜鸟驿站", "兔喜生活", "妈妈驿站"],
          children: [
            {
              id: "p_st_1",
              label: "派件微薄净利",
              tier: "squeezed",
              profitShare: 6,
              marginPct: 11,
              unitRevenue: 0.55,
              unitAmount: 0.06,
              insight: "全年无休每天12小时换来的基础辛苦钱",
              players: ["社区驿站老板"]
            }
          ]
        },
        {
          id: "p_branch",
          label: "末端派件网点",
          tier: "squeezed",
          profitShare: 6,
          marginPct: 7,
          unitRevenue: 0.85,
          unitAmount: 0.06,
          insight: "夹在总部罚款与驿站要价之间，无揽件资源极易爆雷",
          players: ["区县加盟网点", "片区快递员"],
          children: [
            {
              id: "p_br_1",
              label: "短驳派送留存",
              tier: "squeezed",
              profitShare: 6,
              marginPct: 7,
              unitRevenue: 0.85,
              unitAmount: 0.06,
              insight: "投诉罚款一单即可吞掉几十单派件利润",
              players: ["片区承包商"]
            }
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
        { source: "p_station", target: "p_landlord", label: "底商租金" },
        { source: "p_upsell", target: "p_branch", label: "散客寄件" }
      ],
      disruptors: [
        {
          name: "智能快递柜",
          threatLevel: "medium",
          shareImpact: "分流小区入库件量",
          reason: "24小时自助取件且直接建在楼栋单元口，分走年轻白领包裹",
          players: ["丰巢", "中邮速递易"]
        },
        {
          name: "无人配送车与送货上门",
          threatLevel: "emerging",
          shareImpact: "绕过驿站直达用户",
          reason: "快递新规叠加低成本无人车直投，长期压缩末端代收刚需",
          players: ["顺丰/京东物流", "九识无人车"]
        }
      ]
    }
  }
];

export function seedIfEmpty(repo) {
  if (repo.count() > 0) return 0;
  let inserted = 0;
  for (const item of SEED_GRAPHS) {
    const normalized = validateAndNormalizeGraph(item.schema, { autoRebalance: true });
    repo.create({
      id: item.id,
      prompt: item.prompt,
      sourceMode: "seed",
      schema: normalized
    });
    inserted++;
  }
  return inserted;
}

if (process.argv[1]?.endsWith("seed.js")) {
  const cfg = getConfig();
  const db = createDatabase(cfg.databasePath);
  const repo = createGraphRepo(db);
  const count = seedIfEmpty(repo);
  console.log(`[seed] database=${cfg.databasePath}, inserted=${count}, total=${repo.count()}`);
  db.close();
}
