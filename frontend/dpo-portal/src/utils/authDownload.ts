/**
 * Tải / mở tệp từ API kèm token đăng nhập.
 *
 * Trình duyệt mở `<a href="/api/…">` hay `window.open('/api/…')` mà KHÔNG gửi header
 * Authorization → gateway trả 401. Trước 04/11/2026 mọi nút xuất/tải theo kiểu đó đều hỏng
 * (Audit Logs CSV, Cookie export, RoPA PDF, bằng chứng consent, DPA, audit bảo mật vendor).
 * Ở đây tải qua axios (cùng interceptor gắn token + tự làm mới token) rồi lưu bằng object URL.
 */
import api from '../services/api';

/** Tên tệp từ Content-Disposition, ưu tiên `filename*` (UTF-8, giữ tiếng Việt) rồi `filename`. */
export function filenameFrom(disposition?: string | null): string | null {
  if (!disposition) return null;
  const star = /filename\*\s*=\s*(?:UTF-8'')?([^;]+)/i.exec(disposition);
  if (star) {
    try {
      return decodeURIComponent(star[1].trim().replace(/^"|"$/g, ''));
    } catch {
      /* rơi xuống filename= */
    }
  }
  const plain = /filename\s*=\s*"?([^";]+)"?/i.exec(disposition);
  return plain ? plain[1].trim() : null;
}

export interface AuthDownloadOptions {
  /** Tên tệp khi máy chủ không gửi Content-Disposition. */
  filename?: string;
  /** Mở ở tab mới thay vì lưu (HTML/PDF xem trước). */
  open?: boolean;
}

export async function downloadWithAuth(url: string, opts: AuthDownloadOptions = {}): Promise<void> {
  // Tab mới phải mở ngay trong cú bấm (chặn popup), nội dung gắn vào sau khi tải xong.
  const tab = opts.open ? window.open('', '_blank') : null;
  try {
    const res = await api.raw<Blob>({ url, method: 'GET', responseType: 'blob' });
    const href = URL.createObjectURL(res.data);
    if (tab) {
      tab.location.href = href;
    } else {
      const a = document.createElement('a');
      a.href = href;
      a.download = filenameFrom(res.headers['content-disposition']) || opts.filename || 'download';
      document.body.appendChild(a);
      a.click();
      a.remove();
    }
    setTimeout(() => URL.revokeObjectURL(href), 60_000);
  } catch (err) {
    tab?.close();
    throw err;
  }
}
