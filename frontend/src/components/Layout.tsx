import { NavLink, Outlet } from "react-router";
import styles from "./Layout.module.css";
import { ThemeToggle } from "./ThemeToggle";

const sections = [
  ["/", "Dashboard"],
  ["/organizations", "Organizations"],
  ["/contacts", "Contacts"],
  ["/deals", "Deals"],
  ["/pipeline", "Pipeline"],
];

export function Layout() {
  return (
    <div className={styles.shell}>
      <aside className={styles.sidebar}>
        <div className={styles.name}>Accountable</div>
        <p className={styles.tagline}>Know where every deal stands.</p>
        <nav>
          {sections.map(([to, label]) => (
            <NavLink key={to} to={to} end={to === "/"}>
              {label}
            </NavLink>
          ))}
        </nav>
        <ThemeToggle />
      </aside>
      <main className={styles.main}>
        <Outlet />
      </main>
    </div>
  );
}
