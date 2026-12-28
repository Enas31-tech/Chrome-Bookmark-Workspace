<div align="center">

<img src="assets/banner.svg" alt="Bookmark Workspace" width="900" height="244">

# 我的書籤工作台

**把每天的網路工作，整理成自己的空間。**

`Manifest V3` · `v2.2.8.72 公開預覽版` · `繁體中文` · `Chrome`

[下載 v2.2.8.72 預覽版](https://github.com/Enas31-tech/Chrome-Bookmark-Workspace/releases/download/v2.2.8.72/Chrome-Bookmark-Workspace-v2.2.8.72.zip) · [安裝指南](INSTALL.md) · [專案網站](https://enas31-tech.github.io/Chrome-Bookmark-Workspace/)

<a href="https://enas31-tech.github.io/Chrome-Bookmark-Workspace/support/"><img src="https://img.shields.io/badge/%E8%AB%8B%E4%BD%9C%E8%80%85%E5%96%9D%E5%92%96%E5%95%A1-f59e0b?style=for-the-badge" alt="請作者喝咖啡" width="220"></a>

</div>

> [!IMPORTANT]
> v2.2.8.72 已發布為預覽版（Pre-release），舊版 v2.2.8.62 仍保留。新版修正跨分頁儲存、跨設定檔還原及不合法備份，並預設關閉外部搜尋建議與 favicon。修正 Chrome 讀回設定時因物件欄位順序不同而誤報還原失敗；原生書籤刪除完成後即顯示復原入口，並可匯出匯入前設定備份；九宮格加入本機搜尋、置頂與三欄分區排版；36 項回歸及靜態驗證、隔離 Chromium 乾淨安裝和 .71 → .72 同 ID 升級均通過；預覽版仍建議先在獨立 Chrome 設定檔測試並備份。公開版僅含三筆通用範例及原創文字徽章，不含 Google 服務圖標，尚未上架 Chrome 線上應用程式商店。

## 功能特色

| 功能 | 說明 |
| --- | --- |
| 書籤工作台 | 以自訂新分頁整理 Chrome 原生書籤 |
| 工作空間 | 分類管理與個人化配置 |
| 側邊欄拖曳 | 同層排序、跨層移動、停留展開、Esc 取消 |
| 搜尋 | 搜尋建議、Google Lens 圖片查詢入口 |
| 個人化 | 配色、字體、卡片、圖標與語言設定 |
| 備份與還原 | JSON 匯入、匯入前備份、診斷與復原機制 |
| Google 九宮格 | 32 項 Google 服務、本機搜尋、星號置頂 |

## 快速安裝

1. 先備份 Chrome 原生書籤及工作台 JSON。
2. 下載 Release ZIP 並完整解壓縮至固定資料夾。
3. 在 Chrome 網址列輸入 `chrome://extensions`，開啟開發人員模式。
4. 點選「載入未封裝項目」，選擇含 `manifest.json` 的資料夾（原始碼版為 `extension/`）。
5. 開新分頁，確認工作台正常顯示。

**注意：** 擴充功能會取代新分頁並實際修改 Chrome 原生書籤。工作台 JSON 不一定含原生書籤，請另外匯出 HTML。更新既有安裝前勿先解除安裝；詳見 [安裝指南](INSTALL.md)。

## 文件與維護

[操作手冊](USER-GUIDE.md) · [隱私政策](PRIVACY.md) · [安全說明](SECURITY.md) · [授權狀態](LICENSE-STATUS.md) · [後續規劃](ROADMAP.md) · [發布檢查](PUBLISHING.md) · [版本紀錄](CHANGELOG.md)

非 Google 或 Chrome 官方產品。
