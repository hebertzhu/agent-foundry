// Same destinations on posters, in captions and in the final shots of the films.
export const home = 'https://hebertzhu.github.io/arcbolt/'
export const repo = 'https://github.com/hebertzhu/arcbolt'
export function stories(zh) {
  const t = (en, cn) => (zh ? cn : en)
  const site = home + t('', 'zh/')
  const lang = t('en', 'cn')
  const methods = repo + '/blob/main/docs/product/4/'
  return [
    {
      id: 'refund',
      label: t('Sales', '退款核对'),
      video: 'refund-' + lang,
      seconds: 28,
      runtime: t('28s · Portrait', '28 秒 · 竖屏'),
      watch: site + 'watch/refund/',
      more: repo + '/blob/main/docs/product/5/23-browser.md',
      target: site + '#channels',
      title: t('Five orders. How much did we keep?', '订单 1,640 元，为什么只收了 740？'),
      poster: t(['Five orders.', 'One refund.'], ['订单 1,640 元，', '实收只有 740？']),
      open: t('Change an amount', '改个金额试试'),
      subtitle: t(
        'Find the $900 refund, check the share from online sales and take the report to Excel.',
        '找出那笔 900 元的退款，核对线上实收占比，再把周报带到 Excel。',
      ),
      credit: t(
        'Edited views of the browser app. Sample orders, local calculation, no model calls. No account needed.',
        '实际网页操作截图剪辑。订单为虚构示例。浏览器本机计算，不用注册，不调用模型。',
      ),
      short: t(
        'Five orders added up to $1,640. We collected $740. Which row explains the gap? Change an amount, trace the refund and download the Excel report in Arcbolt. Runs locally, no sign-in.',
        '5 笔订单合计 1,640 元，到账却只有 740 元。差在哪一笔？打开 Arcbolt，改个金额，点回原始行，带走一份 Excel 周报。浏览器里就能试，不用注册。',
      ),
      long: t(
        'The store sold $1,640 this week. Or did it? Order 002 was refunded, and that $900 is still in the total. Remove it and online sales are $400 of $740, or 54.05%.\n\nTry this in Arcbolt. Change the first amount from $220 to $280. Both channels now account for exactly half. Open the report, find the excluded row and download an editable workbook. The fictional orders are calculated in your browser, without an account or model call.',
        '“这周卖了 1,640 元。”这份周报能发吗？第 002 笔已经退款，900 元还在合计里。扣掉后实际到账 740 元，其中线上 400 元，占 54.05%。\n\n打开 Arcbolt，先扣掉退款，再把第一笔 220 改成 280，两个渠道就打平了。点「打开周报」，从「已筛除」回到原始行，核对后下载可以继续编辑的 Excel。这组虚构订单在浏览器内计算，不用注册，也不调用模型。',
      ),
      chapters: [
        [
          0,
          t('Spot the refund', '找出退款'),
          t(
            'The $1,640 total includes order 002, already refunded.',
            '1,640 元里还包含已经退款的第 002 笔。',
          ),
        ],
        [
          5,
          t('Subtract $900', '扣除 900 元'),
          t(
            'Four paid orders total $740. Online sales account for $400.',
            '四笔实收共 740 元，其中线上 400 元。',
          ),
        ],
        [
          10,
          t('Check the share', '核对占比'),
          t(
            'Open the weekly report. $400 divided by $740 gives 54.05%.',
            '打开渠道周报。400 除以 740 得 54.05%。',
          ),
        ],
        [
          14,
          t('Find the source', '回到原始行'),
          t('The excluded sale is order 002 on row 3.', '点开已筛除，原表第 3 行就是订单 002。'),
        ],
        [
          18,
          t('Export the workbook', '导出 Excel'),
          t(
            'In Export, choose For sharing, then Excel. Review the values before sending.',
            '在导出页选择交付版，单独下载 Excel。发送前请核对内容。',
          ),
        ],
        [
          23,
          t('Try another amount', '改个金额再试'),
          t(
            'Keep the refund out and change the first sale to $280 for a tie.',
            '保持扣除退款，首笔改成 280 元。两边都是 400 元。',
          ),
        ],
      ],
    },
    {
      id: 'order',
      label: t('AI orders', '采购对照'),
      video: lang,
      seconds: 30,
      runtime: t('30s · Portrait', '30 秒 · 竖屏'),
      watch: site + 'watch/',
      more: methods + '15-results.md',
      target: site + '#runs',
      title: t('The order was 6,210 units short.', 'AI 这笔订单，少订了 6,210 件。'),
      poster: t(['An AI order,', '6,210 units short.'], ['AI 这笔订单，', '少订了 6,210 件。']),
      open: t('Recheck order 02', '复算订单 02'),
      subtitle: t(
        'See the same model answer the same order with and without a local calculation.',
        '同一笔测试订单，同一个 Flash。看看把计算交给本机后，答案发生了什么变化。',
      ),
      credit: t(
        'Saved DeepSeek Flash responses, reasoning off. These were test orders. High reasoning alone and the local template each solved all 24.',
        '真实 DeepSeek Flash 回答，关闭推理。使用测试订单。高推理直答和本机模板也都通过了 24 笔。',
      ),
      short: t(
        '1,276 stores, 5 units each. Flash first said 1,375. With Arcbolt’s local totals and output rules it returned 7,585, including reserve. Same test order, reasoning off both times. Check the seven figures.',
        '1,276 家店，每店 5 件。关推理的 Flash 报了 1,375 件。把本机算好的数字和输出要求交给它，再答是含预留的 7,585 件。Arcbolt 公开了两份回答，可以逐项复算。',
      ),
      long: t(
        'Would you place this order? For 1,276 stores at five units each, we needed 6,380 before reserve. Add 18.893% and round down to get 7,585. On order 02, DeepSeek Flash with reasoning off first returned 1,375.\n\nArcbolt supplied the calculated totals and the output rules. All seven fields then passed. Across the 24 test orders, both Flash with high reasoning alone and a plain local template also passed all 24. Try the same check in your browser.',
        '你会照着 AI 给的数字下单吗？1,276 家店每店 5 件，先要 6,380 件。再预留 18.893%，整单向下取整，应该是 7,585 件。关推理的 DeepSeek Flash 第一次只报了 1,375 件。\n\nArcbolt 在本机算好数字，连同格式要求一起交给同一个模型。这一次，7 个字段都通过了。再把范围拉到全部 24 笔测试订单，高推理 Flash 直接做、本机模板自己算，也都全对。打开第 02 笔，看看两次提交究竟差在哪。',
      ),
      chapters: [
        [
          0,
          t('Read the first answer', '看第一份回答'),
          t('With reasoning off, Flash returned 1,375 units.', '关闭推理，Flash 给出的新数量是 1,375 件。'),
        ],
        [
          4,
          t('Add the reserve', '算上预留量'),
          t(
            '1,276 × 5, plus 18.893%, rounded down to 7,585.',
            '1,276 × 5，再预留 18.893%，整单向下取整为 7,585 件。',
          ),
        ],
        [
          11,
          t('Compare the replies', '对照两次提交'),
          t(
            'Arcbolt provided totals and rules. All seven fields passed.',
            '给出复算摘要和输出要求后，七个字段全部通过。',
          ),
        ],
        [
          18,
          t('Check the alternatives', '看另外两组对照'),
          t(
            'High reasoning alone and the local template each passed all 24 orders.',
            '高推理直答和纯本机模板也都通过了全部 24 笔。',
          ),
        ],
        [
          25,
          t('Try another order', '换一笔试试'),
          t('Open the recorded runs. Pick any order and connection.', '打开历史记录，切换订单和模型连接。'),
        ],
      ],
    },
    {
      id: 'code',
      label: t('UE game', '游戏实录'),
      video: 'code-' + lang,
      seconds: 32,
      runtime: t('32s · Landscape', '32 秒 · 横屏'),
      watch: site + 'watch/code/',
      more: methods + '16-driftglass.md',
      target: site + 'watch/code/',
      title: t('Two failed checks. One more flight.', '飞机加速那一帧，AI 漏了什么？'),
      poster: t(['Two failed checks.', 'One more flight.'], ['让 AI 写飞行规则。', '先别急着起飞。']),
      open: t('Watch Driftglass', '看游戏实录'),
      subtitle: t(
        'See a pair of failed C++ checks, the retry and the packaged Unreal Engine 5.9 game.',
        '看 DeepSeek Flash 修完两项失败，再进虚幻引擎 5.9 的打包版，看飞行和守塔两种玩法。',
      ),
      credit: t(
        'In-engine autoplay. Flash wrote two gameplay modules. The maintainers created the scenes, tests and build.',
        '打包版自动驾驶实录。Flash 编写两个玩法模块。场景、验收、集成与打包由项目维护者完成。',
      ),
      short: t(
        'What if the player boosts and collects a pickup on the same frame? Flash missed that case. Arcbolt sent it the failed checks, then reran all 26. Watch both modes in the UE 5.9 build.',
        '加速和拾取发生在同一帧，会怎样？Flash 写的飞行逻辑漏了这个情况。Arcbolt 把失败记录交还给它，第二轮通过了 26 项检查。看看 UE 5.9 打包版里两种模式的实机画面。',
      ),
      long: t(
        'We asked DeepSeek Flash to implement two C++ gameplay modules for Driftglass. Its first flight rules passed 24 of 26 checks. Boosting on a pickup or the exact frame an earlier boost expired tripped it up.\n\nArcbolt returned both failures to the same candidate. The retry passed all 26. Tower defense passed all 28 on the first try. Other routes also passed both modules, several on the first try. The team made the scenes, integration and tests. This is recorded autoplay from the packaged UE 5.9 game.',
        '我们把 Driftglass 的两份 C++ 玩法模块交给了 DeepSeek Flash。飞行首轮通过 26 项中的 24 项。加速与拾取发生在同一帧，或者加速刚到期就再次启动，都会出错。\n\nArcbolt 把这两条失败记录交回原来的候选。第二轮飞行全部通过，守塔首轮就通过了 28 项。另几路候选也能过，部分首轮就全对。场景、整合和验收由项目维护者完成。视频是 UE 5.9 打包版自动驾驶实录，源码可下载。',
      ),
      chapters: [
        [
          0,
          t('Fly through Sunrail', '飞过光环'),
          t(
            'The UE 5.9 build runs the flight rules written by Flash.',
            '打包版使用 Flash 编写的飞行规则，自动驾驶穿过光环。',
          ),
        ],
        [
          5,
          t('Find the two missed cases', '同一帧里的两个动作'),
          t(
            'Collecting while boosting and boosting on expiry both failed. The retry passed all 26.',
            '同帧拾取和到期再加速两项失败。反馈给同一候选后，26 项全部通过。',
          ),
        ],
        [
          14,
          t('Switch to Nightwatch', '换成守塔模式'),
          t('The tower rules passed all 28 checks on the first run.', '守塔玩法首轮通过 28 项检查。'),
        ],
        [
          20,
          t('Run the final wave', '守到最后一波'),
          t('The editor and packaged replays each passed 11 checks.', '编辑器与打包版回放各通过 11 项检查。'),
        ],
        [
          27,
          t('Inspect the project', '打开原创工程'),
          t(
            'Get the code, tests and build instructions. Requires UE 5.9.',
            '下载代码、验收和构建说明。运行完整工程需要 UE 5.9。',
          ),
        ],
      ],
    },
    {
      id: 'budget',
      label: t('Excel budget', '预算表'),
      video: 'budget-' + lang,
      seconds: 26,
      runtime: t('26s · Portrait', '26 秒 · 竖屏'),
      watch: site + 'watch/budget/',
      more: repo + '/blob/main/docs/guide' + t('', '.zh-CN') + '.md',
      target: site + '#try',
      title: t('Two more stores. How much extra?', '多开两家店，预算要多留多少？'),
      poster: t(['Two more stores.', 'How much extra?'], ['多开两家店，', '预算多留多少？']),
      open: t('Change the quote', '自己调报价'),
      subtitle: t(
        'Move the price, see each part of the increase and download a workbook with formulas.',
        '调一下供应商报价，分开看数量和单价的影响，再把带公式的 Excel 带走。',
      ),
      credit: t(
        'Fictional store list. The calculation runs in the browser without any model or account.',
        '虚构门店练习。浏览器在本机计算，无需注册或调用模型。',
      ),
      short: t(
        '9 stores become 11. Each set goes from $40 to $45. Why does the budget rise by $1,420? Change the quote and download the formulas in Excel. No sign-in.',
        '9 家门店变成 11 家，每套从 40 元涨到 45 元。为什么预算要多留 1,420 元？试着换个报价，连同计算公式一起导出 Excel。无需登录。',
      ),
      long: t(
        'The order goes from 95 to 116 sets. At the old $40 price, that adds $840. Now apply the $5 price increase to all 116 sets and add another $580. That is $1,420 in total.\n\nWhat happens at $48? Move the slider in Arcbolt, check which stores changed and export an Excel workbook with the formulas. This fictional example runs locally in your browser.',
        '门店从 9 家变成 11 家，每店 10 套，额外预留 5%，整单四舍五入。要订的数量从 95 套变成 116 套。按原价每套 40 元，新增的 21 套多花 840 元。每套再涨 5 元，116 套又多花 580 元。合计要追加 1,420 元。\n\n如果报价涨到 48 元呢？打开 Arcbolt 调一下，看看哪家店变了，还能把带公式的 Excel 下载下来。整个虚构练习在浏览器里完成。',
      ),
      chapters: [
        [
          0,
          t('Compare the lists', '核对两份名单'),
          t(
            '9 to 11 stores, with a 5% reserve. Round the whole order.',
            '门店从 9 家变成 11 家，整单预留 5% 后四舍五入。',
          ),
        ],
        [
          5,
          t('Split the increase', '拆开算差额'),
          t(
            '21 more sets add $840. A $5 price rise adds $580.',
            '多买 21 套增加 840 元，每套涨 5 元增加 580 元。',
          ),
        ],
        [
          11,
          t('Raise the quote again', '再调一次报价'),
          t('At $48 the increase becomes $1,768.', '每套改成 48 元，预算就要多留 1,768 元。'),
        ],
        [
          15,
          t('Download Excel', '下载 Excel'),
          t(
            'The order now costs $5,568. Check the formulas and the store list.',
            '新总额是 5,568 元。打开表格可以核对公式和门店明细。',
          ),
        ],
        [
          21,
          t('Try a different price', '换个报价'),
          t('The browser example starts at $45 per set.', '网页初始报价为每套 45 元，可以自己拖动。'),
        ],
      ],
    },
  ]
}
