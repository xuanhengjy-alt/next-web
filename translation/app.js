/* 简体中文 -> 繁体/英/法/德/西 翻译小工具 */
(function () {
  const source = document.getElementById('source');
  const translateBtn = document.getElementById('translateBtn');
  const statusEl = document.getElementById('status');

  const outZhHant = document.getElementById('zh-Hant');
  const outEn = document.getElementById('en');
  const outFr = document.getElementById('fr');
  const outDe = document.getElementById('de');
  const outEs = document.getElementById('es');

  // 固定公共端点（可能偶尔限流/不可用，可更换其它公开节点）
  const FIXED_ENDPOINT = 'https://libretranslate.de/';

  function setStatus(text, isError) {
    statusEl.textContent = text || '';
    statusEl.className = 'mt-2 text-sm ' + (isError ? 'text-red-600' : 'text-slate-500');
  }

  async function translateOne(text, targetLang) {
    const body = {
      q: text,
      source: 'zh',
      target: targetLang,
      format: 'text'
    };
    const res = await fetch(FIXED_ENDPOINT + 'translate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body)
    });
    if (!res.ok) throw new Error('HTTP ' + res.status);
    const data = await res.json();
    return data.translatedText || '';
  }

  async function doTranslate() {
    const text = (source.value || '').trim();
    if (!text) {
      setStatus('请输入要翻译的中文文本');
      return;
    }
    translateBtn.disabled = true;
    setStatus('翻译中...');
    try {
      const [zhHant, en, fr, de, es] = await Promise.all([
        translateOne(text, 'zh'), // LibreTranslate 使用 zh 返回可能为简/繁；备用：使用 opencc 或其他服务
        translateOne(text, 'en'),
        translateOne(text, 'fr'),
        translateOne(text, 'de'),
        translateOne(text, 'es')
      ]);
      outZhHant.value = zhHant;
      outEn.value = en;
      outFr.value = fr;
      outDe.value = de;
      outEs.value = es;
      setStatus('完成');
    } catch (err) {
      console.error(err);
      setStatus('翻译失败：' + err.message, true);
    } finally {
      translateBtn.disabled = false;
    }
  }

  // 基础交互：按钮点击和回车触发翻译
  translateBtn.addEventListener('click', doTranslate);
  source.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
      doTranslate();
    }
  });

  // 无需端点/Key 配置
})();


