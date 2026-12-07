/* Monthly homepage selections use the Taiwan calendar in both views. */
window.NiceTripHomepage = (() => {
  const dayFormat = new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Taipei", dateStyle: "short" });
  const limit = 3;

  function monthIndex(month) {
    const [year, number] = month.split("-").map(Number);
    return year * 12 + number - 1;
  }

  function previousMonth(month) {
    const index = monthIndex(month) - 1;
    return Math.floor(index / 12) + "-" + String(index % 12 + 1).padStart(2, "0");
  }

  function prioritize(items, slugs = []) {
    const bySlug = new Map(items.map(item => [item.slug, item]));
    const selected = [];
    for (const slug of slugs) {
      if (!bySlug.has(slug)) continue;
      selected.push(bySlug.get(slug));
      bySlug.delete(slug);
    }
    return [...selected, ...bySlug.values()];
  }

  function activities(items, month, slugs) {
    const ordered = [...items].sort((a, b) =>
      Number(b.event_date?.slice(0, 7) === month) - Number(a.event_date?.slice(0, 7) === month) ||
      (a.event_date || "9999-12-31").localeCompare(b.event_date || "9999-12-31") ||
      (a.sort_order ?? 0) - (b.sort_order ?? 0) || a.slug.localeCompare(b.slug)
    );
    return prioritize(ordered, slugs).slice(0, limit);
  }

  function articleLink(value) {
    try {
      const url = new URL(value);
      return ["http:", "https:"].includes(url.protocol) ? url.href : "";
    } catch (_) {
      return "";
    }
  }

  function articles(items, month, slugs, previousSlugs) {
    const sorted = items.filter(a => a.slug && articleLink(a.external_url))
      .sort((a, b) => (b.published_at || "").localeCompare(a.published_at || "") || a.slug.localeCompare(b.slug));
    const previous = previousMonth(month);

    function monthlyOrder(period, manualSlugs) {
      const eligible = sorted.filter(a => !a.published_at || a.published_at.slice(0, 7) <= period);
      const automatic = eligible.filter(a => !a.homepage_manual_only);
      const manual = eligible.filter(a => a.homepage_manual_only && manualSlugs?.includes(a.slug));
      if (!automatic.length) return manual;
      const offset = ((monthIndex(period) - monthIndex("2026-12")) * limit % automatic.length + automatic.length) % automatic.length;
      const recent = automatic.filter(a => a.published_at?.startsWith(period)).map(a => a.slug);
      return [...prioritize([...automatic.slice(offset), ...automatic.slice(0, offset)], recent), ...manual];
    }

    const previousPicks = new Set(prioritize(monthlyOrder(previous, previousSlugs), previousSlugs).slice(0, limit).map(a => a.slug));
    const current = monthlyOrder(month, slugs);
    return prioritize([
      ...current.filter(a => !previousPicks.has(a.slug)),
      ...current.filter(a => previousPicks.has(a.slug))
    ], slugs).slice(0, limit);
  }

  return { day: date => dayFormat.format(date), previousMonth, activities, articles, articleLink };
})();
