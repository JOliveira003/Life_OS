import { describe, expect, it } from "vitest";
import { compareAt, formatDecimal, formatDiff, latestChange, mealAdherence, parseDecimal, valueAt } from "@/lib/domain/body";

describe("números de medidas", () => {
  it("aceita vírgula ou ponto, até 2 casas", () => {
    expect(parseDecimal("72,4")).toBe(72.4);
    expect(parseDecimal("72.45")).toBe(72.45);
    expect(parseDecimal(" 88 ")).toBe(88);
    expect(parseDecimal("72,456")).toBeNull();
    expect(parseDecimal("0")).toBeNull();
    expect(parseDecimal("abc")).toBeNull();
    expect(parseDecimal("")).toBeNull();
  });
  it("formata em português, com diferença neutra", () => {
    expect(formatDecimal(72.4)).toBe("72,4");
    expect(formatDecimal(72)).toBe("72");
    expect(formatDiff(-1.2)).toBe("−1,2");
    expect(formatDiff(0.5)).toBe("+0,5");
    expect(formatDiff(0.001)).toBe("0");
  });
});

const entries = [
  { metric_id: "peso", measured_on: "2026-11-01", value: 75 },
  { metric_id: "peso", measured_on: "2026-11-15", value: 74.2 },
  { metric_id: "peso", measured_on: "2026-12-01", value: 73.6 },
  { metric_id: "cintura", measured_on: "2026-11-01", value: 90 },
  { metric_id: "cintura", measured_on: "2026-12-01", value: 87.5 },
];

describe("comparações", () => {
  it("usa o último registro até a data", () => {
    expect(valueAt(entries, "peso", "2026-11-20")?.value).toBe(74.2);
    expect(valueAt(entries, "peso", "2026-10-01")).toBeNull();
  });
  it("compara duas datas", () => {
    expect(compareAt(["peso", "cintura"], entries, "2026-11-01", "2026-12-01")).toEqual([
      { metricId: "peso", a: entries[0], b: entries[2], diff: -1.4 },
      { metricId: "cintura", a: entries[3], b: entries[4], diff: -2.5 },
    ]);
  });
  it("mostra a mudança desde o registro anterior", () => {
    expect(latestChange(entries, "peso")).toMatchObject({ latest: { value: 73.6 }, previous: { value: 74.2 }, diff: -0.6 });
    expect(latestChange(entries, "braço")).toEqual({ latest: null, previous: null, diff: null });
  });
});

describe("plano alimentar", () => {
  it("calcula a adesão sem punir o dia que ainda não acabou", () => {
    // Hoje 04/12/2026 (sexta). Café todo dia, criado em 02/12.
    const items = [{ id: "cafe", weekdays: [0, 1, 2, 3, 4, 5, 6], active: true, createdDate: "2026-12-02" }];
    const logs = new Map<string, "followed" | "partial" | "skipped">([
      ["cafe:2026-12-02", "followed"],
      ["cafe:2026-12-03", "partial"],
    ]);
    // 02 (1) + 03 (½); hoje sem registro não conta.
    expect(mealAdherence(items, logs, "2026-12-04", 7)).toEqual({ expected: 2, score: 1.5, percent: 75 });
    logs.set("cafe:2026-12-04", "skipped");
    expect(mealAdherence(items, logs, "2026-12-04", 7)).toEqual({ expected: 3, score: 1.5, percent: 50 });
    expect(mealAdherence([], logs, "2026-12-04", 7).percent).toBeNull();
  });
});
