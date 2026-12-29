---
name: react-best-practices
description: "Diagnose React or Next.js rendering, bundle, data-fetching and caching regressions. 定位 React 或 Next.js 性能回退。"
---

# Trace React performance

Identify the measured symptom and a repeatable interaction in the actual router and runtime. Compare initial navigation, subsequent navigation and a state update. Inspect request waterfalls, component renders, client boundaries and bundle contribution before choosing a change.

Move independent requests out of sequential chains when ordering is unnecessary. Keep state near its consumers. Consider memoization only for measured expensive work with stable inputs. Recheck the same interaction, loading and error states, and stale data after a mutation. Report the measurement conditions and any missing baseline.

## 简体中文

在项目实际路由和运行时中确定可重复交互和性能指标，对照首次访问、再次访问和状态更新。先看请求瀑布、组件渲染、客户端边界与包体构成。

独立请求按需并行，状态靠近消费位置。仅在输入稳定且实测计算昂贵时考虑记忆化。复测相同交互、加载与错误状态，以及写入后的数据新鲜度。说明测量条件和缺少的基线。
