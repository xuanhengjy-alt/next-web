/*
  图片拼接工具 - 仅在本地浏览器中运行
*/

(function () {
  const fileInput = document.getElementById('file-input');
  const thumbs = document.getElementById('thumbs');
  const canvas = document.getElementById('canvas');
  const ctx = canvas.getContext('2d');
  const stitchBtn = document.getElementById('stitch-btn');
  const downloadBtn = document.getElementById('download-btn');
  const clearBtn = document.getElementById('clear-btn');
  const gapRange = document.getElementById('gap-range');
  const gapValue = document.getElementById('gap-value');
  const bgColor = document.getElementById('bg-color');
  const gapColorInput = document.getElementById('gap-color');

  let files = [];
  let images = [];

  function setButtonsState() {
    const hasFiles = files.length > 0;
    stitchBtn.disabled = !hasFiles;
    downloadBtn.disabled = canvas.width === 0 || canvas.height === 0;
  }

  function renderThumbs() {
    thumbs.innerHTML = '';
    files.forEach((file, index) => {
      const url = URL.createObjectURL(file);
      const div = document.createElement('div');
      div.className = 'item';
      const img = document.createElement('img');
      img.src = url;
      img.alt = file.name;
      const meta = document.createElement('div');
      meta.className = 'meta';
      meta.textContent = `${index + 1}`;
      div.appendChild(img);
      div.appendChild(meta);
      thumbs.appendChild(div);
      img.onload = () => URL.revokeObjectURL(url);
    });
  }

  function readFiles(selectedFiles) {
    files = Array.from(selectedFiles || []);
    renderThumbs();
    setButtonsState();
  }

  async function loadImageFromFile(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => {
        const img = new Image();
        img.onload = () => resolve(img);
        img.onerror = reject;
        img.src = reader.result;
      };
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
  }

  async function stitch() {
    if (!files.length) return;
    const direction = document.querySelector('input[name="direction"]:checked').value;
    const gap = parseInt(gapRange.value, 10) || 0;
    const background = bgColor.value || '#ffffff';
    const gapColor = (gapColorInput && gapColorInput.value) ? gapColorInput.value : background;

    images = await Promise.all(files.map(loadImageFromFile));

    if (direction === 'horizontal') {
      const totalWidth = images.reduce((sum, img) => sum + img.width, 0) + gap * Math.max(0, images.length - 1);
      const maxHeight = images.reduce((h, img) => Math.max(h, img.height), 0);
      canvas.width = totalWidth;
      canvas.height = maxHeight;
      ctx.fillStyle = background;
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      let x = 0;
      for (let i = 0; i < images.length; i++) {
        const img = images[i];
        ctx.drawImage(img, x, 0);
        x += img.width;
        if (gap > 0 && i < images.length - 1) {
          ctx.fillStyle = gapColor;
          ctx.fillRect(x, 0, gap, canvas.height);
          x += gap;
        }
      }
    } else {
      const totalHeight = images.reduce((sum, img) => sum + img.height, 0) + gap * Math.max(0, images.length - 1);
      const maxWidth = images.reduce((w, img) => Math.max(w, img.width), 0);
      canvas.width = maxWidth;
      canvas.height = totalHeight;
      ctx.fillStyle = background;
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      let y = 0;
      for (let i = 0; i < images.length; i++) {
        const img = images[i];
        ctx.drawImage(img, 0, y);
        y += img.height;
        if (gap > 0 && i < images.length - 1) {
          ctx.fillStyle = gapColor;
          ctx.fillRect(0, y, canvas.width, gap);
          y += gap;
        }
      }
    }

    setButtonsState();
  }

  function download() {
    if (canvas.width === 0 || canvas.height === 0) return;
    const a = document.createElement('a');
    a.download = `stitch-${Date.now()}.png`;
    a.href = canvas.toDataURL('image/png');
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  }

  function clearAll() {
    files = [];
    images = [];
    thumbs.innerHTML = '';
    canvas.width = 0;
    canvas.height = 0;
    setButtonsState();
  }

  fileInput.addEventListener('change', (e) => readFiles(e.target.files));
  stitchBtn.addEventListener('click', stitch);
  downloadBtn.addEventListener('click', download);
  clearBtn.addEventListener('click', clearAll);
  gapRange.addEventListener('input', () => {
    gapValue.textContent = gapRange.value;
  });
})();


