import { useCallback, useEffect, useState } from "react";
import { Outlet, useLocation } from "react-router-dom";
import Hero from "../components/Hero/Hero";
import Navbar from "../components/Navbar/Navbar";
import Sidenav from "../components/Sidenav/Sidenav";
import { useCvStore } from "../hooks/useCvStore";
import { useJobsStore } from "../hooks/useJobsStore";
import { useProviderStore } from "../hooks/useProviderStore";
import "./Layout.scss";

const HEROES = {
    "/jobs": ["Find Your Next Opportunity", "Search, filter, review ranked postings and export to Excel"],
    "/cv": ["Your CV", "Upload it once to get position ideas and better rankings"],
};

export default function Layout() {
    const { pathname } = useLocation();
    const [cvReady, setCvReady] = useState(useCvStore.persist.hasHydrated());
    const [providersReady, setProvidersReady] = useState(useProviderStore.persist.hasHydrated());
    const [jobsReady, setJobsReady] = useState(useJobsStore.persist.hasHydrated());
    const [menuOpen, setMenuOpen] = useState(false);
    const closeMenu = useCallback(() => setMenuOpen(false), []);

    const profileName = useCvStore(
        (s) => s.cv?.edits?.personal?.fullName || s.cv?.sections?.personal?.fullName || (s.cv?.scratch ? "" : s.cv?.name) || ""
    );
    const initial = profileName?.[0]?.toUpperCase() || "P";

    useEffect(() => {
        const offCv = useCvStore.persist.onFinishHydration(() => setCvReady(true));
        const offProviders = useProviderStore.persist.onFinishHydration(() => setProvidersReady(true));
        const offJobs = useJobsStore.persist.onFinishHydration(() => setJobsReady(true));
        return () => {
            offCv();
            offProviders();
            offJobs();
        };
    }, []);

    if (!cvReady || !providersReady || !jobsReady) {
        return <p className="boot">Loading your saved data...</p>;
    }

    const [title, subtitle] = HEROES[pathname] || HEROES["/jobs"];

    return (
        <div className="app">
            <main className="page">
                <Navbar initial={initial} name={profileName} menuOpen={menuOpen} onOpenMenu={() => setMenuOpen(true)} />
                <Hero title={title} subtitle={subtitle} context={{ openMenu: () => setMenuOpen(true) }} />
                <Outlet />
            </main>

            <Sidenav open={menuOpen} onClose={closeMenu} initial={initial} name={profileName} />
        </div>
    );
}