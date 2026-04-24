import Sidebar from "./components/Sidebar";

export default function AppLayout({ children }: any) {
  return (
    <div className="flex">
      <Sidebar />
      <main className=" w-full">{children}</main>
    </div>
  );
}