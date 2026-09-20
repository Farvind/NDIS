import { BrowserRouter, Routes, Route } from "react-router-dom";

import AdminLayout from "./components/AdminLayout";
import PublicLayout from "./public/PublicLayout";

import Dashboard from "./pages/Dashboard";
import Pages from "./pages/pages";
import CreatePage from "./pages/CreatePage";
import EditPage from "./pages/EditPage";
import Builder from "./pages/Builder";

import PublicHome from "./public/PublicHome";
import PublicPageBySlug from "./public/PublicPageBySlug";
import PagePreview from "./public/PagePreview";

function App() {
    return (
        <BrowserRouter>
            <Routes>
                <Route element={<PublicLayout />}>
                    <Route path="/" element={<PublicHome />} />
                    <Route path="/p/:slug" element={<PublicPageBySlug />} />
                    <Route path="/preview/:id" element={<PagePreview />} />
                </Route>

                <Route element={<AdminLayout />}>
                    <Route path="/admin" element={<Dashboard />} />
                    <Route path="/pages" element={<Pages />} />
                    <Route path="/pages/new" element={<CreatePage />} />
                    <Route path="/pages/:id/edit" element={<EditPage />} />
                    <Route path="/builder/:id" element={<Builder />} />
                </Route>
            </Routes>
        </BrowserRouter>
    );
}

export default App;
