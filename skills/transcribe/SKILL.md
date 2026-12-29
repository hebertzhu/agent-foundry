---
name: transcribe
description: "Produce transcripts, timestamps or speaker-separated text from supplied recordings. 从已有录音生成文稿、时间戳或分说话人文本。"
---

# Transcribe recordings

Check the available recording, language, output format and whether speaker separation matters. Preserve timing when extracting audio. Verify permission before sending a recording to an external tool. The optional `scripts/transcribe_diarize.py` accepts local files and supports `--dry-run` for offline inspection.

Check names, numbers, overlapping voices and a sample near the end. Keep uncertain speech visibly marked. Use neutral speaker labels unless identity is established. Deliver an editable transcript or subtitle file with the requested timebase.

## 简体中文

检查录音、语言、输出格式和说话人区分需求。提取音频时保留时序，向外部工具发送录音前核对权限。可选脚本 `scripts/transcribe_diarize.py` 接受本地文件，支持 `--dry-run` 离线检查。

抽查人名、数字、重叠语音及结尾片段。听不清的位置明确标记，身份未经确认时使用中性说话人编号。按要求交付可编辑文稿或带时间信息的字幕文件。
