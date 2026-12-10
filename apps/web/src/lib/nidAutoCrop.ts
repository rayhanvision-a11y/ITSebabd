/**
 * Client-side automatic NID card detector, deskewer, cropper, and landscape orienter.
 *
 * Stage 1: Detects black rectangular NID card border (ideal for old laminated Bangladesh
 *          NID cards scanned on white/light backgrounds), estimates slight tilt angle,
 *          straightens (deskews), and crops tightly to the black border.
 * Stage 2: Falls back to bright low-saturation connected-component detection for
 *          Smart NID cards or phone photos taken on darker surfaces.
 */

interface DarkFrameResult {
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
  angleRad: number;
}

function detectDarkRectangularFrame(
  data: Uint8ClampedArray,
  w: number,
  h: number
): DarkFrameResult | null {
  // Stage 1 is ONLY for light/white background scans (e.g. flatbed scanner / white paper).
  // If the outer 4% border is dark/colored (e.g. phone photo on a table/diary), skip to Stage 2.
  const marginX = Math.max(2, Math.round(w * 0.04));
  const marginY = Math.max(2, Math.round(h * 0.04));
  let borderTotal = 0;
  let borderLight = 0;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (x < marginX || x >= w - marginX || y < marginY || y >= h - marginY) {
        const i = (y * w + x) * 4;
        const lum = 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
        borderTotal++;
        if (lum > 165) borderLight++;
      }
    }
  }
  if (borderTotal === 0 || borderLight / borderTotal < 0.6) {
    return null;
  }

  // Build binary mask of dark ink / border pixels
  const dark = new Uint8Array(w * h);
  for (let i = 0; i < w * h; i++) {
    const r = data[i * 4];
    const g = data[i * 4 + 1];
    const b = data[i * 4 + 2];
    const lum = 0.299 * r + 0.587 * g + 0.114 * b;
    if (lum < 118) {
      dark[i] = 1;
    }
  }

  // Band thickness tolerates slight rotation (up to ~3.5 degrees)
  const bandH = Math.max(3, Math.round(h * 0.025));
  const bandW = Math.max(3, Math.round(w * 0.025));

  const rowHasDarkLine = (yCenter: number): { ratio: number; leftX: number; rightX: number } => {
    const y0 = Math.max(0, yCenter - Math.floor(bandH / 2));
    const y1 = Math.min(h - 1, yCenter + Math.floor(bandH / 2));
    let hitCols = 0;
    let leftX = -1;
    let rightX = -1;
    for (let x = 0; x < w; x++) {
      let hasDark = false;
      for (let y = y0; y <= y1; y++) {
        if (dark[y * w + x] === 1) {
          hasDark = true;
          break;
        }
      }
      if (hasDark) {
        hitCols++;
        if (leftX === -1) leftX = x;
        rightX = x;
      }
    }
    return { ratio: hitCols / w, leftX, rightX };
  };

  // Scan from top (skip outer 1% edge artifacts)
  let topY = -1;
  const maxTopScan = Math.floor(h * 0.35);
  for (let y = Math.floor(h * 0.01); y < maxTopScan; y++) {
    const res = rowHasDarkLine(y);
    if (res.ratio >= 0.42) {
      topY = y;
      break;
    }
  }

  // Scan from bottom
  let bottomY = -1;
  const minBottomScan = Math.floor(h * 0.65);
  for (let y = Math.floor(h * 0.99); y > minBottomScan; y--) {
    const res = rowHasDarkLine(y);
    if (res.ratio >= 0.42) {
      bottomY = y;
      break;
    }
  }

  if (topY === -1 || bottomY === -1 || bottomY - topY < h * 0.3) {
    return null;
  }

  const colHasDarkLine = (xCenter: number): number => {
    const x0 = Math.max(0, xCenter - Math.floor(bandW / 2));
    const x1 = Math.min(w - 1, xCenter + Math.floor(bandW / 2));
    let hitRows = 0;
    const spanH = bottomY - topY + 1;
    for (let y = topY; y <= bottomY; y++) {
      let hasDark = false;
      for (let x = x0; x <= x1; x++) {
        if (dark[y * w + x] === 1) {
          hasDark = true;
          break;
        }
      }
      if (hasDark) hitRows++;
    }
    return hitRows / spanH;
  };

  let leftX = -1;
  const maxLeftScan = Math.floor(w * 0.35);
  for (let x = Math.floor(w * 0.01); x < maxLeftScan; x++) {
    if (colHasDarkLine(x) >= 0.42) {
      leftX = x;
      break;
    }
  }

  let rightX = -1;
  const minRightScan = Math.floor(w * 0.65);
  for (let x = Math.floor(w * 0.99); x > minRightScan; x--) {
    if (colHasDarkLine(x) >= 0.42) {
      rightX = x;
      break;
    }
  }

  if (leftX === -1 || rightX === -1 || rightX - leftX < w * 0.3) {
    return null;
  }

  const frameW = rightX - leftX + 1;
  const frameH = bottomY - topY + 1;
  const aspect = frameW / frameH;
  const areaRatio = (frameW * frameH) / (w * h);

  // Validate NID-like aspect ratio (landscape ~1.58 or portrait ~0.63)
  const validLandscape = aspect >= 1.2 && aspect <= 2.05;
  const validPortrait = aspect >= 0.48 && aspect <= 0.85;
  if ((!validLandscape && !validPortrait) || areaRatio < 0.25 || areaRatio > 0.97) {
    return null;
  }

  // Estimate tilt angle from the top dark border's left vs right segment
  const searchTop0 = Math.max(0, topY - bandH);
  const searchTop1 = Math.min(h - 1, topY + bandH);
  const xStartL = Math.round(leftX + frameW * 0.12);
  const xEndL = Math.round(leftX + frameW * 0.35);
  const xStartR = Math.round(leftX + frameW * 0.65);
  const xEndR = Math.round(leftX + frameW * 0.88);

  const avgFirstDarkY = (xs: number, xe: number) => {
    let sum = 0;
    let cnt = 0;
    for (let x = xs; x <= xe; x++) {
      for (let y = searchTop0; y <= searchTop1; y++) {
        if (dark[y * w + x] === 1) {
          sum += y;
          cnt++;
          break;
        }
      }
    }
    return cnt > 5 ? sum / cnt : null;
  };

  const yL = avgFirstDarkY(xStartL, xEndL);
  const yR = avgFirstDarkY(xStartR, xEndR);
  let angleRad = 0;
  if (yL !== null && yR !== null) {
    const dx = (xStartR + xEndR) / 2 - (xStartL + xEndL) / 2;
    const dy = yR - yL;
    const est = Math.atan2(dy, dx);
    // Clamp to reasonable scan tilt (±6 degrees)
    if (Math.abs(est) > 0.005 && Math.abs(est) <= (6 * Math.PI) / 180) {
      angleRad = est;
    }
  }

  return { minX: leftX, maxX: rightX, minY: topY, maxY: bottomY, angleRad };
}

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

      // Stage 1: Try dark rectangular NID border detection (laminated / scanner NIDs)
      const darkFrame = detectDarkRectangularFrame(data, w, h);
      if (darkFrame) {
        // Deskew the full-res image first if slight tilt was detected
        let sourceCanvas: HTMLCanvasElement | HTMLImageElement = img;
        if (Math.abs(darkFrame.angleRad) > 0.005) {
          const rotCanvas = document.createElement("canvas");
          rotCanvas.width = origW;
          rotCanvas.height = origH;
          const rCtx = rotCanvas.getContext("2d");
          if (rCtx) {
            rCtx.fillStyle = "#ffffff";
            rCtx.fillRect(0, 0, origW, origH);
            rCtx.translate(origW / 2, origH / 2);
            rCtx.rotate(-darkFrame.angleRad);
            rCtx.drawImage(img, -origW / 2, -origH / 2);
            sourceCanvas = rotCanvas;

            // Re-detect tight frame on deskewed image for pixel-accurate crop
            wCtx.fillStyle = "#ffffff";
            wCtx.fillRect(0, 0, w, h);
            wCtx.drawImage(rotCanvas, 0, 0, w, h);
            const deskewedData = wCtx.getImageData(0, 0, w, h).data;
            const refined = detectDarkRectangularFrame(deskewedData, w, h);
            if (refined) {
              darkFrame.minX = refined.minX;
              darkFrame.maxX = refined.maxX;
              darkFrame.minY = refined.minY;
              darkFrame.maxY = refined.maxY;
            }
          }
        }

        const padX = (darkFrame.maxX - darkFrame.minX) * 0.006;
        const padY = (darkFrame.maxY - darkFrame.minY) * 0.006;
        const sx = Math.max(0, Math.round((darkFrame.minX - padX) / scale));
        const sy = Math.max(0, Math.round((darkFrame.minY - padY) / scale));
        const ex = Math.min(origW, Math.round((darkFrame.maxX + padX) / scale));
        const ey = Math.min(origH, Math.round((darkFrame.maxY + padY) / scale));
        const sw = Math.max(10, ex - sx);
        const sh = Math.max(10, ey - sy);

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
          oCtx.drawImage(sourceCanvas, sx, sy, sw, sh, -sw / 2, -sh / 2, sw, sh);
        } else {
          oCtx.drawImage(sourceCanvas, sx, sy, sw, sh, 0, 0, sw, sh);
        }

        return resolve({
          croppedUrl: outCanvas.toDataURL("image/png"),
          autoRotated: needsRotate,
        });
      }

      // Stage 2: Fallback bright low-saturation connected component (Smart NID / dark background)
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
        const compMask = new Uint8Array(w * h);
        for (let i = 0; i < bestPixels.length; i++) {
          compMask[bestPixels[i]] = 1;
        }

        const boxW = bestBox.maxX - bestBox.minX + 1;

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

        const padX = (tMaxX - tMinX) * 0.012;
        const padY = (tMaxY - tMinY) * 0.012;

        sx = Math.max(0, Math.round((tMinX + padX) / scale));
        sy = Math.max(0, Math.round((tMinY + padY) / scale));
        const ex = Math.min(origW, Math.round((tMaxX - padX) / scale));
        const ey = Math.min(origH, Math.round((tMaxY - padY) / scale));
        sw = Math.max(10, ex - sx);
        sh = Math.max(10, ey - sy);
      }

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
