import { defineConfig } from 'vite'

// https://vitejs.dev/config/
export default defineConfig({
  // 設定 GitHub Pages 的子路徑，必須與你的 Repository 名稱完全一致！
  // 這樣打包後的 HTML 載入 js 檔案時才不會發生 404 找不到檔案的錯誤。
  base: '/WaferFEM-Analyzer/',
})
