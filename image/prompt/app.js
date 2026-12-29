/**
 * Image Promptor (Gemini) — 382 Styles & 7 Objects 프롬프트 탐색기
 * data/styles.json을 로드하여 알파벳순 스타일 목록('a cup of coffee' 대표 썸네일 포함),
 * 7개 Object 전환, Input/Revised Prompt 출력 및 복사 기능을 제공한다.
 */

const ALPHABET = ["#", ..."ABCDEFGHIJKLMNOPQRSTUVWXYZ"];

const state = {
  objects: [],
  styles: [],
  filteredStyles: [],
  activeStyleId: null,
  activeObjectId: "coffee",
  searchQuery: "",
  customSubject: "",
  customAspect: "square aspect ratio",
};

const el = {
  statusSummary: document.getElementById("statusSummary"),
  randomStyleBtn: document.getElementById("randomStyleBtn"),
  mobileMenuBtn: document.getElementById("mobileMenuBtn"),
  sidebar: document.getElementById("sidebar"),
  sidebarBackdrop: document.getElementById("sidebarBackdrop"),
  styleSearch: document.getElementById("styleSearch"),
  styleCount: document.getElementById("styleCount"),
  alphaBar: document.getElementById("alphaBar"),
  styleList: document.getElementById("styleList"),
  activeStyleName: document.getElementById("activeStyleName"),
  activeStyleDescKo: document.getElementById("activeStyleDescKo"),
  activeStyleDescEn: document.getElementById("activeStyleDescEn"),
  prevStyleBtn: document.getElementById("prevStyleBtn"),
  nextStyleBtn: document.getElementById("nextStyleBtn"),
  objectStrip: document.getElementById("objectStrip"),
  artworkFrame: document.getElementById("artworkFrame"),
  resultImage: document.getElementById("resultImage"),
  captionStyle: document.getElementById("captionStyle"),
  captionObject: document.getElementById("captionObject"),
  downloadImgBtn: document.getElementById("downloadImgBtn"),
  inputPromptText: document.getElementById("inputPromptText"),
  revisedPromptText: document.getElementById("revisedPromptText"),
  revisedWordCount: document.getElementById("revisedWordCount"),
  pdfPageBadge: document.getElementById("pdfPageBadge"),
  copyInputBtn: document.getElementById("copyInputBtn"),
  copyRevisedBtn: document.getElementById("copyRevisedBtn"),
  lightbox: document.getElementById("lightbox"),
  lightboxImg: document.getElementById("lightboxImg"),
  lightboxCaption: document.getElementById("lightboxCaption"),
  lightboxClose: document.getElementById("lightboxClose"),
  builderStyleBadge: document.getElementById("builderStyleBadge"),
  builderObjectBadge: document.getElementById("builderObjectBadge"),
  customDetailedTitle: document.getElementById("customDetailedTitle"),
  customSubjectInput: document.getElementById("customSubjectInput"),
  clearSubjectBtn: document.getElementById("clearSubjectBtn"),
  customOutputArea: document.getElementById("customOutputArea"),
  customBasicPrompt: document.getElementById("customBasicPrompt"),
  customDetailedPrompt: document.getElementById("customDetailedPrompt"),
  copyCustomBasicBtn: document.getElementById("copyCustomBasicBtn"),
  copyCustomDetailedBtn: document.getElementById("copyCustomDetailedBtn"),
};

/** 데이터 로드 및 앱 초기화 */
async function init() {
  try {
    const res = await fetch("data/styles.json");
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();

    state.objects = data.objects;
    // 알파벳 순 보장
    state.styles = [...data.styles].sort((a, b) =>
      a.name.localeCompare(b.name, "en", { sensitivity: "base" })
    );
    state.filteredStyles = state.styles;

    el.statusSummary.textContent = `${state.styles.length} Styles × ${state.objects.length} Objects`;

    // URL 해시 복원 (#style-id/object-id)
    restoreFromHash();
    if (!state.activeStyleId && state.styles.length > 0) {
      state.activeStyleId = state.styles[0].id;
    }

    renderAlphaBar();
    renderStyleList();
    renderStage();
    bindEvents();
  } catch (err) {
    console.error("데이터 로드 실패:", err);
    el.statusSummary.textContent = "데이터 로드 실패";
    el.styleList.innerHTML = `<div class="empty-state">data/styles.json을 불러오지 못했습니다.<br/>로컬 HTTP 서버로 실행해 주세요.</div>`;
  }
}

/** URL 해시에서 선택된 스타일과 오브젝트를 복원한다. */
function restoreFromHash() {
  const hash = window.location.hash.replace(/^#/, "");
  if (!hash) return;
  const [styleId, objId] = hash.split("/");
  if (styleId && state.styles.some((s) => s.id === styleId)) {
    state.activeStyleId = styleId;
  }
  if (objId && state.objects.some((o) => o.id === objId)) {
    state.activeObjectId = objId;
  }
}

/** 현재 선택 상태를 URL 해시에 반영한다. */
function syncHash() {
  if (!state.activeStyleId) return;
  const target = `#${state.activeStyleId}/${state.activeObjectId}`;
  if (window.location.hash !== target) {
    history.replaceState(null, "", target);
  }
}

/** 알파벳 빠른 이동 바를 렌더링한다. */
function renderAlphaBar() {
  const availableLetters = new Set(state.filteredStyles.map((s) => s.letter));
  el.alphaBar.innerHTML = "";
  for (const ch of ALPHABET) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "alpha-btn";
    btn.textContent = ch;
    btn.disabled = !availableLetters.has(ch);
    btn.title = `${ch} 섹션으로 이동`;
    btn.addEventListener("click", () => {
      const divider = el.styleList.querySelector(`[data-letter="${ch}"]`);
      if (divider) {
        divider.scrollIntoView({ behavior: "smooth", block: "start" });
      }
    });
    el.alphaBar.appendChild(btn);
  }
}

/** 좌측 382개 알파벳순 스타일 목록을 렌더링한다 ('a cup of coffee' 썸네일 포함). */
function renderStyleList() {
  el.styleCount.textContent = String(state.filteredStyles.length);
  el.styleList.innerHTML = "";

  if (state.filteredStyles.length === 0) {
    el.styleList.innerHTML = `<div class="empty-state">검색어와 일치하는 스타일이 없습니다.</div>`;
    return;
  }

  const frag = document.createDocumentFragment();
  let currentLetter = null;

  for (const style of state.filteredStyles) {
    if (style.letter !== currentLetter) {
      currentLetter = style.letter;
      const divider = document.createElement("div");
      divider.className = "letter-divider";
      divider.dataset.letter = currentLetter;
      divider.textContent = currentLetter;
      frag.appendChild(divider);
    }

    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "style-item" + (style.id === state.activeStyleId ? " active" : "");
    btn.dataset.styleId = style.id;
    btn.setAttribute("role", "option");
    btn.setAttribute("aria-selected", String(style.id === state.activeStyleId));

    const img = document.createElement("img");
    img.className = "style-thumb";
    img.src = style.thumb;
    img.alt = `${style.name} — a cup of coffee`;
    img.loading = "lazy";
    img.decoding = "async";
    img.width = 46;
    img.height = 46;

    const meta = document.createElement("div");
    meta.className = "style-item-meta";

    const nameSpan = document.createElement("span");
    nameSpan.className = "style-item-name";
    nameSpan.textContent = style.name;

    const descSpan = document.createElement("span");
    descSpan.className = "style-item-desc";
    descSpan.textContent = style.description_ko || style.description_en;

    meta.append(nameSpan, descSpan);
    btn.append(img, meta);

    btn.addEventListener("click", () => {
      selectStyle(style.id);
      closeMobileSidebar();
    });

    frag.appendChild(btn);
  }

  el.styleList.appendChild(frag);
}

/** 우측 스테이지(스타일 설명, 7개 Object 스트립, 이미지 및 프롬프트)를 렌더링한다. */
function renderStage() {
  const style = state.styles.find((s) => s.id === state.activeStyleId);
  if (!style) return;

  el.activeStyleName.textContent = style.name;
  el.activeStyleDescKo.textContent = style.description_ko || "";
  el.activeStyleDescEn.textContent = style.description_en || "";

  // 7개 Object 선택 카드 렌더링
  el.objectStrip.innerHTML = "";
  for (const obj of state.objects) {
    const item = style.items[obj.id];
    const card = document.createElement("button");
    card.type = "button";
    card.className = "object-card" + (obj.id === state.activeObjectId ? " active" : "");
    card.setAttribute("role", "tab");
    card.setAttribute("aria-selected", String(obj.id === state.activeObjectId));

    const img = document.createElement("img");
    img.src = item.image;
    img.alt = `${style.name} — ${obj.label}`;
    img.loading = "lazy";
    img.decoding = "async";

    const label = document.createElement("span");
    label.className = "object-card-label";
    label.textContent = obj.label;

    const ko = document.createElement("span");
    ko.className = "object-card-ko";
    ko.textContent = obj.ko;

    card.append(img, label, ko);
    card.addEventListener("click", () => selectObject(obj.id));
    el.objectStrip.appendChild(card);
  }

  renderActiveResult(style);
  renderCustomPrompt(style);
  syncHash();
}

/** Object별 원문 고유 명사/세부 묘사 패턴 (참고 프롬프트 치환 및 스타일 문장 추출용) */
const OBJECT_PATTERNS = {
  coffee: {
    subjectRe: /\b(a cup of coffee|the coffee cup|a coffee cup|coffee cup|the cup)\b/gi,
    specificRe: /\b(espresso|steam|saucer|caffeine|latte|mug|coffee beans?)\b/i,
  },
  cat: {
    subjectRe: /\b(a cute cat|a charming feline figure|the charming feline|a feline|the cat|a cat|kitten)\b/gi,
    specificRe: /\b(whiskers|paws|feline|fluffy fur|coat|ears|tail|meow)\b/i,
  },
  boy: {
    subjectRe: /\b(a young boy|the young boy|boy with a basket of fruit|the boy|a male child|the child)\b/gi,
    specificRe: /\b(apples|oranges|bananas|grapes|wicker basket|basket of fruit|fruits|caucasian|asian descent)\b/i,
  },
  eiffel: {
    subjectRe: /\b(the eiffel tower|eiffel tower|the iconic french structure|the tower)\b/gi,
    specificRe: /\b(iron lattice|parisian|paris|french structure|lattice structure)\b/i,
  },
  sunflowers: {
    subjectRe: /\b(a bunch of sunflowers|the sunflowers|sunflowers|the flowers)\b/gi,
    specificRe: /\b(petals|stems|seeds|blooms of sunflower)\b/i,
  },
  pond: {
    subjectRe: /\b(monet'?s famous water-lily pond|the water-lily pond|a water-lily pond|water-lily pond|the tranquil pond|the pond)\b/gi,
    specificRe: /\b(lily pads|water lilies|water-lilies|monet|floating green lilies|blossomed flowers)\b/i,
  },
  piano: {
    subjectRe: /\b(two young girls|young girls at the piano|the two girls|the girls)\b/gi,
    specificRe: /\b(piano stool|black and white keys|melody|hispanic|middle-eastern|south asian|blonde hair|curly brown hair|grand piano|piano)\b/i,
  },
};

/**
 * 선택한 Object의 Revised Prompt에서 스타일·구도·조명·질감 표현을 추출하고
 * 사용자 주제(subject)와 화면 비율(aspect)에 맞게 자연스럽게 재구성한다.
 */
function buildAdaptedPrompt(style, obj, refPrompt, subject, aspect) {
  const cleanAspect = aspect.trim();
  const descEn = (style.description_en || "").trim();
  const pattern = OBJECT_PATTERNS[obj.id];

  // 참고 프롬프트가 없으면 스타일 설명 기반 폴백
  if (!refPrompt || !refPrompt.trim()) {
    const styleLine = descEn
      ? `Embody the visual language of ${style.name}: ${descEn}`
      : `Embody the distinctive visual language, palette, and textures of ${style.name}.`;
    return `Create an image of ${subject}, rendered in the style of ${style.name} (${cleanAspect}). ${styleLine}`;
  }

  // 비율 표현을 사용자 선택 비율로 치환 (중복 관사 방지)
  const aspectNormalized = refPrompt
    .replace(/\b(perfect\s+)?square(-shaped)?\s+(aspect ratio|frame|format|canvas)\b/gi, cleanAspect)
    .replace(/\bequilateral boundaries\b/gi, `${cleanAspect} framing`);

  // 문장 단위로 분리하여 스타일/분위기/구도 중심 문장을 선별하고 주제를 치환
  const sentences = aspectNormalized
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter(Boolean);

  const styleCueRe =
    /\b(style|aesthetic|color|palette|light|lighting|shadow|texture|composition|mood|atmosphere|depth|line|brush|contrast|tone|shading|perspective|detail|illusion|vivid|vibrant|soft|bold|minimal|geometric|abstract|dynamic|serene|visual|artwork|painting|illustration|render|frame|aspect ratio|background|surface|pattern)\b/i;

  const adaptedSentences = [];
  for (let i = 0; i < sentences.length; i++) {
    let s = sentences[i];
    const hasStyleCue = styleCueRe.test(s);
    const hasObjectSpecifics = pattern ? pattern.specificRe.test(s) : false;

    // 첫 문장이거나 스타일 키워드가 풍부한 문장 우선 채택 (원본 피사체 고유 소품만 나열한 문장은 제외)
    if (i === 0 || (hasStyleCue && !hasObjectSpecifics)) {
      if (pattern) {
        s = s.replace(pattern.subjectRe, subject);
      }
      s = s.charAt(0).toUpperCase() + s.slice(1);
      adaptedSentences.push(s);
    } else if (hasStyleCue && hasObjectSpecifics && adaptedSentences.length < 2) {
      // 문장이 부족할 경우 스타일 표현을 보존하면서 피사체 치환
      if (pattern) {
        s = s.replace(pattern.subjectRe, subject);
      }
      s = s.charAt(0).toUpperCase() + s.slice(1);
      adaptedSentences.push(s);
    }
  }

  const styleBody = adaptedSentences.join(" ");

  // 참고 문장이 이미 주제를 자연스럽게 포함하고 있으면 중복 서두 없이 바로 출력
  if (styleBody && styleBody.toLowerCase().includes(subject.toLowerCase())) {
    const hasAspect = styleBody.toLowerCase().includes(cleanAspect.toLowerCase());
    return hasAspect ? styleBody : `${styleBody} Compose the scene in a ${cleanAspect}.`;
  }
  const header = `Create an image of ${subject}, rendered in the style of ${style.name} with a ${cleanAspect}.`;
  const descClause = descEn ? `${descEn} ` : "";
  return `${header} ${descClause}${styleBody}`.trim();
}

/** 사용자 입력 주제 + 선택된 스타일 + 선택된 Object의 Revised Prompt를 참고해 기본/확장 프롬프트를 생성한다. */
function renderCustomPrompt(style) {
  const obj = state.objects.find((o) => o.id === state.activeObjectId) || state.objects[0];
  el.builderStyleBadge.textContent = style.name;
  el.builderObjectBadge.textContent = `${obj.label} (${obj.ko})`;
  el.customDetailedTitle.textContent = `확장 프롬프트 (스타일 특징 반영 · ${obj.ko} 프롬프트 참고)`;

  const subject = state.customSubject.trim();
  if (!subject) {
    el.customOutputArea.hidden = true;
    return;
  }

  el.customOutputArea.hidden = false;
  const basic = `${subject}, in style of ${style.name}, ${state.customAspect}`;
  el.customBasicPrompt.textContent = basic;

  const refItem = style.items[obj.id];
  const refPrompt = refItem ? refItem.revised_prompt : "";
  el.customDetailedPrompt.textContent = buildAdaptedPrompt(
    style,
    obj,
    refPrompt,
    subject,
    state.customAspect
  );
}

/** 현재 선택된 스타일 + Object의 이미지와 프롬프트를 출력한다. */
function renderActiveResult(style) {
  const obj = state.objects.find((o) => o.id === state.activeObjectId) || state.objects[0];
  const item = style.items[obj.id];
  if (!item) return;

  el.resultImage.src = item.image;
  el.resultImage.alt = `${style.name} 스타일의 ${obj.label} 생성 이미지`;

  el.captionStyle.textContent = style.name;
  el.captionObject.textContent = `${obj.label} (${obj.ko})`;

  el.downloadImgBtn.href = item.image;
  el.downloadImgBtn.download = `${style.id}_${obj.id}.webp`;

  el.inputPromptText.textContent = item.input_prompt;
  el.revisedPromptText.textContent = item.revised_prompt || "(원본 PDF에 revised prompt 텍스트가 없습니다.)";

  const words = item.revised_prompt ? item.revised_prompt.trim().split(/\s+/).length : 0;
  el.revisedWordCount.textContent = `${words} words · ${item.revised_prompt.length} chars`;
  el.pdfPageBadge.textContent = `PDF p.${style.page}`;
}

/** 스타일을 전환한다. */
function selectStyle(styleId, scrollIntoView = false) {
  if (state.activeStyleId === styleId) return;
  state.activeStyleId = styleId;

  // 사이드바 활성 상태만 빠르게 갱신
  const prevActive = el.styleList.querySelector(".style-item.active");
  if (prevActive) {
    prevActive.classList.remove("active");
    prevActive.setAttribute("aria-selected", "false");
  }
  const nextActive = el.styleList.querySelector(`[data-style-id="${styleId}"]`);
  if (nextActive) {
    nextActive.classList.add("active");
    nextActive.setAttribute("aria-selected", "true");
    if (scrollIntoView) {
      nextActive.scrollIntoView({ behavior: "smooth", block: "nearest" });
    }
  }

  renderStage();
}

/** Object를 전환한다. */
function selectObject(objId) {
  if (state.activeObjectId === objId) return;
  state.activeObjectId = objId;
  renderStage();
}

/** 이전/다음 스타일로 이동한다. */
function stepStyle(delta) {
  const list = state.filteredStyles;
  if (list.length === 0) return;
  const idx = list.findIndex((s) => s.id === state.activeStyleId);
  const nextIdx = idx === -1 ? 0 : (idx + delta + list.length) % list.length;
  selectStyle(list[nextIdx].id, true);
}

/** 이전/다음 Object로 이동한다. */
function stepObject(delta) {
  const idx = state.objects.findIndex((o) => o.id === state.activeObjectId);
  const nextIdx = (idx + delta + state.objects.length) % state.objects.length;
  selectObject(state.objects[nextIdx].id);
}

/** 클립보드 복사 및 버튼 피드백 */
async function copyText(text, button) {
  try {
    await navigator.clipboard.writeText(text);
    const original = button.textContent;
    button.textContent = "복사됨";
    button.classList.add("copied");
    setTimeout(() => {
      button.textContent = original;
      button.classList.remove("copied");
    }, 1400);
  } catch {
    button.textContent = "복사 실패";
  }
}

function openMobileSidebar() {
  el.sidebar.classList.add("open");
  el.sidebarBackdrop.hidden = false;
}

function closeMobileSidebar() {
  el.sidebar.classList.remove("open");
  el.sidebarBackdrop.hidden = true;
}

function openLightbox() {
  const style = state.styles.find((s) => s.id === state.activeStyleId);
  const obj = state.objects.find((o) => o.id === state.activeObjectId);
  if (!style || !obj) return;
  el.lightboxImg.src = style.items[obj.id].image;
  el.lightboxImg.alt = `${style.name} — ${obj.label}`;
  el.lightboxCaption.textContent = `${style.name} — ${obj.label} (${obj.ko})`;
  el.lightbox.hidden = false;
}

function closeLightbox() {
  el.lightbox.hidden = true;
}

/** 이벤트 리스너 바인딩 */
function bindEvents() {
  // 실시간 검색 필터
  el.styleSearch.addEventListener("input", (e) => {
    const q = e.target.value.trim().toLowerCase();
    state.searchQuery = q;
    state.filteredStyles = q
      ? state.styles.filter(
          (s) =>
            s.name.toLowerCase().includes(q) ||
            (s.description_ko && s.description_ko.toLowerCase().includes(q)) ||
            (s.description_en && s.description_en.toLowerCase().includes(q))
        )
      : state.styles;
    renderAlphaBar();
    renderStyleList();
  });

  // 랜덤 스타일
  el.randomStyleBtn.addEventListener("click", () => {
    const pool = state.filteredStyles.length > 0 ? state.filteredStyles : state.styles;
    const picked = pool[Math.floor(Math.random() * pool.length)];
    if (picked) selectStyle(picked.id, true);
  });

  el.prevStyleBtn.addEventListener("click", () => stepStyle(-1));
  el.nextStyleBtn.addEventListener("click", () => stepStyle(1));

  el.copyInputBtn.addEventListener("click", () =>
    copyText(el.inputPromptText.textContent, el.copyInputBtn)
  );
  el.copyRevisedBtn.addEventListener("click", () =>
    copyText(el.revisedPromptText.textContent, el.copyRevisedBtn)
  );

  // 라이트박스
  el.artworkFrame.addEventListener("click", openLightbox);
  el.artworkFrame.addEventListener("keydown", (e) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      openLightbox();
    }
  });
  el.lightboxClose.addEventListener("click", closeLightbox);
  el.lightbox.addEventListener("click", (e) => {
    if (e.target === el.lightbox) closeLightbox();
  });

  // 모바일 사이드바
  el.mobileMenuBtn.addEventListener("click", openMobileSidebar);
  el.sidebarBackdrop.addEventListener("click", closeMobileSidebar);

  // 나만의 주제 프롬프트 생성기
  el.customSubjectInput.addEventListener("input", (e) => {
    state.customSubject = e.target.value;
    const style = state.styles.find((s) => s.id === state.activeStyleId);
    if (style) renderCustomPrompt(style);
  });

  el.clearSubjectBtn.addEventListener("click", () => {
    state.customSubject = "";
    el.customSubjectInput.value = "";
    const style = state.styles.find((s) => s.id === state.activeStyleId);
    if (style) renderCustomPrompt(style);
    el.customSubjectInput.focus();
  });

  document.querySelectorAll(".aspect-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll(".aspect-btn").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      state.customAspect = btn.dataset.aspect;
      const style = state.styles.find((s) => s.id === state.activeStyleId);
      if (style) renderCustomPrompt(style);
    });
  });

  document.querySelectorAll(".chip-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.customSubject = btn.dataset.subject;
      el.customSubjectInput.value = state.customSubject;
      const style = state.styles.find((s) => s.id === state.activeStyleId);
      if (style) renderCustomPrompt(style);
    });
  });

  el.copyCustomBasicBtn.addEventListener("click", () =>
    copyText(el.customBasicPrompt.textContent, el.copyCustomBasicBtn)
  );
  el.copyCustomDetailedBtn.addEventListener("click", () =>
    copyText(el.customDetailedPrompt.textContent, el.copyCustomDetailedBtn)
  );

  // 키보드 단축키 (입력창 포커스 중 제외)
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      closeLightbox();
      closeMobileSidebar();
      return;
    }
    if (
      document.activeElement === el.styleSearch ||
      document.activeElement === el.customSubjectInput
    ) {
      return;
    }
    if (e.key === "ArrowLeft") {
      e.preventDefault();
      stepObject(-1);
    } else if (e.key === "ArrowRight") {
      e.preventDefault();
      stepObject(1);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      stepStyle(-1);
    } else if (e.key === "ArrowDown") {
      e.preventDefault();
      stepStyle(1);
    } else if (e.key === "r" || e.key === "R") {
      el.randomStyleBtn.click();
    }
  });
}

init();
