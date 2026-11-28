頭竹苗福利社 (tzm.buyhappygo.com) — Modern Web Guidance 優化發佈包
將本資料夾內容上傳至 GitHub 儲存庫 yeafa70/tzm.family 根目錄即可自動部署。

重點包含項目：
- CNAME / 404.html / main.js：完整支援正式網域 tzm.buyhappygo.com 轉址防護，自動修復舊網域子路徑 (/tzm.family/*) 與簡短網址
- favicon.svg / favicon-48.png / apple-touch-icon.png：補齊搜尋結果頁品牌圖示與手機桌面圖示
- pics/logo/tzm0000.webp & tzm0000.png：頁首品牌圖示 WebP 最佳化（由 425 KB 降至 23 KB，減少 94.5% 傳輸量）
- style.css / *.html：導入原生 <dialog closedby="any"> 無障礙對話框、跨頁 View Transitions、Speculation Rules 預載、Lite YouTube 短影音延遲載入、搜尋語意標籤 <search> 與結構化資料 JSON-LD (@graph)
- shops.js / redeem.js / app.html / shops.json：導入 AbortSignal.timeout() 與 replaceChildren()，正規化 66 家特約店電話與 LINE 聯絡資訊（支援一鍵撥號與 GA4 轉換事件追蹤）
- robots.txt / sitemap.xml / llms.txt：更新搜尋引擎索引清單、排除原始素材目錄並新增 AI 搜尋引擎知識檔
