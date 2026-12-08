import React, { useCallback, useState } from 'react';
import { downloadWithAuth } from '../../utils/authDownload';
import { useLanguage } from '../../contexts/LanguageContext';

interface Props extends Omit<React.AnchorHTMLAttributes<HTMLAnchorElement>, 'href' | 'onClick'> {
  /** Đường API (tương đối, ví dụ `/api/v1/...`). */
  href: string;
  filename?: string;
  /** Mở ở tab mới thay vì lưu tệp. */
  open?: boolean;
}

/** Thay `<a href="/api/…" target="_blank">`: tải kèm token (xem utils/authDownload.ts). */
const AuthDownloadLink: React.FC<Props> = ({ href, filename, open, children, target: _target, rel: _rel, ...rest }) => {
  const { t } = useLanguage();
  const [busy, setBusy] = useState(false);
  const onClick = useCallback(async (e: React.MouseEvent<HTMLAnchorElement>) => {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    try {
      await downloadWithAuth(href, { filename, open });
    } catch {
      window.alert(t('common.downloadFailed'));
    } finally {
      setBusy(false);
    }
  }, [busy, href, filename, open, t]);
  return (
    <a href={href} onClick={onClick} aria-busy={busy} {...rest}>
      {children}
    </a>
  );
};

export default AuthDownloadLink;
