import { describe, expect, it } from "vitest";
import { displayTitle } from "./title";

describe("displayTitle", () => {
  it("reprend la casse de topic", () => {
    expect(displayTitle("gta vi", "GTA VI")).toBe("GTA VI");
    expect(displayTitle("fortnite", "Fortnite Crew changes")).toBe("Fortnite");
    expect(displayTitle("spotify wrapped", "Spotify Wrapped 2026")).toBe("Spotify Wrapped");
    expect(displayTitle("la liga midweek", "La Liga midweek")).toBe("La Liga midweek");
    expect(displayTitle("psg", "PSG winning streak")).toBe("PSG");
    expect(displayTitle("2027 trend forecasts", "2027 trend forecasts")).toBe("2027 trend forecasts");
  });

  it("met une majuscule aux mots absents de topic quand les autres en ont", () => {
    expect(displayTitle("arsenal man city", "Arsenal v Manchester City")).toBe("Arsenal Man City");
    expect(displayTitle("istanbul derby", "Istanbul derby, Galatasaray and Beşiktaş")).toBe("Istanbul derby");
  });

  it("met toujours une majuscule au premier mot", () => {
    expect(displayTitle("black friday", "")).toBe("Black friday");
    expect(displayTitle("bitcoin", "bitcoin")).toBe("Bitcoin");
  });

  it("ignore les accents pour retrouver un mot", () => {
    expect(displayTitle("besiktas", "Beşiktaş fans")).toBe("Beşiktaş");
    expect(displayTitle("real madrid – alaves", "Real Madrid – Alavés")).toBe("Real Madrid – Alavés");
  });
});
