"use client";

/**
 * 시험 범위 사진 인식 (OCR).
 *
 * public/vocabulary.html(영어단어 OCR)과 완전히 같은 파이프라인을 쓴다:
 * Tesseract.js를 CDN에서 로드 → 캔버스로 그레이스케일+대비 강화 전처리
 * (뒷장 글씨 비침 제거) → kor+eng 인식. 정적 파일(public/)과 앱 번들은
 * 별개 실행 컨텍스트라 코드를 import로 공유할 수 없어 이 파일이 TS 사본이다.
 *
 * npm 패키지 대신 CDN을 쓰는 이유: tesseract.js 코어+워커+언어데이터가
 * 수십MB라 정적 export 빌드에 그대로 넣고 싶지 않다. vocabulary.html이
 * 이미 이 방식으로 문제를 풀어놨으므로 그대로 따른다.
 */

const TESSERACT_SRC =
  "https://cdnjs.cloudflare.com/ajax/libs/tesseract.js/5.1.0/tesseract.min.js";

declare global {
  interface Window {
    Tesseract?: {
      recognize: (
        image: HTMLCanvasElement | File,
        lang: string,
        options?: { logger?: (m: { status: string; progress: number }) => void }
      ) => Promise<{ data: { text: string } }>;
    };
  }
}

let loading: Promise<void> | null = null;

/** Tesseract.js를 최초 1회만 CDN에서 로드한다 (이후 호출은 즉시 resolve). */
export function loadTesseract(): Promise<void> {
  if (typeof window === "undefined") return Promise.reject(new Error("브라우저에서만 동작해요"));
  if (window.Tesseract) return Promise.resolve();
  if (loading) return loading;
  loading = new Promise((resolve, reject) => {
    const s = document.createElement("script");
    s.src = TESSERACT_SRC;
    s.onload = () => resolve();
    s.onerror = () => reject(new Error("OCR 모듈을 불러오지 못했어요. 네트워크를 확인해 주세요"));
    document.head.appendChild(s);
  });
  return loading;
}

/**
 * 그레이스케일 + 대비 강화 전처리 (vocabulary.html의 preprocess()와 동일 로직).
 * 학습지 뒷장 글씨 비침을 줄이고 OCR이 더 잘 읽도록 만든다.
 */
export function preprocessForOcr(file: File, maxW = 1700): Promise<HTMLCanvasElement> {
  return new Promise((resolve, reject) => {
    if (!file.type.startsWith("image/")) {
      reject(new Error("이미지 파일만 올릴 수 있어요 (사진/캡처)"));
      return;
    }
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("파일을 읽지 못했어요"));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error("이미지를 열지 못했어요"));
      img.onload = () => {
        const scale = img.width > maxW ? maxW / img.width : 1;
        const w = Math.round(img.width * scale);
        const h = Math.round(img.height * scale);
        const canvas = document.createElement("canvas");
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          reject(new Error("이미지를 처리하지 못했어요"));
          return;
        }
        ctx.drawImage(img, 0, 0, w, h);
        const d = ctx.getImageData(0, 0, w, h);
        const px = d.data;
        for (let i = 0; i < px.length; i += 4) {
          const g = px[i] * 0.3 + px[i + 1] * 0.59 + px[i + 2] * 0.11;
          let v = (g - 140) * 1.9 + 140; // stretch contrast around mid-gray
          v = v < 0 ? 0 : v > 255 ? 255 : v;
          px[i] = px[i + 1] = px[i + 2] = v;
        }
        ctx.putImageData(d, 0, 0);
        resolve(canvas);
      };
      img.src = reader.result as string;
    };
    reader.readAsDataURL(file);
  });
}

/**
 * OCR 원문 → 시험 범위 줄 목록. 단어장 OCR과 달리 영/한 페어 구조를
 * 강제하지 않는다 — 범위는 "삼각비", "p.111~135"처럼 자유 텍스트라
 * 과도하게 걸러내면 진짜 항목까지 날아간다. 체크박스/불릿/번호 매김
 * 기호만 정리하고, 1글자짜리 잡음만 버린다.
 */
export function parseScopeOcr(text: string): string[] {
  return text
    .split(/\r?\n/)
    .map((line) =>
      line
        .replace(/[□■☐▢◻◼]/g, " ") // 체크박스 기호
        .replace(/^[\s\-•*·]+/, "") // 불릿
        .replace(/^[0-9]{1,2}[.)]\s*/, "") // "1. " "2) "
        .replace(/^[①②③④⑤⑥⑦⑧⑨⑩]\s*/, "") // 원문자
        .trim()
    )
    .filter((l) => l.length >= 2);
}

export interface OcrResult {
  lines: string[];
  previewUrl: string;
}

/**
 * 사진 파일 → 인식된 줄 목록. 실패해도 throw하지 않고 lines: []로
 * 돌려준다 — 호출부에서 "읽기에 실패했어요. 직접 입력해도 돼요" 안내로
 * 처리하기 위함.
 */
export async function recognizeScope(
  file: File,
  onProgress?: (pct: number, message: string) => void
): Promise<OcrResult> {
  const previewUrl = URL.createObjectURL(file);
  try {
    onProgress?.(5, "사진 정리하는 중…");
    await loadTesseract();
    const canvas = await preprocessForOcr(file);
    onProgress?.(10, "글자 읽는 중… 0%");
    const { data } = await window.Tesseract!.recognize(canvas, "kor+eng", {
      logger: (m) => {
        if (m.status === "recognizing text") {
          const pct = 10 + m.progress * 90;
          onProgress?.(pct, `글자 읽는 중… ${Math.round(m.progress * 100)}%`);
        }
      },
    });
    return { lines: parseScopeOcr(data.text), previewUrl };
  } catch {
    return { lines: [], previewUrl };
  }
}
