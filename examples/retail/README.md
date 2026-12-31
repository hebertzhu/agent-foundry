# 五月销售计划 · May sales plan

[实测条件](../../docs/product/4/13-deliverables.md) · [模型输出和复测](../../records/4/retail.json) · [虚构练习表](https://github.com/hebertzhu/arcbolt/releases/download/v4.0.0/Arcbolt-retail-demo.xlsx)

给模型 10 条用别名替代店号的经营备注。模型只交一份 JSON，说明各店应该按什么规则分配。原始表格、店号对照、验收和输出过程留在本机，检查器不会运行模型生成的脚本。

## 先试一份虚构数据

需要 Python 3.10 或以上版本。用虚拟环境安装 `requirements.txt` 中两项依赖即可。从仓库根目录执行，输出文件名须未占用。

```sh
python -m pip install -r examples/retail/requirements.txt
python examples/retail/may.py --demo May.xlsx
```

试着把任一营业门店的第一周计划增加 50 美元，查看全店、可比门店、周占比和上方文字摘要如何变化。表内公式负责汇总和变化率。**手动改动不会重新分配其他门店的额度。** 需要再次平衡时修改策略，重新运行脚本并另存。

## 真实任务

[GDPval 327fbc21](https://huggingface.co/datasets/openai/gdpval/tree/11e7900cdcac61bc4daf59e65feb238acda98fbf) 提供两份 Excel。门店表有 55 家营业中、14 家已关闭。历史工作簿的四张周表描述上一年五月，使用各张表本期的实际值。季内表使用 TY 和 LY。按店号合并，原值保留空白，求和时空白贡献零，比较基数非正则变化率留空。可比店按题意取全店减关店。

| 路线 | 起初 | 原 JSON 在改进后的程序上 |
|---|---|---|
| 第三方网关请求 Astra | 首轮通过 | 每周 72,350、26,850、8,750、8,750 美元 |
| 官方 DeepSeek Flash | 首轮没有完整按季内占比处理例外。第二轮选好规则，取整后周占比越界 | 每周 72,350、26,850、9,300、8,200 美元 |

全店去年 156,373.66 美元，含已关店 19,063.72 美元。两种方案本月都分配 116,700 美元，相对全店减少 25.37%，相对可比店减少 15.01%。这是本题约束内的计划，未验证未来实际销售。

### 如何复现

1. 使用上游两份原始文件，保存为 `stores.xlsx` 和 `history.xlsx`。固定输入的摘要和要求在[记录](../../records/4/retail.json)中。先按门店表顺序对有备注的营业店编号 K01 至 K10，将记录中所选 `policy.exceptions` 的别名替换为对应门店 ID，其他字段保持原样。也可以用下方命令生成本机策略。
2. 普通使用时不要把材料放入公共 Git 仓库。实际模型运行使用独立试验仓库，聚焦 `policy.json`。模型只看到要求和有别名的备注。独立命令读取结果、执行分配、导出并核对。该任务的验收由项目维护方设计，不是 GDPval 官方评分。

```sh
python examples/retail/policy.py stores.xlsx policy.json
python examples/retail/may.py May.xlsx --matrix stores.xlsx --history history.xlsx --policy policy.json
```

普通计划结合历史金额、压缩过的季内趋势和营业店的季内销售占比。新店和异常值用当季占比。另处理一次性活动、管理恢复和明确增幅。分配以整份 50 美元为单位。先把每周最低占比向上取整、最高占比向下取整，再在区间内按余数分配，无法满足全部条件时中止。本例为四周、固定列布局和明确周区间设计。代码内的权重是演示假设，可按业务目标调整。

### English

This example uses the two GDPval workbooks locally. Arcbolt asks the model to choose allocation rules for ten anonymized notes. A local program handles the joins, whole increments, weekly bounds and Excel export. Run the first two commands above for a fictional workbook. Edit the pale green cells to check the formula rollups. Rerun with a different policy to rebalance the week totals. For the published input use the last two commands. The default replays the Flash policy. Append `--astra` to the first of those commands to use the other recorded proposal. No model access or original workbook is needed for the fictional example.
