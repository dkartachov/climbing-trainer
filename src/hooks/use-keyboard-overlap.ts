import { useEffect, useRef, useState, type ComponentRef } from 'react';
import { Keyboard, type View } from 'react-native';

/**
 * How much of the view given `ref` the keyboard covers, to pad its bottom by. The app is
 * edge-to-edge, so Android doesn't resize the window for the keyboard. Unlike
 * `KeyboardAvoidingView`, it measures the view in the window, so headers above it don't matter.
 */
export function useKeyboardOverlap() {
  const ref = useRef<ComponentRef<typeof View>>(null);
  const [overlap, setOverlap] = useState(0);

  useEffect(() => {
    const show = Keyboard.addListener('keyboardDidShow', (event) => {
      ref.current?.measureInWindow((_x, y, _width, height) => {
        setOverlap(Math.max(0, y + height - event.endCoordinates.screenY));
      });
    });
    const hide = Keyboard.addListener('keyboardDidHide', () => setOverlap(0));
    return () => {
      show.remove();
      hide.remove();
    };
  }, []);

  return { ref, overlap };
}
