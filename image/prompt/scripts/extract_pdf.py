"""DALL·E-3 382 Styles PDF에서 스타일 메타데이터, Revised Prompt, 이미지를 추출하는 스크립트."""

from __future__ import annotations

import argparse
import io
import json
import re
from pathlib import Path
from typing import Any

import pymupdf
from PIL import Image

OBJECTS: list[dict[str, str]] = [
    {"id": "coffee", "label": "a cup of coffee", "ko": "커피 한 잔"},
    {"id": "cat", "label": "a cute cat", "ko": "귀여운 고양이"},
    {"id": "boy", "label": "boy with a basket of fruit", "ko": "과일 바구니를 든 소년"},
    {"id": "eiffel", "label": "eiffel tower", "ko": "에펠탑"},
    {"id": "sunflowers", "label": "sunflowers", "ko": "해바라기"},
    {"id": "pond", "label": "water-lily pond", "ko": "수련 연못"},
    {"id": "piano", "label": "young girls at the piano", "ko": "피아노 앞 소녀들"},
]

OBJECT_LABELS = [o["label"] for o in OBJECTS]


def slugify(text: str) -> str:
    """스타일명을 파일/URL에 안전한 슬러그로 변환한다."""
    slug = re.sub(r"[^a-z0-9]+", "-", text.lower()).strip("-")
    return slug or "style"


def is_watermark_line(line: str) -> bool:
    """PDF 워터마크 및 상단 헤더 텍스트 여부를 판별한다."""
    if "jehyunlee.github.io" in line:
        return True
    return line.startswith("2024.03.") and "Made by Jehyun LEE" in line


def parse_page_text(page: pymupdf.Page) -> dict[str, Any] | None:
    """단일 스타일 페이지에서 스타일명, 영/한 설명, 7개 Object별 revised prompt를 추출한다."""
    blocks = page.get_text("blocks")
    # y0, x0 순으로 정렬하되 워터마크 제외
    cleaned_lines: list[tuple[float, float, str]] = []
    for b in blocks:
        x0, y0, _x1, _y1, text, _block_no, block_type = b
        if block_type != 0:
            continue
        for raw_line in text.splitlines():
            s = raw_line.strip()
            if not s or is_watermark_line(s):
                continue
            cleaned_lines.append((y0, x0, s))

    # 'a cup of coffee'가 없으면 스타일 페이지가 아님
    labels_present = [t for _, _, t in cleaned_lines if t in OBJECT_LABELS]
    if "a cup of coffee" not in labels_present:
        return None

    # 상단(y0 < 125): 스타일명 + 영문/국문 설명
    header_lines = sorted(
        [(y0, x0, t) for y0, x0, t in cleaned_lines if y0 < 125],
        key=lambda item: (round(item[0], 1), item[1]),
    )
    style_name = header_lines[0][2] if header_lines else ""

    # 영문/국문 설명 분리 (한글 포함 여부로 구분)
    desc_en_parts: list[str] = []
    desc_ko_parts: list[str] = []
    for _, _, t in header_lines[1:]:
        if re.search(r"[가-힣]", t):
            desc_ko_parts.append(t)
        else:
            desc_en_parts.append(t)

    # 하단 테이블(y0 >= 250): 순차적으로 object 라벨이 나오면 해당 object의 revised prompt 수집
    table_lines: list[tuple[float, float, str]] = []
    for b in blocks:
        x0, y0, _x1, _y1, text, _block_no, block_type = b
        if block_type != 0 or y0 < 250:
            continue
        for raw_line in text.splitlines():
            s = raw_line.strip()
            if not s or is_watermark_line(s):
                continue
            table_lines.append((y0, x0, s))

    table_lines.sort(key=lambda item: (round(item[0], 1), item[1]))

    prompts_by_label: dict[str, list[str]] = {lbl: [] for lbl in OBJECT_LABELS}
    current_label: str | None = None
    for _y0, _x0, line_text in table_lines:
        if line_text in OBJECT_LABELS:
            current_label = line_text
        elif current_label is not None:
            prompts_by_label[current_label].append(line_text)

    return {
        "name": style_name,
        "description_en": " ".join(desc_en_parts).strip(),
        "description_ko": " ".join(desc_ko_parts).strip(),
        "prompts": {
            lbl: " ".join(parts).strip() for lbl, parts in prompts_by_label.items()
        },
    }


def extract_page_images(
    doc: pymupdf.Document,
    page: pymupdf.Page,
    slug: str,
    images_dir: Path,
    thumbs_dir: Path,
) -> dict[str, str]:
    """페이지 내 7개 생성 이미지를 x좌표 순으로 WebP 저장하고, 첫 번째 이미지(커피)의 썸네일을 생성한다."""
    raw_imgs = page.get_images(full=True)
    positioned: list[tuple[float, int]] = []
    for img in raw_imgs:
        xref = img[0]
        rects = page.get_image_rects(xref)
        if not rects:
            continue
        # 메인 7장 이미지 영역(y0 ~ 127)
        x0 = rects[0].x0
        positioned.append((x0, xref))

    positioned.sort(key=lambda item: item[0])
    if len(positioned) != len(OBJECTS):
        raise ValueError(f"{slug}: 이미지 개수 불일치 ({len(positioned)}개 발견)")

    style_img_dir = images_dir / slug
    style_img_dir.mkdir(parents=True, exist_ok=True)

    image_paths: dict[str, str] = {}
    for obj, (_x0, xref) in zip(OBJECTS, positioned, strict=True):
        base_img = doc.extract_image(xref)
        pil_img = Image.open(io.BytesIO(base_img["image"])).convert("RGB")

        out_path = style_img_dir / f"{obj['id']}.webp"
        pil_img.save(out_path, format="WEBP", quality=82, method=4)
        image_paths[obj["id"]] = f"assets/images/{slug}/{obj['id']}.webp"

        # 사이드바용 'a cup of coffee' 썸네일 (96x96)
        if obj["id"] == "coffee":
            thumb = pil_img.resize((96, 96), Image.Resampling.LANCZOS)
            thumb_path = thumbs_dir / f"{slug}.webp"
            thumb.save(thumb_path, format="WEBP", quality=78, method=4)

    return image_paths


def main() -> None:
    """PDF 전체를 순회하며 data/styles.json과 WebP 이미지를 생성한다."""
    parser = argparse.ArgumentParser(description="DALL·E-3 382 Styles PDF 추출기")
    parser.add_argument("--pdf", type=Path, required=True, help="원본 PDF 파일 경로")
    parser.add_argument(
        "--out", type=Path, default=Path("."), help="출력 프로젝트 루트 경로"
    )
    parser.add_argument(
        "--skip-images",
        action="store_true",
        help="이미지가 이미 추출되어 있을 때 이미지 인코딩을 건너뛰고 JSON만 재생성",
    )
    args = parser.parse_args()

    out_root: Path = args.out.resolve()
    data_dir = out_root / "data"
    images_dir = out_root / "assets" / "images"
    thumbs_dir = out_root / "assets" / "thumbs"
    data_dir.mkdir(parents=True, exist_ok=True)
    images_dir.mkdir(parents=True, exist_ok=True)
    thumbs_dir.mkdir(parents=True, exist_ok=True)

    doc = pymupdf.open(args.pdf)
    styles: list[dict[str, Any]] = []
    used_slugs: set[str] = set()
    missing_prompts = 0

    for page_idx in range(len(doc)):
        page = doc[page_idx]
        parsed = parse_page_text(page)
        if parsed is None:
            continue

        base_slug = slugify(parsed["name"])
        slug = base_slug
        counter = 2
        while slug in used_slugs:
            slug = f"{base_slug}-{counter}"
            counter += 1
        used_slugs.add(slug)

        if args.skip_images:
            image_paths = {
                obj["id"]: f"assets/images/{slug}/{obj['id']}.webp" for obj in OBJECTS
            }
        else:
            image_paths = extract_page_images(doc, page, slug, images_dir, thumbs_dir)

        first_char = parsed["name"][0].upper() if parsed["name"] else "#"
        letter = first_char if "A" <= first_char <= "Z" else "#"

        items: dict[str, dict[str, str]] = {}
        for obj in OBJECTS:
            lbl = obj["label"]
            oid = obj["id"]
            rev_prompt = parsed["prompts"].get(lbl, "")
            if not rev_prompt:
                missing_prompts += 1
            items[oid] = {
                "input_prompt": f"{lbl}, in style of {parsed['name']}, square aspect ratio",
                "revised_prompt": rev_prompt,
                "image": image_paths[oid],
            }

        styles.append(
            {
                "id": slug,
                "name": parsed["name"],
                "letter": letter,
                "page": page_idx + 1,
                "description_en": parsed["description_en"],
                "description_ko": parsed["description_ko"],
                "thumb": f"assets/thumbs/{slug}.webp",
                "items": items,
            }
        )

    # 알파벳 순(대소문자 무시)으로 정렬
    styles.sort(key=lambda s: s["name"].lower())

    payload = {
        "meta": {
            "title": "DALL·E 3 — 382 Styles Catalog",
            "source": "DALL·E-3_382styles_watermark.pdf",
            "author": "Jehyun LEE (Jehyun.lee@gmail.com)",
            "date": "2024-03-20",
            "total_styles": len(styles),
            "total_objects": len(OBJECTS),
        },
        "objects": OBJECTS,
        "styles": styles,
    }

    out_json = data_dir / "styles.json"
    out_json.write_text(
        json.dumps(payload, ensure_ascii=False, indent=2), encoding="utf-8"
    )

    print(
        f"추출 완료: {len(styles)}개 스타일 × {len(OBJECTS)}개 Object = {len(styles) * len(OBJECTS)}개 항목"
    )
    print(f"누락된 revised prompt 수: {missing_prompts}")
    print(f"저장 경로: {out_json} ({out_json.stat().st_size:,} bytes)")


if __name__ == "__main__":
    main()
