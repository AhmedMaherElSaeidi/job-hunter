import { createBrowserRouter } from "react-router-dom";

import Layout from "./Layout/Layout";
import JobHunting from "./pages/JobHunting/JobHunting";
import CurriculumVitae from "./pages/CurriculumVitae/CurriculumVitae";
import Notfound from "./components/NotFound/Notfound";

const router = createBrowserRouter([
  {
    path: "/",
    element: <Layout />,
    children: [
      { path: "/", element: <JobHunting /> },
      { path: "search", element: <JobHunting /> },
      { path: "cv", element: <CurriculumVitae /> },
      { path: "*", element: <Notfound /> },
    ],
  },
]);

export default router;
