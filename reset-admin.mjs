// reset-admin.mjs – Xóa user admin cũ để đăng ký lại
import { neon } from '@neondatabase/serverless';

const sql = neon(
  'postgresql://neondb_owner:npg_4L2GgfcqAtna@ep-patient-field-aozsb5rh-pooler.c-2.ap-southeast-1.aws.neon.tech/neondb?sslmode=require&channel_binding=require'
);

const ADMIN_EMAIL = 'phanhung110605@gmail.com';

async function main() {
  // Tìm user
  const users = await sql`SELECT id, email, name, role FROM "user" WHERE email = ${ADMIN_EMAIL}`;
  console.log('Tìm thấy:', users);

  if (users.length > 0) {
    const userId = users[0].id;
    // Xóa các bảng liên quan trước (FK)
    await sql`DELETE FROM session WHERE user_id = ${userId}`;
    await sql`DELETE FROM account WHERE user_id = ${userId}`;
    await sql`DELETE FROM verification WHERE identifier = ${ADMIN_EMAIL}`;
    // Xóa user
    await sql`DELETE FROM "user" WHERE id = ${userId}`;
    console.log(`✅ Đã xóa user ${ADMIN_EMAIL} (id: ${userId})`);
  } else {
    console.log('⚠️  Không tìm thấy user với email này');
  }
}

main().catch(console.error);
