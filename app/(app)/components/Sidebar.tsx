"use client";

import { useAuth } from "../../context/AuthContext";
import { useRouter, usePathname } from "next/navigation";
import { useState } from "react";
import { clearAccessToken } from "../../lib/auth";

import {
  FiGrid,
  FiLogOut,
  FiChevronDown,
  FiPieChart,
  FiUser,
  FiShield,
} from "react-icons/fi";

export default function Sidebar() {
  const { user, setUser, hasPermission } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  const linkClass = (path: string) =>
    `flex items-center gap-3 px-4 py-2 rounded-xl text-sm font-medium transition-all duration-200
    ${
      pathname === path
        ? "bg-gray-200 text-black shadow-sm"
        : "text-gray-700 hover:bg-gray-100 hover:text-black"
    }`;

  const handleLogout = () => {
    sessionStorage.setItem("logout", "true");
    clearAccessToken();
    setUser(null);
    router.push("/login");
  };

  return (
    <div className="fixed left-0 top-0 m-3 w-64 h-[calc(100vh-24px)]
      bg-white border border-gray-200
      shadow-lg rounded-2xl flex flex-col justify-between">

      <div className="p-5">
        <h1 className="text-2xl font-bold text-black mb-10">
          Task Manager
        </h1>

        <div className="flex flex-col gap-3">

          {hasPermission("task", "view") && (
            <div
              onClick={() => router.push("/tasks")}
              className={linkClass("/tasks")}
            >
              <FiGrid className="text-lg text-gray-600" />
              Tasks
            </div>
          )}

          {hasPermission("user", "view") && (
            <div
              onClick={() => router.push("/user-management")}
              className={linkClass("/user-management")}
            >
              <FiUser />
              User Management
            </div>
          )}

          {hasPermission("role", "view") && (
            <div
              onClick={() => router.push("/role-management")}
              className={linkClass("/role-management")}
            >
              <FiShield />
              Role Management
            </div>
          )}

        </div>
      </div>

      <div className="p-4 relative">
        <div
          onClick={() => setOpen(!open)}
          className="flex items-center justify-between cursor-pointer p-3 rounded-xl
          bg-gray-50 border border-gray-200
          hover:bg-gray-100 transition-all duration-200"
        >
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full
              bg-gray-200 border border-gray-300
              flex items-center justify-center text-black font-semibold">
              {user?.email?.charAt(0).toUpperCase()}
            </div>

            <div className="flex flex-col">
              <span className="text-sm font-medium text-black truncate max-w-[140px]">
                {user?.email}
              </span>
              <span className="text-xs text-gray-500 capitalize">
                {user?.roles?.map((role) => role.name).join(", ")}
              </span>
            </div>
          </div>

          <FiChevronDown
            className={`text-gray-500 transition-transform duration-300 ${
              open ? "rotate-180" : ""
            }`}
          />
        </div>

        {open && (
          <div className="absolute bottom-22 left-4 right-4
            bg-white border border-gray-200
            shadow-lg rounded-xl overflow-hidden">

            <button
              onClick={handleLogout}
              className="w-full flex items-center gap-2 px-4 py-3 text-sm
              text-gray-600 hover:bg-red-50 transition-all duration-200"
            >
              <FiLogOut />
              Logout
            </button>

          </div>
        )}
      </div>
    </div>
  );
}