# crc-board

사람은 웹에서, 에이전트는 `crc.json`에서 같은 CRC 카드를 편집한다.

```bash
npm start                      # ./crc.json, http://127.0.0.1:4747
npm start -- /path/to/crc.json # 다른 파일 사용
npm test
```

## 에이전트용

`crc.json`을 직접 읽고 고친다. 1초 안에 웹에 반영된다. `name`은 중복될 수 없다.
사람이 웹에서 고쳤을 수 있으니 수정 직전에 파일을 다시 읽는다.

```json
[
  { "name": "Order", "responsibilities": ["합계 계산"], "collaborators": ["Item"] }
]
```
