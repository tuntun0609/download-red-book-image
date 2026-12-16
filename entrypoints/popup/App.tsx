import { useState } from 'react';

export default function App() {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');

  async function download() {
    setBusy(true);
    setMessage('正在获取原图，可关闭弹窗，请保留笔记页面。');
    try {
      const [tab] = await browser.tabs.query({ active: true, currentWindow: true });
      if (!tab?.id) throw new Error();
      const result = await browser.tabs.sendMessage(tab.id, 'download-note');
      setMessage(result);
    } catch {
      setMessage('请打开小红书图文或多图视频笔记。若已打开，请刷新页面后再试。');
    } finally {
      setBusy(false);
    }
  }

  return (
    <main>
      <h1>小红书图片下载</h1>
      <p role="status">{message || '单图保留原始格式，多图按笔记顺序打包为 ZIP。'}</p>
      <button disabled={busy} onClick={download}>{busy ? '下载中…' : '下载全部原图'}</button>
      <a href="https://www.xiaohongshu.com/explore" target="_blank" rel="noreferrer">
        打开小红书 ↗
      </a>
    </main>
  );
}
