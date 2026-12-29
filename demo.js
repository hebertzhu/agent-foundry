"use strict";

const select = q => document.querySelector(q);
const zh = document.documentElement.lang === "zh-CN";
const t = (en, cn) => zh ? cn : en;

// Only these fixed, local functions are executed. The prompt is plain text.
const examples = {
  zero: {
    name: "label",
    task: t("Show zero in a report and keep the dash for empty cells.", "让报表显示数字 0，空单元格继续显示横杠。"),
    cases: [[[0], "0"], [[""], "—"]],
    versions: [
      v => String(v || "—"),
      v => String(v ?? "—"),
      v => v === 0 ? "0" : String(v || "—")
    ],
    notes: [
      t("Zero is falsy, so the fallback hides it.", "数字 0 在条件判断中为假，因此被替换成了横杠。"),
      t("Zero is back. But ?? also keeps the empty string, so the dash disappears.", "0 回来了，但 ?? 也保留了空字符串，横杠消失了。"),
      t("Only numeric zero gets a new branch. The empty cell keeps its dash.", "单独处理数字 0，空字符串沿用原来的横杠。")
    ],
    change: t('Show numeric zero as "0" in the report.', '报表里的数字 0 要显示为「0」。'),
    keep: t('Empty strings must still display as "—".', '空字符串仍然显示为「—」。')
  },
  path: {
    name: "clean",
    task: t("Trim trailing slashes from absolute paths and preserve the root.", "去掉绝对路径末尾的斜杠，保留根路径。"),
    cases: [[["/docs//"], "/docs"], [["/"], "/"]],
    versions: [
      path => path,
      path => path.replace(/\/+$/, ""),
      path => path.replace(/\/+$/, "") || "/"
    ],
    notes: [
      t("The original returns every trailing slash.", "原函数保留了所有末尾斜杠。"),
      t("Removing every trailing slash turns the root into an empty string.", "删掉所有末尾斜杠，根路径也变成了空字符串。"),
      t("The input is an absolute path, so an empty result should resolve to root.", "这里处理的是绝对路径。删完只剩空字符串时，返回根路径。")
    ],
    change: t('Trim trailing slashes from absolute paths. "/docs//" should become "/docs".', '去掉绝对路径末尾的斜杠，让「/docs//」变成「/docs」。'),
    keep: t('The root path "/" must stay "/".', '根路径「/」保持不变。')
  },
  search: {
    name: "has",
    task: t("Ignore case in ASCII search and match punctuation literally.", "搜索英文时忽略大小写，标点仍按字面匹配。"),
    cases: [[["Agent", "agent"], true], [["abc", "."], false]],
    versions: [
      (text, q) => text.includes(q),
      (text, q) => new RegExp(q, "i").test(text),
      (text, q) => text.toLowerCase().includes(q.toLowerCase())
    ],
    notes: [
      t('The uppercase "A" prevents a match.', '大写的 A 导致匹配失败。'),
      t('A dot in a regular expression matches almost any character. "abc" has no literal dot.', '正则表达式中的句点可以匹配几乎任意字符，而「abc」里没有句点。'),
      t("Lowercasing both ASCII strings keeps punctuation literal.", "先将两边的英文字母转成小写，再按字面搜索，句点依然是句点。")
    ],
    change: t('Ignore ASCII case in search. "agent" should match "Agent".', '搜索英文时忽略大小写，让「agent」匹配「Agent」。'),
    keep: t('Treat punctuation literally. "." must not match "abc".', '仍按字面匹配标点。「.」不能匹配「abc」。')
  }
};

const draft = select("#draft");
const feedback = select("#feedback");
const drafts = new Map();
const variants = ["original", "quick", "fixed"];
let key, version;
function readLocation() {
  const params = new URLSearchParams(location.search);
  const chosen = params.get("case");
  key = Object.hasOwn(examples, chosen) ? chosen : "zero";
  const index = variants.indexOf(params.get("patch"));
  version = index < 0 ? 1 : index;
}
const query = () => "?case=" + key + (version === 1 ? "" : "&patch=" + variants[version]);
let review = false;
const draftKey = () => key + (review ? "-review" : "-fix");

function template() {
  const { change, keep } = examples[key];
  if (review) return t(
    "Review only. Leave files untouched.\nRequirement: " + change + "\nAlso check: " + keep + "\nLead with a counterexample, impact and location. Label untested assumptions.",
    "只做评审，保留文件原样。\n需求：" + change + "\n还要检查：" + keep + "\n先给反例、影响和代码位置，标明未实测的判断。"
  );
  return t(
    "Change: " + change + "\nKeep: " + keep + "\nProve: Run both inputs before and after. Show the actual outputs.",
    "改什么：" + change + "\n保留什么：" + keep + "\n怎么验：改前改后分别跑这两个输入，贴出实际结果。"
  );
}

function pressed(group, index) {
  select(group).querySelectorAll("button").forEach((button, i) => {
    button.setAttribute("aria-pressed", String(i === index));
  });
}

function updateDraft() {
  pressed("#modes", Number(review));
  draft.value = drafts.get(draftKey()) ?? template();
  feedback.textContent = "";
}

function run() {
  const target = ["#demo", "#prompt"].includes(location.hash) ? location.hash : "";
  const index = location.protocol === "file:" ? "index.html" : "";
  select("#language").href = (zh ? "../" : "zh/") + index + query() + target;
  const example = examples[key];
  const fn = example.versions[version];
  pressed("#patches", version);
  select("#code").textContent = "const " + example.name + " = " + fn.toString();
  const rows = example.cases.map(([inputs, expected]) => {
    const actual = fn(...inputs);
    const pass = Object.is(actual, expected);
    const row = document.createElement("tr");
    row.className = pass ? "pass" : "fail";
    for (const value of [inputs.map(x => JSON.stringify(x)).join(", "), JSON.stringify(expected),
      JSON.stringify(actual), pass ? t("Pass", "通过") : t("Fail", "失败")]) {
      row.insertCell().textContent = value;
    }
    return row;
  });
  select("#results").replaceChildren(...rows);
  select("#reason").textContent = example.notes[version];
}

function showExample() {
  pressed("#examples", Object.keys(examples).indexOf(key));
  select("#task").textContent = examples[key].task;
  run();
  updateDraft();
}

document.querySelectorAll("#examples button").forEach(button => {
  button.onclick = () => {
    if (button.dataset.example === key) return;
    key = button.dataset.example;
    version = 1;
    if (location.protocol !== "file:") history.pushState(null, "", query() + "#demo");
    showExample();
  };
});
window.addEventListener("popstate", () => {
  readLocation();
  showExample();
});
document.querySelectorAll("#patches button").forEach((button, i) => {
  button.onclick = () => {
    version = i;
    if (location.protocol !== "file:") history.replaceState(null, "", query() + "#demo");
    run();
  };
});
document.querySelectorAll("#modes button").forEach((button, i) => {
  button.onclick = () => { review = Boolean(i); updateDraft(); };
});
draft.oninput = () => {
  drafts.set(draftKey(), draft.value);
  feedback.textContent = "";
};
select("#reset").onclick = () => {
  drafts.delete(draftKey());
  updateDraft();
};
select("#copy").onclick = async () => {
  const text = draft.value;
  if (!text.trim()) {
    feedback.textContent = t("Write a task or reset the example first.", "请先填写任务，或恢复示例。");
    draft.focus();
    return;
  }
  try {
    await navigator.clipboard.writeText(text);
    if (text === draft.value) feedback.textContent = t("Copied. Paste into your coding agent.", "已复制，可粘贴到你的编程工具。");
  } catch {
    draft.focus();
    draft.select();
    feedback.textContent = t("Text selected. Use your device’s Copy command.", "已选中文本，请使用设备的复制功能。");
  }
};

readLocation();
showExample();
