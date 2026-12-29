"use client";

import { useEffect, useState } from "react";

type Category = { id: string; name: string };

// A bar of menu sections that stays at the top while scrolling, and shows which section is in view.
export function CategoryNav({ categories }: { categories: Category[] }) {
  const [active, setActive] = useState(categories[0]?.id ?? "");

  useEffect(() => {
    const sections = categories
      .map((category) => document.getElementById(`cat-${category.id}`))
      .filter((section): section is HTMLElement => section !== null);

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries.filter((entry) => entry.isIntersecting);
        if (visible.length > 0) setActive(visible[0].target.id.replace(/^cat-/, ""));
      },
      // Counts a section as "in view" when it reaches the band just under the sticky bars.
      { rootMargin: "-140px 0px -60% 0px" },
    );
    sections.forEach((section) => observer.observe(section));
    return () => observer.disconnect();
  }, [categories]);

  return (
    <nav
      aria-label="Menu sections"
      className="sticky top-[64px] z-20 -mx-5 border-b border-line bg-mist/95 px-5 backdrop-blur supports-[backdrop-filter]:bg-mist/85"
    >
      <ul className="flex gap-2 overflow-x-auto py-3 [scrollbar-width:none]">
        {categories.map((category) => {
          const current = category.id === active;
          return (
            <li key={category.id} className="flex-none">
              <a
                href={`#cat-${category.id}`}
                aria-current={current ? "true" : undefined}
                className={`inline-flex min-h-11 items-center rounded-full border px-4 font-bold whitespace-nowrap ${
                  current ? "border-harbour bg-harbour text-white" : "border-line bg-white text-harbour hover:border-harbour"
                }`}
              >
                {category.name}
              </a>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
