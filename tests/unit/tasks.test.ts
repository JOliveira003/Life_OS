import { describe, expect, it } from "vitest";
import { addDays, compareOpenTasks, dueLabel, groupOf, isOverdue } from "@/lib/domain/tasks";

const today = "2026-12-04"; // sexta-feira

describe("prazos", () => {
  it("rotula em português", () => {
    expect(dueLabel("2026-12-04", today)).toBe("Hoje");
    expect(dueLabel("2026-12-05", today)).toBe("Amanhã");
    expect(dueLabel("2026-12-03", today)).toBe("Ontem");
    expect(dueLabel("2026-12-01", today)).toBe("Atrasada 3 dias");
    expect(dueLabel("2026-12-08", today)).toBe("terça");
    expect(dueLabel("2026-12-20", today)).toBe("20/12");
    expect(dueLabel("2027-01-10", today)).toBe("10/01/2027");
  });

  it("detecta atraso só em tarefa aberta", () => {
    expect(isOverdue({ due_date: "2026-12-03", completed_at: null, priority: 0, created_at: "" }, today)).toBe(true);
    expect(isOverdue({ due_date: "2026-12-03", completed_at: "x", priority: 0, created_at: "" }, today)).toBe(false);
    expect(isOverdue({ due_date: null, completed_at: null, priority: 0, created_at: "" }, today)).toBe(false);
  });

  it("soma dias atravessando mês e ano", () => {
    expect(addDays("2026-12-30", 3)).toBe("2027-01-02");
    expect(addDays("2026-03-01", -1)).toBe("2026-02-28");
  });

  it("agrupa", () => {
    const t = (due_date: string | null) => ({ due_date, completed_at: null, priority: 0, created_at: "" });
    expect(groupOf(t("2026-12-01"), today)).toBe("overdue");
    expect(groupOf(t(today), today)).toBe("today");
    expect(groupOf(t("2026-12-25"), today)).toBe("upcoming");
    expect(groupOf(t(null), today)).toBe("someday");
  });
});

describe("ordenação", () => {
  it("prazo, depois prioridade, depois antiguidade; sem data por último", () => {
    const list = [
      { id: "semdata", due_date: null, completed_at: null, priority: 3, created_at: "2026-12-01" },
      { id: "amanha-baixa", due_date: "2026-12-05", completed_at: null, priority: 1, created_at: "2026-12-01" },
      { id: "amanha-alta", due_date: "2026-12-05", completed_at: null, priority: 3, created_at: "2026-12-02" },
      { id: "atrasada", due_date: "2026-12-01", completed_at: null, priority: 0, created_at: "2026-12-03" },
    ];
    expect(list.sort(compareOpenTasks).map((t) => t.id)).toEqual(["atrasada", "amanha-alta", "amanha-baixa", "semdata"]);
  });
});
