import { useEffect } from "react";
import { useLocation } from "react-router-dom";
import Icon from "../Icon/Icon";
import DataTransfer from "../JobHunting/DataTransfer/DataTransfer";
import ProviderSettings from "../JobHunting/ProviderSettings/ProviderSettings";
import ThemeToggle from "../ThemeToggle/ThemeToggle";
import { useTourStore } from "../../hooks/useTourStore";
import "./Sidenav.scss";

/** Right-hand settings column. On mobile (<900px) it slides in from the right; `open` and `onClose` control it. */
export default function Sidenav({ open, onClose, initial = "J", name = "" }) {
    const { pathname } = useLocation();

    // The ? button: close the menu, then start the guided tour (it reopens the menu when a step needs it).
    const startTour = () => {
        onClose();
        useTourStore.getState().start();
    };

    // close on navigation
    useEffect(() => { onClose(); }, [pathname]); // eslint-disable-line react-hooks/exhaustive-deps

    useEffect(() => {
        if (!open) return undefined;
        const onKey = (e) => e.key === "Escape" && onClose();
        window.addEventListener("keydown", onKey);
        return () => window.removeEventListener("keydown", onKey);
    }, [open, onClose]);

    return (
        <>
            <div className={`sidenav-backdrop${open ? " show" : ""}`} onClick={onClose} aria-hidden="true" />
            <aside className={`sidenav${open ? " open" : ""}`} aria-label="Settings">
                <div className="sidenav-user">
                    <span className="sidenav-avatar" aria-hidden="true">{initial}</span>
                    <div className="grow">
                        <strong>{name || "Your profile"}</strong>
                        {!name && <p className="note">Add your CV to personalize</p>}
                    </div>
                    <button type="button" className="sidenav-close" onClick={startTour} aria-label="Take a guided tour" title="Help: take a guided tour">
                        <Icon name="help" />
                    </button>
                    <button type="button" className="sidenav-close" onClick={onClose} aria-label="Close settings">
                        <Icon name="x" />
                    </button>
                </div>

                <div className="sidenav-section">
                    <h4>Settings</h4>
                    <ThemeToggle />
                    <DataTransfer />
                    <ProviderSettings open={open} />
                </div>
            </aside>
        </>
    );
}