import { createBrowserRouter, Navigate } from "react-router-dom";
import Layout from "./Layout/Layout";
import CurriculumVitae from "./pages/CurriculumVitae/CurriculumVitae";
import JobHunting from "./pages/JobHunting/JobHunting";

const router = createBrowserRouter([
  {
    path: "/",
    element: <Layout />,
    children: [
      { index: true, element: <Navigate to="/jobs" replace /> },
      { path: "jobs", element: <JobHunting /> },
      { path: "cv", element: <CurriculumVitae /> },
      { path: "*", element: <Navigate to="/jobs" replace /> },
    ],
  },
]);

export default router;