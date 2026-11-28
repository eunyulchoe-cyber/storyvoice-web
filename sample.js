// 샘플 그림책 '노란 우비 토리와 무지개 웅덩이' — 앱에 들어 있는 읽기 전용 책(저장소에 저장되지 않음).
// 그림은 StoryVoice가 무료 AI(FLUX.2 klein)로 그린 것, 낭독은 합성 음성(테스트용), 이야기는 직접 쓴 창작이에요.
export const SAMPLE_ID = "sample-tori";
export const SAMPLE_TITLE = "노란 우비 토리와 무지개 웅덩이";
let cache = null;
// 저장소가 글자 파일만 받을 수 있어 그림·낭독은 base64 글자 파일(.b64)로 들어 있고, 열 때 소리/그림으로 되돌림
const blobOf = async (name, type) => {
  const t = (await (await fetch(`sample/${name}.b64`)).text()).trim();
  const bin = atob(t); const u = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
  return new Blob([u], { type });
};
export async function loadSample() {
  if (cache) return cache;
  const meta = await (await fetch("sample/sample.json")).json();
  const [audio, ...imgs] = await Promise.all([
    blobOf("narration.mp3", "audio/mpeg"),
    ...meta.scenes.map((_, i) => blobOf(`${i + 1}.webp`, "image/webp")),
  ]);
  cache = {
    id: SAMPLE_ID, sample: true, title: meta.title, createdAt: 0, duration: meta.duration, timingMode: "timestamps", audio,
    scenes: meta.scenes.map((s, i) => ({ ko: s.ko, start: s.start, end: s.end, image: imgs[i] })),
  };
  return cache;
}

// 표지·안내 화면용 그림: <img data-sample="1"> 처럼 쓰면 열릴 때 그림을 채워 줌
const urls = {};
export function sampleUrl(n) {
  if (!urls[n]) urls[n] = blobOf(`${n}.webp`, "image/webp").then((b) => URL.createObjectURL(b));
  return urls[n];
}
export function hydrateSampleImages(root = document) {
  root.querySelectorAll("img[data-sample]:not([src])").forEach(async (im) => { try { im.src = await sampleUrl(im.dataset.sample); } catch {} });
}
