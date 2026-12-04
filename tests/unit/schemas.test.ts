import { describe, expect, it } from "vitest";
import { profileSchema, resetPasswordSchema, signUpSchema } from "@/features/auth/schemas";

describe("cadastro", () => {
  it("normaliza o e-mail e aceita dados válidos", () => {
    const r = signUpSchema.parse({ fullName: " Ana ", email: " Ana@Email.COM ", password: "senha1234" });
    expect(r).toEqual({ fullName: "Ana", email: "ana@email.com", password: "senha1234" });
  });

  it("exige senha com letras e números", () => {
    expect(signUpSchema.safeParse({ fullName: "Ana", email: "a@b.co", password: "12345678" }).success).toBe(false);
    expect(signUpSchema.safeParse({ fullName: "Ana", email: "a@b.co", password: "abcdefgh" }).success).toBe(false);
    expect(signUpSchema.safeParse({ fullName: "Ana", email: "a@b.co", password: "abc1" }).success).toBe(false);
  });

  it("recusa e-mail inválido", () => {
    expect(signUpSchema.safeParse({ fullName: "Ana", email: "ana@", password: "senha1234" }).success).toBe(false);
  });
});

describe("nova senha", () => {
  it("exige confirmação igual", () => {
    const r = resetPasswordSchema.safeParse({ password: "senha1234", confirm: "senha12345" });
    expect(r.success).toBe(false);
    expect(r.error?.issues[0]?.path).toEqual(["confirm"]);
  });
});

describe("perfil", () => {
  it("aceita fuso e tema válidos", () => {
    expect(profileSchema.safeParse({ fullName: "Ana", timezone: "America/Manaus", theme: "dark" }).success).toBe(true);
  });
  it("recusa fuso e tema inventados", () => {
    expect(profileSchema.safeParse({ fullName: "Ana", timezone: "Brasil/Centro", theme: "dark" }).success).toBe(false);
    expect(profileSchema.safeParse({ fullName: "Ana", timezone: "America/Manaus", theme: "rosa" }).success).toBe(false);
  });
});
