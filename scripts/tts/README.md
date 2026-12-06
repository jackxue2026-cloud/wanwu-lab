# 配音工具（开发用）

展馆里的配音是事先生成好的，放在 `public/voice/`：每个页面、每种声音一个 mp3（几十句话首尾相接）和一个 json 索引。

- `lines.json`：所有台词，`[台词的哈希, 台词]`。哈希和 `public/core/core.js` 里的 `hsh()` 一样（FNV-1a）。
- `pages.json`：每个页面（hub 首页、bike、gen、sub）会说哪些台词。
- `generate.py`：用 edge-tts 把每句台词生成单独的 mp3，放到 `clips/`（不上传）。
- `pack.py`：把 `clips/` 里的单句拼成 `public/voice/` 里的文件。

改了台词以后：在浏览器里打开对应页面，在控制台运行 `__bike.lines()`（或 `__gen`、`__sub`、首页 `__hub`）拿到新台词，更新这两个 json，再运行：

```
python3 -m pip install edge-tts
python3 scripts/tts/generate.py
python3 scripts/tts/pack.py
```

edge-tts 用的是微软 Edge 浏览器朗读功能的非官方接口，只适合家里自己用。以后公开发布时，要换成微软 Azure 官方语音服务（服务器里已经预留了 `/api/tts`）。
