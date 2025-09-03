/* AI抠图：人像(本地) + 通用(云端可选) */
(function () {
  const fileInput = document.getElementById('file');
  const cutBtn = document.getElementById('cutBtn');
  const downloadBtn = document.getElementById('downloadBtn');
  const resetBtn = document.getElementById('resetBtn');
  const statusEl = document.getElementById('status');
  const srcCanvas = document.getElementById('srcCanvas');
  const outCanvas = document.getElementById('outCanvas');
  const modeInputs = document.querySelectorAll('input[name="mode"]');
  const removeBgKeyInput = document.getElementById('removeBgKey');

  const srcCtx = srcCanvas.getContext('2d');
  const outCtx = outCanvas.getContext('2d');
  let imageBitmap = null;

  function setStatus(text, isError) {
    statusEl.textContent = text || '';
    statusEl.className = 'mt-3 text-sm ' + (isError ? 'text-red-600' : 'text-slate-500');
  }

  function getMode() {
    const checked = Array.from(modeInputs).find(i => i.checked);
    return checked ? checked.value : 'person';
  }

  async function readImage(file) {
    const blob = await file.arrayBuffer();
    return await createImageBitmap(new Blob([blob]));
  }

  function fitCanvasByImage(canvas, img) {
    const maxW = 1024; // 限制到合适展示
    const scale = Math.min(1, maxW / img.width);
    canvas.width = Math.round(img.width * scale);
    canvas.height = Math.round(img.height * scale);
  }

  async function drawSource() {
    if (!imageBitmap) return;
    fitCanvasByImage(srcCanvas, imageBitmap);
    srcCtx.clearRect(0, 0, srcCanvas.width, srcCanvas.height);
    srcCtx.drawImage(imageBitmap, 0, 0, srcCanvas.width, srcCanvas.height);
  }

  async function personCutout() {
    return new Promise((resolve, reject) => {
      const selfie = new SelfieSegmentation({ locateFile: (file) => `https://cdn.jsdelivr.net/npm/@mediapipe/selfie_segmentation/${file}` });
      selfie.setOptions({ modelSelection: 1 }); // 0通用,1人像
      selfie.onResults((results) => {
        try {
          fitCanvasByImage(outCanvas, imageBitmap);
          outCtx.clearRect(0, 0, outCanvas.width, outCanvas.height);
          // 将 mask 应用于原图，背景透明
          outCtx.save();
          outCtx.drawImage(results.segmentationMask, 0, 0, outCanvas.width, outCanvas.height);
          outCtx.globalCompositeOperation = 'source-in';
          outCtx.drawImage(srcCanvas, 0, 0, outCanvas.width, outCanvas.height);
          outCtx.restore();
          resolve();
        } catch (e) { reject(e); }
      });

      // 将 srcCanvas 作为输入
      const videoLike = document.createElement('video');
      // 直接用 HTMLCanvasElement 作为输入：
      selfie.send({ image: srcCanvas });
    });
  }

  async function genericCutout() {
    // remove.bg API (需 Key，免费额度极少)；若无 Key 会报错提示
    const key = (removeBgKeyInput.value || '').trim();
    if (!key) throw new Error('通用抠图需要 remove.bg API Key');
    const API = 'https://api.remove.bg/v1.0/removebg';

    const blob = await new Promise(r => srcCanvas.toBlob(r, 'image/png'));
    const form = new FormData();
    form.append('image_file', blob, 'image.png');
    form.append('size', 'auto');

    const res = await fetch(API, {
      method: 'POST',
      headers: { 'X-Api-Key': key },
      body: form
    });
    if (!res.ok) throw new Error('HTTP ' + res.status);
    const arrayBuffer = await res.arrayBuffer();
    const pngBlob = new Blob([arrayBuffer], { type: 'image/png' });

    const cutImg = await createImageBitmap(pngBlob);
    fitCanvasByImage(outCanvas, cutImg);
    outCtx.clearRect(0, 0, outCanvas.width, outCanvas.height);
    outCtx.drawImage(cutImg, 0, 0, outCanvas.width, outCanvas.height);
  }

  async function doCut() {
    if (!imageBitmap) { setStatus('请先上传图片'); return; }
    setStatus('抠图中...');
    cutBtn.disabled = true;
    downloadBtn.disabled = true;
    try {
      if (getMode() === 'person') {
        await personCutout();
      } else {
        await genericCutout();
      }
      downloadBtn.disabled = false;
      setStatus('完成');
    } catch (e) {
      console.error(e);
      setStatus('抠图失败：' + e.message, true);
    } finally {
      cutBtn.disabled = false;
    }
  }

  function downloadPng() {
    const a = document.createElement('a');
    a.download = `cutout-${Date.now()}.png`;
    a.href = outCanvas.toDataURL('image/png');
    document.body.appendChild(a); a.click(); document.body.removeChild(a);
  }

  function resetAll() {
    imageBitmap = null;
    srcCanvas.width = srcCanvas.height = 0;
    outCanvas.width = outCanvas.height = 0;
    fileInput.value = '';
    setStatus('');
    downloadBtn.disabled = true;
  }

  fileInput.addEventListener('change', async (e) => {
    const f = e.target.files && e.target.files[0];
    if (!f) return;
    imageBitmap = await readImage(f);
    await drawSource();
    setStatus('图片已加载');
  });
  cutBtn.addEventListener('click', doCut);
  downloadBtn.addEventListener('click', downloadPng);
  resetBtn.addEventListener('click', resetAll);
})();


