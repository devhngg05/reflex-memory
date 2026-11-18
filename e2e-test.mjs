/**
 * E2E Test: Reflex Academy - Luồng kiểm thử thực tế
 *
 * Flow:
 * 1. Đăng ký Admin (phanhung110605@gmail.com) → vào /admin
 * 2. Đăng xuất Admin
 * 3. Đăng ký Học viên mới → vào /learn
 * 4. Tạo bộ đề từ /learn (AI generate)
 * 5. Đăng xuất Học viên → Đăng nhập Admin → Bật Official cho bộ đề
 * 6. Đăng xuất Admin → Đăng nhập Học viên → Vào tab Official → Luyện tập 3 câu
 */
import { chromium } from 'playwright';
import { mkdirSync } from 'fs';
import { join } from 'path';

const BASE_URL   = 'http://localhost:3000';
const ADMIN_EMAIL    = 'phanhung110605@gmail.com';
const ADMIN_PASSWORD = 'Admin@123456';
const ADMIN_NAME     = 'Admin';
const STUDENT_EMAIL    = `student_e2e_${Date.now()}@test.local`;
const STUDENT_PASSWORD = 'Student@123456';
const STUDENT_NAME     = 'Học Viên E2E';

const SCREENSHOT_DIR = './e2e-screenshots';
mkdirSync(SCREENSHOT_DIR, { recursive: true });

let stepNum = 0;
async function shot(page, label) {
  stepNum++;
  const file = join(SCREENSHOT_DIR, `${String(stepNum).padStart(2, '0')}-${label}.png`);
  await page.screenshot({ path: file, fullPage: true });
  console.log(`📸 ${file}`);
}

async function fillLoginForm(page, email, password, name) {
  // Điền name nếu có (register mode)
  const nameInput = page.locator('#name, input[name="name"]');
  if (name && await nameInput.isVisible({ timeout: 2000 }).catch(() => false)) {
    await nameInput.fill(name);
  }
  await page.locator('#email, input[name="email"], input[type="email"]').first().fill(email);
  await page.locator('#password, input[name="password"], input[type="password"]').first().fill(password);
}

async function clickSubmit(page) {
  await page.locator('button[type="submit"]').first().click();
  // Chờ URL thay đổi (redirect sau login/register thành công)
  // hoặc chờ tối đa 15s
  await Promise.race([
    page.waitForURL(url => !url.includes('/login') && !url.includes('/register'), { timeout: 15000 }),
    page.waitForTimeout(15000),
  ]).catch(() => {});
  await page.waitForLoadState('networkidle', { timeout: 10000 }).catch(() => {});
}

/** Đăng xuất bằng cách click nút SVG logout (SignOutButton compact) */
async function logout(page) {
  // Tìm nút có aria-label="Đăng xuất"
  const logoutBtn = page.locator('[aria-label="Đăng xuất"]');
  if (await logoutBtn.isVisible({ timeout: 3000 }).catch(() => false)) {
    await logoutBtn.click();
  } else {
    // Fallback: click button có text "Đăng xuất"
    await page.locator('button:has-text("Đăng xuất")').first().click();
  }
  await page.waitForURL('**/login', { timeout: 10000 }).catch(() => {});
  await page.waitForLoadState('networkidle').catch(() => {});
}

const consoleErrors = [];

async function main() {
  console.log('🚀 Bắt đầu E2E Test cho Reflex Academy\n');

  const browser = await chromium.launch({ headless: false, slowMo: 200 });
  // Dùng context mới hoàn toàn (không lưu cookie cũ)
  const context = await browser.newContext({
    viewport: { width: 1280, height: 800 },
    storageState: undefined, // fresh context
  });
  // Clear cookies để tránh session cũ
  await context.clearCookies();
  const page    = await context.newPage();

  page.on('console', msg => {
    if (msg.type() === 'error') consoleErrors.push({ url: page.url(), text: msg.text() });
  });
  page.on('pageerror', err => consoleErrors.push({ url: page.url(), text: err.message }));

  try {
    // ════════════════════════════════════════════════════════════════════
    // BƯỚC 1 – Mở homepage
    // ════════════════════════════════════════════════════════════════════
    console.log('📌 Bước 1: Mở homepage');
    await page.goto(BASE_URL, { waitUntil: 'networkidle' });
    await shot(page, 'homepage');
    console.log('   URL:', page.url(), '\n');

    // ════════════════════════════════════════════════════════════════════
    // BƯỚC 2 – Đăng ký / Đăng nhập Admin
    // ════════════════════════════════════════════════════════════════════
    console.log('📌 Bước 2: Đăng ký Admin');
    await page.goto(`${BASE_URL}/register`, { waitUntil: 'networkidle' });
    await shot(page, 'admin-register-page');

    await fillLoginForm(page, ADMIN_EMAIL, ADMIN_PASSWORD, ADMIN_NAME);
    await shot(page, 'admin-register-filled');
    await clickSubmit(page);
    console.log('   URL sau register:', page.url());

    // Nếu vẫn ở /register sau khi submit → đọc thông báo lỗi
    if (page.url().includes('/register')) {
      const errorMsg = page.locator('#auth-error, [role="alert"]');
      const errorText = await errorMsg.textContent({ timeout: 3000 }).catch(() => '');
      console.log('   Error msg:', errorText || '(không có)');
      if (errorText.includes('đã được sử dụng')) {
        // Email tồn tại → đăng nhập
        console.log('   ⚠️  Admin đã tồn tại → chuyển sang đăng nhập');
        await page.goto(`${BASE_URL}/login`, { waitUntil: 'networkidle' });
        await fillLoginForm(page, ADMIN_EMAIL, ADMIN_PASSWORD, null);
        await clickSubmit(page);
      } else if (!errorText) {
        // Không có lỗi nhưng vẫn ở /register → đăng ký thực sự thành công nhưng redirect chậm
        // Chờ thêm
        await page.waitForURL(url => !url.includes('/register'), { timeout: 10000 }).catch(() => {});
      }
    }

    await shot(page, 'admin-after-login');
    console.log('   URL sau login:', page.url(), '\n');

    // ════════════════════════════════════════════════════════════════════
    // BƯỚC 3 – Admin panel: tab Kho học liệu
    // ════════════════════════════════════════════════════════════════════
    console.log('📌 Bước 3: Vào /admin → tab Kho học liệu');
    if (!page.url().includes('/admin')) {
      await page.goto(`${BASE_URL}/admin`, { waitUntil: 'networkidle' });
    }
    await shot(page, 'admin-dashboard');
    console.log('   URL:', page.url());

    // Click tab "Kho học liệu"
    await page.locator('button[role="tab"]:has-text("Kho học liệu")').click();
    await page.waitForLoadState('networkidle').catch(() => {});
    await shot(page, 'admin-sets-tab');
    console.log('   Tab Kho học liệu đã mở\n');

    // ════════════════════════════════════════════════════════════════════
    // BƯỚC 4 – Đăng xuất Admin
    // ════════════════════════════════════════════════════════════════════
    console.log('📌 Bước 4: Đăng xuất Admin');
    await logout(page);
    await shot(page, 'admin-logged-out');
    console.log('   URL sau logout:', page.url(), '\n');

    // ════════════════════════════════════════════════════════════════════
    // BƯỚC 5 – Đăng ký Học viên mới
    // ════════════════════════════════════════════════════════════════════
    console.log('📌 Bước 5: Đăng ký Học viên');
    console.log('   Student email:', STUDENT_EMAIL);
    await page.goto(`${BASE_URL}/register`, { waitUntil: 'networkidle' });
    await shot(page, 'student-register-page');
    await fillLoginForm(page, STUDENT_EMAIL, STUDENT_PASSWORD, STUDENT_NAME);
    await shot(page, 'student-register-filled');
    await clickSubmit(page);
    await shot(page, 'student-after-register');
    console.log('   URL sau register:', page.url(), '\n');

    // ════════════════════════════════════════════════════════════════════
    // BƯỚC 6 – Tạo bộ đề từ /learn
    // ════════════════════════════════════════════════════════════════════
    console.log('📌 Bước 6: Tạo bộ đề (AI generate)');
    if (!page.url().includes('/learn')) {
      await page.goto(`${BASE_URL}/learn`, { waitUntil: 'networkidle' });
    }
    await shot(page, 'learn-hub');

    // Tìm tab tạo bộ đề
    const createTab = page.locator('button:has-text("Tự tạo"), button:has-text("Tạo bộ đề"), [role="tab"]:has-text("Tạo")');
    if (await createTab.first().isVisible({ timeout: 3000 }).catch(() => false)) {
      await createTab.first().click();
      await page.waitForTimeout(500);
    }

    // Điền form tạo bộ đề
    const titleInput = page.locator('#title, input[id="title"]');
    if (await titleInput.isVisible({ timeout: 3000 }).catch(() => false)) {
      await titleInput.fill('Bộ đề Toán lớp 10 - Đại số');
    }

    const sourceText = page.locator('#sourceText, textarea[id="sourceText"]');
    if (await sourceText.isVisible({ timeout: 3000 }).catch(() => false)) {
      // Nội dung tài liệu tối thiểu 30 ký tự để AI tạo câu hỏi
      await sourceText.fill(`Chương 1: Mệnh đề và tập hợp.
Mệnh đề là một câu khẳng định hoặc phủ định có tính đúng hoặc sai, không thể vừa đúng vừa sai.
Ví dụ: "2 + 2 = 4" là mệnh đề đúng. "5 < 3" là mệnh đề sai.
Phủ định của mệnh đề P ký hiệu là ¬P.
Mệnh đề kéo theo P ⇒ Q: Nếu P đúng thì Q đúng.
Mệnh đề tương đương P ⇔ Q: P và Q cùng đúng hoặc cùng sai.
Tập hợp là một nhóm các phần tử có cùng tính chất. Ký hiệu tập rỗng: ∅.
Phép hợp A∪B, phép giao A∩B, phép hiệu A\\B là các phép toán trên tập hợp.
Tập con: A ⊆ B nếu mọi phần tử của A đều thuộc B.
Số phần tử tập hợp hữu hạn A ký hiệu là n(A).
Quy tắc đếm: n(A∪B) = n(A) + n(B) - n(A∩B).`);
    }

    await shot(page, 'create-set-form-filled');

    // Click "Tạo Bộ Đề"
    const createBtn = page.locator('button[type="submit"]:has-text("Tạo Bộ Đề"), button:has-text("Tạo Bộ Đề")');
    if (await createBtn.isVisible({ timeout: 3000 }).catch(() => false)) {
      await createBtn.click();
      console.log('   ⏳ Đang chờ AI tạo câu hỏi (tối đa 3 phút)...');
      // Chờ redirect sang /learn/quiz/[id]
      await page.waitForURL('**/learn/quiz/**', { timeout: 180000 });
      await page.waitForLoadState('networkidle').catch(() => {});
      await shot(page, 'quiz-page-created');
      console.log('   URL quiz:', page.url());
    } else {
      console.log('   ⚠️  Không tìm thấy nút Tạo Bộ Đề');
      await shot(page, 'create-set-not-found');
    }

    // Lấy setId từ URL
    const quizUrl = page.url();
    const setIdMatch = quizUrl.match(/\/quiz\/([^/?]+)/);
    const setId = setIdMatch?.[1] ?? null;
    console.log('   setId:', setId, '\n');

    // ════════════════════════════════════════════════════════════════════
    // BƯỚC 7 – Đăng xuất Học viên → Đăng nhập Admin → Bật Official
    // ════════════════════════════════════════════════════════════════════
    console.log('📌 Bước 7: Đăng xuất Học viên → Admin bật Official');
    await logout(page);
    await shot(page, 'student-logged-out');

    // Đăng nhập Admin
    await page.goto(`${BASE_URL}/login`, { waitUntil: 'networkidle' });
    await fillLoginForm(page, ADMIN_EMAIL, ADMIN_PASSWORD, null);
    await clickSubmit(page);
    await shot(page, 'admin-login-again');
    console.log('   URL admin:', page.url());

    // Vào /admin → tab Kho học liệu
    if (!page.url().includes('/admin')) {
      await page.goto(`${BASE_URL}/admin`, { waitUntil: 'networkidle' });
    }
    await page.locator('button[role="tab"]:has-text("Kho học liệu")').click();
    await page.waitForLoadState('networkidle').catch(() => {});
    await shot(page, 'admin-sets-with-new-set');

    // Tìm bộ đề "Bộ đề Toán lớp 10" và bật Official
    // Chờ bảng load
    await page.waitForSelector('table tbody tr', { timeout: 10000 }).catch(() => {});
    await page.waitForTimeout(1000);

    const officialBtn = page.locator('button:has-text("Bật Official")').first();
    if (await officialBtn.isVisible({ timeout: 5000 }).catch(() => false)) {
      await officialBtn.click();
      await page.waitForTimeout(1500);
      await shot(page, 'admin-official-toggled');
      console.log('   ✅ Đã bật Official cho bộ đề\n');
    } else {
      // Có thể đang "PENDING" (AI đang tạo) hoặc nút đã là Official
      const allBtns = await page.locator('table tbody tr').count();
      console.log('   ℹ️  Số bộ đề trong bảng:', allBtns);
      await shot(page, 'admin-sets-state');
      console.log('   ⚠️  Nút "Bật Official" chưa hiện (có thể bộ đề còn PENDING)\n');
    }

    // ════════════════════════════════════════════════════════════════════
    // BƯỚC 8 – Đăng xuất Admin → Đăng nhập Học viên → Làm quiz
    // ════════════════════════════════════════════════════════════════════
    console.log('📌 Bước 8: Đăng xuất Admin → Học viên làm quiz');
    await logout(page);

    // Đăng nhập Học viên
    await page.goto(`${BASE_URL}/login`, { waitUntil: 'networkidle' });
    await fillLoginForm(page, STUDENT_EMAIL, STUDENT_PASSWORD, null);
    await clickSubmit(page);
    await shot(page, 'student-login-again');
    console.log('   URL student:', page.url());

    // Nếu setId đã biết → vào thẳng quiz
    if (setId) {
      await page.goto(`${BASE_URL}/learn/quiz/${setId}`, { waitUntil: 'networkidle' });
    } else {
      // Vào /learn → tìm bộ đề Official
      await page.goto(`${BASE_URL}/learn`, { waitUntil: 'networkidle' });
      // Click tab Official
      const officialTab = page.locator('[role="tab"]:has-text("Official"), button:has-text("Official")');
      if (await officialTab.first().isVisible({ timeout: 3000 }).catch(() => false)) {
        await officialTab.first().click();
        await page.waitForTimeout(500);
      }
      await shot(page, 'learn-official-tab');
      // Click "Luyện tập" trên bộ đề đầu tiên
      const practiceBtn = page.locator('a:has-text("Luyện tập")').first();
      if (await practiceBtn.isVisible({ timeout: 5000 }).catch(() => false)) {
        await practiceBtn.click();
        await page.waitForLoadState('networkidle').catch(() => {});
      }
    }

    await shot(page, 'quiz-start');
    console.log('   URL quiz student:', page.url());

    // ════════════════════════════════════════════════════════════════════
    // BƯỚC 9 – Làm 3 câu trắc nghiệm
    // ════════════════════════════════════════════════════════════════════
    console.log('\n📌 Bước 9: Làm 3 câu trắc nghiệm');
    for (let q = 1; q <= 3; q++) {
      console.log(`   Câu ${q}...`);
      await page.waitForTimeout(800);
      await shot(page, `quiz-q${q}`);

      // Chọn đáp án đầu tiên
      const opts = [
        'input[type="radio"]',
        'button[data-option]',
        '[role="radio"]',
        'label:has(input[type="radio"])',
        '.option-btn',
      ];
      let clicked = false;
      for (const sel of opts) {
        const el = page.locator(sel).first();
        if (await el.isVisible({ timeout: 1000 }).catch(() => false)) {
          await el.click();
          clicked = true;
          break;
        }
      }
      if (!clicked) console.log(`   ⚠️  Không tìm thấy đáp án cho câu ${q}`);

      await page.waitForTimeout(500);
      await shot(page, `quiz-q${q}-answered`);

      // Bấm Tiếp / Next (nếu còn câu)
      if (q < 3) {
        const nextSels = [
          'button:has-text("Câu tiếp")',
          'button:has-text("Tiếp theo")',
          'button:has-text("Next")',
          'button[aria-label*="tiếp"]',
        ];
        for (const sel of nextSels) {
          const btn = page.locator(sel).first();
          if (await btn.isVisible({ timeout: 1500 }).catch(() => false)) {
            await btn.click();
            await page.waitForLoadState('networkidle', { timeout: 5000 }).catch(() => {});
            break;
          }
        }
      }
    }

    // ════════════════════════════════════════════════════════════════════
    // BƯỚC 10 – Console check
    // ════════════════════════════════════════════════════════════════════
    console.log('\n📌 Bước 10: Kiểm tra Console và chụp ảnh cuối');
    await shot(page, 'final-state');

    // ════════════════════════════════════════════════════════════════════
    // KẾT QUẢ
    // ════════════════════════════════════════════════════════════════════
    console.log('\n════════════════════════════════════════════════');
    console.log('📊 KẾT QUẢ KIỂM THỬ');
    console.log('════════════════════════════════════════════════');
    // Lọc bỏ lỗi không liên quan (Chrome extension, favicon...)
    const realErrors = consoleErrors.filter(e =>
      !e.url.startsWith('chrome-extension://') &&
      !e.text.includes('favicon') &&
      !e.text.includes('chrome://')
    );
    if (realErrors.length === 0) {
      console.log('✅ Không có lỗi console!');
    } else {
      console.log(`❌ ${realErrors.length} lỗi console:`);
      realErrors.forEach((e, i) => console.log(`   ${i + 1}. [${e.url}] ${e.text}`));
    }
    console.log(`\n📸 ${stepNum} screenshots tại: ${SCREENSHOT_DIR}/`);
    console.log('════════════════════════════════════════════════\n');

  } catch (err) {
    console.error('\n❌ Test thất bại:', err.message);
    await shot(page, 'error-state').catch(() => {});
  } finally {
    await page.waitForTimeout(3000);
    await browser.close();
  }
}

main().catch(err => { console.error(err); process.exit(1); });
