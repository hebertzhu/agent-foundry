# Public inputs · 公开材料

[Results and limits](../evidence.md) · [Recorded checks](../../records/studio-3.json) · [Worksheet results](../../records/worksheets-3.json) · [Independent calculations](../../records/recalculate.py)

Each row identifies the exact download used in the 3.0 exercises. Arcbolt ships the CC0 penguin example. Obtain the other data from the linked publishers. The release contains aggregate results and sample deliverables. The original workbooks and benchmark prompts remain upstream.

下表列出本轮使用的下载版本。只有企鹅观测数据内置在应用里。其他样本请从对应来源获取，下载后保持原始字节即可，文件名可变。上游更新、换行符转换、用 Excel 重新保存都会改变摘要。

| Local label | Context | Original bytes |
| --- | --- | --- |
| `penguins.csv` | [Palmer Penguins](https://allisonhorst.github.io/palmerpenguins/) · species and body mass | [CSV](https://raw.githubusercontent.com/allisonhorst/palmerpenguins/main/inst/extdata/penguins.csv) |
| `surveys.csv` | [Data Carpentry, Portal Project](https://datacarpentry.github.io/python-ecology-lesson/02-starting-with-data.html) · weight and missing observations | [CSV](https://ndownloader.figshare.com/files/2292172) |
| `coffee.csv` | [TidyTuesday, May 14, 2024](https://github.com/rfordatascience/tidytuesday/tree/main/data/2024/2024-05-14) · Great American Coffee Taste Test | [CSV](https://raw.githubusercontent.com/rfordatascience/tidytuesday/main/data/2024/2024-05-14/coffee_survey.csv) |
| `financial.xlsx` | [Microsoft Financial Sample](https://learn.microsoft.com/en-us/power-bi/create-reports/sample-financial-download) · [tutorial](https://learn.microsoft.com/en-us/power-bi/create-reports/desktop-excel-stunning-report) | [XLSX](https://go.microsoft.com/fwlink/?LinkID=521962) |
| `time-study.xlsx` | [OpenAI GDPval](https://huggingface.co/datasets/openai/gdpval) · task `2ea2e5b5-257f-42e6-a7dc-93763f28b19d` | [XLSX](https://huggingface.co/datasets/openai/gdpval/resolve/main/reference_files/bb09ca2a9999b404d7fced9202b42949/Work%20Time%20Study%20-%20Source.xlsx) |
| `datasets.xlsx` | [readxl worksheet tutorial](https://readxl.tidyverse.org/reference/excel_sheets.html) · mtcars, chickwts, quakes | [XLSX](https://raw.githubusercontent.com/tidyverse/readxl/dec72cdb2b8f0dfb7a2c12e01039fdecaa5561da/inst/extdata/datasets.xlsx) |

## Recalculate

Pass any one download or several files. The independent reader matches each input against the SHA-256 values below. It uses the Python standard library for CSV. The three Excel exercises use `openpyxl`, tested with 3.1.5. Install it in a separate Python environment if needed. The script reads cached Excel values, calculates with decimal numbers and compares the selected figures to the JSON record. It neither calls a model nor writes files.

```sh
python records/recalculate.py penguins.csv
python records/recalculate.py surveys.csv coffee_survey.csv
python records/recalculate.py datasets.xlsx
python records/recalculate.py "Financial Sample.xlsx" "Work Time Study - Source.xlsx"
```

从仓库根目录执行以上任意一行，文件名可替换成实际路径。Excel 需要在隔离的 Python 环境中先安装 `python -m pip install openpyxl==3.1.5`。不依赖 Arcbolt、账号或联网推理。脚本复核原始数字，版式、语句含义和用户判断需另行检查。

```text
c3f17156ab7c192571ecfc742e88c16a4b7243a4d4b4a420fcb68dec44e10196  financial.xlsx
f204db2c753b0937caac3cb35258562c14f073e4bbc76be24b4c51ce22767a93  penguins.csv
a8eaca22921481ceb2151667851c684d8de79754aa6a1f0b19dc8d419dee2272  coffee.csv
5944c1dadadc8ed8c9a0ce7a000f312757e18cee331c0edb63fdd270f6b03bb0  surveys.csv
bb09ca2a9999b404d7fced9202b42949cd9f142f39554e254bac77b3686dae9e  time-study.xlsx
da638855596fc026e3e208e48a51525c41a3d941e8d9e1d8254eeda58b7d2651  datasets.xlsx
```

## Attribution

The Palmer Station LTER field data were collected by Kristen Gorman and colleagues. The [palmerpenguins package](https://doi.org/10.5281/zenodo.3960218) is by Allison Horst, Alison Hill and Kristen Gorman. See [Gorman, Williams and Fraser (2014)](https://doi.org/10.1371/journal.pone.0090081), the [project's data policy and citation](https://allisonhorst.github.io/palmerpenguins/#license) and [CC0](../../licenses/Penguins.txt). The [embedded CSV](../../studio/penguins.mjs) preserves the species labels in the public file.

Other source terms apply separately. See the [Node.js changelog](https://github.com/nodejs/node/blob/main/doc/changelogs/CHANGELOG_V24.md), [release announcement](https://nodejs.org/en/blog/release/v24.15.0), [GDPval dataset](https://huggingface.co/datasets/openai/gdpval) and [pinned software tasks](../../records/summary.json). Store sales, meeting notes, interviews and the concert ticket are fictional exercises.
