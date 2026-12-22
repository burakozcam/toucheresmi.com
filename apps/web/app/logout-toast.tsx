"use client";

import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import styles from './logout-toast.module.css';

export default function LogoutToast() {
  const [visible, setVisible] = useState(false);
  const [leaving, setLeaving] = useState(false);

  useEffect(() => {
    try { if (sessionStorage.getItem('ks-logout-complete')) {
      sessionStorage.removeItem('ks-logout-complete');
      setVisible(true);
    }} catch { /* Optional notice must not prevent public content when storage is unavailable. */ }
  }, []);

  useEffect(() => {
    if (!visible) return;
    const fade = window.setTimeout(() => setLeaving(true), 3400);
    const dismiss = window.setTimeout(() => setVisible(false), 3660);
    return () => { window.clearTimeout(fade); window.clearTimeout(dismiss); };
  }, [visible]);

  // Escape homepage width/transform rules without adding anything to its layout.
  return visible ? createPortal(
    <div role="status" aria-live="polite" aria-atomic="true" className={styles.toast} data-leaving={leaving}>
      <svg className={styles.icon} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false"><path d="m5 12 4 4L19 6"/></svg>
      <span>Güvenli çıkış yapıldı.</span>
    </div>, document.body,
  ) : null;
}
