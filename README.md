# WaferFEM-Analyzer

WaferFEM-Analyzer 是一個強大且全在瀏覽器端運作的 (Pure Frontend) Wafer Map (晶圓圖) 互動式視覺分析工具。  
原先為單支龐大的 HTML 實作，現已透過模組化流程重構為 Vite + Vanilla JavaScript 的現代化專案架構。

## ✨ 核心特色與功能

1. **晶圓資料庫直接解析**：支援無痛上傳 Excel (`.xlsx`) 的 Wafer Bin Map，在前端立刻轉為視覺化矩陣，保護資料隱私不需上傳伺服器。
2. **靈活且強大的選框 (Frame) 操作**：
   - 支援滑鼠手動拖曳快速選取。
   - 支援精確輸入長寬的「鎖定尺寸拖曳框選」。
   - 高階一鍵運算：「擴展選框」自動平鋪整片晶圓，並計算各區塊的 Yield 表現。
3. **即時互動視覺化雙主控台**：
   - **Wafer 畫布視圖**：提供即時的晶圓渲染，支援使用滑鼠滾輪縮放 (Zoom) 與拖曳平移 (Pan)，並具備一鍵翻轉 (0°/90°/180°/270°) 的晶圓轉向功能。
   - **資料分析圖表視圖**：整合 Plotly 即時運算並渲染 Frame Yield (通過率) 與各別 Bin 分布的長條圖。
4. **版型 (Layout) 管理系統**：可將完美的選框陣列「儲存」並下載為獨立的 JSON 備份檔，之後隨時能「匯入」重複使用；支援一鍵輸出各區塊良率分析報表！

---

## 🚀 開發環境建置 (For Developers)

本專案使用 `Vite` 作為開發與建置工具。如果你想在自己電腦上修改原始碼或預覽：

1. 請確保你已安裝好 Node.js (LTS 版本)。
2. 在終端機進入專案目錄，並安裝相依套件：
   ```bash
   npm install
   ```
3. 啟動本機即時開發伺服器：
   ```bash
   npm run dev
   ```
   你可以開啟終端機提示的本機網址（例如 `http://localhost:5173/` 觀看成果）。

---

## 🌐 發布至 GitHub Pages (免費公開網頁)

這套系統已經內建配置了「GitHub Actions 自動部署腳本」。只要這個檔案放上 GitHub，就能零成本擁有一套網址公開的強大分析軟體！

### 操作 SOP：
1. **本地存檔與發布**：
   在你的 PowerShell 中依序輸入：
   ```bash
   git init
   git add .
   git commit -m "初始化 WaferFEM-Analyzer 模組化專案"
   ```
2. **在 GitHub 建立倉庫 (Repository)**：
   - 登入 GitHub，點擊右上角新增 Repository，名稱**必須**命名為 `WaferFEM-Analyzer` (需與 `vite.config.js` 的 base 路徑一致)。
   - **不要**勾選任何自動建立 README 或 .gitignore 的選項。
3. **將本地端程式瑪推送到雲端**：
   複製網頁上給你的最後三行指令，例如：
   ```bash
   git remote add origin https://github.com/你的帳號/WaferFEM-Analyzer.git
   git branch -M main
   git push -u origin main
   ```
4. **最後一步：開啟 Actions 權限開關！**
   上傳成功後，GitHub 會試圖幫你自動跑腳本把網站架起來。但我們必須允許它有「發布網站」的權限：
   1. 進入你 GitHub 專案頁面的 `Settings` 標籤。
   2. 在左側選單找到 `Pages`。
   3. 在 `Build and deployment` 區塊，將 `Source` 的下拉選單改為 **`GitHub Actions`**。
   *(只要一改好，你點擊上方 `Actions` 標籤，就能看見 GitHub 正在自動幫你把網站上線了。大約兩分鐘後，它就會給你最終公開的完美網址！)*
