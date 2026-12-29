---
name: speech
description: "Create spoken narration or accessibility audio from supplied text. 根据给定文本制作旁白或无障碍语音。"
---

# Produce narration

Preserve the script unless rewriting was requested. Mark uncertain pronunciations, numbers, acronyms and pauses. Choose the approved voice, pacing and output format. Listen to a short segment before processing a batch when practical. Check the final duration, clipping, silence and intelligibility.

Use an authorized speech tool or `scripts/text_to_speech.py` with a supported model. Its `--dry-run` can inspect inputs without a live generation. Check authorization before transmitting private material or incurring charges. Label synthetic narration and keep the editable text.

## 简体中文

未要求改写时保留原文，标出不确定读音、数字、缩写和停顿。按授权选择声音、节奏与输出格式。批量生成前尽量试听小段，成品检查时长、削波、静音和可懂度。

可用现有语音工具或随附的 `scripts/text_to_speech.py` 与受支持模型，`--dry-run` 可离线检查输入。发送私有素材或产生费用前核对授权。注明合成语音并保留可编辑文案。
