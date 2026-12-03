import { useEffect, useState } from 'react';
import { AccessibilityInfo } from 'react-native';
import { useApp } from '@/features/store';

/** True when either the in-app setting or the system setting asks for reduced motion. */
export function useReduceMotion(): boolean {
  const setting = useApp((s) => s.settings.reduceMotion);
  const [system, setSystem] = useState(false);
  useEffect(() => {
    let alive = true;
    AccessibilityInfo.isReduceMotionEnabled().then((v) => alive && setSystem(v)).catch(() => {});
    const sub = AccessibilityInfo.addEventListener('reduceMotionChanged', setSystem);
    return () => {
      alive = false;
      sub.remove();
    };
  }, []);
  return setting || system;
}
