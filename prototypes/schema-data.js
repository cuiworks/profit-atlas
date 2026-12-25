/**
 * 商业版图统一 Schema 数据集 (Pure Data Layer)
 * --------------------------------------------------
 * 生产环境中，以下对象完全由 AI 严格按 JSON Schema 生成，
 * 前端 Player 只负责解析、校验与交互渲染，不包含任何硬编码行业文案。
 */
window.BUSINESS_SCHEMAS = [
  {
    schemaVersion: "1.0",
    id: "fresh-tea-15",
    meta: {
      dailyTrigger: "楼下 15 元一杯的鲜果茶",
      category: "现制茶饮 · 连锁加盟与本地生活",
      unitLabel: "消费者单杯实付",
      unitPrice: 15.0,
      currency: "¥",
      topologyType: "供应链 + 加盟中台 + 双边流量税",
      oneLineTruth:
        "消费者以为钱交给了奶茶店，实际上门店只是在替房东、外卖平台和品牌供应链打工——真正旱涝保收的是向万家门店卖原料的总部，以及抽走流量过路费的平台。",
      hiddenWinner: {
        nodeId: "n_brand_hq",
        headline: "品牌供应链中台 & 糖浆包材卖铲人",
        reason:
          "门店可能半年亏光转让，但无论谁接盘开店，都要继续向总部采购原料、向平台买流量、向包材厂买杯子。"
      }
    },
    lensOverview: {
      explore: {
        title: "看懂全景 · 商业 X 光",
        badge: "通俗解剖",
        takeaway:
          "一杯 15 元的鲜果茶表面毛利高达 60%，但扣除房租、人工、外卖扣点与总部加价后，店主辛辛苦苦卖一杯实际只落袋约 1.95 元。"
      },
      startup: {
        title: "创业拆解 · 寻宝与避坑",
        badge: "机会与门槛",
        takeaway:
          "普通人直接开加盟店是整条链里风险回报比最差的环节（前期投入 28 万、回本周期常超 20 个月）；反倒是区域原料经销、定制小料或本地生活代运营更轻资产。"
      },
      research: {
        title: "轻量化行研 · 行业基准",
        badge: "对标与口径",
        takeaway:
          "参考蜜雪冰城、古茗、茶百道招股书及公开财报口径：头部品牌向加盟商销售货品及设备收入占比普遍超 90%，总部净利率 18%~25%，显著高于单店平均净利率。"
      }
    },
    layers: [
      { id: "upstream", label: "上游 · 原料与制造", order: 1 },
      { id: "midstream", label: "中游 · 品牌与供应链", order: 2 },
      { id: "frontline", label: "终端 · 门店履约", order: 3 },
      { id: "ecosystem", label: "生态 · 流量税与卖铲人", order: 4 }
    ],
    moneySplit: [
      {
        id: "ms_ingredients",
        label: "茶叶鲜果与糖浆原料",
        amount: 3.6,
        nodeId: "n_ingredients",
        category: "cogs",
        note: "上游基础原料成本，约占终端售价 24%"
      },
      {
        id: "ms_packaging",
        label: "杯子吸管与保温包材",
        amount: 0.9,
        nodeId: "n_packaging",
        category: "cogs",
        note: "定制杯、封口膜、手提袋及冰块耗材"
      },
      {
        id: "ms_brand",
        label: "品牌供应链加价与管理费",
        amount: 1.65,
        nodeId: "n_brand_hq",
        category: "brand",
        note: "总部通过统采加价与品牌抽点拿走的稳定收益"
      },
      {
        id: "ms_platform",
        label: "外卖抽佣与团购投流",
        amount: 2.25,
        nodeId: "n_traffic_platform",
        category: "platform",
        note: "平台佣金、满减补贴分摊与抖音本地生活推广费"
      },
      {
        id: "ms_store_ops",
        label: "门店房租人工与水电损耗",
        amount: 4.65,
        nodeId: "n_store_ops",
        category: "ops",
        note: "线下最刚性的固定支出，淡季直接吞噬全部利润"
      },
      {
        id: "ms_store_profit",
        label: "加盟商/店主单杯净利",
        amount: 1.95,
        nodeId: "n_store_ops",
        category: "profit",
        note: "未计入前期装修设备摊销前的经营净利，约 13%"
      }
    ],
    nodes: [
      {
        id: "n_ingredients",
        layer: "upstream",
        name: "茶园基地与糖浆小料工厂",
        shortName: "原料与小料厂",
        roleTag: "规模化基石",
        tone: "neutral",
        valueShare: 3.6,
        shareType: "per_unit",
        grossMarginRange: [26, 40],
        netMarginRange: [10, 16],
        bargainingPower: 3,
        summary: "提供拼配茶底、浓缩果汁、植脂/鲜奶基底、珍珠冻干等标准化工业原料。",
        players: ["佳禾食品", "德馨食品", "田野股份", "大咖国际"],
        costBreakdown: [
          { item: "农副产品原材料", pct: 58, note: "茶叶、糖、鲜果受气候与周期波动" },
          { item: "工厂加工与冷链物流", pct: 20, note: "大宗冷链与无菌灌装线折旧" },
          { item: "研发与大客户销售", pct: 10, note: "绑定连锁品牌定制爆款配方" },
          { item: "工厂净利润", pct: 12, note: "靠走量赚稳定工业利润" }
        ],
        insights: {
          explore: "很多人以为果茶是纯鲜果现榨，其实风味稳定和降本全靠上游工业化浓缩果浆与拼配茶底。",
          startup: {
            canEnter: "partial",
            difficulty: "高（重工厂）/ 中（做区域二批）",
            capitalRange: "区域经销 15~50 万；建厂 500 万+",
            paybackMonths: "12~18 个月",
            entryTip: "建厂门槛极高，但切入三四线城市独立奶茶店的“区域小料配送仓”仍有缝隙。",
            traps: ["大品牌全走总部统采，小厂只能抢腰尾部客户", "鲜果冷链损耗和账期垫资极易拖垮现金流"]
          },
          research: {
            metricLabel: "行业毛利率基准",
            benchmark: "28% ~ 38%（A股上市茶饮原料商年报区间）",
            sourceNote: "参照佳禾食品、田野股份公开年报披露口径",
            confidence: "high"
          }
        },
        drilldown: {
          summary: "继续拆解上游原料，利润分化明显：大宗原料微利，定制化风味糖浆和特色小料毛利更高。",
          subNodes: [
            { name: "标准化糖浆/果酱代工", margin: "毛利 32%~42%", players: "德馨、鲜活饮品", note: "配方绑定强，替换成本高" },
            { name: "乳基底与奶精供应链", margin: "毛利 20%~28%", players: "佳禾、塞尚乳业", note: "规模效应决定胜负" },
            { name: "产地鲜果直采与催熟仓", margin: "毛利 15%~25%", players: "产地合作社/冷链贸易商", note: "损耗率控制决定盈亏" }
          ]
        }
      },
      {
        id: "n_packaging",
        layer: "upstream",
        name: "包材耗材与商用设备商",
        shortName: "包材与设备商",
        roleTag: "隐形卖铲人",
        tone: "accent",
        valueShare: 0.9,
        shareType: "per_unit",
        grossMarginRange: [22, 34],
        netMarginRange: [8, 14],
        bargainingPower: 3,
        summary: "供应定制注塑杯、环保纸吸管、封口膜、保温袋，以及开店必买的制冰机、果糖机、封口机。",
        players: ["家联科技", "富岭股份", "南王科技", "雪人/商用制冰厂"],
        costBreakdown: [
          { item: "PP/PET 塑料粒子与纸浆", pct: 64, note: "随石化与纸浆价格波动" },
          { item: "模具印刷与产线能耗", pct: 18, note: "品牌联名定制高频换版带来溢价" },
          { item: "仓储与物流运费", pct: 8, note: "泡货体积大，运输半径决定利润" },
          { item: "企业净利润", pct: 10, note: "高频复购消耗品，现金流极稳" }
        ],
        insights: {
          explore: "每一轮品牌联名热潮，杯子、纸袋、贴纸都要重印一遍，包材厂不赌哪家店火，只赌整个行业出杯量。",
          startup: {
            canEnter: "partial",
            difficulty: "中等",
            capitalRange: "20~80 万（做定制包材贸易/设计）",
            paybackMonths: "8~14 个月",
            entryTip: "服务中小独立咖啡/茶饮店的“低起订量高颜值定制杯”是一个细分利润缝隙。",
            traps: ["大连锁品牌压价极狠且有 60~90 天账期", "环保政策切换（塑料转纸/PLA）会淘汰旧库存"]
          },
          research: {
            metricLabel: "可降解/塑料餐饮具毛利",
            benchmark: "22% ~ 30%（外贸及内销头部包材企业）",
            sourceNote: "参照家联科技、南王科技公开财报估算",
            confidence: "high"
          }
        },
        drilldown: {
          summary: "包材按杯走量，设备则靠“开店潮”和“二手回收翻新”吃两遍红利。",
          subNodes: [
            { name: "联名定制杯与保温袋印刷", margin: "毛利 25%~35%", players: "恒鑫生活、区域彩印厂", note: "联名频次越高越赚钱" },
            { name: "商用制冰机/全自动摇茶机", margin: "毛利 35%~48%", players: "专业餐饮设备厂", note: "新店开张刚需，单店投入 3~6 万" },
            { name: "二手餐饮设备回收翻新", margin: "毛利 40%~60%", players: "本地二手设备商（收尸队）", note: "行业内卷关店越多，这批人反而越赚" }
          ]
        }
      },
      {
        id: "n_brand_hq",
        layer: "midstream",
        name: "连锁品牌总部与中央供应链",
        shortName: "品牌总部中台",
        roleTag: "核心大赢家",
        tone: "winner",
        valueShare: 1.65,
        shareType: "per_unit",
        grossMarginRange: [30, 48],
        netMarginRange: [18, 28],
        bargainingPower: 5,
        summary: "本质是“披着消费品牌外衣的 B2B 供应链公司”，通过向加盟商强制配货、收加盟/管理费和品牌营销沉淀高额利润。",
        players: ["蜜雪冰城", "古茗", "霸王茶姬", "茶百道"],
        costBreakdown: [
          { item: "自建工厂/统采货品成本", pct: 62, note: "规模越大采购成本越低，剪刀差越大" },
          { item: "全国冷链仓储履约", pct: 9, note: "区域仓配网络是核心护城河" },
          { item: "研发营销与督导团队", pct: 8, note: "IP 联名、新品研发与门店巡检" },
          { item: "总部净利润", pct: 21, note: "全链条抗风险能力最强、现金流最好" }
        ],
        insights: {
          explore: "头部茶饮公司 90% 以上的收入不是直接卖奶茶给消费者，而是把糖浆、茶叶、杯子和设备卖给加盟商。",
          startup: {
            canEnter: "no",
            difficulty: "极高（巨头垄断与万店规模壁垒）",
            capitalRange: "千万级以上",
            paybackMonths: "不适用",
            entryTip: "普通人不可能正面做全国连锁总部，只能看清其逻辑：如果你去加盟，记住你是它的“客户”而不是“合伙人”。",
            traps: ["警惕毫无供应链实力、只靠砸广告收加盟费的“快招品牌”", "强制进货价往往高于市场散采价 15%~30%"]
          },
          research: {
            metricLabel: "总部货品销售占比与净利率",
            benchmark: "货品及设备收入占比 92%~96%；净利率 18%~25%",
            sourceNote: "参照蜜雪冰城、古茗、茶百道港股招股书披露数据",
            confidence: "high"
          }
        },
        drilldown: {
          summary: "品牌总部的赚钱公式 = 门店数量 × 单店进货额 × 供应链加价率。",
          subNodes: [
            { name: "强绑定物料供应链加价", margin: "毛利 28%~35%", players: "头部万店品牌自建工厂", note: "最核心利润来源，持续不断抽水" },
            { name: "加盟费/品牌管理费/培训费", margin: "毛利 70%+", players: "品牌招商与运营中心", note: "新开一店收一次，部分按营业额抽点" },
            { name: "统一收银系统与会员沉淀", margin: "战略资产", players: "小程序/SaaS 中台", note: "掌控私域复购与加密经营数据" }
          ]
        }
      },
      {
        id: "n_store_ops",
        layer: "frontline",
        name: "线下加盟门店（房租+人工+店主）",
        shortName: "线下终端门店",
        roleTag: "重资产承压",
        tone: "risk",
        valueShare: 6.6,
        shareType: "per_unit",
        grossMarginRange: [54, 62],
        netMarginRange: [8, 15],
        bargainingPower: 1,
        summary: "直接面对消费者制作与出杯，承担最重的刚性成本（高额商圈房租、人工排班、鲜果报损与前期装修沉没成本）。",
        players: ["单店加盟商", "区域多店大加盟商", "独立夫妻店"],
        costBreakdown: [
          { item: "商圈房租与物业转让摊销", pct: 34, note: "好点位房东随时涨租，差位置没自然流量" },
          { item: "店员薪资与社保培训", pct: 30, note: "高峰期排班难，人员流动率高" },
          { item: "水电耗材与鲜果报损", pct: 12, note: "夏季冷气制冰耗电大，鲜果隔夜即损" },
          { item: "店主留存经营净利", pct: 24, note: "仅在日销越过盈亏平衡线后才成立" }
        ],
        insights: {
          explore: "单看毛利 60% 很诱人，但门店是典型的“高固定成本杠杆”生意：每天前 160 杯都在给房东和员工打工，第 161 杯开始才赚自己的钱。",
          startup: {
            canEnter: "yes",
            difficulty: "入门容易、盈利极难",
            capitalRange: "20~45 万（含加盟、装修、设备、押金）",
            paybackMonths: "18~30 个月（存活率分化极大）",
            entryTip: "若一定要入局，核心不是选品类，而是“选址租金占比必须压在预期流水 12% 以内”+ 亲自盯店省去一名全职店长工资。",
            traps: ["把“峰值周末日销”当成“全年日均销量”算账", "忽略 500 米内同品牌或竞品随时加密开店的分流", "转让费和首期装修一旦失败几乎归零"]
          },
          research: {
            metricLabel: "行业单店日均杯量与存活口径",
            benchmark: "中端茶饮盈亏线约 150~180 杯/天；二线商圈房租占比常达 15%~22%",
            sourceNote: "基于餐饮行业协会调研与多品牌加盟测算模型推算",
            confidence: "medium"
          }
        },
        drilldown: {
          summary: "门店内部其实还有隐形的“第一顺位债权人”——商铺房东和物业。",
          subNodes: [
            { name: "核心商圈房东 / 商场运营方", margin: "稳收固定租金或抽点", players: "购物中心/临街业主", note: "生意越好续约越涨租，旱涝保收" },
            { name: "门店灵活用工与兼职体系", margin: "刚性现金流支出", players: "全职店员+学生兼职", note: "人力成本决定坪效下限" },
            { name: "门店损耗与过期原料", margin: "隐形利润杀手", players: "鲜果/短保鲜奶", note: "管理不善直接吃掉 3%~5% 净利" }
          ]
        }
      },
      {
        id: "n_traffic_platform",
        layer: "ecosystem",
        name: "外卖与本地生活流量平台",
        shortName: "外卖/团购平台",
        roleTag: "流量过路费",
        tone: "winner",
        valueShare: 2.25,
        shareType: "per_unit",
        grossMarginRange: [65, 80],
        netMarginRange: [22, 35],
        bargainingPower: 5,
        summary: "掌控线上点单入口与同城曝光分发，通过技术服务费、配送分摊、满减活动补贴与竞价推广（点金推广）收取流量税。",
        players: ["美团外卖", "饿了么", "抖音本地生活", "大众点评"],
        costBreakdown: [
          { item: "骑手履约与调度补贴", pct: 46, note: "运力网络与高峰期调度成本" },
          { item: "算法研发与服务器运维", pct: 18, note: "高边际递减的平台技术投入" },
          { item: "用户补贴与市场推广", pct: 11, note: "神券节/直播补贴拉活" },
          { item: "平台留存净利", pct: 25, note: "商家越卷投流，平台广告收入越高" }
        ],
        insights: {
          explore: "你领到的“满 20 减 10 神券”，大部分成本其实是由商家分摊的；商家不买推广就没曝光，买了推广利润就被平台吸走。",
          startup: {
            canEnter: "partial",
            difficulty: "平台本身不可入；周边代运营/探店中低门槛",
            capitalRange: "0~5 万（本地生活代运营/达人切片）",
            paybackMonths: "2~6 个月",
            entryTip: "普通人做不了平台，但可以做“帮区域茶饮/餐饮老板优化外卖菜单、投流 ROI 与抖音团购核销”的轻资产代运营服务。",
            traps: ["纯低价拼团引流来的全是羊毛党，不复购反而拉低单杯毛利", "代运营容易陷入拼低价和客户续费难"]
          },
          research: {
            metricLabel: "外卖综合获客/扣点成本",
            benchmark: "实付金额的 18%~26%（含佣金、配送分摊与推广费）；堂食团购约 6%~12%",
            sourceNote: "综合主流外卖平台公开费率结构与餐饮商户调研均值",
            confidence: "medium"
          }
        },
        drilldown: {
          summary: "流量税并非单一佣金，而是由“基础佣金 + 活动分摊 + 竞价广告”三层叠加。",
          subNodes: [
            { name: "基础技术服务费（佣金）", margin: "约 6%~8%", players: "美团/饿了么", note: "按订单金额固定抽取" },
            { name: "配送服务费与距离加价", margin: "商家分摊 2~4 元/单", players: "专送/众包运力", note: "低客单茶饮最怕配送费占比失控" },
            { name: "竞价推广与达人探店分佣", margin: "毛利极高（广告业务）", players: "点金推广/抖音达人", note: "同区域门店越密集，点击单价越贵" }
          ]
        }
      },
      {
        id: "n_franchise_service",
        layer: "ecosystem",
        name: "装修外包、选址中介与快招服务",
        shortName: "开店前置卖铲人",
        roleTag: "前期一次性收割",
        tone: "accent",
        valueShare: 0,
        shareType: "upfront_capex",
        capexNote: "不按单杯分账，而在开店前一次性吃掉 20~35 万启动资金",
        grossMarginRange: [40, 68],
        netMarginRange: [20, 35],
        bargainingPower: 4,
        summary: "围绕“新店开业”这一瞬间获利：包括商业地产中介转店费、指定装修队、门头招牌、开业营销策划与二手回收。",
        players: ["商业地产转店中介", "连锁指定装修队", "本地探店 MCN"],
        costBreakdown: [
          { item: "建材人工与基础施工", pct: 48, note: "标准化模块化装修，工期压缩到 15 天" },
          { item: "获客线索与电销提成", pct: 24, note: "招商广告买量成本高，靠高客单覆盖" },
          { item: "公司运营管理", pct: 8, note: "轻资产外包施工队" },
          { item: "服务商净利润", pct: 20, note: "不管门店活不活，开业前钱已结清" }
        ],
        insights: {
          explore: "单杯 15 元的账单里看不到他们，但每倒闭一家又新开一家店，装修队、中介和设备回收商就稳赚一轮“换手税”。",
          startup: {
            canEnter: "yes",
            difficulty: "中等（靠本地资源与获客能力）",
            capitalRange: "5~15 万",
            paybackMonths: "4~8 个月",
            entryTip: "合规的商用店铺选址数据服务、二手餐饮设备流通、标准化快装是比自己开店更稳的“卖铲子”路径。",
            traps: ["远离虚假承诺保本的快招业务（法律与口碑风险极高）", "本地中介行业高度依赖人脉与信息差"]
          },
          research: {
            metricLabel: "单店前置 CAPEX 构成估算",
            benchmark: "装修与门头约占 35%~45%，设备约 25%，首批原料及押金约 30%",
            sourceNote: "基于主流 20~40㎡ 街边茶饮店公开招商测算表汇总",
            confidence: "medium"
          }
        },
        drilldown: {
          summary: "店铺“开业 → 转让 → 闭店”整个生命周期里，每一段都有人收过路费。",
          subNodes: [
            { name: "商铺转让中介（喝茶费/佣金）", margin: "毛利 60%+", players: "本地商业中介", note: "转手率越高的街区，中介越肥" },
            { name: "品牌指定标准化快装", margin: "毛利 35%~50%", players: "总部认证施工队", note: "加盟商通常无法自行找低价装修队" },
            { name: "二手设备“收尸队”", margin: "毛利 40%~55%", players: "餐饮二手回收商", note: "两折收走半年新设备，五折卖给下一批创业者" }
          ]
        }
      }
    ],
    edges: [
      { from: "n_ingredients", to: "n_brand_hq", flowType: "supply", label: "大宗原料与定制配方", amount: 3.6 },
      { from: "n_packaging", to: "n_brand_hq", flowType: "supply", label: "定制杯材与设备集采", amount: 0.9 },
      { from: "n_brand_hq", to: "n_store_ops", flowType: "money", label: "统采配货 + 总部加价", amount: 6.15 },
      { from: "n_traffic_platform", to: "n_store_ops", flowType: "traffic", label: "线上流量分发（抽佣 ¥2.25）", amount: 2.25 },
      { from: "n_franchise_service", to: "n_store_ops", flowType: "supply", label: "开店前置装修/选址（CAPEX）", amount: 0 }
    ],
    simulator: {
      title: "单店月度盈亏模拟器",
      subtitle: "拖动参数，验证这家 15 元鲜果茶店究竟能不能回本",
      variables: [
        { key: "dailyCups", label: "日均出杯量", unit: "杯/天", min: 60, max: 500, step: 10, default: 220, hint: "淡旺季全年平均，别只按周末高峰算" },
        { key: "unitPrice", label: "单杯实付均价", unit: "元", min: 8, max: 26, step: 0.5, default: 15, hint: "扣除团购满减后的实际到手均价" },
        { key: "cogsPct", label: "原料+包材+总部加价占比", unit: "%", min: 25, max: 52, step: 1, default: 41, hint: "对应单杯 ¥6.15 / ¥15 ≈ 41%" },
        { key: "platformPct", label: "外卖/团购综合扣点", unit: "%", min: 0, max: 28, step: 1, default: 15, hint: "按线上线下混合占比折算后的综合流量税" },
        { key: "monthlyRent", label: "月房租+物业费", unit: "元/月", min: 4000, max: 45000, step: 1000, default: 16000, hint: "含物业及公摊水电基础费" },
        { key: "monthlyLabor", label: "月人工+水电损耗", unit: "元/月", min: 6000, max: 40000, step: 1000, default: 19000, hint: "2~3 名全职+兼职薪资及日常报损" },
        { key: "initialCapex", label: "前期总投入 CAPEX", unit: "元", min: 100000, max: 600000, step: 20000, default: 280000, hint: "加盟费、装修、设备、押金与首批货" }
      ],
      computed: {
        monthlyRevenue: "dailyCups * unitPrice * 30",
        variableCost: "dailyCups * unitPrice * 30 * (cogsPct + platformPct) / 100",
        fixedCost: "monthlyRent + monthlyLabor",
        monthlyNetProfit: "dailyCups * unitPrice * 30 * (100 - cogsPct - platformPct) / 100 - monthlyRent - monthlyLabor",
        netMarginPct: "(dailyCups * unitPrice * 30 * (100 - cogsPct - platformPct) / 100 - monthlyRent - monthlyLabor) / (dailyCups * unitPrice * 30) * 100",
        breakEvenDaily: "(monthlyRent + monthlyLabor) / (unitPrice * (100 - cogsPct - platformPct) / 100 * 30)",
        paybackMonths: "initialCapex / (dailyCups * unitPrice * 30 * (100 - cogsPct - platformPct) / 100 - monthlyRent - monthlyLabor)"
      },
      summaryCards: [
        { key: "monthlyRevenue", label: "预估月营业额", format: "currency" },
        { key: "monthlyNetProfit", label: "预估月净利润", format: "currency", highlight: true, warnIfNegative: true },
        { key: "breakEvenDaily", label: "保本线（日销）", format: "integer", suffix: " 杯/天" },
        { key: "paybackMonths", label: "静态回本周期", format: "months" }
      ],
      waterfall: [
        { label: "月总营收", key: "monthlyRevenue", type: "total" },
        { label: "原料与流量扣点", key: "variableCost", type: "cost" },
        { label: "房租人工刚性支出", key: "fixedCost", type: "cost" },
        { label: "店主月净利", key: "monthlyNetProfit", type: "profit" }
      ]
    }
  },
  {
    schemaVersion: "1.0",
    id: "parcel-station-02",
    meta: {
      dailyTrigger: "小区门口的快递驿站",
      category: "末端物流履约 · 社区流量入口",
      unitLabel: "单件电商包裹全链快递费",
      unitPrice: 2.2,
      currency: "¥",
      topologyType: "低价规模网络 + 末端免费引流变现",
      oneLineTruth:
        "单件 5 毛钱的派件费只能勉强覆盖房租和自己的人工；真正赚钱的驿站从不指望靠取件发财，而是把每天几百号取件邻居变成免费流量，靠高毛利散客寄件和社区副业赚钱。",
      hiddenWinner: {
        nodeId: "n_station_upsell",
        headline: "散客寄件差价 + 驿站软硬件系统商",
        reason:
          "派件单票只赚 0.17 元，但只要转化 4% 的取件邻居来寄件（每单净赚 4~6 元），利润贡献立刻反超几百个派件。"
      }
    },
    lensOverview: {
      explore: {
        title: "看懂全景 · 商业 X 光",
        badge: "通俗解剖",
        takeaway:
          "一件包邮商品背后往往只有 2.2 元快递费，层层分完总部面单、干线运输和末端网点后，流到小区驿站只剩约 0.55 元——这决定了驿站天然必须做二次变现。"
      },
      startup: {
        title: "创业拆解 · 寻宝与避坑",
        badge: "机会与门槛",
        takeaway:
          "接手驿站最大陷阱是“虚报件量+天价转让费”。新手务必蹲点 3 天实测入库量，并确认上游网点派费是否稳定、是否允许叠加团购与代收干洗。"
      },
      research: {
        title: "轻量化行研 · 行业基准",
        badge: "对标与口径",
        takeaway:
          "参照通达系上市快递公司经营简报：单票收入已进入 2.0~2.4 元区间，行业高度规模化后利润向自动化分拣总部集中，末端必须通过驿站集约化降本。"
      }
    },
    layers: [
      { id: "upstream", label: "上游 · 电商货源与总部", order: 1 },
      { id: "midstream", label: "中游 · 干线与末端网点", order: 2 },
      { id: "frontline", label: "终端 · 社区快递驿站", order: 3 },
      { id: "ecosystem", label: "生态 · 盈利引擎与卖铲人", order: 4 }
    ],
    moneySplit: [
      {
        id: "ps_trunk",
        label: "揽件网点与干线运输分拣",
        amount: 0.78,
        nodeId: "n_trunk_hub",
        category: "cogs",
        note: "跨省干线车队、转运中心分拣与燃油折旧"
      },
      {
        id: "ps_hq",
        label: "快递总部面单与中转利润",
        amount: 0.42,
        nodeId: "n_express_hq",
        category: "brand",
        note: "电子面单费、品牌使用与规模中转收益"
      },
      {
        id: "ps_branch",
        label: "末端加盟网点与快递员",
        amount: 0.45,
        nodeId: "n_last_mile_branch",
        category: "platform",
        note: "支线卸货、片区派送到驿站与投诉考核准备金"
      },
      {
        id: "ps_station_cost",
        label: "驿站硬成本（房租/人工/短信）",
        amount: 0.38,
        nodeId: "n_station_ops",
        category: "ops",
        note: "门店房租、扫描入库人工、取件码短信及灯条折旧"
      },
      {
        id: "ps_station_profit",
        label: "驿站单件派件留存净利",
        amount: 0.17,
        nodeId: "n_station_ops",
        category: "profit",
        note: "极微薄的派件净利，核心价值是换取日均数百人次进店流量"
      }
    ],
    nodes: [
      {
        id: "n_express_hq",
        layer: "upstream",
        name: "快递品牌总部与电子面单体系",
        shortName: "快递总部",
        roleTag: "规模收租者",
        tone: "winner",
        valueShare: 0.42,
        shareType: "per_unit",
        grossMarginRange: [12, 28],
        netMarginRange: [6, 18],
        bargainingPower: 5,
        summary: "掌控全国网络路由、电子面单发放与网点罚款考核规则，依靠日均数千万件的超高规模沉淀利润。",
        players: ["中通快递", "圆通速递", "韵达股份", "申通/极兔"],
        costBreakdown: [
          { item: "核心转运中心折旧", pct: 46, note: "全自动交叉带分拣线重资产投入" },
          { item: "IT 路由算法与总部运营", pct: 22, note: "面单系统与全国网络调度" },
          { item: "价格战补贴与网点返利", pct: 16, note: "核心产粮区（义乌/广州）抢量补贴" },
          { item: "总部净利润", pct: 16, note: "头部与尾部利润率分化极大" }
        ],
        insights: {
          explore: "每贴出一张电子面单、经过一次自动化分拣，总部就按件收一笔小钱，乘以每年几百亿包裹就是百亿级利润。",
          startup: {
            canEnter: "no",
            difficulty: "极高（寡头垄断）",
            capitalRange: "百亿级基础设施",
            paybackMonths: "不适用",
            entryTip: "无法直接进入，但务必观察所合作快递品牌的价格战策略——总部打价格战时，往往会向下压缩末端派费。",
            traps: ["单一依赖某家激进降价的快递网点，派费可能半年内从 0.6 元降到 0.4 元"]
          },
          research: {
            metricLabel: "头部快递单票盈利能力",
            benchmark: "龙头单票净利约 0.25~0.35 元，二线品牌约 0.05~0.15 元",
            sourceNote: "参照中通、圆通、韵达年度财报单票数据披露",
            confidence: "high"
          }
        },
        drilldown: {
          summary: "快递行业是典型的“规模经济”游戏，单票成本差 1 毛钱就决定生死。",
          subNodes: [
            { name: "电子面单与网络管理费", margin: "高毛利稳定现金流", players: "通达系总部", note: "按票收取，无边际成本" },
            { name: "义乌/华南电商产粮区揽件战", margin: "近乎零利甚至贴钱", players: "产地大网点", note: "靠超低价拿电商大卖家件量" }
          ]
        }
      },
      {
        id: "n_trunk_hub",
        layer: "midstream",
        name: "干线车队与自动化分拣枢纽",
        shortName: "干线与分拣",
        roleTag: "重资产动脉",
        tone: "neutral",
        valueShare: 0.78,
        shareType: "per_unit",
        grossMarginRange: [14, 22],
        netMarginRange: [5, 10],
        bargainingPower: 3,
        summary: "负责城市间重卡运输、区域转运中心拆包与高速分拣，是包裹成本占比最高的一段。",
        players: ["自营甩挂车队", "三方干线物流", "自动化分拣设备商"],
        costBreakdown: [
          { item: "燃油/高速路桥费与车辆折旧", pct: 58, note: "油价与满载率决定单票成本" },
          { item: "司机与分拣夜班人力", pct: 24, note: "高强度夜间作业" },
          { item: "场地租金与设备维护", pct: 11, note: "大型物流园区租赁" },
          { item: "干线净利", pct: 7, note: "精细化调度抠出来的薄利" }
        ],
        insights: {
          explore: "能把一个跨省包裹的运费压到 2 块钱，靠的是 17.5 米大挂车超高满载率 + 每小时分拣几万件的自动化流水线。",
          startup: {
            canEnter: "no",
            difficulty: "高（重资金与运力牌照）",
            capitalRange: "200 万+",
            paybackMonths: "24~36 个月",
            entryTip: "个人很难单干干线，但可以关注围绕分拣场的耗材供应（缠绕膜、编织袋、托盘租赁）。",
            traps: ["运力过剩期运费被持续压低", "安全事故与保险赔付风险高"]
          },
          research: {
            metricLabel: "单票干线运输与分拣成本",
            benchmark: "合计约 0.65 ~ 0.85 元/票（头部持续下降趋势）",
            sourceNote: "参照上市公司单票运输成本与单票分拣成本披露",
            confidence: "high"
          }
        },
        drilldown: {
          summary: "干线降本背后也有卖铲人：自动化分拣线和新能源重卡。",
          subNodes: [
            { name: "交叉带自动分拣设备", margin: "毛利 28%~38%", players: "中科微至、金锋馥", note: "替代大量夜班分拣工" },
            { name: "干线甩挂运力外包", margin: "净利 5%~8%", players: "专线车队", note: "油价敏感度极高" }
          ]
        }
      },
      {
        id: "n_last_mile_branch",
        layer: "midstream",
        name: "末端加盟网点与片区快递员",
        shortName: "末端派件网点",
        roleTag: "考核承压区",
        tone: "risk",
        valueShare: 0.45,
        shareType: "per_unit",
        grossMarginRange: [15, 25],
        netMarginRange: [3, 9],
        bargainingPower: 2,
        summary: "承接转运中心来货，分派给各小区快递员或直接整车拉到驿站；夹在总部罚款和驿站要价之间。",
        players: ["区县级加盟网点老板", "片区承包快递员"],
        costBreakdown: [
          { item: "片区快递员派件提成", pct: 52, note: "送货上门成本高，所以网点极度依赖驿站代收" },
          { item: "场地分拣与面包车短驳", pct: 25, note: "最后一公里转运" },
          { item: "丢件赔付、延误与投诉罚款", pct: 15, note: "以罚代管，一单虚假签收罚款抵几十单利润" },
          { item: "网点净利", pct: 8, note: "赚钱往往靠大客户揽件而非派件" }
        ],
        insights: {
          explore: "快递员为什么宁愿每件倒贴 5 毛钱把包裹放驿站？因为送货上门一小时只能送 20 件，丢驿站一小时能卸 400 件。",
          startup: {
            canEnter: "partial",
            difficulty: "高（极易爆雷与高强度管理）",
            capitalRange: "30~150 万（承包片区/一级网点）",
            paybackMonths: "18~36 个月",
            entryTip: "千万别盲目接手纯派件型末端网点，没有高毛利电商大客户发件资源的网点极易被罚款拖垮。",
            traps: ["总部考核指标年年收紧，隐性罚款极重", "快递员招聘难、离职率高，春节前后容易爆仓"]
          },
          research: {
            metricLabel: "末端派费分配结构",
            benchmark: "网点收总部派费约 1.0~1.2 元，其中 0.45~0.65 元流向驿站或快递柜",
            sourceNote: "基于华东/华南主要城市末端派费调研区间",
            confidence: "medium"
          }
        },
        drilldown: {
          summary: "末端网点的生死线不在派件，而在片区内有没有工厂或电商卖家发件。",
          subNodes: [
            { name: "纯派件片区", margin: "微利甚至亏损", players: "纯住宅区承包商", note: "全靠压低驿站入库费挤利润" },
            { name: "商住混合片区（有揽件）", margin: "净利 10%~18%", players: "专业市场/写字楼网点", note: "靠发件差价反哺派件" }
          ]
        }
      },
      {
        id: "n_station_ops",
        layer: "frontline",
        name: "社区快递驿站（入库代收业务）",
        shortName: "快递驿站基础盘",
        roleTag: "苦活引流入口",
        tone: "risk",
        valueShare: 0.55,
        shareType: "per_unit",
        grossMarginRange: [45, 58],
        netMarginRange: [15, 30],
        bargainingPower: 2,
        summary: "靠每件 0.45~0.65 元派费提供包裹暂存与出库服务；本质是用老板自己的时间和社区底商房租换取日均 500~1000 人次精准邻里流量。",
        players: ["菜鸟驿站", "妈妈驿站", "兔喜生活", "多多买菜代收点"],
        costBreakdown: [
          { item: "社区底商房租与物业", pct: 44, note: "离小区门口越近越贵，但件量也越稳" },
          { item: "扫描入库人工与水电", pct: 25, note: "夫妻自干省人工，但全年无休每天 12 小时" },
          { item: "取件码短信费与耗材", pct: 7, note: "每条短信 3~5 分钱，日均千件月耗上千" },
          { item: "基础派件净利", pct: 24, note: "若算上老板自己工资，纯派件常不赚钱" }
        ],
        insights: {
          explore: "单看一天进 700 个件好像很热闹，其实一天派费毛收入也就 385 元；扣除房租水电短信，纯靠取件连一份体面工资都挣不到。",
          startup: {
            canEnter: "yes",
            difficulty: "低门槛、重体力、强选址依赖",
            capitalRange: "5~15 万（接手转让费是大头）",
            paybackMonths: "10~18 个月（叠加寄件与副业后）",
            entryTip: "选址铁律：① 至少签下 3 家以上主流快递入驻；② 入住率高且偏年轻租客/宝妈的小区（退换货寄件多）；③ 坚决用 24 小时无人灯条降人工。",
            traps: ["前任老板刷假件量抬高转让费（最常见坑！）", "没和上游快递网点签书面派费协议，接手就被降派费", "只算毛利不算自己每天 12 小时全年无休的人工成本"]
          },
          research: {
            metricLabel: "单站盈亏件量基准",
            benchmark: "纯派件盈亏线约 650~800 件/天；叠加寄件+团购后盈亏线可降至 450 件/天",
            sourceNote: "基于二三线城市社区驿站实地调研模型估算",
            confidence: "medium"
          }
        },
        drilldown: {
          summary: "把驿站做赚钱的核心动作：降本（无人灯条/自助出库）+ 提效（多快递聚合）。",
          subNodes: [
            { name: "多快递聚合入库", margin: "提升单平米坪效", players: "中通/圆通/韵达/申通共配", note: "单品牌很难撑起房租" },
            { name: "24 小时自助取件改造", margin: "节省 1 名全职人工", players: "灯条+门禁+监控方案", note: "投入 1~2 万，半年省回人工费" }
          ]
        }
      },
      {
        id: "n_station_upsell",
        layer: "ecosystem",
        name: "散客寄件差价 + 社区副业变现",
        shortName: "寄件与副业引擎",
        roleTag: "真正利润引擎",
        tone: "winner",
        valueShare: 0,
        shareType: "upfront_capex",
        capexNote: "不来自 2.2 元派件账单，而是靠取件流量转化的高毛利二次变现（单票寄件净赚 ¥4.5）",
        grossMarginRange: [42, 65],
        netMarginRange: [35, 55],
        bargainingPower: 4,
        summary: "驿站真正的钱袋子：承接退换货与个人寄件（成本 4~5 元、收客户 8~12 元），同时叠加社区团购自提、干洗代收、饮用水/烟酒零食顺手买。",
        players: ["头部盈利驿站老板", "菜鸟裹裹寄件", "本地洗护/团购平台"],
        costBreakdown: [
          { item: "寄件底价面单成本", pct: 46, note: "给网点的协议寄件价约 3.5~5.5 元" },
          { item: "纸箱胶带打包耗材", pct: 6, note: "可回收旧纸箱几乎零成本" },
          { item: "获客成本", pct: 0, note: "取件邻居天然进店，零额外获客费！" },
          { item: "驿站留存净利", pct: 48, note: "一单寄件的净利润 ≈ 25 单派件！" }
        ],
        insights: {
          explore: "取件是免费的“钩子”，寄件才是收割机——你顺手退一件衣服付 10 块钱运费，驿站转手赚走 4~5 元纯利，顶得上帮别人存 25 个包裹。",
          startup: {
            canEnter: "yes",
            difficulty: "低（关键在服务意识与选品）",
            capitalRange: "几乎零额外投入",
            paybackMonths: "当月见效",
            entryTip: "优先主攻“电商退换货高频小区”的散客寄件，再根据客群叠加 1~2 个不占空间的高毛利副业（如代收洗鞋、时令水果拼团）。",
            traps: ["副业堆太杂导致货架混乱、找件慢引发邻居差评", "社区团购生鲜若周转不掉容易坏在自己手里"]
          },
          research: {
            metricLabel: "成熟盈利驿站收入结构",
            benchmark: "派件贡献约 55%~65% 营收但仅占 20% 净利；寄件与副业贡献 70%~80% 净利",
            sourceNote: "综合末端驿站经营样本推算",
            confidence: "medium"
          }
        },
        drilldown: {
          summary: "从每进店 100 位邻居里挖掘二次变现的三大梯度。",
          subNodes: [
            { name: "散客退换货/个人寄件", margin: "单票净赚 3.5~6 元", players: "菜鸟裹裹/线下议价", note: "最稳、复购最高、无库存风险" },
            { name: "高毛利本地生活代收（洗鞋/干洗/桶装水）", margin: "抽佣 25%~40%", players: "中央洗护工厂合作", note: "不压货、不占地、纯赚介绍费" },
            { name: "社区拼团与应急便利零售", margin: "毛利 15%~25%", players: "微信邻居群/多多买菜", note: "需要群运营能力" }
          ]
        }
      },
      {
        id: "n_station_saas",
        layer: "ecosystem",
        name: "驿站系统、出库仪与灯条硬件商",
        shortName: "软硬件卖铲人",
        roleTag: "隐形卖铲人",
        tone: "accent",
        valueShare: 0,
        shareType: "upfront_capex",
        capexNote: "按设备一次性收费（5千~2万）+ 持续按条收取短信费与云监控费",
        grossMarginRange: [45, 70],
        netMarginRange: [20, 35],
        bargainingPower: 4,
        summary: "向全国数十万家驿站提供入库出库 SaaS、巴枪、高拍仪、智能寻件灯条、无人值守门禁和取件码短信通道。",
        players: ["菜鸟/兔喜/快宝硬件生态", "第三方智能灯条厂商", "短信云通道商"],
        costBreakdown: [
          { item: "硬件模组与芯片采购", pct: 38, note: "蓝牙灯条、扫码枪与摄像头 BOM 成本" },
          { item: "软件研发与云服务", pct: 22, note: "一次开发边际成本极低" },
          { item: "地推代理商分润", pct: 16, note: "覆盖下沉市场驿站老板" },
          { item: "服务商净利润", pct: 24, note: "硬件赚一笔，短信/云存储按月续费" }
        ],
        insights: {
          explore: "不管小区门口的驿站换了几个老板，只要它还开门，每天发出的几百条取件码短信和智能灯条改造费，都在稳稳流进卖铲人口袋。",
          startup: {
            canEnter: "partial",
            difficulty: "中等（适合做区域安装服务商）",
            capitalRange: "5~15 万",
            paybackMonths: "4~9 个月",
            entryTip: "给本地中小驿站做“24 小时无人值守改造 + 监控灯条安装维护”是轻资产 B2B 切入点。",
            traps: ["官方系平台自带免费/补贴设备时会挤压第三方硬件空间"]
          },
          research: {
            metricLabel: "单站智能改造投入与持续消耗",
            benchmark: "基础出库设备 3000~6000 元；灯条+无人门禁改造 1.2~2.5 万元；短信费 500~1500 元/月",
            sourceNote: "基于主流驿站软硬件服务商公开报价汇总",
            confidence: "high"
          }
        },
        drilldown: {
          summary: "卖铲人的双层收费结构：前置硬件 + 后置按量订阅。",
          subNodes: [
            { name: "智能灯条与高拍出库仪", margin: "毛利 40%~55%", players: "专业物联网硬件商", note: "解决“找件慢、人工贵”刚需" },
            { name: "取件码短信与云监控年费", margin: "毛利 50%+", players: "云通信/平台 SaaS", note: "持续性复购，现金流极佳" }
          ]
        }
      }
    ],
    edges: [
      { from: "n_express_hq", to: "n_trunk_hub", flowType: "supply", label: "电子面单与路由调度", amount: 0.42 },
      { from: "n_trunk_hub", to: "n_last_mile_branch", flowType: "supply", label: "跨省干线与分拣转运", amount: 0.78 },
      { from: "n_last_mile_branch", to: "n_station_ops", flowType: "money", label: "末端入库派费 ¥0.55/件", amount: 0.55 },
      { from: "n_station_ops", to: "n_station_upsell", flowType: "traffic", label: "日均 700 人次取件流量转化", amount: 0 },
      { from: "n_station_saas", to: "n_station_ops", flowType: "supply", label: "灯条/出库仪与短信通道", amount: 0 }
    ],
    simulator: {
      title: "单站月度盈亏模拟器",
      subtitle: "把“日均寄件量”和“副业收入”拉到 0，亲眼看看纯靠派件能不能赚钱",
      variables: [
        { key: "dailyIncoming", label: "日均入库派件量", unit: "件/天", min: 200, max: 1800, step: 50, default: 700, hint: "务必实地蹲点 3 天核实，别信转让方口头件量" },
        { key: "incomingFee", label: "单件入库派费", unit: "元/件", min: 0.35, max: 0.85, step: 0.05, default: 0.55, hint: "多数二三线城市在 0.45~0.60 元之间" },
        { key: "dailyOutgoing", label: "日均散客寄件量", unit: "件/天", min: 0, max: 100, step: 2, default: 28, hint: "拉到 0 看看纯派件的残酷真相" },
        { key: "outgoingMargin", label: "单件寄件净赚差价", unit: "元/件", min: 2.0, max: 7.5, step: 0.5, default: 4.5, hint: "收客户 8~12 元，扣底价面单后净赚" },
        { key: "sideIncome", label: "团购/洗护/零售月净赚", unit: "元/月", min: 0, max: 8000, step: 200, default: 2200, hint: "社区副业带来的纯利补充" },
        { key: "monthlyRent", label: "月房租+水电+短信费", unit: "元/月", min: 1500, max: 15000, step: 300, default: 5200, hint: "含取件码短信与宽带耗材" },
        { key: "monthlyLabor", label: "月人工（含自算工资）", unit: "元/月", min: 0, max: 16000, step: 500, default: 6500, hint: "即便夫妻自己干，也应计入机会成本" },
        { key: "initialCapex", label: "转让费+装修+设备投入", unit: "元", min: 20000, max: 220000, step: 5000, default: 75000, hint: "警惕高额转让费拉长回本周期" }
      ],
      computed: {
        incomingRev: "dailyIncoming * incomingFee * 30",
        upsellProfit: "dailyOutgoing * outgoingMargin * 30 + sideIncome",
        totalGrossIncome: "dailyIncoming * incomingFee * 30 + dailyOutgoing * outgoingMargin * 30 + sideIncome",
        fixedCost: "monthlyRent + monthlyLabor",
        monthlyNetProfit: "dailyIncoming * incomingFee * 30 + dailyOutgoing * outgoingMargin * 30 + sideIncome - monthlyRent - monthlyLabor",
        breakEvenIncoming: "(monthlyRent + monthlyLabor - dailyOutgoing * outgoingMargin * 30 - sideIncome) / (incomingFee * 30)",
        paybackMonths: "initialCapex / (dailyIncoming * incomingFee * 30 + dailyOutgoing * outgoingMargin * 30 + sideIncome - monthlyRent - monthlyLabor)"
      },
      summaryCards: [
        { key: "incomingRev", label: "月派件毛收入", format: "currency" },
        { key: "upsellProfit", label: "寄件与副业净利", format: "currency" },
        { key: "monthlyNetProfit", label: "预估月净利润", format: "currency", highlight: true, warnIfNegative: true },
        { key: "paybackMonths", label: "静态回本周期", format: "months" }
      ],
      waterfall: [
        { label: "派件毛收入", key: "incomingRev", type: "total" },
        { label: "寄件与副业增厚", key: "upsellProfit", type: "boost" },
        { label: "房租人工刚性支出", key: "fixedCost", type: "cost" },
        { label: "驿站月净利", key: "monthlyNetProfit", type: "profit" }
      ]
    }
  }
];
