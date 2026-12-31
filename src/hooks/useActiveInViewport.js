import { useEffect, useState } from 'react';

// True only while the referenced element is near the viewport and the tab is
// visible. Used to keep decorative intervals and timers off when nobody sees them.
export default function useActiveInViewport(ref, rootMargin = '80px') {
  const [active, setActive] = useState(() => !document.hidden);

  useEffect(() => {
    let inView = true;
    const sync = () => setActive(inView && !document.hidden);
    const handleVisibility = () => sync();

    const observer = typeof IntersectionObserver === 'function'
      ? new IntersectionObserver(([entry]) => {
        inView = entry.isIntersecting;
        sync();
      }, { rootMargin })
      : null;

    if (observer && ref.current) observer.observe(ref.current);
    document.addEventListener('visibilitychange', handleVisibility);
    sync();

    return () => {
      observer?.disconnect();
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [ref, rootMargin]);

  return active;
}
