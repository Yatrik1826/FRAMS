import { Outlet } from "react-router-dom";
import { motion } from "framer-motion";

import Sidebar from "../components/Sidebar";
import TopBar from "../components/TopBar";

const AppLayout = () => {
  return (
    <div className="min-h-screen p-4 lg:p-6">
      <TopBar />
      <div className="grid gap-4 lg:grid-cols-[260px_1fr]">
        <Sidebar />
        <motion.main
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35 }}
          className="space-y-4"
        >
          <Outlet />
        </motion.main>
      </div>
    </div>
  );
};

export default AppLayout;
