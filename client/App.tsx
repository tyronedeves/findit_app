import { BrowserRouter, Routes, Route } from "react-router-dom";
// import { AuthProvider } from "@/contexts/AuthContext";
import { AuthProvider } from "@/contexts/AppwriteAuthContext"; // Using Appwrite
import { Index } from "@/pages/Index";
import { Login } from "@/pages/Login";
import { Register } from "@/pages/Register";
import { ReportItem } from "@/pages/ReportItem";
import { Search } from "@/pages/Search";
import { AdminNew } from "@/pages/AdminNew";
import { AdminMigration } from "@/pages/AdminMigration";
import { Profile } from "@/pages/Profile";
import { MyItems } from "@/pages/MyItems";
import { Matches } from "@/pages/Matches";
import { SuccessStory } from "@/pages/SuccessStory";
import NotFound from "@/pages/NotFound";

function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<Index />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/report" element={<ReportItem />} />
          <Route path="/search" element={<Search />} />
          <Route path="/admin" element={<AdminNew />} />
          <Route path="/admin/migration" element={<AdminMigration />} />
          <Route path="/profile" element={<Profile />} />
          <Route path="/my-items" element={<MyItems />} />
          <Route path="/matches" element={<Matches />} />
          <Route path="/success" element={<SuccessStory />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;
