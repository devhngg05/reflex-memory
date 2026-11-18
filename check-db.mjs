import { neon } from '@neondatabase/serverless';
const sql = neon('postgresql://neondb_owner:npg_4L2GgfcqAtna@ep-patient-field-aozsb5rh-pooler.c-2.ap-southeast-1.aws.neon.tech/neondb?sslmode=require&channel_binding=require');
const users = await sql`SELECT id, email, name, role FROM "user" WHERE email = 'phanhung110605@gmail.com'`;
console.log('Users in DB:', JSON.stringify(users, null, 2));
