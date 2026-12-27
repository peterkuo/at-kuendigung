# at-kuendigung 專案規則

此為獨立的 GitHub Pages Web App。先讀全域指示指定的共用庫，或相鄰的 ../webapp-kit/AGENTS.md 及其共用章節。無法存取時，讀 [完整規則快照](docs/WEBAPP-RULES.md)。本專案的具體例外優先。用繁體中文溝通。

## 本專案分類與豁免

- **地區分類**：**(A) 類硬法規地區限定**（ISO 3166-1 alpha-2：`AT`，奧地利 Austria），公開清單 `webApps` 標記 `data-region="AT"`。
- **適用法規**：
  - 奧地利《受僱人法》Angestelltengesetz（`§ 20 AngG`、`§ 19 Abs. 2 AngG`）與 `§ 1159 ABGB` 勞資解約通知期（雇主依年資 6 週至 5 個月至季底／合約約定 15 日或月底；受僱人 1 個月至月底）。
  - 奧地利《租賃法》Mietrechtsgesetz（`§ 29 Abs. 2 MRG` 定期住宅租約滿 1 年法定鎖定期後，提前 3 個月至月底書面退租；另含不定期租約與 `§ 1116 ABGB` 例外選項）。
- **Beta 語系豁免（R127）**：`v001 · Beta` 期 UI 採德文（`de`）與英文（`en`）雙語，其他瀏覽器偏好一律回退 `en`；`#language` 收折於「？」彈窗頂端，嚴禁置於 `<header>`；`tools/directory-names.json` 須完整填齊 18 語系公開名稱。轉正摘 `Beta` 前須補齊全 18 語系 UI 與 `PERSONA-QA.md`。
- **法規常數與跨年度黃條（R130）**：純邏輯檔 `calc.js` 導出 `LAW_META`，系統日期超過 `reviewDue` 時顯示低調黃色警示條並維持開放試算；結果區旁與「？」內皆保留免責三要素。
- **R053 分享歸類**：考量信函表單可能含個人姓名與地址，將 `#share` 收進「？」說明彈窗頂端且僅分享純工具簡介與公開網址（零個資）。

## 交付檢核

- 執行順序：`node tools/icons.mjs` → `node tools/prepare-preview.mjs` → `node --test tools/verify.mjs` → `node ../webapp-kit/tools/stability-lint.mjs . --strict` → `node ../webapp-kit/tools/stability-smoke.mjs .`。
- 未獲遠端建倉／推送指令前，僅執行本機 `git commit` 並依 GH 單線解耦交由 `GH 發布員` 統一建倉與推送。
