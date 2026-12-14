import { useEffect, useState } from 'react';
import { readCrop, saveCrop } from '../storage/readingPosition';

const phoneLayout = '(max-width: 650px), (any-pointer: coarse) and (max-width: 950px) and (max-height: 500px) and (orientation: landscape)';

export function useMobileCrop(bookId: string, notify: (message: string) => void) {
  const [mobile, setMobile] = useState(() => matchMedia(phoneLayout).matches);
  const [crop, setCrop] = useState(() => readCrop(bookId));

  useEffect(() => {
    const query = matchMedia(phoneLayout);
    const update = () => setMobile(query.matches);
    query.addEventListener('change', update);
    update();
    return () => query.removeEventListener('change', update);
  }, []);

  return {
    mobile, crop,
    setCrop(value: number) {
      setCrop(value);
      if (!saveCrop(bookId, value)) notify('Could not save the crop setting.');
    },
  };
}
