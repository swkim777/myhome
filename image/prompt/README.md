# Image Promptor (Gemini) — 382 Styles & Prompt Explorer

`DALL·E-3_382styles_watermark.pdf`에서 추출한 **382개 이미지 스타일 × 7개 Object(총 2,674개)**의 생성 이미지와 `revised prompt`를 탐색하고, 원하는 주제로 새 프롬프트를 생성할 수 있는 정적 웹앱입니다.

## 주요 기능

- **382개 스타일 알파벳순 사이드바**: 각 스타일의 대표 출력 예시(`a cup of coffee`) 썸네일과 영/한 설명을 함께 표시하며, 실시간 검색 및 `# / A–Z` 빠른 이동을 지원합니다.
- **7개 Object 전환 스트립**: `a cup of coffee`, `a cute cat`, `boy with a basket of fruit`, `eiffel tower`, `sunflowers`, `water-lily pond`, `young girls at the piano` 7종을 썸네일과 함께 즉시 전환할 수 있습니다.
- **프롬프트 & 이미지 출력**: 선택한 스타일 + Object의 `Input Prompt`, Gemini 실제 `Revised Prompt`, 522×522 WebP 생성 이미지(클릭 확대 및 저장), 원클릭 복사 기능을 제공합니다.
- **내 주제로 프롬프트 생성**: 원하는 주제를 입력하고 비율(`1:1`, `16:9`, `9:16`, `4:3`)을 선택하면 현재 스타일에 맞춘 기본·확장 프롬프트를 즉시 생성합니다.

## 실행 방법

```bash
uv run python -m http.server 8000
```

브라우저에서 `http://localhost:8000` 접속 후 사용합니다.

## PDF 데이터 재추출 방법

원본 PDF에서 `data/styles.json`과 `assets/images`, `assets/thumbs`를 다시 추출하려면 아래 명령을 실행합니다.

```bash
uv sync
uv run scripts/extract_pdf.py --pdf "<PDF 파일 경로>" --out .
```

## 출처 및 저작권

- 원자료: `DALL·E-3_382styles_watermark.pdf` (Jehyun LEE, 2024.03.20)
- 본 원자료의 무단 인용 및 재배포를 금합니다.
