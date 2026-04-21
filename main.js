import './src/styles/style.css';

      const fileInput = document.getElementById("fileInput");
      const canvas = document.getElementById("waferCanvas");
      const ctx = canvas.getContext("2d");
      const waferStatsEl = document.getElementById("waferStats");
      const frameTableBody = document.querySelector("#frameTable tbody");
      const frameYieldChart = document.getElementById("frameYieldChart");
      const frameBinChart = document.getElementById("frameBinChart");
      const binLegend = document.getElementById("binLegend");
      const expandModeBtn = document.getElementById("expandMode");
      const singleModeBtn = document.getElementById("singleMode");
      const clearFramesBtn = document.getElementById("clearFrames");
      const frameHeightInput = document.getElementById("frameHeight");
      const frameWidthInput = document.getElementById("frameWidth");
      const binFocusSelect = document.getElementById("binFocus");
      const toggleChartModeBtn = document.getElementById("toggleChartMode");
      const exportReportBtn = document.getElementById("exportReport");
      const exportManualReportBtn =
        document.getElementById("exportManualReport");
      const layoutSelect = document.getElementById("layoutSelect");
      const saveLayoutBtn = document.getElementById("saveLayout");
      const exportLayoutsBtn = document.getElementById("exportLayouts");
      const importLayoutsBtn = document.getElementById("importLayouts");
      const importLayoutsFile = document.getElementById("importLayoutsFile");
      const layoutManagerSelect = document.getElementById("layoutManagerSelect");
      const deleteLayoutBtn = document.getElementById("deleteLayoutBtn");
      const rotateMapSelect = document.getElementById("rotateMap");
      const setOriginBtn = document.getElementById("setOriginBtn");
      const axisDetectionStatus = document.getElementById("axisDetectionStatus");

      let waferMatrix = [];
      let baseWaferMatrix = [];
      let isSettingOrigin = false;
      let dataOrigin = { row: 0, col: 0 };
      let maxCols = 0;
      let binColorCache = new Map();
      let frames = [];
      let selecting = false;
      let cellSize = 10;
      let viewScale = 1;
      let viewOffsetX = 0;
      let viewOffsetY = 0;
      let isDraggingFrame = false;
      let dragStart = null;
      let dragEnd = null;
      let isPanning = false;
      let panLast = null;
      let frameGridMeta = null;
      let manualFrameCounter = 0;
      const binDisplayNameMap = new Map();
      const naturalCollator = new Intl.Collator(undefined, {
        numeric: true,
        sensitivity: "base",
      });
      const defaultPassBins = ["bin1", "1"];
      const binColorPresets = new Map([
        ["bin1", "#3fba73"],
        ["1", "#3fba73"],
        ["bin2", "#2f80ed"],
        ["2", "#2f80ed"],
        ["bin3", "#f2c94c"],
        ["3", "#f2c94c"],
        ["bin4", "#e57373"],
        ["4", "#e57373"],
        ["bin5", "#ab47bc"],
        ["5", "#ab47bc"],
        ["bin6", "#ff8a65"],
        ["6", "#ff8a65"],
        ["bin7", "#26c6da"],
        ["7", "#26c6da"],
        ["bin8", "#ffb300"],
        ["8", "#ffb300"],
        ["bin9", "#8d6e63"],
        ["9", "#8d6e63"],
        ["bin10", "#d81b60"],
        ["10", "#d81b60"],
      ]);
      const selectionModes = {
        NONE: null,
        EXPAND: "expand",
        SINGLE: "single",
      };
      let activeSelectionMode = selectionModes.NONE;
      let savedLayouts = [];
      let lastExpandConfig = null;
      const chartDisplayModes = {
        HEATMAP: "heatmap",
        TABLE: "table",
      };
      let currentChartDisplayMode = chartDisplayModes.HEATMAP;

      // Plotly 專用的階梯式色階定義 (20-Bin Discrete Colorscale)
      const discretePassColorScale = [
        [0.00, "#FF3300"], [0.05, "#FF3300"], [0.05, "#FF5050"], [0.10, "#FF5050"],
        [0.10, "#FF6699"], [0.15, "#FF6699"], [0.15, "#CC66FF"], [0.20, "#CC66FF"],
        [0.20, "#FF66FF"], [0.25, "#FF66FF"], [0.25, "#FF99CC"], [0.30, "#FF99CC"],
        [0.30, "#FF99FF"], [0.35, "#FF99FF"], [0.35, "#99CC00"], [0.40, "#99CC00"],
        [0.40, "#CCFF66"], [0.45, "#CCFF66"], [0.45, "#FFFF00"], [0.50, "#FFFF00"],
        [0.50, "#FFFF99"], [0.55, "#FFFF99"], [0.55, "#0099CC"], [0.60, "#0099CC"],
        [0.60, "#00FFFF"], [0.65, "#00FFFF"], [0.65, "#99FFCC"], [0.70, "#99FFCC"],
        [0.70, "#CCECFF"], [0.75, "#CCECFF"], [0.75, "#00FFCC"], [0.80, "#00FFCC"],
        [0.80, "#66CCFF"], [0.85, "#66CCFF"], [0.85, "#66FFFF"], [0.90, "#66FFFF"],
        [0.90, "#33CC33"], [0.95, "#33CC33"], [0.95, "#00FF00"], [1.00, "#00FF00"]
      ];

      const discreteFailColorScale = [
        [0.00, "#00FF00"], [0.05, "#00FF00"], [0.05, "#33CC33"], [0.10, "#33CC33"],
        [0.10, "#66FFFF"], [0.15, "#66FFFF"], [0.15, "#66CCFF"], [0.20, "#66CCFF"],
        [0.20, "#00FFCC"], [0.25, "#00FFCC"], [0.25, "#CCECFF"], [0.30, "#CCECFF"],
        [0.30, "#99FFCC"], [0.35, "#99FFCC"], [0.35, "#00FFFF"], [0.40, "#00FFFF"],
        [0.40, "#0099CC"], [0.45, "#0099CC"], [0.45, "#FFFF99"], [0.50, "#FFFF99"],
        [0.50, "#FFFF00"], [0.55, "#FFFF00"], [0.55, "#CCFF66"], [0.60, "#CCFF66"],
        [0.60, "#99CC00"], [0.65, "#99CC00"], [0.65, "#FF99FF"], [0.70, "#FF99FF"],
        [0.70, "#FF99CC"], [0.75, "#FF99CC"], [0.75, "#FF66FF"], [0.80, "#FF66FF"],
        [0.80, "#CC66FF"], [0.85, "#CC66FF"], [0.85, "#FF6699"], [0.90, "#FF6699"],
        [0.90, "#FF5050"], [0.95, "#FF5050"], [0.95, "#FF3300"], [1.00, "#FF3300"]
      ];

      // Excel 報表專用的顏色對應邏輯
      function getHeatmapStyle(value, isForward) {
        if (value === null || value === undefined || isNaN(value)) return null;
        let index = 0;
        if (value > 95.00) index = 0;
        else if (value > 90.00) index = 1;
        else if (value > 85.00) index = 2;
        else if (value > 80.00) index = 3;
        else if (value > 75.00) index = 4;
        else if (value > 70.00) index = 5;
        else if (value > 65.00) index = 6;
        else if (value > 60.00) index = 7;
        else if (value > 55.00) index = 8;
        else if (value > 50.00) index = 9;
        else if (value > 45.00) index = 10;
        else if (value > 40.00) index = 11;
        else if (value > 35.00) index = 12;
        else if (value > 30.00) index = 13;
        else if (value > 25.00) index = 14;
        else if (value > 20.00) index = 15;
        else if (value > 15.00) index = 16;
        else if (value > 10.00) index = 17;
        else if (value > 5.00)  index = 18;
        else index = 19;

        if (!isForward) index = 19 - index;

        const scale = [
          { bg: "00FF00", fg: "000000" }, { bg: "33CC33", fg: "000000" },
          { bg: "66FFFF", fg: "000000" }, { bg: "66CCFF", fg: "000000" },
          { bg: "00FFCC", fg: "000000" }, { bg: "CCECFF", fg: "000000" },
          { bg: "99FFCC", fg: "000000" }, { bg: "00FFFF", fg: "000000" },
          { bg: "0099CC", fg: "FFFFFF" }, { bg: "FFFF99", fg: "000000" },
          { bg: "FFFF00", fg: "000000" }, { bg: "CCFF66", fg: "000000" },
          { bg: "99CC00", fg: "000000" }, { bg: "FF99FF", fg: "000000" },
          { bg: "FF99CC", fg: "000000" }, { bg: "FF66FF", fg: "000000" },
          { bg: "CC66FF", fg: "000000" }, { bg: "FF6699", fg: "000000" },
          { bg: "FF5050", fg: "000000" }, { bg: "FF3300", fg: "FFFFFF" }
        ];
        return scale[index];
      }

      const defaultPalette = Array.from({ length: 256 }).map((_, idx) => {
        const hue = (idx * 37) % 360; // scatter hues
        const saturation = 55 + ((idx * 11) % 30);
        const lightness = 45 + ((idx * 13) % 30);
        return `hsl(${hue} ${saturation}% ${lightness}%)`;
      });

      function normalizeBin(bin) {
        return (bin || "")
          .toString()
          .trim()
          .toLowerCase();
      }

      function formatBinDisplayLabel(value) {
        const raw = (value || "").toString().trim();
        if (!raw) return "";
        if (/^\d+$/.test(raw)) {
          return `Bin${raw}`;
        }
        return raw;
      }

      function registerBinLabel(value) {
        const key = normalizeBin(value);
        if (key && !binDisplayNameMap.has(key)) {
          binDisplayNameMap.set(key, formatBinDisplayLabel(value));
        }
      }

      function getDisplayLabel(key) {
        if (!key) return "-";
        return binDisplayNameMap.get(key) || formatBinDisplayLabel(key) || key;
      }

      function getColorForBin(binRaw) {
        const bin = normalizeBin(binRaw);
        if (!bin) return "#1b1f33";
        if (binColorCache.has(bin)) return binColorCache.get(bin);

        let color = binColorPresets.get(bin);
        if (!color) {
          const idx =
            [...bin]
              .map((char) => char.charCodeAt(0))
              .reduce((acc, code) => acc + code, 0) % defaultPalette.length;
          color = defaultPalette[idx];
        }
        binColorCache.set(bin, color);
        return color;
      }

      function rotateMatrix(matrix, degrees) {
        if (!matrix || !matrix.length || degrees === 0) return matrix;
        const rows = matrix.length;
        const cols = matrix[0]?.length || 0;
        if (!rows || !cols) return matrix;

        let rotated = [];
        if (degrees === 90) {
          // 顺时针90度
          rotated = Array(cols)
            .fill(null)
            .map(() => Array(rows).fill(""));
          for (let r = 0; r < rows; r++) {
            for (let c = 0; c < cols; c++) {
              rotated[c][rows - 1 - r] = matrix[r][c] || "";
            }
          }
        } else if (degrees === 180) {
          // 180度
          rotated = Array(rows)
            .fill(null)
            .map(() => Array(cols).fill(""));
          for (let r = 0; r < rows; r++) {
            for (let c = 0; c < cols; c++) {
              rotated[rows - 1 - r][cols - 1 - c] = matrix[r][c] || "";
            }
          }
        } else if (degrees === 270) {
          // 逆时针90度（或顺时针270度）
          rotated = Array(cols)
            .fill(null)
            .map(() => Array(rows).fill(""));
          for (let r = 0; r < rows; r++) {
            for (let c = 0; c < cols; c++) {
              rotated[cols - 1 - c][r] = matrix[r][c] || "";
            }
          }
        } else {
          return matrix;
        }
        return rotated;
      }

      function transformFrameCoordinates(frame, oldRows, oldCols, degrees) {
        if (degrees === 0) return frame;
        const { rowStart, colStart, rows, cols } = frame;
        let newRowStart, newColStart, newRows, newCols;

        if (degrees === 90) {
          // 顺时针90度：原 (r,c) -> 新 (c, oldRows-1-r)
          newRowStart = colStart;
          newColStart = oldRows - 1 - (rowStart + rows - 1);
          newRows = cols;
          newCols = rows;
        } else if (degrees === 180) {
          // 180度：原 (r,c) -> 新 (oldRows-1-r, oldCols-1-c)
          newRowStart = oldRows - 1 - (rowStart + rows - 1);
          newColStart = oldCols - 1 - (colStart + cols - 1);
          newRows = rows;
          newCols = cols;
        } else if (degrees === 270) {
          // 逆时针90度（顺时针270度）：原 (r,c) -> 新 (oldCols-1-c, r)
          newRowStart = oldCols - 1 - (colStart + cols - 1);
          newColStart = rowStart;
          newRows = cols;
          newCols = rows;
        } else {
          return frame;
        }

        return {
          ...frame,
          rowStart: Math.max(0, newRowStart),
          colStart: Math.max(0, newColStart),
          rows: newRows,
          cols: newCols,
        };
      }

      function normalizeMatrix(matrix) {
        binDisplayNameMap.clear();
        binColorCache.clear();
        if (!Array.isArray(matrix)) return [];
        const trimmed = matrix.map((row) =>
          Array.isArray(row)
            ? row.map((cell) => {
                const value =
                  cell !== undefined && cell !== null ? String(cell).trim() : "";
                if (value) registerBinLabel(value);
                return value;
              })
            : []
        );

        if (!trimmed.length) {
          maxCols = 0;
          return [];
        }

        const totalCols = Math.max(0, ...trimmed.map((row) => row.length));
        const padded = trimmed.map((row) => {
          const r = row.slice();
          while (r.length < totalCols) r.push("");
          return r;
        });

        const isRowEmpty = (row) => row.every((cell) => !cell);

        let startRow = 0;
        while (startRow < padded.length && isRowEmpty(padded[startRow])) {
          startRow += 1;
        }
        if (startRow === padded.length) {
          maxCols = 0;
          return [];
        }

        let endRow = padded.length - 1;
        while (endRow >= startRow && isRowEmpty(padded[endRow])) {
          endRow -= 1;
        }

        const slicedRows = padded.slice(startRow, endRow + 1);
        const effectiveCols = Math.max(0, ...slicedRows.map((row) => row.length));

        const columnHasValue = (colIdx) =>
          slicedRows.some((row) => row[colIdx] && row[colIdx].length);

        let startCol = 0;
        while (startCol < effectiveCols && !columnHasValue(startCol)) {
          startCol += 1;
        }
        if (startCol === effectiveCols) {
          maxCols = 0;
          return [];
        }

        let endCol = effectiveCols - 1;
        while (endCol >= startCol && !columnHasValue(endCol)) {
          endCol -= 1;
        }

        const width = endCol - startCol + 1;
        const result = slicedRows.map((row) => {
          const segment = row.slice(startCol, endCol + 1);
          while (segment.length < width) segment.push("");
          return segment;
        });

        maxCols = width;
        return result;
      }

      function refreshBinOptions() {
        if (!binFocusSelect) return;
        const previous = binFocusSelect.value;
        binFocusSelect.innerHTML =
          '<option value="__yield__">Yield (Pass)</option>';
        [...binDisplayNameMap.entries()]
          .sort((a, b) => naturalCollator.compare(a[1], b[1]))
          .forEach(([key, label]) => {
            const option = document.createElement("option");
            option.value = key;
            option.textContent = label;
            binFocusSelect.appendChild(option);
          });
        if (
          previous &&
          (previous === "__yield__" || binDisplayNameMap.has(previous))
        ) {
          binFocusSelect.value = previous;
        } else {
          binFocusSelect.value = "__yield__";
        }
      }

      function findAxisSequence(arr) {
        if (!arr || !arr.length) return 0;
        let maxSeq = 0;
        let currentSeq = 0;
        let prev = null;
        let diff = null;

        for (let i = 0; i < arr.length; i++) {
          const val = Number(arr[i]);
          // 檢查是否為有效數字，排除空白與文字
          if (!isNaN(val) && arr[i] !== "" && arr[i] !== null && arr[i] !== undefined) {
            if (prev !== null) {
              const currentDiff = val - prev;
              // 嚴格遞增或遞減 (+1 或 -1)
              if (Math.abs(currentDiff) === 1) {
                if (currentSeq === 0) {
                  currentSeq = 2; // 找到第一對
                  diff = currentDiff;
                } else if (currentDiff === diff) {
                  currentSeq++; // 延續相同方向
                } else {
                  currentSeq = 2; // 方向反轉 (例如 1,2,3,2,1)
                  diff = currentDiff;
                }
                maxSeq = Math.max(maxSeq, currentSeq);
              } else {
                currentSeq = 0;
                diff = null;
              }
            } else {
               currentSeq = 0; // 等待下一個數字形成數列
            }
            prev = val;
          } else {
            // 遇到文字或空白，中斷連續判定
            currentSeq = 0;
            prev = null;
            diff = null;
          }
        }
        return maxSeq;
      }

      function detectAxes(matrix) {
        let startRow = 0;
        let startCol = 0;
        const SCAN_LIMIT = 10; // 僅掃描前 10 行/列
        const SEQ_THRESHOLD = 8; // 連續 8 個數字遞增/遞減才判定為座標軸

        if (!matrix || !matrix.length) return { startRow, startCol };

        // 1. 掃描橫向 (X 軸)
        for (let r = 0; r < Math.min(matrix.length, SCAN_LIMIT); r++) {
          if (findAxisSequence(matrix[r]) >= SEQ_THRESHOLD) {
            startRow = r + 1; // 資料從軸的下一列開始
          }
        }

        // 2. 掃描直向 (Y 軸)
        const cols = matrix[0].length;
        for (let c = 0; c < Math.min(cols, SCAN_LIMIT); c++) {
          const colArr = [];
          for (let r = 0; r < matrix.length; r++) {
            colArr.push(matrix[r][c]);
          }
          if (findAxisSequence(colArr) >= SEQ_THRESHOLD) {
            startCol = c + 1; // 資料從軸的右方開始
          }
        }
        return { startRow, startCol };
      }

      function cropMatrix(matrix, startRow, startCol) {
        if (!matrix || !matrix.length) return [];
        return matrix.slice(startRow).map(row => row.slice(startCol));
      }

      function applyOriginAndRender() {
        // 根據起始點座標進行裁切，並重新正規化
        const cropped = cropMatrix(baseWaferMatrix, dataOrigin.row, dataOrigin.col);
        waferMatrix = normalizeMatrix(cropped);
        frames = [];
        frameGridMeta = null;
        manualFrameCounter = 0;
        viewScale = 1;
        viewOffsetX = 0;
        viewOffsetY = 0;
        if (rotateMapSelect) rotateMapSelect.value = "0"; // 重置旋轉
        refreshBinOptions();
        resetSelectionState();
        renderAll();
      }

      function parseExcel(file) {
        const reader = new FileReader();
        reader.onload = (e) => {
          try {
            const data = new Uint8Array(e.target.result);
            const workbook = XLSX.read(data, { type: "array" });
            const sheetName = workbook.SheetNames[0];
            const sheet = workbook.Sheets[sheetName];
            const matrix = XLSX.utils.sheet_to_json(sheet, {
              header: 1,
              raw: true,
              defval: "",
            });
            
            // 儲存無邊界空白、但包含座標軸的基礎矩陣
            baseWaferMatrix = normalizeMatrix(matrix);
            
            // 執行智慧偵測
            const detected = detectAxes(baseWaferMatrix);
            dataOrigin = { row: detected.startRow, col: detected.startCol };

            if (dataOrigin.row > 0 || dataOrigin.col > 0) {
              axisDetectionStatus.textContent = `(已自動裁切座標軸)`;
              axisDetectionStatus.style.color = "#3fba73"; // 綠色
            } else {
              axisDetectionStatus.textContent = `(未偵測到座標軸)`;
              axisDetectionStatus.style.color = "#a7b5ff";
            }
            if (setOriginBtn) setOriginBtn.style.display = "inline-block";

            applyOriginAndRender();
          } catch (err) {
            console.error(err);
            alert("無法解析 Excel 檔案，請確認內容是否為 wafer map。");
          }
        };
        reader.onerror = (err) => {
          console.error(err);
          alert("讀取 Excel 檔案失敗");
        };
        reader.readAsArrayBuffer(file);
      }

      function getPassSet() {
        return new Set(defaultPassBins);
      }

      function computeStats(matrix, area = null) {
        const passSet = getPassSet();
        let total = 0;
        let pass = 0;
        const bins = new Map();
        const rows = matrix.length;
        const cols = maxCols;

        let rStart = area ? area.rowStart : 0;
        let cStart = area ? area.colStart : 0;
        let rEnd = area ? area.rowStart + area.rows : rows;
        let cEnd = area ? area.colStart + area.cols : cols;

        rStart = Math.max(0, Math.min(rStart, rows));
        cStart = Math.max(0, Math.min(cStart, cols));
        rEnd = Math.max(0, Math.min(rEnd, rows));
        cEnd = Math.max(0, Math.min(cEnd, cols));

        for (let r = rStart; r < rEnd; r++) {
          if (!matrix[r]) continue;
          for (let c = cStart; c < cEnd; c++) {
            const bin = matrix[r][c];
            if (!bin) continue;
            total++;
            const key = normalizeBin(bin);
            bins.set(key, (bins.get(key) || 0) + 1);
            if (passSet.has(key)) pass++;
          }
        }

        const topBin =
          [...bins.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] || "-";

        return {
          total,
          pass,
          fail: total - pass,
          yield: total ? (pass / total) * 100 : null,
          bins,
          topBin,
        };
      }

      function renderWafer() {
        if (!waferMatrix.length) {
          ctx.clearRect(0, 0, canvas.width, canvas.height);
          ctx.fillStyle = "#20263a";
          ctx.fillText("請先載入 Excel 檔案", 20, 30);
          return;
        }

        const rows = waferMatrix.length;

        // 先設定一個基礎大小，之後再用 viewScale 放大/縮小
        cellSize = 16;
        canvas.width = cellSize * maxCols;
        canvas.height = cellSize * rows;
        ctx.fillStyle = "#0a0c14";
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.save();
        ctx.translate(viewOffsetX, viewOffsetY);
        ctx.scale(viewScale, viewScale);

        for (let r = 0; r < rows; r++) {
          for (let c = 0; c < maxCols; c++) {
            const bin = waferMatrix[r]?.[c];
            if (!bin) continue;
            ctx.fillStyle = getColorForBin(bin);
            ctx.fillRect(c * cellSize, r * cellSize, cellSize, cellSize);
            if (cellSize * viewScale >= 14) {
              ctx.fillStyle = "#050608";
              ctx.font = `${Math.max(8, cellSize * 0.6)}px Segoe UI, Arial`;
              ctx.textAlign = "center";
              ctx.textBaseline = "middle";
              ctx.fillText(
                bin,
                c * cellSize + cellSize / 2,
                r * cellSize + cellSize / 2
              );
            }
          }
        }

        ctx.lineWidth = 1;
        frames.forEach((frame) => drawFrameOverlay(frame, "#ffd166"));
        if (isDraggingFrame && dragStart && dragEnd) {
          let previewRs, previewCs, previewW, previewH;
          const lockSizeChecked = document.getElementById("lockFrameSize")?.checked;
          if (lockSizeChecked) {
            previewH = parseInt(document.getElementById("frameHeight").value, 10) || 1;
            previewW = parseInt(document.getElementById("frameWidth").value, 10) || 1;
            const dx = dragEnd.col - dragStart.col;
            const dy = dragEnd.row - dragStart.row;
            previewRs = Math.max(0, dy >= 0 ? dragStart.row : dragStart.row - previewH + 1);
            previewCs = Math.max(0, dx >= 0 ? dragStart.col : dragStart.col - previewW + 1);
          } else {
            previewRs = Math.min(dragStart.row, dragEnd.row);
            previewCs = Math.min(dragStart.col, dragEnd.col);
            previewH = Math.max(dragStart.row, dragEnd.row) - previewRs + 1;
            previewW = Math.max(dragStart.col, dragEnd.col) - previewCs + 1;
          }

          // 1. 動態抵銷縮放，保持視覺線寬與虛線間距恆定
          const dynamicLineWidth = 2 / viewScale;
          const dashSize = 6 / viewScale;

          ctx.lineWidth = dynamicLineWidth;
          ctx.strokeStyle = "#70e1f5";
          ctx.setLineDash([dashSize, dashSize]);
          
          // 2. 加入半透明填充，提升大面積選框時的辨識度
          ctx.fillStyle = "rgba(112, 225, 245, 0.2)";
          ctx.fillRect(
            previewCs * cellSize,
            previewRs * cellSize,
            previewW * cellSize,
            previewH * cellSize
          );

          // 3. 繪製邊框
          ctx.strokeRect(
            previewCs * cellSize,
            previewRs * cellSize,
            previewW * cellSize,
            previewH * cellSize
          );
          
          // 4. 重置虛線設定以免影響後續繪圖
          ctx.setLineDash([]);
        }
        ctx.restore();

        if (selecting) {
          ctx.strokeStyle = "#70e1f5";
          ctx.setLineDash([4, 4]);
          ctx.strokeRect(0, 0, canvas.width, canvas.height);
          ctx.setLineDash([]);
        }
      }

      function drawFrameOverlay(frame, color) {
        ctx.strokeStyle = color;
        // 動態抵銷縮放，維持實體物理線寬約 2px
        ctx.lineWidth = 2 / viewScale;
        ctx.strokeRect(
          frame.colStart * cellSize,
          frame.rowStart * cellSize,
          frame.cols * cellSize,
          frame.rows * cellSize
        );
      }

      function updateWaferStats() {
        const stats = computeStats(waferMatrix);
        waferStatsEl.innerHTML = `
          <div class="stat-card">
            <div class="stat-label">Total Die</div>
            <div class="stat-value">${stats.total}</div>
          </div>
          <div class="stat-card">
            <div class="stat-label">Pass</div>
            <div class="stat-value">${stats.pass}</div>
          </div>
          <div class="stat-card">
            <div class="stat-label">Fail</div>
            <div class="stat-value">${stats.fail}</div>
          </div>
          <div class="stat-card">
            <div class="stat-label">Yield</div>
            <div class="stat-value">${stats.yield.toFixed(2)}%</div>
          </div>
        `;
      }

      function refreshFrameTable() {
        if (!frameTableBody) return;
        frameTableBody.innerHTML = "";
        frames.forEach((frame) => {
          const row = document.createElement("tr");
          const yieldDisplay = frame.stats.yield !== null 
            ? `${frame.stats.yield.toFixed(2)}%` 
            : "";
          row.innerHTML = `
            <td>${frame.displayLabel || frame.id}</td>
            <td>r${frame.rowStart}~${frame.rowStart + frame.rows - 1},
                c${frame.colStart}~${frame.colStart + frame.cols - 1}</td>
            <td>${frame.stats.total}</td>
            <td>${yieldDisplay}</td>
            <td>${getDisplayLabel(frame.stats.topBin)}</td>
          `;
          frameTableBody.appendChild(row);
        });
      }

      function updateCharts() {
        if (!frames.length) {
          Plotly.purge(frameYieldChart);
          Plotly.purge(frameBinChart);
          return;
        }
        renderHeatmap();
        renderStackedBars();
      }

      function getFrameMetricValue(frame, metricKey) {
        if (!frame || !frame.stats.total) return null;
        if (metricKey === "__yield__") return frame.stats.yield;
        const count = frame.stats.bins.get(metricKey) || 0;
        return (count / frame.stats.total) * 100;
      }

      function renderHeatmap() {
        const metric = binFocusSelect.value || "__yield__";
        const metricLabel = metric === "__yield__" ? "Yield (Pass)" : `${getDisplayLabel(metric)} (%)`;
        const metricKey = normalizeBin(metric);
        const isForwardMetric = metric === "__yield__" || metricKey === "bin1" || metricKey === "1";
        const selectedColorscale = isForwardMetric ? discretePassColorScale : discreteFailColorScale;

        // 如果不是平鋪模式(無 Grid)，則維持 Bar Chart
        if (!frameGridMeta) {
          const labels = frames.map((f) => f.displayLabel || f.id);
          const values = frames.map((f) => getFrameMetricValue(f, metric));
          Plotly.newPlot(frameYieldChart, [{
            x: labels, y: values, type: "bar",
            marker: { color: "#6bc9ff" },
            text: values.map((v) => v !== null ? `${v.toFixed(2)}%` : ""),
            textposition: "auto",
          }], {
            title: metricLabel, margin: { t: 40, l: 50, r: 20, b: 60 },
            yaxis: { range: [0, 100] }, paper_bgcolor: "transparent",
            plot_bgcolor: "transparent", font: { color: "#e2e5ff" },
          }, { responsive: true, displaylogo: false });
          return;
        }

        const { rowLabels, colLabels, matrix } = frameGridMeta;
        const z = rowLabels.map(() => Array(colLabels.length).fill(null));
        const annotations = [];

        matrix.forEach((row, rowIdx) => {
          row.forEach((frame, colIdx) => {
            if (!frame) return;
            const value = getFrameMetricValue(frame, metric);
            z[rowIdx][colIdx] = value;
            
            if (value !== null) {
              const style = getHeatmapStyle(value, isForwardMetric);
              annotations.push({
                x: colLabels[colIdx],
                y: rowLabels[rowIdx],
                text: `${value.toFixed(2)}%`,
                font: { 
                  color: style ? `#${style.fg}` : "#ffffff", 
                  size: 10,
                  family: "Arial, sans-serif"
                },
                showarrow: false,
              });
            }
          });
        });

        const data = [{
          x: colLabels,
          y: rowLabels,
          z: z,
          type: "heatmap",
          zmin: 0,
          zmax: 100,
          colorscale: selectedColorscale,
          showscale: true,
          xgap: 1, ygap: 1, 
          hovertemplate: "Col:%{x}<br>Row:%{y}<br>Value:%{z:.2f}%<extra></extra>",
        }];

        const layout = {
          title: {
            text: `${metricLabel} (熱力數據圖)`,
            y: 0.98, // 將主標題精確定位在最頂部，避免與 X 軸重疊
            x: 0.5,
            xanchor: 'center',
            yanchor: 'top'
          },
          annotations: annotations,
          margin: { t: 110, l: 50, r: 20, b: 60 }, // 增加頂部邊距留出更多空間給 Col Axis
          yaxis: { autorange: "reversed", title: "Row Axis" },
          xaxis: { title: "Col Axis", side: "top" }, 
          paper_bgcolor: "transparent",
          plot_bgcolor: "transparent",
          font: { color: "#e2e5ff" },
        };

        Plotly.newPlot(frameYieldChart, data, layout, { responsive: true, displaylogo: false });
      }

      function renderValueTable(metric, metricLabel) {
        if (!frames.length) {
          Plotly.purge(frameYieldChart);
          return;
        }
        let header = [];
        const rows = [];
        if (frameGridMeta) {
          const { rowLabels, colLabels, matrix } = frameGridMeta;
          header = ["Frame-axis", ...colLabels];
          rowLabels.forEach((rowLabel, rowIdx) => {
            const row = [rowLabel];
            colLabels.forEach((_colLabel, colIdx) => {
              const frame = matrix[rowIdx]?.[colIdx];
              const value = frame ? getFrameMetricValue(frame, metric) : null;
              row.push(value !== null ? `${value.toFixed(2)}%` : "");
            });
            rows.push(row);
          });
        } else {
          header = ["Frame", metricLabel];
          frames.forEach((frame) => {
            const value = getFrameMetricValue(frame, metric);
            rows.push([
              frame.displayLabel || frame.id,
              value !== null ? `${value.toFixed(2)}%` : "",
            ]);
          });
        }
        const columns = header.map((_, colIdx) => rows.map((row) => row[colIdx]));
        Plotly.newPlot(
          frameYieldChart,
          [
            {
              type: "table",
              header: {
                values: header,
                align: "center",
                fill: { color: "#1b3a74" },
                font: { color: "#ffffff", size: 12 },
              },
              cells: {
                values: columns,
                align: "center",
                fill: { color: "#22478d" },
                font: { color: "#f8fbff", size: 10 },
                height: 22,
                line: { color: "#3f64b6", width: 1 },
              },
            },
          ],
          {
            title: `${metricLabel} - 數據檢視`,
            margin: { t: 40, l: 10, r: 10, b: 20 },
            paper_bgcolor: "#1b3a74",
            plot_bgcolor: "#1b3a74",
            font: { color: "#f8fbff" },
          },
          { responsive: true, displaylogo: false }
        );
      }

      function renderStackedBars() {
        const labels = frames.map((f) => f.displayLabel || f.id);
        const binSet = new Set();
        frames.forEach((frame) => {
          frame.stats.bins.forEach((_count, bin) => binSet.add(bin));
        });
        const binLabels = [...binSet];
        if (!binLabels.length) {
          Plotly.purge(frameBinChart);
          return;
        }

        const data = binLabels.map((bin) => ({
          x: labels,
          y: frames.map((frame) => frame.stats.bins.get(bin) || 0),
          name: getDisplayLabel(bin),
          type: "bar",
        }));

        Plotly.newPlot(
          frameBinChart,
          data,
          {
            title: "Frame Bin Distribution",
            barmode: "stack",
            margin: { t: 40, l: 50, r: 20, b: 60 },
            paper_bgcolor: "transparent",
            plot_bgcolor: "transparent",
            font: { color: "#e2e5ff" },
          },
          { responsive: true, displaylogo: false }
        );
      }

      function buildFramesFromAnchor(rowStart, colStart, height, width) {
        const rows = waferMatrix.length;
        const cols = maxCols;
        if (!rows || !cols) return;
        frames = [];
        frameGridMeta = null;
        manualFrameCounter = 0;

        const rowBlocks = buildAxisBlocks(rowStart, height, rows);
        const colBlocks = buildAxisBlocks(colStart, width, cols);
        const rowLabels = rowBlocks.map((_, idx) => (idx + 1).toString());
        const colLabels = colBlocks.map((_, idx) => indexToLetters(idx));
        const matrix = rowBlocks.map(() => Array(colBlocks.length).fill(null));

        rowBlocks.forEach((rowBlock, rowIdx) => {
          colBlocks.forEach((colBlock, colIdx) => {
            const label = `${colLabels[colIdx]}${rowLabels[rowIdx]}`;
            const frame = createFrame({
              rowStart: rowBlock.start,
              colStart: colBlock.start,
              rows: rowBlock.size,
              cols: colBlock.size,
              rowIndex: rowIdx,
              colIndex: colIdx,
              label,
            });
            frames.push(frame);
            matrix[rowIdx][colIdx] = frame;
          });
        });

        frameGridMeta = { rowLabels, colLabels, matrix };
        lastExpandConfig = {
          rowStart,
          colStart,
          height,
          width,
          rows,
          cols,
        };
      }

      function buildAxisBlocks(anchorStart, blockSize, totalSize) {
        const size = Math.max(1, blockSize);
        const blocks = [];
        const anchorHeight = Math.min(size, totalSize - anchorStart);
        blocks.push({ start: anchorStart, size: anchorHeight });

        let top = anchorStart;
        while (top > 0) {
          const nextStart = Math.max(0, top - size);
          const blockHeight = Math.max(1, top - nextStart);
          blocks.unshift({ start: nextStart, size: blockHeight });
          top = nextStart;
        }

        let bottom = anchorStart + size;
        while (bottom < totalSize) {
          const blockHeight = Math.min(size, totalSize - bottom);
          blocks.push({ start: bottom, size: blockHeight });
          bottom += size;
        }

        return blocks;
      }

      function createFrame({
        rowStart,
        colStart,
        rows,
        cols,
        rowIndex = null,
        colIndex = null,
        label = null,
        mode = selectionModes.EXPAND,
      }) {
        const frame = {
          rowStart,
          colStart,
          rows,
          cols,
          rowIndex,
          colIndex,
          sourceMode: mode,
        };
        frame.stats = computeStats(waferMatrix, frame);
        frame.id = label || `F${frames.length + 1}`;
        frame.displayLabel = frame.id;
        return frame;
      }

      function indexToLetters(index) {
        let result = "";
        let current = index;
        do {
          result = String.fromCharCode(65 + (current % 26)) + result;
          current = Math.floor(current / 26) - 1;
        } while (current >= 0);
        return result;
      }

      const excelFont = { name: "Arial Unicode MS", sz: 12 };
      const thinBlackBorder = { style: "thin", color: { rgb: "000000" } };
      const thickBlueBorder = { style: "medium", color: { rgb: "2563EB" } };

      function getSortedBinEntries() {
        return [...binDisplayNameMap.entries()]
          .map(([key, label]) => ({ key, label }))
          .sort((a, b) => naturalCollator.compare(a.label, b.label));
      }

      function ensureSheetCell(ws, r, c) {
        const ref = XLSX.utils.encode_cell({ r, c });
        if (!ws[ref]) ws[ref] = { t: "s", v: "" };
        return ws[ref];
      }

      function applyFontAlignment(cell, { bold = false } = {}) {
        cell.s = cell.s || {};
        cell.s.font = { ...(cell.s.font || {}), ...excelFont, bold };
        cell.s.alignment = {
          ...(cell.s.alignment || {}),
          horizontal: "center",
          vertical: "center",
          wrapText: true,
        };
      }

      function mergeBorders(existing = {}, patch = {}) {
        return { ...existing, ...patch };
      }

      function applyBorder(cell, patch) {
        if (!patch) return;
        cell.s = cell.s || {};
        cell.s.border = mergeBorders(cell.s.border || {}, patch);
      }

      function buildFrameBorderMap(frameList) {
        const borderMap = new Map();
        frameList.forEach((frame) => {
          const top = frame.rowStart;
          const bottom = frame.rowStart + frame.rows - 1;
          const left = frame.colStart;
          const right = frame.colStart + frame.cols - 1;
          for (let r = top; r <= bottom; r++) {
            for (let c = left; c <= right; c++) {
              const key = `${r}:${c}`;
              const existing = borderMap.get(key) || {};
              if (r === top) existing.top = thickBlueBorder;
              if (r === bottom) existing.bottom = thickBlueBorder;
              if (c === left) existing.left = thickBlueBorder;
              if (c === right) existing.right = thickBlueBorder;
              borderMap.set(key, existing);
            }
          }
        });
        return borderMap;
      }

      function buildWaferMapSheet() {
        const headerRow = [
          "Row/Col",
          ...Array.from({ length: maxCols }, (_, idx) => indexToLetters(idx)),
        ];
        const sheetData = [headerRow];
        waferMatrix.forEach((row, rowIdx) => {
          sheetData.push([rowIdx.toString(), ...row]);
        });
        const ws = XLSX.utils.aoa_to_sheet(sheetData);
        ws["!cols"] = Array(headerRow.length).fill({ wch: 6 });

        const frameBorderMap = buildFrameBorderMap(frames);
        const range = XLSX.utils.decode_range(ws["!ref"]);
        for (let r = range.s.r; r <= range.e.r; r++) {
          for (let c = range.s.c; c <= range.e.c; c++) {
            const cell = ensureSheetCell(ws, r, c);
            const isHeader = r === 0 || c === 0;
            applyFontAlignment(cell, { bold: isHeader });
            if (r > 0 && c > 0) {
              const waferRow = r - 1;
              const waferCol = c - 1;
              const value = waferMatrix[waferRow]?.[waferCol] || "";
              cell.v = value;
              if (value) {
                applyBorder(cell, {
                  top: thinBlackBorder,
                  bottom: thinBlackBorder,
                  left: thinBlackBorder,
                  right: thinBlackBorder,
                });
              }
              const frameBorder = frameBorderMap.get(`${waferRow}:${waferCol}`);
              if (frameBorder) {
                applyBorder(cell, frameBorder);
              }
            }
          }
        }
        return ws;
      }

      function buildBinSheet(sortedBins) {
        const sheetData = [];
        const titleRows = new Set();
        const headerRows = new Set();
        const cellDataMap = new Map();
        if (!sortedBins.length) {
          sheetData.push(["(無 bin 資料)"]);
        } else {
          const { rowLabels, colLabels, matrix } = frameGridMeta;
          let rowCursor = 0;
          sortedBins.forEach(({ key, label }, idx) => {
            const isForward = key === "bin1" || key === "1";
            sheetData.push([`${label}(%)`]);
            titleRows.add(rowCursor);
            rowCursor++;

            sheetData.push(["Frame-axis", ...colLabels]);
            headerRows.add(rowCursor);
            rowCursor++;

            rowLabels.forEach((rowLabel, rowIdx) => {
              const row = [rowLabel];
              const currentRowIdx = rowCursor;
              colLabels.forEach((_colLabel, colIdx) => {
                const frame = matrix[rowIdx]?.[colIdx];
                const value = frame ? getFrameMetricValue(frame, key) : null;
                if (value !== null) {
                  row.push(value / 100);
                  cellDataMap.set(`${currentRowIdx}:${colIdx + 1}`, { value, isForward });
                } else {
                  row.push("");
                }
              });
              sheetData.push(row);
              rowCursor++;
            });

            if (idx < sortedBins.length - 1) {
              sheetData.push([]);
              rowCursor++;
            }
          });
        }

        const ws = XLSX.utils.aoa_to_sheet(sheetData);
        const range = XLSX.utils.decode_range(ws["!ref"]);
        ws["!cols"] = Array(range.e.c - range.s.c + 1).fill({ wch: 8 });

        for (let r = range.s.r; r <= range.e.r; r++) {
          for (let c = range.s.c; c <= range.e.c; c++) {
            const cell = ws[XLSX.utils.encode_cell({ r, c })];
            if (!cell) continue;
            const isTitle = titleRows.has(r);
            const isHeader = headerRows.has(r);
            applyFontAlignment(cell, { bold: isTitle || isHeader });
            const cellData = cellDataMap.get(`${r}:${c}`);
            if (cellData) {
              applyBorder(cell, {
                top: thinBlackBorder,
                bottom: thinBlackBorder,
                left: thinBlackBorder,
                right: thinBlackBorder,
              });
              cell.z = "0.00%";
              const style = getHeatmapStyle(cellData.value, cellData.isForward);
              if (style) {
                cell.s.fill = { fgColor: { rgb: style.bg } };
                cell.s.font = { ...(cell.s.font || {}), color: { rgb: style.fg } };
              }
            }
          }
        }

        return ws;
      }

      function buildFrameDataSheet(sortedBins) {
        const sheetData = [];
        const valueCellSet = new Set();
        const percentCellSet = new Set();
        const header = [
          "ID",
          "範圍 (row,col)",
          ...sortedBins.map((bin) => `${bin.label}(%)`),
        ];
        sheetData.push(header);
        frames.forEach((frame, rowIdx) => {
          const frameLabel = frame.displayLabel || frame.id;
          const rangeLabel = `r${frame.rowStart}~${
            frame.rowStart + frame.rows - 1
          }, c${frame.colStart}~${frame.colStart + frame.cols - 1}`;
          const row = [frameLabel, rangeLabel];
          sortedBins.forEach((bin, binIdx) => {
            const value = getFrameMetricValue(frame, bin.key);
            if (value !== null) {
              row.push(value / 100);
              const coord = `${rowIdx + 1}:${binIdx + 2}`;
              valueCellSet.add(coord);
              percentCellSet.add(coord);
            } else {
              row.push("");
            }
          });
          sheetData.push(row);
        });

        const ws = XLSX.utils.aoa_to_sheet(sheetData);
        const range = XLSX.utils.decode_range(ws["!ref"]);
        ws["!cols"] = header.map((_, idx) => ({
          wch: idx < 2 ? 18 : 10,
        }));

        for (let r = range.s.r; r <= range.e.r; r++) {
          for (let c = range.s.c; c <= range.e.c; c++) {
            const cell = ensureSheetCell(ws, r, c);
            const isHeader = r === 0;
            applyFontAlignment(cell, { bold: isHeader });
            if (isHeader || valueCellSet.has(`${r}:${c}`)) {
              applyBorder(cell, {
                top: thinBlackBorder,
                bottom: thinBlackBorder,
                left: thinBlackBorder,
                right: thinBlackBorder,
              });
            }
            if (percentCellSet.has(`${r}:${c}`)) {
              cell.z = "0.00%";
            }
          }
        }
        return ws;
      }

      function buildManualFrameSheet(sortedBins) {
        const manualFrames = frames.filter(
          (frame) => frame.sourceMode === selectionModes.SINGLE
        );
        if (!manualFrames.length) return null;

        const header = [
          "ID",
          "範圍 (row,col)",
          "Total Die",
          "Pass",
          "Fail",
          "Yield",
          "Top Bin",
          ...sortedBins.map((bin) => `${bin.label}(%)`),
        ];
        const sheetData = [header];

        const percentCellSet = new Set();

        manualFrames.forEach((frame, rowIdx) => {
          const rangeLabel = `r${frame.rowStart}~${
            frame.rowStart + frame.rows - 1
          }, c${frame.colStart}~${frame.colStart + frame.cols - 1}`;
          const stats = frame.stats;
          const row = [
            frame.displayLabel || frame.id,
            rangeLabel,
            stats.total,
            stats.pass,
            stats.fail,
            stats.yield !== null ? stats.yield / 100 : "",
            getDisplayLabel(stats.topBin),
          ];
          if (stats.yield !== null) {
            percentCellSet.add(`${rowIdx + 1}:5`);
          }
          sortedBins.forEach((bin, binIdx) => {
            const value = getFrameMetricValue(frame, bin.key);
            if (value !== null) {
              row.push(value / 100);
              percentCellSet.add(`${rowIdx + 1}:${binIdx + 7}`);
            } else {
              row.push("");
            }
          });
          sheetData.push(row);
        });

        const ws = XLSX.utils.aoa_to_sheet(sheetData);
        ws["!cols"] = header.map((_, idx) => ({
          wch: idx < 2 ? 18 : 10,
        }));

        const range = XLSX.utils.decode_range(ws["!ref"]);
        for (let r = range.s.r; r <= range.e.r; r++) {
          for (let c = range.s.c; c <= range.e.c; c++) {
            const cell = ensureSheetCell(ws, r, c);
            const isHeader = r === 0;
            applyFontAlignment(cell, { bold: isHeader });
            if (isHeader || cell.v !== "") {
              applyBorder(cell, {
                top: thinBlackBorder,
                bottom: thinBlackBorder,
                left: thinBlackBorder,
                right: thinBlackBorder,
              });
            }
            if (percentCellSet.has(`${r}:${c}`)) {
              cell.z = "0.00%";
            }
          }
        }
        return ws;
      }

      const LAYOUT_STORAGE_KEY = "wafer_expand_layouts_v1";

      function loadSavedLayouts() {
        try {
          const raw = window.localStorage.getItem(LAYOUT_STORAGE_KEY);
          if (!raw) {
            savedLayouts = [];
          } else {
            const parsed = JSON.parse(raw);
            if (Array.isArray(parsed)) savedLayouts = parsed;
          }
        } catch (err) {
          console.warn("載入版型失敗", err);
          savedLayouts = [];
        }
        refreshLayoutSelect();
        refreshLayoutManager();
      }

      function persistLayouts() {
        try {
          window.localStorage.setItem(
            LAYOUT_STORAGE_KEY,
            JSON.stringify(savedLayouts)
          );
        } catch (err) {
          console.warn("儲存版型失敗", err);
        }
      }

      function refreshLayoutSelect() {
        if (!layoutSelect) return;
        layoutSelect.innerHTML = "";
        if (!savedLayouts.length) {
          const opt = document.createElement("option");
          opt.value = "";
          opt.textContent = "（目前尚未儲存）";
          layoutSelect.appendChild(opt);
          return;
        }
        const placeholder = document.createElement("option");
        placeholder.value = "";
        placeholder.textContent = "請選擇擴展版型...";
        layoutSelect.appendChild(placeholder);

        savedLayouts
          .slice()
          .sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true }))
          .forEach((layout) => {
            const opt = document.createElement("option");
            opt.value = layout.id;
            opt.textContent = layout.name;
            layoutSelect.appendChild(opt);
          });
      }

      function refreshLayoutManager() {
        const managerSelect = document.getElementById("layoutManagerSelect");
        const detailEl = document.getElementById("layoutManagerDetail");
        if (!managerSelect) return;

        managerSelect.innerHTML = "";
        if (!savedLayouts.length) {
          const opt = document.createElement("option");
          opt.value = "";
          opt.textContent = "（目前尚未儲存）";
          managerSelect.appendChild(opt);
          if (detailEl) detailEl.style.display = "none";
          return;
        }

        const placeholder = document.createElement("option");
        placeholder.value = "";
        placeholder.textContent = "請選擇要管理的版型...";
        managerSelect.appendChild(placeholder);

        savedLayouts
          .slice()
          .sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true }))
          .forEach((layout) => {
            const opt = document.createElement("option");
            opt.value = layout.id;
            opt.textContent = layout.name;
            managerSelect.appendChild(opt);
          });

        // 如果當前有選中的版型，更新詳細資訊
        if (managerSelect.value) {
          updateLayoutManagerDetail(managerSelect.value);
        } else if (detailEl) {
          detailEl.style.display = "none";
        }
      }

      function updateLayoutManagerDetail(layoutId) {
        const detailEl = document.getElementById("layoutManagerDetail");
        const nameEl = document.getElementById("layoutManagerName");
        const infoEl = document.getElementById("layoutManagerInfo");
        if (!detailEl || !nameEl || !infoEl) return;

        const layout = savedLayouts.find((l) => l.id === layoutId);
        if (!layout) {
          detailEl.style.display = "none";
          return;
        }

        nameEl.textContent = layout.name;
        infoEl.textContent = `起始位置: r${layout.rowStart}, c${layout.colStart} | 尺寸: ${layout.height}×${layout.width} | Wafer: ${layout.rows}×${layout.cols}`;
        detailEl.style.display = "block";
      }

      function applyLayout(layout) {
        if (!layout) return;
        if (!waferMatrix.length) {
          alert("請先載入 Excel 檔案，再套用版型");
          return;
        }
        const rows = waferMatrix.length;
        const cols = maxCols;
        if (rows !== layout.rows || cols !== layout.cols) {
          if (
            !confirm(
              "目前 wafer 尺寸與版型儲存時不同，仍要嘗試套用嗎？（可能會超出範圍）"
            )
          ) {
            return;
          }
        }
        buildFramesFromAnchor(
          layout.rowStart,
          layout.colStart,
          layout.height,
          layout.width
        );
        frameHeightInput.value = layout.height;
        frameWidthInput.value = layout.width;
        activeSelectionMode = selectionModes.EXPAND;
        selecting = false;
        updateSelectionButtons();
        renderAll();
      }

      function exportReport() {
        if (!frames.length) {
          alert("請先建立 frame");
          return;
        }
        if (!frameGridMeta) {
          alert("請使用平鋪模式建立 frame 後再匯出報表");
          return;
        }
        const workbook = XLSX.utils.book_new();
        const sortedBins = getSortedBinEntries();

        const waferSheet = buildWaferMapSheet();
        XLSX.utils.book_append_sheet(
          workbook,
          waferSheet,
          getUniqueSheetName(workbook, "Wafer Map")
        );

        const binSheet = buildBinSheet(sortedBins);
        XLSX.utils.book_append_sheet(
          workbook,
          binSheet,
          getUniqueSheetName(workbook, "Bin Sheet")
        );

        const frameSheet = buildFrameDataSheet(sortedBins);
        XLSX.utils.book_append_sheet(
          workbook,
          frameSheet,
          getUniqueSheetName(workbook, "Frame Data")
        );

        const manualSheet = buildManualFrameSheet(sortedBins);
        if (manualSheet) {
          XLSX.utils.book_append_sheet(
            workbook,
            manualSheet,
            getUniqueSheetName(workbook, "Manual Frames")
          );
        }

        const fileName = `wafer-frame-report-${new Date()
          .toISOString()
          .replace(/[:T]/g, "-")
          .slice(0, 19)}.xlsx`;
        XLSX.writeFile(workbook, fileName);
      }

      function exportManualReport() {
        const sortedBins = getSortedBinEntries();
        const manualSheet = buildManualFrameSheet(sortedBins);
        if (!manualSheet) {
          alert("尚未建立任何逐一選框 frame");
          return;
        }
        const workbook = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(
          workbook,
          manualSheet,
          getUniqueSheetName(workbook, "Manual Frames")
        );
        const fileName = `wafer-manual-frames-${new Date()
          .toISOString()
          .replace(/[:T]/g, "-")
          .slice(0, 19)}.xlsx`;
        XLSX.writeFile(workbook, fileName);
      }

      async function exportLayouts() {
        if (!savedLayouts.length) {
          alert("目前沒有任何擴展選框版型可匯出");
          return;
        }
        const payload = {
          version: 1,
          layouts: savedLayouts,
        };
        const blob = new Blob([JSON.stringify(payload, null, 2)], {
          type: "application/json",
        });
        const defaultFileName = `wafer-expand-layouts-${new Date()
          .toISOString()
          .replace(/[:T]/g, "-")
          .slice(0, 19)}.json`;

        // 嘗試使用 File System Access API（Chrome/Edge 支援）
        if (window.showSaveFilePicker) {
          try {
            const fileHandle = await window.showSaveFilePicker({
              suggestedName: defaultFileName,
              types: [
                {
                  description: "JSON 檔案",
                  accept: { "application/json": [".json"] },
                },
              ],
            });
            const writable = await fileHandle.createWritable();
            await writable.write(blob);
            await writable.close();
            alert("版型已成功匯出");
            return;
          } catch (err) {
            if (err.name !== "AbortError") {
              console.warn("File System Access API 失敗，改用下載方式", err);
            } else {
              return; // 用戶取消
            }
          }
        }

        // 降級方案：使用下載連結
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = defaultFileName;
        document.body.appendChild(a);
        a.click();
        a.remove();
        URL.revokeObjectURL(url);
      }

      function handleImportLayoutsFile(event) {
        const file = event.target.files[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = (e) => {
          try {
            const text = e.target.result;
            const data = JSON.parse(text);
            const imported = Array.isArray(data.layouts)
              ? data.layouts
              : Array.isArray(data)
              ? data
              : [];
            if (!imported.length) {
              alert("匯入檔案中沒有可用的版型資料");
              return;
            }
            let importedCount = 0;
            imported.forEach((layout) => {
              if (
                layout &&
                typeof layout.rowStart === "number" &&
                typeof layout.colStart === "number"
              ) {
                const id =
                  layout.id ||
                  `L${Date.now().toString(36)}-${Math.random()
                    .toString(36)
                    .slice(2, 8)}`;
                // 檢查是否已存在相同ID，避免覆蓋
                const exists = savedLayouts.some((l) => l.id === id);
                if (exists) {
                  return; // 跳過已存在的版型
                }
                const name =
                  layout.name ||
                  `匯入版型 r${layout.rowStart},c${layout.colStart}`;
                savedLayouts.push({
                  id,
                  name,
                  rowStart: layout.rowStart,
                  colStart: layout.colStart,
                  height: layout.height,
                  width: layout.width,
                  rows: layout.rows,
                  cols: layout.cols,
                });
                importedCount++;
              }
            });
            persistLayouts();
            refreshLayoutSelect();
            refreshLayoutManager();
            alert(`版型匯入完成，共匯入 ${importedCount} 個版型`);
          } catch (err) {
            console.error(err);
            alert("無法解析匯入檔案，請確認格式是否正確");
          } finally {
            event.target.value = "";
          }
        };
        reader.readAsText(file, "utf-8");
      }

      function sanitizeSheetName(name) {
        const cleaned = name.replace(/[\\/*?\[\]]/g, "_").trim();
        if (!cleaned) return "Sheet";
        return cleaned.slice(0, 31);
      }

      function getUniqueSheetName(workbook, baseName) {
        const sanitized = sanitizeSheetName(baseName);
        if (!workbook.SheetNames.includes(sanitized)) return sanitized;
        let idx = 1;
        while (idx < 500) {
          const candidate = sanitizeSheetName(`${sanitized}_${idx}`);
          if (!workbook.SheetNames.includes(candidate)) return candidate;
          idx += 1;
        }
        return sanitized.slice(0, 31);
      }

      function updateLegend() {
        const legendBins = new Map();
        waferMatrix.forEach((row) =>
          row.forEach((bin) => {
            if (!bin) return;
            const key = normalizeBin(bin);
            if (!legendBins.has(key)) {
              legendBins.set(key, getDisplayLabel(key));
            }
          })
        );
        binLegend.innerHTML = "";
        [...legendBins.entries()]
          .sort((a, b) => naturalCollator.compare(a[1], b[1]))
          .forEach(([bin, label]) => {
            const item = document.createElement("div");
            item.className = "legend-item";
            item.innerHTML = `
            <span class="color-box" style="background:${getColorForBin(
              bin
            )}"></span>
            <span>${label}</span>
          `;
            binLegend.appendChild(item);
          });
      }

      function renderAll() {
        renderWafer();
        updateWaferStats();
        refreshFrameTable();
        updateCharts();
        updateLegend();
      }

      function getClickPosition(event) {
        const rect = canvas.getBoundingClientRect();
        const scaleX = canvas.width / rect.width;
        const scaleY = canvas.height / rect.height;
        const x = (event.clientX - rect.left) * scaleX;
        const y = (event.clientY - rect.top) * scaleY;
        const worldX = (x - viewOffsetX) / viewScale;
        const worldY = (y - viewOffsetY) / viewScale;
        return {
          row: Math.floor(worldY / cellSize),
          col: Math.floor(worldX / cellSize),
        };
      }

      function onCanvasMouseDown(event) {
        if (!waferMatrix.length || event.button !== 0) return;
        
        // 手動設定資料起始點模式
        if (isSettingOrigin) {
          const pos = getClickPosition(event);
          dataOrigin = { row: pos.row, col: pos.col };
          
          isSettingOrigin = false;
          setOriginBtn.textContent = "🎯 設定資料起始點";
          setOriginBtn.classList.remove("active");
          axisDetectionStatus.textContent = `(已套用手動起始點: r${pos.row}, c${pos.col})`;
          axisDetectionStatus.style.color = "#3fba73";
          canvas.style.cursor = "default";
          
          applyOriginAndRender();
          return;
        }

        if (selecting) {
          isDraggingFrame = true;
          dragStart = getClickPosition(event);
          dragEnd = { ...dragStart };
        } else {
          isPanning = true;
          panLast = { x: event.clientX, y: event.clientY };
        }
        renderWafer();
      }

      function onCanvasMouseMove(event) {
        if (isDraggingFrame) {
          dragEnd = getClickPosition(event);
          renderWafer();
        } else if (isPanning) {
          const rect = canvas.getBoundingClientRect();
          const scaleX = canvas.width / rect.width;
          const scaleY = canvas.height / rect.height;
          const dx = (event.clientX - panLast.x) * scaleX;
          const dy = (event.clientY - panLast.y) * scaleY;
          viewOffsetX += dx;
          viewOffsetY += dy;
          panLast = { x: event.clientX, y: event.clientY };
          renderWafer();
        }
      }

      function onCanvasMouseUp(event) {
        if (isDraggingFrame) {
          isDraggingFrame = false;
          const endPos = getClickPosition(event);
          dragEnd = endPos;

          const rows = waferMatrix.length;
          const cols = maxCols;
          
          let finalH = 0, finalW = 0, finalRs = 0, finalCs = 0;
          const lockSizeChecked = document.getElementById("lockFrameSize")?.checked;

          if (lockSizeChecked) {
            finalH = parseInt(frameHeightInput.value, 10) || 1;
            finalW = parseInt(frameWidthInput.value, 10) || 1;
            const dx = dragEnd.col - dragStart.col;
            const dy = dragEnd.row - dragStart.row;
            finalRs = dy >= 0 ? dragStart.row : dragStart.row - finalH + 1;
            finalCs = dx >= 0 ? dragStart.col : dragStart.col - finalW + 1;
            finalRs = Math.max(0, finalRs);
            finalCs = Math.max(0, finalCs);
          } else {
            finalRs = Math.max(0, Math.min(rows - 1, Math.min(dragStart.row, dragEnd.row)));
            finalCs = Math.max(0, Math.min(cols - 1, Math.min(dragStart.col, dragEnd.col)));
            const re = Math.max(0, Math.min(rows - 1, Math.max(dragStart.row, dragEnd.row)));
            const ce = Math.max(0, Math.min(cols - 1, Math.max(dragStart.col, dragEnd.col)));
            finalH = re - finalRs + 1;
            finalW = ce - finalCs + 1;
            
            frameHeightInput.value = finalH;
            frameWidthInput.value = finalW;
          }

          if (finalH > 0 && finalW > 0) {
            if (activeSelectionMode === selectionModes.SINGLE) {
              manualFrameCounter += 1;
              const frame = createFrame({
                rowStart: finalRs,
                colStart: finalCs,
                rows: finalH,
                cols: finalW,
                label: `F${manualFrameCounter}`,
                mode: selectionModes.SINGLE,
              });
              frames.push(frame);
              frameGridMeta = null;
            } else {
              buildFramesFromAnchor(finalRs, finalCs, finalH, finalW);
            }
          }

          if (activeSelectionMode !== selectionModes.SINGLE) {
            selecting = false;
            activeSelectionMode = selectionModes.NONE;
          }
          updateSelectionButtons();
          dragStart = null;
          dragEnd = null;
          renderAll();
        }

        if (isPanning) {
          isPanning = false;
          panLast = null;
        }
      }

      function onCanvasWheel(event) {
        if (!waferMatrix.length) return;
        event.preventDefault();
        const rect = canvas.getBoundingClientRect();
        const x = event.clientX - rect.left;
        const y = event.clientY - rect.top;
        const canvasX = (x * canvas.width) / rect.width;
        const canvasY = (y * canvas.height) / rect.height;

        const zoomFactor = event.deltaY < 0 ? 1.1 : 0.9;
        const newScale = Math.min(10, Math.max(0.4, viewScale * zoomFactor));

        const worldX = (canvasX - viewOffsetX) / viewScale;
        const worldY = (canvasY - viewOffsetY) / viewScale;

        viewScale = newScale;
        viewOffsetX = canvasX - worldX * viewScale;
        viewOffsetY = canvasY - worldY * viewScale;

        renderWafer();
      }

      function fitCanvasToView() {
        if (!waferMatrix.length) return;
        viewScale = 1;
        viewOffsetX = 0;
        viewOffsetY = 0;
        renderWafer();
      }

      function updateSelectionButtons() {
        if (expandModeBtn)
          expandModeBtn.classList.toggle(
            "active",
            activeSelectionMode === selectionModes.EXPAND
          );
        if (singleModeBtn)
          singleModeBtn.classList.toggle(
            "active",
            activeSelectionMode === selectionModes.SINGLE
          );
      }

      function resetSelectionState() {
        selecting = false;
        activeSelectionMode = selectionModes.NONE;
        updateSelectionButtons();
      }

      function toggleSelectionMode(mode) {
        if (!waferMatrix.length) {
          alert("請先載入 Excel 檔案後再選擇模式");
          return;
        }
        if (activeSelectionMode === mode) {
          resetSelectionState();
        } else {
          activeSelectionMode = mode;
          selecting = true;
          updateSelectionButtons();
          renderWafer();
        }
      }


      fileInput.addEventListener("change", (e) => {
        const file = e.target.files[0];
        if (!file) return;
        const name = file.name.toLowerCase();
        if (name.endsWith(".xlsx") || name.endsWith(".xls")) {
          parseExcel(file);
        } else {
          alert("僅支援 Excel 檔案（.xlsx 或 .xls）");
        }
      });

      if (setOriginBtn) {
        setOriginBtn.addEventListener("click", () => {
          if (!baseWaferMatrix.length) return;
          isSettingOrigin = !isSettingOrigin;
          if (isSettingOrigin) {
            setOriginBtn.textContent = "取消設定";
            setOriginBtn.classList.add("active");
            axisDetectionStatus.textContent = "(請在畫布上點擊第一顆真正的 Die)";
            axisDetectionStatus.style.color = "#ffb300"; // 警告色
            
            // 暫時渲染包含座標軸的原始圖譜讓使用者點選
            waferMatrix = baseWaferMatrix;
            maxCols = baseWaferMatrix[0] ? baseWaferMatrix[0].length : 0;
            frames = [];
            canvas.style.cursor = "crosshair";
            renderAll();
          } else {
            setOriginBtn.textContent = "🎯 設定資料起始點";
            setOriginBtn.classList.remove("active");
            axisDetectionStatus.textContent = `(取消操作，維持起始點: r${dataOrigin.row}, c${dataOrigin.col})`;
            axisDetectionStatus.style.color = "#a7b5ff";
            canvas.style.cursor = "default";
            applyOriginAndRender();
          }
        });
      }

      canvas.addEventListener("mousedown", onCanvasMouseDown);
      canvas.addEventListener("mousemove", onCanvasMouseMove);
      window.addEventListener("mouseup", onCanvasMouseUp);
      canvas.addEventListener("wheel", onCanvasWheel, { passive: false });
      canvas.addEventListener("dblclick", fitCanvasToView);

      // Tab 切換邏輯
      document.querySelectorAll(".tab-btn").forEach((btn) => {
        btn.addEventListener("click", (e) => {
          document.querySelectorAll(".tab-btn").forEach((b) => b.classList.remove("active"));
          document.querySelectorAll(".tab-content").forEach((c) => c.classList.remove("active"));
          e.target.classList.add("active");
          const targetId = e.target.getAttribute("data-tab");
          document.getElementById(targetId).classList.add("active");
          if (targetId === "tab-analysis") {
            updateCharts(); // 確保圖表在顯示時重新渲染尺寸
          }
        });
      });

      binFocusSelect.addEventListener("change", updateCharts);
      
      exportReportBtn.addEventListener("click", exportReport);
      if (exportManualReportBtn)
        exportManualReportBtn.addEventListener("click", exportManualReport);
      if (layoutSelect)
        layoutSelect.addEventListener("change", (e) => {
          const id = e.target.value;
          const layout = savedLayouts.find((l) => l.id === id);
          if (layout) applyLayout(layout);
        });
      if (saveLayoutBtn)
        saveLayoutBtn.addEventListener("click", () => {
          if (!lastExpandConfig || !frameGridMeta) {
            alert("請先使用擴展選框完成一次框選，再進行儲存");
            return;
          }
          const defaultName = `擴展 r${lastExpandConfig.rowStart} c${lastExpandConfig.colStart} (${lastExpandConfig.height}x${lastExpandConfig.width})`;
          const name = prompt("請輸入版型名稱：", defaultName);
          if (!name) return;
          const id = `L${Date.now().toString(36)}-${Math.random()
            .toString(36)
            .slice(2, 8)}`;
          savedLayouts.push({
            id,
            name,
            ...lastExpandConfig,
          });
          persistLayouts();
          refreshLayoutSelect();
          refreshLayoutManager();
          if (layoutSelect) layoutSelect.value = id;
        });
      if (exportLayoutsBtn)
        exportLayoutsBtn.addEventListener("click", exportLayouts);
      if (importLayoutsBtn && importLayoutsFile) {
        importLayoutsBtn.addEventListener("click", () => {
          importLayoutsFile.click();
        });
        importLayoutsFile.addEventListener("change", handleImportLayoutsFile);
      }
      if (layoutManagerSelect) {
        layoutManagerSelect.addEventListener("change", (e) => {
          const layoutId = e.target.value;
          if (layoutId) {
            updateLayoutManagerDetail(layoutId);
          } else {
            const detailEl = document.getElementById("layoutManagerDetail");
            if (detailEl) detailEl.style.display = "none";
          }
        });
      }
      if (deleteLayoutBtn) {
        deleteLayoutBtn.addEventListener("click", () => {
          const layoutId = layoutManagerSelect?.value;
          if (!layoutId) {
            alert("請先選擇要刪除的版型");
            return;
          }
          const layout = savedLayouts.find((l) => l.id === layoutId);
          if (!layout) {
            alert("找不到選中的版型");
            return;
          }
          const confirmMsg = `確定要刪除版型「${layout.name}」嗎？`;
          if (!confirm(confirmMsg)) {
            return;
          }
          savedLayouts = savedLayouts.filter((l) => l.id !== layoutId);
          persistLayouts();
          refreshLayoutSelect();
          refreshLayoutManager();
          alert("版型已刪除");
        });
      }
      if (expandModeBtn)
        expandModeBtn.addEventListener("click", () =>
          toggleSelectionMode(selectionModes.EXPAND)
        );
      if (singleModeBtn)
        singleModeBtn.addEventListener("click", () => {
          toggleSelectionMode(selectionModes.SINGLE);
          const lockCheckbox = document.getElementById("lockFrameSize");
          if (lockCheckbox) lockCheckbox.checked = false;
        });

      clearFramesBtn.addEventListener("click", () => {
        frames = [];
        frameGridMeta = null;
        manualFrameCounter = 0;
        frameHeightInput.value = 0;
        frameWidthInput.value = 0;
        resetSelectionState();
        const lockCheckbox = document.getElementById("lockFrameSize");
        if (lockCheckbox) lockCheckbox.checked = false;
        renderAll();
      });

      const lockFrameSizeCheckbox = document.getElementById("lockFrameSize");
      if (lockFrameSizeCheckbox) {
        // 勾選時的防呆檢查
        lockFrameSizeCheckbox.addEventListener("change", (e) => {
          if (e.target.checked) {
            const w = parseInt(frameWidthInput.value, 10) || 0;
            const h = parseInt(frameHeightInput.value, 10) || 0;
            if (w <= 0 || h <= 0) {
              alert("請先輸入大於 0 的「寬度」與「高度」，再啟用鎖定尺寸。");
              e.target.checked = false;
            }
          }
        });

        // 修改數值時的連動檢查
        const validateLockInputs = () => {
          if (lockFrameSizeCheckbox.checked) {
            const w = parseInt(frameWidthInput.value, 10) || 0;
            const h = parseInt(frameHeightInput.value, 10) || 0;
            if (w <= 0 || h <= 0) {
              lockFrameSizeCheckbox.checked = false;
            }
          }
        };
        frameWidthInput.addEventListener("input", validateLockInputs);
        frameHeightInput.addEventListener("input", validateLockInputs);
      }

      if (rotateMapSelect) {
        rotateMapSelect.addEventListener("change", (e) => {
          const degrees = parseInt(e.target.value) || 0;
          if (!waferMatrix.length) {
            alert("請先載入 Excel 檔案");
            rotateMapSelect.value = "0";
            return;
          }
          if (degrees === 0) return;

          const oldRows = waferMatrix.length;
          const oldCols = maxCols;
          const rotated = rotateMatrix(waferMatrix, degrees);
          
          // 计算 normalize 前的偏移量（移除的空白行列）
          const isRowEmpty = (row) => row.every((cell) => !cell);
          let rowOffset = 0;
          while (rowOffset < rotated.length && isRowEmpty(rotated[rowOffset])) {
            rowOffset += 1;
          }
          
          const columnHasValue = (colIdx, matrix) =>
            matrix.some((row) => row[colIdx] && row[colIdx].length);
          let colOffset = 0;
          while (colOffset < (rotated[0]?.length || 0) && !columnHasValue(colOffset, rotated)) {
            colOffset += 1;
          }

          // normalize 矩阵（移除空白行列）
          waferMatrix = normalizeMatrix(rotated);

          // 更新 frames 的坐标
          if (frames.length) {
            frames = frames.map((frame) => {
              const transformed = transformFrameCoordinates(frame, oldRows, oldCols, degrees);
              // 调整 normalize 造成的偏移
              return {
                ...transformed,
                rowStart: Math.max(0, transformed.rowStart - rowOffset),
                colStart: Math.max(0, transformed.colStart - colOffset),
              };
            });
            // 重新计算 frame stats
            frames.forEach((frame) => {
              frame.stats = computeStats(waferMatrix, frame);
            });
            // 如果存在 frameGridMeta，需要重新构建
            if (frameGridMeta) {
              frameGridMeta = null;
            }
          }

          // 重置视图
          viewScale = 1;
          viewOffsetX = 0;
          viewOffsetY = 0;
          renderAll();
        });
      }

      window.addEventListener("resize", () => renderWafer());
      updateSelectionButtons();
      loadSavedLayouts();
      // 實作鍵盤左右鍵切換 Bin 觀察
      window.addEventListener("keydown", (e) => {
        // 1. 檢查是否在「分析視圖」分頁，且目前不是在輸入框打字
        const analysisTab = document.getElementById("tab-analysis");
        const isAnalysisActive = analysisTab && analysisTab.classList.contains("active");
        const isTyping = ["INPUT", "TEXTAREA"].includes(document.activeElement.tagName);

        if (!isAnalysisActive || isTyping) return;

        // 2. 判斷左右鍵
        if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
          const select = document.getElementById("binFocus");
          if (!select) return;
          
          const currentIndex = select.selectedIndex;
          const maxIndex = select.options.length - 1;
          let nextIndex = currentIndex;

          if (e.key === "ArrowLeft") {
            nextIndex = Math.max(0, currentIndex - 1);
          } else if (e.key === "ArrowRight") {
            nextIndex = Math.min(maxIndex, currentIndex + 1);
          }

          // 3. 如果索引有變動，觸發更新
          if (nextIndex !== currentIndex) {
            select.selectedIndex = nextIndex;
            // 手動觸發 change 事件以執行 updateCharts()
            select.dispatchEvent(new Event("change"));
            // 阻止方向鍵捲動網頁的預設行為
            e.preventDefault();
          }
        }
      });
    