import { describe, expect, it } from "vitest";
import { zonedParts, zonedToUtc } from "@/lib/domain/zoned";
import { describeRecurrence, expandEvent, type EventLike } from "@/lib/domain/recurrence";
import { amountGoalProgress, monthsUntil } from "@/lib/domain/goals";
import { consistency, describeWeekdays } from "@/lib/domain/routine";

const SP = "America/Sao_Paulo";

describe("fuso horário", () => {
  it("converte hora local em instante e volta", () => {
    expect(zonedToUtc("2026-12-04", "19:00", SP).toISOString()).toBe("2026-12-04T22:00:00.000Z");
    expect(zonedParts(new Date("2026-12-04T02:30:00Z"), SP)).toEqual({ date: "2026-12-03", time: "23:30", weekday: 4 });
  });
  it("respeita horário de verão onde existe", () => {
    // Nova York: 10/03/2026 já em horário de verão (UTC−4); 01/03 ainda UTC−5.
    expect(zonedToUtc("2026-03-01", "09:00", "America/New_York").toISOString()).toBe("2026-03-01T14:00:00.000Z");
    expect(zonedToUtc("2026-03-10", "09:00", "America/New_York").toISOString()).toBe("2026-03-10T13:00:00.000Z");
  });
});

function ev(partial: Partial<EventLike>): EventLike {
  return {
    id: "e",
    starts_at: "2026-12-07T22:00:00Z", // segunda 19:00 em SP
    ends_at: "2026-12-07T23:30:00Z",
    all_day: false,
    recur_freq: null,
    recur_interval: 1,
    recur_weekdays: null,
    recur_until: null,
    exdates: [],
    ...partial,
  };
}

describe("repetição de eventos", () => {
  it("evento único só aparece no seu dia", () => {
    expect(expandEvent(ev({}), "2026-12-01", "2027-01-01", SP).map((o) => o.date)).toEqual(["2026-12-07"]);
    expect(expandEvent(ev({}), "2026-12-08", "2027-01-01", SP)).toEqual([]);
  });

  it("semanal em seg e qua, mantendo 19:00 local", () => {
    const occ = expandEvent(ev({ recur_freq: "weekly", recur_weekdays: [1, 3] }), "2026-12-01", "2026-12-21", SP);
    expect(occ.map((o) => o.date)).toEqual(["2026-12-07", "2026-12-09", "2026-12-14", "2026-12-16"]);
    expect(occ.every((o) => o.startTime === "19:00" && o.endTime === "20:30")).toBe(true);
  });

  it("a cada 2 semanas, com data excluída e fim", () => {
    const occ = expandEvent(
      ev({ recur_freq: "weekly", recur_interval: 2, exdates: ["2026-12-21"], recur_until: "2027-01-31" }),
      "2026-12-01",
      "2027-03-01",
      SP,
    );
    expect(occ.map((o) => o.date)).toEqual(["2026-12-07", "2027-01-04", "2027-01-18"]);
  });

  it("mensal no dia 31 pula meses sem dia 31", () => {
    const occ = expandEvent(
      ev({ starts_at: "2027-01-31T13:00:00Z", ends_at: "2027-01-31T14:00:00Z", recur_freq: "monthly" }),
      "2027-01-01",
      "2027-06-01",
      SP,
    );
    expect(occ.map((o) => o.date)).toEqual(["2027-01-31", "2027-03-31", "2027-05-31"]);
  });

  it("anual (aniversário) e diário", () => {
    const yearly = expandEvent(
      ev({ starts_at: "2026-03-15T03:00:00Z", ends_at: "2026-03-15T03:00:00Z", all_day: true, recur_freq: "yearly" }),
      "2026-01-01",
      "2029-01-01",
      SP,
    );
    expect(yearly.map((o) => o.date)).toEqual(["2026-03-15", "2027-03-15", "2028-03-15"]);
    const daily = expandEvent(ev({ recur_freq: "daily" }), "2026-12-10", "2026-12-13", SP);
    expect(daily.map((o) => o.date)).toEqual(["2026-12-10", "2026-12-11", "2026-12-12"]);
  });

  it("evento de vários dias aparece se começou antes do intervalo", () => {
    const trip = ev({ starts_at: "2026-12-05T03:00:00Z", ends_at: "2026-12-08T03:00:00Z", all_day: true });
    const occ = expandEvent(trip, "2026-12-07", "2026-12-08", SP);
    expect(occ).toHaveLength(1);
    expect(occ[0]).toMatchObject({ date: "2026-12-05", endDate: "2026-12-08" });
  });

  it("descreve em português", () => {
    expect(describeRecurrence({ recur_freq: "weekly", recur_interval: 1, recur_weekdays: [3, 1], recur_until: null })).toBe("Toda semana: seg, qua");
    expect(describeRecurrence({ recur_freq: "monthly", recur_interval: 2, recur_weekdays: null, recur_until: "2027-06-30" })).toBe("A cada 2 meses · até 30/06/2027");
  });
});

describe("metas", () => {
  it("conta os meses até o prazo", () => {
    expect(monthsUntil("2026-12-04", "2026-12-31")).toBe(1);
    expect(monthsUntil("2026-12-04", "2027-06-30")).toBe(7);
    expect(monthsUntil("2026-12-04", "2027-06-01")).toBe(6);
  });

  it("calcula quanto falta e quanto guardar por mês (exemplo do computador de R$ 8.000)", () => {
    const p = amountGoalProgress({ targetCents: 800000, savedCents: 150000, deadline: "2027-06-30", monthlyPlanCents: 100000, today: "2026-12-04" });
    expect(p).toMatchObject({ remainingCents: 650000, percent: 18, monthsLeft: 7, neededPerMonthCents: 92858 });
    expect(p.projectedMonth).toBe("2027-06");
    expect(p.onTrack).toBe(true);
  });

  it("acusa plano insuficiente e prazo vencido", () => {
    expect(amountGoalProgress({ targetCents: 4000000, savedCents: 0, deadline: "2027-03-31", monthlyPlanCents: 100000, today: "2026-12-04" }).onTrack).toBe(false);
    const late = amountGoalProgress({ targetCents: 1000, savedCents: 500, deadline: "2026-11-30", monthlyPlanCents: null, today: "2026-12-04" });
    expect(late).toMatchObject({ overdue: true, neededPerMonthCents: null });
  });

  it("meta atingida fica em 100% sem necessidade de aporte", () => {
    expect(amountGoalProgress({ targetCents: 1000, savedCents: 1500, deadline: null, monthlyPlanCents: 100, today: "2026-12-04" })).toMatchObject({ percent: 100, remainingCents: 0, neededPerMonthCents: null, projectedMonth: null });
  });
});

describe("rotina", () => {
  it("calcula consistência só nos dias previstos e após a criação", () => {
    // 04/12/2026 é sexta. Item seg-sex criado em 30/11 (segunda).
    const items = [{ id: "a", weekdays: [1, 2, 3, 4, 5], active: true, createdDate: "2026-11-30" }];
    const done = new Set(["a:2026-12-01", "a:2026-12-02", "a:2026-12-04"]);
    expect(consistency(items, done, "2026-12-04", 7)).toEqual({ expected: 5, done: 3, percent: 60 });
    expect(consistency([], done, "2026-12-04", 7).percent).toBeNull();
  });
  it("descreve os dias", () => {
    expect(describeWeekdays([1, 2, 3, 4, 5])).toBe("Dias úteis");
    expect(describeWeekdays([0, 1, 2, 3, 4, 5, 6])).toBe("Todos os dias");
    expect(describeWeekdays([3, 1])).toBe("seg, qua");
  });
});

import { buildCalendarDays, monthGrid, weekStart } from "@/lib/domain/calendar";

describe("dias do calendário", () => {
  const base = { recur_interval: 1, recur_weekdays: null, recur_until: null, exdates: [], reminder_minutes: null };
  it("espalha evento de vários dias, ordena e inclui tarefas", () => {
    const days = buildCalendarDays(
      [
        { ...base, id: "viagem", title: "Viagem", color: "#000000", starts_at: "2026-12-05T03:00:00Z", ends_at: "2026-12-07T03:00:00Z", all_day: true, recur_freq: null },
        { ...base, id: "aula", title: "Aula", color: "#111111", starts_at: "2026-12-07T22:00:00Z", ends_at: "2026-12-07T23:00:00Z", all_day: false, recur_freq: "weekly" },
        { ...base, id: "cafe", title: "Café", color: "#222222", starts_at: "2026-12-07T11:00:00Z", ends_at: "2026-12-07T12:00:00Z", all_day: false, recur_freq: null },
      ],
      [{ id: "t1", title: "Pagar luz", due_date: "2026-12-07", completed_at: null }],
      "2026-12-01",
      "2026-12-15",
      "America/Sao_Paulo",
    );
    expect(days.get("2026-12-05")?.map((i) => i.title)).toEqual(["Viagem"]);
    expect(days.get("2026-12-07")?.map((i) => i.title)).toEqual(["Viagem", "Pagar luz", "Café", "Aula"]);
    expect(days.get("2026-12-14")?.map((i) => `${i.title} ${i.startTime}`)).toEqual(["Aula 19:00"]);
    expect(days.get("2026-12-07")?.find((i) => i.title === "Aula")?.href).toBe("/agenda/evento/aula?data=2026-12-07");
  });

  it("evento que termina à meia-noite não aparece no dia seguinte", () => {
    const days = buildCalendarDays(
      [{ ...base, id: "festa", title: "Festa", color: "#000000", starts_at: "2026-12-05T23:00:00Z", ends_at: "2026-12-06T03:00:00Z", all_day: false, recur_freq: null }],
      [],
      "2026-12-01",
      "2026-12-10",
      "America/Sao_Paulo",
    );
    expect([...days.keys()]).toEqual(["2026-12-05"]);
  });

  it("monta a grade do mês começando no domingo", () => {
    const grid = monthGrid("2026-12");
    expect(grid[0]).toBe("2026-11-29");
    expect(grid).toHaveLength(42);
    expect(weekStart("2026-12-04")).toBe("2026-11-29");
  });
});
