# 心理學讀本

繁體中文的心理學學習網站：從普通心理學讀到社會、發展、教育、變態與犯罪心理學。共 65 章、260 篇研究。內容由 AI 協助撰寫，引用前請回到原文確認。

## 使用

需要 Node.js 22 以上。

```bash
npm ci
npm run dev            # 本機預覽
npm run build          # 產生 dist/
npm run check          # 章節、研究、測驗的完整性
npm run check:links    # 站內連結（先 build）
npm run check:sources  # 用 Crossref 與 OpenAlex 核對書目與後續證據
```

## 內容位置

- `src/content/科目/chapters`：章節（Markdown）
- `src/content/科目/studies`：研究卡片（YAML）
- `src/content/科目/quizzes`：測驗（YAML）
- `src/data/plan.txt`：大綱；`src/data/verified/`：書目查證結果
- `docs/撰寫規範.md`：新增或修改內容前先讀

## 發布到 GitHub Pages

1. 推送到 GitHub 儲存庫的 `main` 分支。
2. 在儲存庫的 Settings → Pages，把 Source 設成 GitHub Actions。
3. `.github/workflows/deploy.yml` 會檢查、建置並發布，網址路徑會自動設定。
