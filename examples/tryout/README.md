# 收到第二版，还想用这个工具吗？

[下载双语试用包和空白评分表](https://github.com/hebertzhu/arcbolt/releases/download/v5.0.0/Arcbolt-tryout.zip) · [中英文使用说明](START-HERE.md) · [分组和判分](../../docs/product/5/26-tryout.md) · [评阅者参考](REVIEW.md)

先选一种工作，交出可编辑的第一版。打开第二批材料，再试一次。请另一位读者只拿成果与原件复核，记录哪里需要帮助。题目、数据和要求都是虚构的，不能代替独立评测。

**Try the update, too.** Give a colleague both versions to inspect and edit. The [download](https://github.com/hebertzhu/arcbolt/releases/download/v5.0.0/Arcbolt-tryout.zip) includes two languages, five kinds of work and a blank scorecard. These are practice tasks. Keep reviewer answers separate.

在仓库根目录安装项目依赖后生成材料。输出到新文件，保留之前的副本。

```sh
node examples/tryout/pack.mjs dist/tryout.zip
```

The command bundles the tasks and instructions. To include the optional blank scorecard, give its path as a second argument. The packer accepts only the original blank file from the release. To create your own task sets edit [materials.mjs](materials.mjs) and update the [review key](REVIEW.md) separately.
