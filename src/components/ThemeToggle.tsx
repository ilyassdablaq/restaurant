import { Moon, Sun } from "lucide-react";
import { useTheme } from "@/context/ThemeContext";

export function ThemeToggle({ className }: { className?: string }) {
  const { theme, toggleTheme } = useTheme();

  return (
    <button
      type="button"
      onClick={toggleTheme}
      className={`rounded-sm border border-warm-dark/20 p-2 transition-colors hover:bg-warm-dark hover:text-warm-cream min-h-[36px] min-w-[36px] flex items-center justify-center ${className ?? ""}`}
      aria-label={theme === "dark" ? "Zum Hell-Modus wechseln" : "Zum Dunkel-Modus wechseln"}
      title={theme === "dark" ? "Hell-Modus" : "Dunkel-Modus"}
    >
      {theme === "dark" ? <Sun size={15} /> : <Moon size={15} />}
    </button>
  );
}
