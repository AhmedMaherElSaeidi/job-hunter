import { useCallback, useEffect, useState } from "react";
import { Outlet, useLocation } from "react-router-dom";
import HelpTour from "../components/HelpTour/HelpTour";
import Hero from "../components/Hero/Hero";
import LoadingOverlay from "../components/LoadingOverlay/LoadingOverlay";
import Navbar from "../components/Navbar/Navbar";
import Sidenav from "../components/Sidenav/Sidenav";
import Toaster from "../components/Toaster/Toaster";
import { useCvStore } from "../hooks/useCvStore";
import { useJobRanking } from "../hooks/useJobRanking";
import { useJobsStore } from "../hooks/useJobsStore";
import { useProviderStore } from "../hooks/useProviderStore";
import { useSeo } from "../hooks/useSeo";
import "./Layout.scss";

const HEROES = {
    "/jobs": ["Find Your Next Opportunity", "Search, filter, review ranked postings and export to Excel"],
    "/cv": ["Your CV", "Upload it once to get position ideas and better rankings"],
};

export default function Layout() {
    const { pathname } = useLocation();
    useSeo(pathname);
    const [cvReady, setCvReady] = useState(useCvStore.persist.hasHydrated());
    const [providersReady, setProvidersReady] = useState(useProviderStore.persist.hasHydrated());
    const [jobsReady, setJobsReady] = useState(useJobsStore.persist.hasHydrated());
    const [menuOpen, setMenuOpen] = useState(false);
    const openMenu = useCallback(() => setMenuOpen(true), []);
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

    useJobRanking(cvReady && jobsReady); // rank in the background, so the Jobs tab opens instantly

    const [title, subtitle] = HEROES[pathname] || HEROES["/jobs"];

    // The pages wait for the saved data, so show the page frame blurred behind the loader meanwhile.
    if (!cvReady || !providersReady || !jobsReady) {
        return (
            <div className="app">
                <main className="page" aria-hidden="true" inert>
                    <Navbar initial={initial} name={profileName} />
                    <Hero title={title} subtitle={subtitle} />
                    <div className="app-skeleton">
                        <div className="panel" />
                        <div className="panel" />
                    </div>
                </main>
                <LoadingOverlay label="Loading your saved data" />
            </div>
        );
    }

    return (
        <div className="app">
            <main className="page">
                <Navbar initial={initial} name={profileName} menuOpen={menuOpen} onOpenMenu={openMenu} />
                <Hero title={title} subtitle={subtitle} />
                <Outlet context={{ openMenu }} />
            </main>

            <Sidenav open={menuOpen} onClose={closeMenu} initial={initial} name={profileName} />
            <HelpTour openMenu={openMenu} closeMenu={closeMenu} />
            <Toaster />
        </div>
    );
}