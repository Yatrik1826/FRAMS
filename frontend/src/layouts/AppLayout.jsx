import { Outlet } from "react-router-dom";
import { motion } from "framer-motion";

import Sidebar from "../components/Sidebar";
import TopBar from "../components/TopBar";

const AppLayout = () => {
  return (
    <div className="min-h-screen px-4 py-4 lg:px-6 lg:py-6">
      <div
        className="pointer-events-none fixed inset-0 -z-10"
        style={{
          background:
            "radial-gradient(circle at 10% 12%, rgba(58,210,197,0.16), transparent 24%), radial-gradient(circle at 82% 8%, rgba(11,108,255,0.14), transparent 20%), linear-gradient(180deg, rgba(255,255,255,0.18), transparent 26%)",
        }}
      />

      <div className="mx-auto max-w-[1600px]">
        <TopBar />

        <div className="shell-grid">
          <Sidebar />
          <motion.main
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.32, ease: "easeOut" }}
            className="space-y-5"
          >
            <Outlet />
          </motion.main>
        </div>
      </div>
    </div>
  );
};

export default AppLayout;
