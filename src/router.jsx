import { createBrowserRouter } from "react-router-dom";
import Layout from "./Layout/Layout";
import CurriculumVitae from "./pages/CurriculumVitae/CurriculumVitae";
import JobHunting from "./pages/JobHunting/JobHunting";

const router = createBrowserRouter([
  {
    path: "/",
    element: <Layout />,
    children: [
      { path: "/", element: <JobHunting /> },
      { path: "jobs", element: <JobHunting /> },
      { path: "cv", element: <CurriculumVitae /> },
    ],
  },

  { path: "*", element: <h1>404 Not found</h1> },
]);

export default router;