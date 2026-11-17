import { z } from "zod";

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().pipe(z.email("Email không hợp lệ.")),
  password: z.string().min(1, "Vui lòng nhập mật khẩu.").max(128, "Mật khẩu quá dài."),
  rememberMe: z.boolean().optional(),
  callbackURL: z.string().optional(),
});

export const registerSchema = loginSchema.extend({
  name: z.string().trim().min(2, "Tên cần ít nhất 2 ký tự.").max(80, "Tên tối đa 80 ký tự."),
  password: z.string().min(8, "Mật khẩu cần ít nhất 8 ký tự.").max(128, "Mật khẩu tối đa 128 ký tự."),
});
