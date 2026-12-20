import Icon from "../Icon/Icon";
import { useThemeStore } from "../../hooks/useThemeStore";
import "./ThemeToggle.scss";

export default function ThemeToggle() {
  const dark = useThemeStore((s) => s.dark);
  const setTheme = useThemeStore((s) => s.setTheme);

  return (
    <div className="panel theme-card" data-tour="theme">
      <div className="theme-row">
        <div>
          <h4>Appearance</h4>
          <p className="note">Switch between light and dark mode</p>
        </div>
        <div className="quick" role="group" aria-label="Theme">
          <button type="button" aria-label="Light mode" aria-pressed={!dark} onClick={() => setTheme("light")}>
            <Icon name="sun" />
            <span>Light</span>
          </button>
          <button type="button" aria-label="Dark mode" aria-pressed={dark} onClick={() => setTheme("dark")}>
            <Icon name="moon" />
            <span>Dark</span>
          </button>
        </div>
      </div>
    </div>
  );
}
