# at-kuendigung 接手紀錄

## 施工前查核與適用條件

- **查核日期**：2026-12-28（第三期國家特化 App 產線首建 `v001 · Beta`）
- **地區分類**：**(A) 類硬法規／硬格式地區限定** · ISO 3166-1 alpha-2：`AT`（Austria，奧地利）· 公開清單 `webApps` 標記 `data-region="AT"`。
- **適用法規與常數（`calc.js` `LAW_META`）**：
  - `region: 'AT'`、`taxYear: '2025-2026'`、`effectiveFrom: '2025-01-01'`、`reviewDue: '2027-01-01'`、`authority: 'RIS Austria (AngG § 20 / ABGB § 1159 / MRG § 29)'`。
  - 涵蓋 `AngG § 20`／`ABGB § 1159` 雇主依年資 6 週–5 個月解約通知期（季底／合約 15 日或月底）、受僱人 1 個月至月底、試用期 `§ 19 Abs. 2`、以及 `MRG § 29 Abs. 2` 定期住宅租約滿 1 年鎖定期＋3 個月至月底書面退租與 `§ 1116 ABGB` 例外。
- **Beta 語系豁免與 `R127`**：`v001 · Beta` 採雙語 `[de, en]`（首選語系不支援時一律回退 `en`）；`#language` 收折於「？」頂端，手機頂列維持單行 `44px`。轉正摘 `Beta` 前須補齊全 18 語系 UI 與 `PERSONA-QA.md`。
- **R053 分享歸類**：含個人姓名／地址風險，將 `#share` 收進「？」頂端且僅分享純工具摘要與公開網址（零個資）；`#moreApps` 僅置於「？」底部。
- **裝置與離線**：支援桌機雙欄一屏（`1280×800`）、手機三分頁（`390×844`）、A4 乾淨列印（`@media print`）與單檔離線 `offline.html`。不適用 Siri 捷徑與硬體感測器。

## 預覽與版本狀態

- **版本**：`v001 · Beta`（`version.js`：`const RELEASE = 'v001';`，頁首低調純文字 `v001 · Beta by TaiOne`）。
- **歷史版本**：首發 `v001 · Beta`，`history/index.json` 為 `[]`，`tools/blocked-versions.json` 為 `[]`。
- **發布狀態**：**已完成本機乾淨提交與 Local 清單登記，待 GH 發布員統一建倉、推送、啟用 Pages 與投遞 `directory-queue`**。

## 硬防線與獨立唯讀「評審團 2.1」驗收結果

- `node --test tools/verify.mjs`：**21/21 PASS**（含 `[de, en]` 回退、`LAW_META`／`reviewDue` 跨年度黃條、`AngG § 20`／`MRG § 29` `Date.UTC()` 邊界與月底夾緊、`offline.html` 精確白名單、`sw.js` 預快取、GoatCounter、18 語 `directory-names.json`、孤兒控件檢核）。
- `node ../webapp-kit/tools/stability-lint.mjs . --strict`：**PASS（0 error, 0 warn）**。
- `node ../webapp-kit/tools/stability-smoke.mjs at-kuendigung`：**PASS（8/8 gates）**。
- 無頭 Edge 隔離實機量測：桌機 `1280×800` `shRatio = 1.09`（Job）／`1.04`（MRG），手機 `390×844` `<header> = 44px`、水平溢位 `false`、`shRatio = 1.26`（Job）／`1.20`（MRG）／`1.64`（Letter）。
- **獨立唯讀評審團 2.1 最終評分**：**95 / 100**（第 1 輪 91 → 修復全部 3 項 P2 後第 2 輪 **95 / 100**，**零 P0 / P1**，R105 / R110 / R099 / R053 / R127 / R130 / R203 全數 Pass）。

## 18 語系一句話自然簡介草稿（`R040`）

- `en`: Calculate Austrian AngG job notice periods (6w–5m) and MRG 1-year + 3-month lease exits, and print a formal German notice letter.
- `zh-TW`: 試算奧地利 AngG 勞資解約通知期（6 週至 5 個月）與 MRG 租約 1 年鎖定及 3 個月退租日，並即時列印德文正式解約信。
- `zh-CN`: 试算奥地利 AngG 劳资解约通知期（6 周至 5 个月）与 MRG 租约 1 年锁定及 3 个月退租日，并即时打印德文正式解约信。
- `ja`: オーストリアのAngG解雇・退職予告期間（6週〜5か月）とMRG賃貸契約の1年最低期間＋3か月前解約日を計算し、ドイツ語解約通知書を印刷できます。
- `ko`: 오스트리아 AngG 근로 해지예고(6주~5개월)와 MRG 임대 1년 의무기간+3개월 퇴거일을 계산하고 독일어 해지통지서를 인쇄합니다.
- `es`: Calcula los plazos de preaviso laboral AngG (6 sem.–5 m.) y rescisión de alquiler MRG (1 año + 3 meses) en Austria con carta formal en alemán.
- `pt`: Calcule prazos de aviso prévio AngG (6 sem.–5 m.) e rescisão de aluguel MRG (1 ano + 3 meses) na Áustria e imprima a carta formal em alemão.
- `fr`: Calculez les préavis AngG (6 sem.–5 mois) et la résiliation de bail MRG (1 an + 3 mois) en Autriche avec lettre officielle en allemand.
- `de`: Berechnet österreichische Kündigungsfristen nach AngG (6W–5M) sowie MRG-Wohnungskündigungen (1J Bindung + 3M) samt druckfertigem Schreiben.
- `it`: Calcola i termini di preaviso AngG (6 sett.–5 mesi) e disdetta affitto MRG (1 anno + 3 mesi) in Austria con lettera formale in tedesco.
- `ru`: Рассчитайте сроки увольнения по AngG (6 нед.–5 мес.) и расторжения аренды MRG (1 год + 3 мес.) в Австрии с печатным письмом на немецком.
- `tr`: Avusturya'da AngG iş fesih sürelerini (6 hafta–5 ay) ve MRG kira (1 yıl + 3 ay) çıkış tarihini hesaplayıp Almanca resmi fesih mektubu yazdırın.
- `ar`: احسب مهل إنهاء العمل AngG (6 أسابيع–5 أشهر) وإخلاء إيجار MRG (سنة + 3 أشهر) في النمسا مع طباعة خطاب رسمي بالألمانية.
- `hi`: ऑस्ट्रिया के AngG नौकरी नोटिस (6 सप्ताह–5 माह) व MRG किराया (1 वर्ष + 3 माह) निकासी तिथि की गणना करें और जर्मन पत्र प्रिंट करें।
- `bn`: অস্ট্রিয়ার AngG চাকরির নোটিশ (৬ সপ্তাহ–৫ মাস) ও MRG ভাড়া (১ বছর + ৩ মাস) ছাড়ার তারিখ হিসাব করে জার্মান চিঠি প্রিন্ট করুন।
- `id`: Hitung masa pemberitahuan kerja AngG (6 mgg–5 bln) dan keluar sewa MRG (1 thn + 3 bln) di Austria beserta surat resmi berbahasa Jerman.
- `vi`: Tính thời hạn báo trước việc làm AngG (6 tuần–5 tháng) và chấm dứt thuê nhà MRG (1 năm + 3 tháng) tại Áo kèm mẫu thư tiếng Đức.
- `th`: คำนวณระยะแจ้งเลิกจ้าง AngG (6 สัปดาห์–5 เดือน) และแจ้งย้ายออกเช่าบ้าน MRG (1 ปี + 3 เดือน) ในออสเตรีย พร้อมพิมพ์จดหมายภาษาเยอรมัน

## GitHub 發布紀錄（GH 發布員）
- **發布時間**：2026-12-27T17:36:00.140Z
- **GitHub 儲存庫**：https://github.com/peterkuo/at-kuendigung（Public，分支 `main`）
- **Pages 來源**：`main` 根目錄（`/`）
- **正式網址**：https://peterkuo.github.io/at-kuendigung/
- **發布版號**：v001
- **公關佇列**：已透過 `publish-app.mjs at-kuendigung --sync --queue` 投遞至 `webApps` 待合批收錄。

## v002

勞動通知須有完整日期，通知不得早於到職。保留空白草稿，無效時撤下結果及信件並停用複製列印，租約分開判斷。
