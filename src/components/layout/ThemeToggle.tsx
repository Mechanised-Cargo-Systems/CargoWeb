"use client";

import { useEffect, useState } from "react";
import { IconButton } from "../ui/IconButton";
import { SunIcon, MoonIcon } from "../icons";

type Theme = "light" | "dark";

export function ThemeToggle() {
  const [theme, setTheme] = useState<Theme>("light");

  useEffect(() => {
    const current = document.documentElement.getAttribute("data-theme");
    setTheme(current === "dark" ? "dark" : "light");
  }, []);

  const toggle = () => {
    const next: Theme = theme === "light" ? "dark" : "light";
    document.documentElement.setAttribute("data-theme", next);
    window.localStorage.setItem("theme", next);
    setTheme(next);
  };

  return (
    <IconButton variant="outline" size="m" aria-label={`Switch to ${theme === "light" ? "dark" : "light"} mode`} onClick={toggle}>
      {theme === "light" ? <MoonIcon size={18} /> : <SunIcon size={18} />}
    </IconButton>
  );
}
