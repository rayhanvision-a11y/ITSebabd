/**
 * Client-side automatic NID card detector, cropper, and landscape orienter.
 * Detects the light-colored, low-saturation rectangular NID card region,
 * trims tilted/noisy edges using row/column density projection,
 * and rotates vertical phone photos (-90deg) into landscape orientation.
 */

export async function autoCropNidImage(imageUrl: string): Promise<{
  croppedUrl: string;
  autoRotated: boolean;
}> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      const origW = img.naturalWidth;
      const origH = img.naturalHeight;

      const maxDim = 420;
      const scale = Math.min(1, maxDim / Math.max(origW, origH));
      const w = Math.max(1, Math.round(origW * scale));
      const h = Math.max(1, Math.round(origH * scale));

      const workCanvas = document.createElement("canvas");
      workCanvas.width = w;
      workCanvas.height = h;
      const wCtx = workCanvas.getContext("2d");
      if (!wCtx) {
        return resolve({ croppedUrl: imageUrl, autoRotated: false });
      }
      wCtx.drawImage(img, 0, 0, w, h);
      const { data } = wCtx.getImageData(0, 0, w, h);

      // Binary mask of bright, low-to-medium saturation card pixels
      const mask = new Uint8Array(w * h);
      for (let i = 0; i < w * h; i++) {
        const r = data[i * 4];
        const g = data[i * 4 + 1];
        const b = data[i * 4 + 2];
        const maxC = Math.max(r, g, b);
        const minC = Math.min(r, g, b);
        const lum = 0.299 * r + 0.587 * g + 0.114 * b;
        const sat = maxC === 0 ? 0 : (maxC - minC) / maxC;

        if (lum > 138 && sat < 0.34) {
          mask[i] = 1;
        }
      }

      // Find largest 4-connected component
      const visited = new Uint8Array(w * h);
      let bestCount = 0;
      let bestPixels: number[] = [];
      let bestBox = { minX: 0, minY: 0, maxX: w - 1, maxY: h - 1 };

      const queue = new Int32Array(w * h);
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
      let sx = 0;
      let sy = 0;
      let sw = origW;
      let sh = origH;

      if (areaRatio >= 0.1 && areaRatio <= 0.95) {
        // Build clean component-only mask to do row/column density trimming
        const compMask = new Uint8Array(w * h);
        for (let i = 0; i < bestPixels.length; i++) {
          compMask[bestPixels[i]] = 1;
        }

        const boxW = bestBox.maxX - bestBox.minX + 1;
        const boxH = bestBox.maxY - bestBox.minY + 1;

        // Trim top/bottom rows that have < 65% card coverage (removes stray highlights & tilt overhang)
        let tMinY = bestBox.minY;
        let tMaxY = bestBox.maxY;
        for (let y = bestBox.minY; y <= bestBox.maxY; y++) {
          let rowSum = 0;
          for (let x = bestBox.minX; x <= bestBox.maxX; x++) {
            rowSum += compMask[y * w + x];
          }
          if (rowSum / boxW >= 0.65) {
            tMinY = y;
            break;
          }
        }
        for (let y = bestBox.maxY; y >= tMinY; y--) {
          let rowSum = 0;
          for (let x = bestBox.minX; x <= bestBox.maxX; x++) {
            rowSum += compMask[y * w + x];
          }
          if (rowSum / boxW >= 0.65) {
            tMaxY = y;
            break;
          }
        }

        // Trim left/right cols that have < 65% card coverage
        const trimmedH = Math.max(1, tMaxY - tMinY + 1);
        let tMinX = bestBox.minX;
        let tMaxX = bestBox.maxX;
        for (let x = bestBox.minX; x <= bestBox.maxX; x++) {
          let colSum = 0;
          for (let y = tMinY; y <= tMaxY; y++) {
            colSum += compMask[y * w + x];
          }
          if (colSum / trimmedH >= 0.65) {
            tMinX = x;
            break;
          }
        }
        for (let x = bestBox.maxX; x >= tMinX; x--) {
          let colSum = 0;
          for (let y = tMinY; y <= tMaxY; y++) {
            colSum += compMask[y * w + x];
          }
          if (colSum / trimmedH >= 0.65) {
            tMaxX = x;
            break;
          }
        }

        // Slight 1.2% inward trim to guarantee zero dark border pixels
        const padX = (tMaxX - tMinX) * 0.012;
        const padY = (tMaxY - tMinY) * 0.012;

        sx = Math.max(0, Math.round((tMinX + padX) / scale));
        sy = Math.max(0, Math.round((tMinY + padY) / scale));
        const ex = Math.min(origW, Math.round((tMaxX - padX) / scale));
        const ey = Math.min(origH, Math.round((tMaxY - padY) / scale));
        sw = Math.max(10, ex - sx);
        sh = Math.max(10, ey - sy);
      }

      // Rotate portrait cards (-90deg) into landscape
      const needsRotate = sh > sw * 1.1;
      const outCanvas = document.createElement("canvas");
      outCanvas.width = needsRotate ? sh : sw;
      outCanvas.height = needsRotate ? sw : sh;
      const oCtx = outCanvas.getContext("2d");
      if (!oCtx) {
        return resolve({ croppedUrl: imageUrl, autoRotated: false });
      }

      if (needsRotate) {
        oCtx.translate(outCanvas.width / 2, outCanvas.height / 2);
        oCtx.rotate((-90 * Math.PI) / 180);
        oCtx.drawImage(img, sx, sy, sw, sh, -sw / 2, -sh / 2, sw, sh);
      } else {
        oCtx.drawImage(img, sx, sy, sw, sh, 0, 0, sw, sh);
      }

      resolve({
        croppedUrl: outCanvas.toDataURL("image/png"),
        autoRotated: needsRotate,
      });
    };
    img.onerror = () => resolve({ croppedUrl: imageUrl, autoRotated: false });
    img.src = imageUrl;
  });
}
