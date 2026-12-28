# GitHub 手動發布流程
建議名稱：Chrome-Bookmark-Workspace；預計帳號 Enas31-tech（須由維護者確認）。
1. 建立 Private Repository，先確認授權及第三方素材、資料清理、Chrome 實機驗收。
2. 上傳 repository/ **內部**的全部檔案，保留 extension/、docs/、assets/。不把外層 release/ 或私人原 ZIP 當作原始碼上傳。
3. 確認 SHA-1 預設、main 分支；建立 `v2.2.8.72` 草稿 Pre-release，附上只含 extension/ 內容（manifest.json 位於 ZIP 根目錄）的安裝 ZIP 和 SHA256SUMS.txt；不打包付款素材、私人設定或未確認權利的素材。發布說明用 RELEASE-NOTES.md。
4. 確認授權及驗收後再決定公開 Repository 與 Release。GitHub Pages 設 main/root；Private Pages 可用性依帳號方案。網站內下載與 GitHub 連結採上述預計名稱，若改名需同步修改。
5. 驗證下載、解壓、Chrome 載入、書籤及設定保留。未上架 Chrome Web Store。
