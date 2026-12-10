import { createBrowserRouter } from "react-router";
import { Home } from "../routes/Home.tsx";
import { NotFound } from "../routes/NotFound.tsx";

export const router = createBrowserRouter([
  { path: "/", element: <Home /> },
  { path: "*", element: <NotFound /> },
]);
