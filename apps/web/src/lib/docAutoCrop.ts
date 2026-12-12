/**
 * Client-side automatic document cropper for A4 Print Ready.
 * - Case 1 (Mobile photo of white paper on darker/colored table):
 *   Finds the largest bright, low-saturation paper sheet component and trims
 *   noisy/tilted edges via row/column density projection.
 * - Case 2 (Flatbed scan on white background with excess empty margins):
 *   Detects the document content bounding box and crops with a clean 2.5% margin.
 */

export async function autoCropDocumentImage(
  imageUrl: string
): Promise<{ croppedUrl: string; cropped: boolean }> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      const origW = img.naturalWidth;
      const origH = img.naturalHeight;
      if (origW < 20 || origH < 20) {
        return resolve({ croppedUrl: imageUrl, cropped: false });
      }

      const maxDim = 460;
      const scale = Math.min(1, maxDim / Math.max(origW, origH));
      const w = Math.max(1, Math.round(origW * scale));
      const h = Math.max(1, Math.round(origH * scale));

      const workCanvas = document.createElement("canvas");
      workCanvas.width = w;
      workCanvas.height = h;
      const wCtx = workCanvas.getContext("2d");
      if (!wCtx) return resolve({ croppedUrl: imageUrl, cropped: false });

      wCtx.drawImage(img, 0, 0, w, h);
      const { data } = wCtx.getImageData(0, 0, w, h);

      // Check outer 4% border brightness to decide Case 1 vs Case 2
      const mx = Math.max(2, Math.round(w * 0.04));
      const my = Math.max(2, Math.round(h * 0.04));
      let borderTotal = 0;
      let borderLight = 0;
      for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
          if (x < mx || x >= w - mx || y < my || y >= h - my) {
            const idx = (y * w + x) * 4;
            const lum =
              0.299 * data[idx] + 0.587 * data[idx + 1] + 0.114 * data[idx + 2];
            borderTotal++;
            if (lum > 185) borderLight++;
          }
        }
      }

      let sx = 0;
      let sy = 0;
      let sw = origW;
      let sh = origH;
      let didCrop = false;

      const isWhiteScan = borderTotal > 0 && borderLight / borderTotal >= 0.72;

      if (isWhiteScan) {
        // Case 2: Trim excess empty white margins around scanned document content
        let minX = w;
        let maxX = -1;
        let minY = h;
        let maxY = -1;
        for (let y = 0; y < h; y++) {
          for (let x = 0; x < w; x++) {
            const idx = (y * w + x) * 4;
            const lum =
              0.299 * data[idx] + 0.587 * data[idx + 1] + 0.114 * data[idx + 2];
            if (lum < 210) {
              if (x < minX) minX = x;
              if (x > maxX) maxX = x;
              if (y < minY) minY = y;
              if (y > maxY) maxY = y;
            }
          }
        }

        if (maxX > minX && maxY > minY) {
          const bw = maxX - minX + 1;
          const bh = maxY - minY + 1;
          const areaRatio = (bw * bh) / (w * h);
          if (areaRatio >= 0.12 && areaRatio <= 0.92) {
            const padX = Math.max(4, Math.round(bw * 0.03));
            const padY = Math.max(4, Math.round(bh * 0.03));
            sx = Math.max(0, Math.round((minX - padX) / scale));
            sy = Math.max(0, Math.round((minY - padY) / scale));
            const ex = Math.min(origW, Math.round((maxX + padX) / scale));
            const ey = Math.min(origH, Math.round((maxY + padY) / scale));
            sw = Math.max(20, ex - sx);
            sh = Math.max(20, ey - sy);
            didCrop = true;
          }
        }
      } else {
        // Case 1: Photo of white paper document on darker/colored surface
        const mask = new Uint8Array(w * h);
        for (let i = 0; i < w * h; i++) {
          const r = data[i * 4];
          const g = data[i * 4 + 1];
          const b = data[i * 4 + 2];
          const maxC = Math.max(r, g, b);
          const minC = Math.min(r, g, b);
          const lum = 0.299 * r + 0.587 * g + 0.114 * b;
          const sat = maxC === 0 ? 0 : (maxC - minC) / maxC;
          if (lum > 130 && sat < 0.34) {
            mask[i] = 1;
          }
        }

        const visited = new Uint8Array(w * h);
        const queue = new Int32Array(w * h);
        let bestCount = 0;
        let bestPixels: number[] = [];
        let bestBox = { minX: 0, minY: 0, maxX: w - 1, maxY: h - 1 };

        for (let y = 0; y < h; y++) {
          for (let x = 0; x < w; x++) {
            const startIdx = y * w + x;
            if (mask[startIdx] === 0 || visited[startIdx] === 1) continue;

            let head = 0;
            let tail = 0;
            queue[tail++] = startIdx;
            visited[startIdx] = 1;

            let minX = x;
            let maxX = x;
            let minY = y;
            let maxY = y;
            const pixels: number[] = [];

            while (head < tail) {
              const curr = queue[head++];
              pixels.push(curr);
              const cx = curr % w;
              const cy = (curr - cx) / w;
              if (cx < minX) minX = cx;
              if (cx > maxX) maxX = cx;
              if (cy < minY) minY = cy;
              if (cy > maxY) maxY = cy;

              if (cx > 0 && mask[curr - 1] === 1 && visited[curr - 1] === 0) {
                visited[curr - 1] = 1;
                queue[tail++] = curr - 1;
              }
              if (cx < w - 1 && mask[curr + 1] === 1 && visited[curr + 1] === 0) {
                visited[curr + 1] = 1;
                queue[tail++] = curr + 1;
              }
              if (cy > 0 && mask[curr - w] === 1 && visited[curr - w] === 0) {
                visited[curr - w] = 1;
                queue[tail++] = curr - w;
              }
              if (cy < h - 1 && mask[curr + w] === 1 && visited[curr + w] === 0) {
                visited[curr + w] = 1;
                queue[tail++] = curr + w;
              }
            }

            if (pixels.length > bestCount) {
              bestCount = pixels.length;
              bestPixels = pixels;
              bestBox = { minX, minY, maxX, maxY };
            }
          }
        }

        const areaRatio = bestCount / (w * h);
        if (areaRatio >= 0.14 && areaRatio <= 0.94) {
          const compMask = new Uint8Array(w * h);
          for (let i = 0; i < bestPixels.length; i++) {
            compMask[bestPixels[i]] = 1;
          }
          const boxW = bestBox.maxX - bestBox.minX + 1;

          let tMinY = bestBox.minY;
          let tMaxY = bestBox.maxY;
          for (let y = bestBox.minY; y <= bestBox.maxY; y++) {
            let sum = 0;
            for (let x = bestBox.minX; x <= bestBox.maxX; x++) {
              sum += compMask[y * w + x];
            }
            if (sum / boxW >= 0.58) {
              tMinY = y;
              break;
            }
          }
          for (let y = bestBox.maxY; y >= tMinY; y--) {
            let sum = 0;
            for (let x = bestBox.minX; x <= bestBox.maxX; x++) {
              sum += compMask[y * w + x];
            }
            if (sum / boxW >= 0.58) {
              tMaxY = y;
              break;
            }
          }

          const trimmedH = Math.max(1, tMaxY - tMinY + 1);
          let tMinX = bestBox.minX;
          let tMaxX = bestBox.maxX;
          for (let x = bestBox.minX; x <= bestBox.maxX; x++) {
            let sum = 0;
            for (let y = tMinY; y <= tMaxY; y++) {
              sum += compMask[y * w + x];
            }
            if (sum / trimmedH >= 0.58) {
              tMinX = x;
              break;
            }
          }
          for (let x = bestBox.maxX; x >= tMinX; x--) {
            let sum = 0;
            for (let y = tMinY; y <= tMaxY; y++) {
              sum += compMask[y * w + x];
            }
            if (sum / trimmedH >= 0.58) {
              tMaxX = x;
              break;
            }
          }

          const padX = (tMaxX - tMinX) * 0.008;
          const padY = (tMaxY - tMinY) * 0.008;
          sx = Math.max(0, Math.round((tMinX + padX) / scale));
          sy = Math.max(0, Math.round((tMinY + padY) / scale));
          const ex = Math.min(origW, Math.round((tMaxX - padX) / scale));
          const ey = Math.min(origH, Math.round((tMaxY - padY) / scale));
          sw = Math.max(20, ex - sx);
          sh = Math.max(20, ey - sy);
          didCrop = true;
        }
      }

      if (!didCrop) {
        return resolve({ croppedUrl: imageUrl, cropped: false });
      }

      const outCanvas = document.createElement("canvas");
      outCanvas.width = sw;
      outCanvas.height = sh;
      const oCtx = outCanvas.getContext("2d");
      if (!oCtx) return resolve({ croppedUrl: imageUrl, cropped: false });

      oCtx.fillStyle = "#ffffff";
      oCtx.fillRect(0, 0, sw, sh);
      oCtx.drawImage(img, sx, sy, sw, sh, 0, 0, sw, sh);

      resolve({
        croppedUrl: outCanvas.toDataURL("image/png"),
        cropped: true,
      });
    };
    img.onerror = () => resolve({ croppedUrl: imageUrl, cropped: false });
    img.src = imageUrl;
  });
}
