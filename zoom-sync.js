// 나란히 띄운 보드끼리 배율을 맞춘다. 받은 배율을 다시 저장하면 늦게 도착한 옛 값이
// 보드 사이를 끝없이 오가므로, 사용자가 조절한 보드만 저장한다
export function zoomSync(storage, apply) {
  return {
    load: () => storage.getItem('zoom') ?? '100',
    save: (value) => storage.setItem('zoom', value),
    receive({ key, newValue }) {
      if (key === 'zoom' && newValue) apply(newValue);
    },
  };
}
