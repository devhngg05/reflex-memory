/**
 * Âm thanh hiệu ứng Reflex Academy – Web Audio API thuần, không thư viện.
 *
 * - playCorrect(combo, fast) : tiếng "ting" cao dần theo chuỗi Combo.
 * - playWrong()              : tiếng trầm ngắn khi trả lời sai.
 * - playTick()               : tích tắc nhẹ cho 3 giây cuối Đấu trường.
 * - playComboUp(multiplier)  : báo mốc Combo x2 / x3 / x5.
 *
 * Trạng thái bật/tắt lưu ở localStorage và phát CustomEvent để Header
 * cập nhật icon ngay lập tức mà không cần reload trang.
 */

const STORAGE_KEY = "reflex-academy:sound-muted";
export const MUTE_EVENT = "reflex-academy:sound-changed";

/** Tần số gốc nốt "ting" (A5 ≈ 880Hz – trong trẻo, dễ nghe). */
const BASE_TING_HZ = 880;
/** Mỗi bậc Combo nâng thêm một quãng; tối đa 8 bậc để không chói tai. */
const COMBO_STEP_HZ = 60;
const MAX_COMBO_STEPS = 8;
/** Các mốc combo được phát tiếng báo riêng. */
const COMBO_MILESTONES = [2, 3, 5, 10] as const;
const DEFAULT_VOLUME = 0.35;

type AudioWindow = Window & { webkitAudioContext?: typeof AudioContext };

let context: AudioContext | null = null;
let masterGain: GainNode | null = null;
let muted = readStoredMuted();
let storageListenerBound = false;

function isBrowser() {
  return typeof window !== "undefined";
}

function readStoredMuted(): boolean {
  if (!isBrowser()) return false;
  try {
    return window.localStorage.getItem(STORAGE_KEY) === "true";
  } catch {
    return false;
  }
}

function persistMuted(value: boolean) {
  if (!isBrowser()) return;
  try {
    window.localStorage.setItem(STORAGE_KEY, String(value));
  } catch {
    /* localStorage bị chặn (chế độ riêng tư) – vẫn giữ state trong RAM. */
  }
}

function applyMuted() {
  if (!masterGain || !context) return;
  masterGain.gain.setTargetAtTime(muted ? 0 : DEFAULT_VOLUME, context.currentTime, 0.01);
}

/**
 * Khởi tạo AudioContext. Phải gọi trong một sự kiện người dùng
 * (click/keydown) để trình duyệt cho phép phát âm thanh.
 */
export function initAudioContext(): AudioContext | null {
  if (!isBrowser()) return null;

  if (!context) {
    const Ctor = window.AudioContext ?? (window as AudioWindow).webkitAudioContext;
    if (!Ctor) return null;
    try {
      context = new Ctor();
    } catch {
      return null;
    }
    masterGain = context.createGain();
    masterGain.gain.value = DEFAULT_VOLUME;
    masterGain.connect(context.destination);
  }

  if (context.state === "suspended") {
    void context.resume().catch(() => undefined);
  }

  // Đồng bộ khi tab khác đổi trạng thái tắt/bật.
  if (!storageListenerBound) {
    storageListenerBound = true;
    window.addEventListener("storage", (event) => {
      if (event.key !== STORAGE_KEY) return;
      muted = event.newValue === "true";
      applyMuted();
      window.dispatchEvent(new CustomEvent<boolean>(MUTE_EVENT, { detail: muted }));
    });
  }

  applyMuted();
  return context;
}

/**
 * Phát một nốt ngắn với đường bao ADSR rút gọn.
 * @param frequency tần số (Hz)
 * @param duration giây
 * @param type dạng sóng
 * @param peak biên độ đỉnh (0–1)
 * @param startAt độ trễ so với hiện tại (giây)
 */
function tone(
  frequency: number,
  duration: number,
  type: OscillatorType = "sine",
  peak = 0.8,
  startAt = 0,
) {
  const ctx = initAudioContext();
  if (!ctx || !masterGain || muted) return;

  const start = ctx.currentTime + startAt;
  const osc = ctx.createOscillator();
  const env = ctx.createGain();

  osc.type = type;
  osc.frequency.setValueAtTime(frequency, start);

  env.gain.setValueAtTime(0.0001, start);
  env.gain.exponentialRampToValueAtTime(peak, start + 0.012);
  env.gain.exponentialRampToValueAtTime(0.0001, start + duration);

  osc.connect(env);
  env.connect(masterGain);

  osc.start(start);
  osc.stop(start + duration + 0.02);
}

/**
 * Tiếng "ting" khi trả lời đúng – tần số tăng dần theo Combo.
 * @param combo chuỗi đúng liên tiếp hiện tại (1, 2, 3, …)
 * @param fast  trả lời ≤ 8 giây → thêm nốt phụ trong trẻo
 */
export function playCorrect(combo = 1, fast = false) {
  const step = Math.min(Math.max(combo - 1, 0), MAX_COMBO_STEPS);
  const root = BASE_TING_HZ + step * COMBO_STEP_HZ;

  tone(root, 0.16, "sine", 0.75);
  // Quãng ba phía trên làm tiếng "ting" dày và rõ hơn.
  tone(root * 1.5, 0.12, "triangle", 0.35, 0.015);

  if (fast) {
    // Nốt phụ ngắn, cao hơn – cảm giác "búng tay" khi phản xạ nhanh.
    tone(root * 2, 0.09, "sine", 0.3, 0.05);
  }
}

/** Tiếng trầm khi trả lời sai: cú "bụp" 190Hz trượt xuống 110Hz. */
export function playWrong() {
  const ctx = initAudioContext();
  if (!ctx || !masterGain || muted) return;

  const start = ctx.currentTime;
  const osc = ctx.createOscillator();
  const env = ctx.createGain();

  osc.type = "triangle";
  osc.frequency.setValueAtTime(190, start);
  osc.frequency.exponentialRampToValueAtTime(110, start + 0.22);

  env.gain.setValueAtTime(0.0001, start);
  env.gain.exponentialRampToValueAtTime(0.55, start + 0.015);
  env.gain.exponentialRampToValueAtTime(0.0001, start + 0.26);

  osc.connect(env);
  env.connect(masterGain);
  osc.start(start);
  osc.stop(start + 0.28);
}

/** Tiếng tích tắc nhẹ – 3 giây cuối của Đấu trường 60s. */
export function playTick() {
  tone(1200, 0.05, "square", 0.18);
}

/** Tiếng "bụp" nhẹ khi chọn một đáp án (chưa biết đúng/sai). */
export function playSelect() {
  tone(660, 0.06, "sine", 0.28);
}

/** Tên hiệu ứng âm thanh dùng chung cho player. */
export type SoundName = "correct" | "wrong" | "tick" | "select" | "combo";

/**
 * Dispatcher một cửa cho UI: chọn hiệu ứng bằng tên thay vì import từng hàm.
 * @param name tên hiệu ứng
 * @param combo chuỗi đúng liên tiếp (cho "correct"/"combo")
 * @param fast trả lời ≤ 8 giây (cho "correct")
 */
export function playSound(name: SoundName, combo = 1, fast = false) {
  switch (name) {
    case "correct":
      playCorrect(combo, fast);
      return;
    case "wrong":
      playWrong();
      return;
    case "tick":
      playTick();
      return;
    case "select":
      playSelect();
      return;
    case "combo":
      playComboUp(combo);
      return;
  }
}

/**
 * Tiếng báo lên mốc Combo (x2 / x3 / x5) – chuỗi ba nốt đi lên.
 * @param multiplier hệ số combo hiện tại
 */
export function playComboUp(multiplier: number) {
  if (!COMBO_MILESTONES.includes(multiplier as (typeof COMBO_MILESTONES)[number])) return;

  tone(1046, 0.1, "sine", 0.45); // C6
  tone(1318, 0.1, "sine", 0.4, 0.09); // E6
  tone(1568, 0.14, "sine", 0.38, 0.18); // G6
}

/** Bật/tắt âm thanh; trả về trạng thái mới (true = đang tắt tiếng). */
export function toggleMute(): boolean {
  muted = !muted;
  persistMuted(muted);
  applyMuted();
  if (isBrowser()) {
    window.dispatchEvent(new CustomEvent<boolean>(MUTE_EVENT, { detail: muted }));
  }
  return muted;
}

/** Đặt trạng thái tắt tiếng trực tiếp (không đảo). */
export function setMuted(value: boolean) {
  if (muted === value) return;
  muted = value;
  persistMuted(muted);
  applyMuted();
  if (isBrowser()) {
    window.dispatchEvent(new CustomEvent<boolean>(MUTE_EVENT, { detail: muted }));
  }
}

/** Trạng thái tắt tiếng hiện tại (đã đồng bộ từ localStorage). */
export function isMuted(): boolean {
  return muted;
}

/** Mức âm lượng tổng (0–1). */
export function setVolume(level: number) {
  if (!masterGain || !context) return;
  const clamped = Math.max(0, Math.min(1, level));
  masterGain.gain.setTargetAtTime(clamped * 0.5, context.currentTime, 0.02);
}

/** Đóng AudioContext khi rời trang (hạn chế rò rỉ tài nguyên). */
export function disposeAudio() {
  if (!context) return;
  void context.close().catch(() => undefined);
  context = null;
  masterGain = null;
}
